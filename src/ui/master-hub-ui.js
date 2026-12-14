/**
 * DocMitra Unified Master Data Hub v2.0 UI Controller
 * Manages the 5-Tab #docmitraMasterHubModal:
 *   1. Student List (Bulk Renamer • Document Register)
 *   2. Document List (Bulk Renamer • Print Studio • Doc Register • Follow-up Desk)
 *   3. Preset List (Bulk Renamer • Print Studio • Document Register)
 *   4. Print Sets (Print Studio Only)
 *   5. Document Linking (Bulk Renamer • Print Studio • Document Register)
 */

import { masterRegistry, cleanDocUpper, DEFAULT_ACADEMIC_BATCH_YEAR } from '../core/master-registry.js';
import { toast } from '../../shared/toast.js';
import {
  generateStudentTemplateXlsxBytes,
  exportStudentsRosterXlsxBytes,
  parseStudentsXlsxBuffer,
  parseStudentsCsvText,
  mergeImportedStudents,
  saveBinaryFileWithDialog
} from '../services/export-import-service.js';

function el(tag, className = '', text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

export class MasterHubUIManager {
  constructor() {
    this.activeTab = 'students'; // 'students' | 'docs' | 'presets' | 'printsets' | 'links'
    this.editingStudentId = null;
    this.editingDocId = null;
    this.editingDocOldName = '';
    this.editingLinkId = null;
    this.studentPhotoDraft = '';
    this.customPhotoDrafts = {};
    this.editingColumnKey = null;
    this.selectedPreset = '';
    this.presetDraftDocs = null;
    this.presetDirty = false;
    this.draggedPresetDocIdx = -1;
    this.selectedPrintSetPreset = '';
    this.selectedNamedSetId = '';
    this.editingPrintSetIdx = -1;
    this.selectedStudentIds = new Set();
    this.studentSort = { key: 'default', dir: 'asc' };
    this.recycleFilterType = 'all';
    this.selectedRecycleBinIds = new Set();
    this.undoStack = [];
  }

  init() {
    masterRegistry.init();
    this._bindOpenClose();
    this._bindTabs();
    this._bindStudentTab();
    this._bindDocTab();
    this._bindPresetTab();
    this._bindPrintSetsTab();
    this._bindLinkTab();
    this._bindRecycleBinTab();

    window.addEventListener('docmitra:master-changed', (ev) => {
      const presetsMap = masterRegistry.getPresetsMap();
      const det = ev?.detail || {};
      if (this.selectedPreset && !presetsMap[this.selectedPreset]) {
        this.selectedPreset = masterRegistry.getActivePresetName();
        this.presetDraftDocs = null;
        this.presetDirty = false;
      } else if (!this.presetDirty) {
        this.presetDraftDocs = null;
      } else if (Array.isArray(this.presetDraftDocs)) {
        const validSet = new Set(masterRegistry.getDocuments().map(d => d.officialName));
        this.presetDraftDocs = this.presetDraftDocs.filter(d => validSet.has(cleanDocUpper(d)));
      }
      if (det.namedSetId) {
        this.selectedNamedSetId = det.namedSetId;
      } else if (det.deletedId && this.selectedNamedSetId === det.deletedId) {
        this.selectedNamedSetId = '';
      }
      if (det.printSetsUpdated && det.presetName && presetsMap[det.presetName]) {
        this.selectedPrintSetPreset = det.presetName;
      } else if (det.activePreset && presetsMap[det.activePreset]) {
        this.selectedPrintSetPreset = det.activePreset;
      } else if (this.selectedPrintSetPreset && !presetsMap[this.selectedPrintSetPreset]) {
        this.selectedPrintSetPreset = this.selectedPreset || masterRegistry.getActivePresetName();
      }
      const modal = document.getElementById('docmitraMasterHubModal');
      if (modal && !modal.classList.contains('hidden')) {
        this.renderActiveTab();
      }
    });
  }

  open(tab = 'students') {
    masterRegistry.init(true);
    const modal = document.getElementById('docmitraMasterHubModal');
    if (!modal) return;
    if (!this.selectedPreset) {
      this.selectedPreset = masterRegistry.getActivePresetName();
    }
    if (!this.selectedPrintSetPreset) {
      this.selectedPrintSetPreset = this.selectedPreset;
    }
    this._switchTab(tab);
    modal.classList.remove('hidden');
  }

  close() {
    const modal = document.getElementById('docmitraMasterHubModal');
    if (modal) modal.classList.add('hidden');
  }

  _triggerModalShake() {
    const card = document.querySelector('#docmitraMasterHubModal > div');
    if (!card) return;
    card.classList.remove('docmitra-shake');
    void card.offsetWidth;
    card.classList.add('docmitra-shake');
    setTimeout(() => card.classList.remove('docmitra-shake'), 500);
  }

  _triggerStudentModalShake() {
    const card = document.getElementById('masterStudentFormCard');
    if (!card) return;
    card.classList.remove('docmitra-shake');
    void card.offsetWidth;
    card.classList.add('docmitra-shake');
    setTimeout(() => card.classList.remove('docmitra-shake'), 500);
  }

  _closeStudentFormModal() {
    document.getElementById('masterStudentFormModal')?.classList.add('hidden');
    this.editingStudentId = null;
  }

  _triggerManageColsModalShake() {
    const card = document.getElementById('masterManageColumnsCard');
    if (!card) return;
    card.classList.remove('docmitra-shake');
    void card.offsetWidth;
    card.classList.add('docmitra-shake');
    setTimeout(() => card.classList.remove('docmitra-shake'), 500);
  }

  _openManageColumnsModal() {
    const modal = document.getElementById('masterManageColumnsModal');
    if (!modal) return;
    this.editingColumnKey = null;
    const newNameInp = document.getElementById('masterManageColNewName');
    if (newNameInp) newNameInp.value = '';
    const newTypeSel = document.getElementById('masterManageColNewType');
    if (newTypeSel) newTypeSel.value = 'text';
    this._renderManageColumnsModal();
    modal.classList.remove('hidden');
    newNameInp?.focus();
  }

  _closeManageColumnsModal() {
    this.editingColumnKey = null;
    document.getElementById('masterManageColumnsModal')?.classList.add('hidden');
  }

  _renderManageColumnsModal() {
    const schema = masterRegistry.getStudentColumnsSchema();
    const tbody = document.getElementById('masterManageColsActiveBody');
    const deletedWrap = document.getElementById('masterManageColsDeletedWrap');
    const deletedList = document.getElementById('masterManageColsDeletedList');

    const TYPE_LABELS = {
      text: 'Text Field',
      number: 'Number Field',
      date: 'Date Picker',
      photo: 'Photo Upload',
      select: 'Year Select'
    };

    if (tbody) {
      tbody.textContent = '';
      schema.allActive.forEach((col, colIdx) => {
        const isEditing = this.editingColumnKey === col.key;
        const tr = el('tr', isEditing ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : 'hover:bg-surface-container-low/50');

        // 0. Serial #
        tr.appendChild(el('td', 'px-3 py-2 font-mono-code text-[11px] font-bold text-secondary', String(colIdx + 1)));

        // 1. Column Header Label (Locked text by default; Input only when Edit is clicked)
        const nameTd = el('td', 'px-3 py-2');
        let labelInp = null;
        if (isEditing) {
          labelInp = el('input', 'w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-primary text-[12px] font-bold uppercase focus:ring-2 focus:ring-primary/25 outline-none');
          labelInp.type = 'text';
          labelInp.value = col.label;
          labelInp.dataset.manageColEditLabel = col.key;
          nameTd.appendChild(labelInp);
        } else {
          const lblWrap = el('div', 'flex items-center gap-1.5');
          if (col.deleteLocked) {
            lblWrap.appendChild(el('span', 'material-symbols-outlined text-[14px] text-amber-600 shrink-0', 'lock'));
          }
          lblWrap.appendChild(el('span', 'font-bold text-[12px] text-on-surface uppercase', col.label));
          nameTd.appendChild(lblWrap);
        }
        tr.appendChild(nameTd);

        // 2. Column Input Type (Locked pill by default; Select only when Edit is clicked)
        const typeTd = el('td', 'px-3 py-2');
        let typeSel = null;
        const isFixedType = col.key === 'name' || col.key === 'year' || col.key === 'photo';
        if (isEditing && !isFixedType) {
          typeSel = el('select', 'w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-primary text-[11.5px] font-semibold');
          typeSel.dataset.manageColEditType = col.key;
          [
            { val: 'text', text: 'Text Field' },
            { val: 'number', text: 'Number Field' },
            { val: 'date', text: 'Date Picker' },
            { val: 'photo', text: 'Photo Upload' }
          ].forEach(optDef => {
            const opt = document.createElement('option');
            opt.value = optDef.val;
            opt.textContent = optDef.text;
            if ((col.type || 'text') === optDef.val) opt.selected = true;
            typeSel.appendChild(opt);
          });
          typeTd.appendChild(typeSel);
        } else {
          const typeBadgeText = col.key === 'name'
            ? 'Text (Required)'
            : (col.key === 'photo'
              ? 'Photo (Required)'
              : (TYPE_LABELS[col.type || 'text'] || 'Text Field'));
          const typeCls = col.type === 'photo'
            ? 'bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-200 dark:border-sky-800/60'
            : (col.type === 'date'
              ? 'bg-violet-50 text-violet-800 border border-violet-200 dark:bg-violet-950/40 dark:text-violet-200'
              : 'bg-surface-container text-secondary border border-outline-variant/40');
          typeTd.appendChild(el('span', `inline-block px-2 py-0.5 rounded-lg text-[11px] font-semibold ${typeCls}`, typeBadgeText));
        }
        tr.appendChild(typeTd);

        // 3. Source Badge
        const srcTd = el('td', 'px-3 py-2 text-center');
        if (col.deleteLocked) {
          srcTd.appendChild(el('span', 'px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-extrabold', 'REQUIRED'));
        } else if (col.kind === 'custom') {
          srcTd.appendChild(el('span', 'px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-extrabold', 'CUSTOM'));
        } else {
          srcTd.appendChild(el('span', 'px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold', 'DEFAULT'));
        }
        tr.appendChild(srcTd);

        // 4. Actions: Locked -> [Edit] + [Locked/Delete]; Editing -> [Save] + [Cancel]
        const actTd = el('td', 'px-3 py-2 text-right whitespace-nowrap');
        if (isEditing) {
          const saveBtn = el('button', 'px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold mr-1 cursor-pointer shadow-2xs', 'Save');
          saveBtn.type = 'button';
          saveBtn.dataset.manageColSave = col.key;
          const doSave = () => {
            const nextLbl = cleanDocUpper(labelInp?.value);
            if (!nextLbl) {
              toast.show('Name Required', 'Enter a valid column label.', 'warning');
              labelInp?.focus();
              return;
            }
            const nextType = typeSel ? typeSel.value : null;
            const ok = masterRegistry.renameStudentColumn(col.key, nextLbl, nextType);
            if (ok) {
              this.editingColumnKey = null;
              this._renderManageColumnsModal();
              this._renderStudentsTab();
              toast.show('Column Updated', `"${nextLbl}" synced to Table, Form, Excel & Doc Register.`, 'success');
            }
          };
          saveBtn.addEventListener('click', doSave);
          labelInp?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              doSave();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              this.editingColumnKey = null;
              this._renderManageColumnsModal();
            }
          });
          actTd.appendChild(saveBtn);

          const cancelBtn = el('button', 'px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-[11px] font-bold cursor-pointer', 'Cancel');
          cancelBtn.type = 'button';
          cancelBtn.dataset.manageColCancel = col.key;
          cancelBtn.addEventListener('click', () => {
            this.editingColumnKey = null;
            this._renderManageColumnsModal();
          });
          actTd.appendChild(cancelBtn);
          setTimeout(() => labelInp?.focus(), 0);
        } else {
          const editBtn = el('button', 'px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold mr-1 cursor-pointer', 'Edit');
          editBtn.type = 'button';
          editBtn.dataset.manageColEditBtn = col.key;
          editBtn.addEventListener('click', () => {
            this.editingColumnKey = col.key;
            this._renderManageColumnsModal();
          });
          actTd.appendChild(editBtn);

          if (col.deleteLocked) {
            const lockBtn = el('button', 'px-2 py-1 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 text-[11px] font-bold cursor-not-allowed', 'Locked');
            lockBtn.type = 'button';
            lockBtn.disabled = true;
            lockBtn.title = `${col.label} is required and cannot be deleted (click Edit to rename)`;
            actTd.appendChild(lockBtn);
          } else {
            const delBtn = el('button', 'px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer', 'Delete');
            delBtn.type = 'button';
            delBtn.dataset.manageColDelBtn = col.key;
            delBtn.addEventListener('click', () => {
              const res = masterRegistry.deleteStudentColumn(col.key);
              if (!res) return;
              if (this.studentSort.key === col.key) {
                this.studentSort = { key: 'default', dir: 'asc' };
              }
              this._pushUndo(`Delete Column ${col.label}`, () => {
                if (res.kind === 'custom' && res.column) {
                  const cur = masterRegistry.getCustomColumns();
                  if (!cur.some(c => c.key === res.column.key)) {
                    masterRegistry.setCustomColumns([...cur, res.column], true);
                  }
                } else if (res.kind === 'builtin') {
                  masterRegistry.restoreBuiltInStudentColumn(res.key, true);
                }
                this._renderManageColumnsModal();
                return `Restored column "${col.label}".`;
              });
              this._renderManageColumnsModal();
              this._renderStudentsTab();
              this._updateHeaderCounts();
              this._showDeleteUndoToast('Column Removed', `Moved "${col.label}" to Recycle Bin & removed from Form/DocReg.`, 'info');
            });
            actTd.appendChild(delBtn);
          }
        }
        tr.appendChild(actTd);
        tbody.appendChild(tr);
      });
    }

    if (deletedWrap && deletedList) {
      if (schema.deletedBuiltIn.length > 0) {
        deletedWrap.classList.remove('hidden');
        deletedList.textContent = '';
        schema.deletedBuiltIn.forEach(dCol => {
          const chip = el('div', 'inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[11.5px] font-bold');
          chip.appendChild(el('span', 'text-on-surface uppercase', dCol.label));
          const restoreBtn = el('button', 'px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold cursor-pointer', '+ Restore');
          restoreBtn.type = 'button';
          restoreBtn.addEventListener('click', () => {
            masterRegistry.restoreBuiltInStudentColumn(dCol.key);
            this._renderManageColumnsModal();
            this._renderStudentsTab();
            this._updateHeaderCounts();
            toast.show('Column Restored', `Restored "${dCol.label}" cleanly.`, 'success');
          });
          chip.appendChild(restoreBtn);
          deletedList.appendChild(chip);
        });
      } else {
        deletedWrap.classList.add('hidden');
        deletedList.textContent = '';
      }
    }
  }

  _bindOpenClose() {
    document.getElementById('btnOpenMasterHub')?.addEventListener('click', () => this.open('students'));
    document.getElementById('btnCloseMasterHub')?.addEventListener('click', () => this.close());
    document.getElementById('btnDoneMasterHub')?.addEventListener('click', () => this.close());
    document.getElementById('btnMasterHubUndo')?.addEventListener('click', () => this._runLastUndo());

    // Never close Master Data Hub on outside backdrop clicks — shake gently instead
    document.getElementById('docmitraMasterHubModal')?.addEventListener('click', (e) => {
      if (e.target?.id === 'docmitraMasterHubModal') {
        this._triggerModalShake();
      }
    });

    // Never close Student Add/Edit popup on outside backdrop clicks — user must click Save, Cancel, or Close
    document.getElementById('masterStudentFormModal')?.addEventListener('click', (e) => {
      if (e.target?.id === 'masterStudentFormModal') {
        this._triggerStudentModalShake();
      }
    });

    // Never close Manage Columns modal on backdrop click — shake gently
    document.getElementById('masterManageColumnsModal')?.addEventListener('click', (e) => {
      if (e.target?.id === 'masterManageColumnsModal') {
        this._triggerManageColsModalShake();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const promptModal = document.getElementById('printCustomPromptModal');
        if (promptModal && !promptModal.classList.contains('hidden')) {
          return;
        }
        const multiSetModal = document.getElementById('printMultiSetModal');
        if (multiSetModal && !multiSetModal.classList.contains('hidden')) {
          return;
        }
        const manageColsModal = document.getElementById('masterManageColumnsModal');
        if (manageColsModal && !manageColsModal.classList.contains('hidden')) {
          this._closeManageColumnsModal();
          return;
        }
        const studentModal = document.getElementById('masterStudentFormModal');
        if (studentModal && !studentModal.classList.contains('hidden')) {
          return;
        }
        const modal = document.getElementById('docmitraMasterHubModal');
        if (modal && !modal.classList.contains('hidden')) {
          this.close();
        }
      }
    });
  }

  _bindTabs() {
    document.querySelectorAll('.master-hub-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._switchTab(btn.dataset.masterTab || 'students');
      });
    });
  }

  _switchTab(tab, opts = {}) {
    this.activeTab = tab;
    if (tab === 'recyclebin' && opts?.filterType) {
      this.recycleFilterType = opts.filterType;
    }
    document.querySelectorAll('.master-hub-tab-btn').forEach(btn => {
      const tabKey = btn.dataset.masterTab;
      const isAct = tabKey === tab;
      if (tabKey === 'recyclebin') {
        btn.className = isAct
          ? 'master-hub-tab-btn ml-auto px-3.5 py-2 rounded-xl text-[12px] font-extrabold bg-rose-600 text-white shadow-xs cursor-pointer flex items-center gap-1.5 transition-all'
          : 'master-hub-tab-btn ml-auto px-3.5 py-2 rounded-xl text-[12px] font-bold bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100 cursor-pointer flex items-center gap-1.5 transition-all';
      } else {
        btn.className = isAct
          ? 'master-hub-tab-btn px-3.5 py-2 rounded-xl text-[12px] font-bold bg-primary text-on-primary shadow-xs cursor-pointer flex items-center gap-1.5'
          : 'master-hub-tab-btn px-3.5 py-2 rounded-xl text-[12px] font-bold bg-surface-container text-on-surface-variant hover:bg-surface-container-high cursor-pointer flex items-center gap-1.5';
      }
    });

    ['students', 'docs', 'presets', 'printsets', 'links', 'recyclebin'].forEach(key => {
      const pane = document.getElementById(`masterHubPane_${key}`);
      if (pane) pane.classList.toggle('hidden', key !== tab);
    });
    this.renderActiveTab();
  }

  renderActiveTab() {
    this._updateHeaderCounts();
    if (this.activeTab === 'students') this._renderStudentsTab();
    else if (this.activeTab === 'docs') this._renderDocsTab();
    else if (this.activeTab === 'presets') this._renderPresetsTab();
    else if (this.activeTab === 'printsets') this._renderPrintSetsTab();
    else if (this.activeTab === 'links') this._renderLinksTab();
    else if (this.activeTab === 'recyclebin') this._renderRecycleBinTab();
  }

  _updateHeaderCounts() {
    const sCount = document.getElementById('masterHubCountStudents');
    const dCount = document.getElementById('masterHubCountDocs');
    const pCount = document.getElementById('masterHubCountPresets');
    const psCount = document.getElementById('masterHubCountPrintSets');
    const lCount = document.getElementById('masterHubCountLinks');
    const recTabCount = document.getElementById('masterHubCountRecycleBin');

    if (sCount) sCount.textContent = String(masterRegistry.getStudents().length);
    if (dCount) dCount.textContent = String(masterRegistry.getDocuments().length);
    if (pCount) pCount.textContent = String(Object.keys(masterRegistry.getPresetsMap()).length);
    if (lCount) lCount.textContent = String(masterRegistry.getLinkedRules().length);
    if (psCount) psCount.textContent = String(masterRegistry.getNamedPrintSets().length);

    const binCounts = masterRegistry.getMasterRecycleBinCounts();
    if (recTabCount) recTabCount.textContent = String(binCounts.total);

    const recCount = document.getElementById('masterStudentRecycleCount');
    if (recCount) {
      recCount.textContent = String(binCounts.student);
    }
    this._syncUndoButtonsUI();
  }

  // =========================================================================
  // TAB 1: STUDENT LIST (Full DocReg Grid + Bulk Ops + Excel + Recycle Bin)
  // =========================================================================

  _compressPhotoFile(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxDim = 240;
        let w = img.width || maxDim;
        let h = img.height || maxDim;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          callback(canvas.toDataURL('image/jpeg', 0.78));
        } else {
          callback(rawUrl);
        }
      };
      img.onerror = () => callback(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  _bindStudentTab() {
    let searchTimer = null;
    document.getElementById('masterStudentSearch')?.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => this._renderStudentsTab(), 80);
    });
    document.getElementById('masterStudentFilterYear')?.addEventListener('change', () => this._renderStudentsTab());
    document.getElementById('masterStudentFilterCourse')?.addEventListener('change', () => this._renderStudentsTab());

    document.getElementById('btnMasterAddStudent')?.addEventListener('click', () => this._openStudentForm(null));
    document.getElementById('btnCancelMasterStudentForm')?.addEventListener('click', () => this._closeStudentFormModal());
    document.getElementById('btnCloseMasterStudentModal')?.addEventListener('click', () => this._closeStudentFormModal());
    document.getElementById('btnSaveMasterStudentForm')?.addEventListener('click', () => this._saveStudentForm());
    document.getElementById('btnMasterStudentPrev')?.addEventListener('click', () => this._navigateStudentForm(-1));
    document.getElementById('btnMasterStudentNext')?.addEventListener('click', () => this._navigateStudentForm(1));

    // Manage Columns Modal Lifecycle
    document.getElementById('btnMasterManageColumns')?.addEventListener('click', () => this._openManageColumnsModal());
    document.getElementById('btnCloseManageColumnsModal')?.addEventListener('click', () => this._closeManageColumnsModal());
    document.getElementById('btnDoneManageColumnsModal')?.addEventListener('click', () => this._closeManageColumnsModal());
    document.getElementById('btnMasterManageColsReset')?.addEventListener('click', () => {
      masterRegistry.resetStudentColumnsToDefault(true);
      this.editingColumnKey = null;
      this.studentSort = { key: 'default', dir: 'asc' };
      this._renderManageColumnsModal();
      this._renderStudentsTab();
      toast.show('Columns Reset', 'Restored default student column labels & visibility.', 'info');
    });

    const addColumnFromModal = () => {
      const inp = document.getElementById('masterManageColNewName');
      const typeSel = document.getElementById('masterManageColNewType');
      const label = cleanDocUpper(inp?.value);
      const colType = typeSel?.value || 'text';
      if (!label) {
        toast.show('Column Name Required', 'Type a new column name first.', 'warning');
        return;
      }
      const created = masterRegistry.addCustomColumn(label, colType);
      if (!created) {
        toast.show('Already Exists', `Column "${label}" already exists.`, 'warning');
        return;
      }
      if (inp) inp.value = '';
      if (typeSel) typeSel.value = 'text';
      this._renderManageColumnsModal();
      this._renderStudentsTab();
      toast.show('Column Added', `"${created.label}" (${colType.toUpperCase()}) synced to Table, Form & Excel.`, 'success');
    };
    document.getElementById('btnMasterManageColAdd')?.addEventListener('click', addColumnFromModal);
    document.getElementById('masterManageColNewName')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addColumnFromModal();
      }
    });

    // Photo picker (compressed to protect localStorage quota at 500-700+ students)
    const photoInput = document.getElementById('masterStudentPhotoInput');
    const clearPhotoBtn = document.getElementById('btnMasterClearStudentPhoto');
    document.getElementById('btnMasterPickStudentPhoto')?.addEventListener('click', () => photoInput?.click());
    clearPhotoBtn?.addEventListener('click', () => {
      this.studentPhotoDraft = '';
      const img = document.getElementById('masterStudentPhotoPreview');
      if (img) {
        img.src = '';
        img.classList.add('hidden');
      }
      clearPhotoBtn.classList.add('hidden');
      if (photoInput) photoInput.value = '';
    });
    photoInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      this._compressPhotoFile(file, (compressedUrl) => {
        this.studentPhotoDraft = compressedUrl;
        const img = document.getElementById('masterStudentPhotoPreview');
        if (img) {
          img.src = this.studentPhotoDraft;
          img.classList.remove('hidden');
        }
        clearPhotoBtn?.classList.remove('hidden');
      });
    });

    // Bulk Selection Actions
    document.getElementById('btnMasterClearSelection')?.addEventListener('click', () => {
      this.selectedStudentIds.clear();
      this._renderStudentsTab();
    });
    document.getElementById('btnMasterDeleteSelectedStudents')?.addEventListener('click', () => {
      const ids = Array.from(this.selectedStudentIds);
      if (ids.length === 0) return;
      const res = masterRegistry.moveStudentsToRecycleBin(ids, true);
      this.selectedStudentIds.clear();
      this._renderStudentsTab();
      this._updateHeaderCounts();
      if (res.movedCount > 0) {
        this._pushUndo(`Delete ${res.movedCount} Student(s)`, () => {
          masterRegistry.bulkRestoreMasterRecycleItems(res.binIds, true);
          this._renderStudentsTab();
          this._updateHeaderCounts();
          return `Restored ${res.movedCount} student(s) & receipts cleanly.`;
        });
        this._showDeleteUndoToast(
          'Moved to Recycle Bin',
          `${res.movedCount} student(s) moved safely to Recycle Bin.`,
          'info'
        );
      }
    });
    document.getElementById('btnMasterApplyBulkUpdate')?.addEventListener('click', () => {
      if (this.selectedStudentIds.size === 0) return;
      const patch = {};
      const batchVal = String(document.getElementById('masterBulkBatchYear')?.value || '').trim();
      const yearVal = String(document.getElementById('masterBulkYear')?.value || '').trim();
      const courseVal = String(document.getElementById('masterBulkCourse')?.value || '').trim();
      const catVal = cleanDocUpper(document.getElementById('masterBulkCategory')?.value);
      if (batchVal) patch.batchYear = batchVal;
      if (yearVal) patch.year = yearVal;
      if (courseVal) patch.course = courseVal;
      if (catVal) patch.category = catVal;
      if (Object.keys(patch).length === 0) {
        toast.show('Choose Field to Update', 'Enter Batch Year, Year, Course, or Category to apply in bulk.', 'warning');
        return;
      }
      const res = masterRegistry.bulkUpdateStudents(Array.from(this.selectedStudentIds), patch);
      if (res.updatedCount > 0) {
        ['masterBulkBatchYear', 'masterBulkCourse', 'masterBulkCategory'].forEach(id => {
          const elInp = document.getElementById(id);
          if (elInp) elInp.value = '';
        });
        const ySel = document.getElementById('masterBulkYear');
        if (ySel) ySel.value = '';
        this.selectedStudentIds.clear();
        this._renderStudentsTab();
        toast.show('Bulk Update Applied', `Updated ${res.updatedCount} student(s) and synced with Document Register.`, 'success');
      }
    });

    // Standalone Excel Default Template, Export Year-Wise, Import Excel/CSV (synced 1:1 with Manage Columns)
    document.getElementById('btnMasterStudentTemplateXlsx')?.addEventListener('click', async () => {
      try {
        const schema = masterRegistry.getStudentColumnsSchema();
        const res = await generateStudentTemplateXlsxBytes({
          customColumns: schema.activeCustom,
          deletedBuiltInFields: schema.deletedBuiltInFields,
          fieldColumnLabels: schema.fieldColumnLabels
        });
        const fileName = `DocMitra_Default_Template_${DEFAULT_ACADEMIC_BATCH_YEAR}.xlsx`;
        const saveRes = await saveBinaryFileWithDialog(
          res.bytes, fileName, 'xlsx', 'Excel Workbook (*.xlsx)',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        if (!saveRes?.cancelled) {
          toast.show('Template Exported', `Saved ${res.headers.length} columns incl. ${res.customColumnsCount} custom column(s).`, 'success');
        }
      } catch (err) {
        toast.show('Template Export Failed', err?.message || 'Error generating template.', 'error');
      }
    });

    document.getElementById('btnMasterStudentExportXlsx')?.addEventListener('click', async () => {
      try {
        const schema = masterRegistry.getStudentColumnsSchema();
        const res = await exportStudentsRosterXlsxBytes({
          students: masterRegistry.getStudents(),
          customColumns: schema.activeCustom,
          deletedBuiltInFields: schema.deletedBuiltInFields,
          fieldColumnLabels: schema.fieldColumnLabels,
          presets: masterRegistry.getPresets(),
          activePreset: masterRegistry.getActivePresetName()
        });
        const fileName = `DocMitra_Students_${DEFAULT_ACADEMIC_BATCH_YEAR}.xlsx`;
        const saveRes = await saveBinaryFileWithDialog(
          res.bytes, fileName, 'xlsx', 'Excel Workbook (*.xlsx)',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        if (!saveRes?.cancelled) {
          toast.show('Excel Exported', `Exported ${res.totalStudents} students cleanly.`, 'success');
        }
      } catch (err) {
        toast.show('Excel Export Failed', err?.message || 'Error exporting Excel.', 'error');
      }
    });

    const importInput = document.getElementById('masterStudentImportInput');
    document.getElementById('btnMasterStudentImportFile')?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const schema = masterRegistry.getStudentColumnsSchema();
        const parseOpts = {
          customColumns: schema.activeCustom,
          deletedBuiltInFields: schema.deletedBuiltInFields,
          fieldColumnLabels: schema.fieldColumnLabels
        };
        const isXlsx = /\.xlsx?$/i.test(file.name);
        let parsed = [];
        if (isXlsx) {
          const buf = await file.arrayBuffer();
          const xlsxRes = await parseStudentsXlsxBuffer(buf, parseOpts);
          parsed = xlsxRes.students || [];
        } else {
          const text = await file.text();
          parsed = parseStudentsCsvText(text, parseOpts);
        }
        if (parsed.length === 0) {
          toast.show('Empty Import', 'No valid student rows found.', 'warning');
        } else {
          const merged = mergeImportedStudents(masterRegistry.getStudents(), parsed);
          masterRegistry.setStudents(merged.students, true);
          this._renderStudentsTab();
          this._updateHeaderCounts();
          toast.show('Import Complete', `${merged.addedCount} added, ${merged.updatedCount} updated.`, 'success');
        }
      } catch (err) {
        toast.show('Import Failed', err?.message || 'Could not parse file.', 'error');
      }
      e.target.value = '';
    });
  }

  /** Public helper so Document Register (or other tools) can jump straight to a student's Edit Modal. */
  openStudentFormById(studentId) {
    const student = masterRegistry.getStudents().find(s => s.id === studentId);
    if (!student) {
      toast.show('Student Not Found', 'Selected student record could not be located in Master Data.', 'warning');
      return;
    }
    this._openStudentForm(student);
  }

  _collectStudentFormState() {
    const builtInValues = {};
    document.querySelectorAll('#masterStudentDynamicFieldsHost [data-student-builtin-key]').forEach(node => {
      builtInValues[node.dataset.studentBuiltinKey] = String(node.value || '').trim();
    });
    const customFields = { ...(this.customPhotoDrafts || {}) };
    document.querySelectorAll('#masterStudentDynamicFieldsHost [data-student-custom-key]').forEach(inp => {
      customFields[inp.dataset.studentCustomKey] = String(inp.value || '').trim();
    });
    return JSON.stringify({
      builtInValues,
      customFields,
      photoDataUrl: this.studentPhotoDraft || ''
    });
  }

  _getStudentNavContext() {
    if (!this.editingStudentId) return { list: [], index: -1 };
    let list = this._getFilteredSortedStudents();
    let index = list.findIndex(s => s.id === this.editingStudentId);
    if (index === -1) {
      list = masterRegistry.getStudents();
      index = list.findIndex(s => s.id === this.editingStudentId);
    }
    return { list, index };
  }

  _syncStudentNavUI() {
    const navGroup = document.getElementById('masterStudentNavGroup');
    const posEl = document.getElementById('masterStudentNavPos');
    const prevBtn = document.getElementById('btnMasterStudentPrev');
    const nextBtn = document.getElementById('btnMasterStudentNext');
    if (!navGroup) return;

    const { list, index } = this._getStudentNavContext();
    if (!this.editingStudentId || index === -1 || list.length === 0) {
      navGroup.classList.add('hidden');
      return;
    }
    navGroup.classList.remove('hidden');
    if (posEl) posEl.textContent = `${index + 1}/${list.length}`;
    if (prevBtn) prevBtn.disabled = index <= 0;
    if (nextBtn) nextBtn.disabled = index >= list.length - 1;
  }

  _navigateStudentForm(delta) {
    const { list, index } = this._getStudentNavContext();
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const isDirty = this.studentFormSnapshot !== null && this._collectStudentFormState() !== this.studentFormSnapshot;
    if (isDirty) {
      const savedOk = this._saveStudentForm({ closeModal: false, silent: true });
      if (!savedOk) return;
    }

    const nextStudent = masterRegistry.getStudents().find(s => s.id === list[targetIdx].id) || list[targetIdx];
    this._openStudentForm(nextStudent);
    if (isDirty) {
      toast.show('Auto-Saved & Switched', `Saved changes and opened "${nextStudent.name || 'Student'}".`, 'success');
    }
  }

  _openStudentForm(student = null) {
    const modal = document.getElementById('masterStudentFormModal');
    if (!modal) return;
    this.editingStudentId = student?.id || null;
    this.studentPhotoDraft = student?.photoDataUrl || '';
    this.customPhotoDrafts = {};

    const titleEl = document.getElementById('masterStudentFormTitle');
    if (titleEl) {
      titleEl.textContent = student ? `Edit Student — ${student.name || 'Record'}` : 'Add New Student Record';
    }

    const host = document.getElementById('masterStudentDynamicFieldsHost');
    const schema = masterRegistry.getStudentColumnsSchema();
    const photoCol = schema.allActive.find(c => c.key === 'photo');
    const photoBtnLbl = document.getElementById('masterStudentPhotoBtnLabel');
    if (photoBtnLbl) {
      photoBtnLbl.textContent = `Upload ${photoCol?.label || 'Student Photo'}`;
    }

    if (host) {
      while (host.firstChild) host.removeChild(host.firstChild);

      schema.allActive.forEach(col => {
        if (col.key === 'photo') return;

        if (col.kind === 'custom' && col.type === 'photo') {
          const initialUrl = String(student?.customFields?.[col.key] || '');
          this.customPhotoDrafts[col.key] = initialUrl;

          const card = el('div', 'sm:col-span-3 flex items-center gap-3 p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/40');
          const preview = el('img', `${initialUrl ? '' : 'hidden '}w-11 h-11 rounded-xl object-cover border border-outline-variant/60 shrink-0`);
          preview.src = initialUrl || '';

          const fileInp = document.createElement('input');
          fileInp.type = 'file';
          fileInp.accept = 'image/*';
          fileInp.className = 'hidden';

          const infoCol = el('div', 'flex-1 min-w-0');
          infoCol.appendChild(el('span', 'text-[11px] font-bold text-secondary block uppercase truncate', col.label));
          infoCol.appendChild(el('span', 'text-[10px] text-secondary/80 block', 'Photo Upload (Compressed JPEG • Syncs to Doc Register)'));

          const pickBtn = el('button', 'px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-container-high border border-outline-variant/60 text-[11.5px] font-bold cursor-pointer flex items-center gap-1 shrink-0');
          pickBtn.type = 'button';
          pickBtn.dataset.customPhotoPick = col.key;
          pickBtn.appendChild(el('span', 'material-symbols-outlined text-[15px]', 'upload'));
          pickBtn.appendChild(el('span', '', `Upload ${col.label}`));

          const clrBtn = el('button', `${initialUrl ? '' : 'hidden '}px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer shrink-0`, 'Clear');
          clrBtn.type = 'button';

          pickBtn.addEventListener('click', () => fileInp.click());
          fileInp.addEventListener('change', (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            this._compressPhotoFile(f, (compressedUrl) => {
              this.customPhotoDrafts[col.key] = compressedUrl;
              preview.src = compressedUrl;
              preview.classList.remove('hidden');
              clrBtn.classList.remove('hidden');
            });
          });
          clrBtn.addEventListener('click', () => {
            this.customPhotoDrafts[col.key] = '';
            preview.src = '';
            preview.classList.add('hidden');
            clrBtn.classList.add('hidden');
            fileInp.value = '';
          });

          card.appendChild(preview);
          card.appendChild(fileInp);
          card.appendChild(infoCol);
          card.appendChild(pickBtn);
          card.appendChild(clrBtn);
          host.appendChild(card);
          return;
        }

        const isName = col.key === 'name';
        const wrap = el('label', `${isName ? 'sm:col-span-2 ' : ''}space-y-1`);
        const labelText = isName ? `${col.label} *` : col.label;
        wrap.appendChild(el('span', 'text-[11px] font-bold text-secondary block', labelText));

        if (col.key === 'year') {
          const sel = el('select', 'w-full px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-[12.5px] focus:border-primary outline-none');
          sel.dataset.studentBuiltinKey = 'year';
          const currentYr = student?.year || '1st Year';
          ['1st Year', '2nd Year', '3rd Year'].forEach(y => {
            const opt = document.createElement('option');
            opt.value = y;
            opt.textContent = y;
            if (y === currentYr) opt.selected = true;
            sel.appendChild(opt);
          });
          wrap.appendChild(sel);
        } else {
          const inp = el(
            'input',
            `w-full px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-[12.5px] ${isName || col.key === 'category' ? 'font-bold uppercase' : (['batchYear', 'admissionNo', 'rollNo', 'aadhaarNo'].includes(col.key) || col.type === 'number' ? 'font-mono-code' : '')} focus:border-primary outline-none`
          );
          inp.type = col.type === 'date' ? 'date' : (col.type === 'number' ? 'number' : 'text');
          if (col.placeholder) inp.placeholder = col.placeholder;

          if (col.kind === 'custom') {
            inp.dataset.studentCustomKey = col.key;
            inp.value = student?.customFields?.[col.key] || '';
          } else {
            inp.dataset.studentBuiltinKey = col.key;
            if (col.key === 'batchYear') inp.value = student?.batchYear ?? DEFAULT_ACADEMIC_BATCH_YEAR;
            else if (col.key === 'course') inp.value = student?.course ?? 'GNM Nursing';
            else if (col.key === 'category') inp.value = student?.category ?? 'OPEN';
            else inp.value = student?.[col.key] || '';
          }
          if (isName) inp.id = 'masterStudentName';
          wrap.appendChild(inp);
        }
        host.appendChild(wrap);
      });
    }

    const img = document.getElementById('masterStudentPhotoPreview');
    const clearBtn = document.getElementById('btnMasterClearStudentPhoto');
    if (img) {
      if (this.studentPhotoDraft) {
        img.src = this.studentPhotoDraft;
        img.classList.remove('hidden');
        clearBtn?.classList.remove('hidden');
      } else {
        img.src = '';
        img.classList.add('hidden');
        clearBtn?.classList.add('hidden');
      }
    }

    modal.classList.remove('hidden');
    this.studentFormSnapshot = this._collectStudentFormState();
    this._syncStudentNavUI();
    document.getElementById('masterStudentName')?.focus();
  }

  _saveStudentForm({ closeModal = true, silent = false } = {}) {
    const builtInValues = {};
    document.querySelectorAll('#masterStudentDynamicFieldsHost [data-student-builtin-key]').forEach(node => {
      builtInValues[node.dataset.studentBuiltinKey] = String(node.value || '').trim();
    });

    const name = cleanDocUpper(builtInValues.name);
    if (!name) {
      toast.show('Student Name Required', 'Enter Student Full Name.', 'warning');
      return false;
    }

    const customFields = { ...(this.customPhotoDrafts || {}) };
    document.querySelectorAll('#masterStudentDynamicFieldsHost [data-student-custom-key]').forEach(inp => {
      customFields[inp.dataset.studentCustomKey] = String(inp.value || '').trim();
    });

    const list = masterRegistry.getStudents();
    const now = new Date().toISOString();
    const existing = this.editingStudentId ? list.find(s => s.id === this.editingStudentId) : null;

    const resolveField = (key, fallback = '') => (
      Object.prototype.hasOwnProperty.call(builtInValues, key)
        ? builtInValues[key]
        : (existing ? (existing[key] ?? fallback) : fallback)
    );

    const recordData = {
      name,
      batchYear: resolveField('batchYear', DEFAULT_ACADEMIC_BATCH_YEAR) || DEFAULT_ACADEMIC_BATCH_YEAR,
      admissionNo: resolveField('admissionNo', ''),
      rollNo: resolveField('rollNo', ''),
      year: resolveField('year', '1st Year') || '1st Year',
      course: resolveField('course', 'GNM Nursing') || 'GNM Nursing',
      category: cleanDocUpper(resolveField('category', 'OPEN')) || 'OPEN',
      aadhaarNo: resolveField('aadhaarNo', ''),
      dob: resolveField('dob', ''),
      photoDataUrl: this.studentPhotoDraft || '',
      customFields: { ...(existing?.customFields || {}), ...customFields }
    };

    if (existing) {
      const idx = list.findIndex(s => s.id === existing.id);
      list[idx] = {
        ...existing,
        ...recordData,
        updatedAt: now
      };
    } else {
      const newId = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `stu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const added = {
        id: newId,
        ...recordData,
        admissionDate: '',
        clerkName: '',
        createdAt: now
      };
      list.unshift(added);
      masterRegistry.setActiveStudentId(added.id, false);
    }

    masterRegistry.setStudents(list, true);
    if (closeModal) {
      this._closeStudentFormModal();
    } else {
      this.studentFormSnapshot = this._collectStudentFormState();
    }
    this._renderStudentsTab();
    this._updateHeaderCounts();
    if (!silent) {
      toast.show('Student Saved Everywhere', `Synced "${name}" across Bulk Renamer & Document Register.`, 'success');
    }
    return true;
  }

  /* =========================================================================
     UNIFIED DUAL UNDO STACK & RED RECYCLE BIN TAB (ALL 5 MASTER DATA TYPES)
     ========================================================================= */

  _pushUndo(label, undoFn) {
    this.undoStack.push({ label: String(label || 'Last Action'), undoFn });
    if (this.undoStack.length > 20) this.undoStack.shift();
    this._syncUndoButtonsUI();
  }

  _syncUndoButtonsUI() {
    const top = this.undoStack[this.undoStack.length - 1] || null;
    const footerBtn = document.getElementById('btnMasterHubUndo');
    const footerLbl = document.getElementById('masterHubUndoLabel');
    const tabBtn = document.getElementById('btnRecycleTabUndo');

    if (footerBtn) {
      footerBtn.disabled = !top;
      footerBtn.className = top
        ? 'px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500 text-[11.5px] font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-xs'
        : 'px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-300 dark:border-slate-700 text-[11.5px] font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-not-allowed opacity-60';
      footerBtn.title = top ? `Undo: ${top.label}` : 'Nothing to Undo yet';
    }
    if (footerLbl) {
      footerLbl.textContent = top ? `Undo: ${top.label}` : 'Undo';
    }
    if (tabBtn) {
      tabBtn.disabled = !top;
      tabBtn.title = top ? `Undo: ${top.label}` : 'Nothing to Undo yet';
    }
  }

  _showDeleteUndoToast(title, subtitle, type = 'info') {
    toast.show(title, subtitle, type, 8000, {
      label: 'Undo',
      onClick: () => this._runLastUndo()
    });
  }

  _runLastUndo() {
    const entry = this.undoStack.pop();
    if (!entry || typeof entry.undoFn !== 'function') {
      this._syncUndoButtonsUI();
      return;
    }
    const detail = entry.undoFn();
    this.presetDraftDocs = null;
    this.presetDirty = false;
    this.renderActiveTab();
    this._syncUndoButtonsUI();
    toast.show('Undo Successful', detail || `Reverted "${entry.label}" cleanly.`, 'success');
  }

  _bindRecycleBinTab() {
    document.querySelectorAll('.master-recycle-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.recycleFilterType = btn.dataset.recycleFilter || 'all';
        this.selectedRecycleBinIds.clear();
        this._renderRecycleBinTab();
      });
    });

    document.getElementById('masterRecycleSearch')?.addEventListener('input', () => {
      this._renderRecycleBinTab();
    });

    document.getElementById('masterRecycleSelectAll')?.addEventListener('change', (e) => {
      const checked = Boolean(e.target.checked);
      const query = document.getElementById('masterRecycleSearch')?.value || '';
      const visible = masterRegistry.getMasterRecycleBinItems({ type: this.recycleFilterType, query });
      if (checked) {
        visible.forEach(item => this.selectedRecycleBinIds.add(item.binId));
      } else {
        visible.forEach(item => this.selectedRecycleBinIds.delete(item.binId));
      }
      this._renderRecycleBinTab();
    });

    document.getElementById('btnMasterRecycleClearSel')?.addEventListener('click', () => {
      this.selectedRecycleBinIds.clear();
      this._renderRecycleBinTab();
    });

    document.getElementById('btnMasterRecycleBulkRestore')?.addEventListener('click', () => {
      const ids = Array.from(this.selectedRecycleBinIds);
      if (ids.length === 0) return;
      const res = masterRegistry.bulkRestoreMasterRecycleItems(ids, true);
      this.selectedRecycleBinIds.clear();
      this._renderRecycleBinTab();
      this._updateHeaderCounts();
      if (res.restoredCount > 0) {
        toast.show('Items Restored', `Restored ${res.restoredCount} item(s) with full cascade recovery.`, 'success');
      }
    });

    document.getElementById('btnMasterRecycleBulkPurge')?.addEventListener('click', () => {
      const ids = Array.from(this.selectedRecycleBinIds);
      if (ids.length === 0) return;
      const res = masterRegistry.bulkPurgeMasterRecycleItems(ids, true);
      this.selectedRecycleBinIds.clear();
      this._renderRecycleBinTab();
      this._updateHeaderCounts();
      if (res.purgedCount > 0) {
        this._pushUndo(`Purge ${res.purgedCount} Item(s)`, () => {
          masterRegistry.restorePurgedBinSnapshots(res, true);
          return `Recovered ${res.purgedCount} permanently deleted item(s) back to Recycle Bin.`;
        });
        this._showDeleteUndoToast(
          'Deleted Permanently',
          `Permanently deleted ${res.purgedCount} item(s) from Recycle Bin.`,
          'warning'
        );
      }
    });

    document.getElementById('btnMasterRecycleEmpty')?.addEventListener('click', () => {
      const res = masterRegistry.emptyMasterRecycleBin(this.recycleFilterType, true);
      this.selectedRecycleBinIds.clear();
      this._renderRecycleBinTab();
      this._updateHeaderCounts();
      if (res.clearedCount > 0) {
        this._pushUndo(`Empty Bin (${res.clearedCount})`, () => {
          masterRegistry.restorePurgedBinSnapshots(res, true);
          return `Restored ${res.clearedCount} cleared item(s) back to Recycle Bin.`;
        });
        this._showDeleteUndoToast(
          'Recycle Bin Emptied',
          `Cleared ${res.clearedCount} item(s) permanently.`,
          'warning'
        );
      }
    });

    document.getElementById('btnRecycleTabUndo')?.addEventListener('click', () => this._runLastUndo());
  }

  _syncRecycleBulkBar(visibleItems = null) {
    const bulkBar = document.getElementById('masterRecycleBulkBar');
    const selLabel = document.getElementById('masterRecycleSelectedLabel');
    const selectAll = document.getElementById('masterRecycleSelectAll');
    const items = Array.isArray(visibleItems)
      ? visibleItems
      : masterRegistry.getMasterRecycleBinItems({
        type: this.recycleFilterType,
        query: document.getElementById('masterRecycleSearch')?.value || ''
      });

    if (bulkBar) {
      const selCount = this.selectedRecycleBinIds.size;
      bulkBar.classList.toggle('hidden', selCount === 0);
      bulkBar.classList.toggle('flex', selCount > 0);
      if (selLabel) selLabel.textContent = `${selCount} Selected`;
    }
    if (selectAll) {
      selectAll.checked = items.length > 0 && items.every(i => this.selectedRecycleBinIds.has(i.binId));
    }
  }

  _renderRecycleBinTab() {
    const tbody = document.getElementById('masterRecycleTableBody');
    const emptyBtn = document.getElementById('btnMasterRecycleEmpty');
    if (!tbody) return;

    const counts = masterRegistry.getMasterRecycleBinCounts();
    const filterMap = {
      all: counts.total,
      student: counts.student,
      document: counts.document,
      preset: counts.preset,
      printset: counts.printset,
      link: counts.link,
      column: counts.column
    };
    Object.entries(filterMap).forEach(([k, val]) => {
      const span = document.getElementById(`recFilterCount_${k}`);
      if (span) span.textContent = String(val);
    });

    document.querySelectorAll('.master-recycle-filter-btn').forEach(btn => {
      const isAct = btn.dataset.recycleFilter === this.recycleFilterType;
      btn.className = isAct
        ? 'master-recycle-filter-btn px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600 text-white cursor-pointer shadow-2xs'
        : 'master-recycle-filter-btn px-2.5 py-1 rounded-lg text-[11px] font-bold bg-surface-container text-secondary hover:bg-surface-container-high cursor-pointer';
    });

    const query = document.getElementById('masterRecycleSearch')?.value || '';
    const items = masterRegistry.getMasterRecycleBinItems({ type: this.recycleFilterType, query });
    if (emptyBtn) {
      emptyBtn.disabled = items.length === 0;
    }

    // Prune stale checked IDs not present anywhere in bin
    const validIds = new Set(masterRegistry.getMasterRecycleBinItems({ type: 'all' }).map(i => i.binId));
    Array.from(this.selectedRecycleBinIds).forEach(id => {
      if (!validIds.has(id)) this.selectedRecycleBinIds.delete(id);
    });

    this._syncRecycleBulkBar(items);

    tbody.textContent = '';
    if (items.length === 0) {
      const tr = el('tr');
      const td = el('td', 'py-10 text-center text-secondary text-[12px]');
      td.colSpan = 5;
      const box = el('div', 'flex flex-col items-center gap-1.5');
      box.appendChild(el('span', 'material-symbols-outlined text-[30px] text-rose-300', 'delete_outline'));
      box.appendChild(el('span', 'font-bold text-on-surface', 'Recycle Bin is empty'));
      box.appendChild(el('span', 'text-[11px] text-secondary', 'Deleted Students, Documents, Presets, Print Sets, Linking Rules & Columns appear here for safe recovery.'));
      td.appendChild(box);
      tr.appendChild(td);
      tbody.appendChild(tr);
      this._syncUndoButtonsUI();
      return;
    }

    const TYPE_META = {
      student: { label: 'STUDENT', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
      document: { label: 'DOCUMENT', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
      preset: { label: 'PRESET', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
      printset: { label: 'PRINT SET', cls: 'bg-violet-100 text-violet-800 border-violet-200' },
      link: { label: 'LINKING', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
      column: { label: 'COLUMN', cls: 'bg-sky-100 text-sky-800 border-sky-200' }
    };

    const frag = document.createDocumentFragment();
    items.forEach(item => {
      const tr = el('tr', 'hover:bg-rose-50/40 transition-colors');
      const cbTd = el('td', 'px-3 py-2 text-center');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'w-3.5 h-3.5 accent-rose-600 cursor-pointer';
      cb.checked = this.selectedRecycleBinIds.has(item.binId);
      cb.addEventListener('change', () => {
        if (cb.checked) this.selectedRecycleBinIds.add(item.binId);
        else this.selectedRecycleBinIds.delete(item.binId);
        this._syncRecycleBulkBar();
      });
      cbTd.appendChild(cb);
      tr.appendChild(cbTd);

      const meta = TYPE_META[item.type] || { label: String(item.type || 'ITEM').toUpperCase(), cls: 'bg-slate-100 text-slate-700 border-slate-200' };
      const typeTd = el('td', 'px-3 py-2 whitespace-nowrap');
      typeTd.appendChild(el('span', `px-2 py-0.5 rounded border font-mono-code text-[10px] font-extrabold ${meta.cls}`, meta.label));
      tr.appendChild(typeTd);

      const infoTd = el('td', 'px-3 py-2 min-w-[240px]');
      infoTd.appendChild(el('div', 'font-bold text-[12px] text-on-surface', item.title || 'Deleted Item'));
      const subParts = [item.subtitle, item.cascadeSummary ? `Restores: ${item.cascadeSummary}` : ''].filter(Boolean);
      if (subParts.length > 0) {
        infoTd.appendChild(el('div', 'text-[10.5px] text-secondary font-mono-code', subParts.join(' • ')));
      }
      tr.appendChild(infoTd);

      const dtStr = String(item.deletedAt || '').replace('T', ' ').slice(0, 16) || '—';
      tr.appendChild(el('td', 'px-3 py-2 font-mono-code text-[10.5px] text-secondary whitespace-nowrap', dtStr));

      const actTd = el('td', 'px-3 py-2 text-right whitespace-nowrap space-x-1.5');
      const btnRestore = el('button', 'px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer', 'Restore');
      btnRestore.type = 'button';
      btnRestore.addEventListener('click', () => {
        const res = masterRegistry.restoreMasterRecycleItem(item.binId, true);
        this.selectedRecycleBinIds.delete(item.binId);
        this._renderRecycleBinTab();
        this._updateHeaderCounts();
        if (res.restored) {
          toast.show('Restored Successfully', `"${item.title}" & linked data restored cleanly.`, 'success');
        }
      });

      const btnPurge = el('button', 'px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-200 text-[11px] font-bold cursor-pointer', 'Delete Forever');
      btnPurge.type = 'button';
      btnPurge.addEventListener('click', () => {
        const res = masterRegistry.purgeMasterRecycleItem(item.binId, true);
        this.selectedRecycleBinIds.delete(item.binId);
        this._renderRecycleBinTab();
        this._updateHeaderCounts();
        if (res.purged) {
          const payload = res.bucket === 'student'
            ? { studentSnapshots: res.snapshots }
            : { masterSnapshots: res.snapshots };
          this._pushUndo(`Purge ${item.title}`, () => {
            masterRegistry.restorePurgedBinSnapshots(payload, true);
            return `Recovered "${item.title}" back to Recycle Bin.`;
          });
          this._showDeleteUndoToast(
            'Deleted Forever',
            `Removed "${item.title}" permanently from Recycle Bin.`,
            'warning'
          );
        }
      });

      actTd.appendChild(btnRestore);
      actTd.appendChild(btnPurge);
      tr.appendChild(actTd);
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);
    this._syncUndoButtonsUI();
  }

  _getStudentColumnRawValue(student, col) {
    if (!student || !col) return '';
    if (col.kind === 'custom') {
      if (col.type === 'photo') return student.customFields?.[col.key] ? 'Photo Uploaded' : '';
      return String(student.customFields?.[col.key] ?? '').trim();
    }
    if (col.key === 'batchYear') return String(student.batchYear || DEFAULT_ACADEMIC_BATCH_YEAR).trim();
    if (col.key === 'year') return String(student.year || '1st Year').trim();
    if (col.key === 'category') return String(student.category || 'OPEN').trim();
    return String(student[col.key] ?? '').trim();
  }

  _toggleStudentSort(colKey) {
    if (!colKey || colKey === 'photo') return;
    if (this.studentSort.key === colKey) {
      this.studentSort.dir = this.studentSort.dir === 'asc' ? 'desc' : 'asc';
    } else {
      this.studentSort = { key: colKey, dir: 'asc' };
    }
    this._renderStudentsTab();
  }

  _getFilteredSortedStudents() {
    const allStudents = masterRegistry.getStudents();
    const activeCols = masterRegistry.getStudentColumnsSchema().allActive;
    const query = cleanDocUpper(document.getElementById('masterStudentSearch')?.value);
    const yearFilter = document.getElementById('masterStudentFilterYear')?.value || 'ALL';
    const courseFilter = document.getElementById('masterStudentFilterCourse')?.value || 'ALL';

    const filtered = allStudents.filter(s => {
      if (yearFilter !== 'ALL' && (s.year || '1st Year') !== yearFilter) return false;
      if (courseFilter !== 'ALL' && (s.course || '') !== courseFilter) return false;
      if (!query) return true;
      const customMatch = Object.values(s.customFields || {}).some(v => cleanDocUpper(v).includes(query));
      return customMatch ||
        cleanDocUpper(s.name).includes(query) ||
        cleanDocUpper(s.admissionNo).includes(query) ||
        cleanDocUpper(s.rollNo).includes(query) ||
        cleanDocUpper(s.batchYear).includes(query) ||
        cleanDocUpper(s.course).includes(query) ||
        cleanDocUpper(s.category).includes(query) ||
        cleanDocUpper(s.aadhaarNo).includes(query);
    });

    if (this.studentSort?.key && this.studentSort.key !== 'default') {
      const sortCol = activeCols.find(c => c.key === this.studentSort.key);
      if (sortCol) {
        const mult = this.studentSort.dir === 'desc' ? -1 : 1;
        filtered.sort((a, b) => {
          const va = this._getStudentColumnRawValue(a, sortCol);
          const vb = this._getStudentColumnRawValue(b, sortCol);
          if (!va && !vb) return 0;
          if (!va) return 1;
          if (!vb) return -1;
          return va.localeCompare(vb, undefined, { numeric: true, sensitivity: 'base' }) * mult;
        });
      }
    }

    return filtered;
  }

  _renderStudentsTab() {
    const allStudents = masterRegistry.getStudents();
    const schema = masterRegistry.getStudentColumnsSchema();
    const activeCols = schema.allActive;

    const colCountBadge = document.getElementById('masterColumnsActiveCount');
    if (colCountBadge) {
      colCountBadge.textContent = String(activeCols.length);
    }

    // Update dynamic Course filter options
    const courseSel = document.getElementById('masterStudentFilterCourse');
    if (courseSel) {
      const prevCourse = courseSel.value || 'ALL';
      const uniqueCourses = Array.from(new Set(allStudents.map(s => String(s.course || '').trim()).filter(Boolean))).sort();
      courseSel.textContent = '';
      const allOpt = el('option', '', 'All Courses');
      allOpt.value = 'ALL';
      courseSel.appendChild(allOpt);
      uniqueCourses.forEach(c => {
        const opt = el('option', '', c);
        opt.value = c;
        if (c === prevCourse) opt.selected = true;
        courseSel.appendChild(opt);
      });
    }

    const filtered = this._getFilteredSortedStudents();

    // Sync Bulk Bar visibility
    const bulkBar = document.getElementById('masterStudentBulkBar');
    const bulkLabel = document.getElementById('masterBulkSelectedLabel');
    if (bulkBar) {
      if (this.selectedStudentIds.size > 0) {
        bulkBar.classList.remove('hidden');
        bulkBar.classList.add('flex');
        if (bulkLabel) bulkLabel.textContent = `${this.selectedStudentIds.size} Selected`;
      } else {
        bulkBar.classList.add('hidden');
        bulkBar.classList.remove('flex');
      }
    }

    // Build Sticky Tinted Click-to-Sort Table Head dynamically
    const thead = document.getElementById('masterStudentsTableHead');
    if (thead) {
      thead.textContent = '';
      const trH = el('tr');
      const chkTh = el('th', 'py-2.5 px-2.5 w-8 text-center');
      const chkAll = el('input', 'w-3.5 h-3.5 cursor-pointer');
      chkAll.type = 'checkbox';
      chkAll.id = 'masterStudentSelectAll';
      chkAll.checked = filtered.length > 0 && filtered.every(s => this.selectedStudentIds.has(s.id));
      chkAll.addEventListener('change', (e) => {
        if (e.target.checked) filtered.forEach(s => this.selectedStudentIds.add(s.id));
        else filtered.forEach(s => this.selectedStudentIds.delete(s.id));
        this._renderStudentsTab();
      });
      chkTh.appendChild(chkAll);
      trH.appendChild(chkTh);

      trH.appendChild(el('th', 'py-2.5 px-2 whitespace-nowrap w-10', 'Sr.'));

      activeCols.forEach(col => {
        if (col.key === 'photo') {
          trH.appendChild(el('th', 'py-2.5 px-2 text-center whitespace-nowrap', col.label));
          return;
        }
        const isActiveSort = this.studentSort?.key === col.key;
        const th = el(
          'th',
          `py-2.5 px-2 whitespace-nowrap cursor-pointer select-none transition-colors hover:bg-indigo-100/80 dark:hover:bg-slate-700/70 ${isActiveSort ? 'bg-indigo-100/90 dark:bg-slate-700 text-indigo-800 dark:text-blue-300' : (col.kind === 'custom' ? 'text-indigo-700 dark:text-indigo-300' : '')}`
        );
        th.title = `Click to sort by ${col.label}`;
        th.dataset.sortColKey = col.key;
        const inner = el('span', 'inline-flex items-center gap-1');
        inner.appendChild(el('span', '', col.label));
        const iconName = isActiveSort
          ? (this.studentSort.dir === 'asc' ? 'arrow_upward' : 'arrow_downward')
          : 'unfold_more';
        const iconSpan = el('span', `material-symbols-outlined text-[13px] ${isActiveSort ? 'opacity-100' : 'opacity-40'}`, iconName);
        inner.appendChild(iconSpan);
        th.appendChild(inner);
        th.addEventListener('click', () => this._toggleStudentSort(col.key));
        trH.appendChild(th);
      });

      trH.appendChild(el('th', 'py-2.5 px-3 text-right whitespace-nowrap', 'Actions'));
      thead.appendChild(trH);
    }

    // Build Table Body
    const tbody = document.getElementById('masterStudentsTableBody');
    if (!tbody) return;
    tbody.textContent = '';

    if (filtered.length === 0) {
      const tr = el('tr');
      const td = el('td', 'py-8 text-center text-secondary text-[12px]', 'No students found matching filters. Click "+ Add Student" or "Import Excel / CSV".');
      td.colSpan = 3 + activeCols.length;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((s, idx) => {
      const isChecked = this.selectedStudentIds.has(s.id);
      const tr = el('tr', `hover:bg-indigo-50/35 dark:hover:bg-slate-800/40 border-b border-outline-variant/20 ${isChecked ? 'bg-indigo-50/60 dark:bg-indigo-950/30' : ''}`);

      const chkTd = el('td', 'py-2 px-2.5 text-center');
      const chk = el('input', 'w-3.5 h-3.5 cursor-pointer');
      chk.type = 'checkbox';
      chk.checked = isChecked;
      chk.addEventListener('change', (e) => {
        if (e.target.checked) this.selectedStudentIds.add(s.id);
        else this.selectedStudentIds.delete(s.id);
        this._renderStudentsTab();
      });
      chkTd.appendChild(chk);
      tr.appendChild(chkTd);

      tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[11px] text-secondary', String(idx + 1)));

      activeCols.forEach(col => {
        if (col.key === 'photo') {
          const photoTd = el('td', 'py-2 px-2 text-center');
          if (s.photoDataUrl) {
            const img = el('img', 'w-7 h-7 rounded-lg object-cover border border-outline-variant/50 mx-auto');
            img.src = s.photoDataUrl;
            photoTd.appendChild(img);
          } else {
            const initials = (s.name || 'S').split(' ').slice(0, 2).map(w => w[0] || '').join('');
            photoTd.appendChild(el('div', 'w-7 h-7 rounded-lg bg-primary/15 text-primary font-bold text-[10px] flex items-center justify-center mx-auto', initials));
          }
          tr.appendChild(photoTd);
        } else if (col.key === 'name') {
          tr.appendChild(el('td', 'py-2 px-2 font-bold text-[11.5px] text-on-surface uppercase max-w-[210px] truncate', s.name));
        } else if (col.key === 'batchYear') {
          tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300 whitespace-nowrap', s.batchYear || DEFAULT_ACADEMIC_BATCH_YEAR));
        } else if (col.key === 'year') {
          tr.appendChild(el('td', 'py-2 px-2 text-[11px] font-semibold text-secondary whitespace-nowrap', s.year || '1st Year'));
        } else if (col.key === 'rollNo') {
          tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[11px] font-bold text-primary whitespace-nowrap', s.rollNo || '—'));
        } else if (col.key === 'category') {
          const catTd = el('td', 'py-2 px-2');
          catTd.appendChild(el('span', 'px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[10px] font-bold', s.category || 'OPEN'));
          tr.appendChild(catTd);
        } else if (col.kind === 'custom' && col.type === 'photo') {
          const photoTd = el('td', 'py-2 px-2 text-center');
          const url = s.customFields?.[col.key] || '';
          if (url) {
            const img = el('img', 'w-7 h-7 rounded-lg object-cover border border-outline-variant/50 mx-auto');
            img.src = url;
            photoTd.appendChild(img);
          } else {
            photoTd.appendChild(el('span', 'text-[10.5px] text-secondary', '—'));
          }
          tr.appendChild(photoTd);
        } else if (col.kind === 'custom') {
          tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[10.5px] text-on-surface whitespace-nowrap', s.customFields?.[col.key] || '—'));
        } else {
          const val = s[col.key] || '—';
          const cls = (col.key === 'course')
            ? 'py-2 px-2 text-[11px] whitespace-nowrap'
            : 'py-2 px-2 font-mono-code text-[10.5px] text-secondary whitespace-nowrap';
          tr.appendChild(el('td', cls, val));
        }
      });

      const actTd = el('td', 'py-2 px-3 text-right whitespace-nowrap');
      const btnEdit = el('button', 'px-2 py-1 rounded bg-surface-container hover:bg-primary/15 text-primary text-[11px] font-bold mr-1 cursor-pointer', 'Edit');
      btnEdit.type = 'button';
      btnEdit.addEventListener('click', () => this._openStudentForm(s));

      const btnDel = el('button', 'px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer', 'Delete');
      btnDel.type = 'button';
      btnDel.addEventListener('click', () => {
        masterRegistry.moveStudentToRecycleBin(s.id, true);
        const binId = masterRegistry._lastDeletedBinId;
        this.selectedStudentIds.delete(s.id);
        this._renderStudentsTab();
        this._updateHeaderCounts();
        this._pushUndo(`Delete ${s.name}`, () => {
          if (binId) masterRegistry.restoreMasterRecycleItem(binId, true);
          return `Restored "${s.name}" back to Student List.`;
        });
        this._showDeleteUndoToast('Moved to Recycle Bin', `"${s.name}" moved safely to Recycle Bin.`, 'info');
      });
      actTd.appendChild(btnEdit);
      actTd.appendChild(btnDel);
      tr.appendChild(actTd);
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);
  }

  // =========================================================================
  // TAB 2: DOCUMENT LIST (Search, Filter, Sort + Coded Pool)
  // =========================================================================

  _triggerDocFormShake() {
    const card = document.getElementById('masterDocFormCard');
    if (card && !card.classList.contains('hidden')) {
      card.classList.remove('docmitra-shake');
      void card.offsetWidth;
      card.classList.add('docmitra-shake');
      setTimeout(() => card.classList.remove('docmitra-shake'), 500);
    }
    this._triggerModalShake();
  }

  _bindDocTab() {
    document.getElementById('masterDocSearch')?.addEventListener('input', () => this._renderDocsTab());
    document.getElementById('masterDocFilter')?.addEventListener('change', () => this._renderDocsTab());
    document.getElementById('masterDocSort')?.addEventListener('change', () => this._renderDocsTab());
    document.getElementById('btnMasterAddDoc')?.addEventListener('click', () => this._openDocForm(null));
    document.getElementById('btnCancelMasterDocForm')?.addEventListener('click', () => {
      document.getElementById('masterDocFormCard')?.classList.add('hidden');
      this.editingDocId = null;
      this.editingDocOldName = '';
      this._docKeywordsManualEdited = false;
      this._lastDocConflictSig = '';
    });
    document.getElementById('btnSaveMasterDocForm')?.addEventListener('click', () => this._saveDocForm());

    const onNameOrCodeInput = () => {
      if (!this.editingDocId && !this._docKeywordsManualEdited) {
        this._autoFillUniqueDocKeywords();
      }
      this._validateDocFormLive({ shakeOnNewConflict: true });
    };
    document.getElementById('masterDocOfficialName')?.addEventListener('input', onNameOrCodeInput);
    document.getElementById('masterDocShortCode')?.addEventListener('input', onNameOrCodeInput);
    document.getElementById('masterDocAliases')?.addEventListener('input', () => {
      this._validateDocFormLive({ shakeOnNewConflict: true });
    });
    document.getElementById('masterDocKeywords')?.addEventListener('input', () => {
      this._docKeywordsManualEdited = true;
      this._renderDocKeywordChips();
      this._validateDocFormLive({ shakeOnNewConflict: true });
    });
    document.getElementById('btnAutoGenMasterDocKws')?.addEventListener('click', () => {
      this._docKeywordsManualEdited = false;
      this._autoFillUniqueDocKeywords();
      this._validateDocFormLive({ shakeOnNewConflict: false });
    });
  }

  _autoFillUniqueDocKeywords() {
    const officialName = cleanDocUpper(document.getElementById('masterDocOfficialName')?.value);
    const shortCode = cleanDocUpper(document.getElementById('masterDocShortCode')?.value);
    const kwInput = document.getElementById('masterDocKeywords');
    if (!kwInput) return;
    if (!officialName) {
      kwInput.value = '';
      this._renderDocKeywordChips();
      return;
    }
    const existingKws = String(kwInput.value || '')
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);
    const autoKws = masterRegistry.generateUniqueKeywordsForDoc(officialName, shortCode, this.editingDocId || '');
    const merged = this._docKeywordsManualEdited
      ? Array.from(new Set([...existingKws, ...autoKws]))
      : autoKws;
    kwInput.value = merged.join(', ');
    this._renderDocKeywordChips();
  }

  _readDocFormValues() {
    const officialName = cleanDocUpper(document.getElementById('masterDocOfficialName')?.value);
    const shortCode = cleanDocUpper(document.getElementById('masterDocShortCode')?.value);
    const keywords = Array.from(new Set(
      String(document.getElementById('masterDocKeywords')?.value || '')
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean)
    ));
    const aliases = Array.from(new Set(
      String(document.getElementById('masterDocAliases')?.value || '')
        .split(',')
        .map(s => cleanDocUpper(s))
        .filter(Boolean)
    ));
    const badge = document.getElementById('masterDocBadge')?.value || '';
    return { officialName, shortCode, keywords, aliases, badge };
  }

  _renderDocKeywordChips(conflictSet = null) {
    const chipsHost = document.getElementById('masterDocKeywordsChips');
    const kwInput = document.getElementById('masterDocKeywords');
    if (!chipsHost || !kwInput) return;

    const { keywords } = this._readDocFormValues();
    let badKws = conflictSet;
    if (!badKws) {
      const val = masterRegistry.validateDocumentInput({
        id: this.editingDocId || '',
        oldName: this.editingDocOldName || '',
        ...this._readDocFormValues(),
        mode: this.editingDocId ? 'edit' : 'add'
      });
      badKws = new Map(val.keywordConflicts.map(c => [c.keyword, c.docName]));
    }

    chipsHost.textContent = '';
    keywords.forEach((kw) => {
      const owner = badKws.get(kw);
      const pill = el(
        'span',
        owner
          ? 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 border border-rose-400 text-rose-800 text-[10.5px] font-bold shadow-2xs'
          : 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10.5px] font-semibold'
      );
      if (owner) pill.title = `Duplicate keyword already used in ${owner}`;
      pill.appendChild(document.createTextNode(owner ? `⚠ ${kw}` : kw));

      const rm = el(
        'button',
        owner
          ? 'ml-0.5 text-rose-700 hover:text-rose-950 font-extrabold cursor-pointer leading-none'
          : 'ml-0.5 text-indigo-500 hover:text-rose-600 font-extrabold cursor-pointer leading-none',
        '×'
      );
      rm.type = 'button';
      rm.title = `Remove keyword "${kw}"`;
      rm.addEventListener('click', () => {
        const nextKws = this._readDocFormValues().keywords.filter(k => k !== kw);
        kwInput.value = nextKws.join(', ');
        this._docKeywordsManualEdited = true;
        this._validateDocFormLive({ shakeOnNewConflict: false });
      });
      pill.appendChild(rm);
      chipsHost.appendChild(pill);
    });
  }

  _validateDocFormLive({ shakeOnNewConflict = false } = {}) {
    const vals = this._readDocFormValues();
    const mode = this.editingDocId ? 'edit' : 'add';
    const validation = masterRegistry.validateDocumentInput({
      id: this.editingDocId || '',
      oldName: this.editingDocOldName || '',
      ...vals,
      mode
    });

    const nameInput = document.getElementById('masterDocOfficialName');
    const codeInput = document.getElementById('masterDocShortCode');
    const kwInput = document.getElementById('masterDocKeywords');
    const aliasInput = document.getElementById('masterDocAliases');
    const nameErr = document.getElementById('masterDocNameError');
    const codeErr = document.getElementById('masterDocCodeError');
    const kwErr = document.getElementById('masterDocKeywordError');
    const aliasErr = document.getElementById('masterDocAliasError');
    const hintEl = document.getElementById('masterDocFormStatusHint');
    const saveBtn = document.getElementById('btnSaveMasterDocForm');

    const toggleErr = (input, errEl, msg) => {
      if (input) {
        input.classList.toggle('border-rose-500', Boolean(msg));
        input.classList.toggle('ring-1', Boolean(msg));
        input.classList.toggle('ring-rose-400', Boolean(msg));
      }
      if (errEl) {
        errEl.textContent = msg || '';
        errEl.classList.toggle('hidden', !msg);
      }
    };

    const nameMsg = validation.nameConflict
      ? `❌ Duplicate Name: "${vals.officialName}" already exists${validation.nameConflict.docName !== vals.officialName ? ` (alias of "${validation.nameConflict.docName}")` : ''}.`
      : '';
    const codeMsg = validation.codeConflict
      ? `❌ Duplicate Code: "${validation.codeConflict.code}" is already used in "${validation.codeConflict.docName}".`
      : '';
    const kwMsg = validation.keywordConflicts.length > 0
      ? `❌ Duplicate Keyword(s): ${validation.keywordConflicts.map(c => `"${c.keyword}" (used in ${c.docName})`).join(', ')} — delete to save.`
      : '';
    const aliasMsg = validation.aliasConflicts.length > 0
      ? `❌ Duplicate Alias: ${validation.aliasConflicts.map(c => `"${c.alias}" (used in ${c.docName})`).join(', ')}.`
      : '';

    toggleErr(nameInput, nameErr, nameMsg);
    toggleErr(codeInput, codeErr, codeMsg);
    toggleErr(kwInput, kwErr, kwMsg);
    toggleErr(aliasInput, aliasErr, aliasMsg);

    const conflictMap = new Map(validation.keywordConflicts.map(c => [c.keyword, c.docName]));
    this._renderDocKeywordChips(conflictMap);

    const hasConflict = Boolean(nameMsg || codeMsg || kwMsg || aliasMsg);
    const conflictSig = `${nameMsg}|${codeMsg}|${kwMsg}|${aliasMsg}`;
    if (hasConflict && shakeOnNewConflict && conflictSig !== this._lastDocConflictSig) {
      this._triggerDocFormShake();
    }
    this._lastDocConflictSig = conflictSig;

    if (hintEl) {
      if (hasConflict) {
        hintEl.textContent = '⚠ Resolve duplicate/overlapping entries above before saving.';
        hintEl.className = 'text-[11px] font-bold text-rose-600';
      } else if (vals.officialName) {
        hintEl.textContent = `✓ ${vals.keywords.length} unique smart keyword(s) ready.`;
        hintEl.className = 'text-[11px] font-semibold text-emerald-700';
      } else {
        hintEl.textContent = '';
      }
    }

    if (saveBtn) {
      saveBtn.dataset.locked = hasConflict ? 'true' : 'false';
      saveBtn.classList.toggle('opacity-55', hasConflict);
      saveBtn.classList.toggle('bg-slate-400', hasConflict);
      saveBtn.classList.toggle('hover:bg-slate-400', hasConflict);
      saveBtn.classList.toggle('bg-emerald-600', !hasConflict);
      saveBtn.classList.toggle('hover:bg-emerald-500', !hasConflict);
    }

    return validation;
  }

  _openDocForm(doc = null) {
    const card = document.getElementById('masterDocFormCard');
    if (!card) return;
    this.editingDocId = doc?.id || null;
    this.editingDocOldName = doc?.officialName || '';
    this._docKeywordsManualEdited = Boolean(doc);
    this._lastDocConflictSig = '';

    const setVal = (id, v) => {
      const node = document.getElementById(id);
      if (node) node.value = v || '';
    };
    setVal('masterDocOfficialName', doc?.officialName || '');
    setVal('masterDocShortCode', doc?.shortCode || '');
    setVal('masterDocKeywords', (doc?.keywords || []).join(', '));
    setVal('masterDocAliases', (doc?.aliases || []).join(', '));
    setVal('masterDocBadge', doc?.badge || 'necessary');

    card.classList.remove('hidden');
    this._validateDocFormLive({ shakeOnNewConflict: false });
    document.getElementById('masterDocOfficialName')?.focus();
  }

  _saveDocForm() {
    const { officialName, shortCode, keywords, aliases, badge } = this._readDocFormValues();
    if (!officialName) {
      this._triggerDocFormShake();
      toast.show('Document Name Required', 'Enter Official Document Name.', 'warning');
      document.getElementById('masterDocOfficialName')?.focus();
      return;
    }

    const validation = this._validateDocFormLive({ shakeOnNewConflict: false });
    if (!validation.valid) {
      this._triggerDocFormShake();
      if (validation.nameConflict) {
        toast.show('Duplicate Document Name', `"${officialName}" already exists in Document List.`, 'error');
        document.getElementById('masterDocOfficialName')?.focus();
      } else if (validation.codeConflict) {
        toast.show('Duplicate Short Code', `"${validation.codeConflict.code}" is already used in "${validation.codeConflict.docName}".`, 'error');
        document.getElementById('masterDocShortCode')?.focus();
      } else if (validation.keywordConflicts.length > 0) {
        const first = validation.keywordConflicts[0];
        toast.show('Duplicate Keyword Blocked', `"${first.keyword}" is already used in "${first.docName}". Delete it before saving.`, 'error');
        document.getElementById('masterDocKeywords')?.focus();
      } else if (validation.aliasConflicts.length > 0) {
        const firstAl = validation.aliasConflicts[0];
        toast.show('Duplicate Alias Blocked', `"${firstAl.alias}" is already used in "${firstAl.docName}".`, 'error');
        document.getElementById('masterDocAliases')?.focus();
      }
      return;
    }

    const res = masterRegistry.upsertDocument({
      id: this.editingDocId || '',
      oldName: this.editingDocOldName,
      officialName,
      shortCode,
      keywords,
      aliases,
      badge,
      mode: this.editingDocId ? 'edit' : 'add',
      rejectDuplicate: true
    });

    if (res?.error === 'validation-failed') {
      this._triggerDocFormShake();
      this._validateDocFormLive({ shakeOnNewConflict: false });
      toast.show('Duplicate Blocked', 'Resolve duplicate fields before saving.', 'error');
      return;
    }

    document.getElementById('masterDocFormCard')?.classList.add('hidden');
    this.editingDocId = null;
    this.editingDocOldName = '';
    this._docKeywordsManualEdited = false;
    this._lastDocConflictSig = '';
    this._renderDocsTab();
    this._updateHeaderCounts();
    toast.show('Master Document Synced', `"${officialName}" [${shortCode || 'NO CODE'}] updated across all tools.`, 'success');
  }

  _renderDocsTab() {
    const tbody = document.getElementById('masterDocsTableBody');
    if (!tbody) return;
    tbody.textContent = '';

    const query = cleanDocUpper(document.getElementById('masterDocSearch')?.value);
    const filter = document.getElementById('masterDocFilter')?.value || 'all';
    const sortBy = document.getElementById('masterDocSort')?.value || 'default';

    let docs = masterRegistry.getDocuments().filter(d => {
      if (filter === 'coded' && !d.shortCode) return false;
      if (filter === 'missing_code' && Boolean(d.shortCode)) return false;
      if (filter === 'necessary' && d.badge !== 'necessary') return false;
      if (filter === 'optional' && d.badge !== 'optional') return false;
      if (!query) return true;
      return d.officialName.includes(query) ||
        d.shortCode.includes(query) ||
        d.keywords.some(k => k.toUpperCase().includes(query)) ||
        d.aliases.some(a => a.includes(query));
    });

    if (sortBy === 'name-asc') docs.sort((a, b) => a.officialName.localeCompare(b.officialName));
    else if (sortBy === 'code-asc') docs.sort((a, b) => (a.shortCode || 'ZZZ').localeCompare(b.shortCode || 'ZZZ'));

    if (docs.length === 0) {
      const tr = el('tr');
      const td = el('td', 'py-6 text-center text-secondary text-[12px]', 'No documents match your search/filter.');
      td.colSpan = 6;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    docs.forEach((doc, idx) => {
      const tr = el('tr', 'hover:bg-surface-container-low/70 border-b border-outline-variant/20');
      tr.appendChild(el('td', 'py-2 px-3 font-mono-code text-[11px] text-secondary', String(idx + 1)));

      const titleTd = el('td', 'py-2 px-3');
      titleTd.appendChild(el('div', 'font-bold text-[12px] text-on-surface', doc.officialName));
      if (doc.aliases.length > 0) {
        titleTd.appendChild(el('div', 'text-[10px] text-secondary', `Aliases: ${doc.aliases.join(', ')}`));
      }
      tr.appendChild(titleTd);

      const codeTd = el('td', 'py-2 px-3');
      codeTd.appendChild(
        el(
          'span',
          doc.shortCode
            ? 'px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono-code text-[11px] font-bold'
            : 'px-2 py-0.5 rounded bg-rose-50 text-rose-600 border border-rose-200 font-mono-code text-[10px] font-bold',
          doc.shortCode || 'MISSING'
        )
      );
      tr.appendChild(codeTd);

      tr.appendChild(el('td', 'py-2 px-3 text-[11px] text-secondary max-w-[240px] truncate', doc.keywords.join(', ')));

      const badgeTd = el('td', 'py-2 px-3');
      const bCls = doc.badge === 'necessary'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : (doc.badge === 'optional' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-500 border-slate-200');
      badgeTd.appendChild(el('span', `px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${bCls}`, doc.badge || 'None'));
      tr.appendChild(badgeTd);

      const actTd = el('td', 'py-2 px-3 text-right whitespace-nowrap');
      const btnEdit = el('button', 'px-2 py-1 rounded bg-surface-container hover:bg-primary/15 text-primary text-[11px] font-bold mr-1 cursor-pointer', 'Edit');
      btnEdit.type = 'button';
      btnEdit.addEventListener('click', () => this._openDocForm(doc));

      const btnDel = el('button', 'px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer', 'Delete');
      btnDel.type = 'button';
      btnDel.addEventListener('click', () => {
        const res = masterRegistry.deleteDocument(doc.id);
        this._renderDocsTab();
        this._updateHeaderCounts();
        if (res?.deleted) {
          this._pushUndo(`Delete ${doc.officialName}`, () => {
            if (res.binId) masterRegistry.restoreMasterRecycleItem(res.binId, true);
            return `Restored "${doc.officialName}" along with Presets & Links.`;
          });
          if (res.removedFromPresets?.length > 0 || res.unlinkedRules?.length > 0) {
            this._triggerModalShake();
            const parts = [`Moved "${doc.officialName}" to Recycle Bin`];
            if (res.removedFromPresets.length > 0) parts.push(`Presets: ${res.removedFromPresets.join(', ')}`);
            if (res.unlinkedRules.length > 0) parts.push(`Links: ${res.unlinkedRules.length}`);
            this._showDeleteUndoToast('Moved to Recycle Bin', parts.join(' • '), 'warning');
          } else {
            this._showDeleteUndoToast('Moved to Recycle Bin', `"${doc.officialName}" moved to Recycle Bin.`, 'info');
          }
        }
      });
      actTd.appendChild(btnEdit);
      actTd.appendChild(btnDel);
      tr.appendChild(actTd);
      tbody.appendChild(tr);
    });
  }

  // =========================================================================
  // TAB 3: PRESET LIST (Drag Reorder + Save Existing vs Save New Preset)
  // =========================================================================

  _syncSavePresetButtonState() {
    const saveBtn = document.getElementById('btnMasterSavePreset');
    if (!saveBtn) return;
    const labelSpan = saveBtn.querySelector('span:last-child');
    if (labelSpan) {
      labelSpan.textContent = this.presetDirty ? 'Save Preset *' : 'Save Preset';
    }
    saveBtn.classList.toggle('ring-2', this.presetDirty);
    saveBtn.classList.toggle('ring-emerald-300', this.presetDirty);
  }

  _bindPresetTab() {
    document.getElementById('masterPresetSelect')?.addEventListener('change', (e) => {
      this.selectedPreset = e.target.value;
      this.presetDraftDocs = null;
      this.presetDirty = false;
      document.getElementById('masterRenamePresetRow')?.classList.add('hidden');
      masterRegistry.setActivePreset(this.selectedPreset);
      this._renderPresetsTab();
    });
    document.getElementById('masterPresetDocSearch')?.addEventListener('input', () => this._renderPresetsTab());
    document.getElementById('masterPresetDocSort')?.addEventListener('change', () => this._renderPresetsTab());

    document.getElementById('btnMasterRenamePreset')?.addEventListener('click', () => {
      const row = document.getElementById('masterRenamePresetRow');
      const inp = document.getElementById('masterRenamePresetInput');
      if (!row || !this.selectedPreset) return;
      row.classList.toggle('hidden');
      if (!row.classList.contains('hidden') && inp) {
        inp.value = this.selectedPreset;
        inp.focus();
        inp.select();
      }
    });

    const confirmRename = () => {
      const inp = document.getElementById('masterRenamePresetInput');
      const newName = cleanDocUpper(inp?.value);
      const oldName = this.selectedPreset;
      if (!oldName || !newName) {
        toast.show('Enter Preset Name', 'Type the updated Preset name.', 'warning');
        inp?.focus();
        return;
      }
      if (newName === oldName) {
        document.getElementById('masterRenamePresetRow')?.classList.add('hidden');
        return;
      }
      if (masterRegistry.getPresetsMap()[newName]) {
        toast.show('Name Already Exists', `"${newName}" already exists.`, 'warning');
        inp?.focus();
        return;
      }
      const ok = masterRegistry.renamePreset(oldName, newName);
      if (!ok) {
        toast.show('Rename Failed', 'Could not rename Preset.', 'error');
        return;
      }
      this.selectedPreset = newName;
      if (this.selectedPrintSetPreset === oldName) this.selectedPrintSetPreset = newName;
      document.getElementById('masterRenamePresetRow')?.classList.add('hidden');
      this._renderPresetsTab();
      this._updateHeaderCounts();
      toast.show('Preset Renamed', `Renamed "${oldName}" → "${newName}" everywhere.`, 'success');
    };

    document.getElementById('btnMasterConfirmRenamePreset')?.addEventListener('click', confirmRename);
    document.getElementById('masterRenamePresetInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmRename();
      } else if (e.key === 'Escape') {
        document.getElementById('masterRenamePresetRow')?.classList.add('hidden');
      }
    });
    document.getElementById('btnMasterCancelRenamePreset')?.addEventListener('click', () => {
      document.getElementById('masterRenamePresetRow')?.classList.add('hidden');
    });

    document.getElementById('btnMasterSavePreset')?.addEventListener('click', () => {
      if (!this.selectedPreset) return;
      const docsToSave = Array.isArray(this.presetDraftDocs)
        ? [...this.presetDraftDocs]
        : [...(masterRegistry.getPresetsMap()[this.selectedPreset] || [])];
      masterRegistry.upsertPreset(this.selectedPreset, docsToSave, true);
      this.presetDraftDocs = [...(masterRegistry.getPresetsMap()[this.selectedPreset] || docsToSave)];
      this.presetDirty = false;
      this._renderPresetsTab();
      this._updateHeaderCounts();
      toast.show('Existing Preset Saved', `Updated "${this.selectedPreset}" (${this.presetDraftDocs.length} Docs) everywhere.`, 'success');
    });

    document.getElementById('btnMasterNewPreset')?.addEventListener('click', () => {
      const input = document.getElementById('masterNewPresetInput');
      const raw = cleanDocUpper(input?.value);
      if (!raw) {
        toast.show('Enter New Preset Name', 'Type a new preset name next to Save New Preset.', 'warning');
        input?.focus();
        return;
      }
      const existing = masterRegistry.getPresetsMap()[raw];
      if (existing) {
        toast.show('Preset Already Exists', `"${raw}" already exists. Use Save Preset to update it, or pick a new name.`, 'warning');
        input?.focus();
        return;
      }
      const curList = Array.isArray(this.presetDraftDocs)
        ? [...this.presetDraftDocs]
        : [...(masterRegistry.getPresetsMap()[this.selectedPreset] || [])];
      masterRegistry.upsertPreset(raw, curList, true);
      this.selectedPreset = raw;
      this.presetDraftDocs = [...(masterRegistry.getPresetsMap()[raw] || curList)];
      this.presetDirty = false;
      if (input) input.value = '';
      this._renderPresetsTab();
      this._updateHeaderCounts();
      toast.show('New Preset Saved', `Copied ${this.presetDraftDocs.length} Docs into "${raw}" across all tools.`, 'success');
    });

    document.getElementById('btnMasterDeletePreset')?.addEventListener('click', () => {
      if (!this.selectedPreset) return;
      if (Object.keys(masterRegistry.getPresetsMap()).length <= 1) {
        toast.show('Cannot Delete', 'At least 1 Master Preset must remain.', 'warning');
        return;
      }
      const target = this.selectedPreset;
      const ok = masterRegistry.deletePreset(target);
      const binId = masterRegistry._lastDeletedBinId;
      this.selectedPreset = masterRegistry.getActivePresetName();
      if (this.selectedPrintSetPreset === target) {
        this.selectedPrintSetPreset = this.selectedPreset;
      }
      this.presetDraftDocs = null;
      this.presetDirty = false;
      document.getElementById('masterRenamePresetRow')?.classList.add('hidden');
      this._renderPresetsTab();
      this._updateHeaderCounts();
      if (ok) {
        this._pushUndo(`Delete ${target}`, () => {
          if (binId) masterRegistry.restoreMasterRecycleItem(binId, true);
          this.selectedPreset = target;
          return `Restored Preset "${target}" & Print Sets cleanly.`;
        });
        this._showDeleteUndoToast('Preset in Recycle Bin', `Moved Preset "${target}" to Recycle Bin.`, 'info');
      }
    });

    document.getElementById('btnMasterAddDocToPreset')?.addEventListener('click', () => {
      const picker = document.getElementById('masterPresetAddDocSelect');
      const docName = cleanDocUpper(picker?.value);
      if (!docName || !this.selectedPreset) return;
      const list = Array.isArray(this.presetDraftDocs)
        ? [...this.presetDraftDocs]
        : [...(masterRegistry.getPresetsMap()[this.selectedPreset] || [])];
      if (list.includes(docName)) {
        toast.show('Already in Preset', `"${docName}" is already in "${this.selectedPreset}".`, 'warning');
        return;
      }
      this.presetDraftDocs = [...list, docName];
      this.presetDirty = true;
      this._renderPresetsTab();
      toast.show('Document Added', `Added "${docName}" — click "Save Preset" or "Save New Preset".`, 'info');
    });
  }

  _attachPresetPointerDrag(row, idx, listHost) {
    let startY = 0;
    let dragging = false;
    let targetSlot = null;
    let ghostEl = null;

    const clearIndicators = () => {
      listHost.querySelectorAll('.master-preset-doc-row').forEach(r => {
        r.classList.remove('border-t-2', 'border-b-2', 'border-primary', 'bg-blue-50/60');
      });
    };

    const onMove = (e) => {
      if (!dragging && Math.abs(e.clientY - startY) < 5) return;
      if (!dragging) {
        dragging = true;
        row.classList.add('opacity-45', 'border-primary');
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';
        ghostEl = el('div', 'fixed pointer-events-none z-[99999] px-3 py-1.5 rounded-xl bg-white border-2 border-primary shadow-xl text-[11.5px] font-bold text-slate-900', `#${idx + 1} ${this.presetDraftDocs[idx] || ''}`);
        document.body.appendChild(ghostEl);
      }
      if (ghostEl) {
        ghostEl.style.left = `${e.clientX + 12}px`;
        ghostEl.style.top = `${e.clientY + 10}px`;
      }

      const scrollHost = listHost.closest('.overflow-y-auto') || listHost;
      const sRect = scrollHost.getBoundingClientRect();
      if (e.clientY < sRect.top + 48) scrollHost.scrollTop -= 14;
      else if (e.clientY > sRect.bottom - 48) scrollHost.scrollTop += 14;

      clearIndicators();
      targetSlot = null;
      const rows = Array.from(listHost.querySelectorAll('.master-preset-doc-row'));
      let closest = null;
      let minDist = Infinity;
      rows.forEach(item => {
        if (item === row) return;
        const r = item.getBoundingClientRect();
        const dist = Math.abs(e.clientY - (r.top + r.height / 2));
        if (dist < minDist) {
          minDist = dist;
          closest = item;
        }
      });

      if (closest) {
        const cIdx = parseInt(closest.dataset.idx, 10);
        const r = closest.getBoundingClientRect();
        const beforeHalf = e.clientY < (r.top + r.height / 2);
        const slot = beforeHalf ? cIdx : cIdx + 1;
        if (slot !== idx && slot !== idx + 1) {
          targetSlot = slot;
          closest.classList.add(beforeHalf ? 'border-t-2' : 'border-b-2', 'border-primary', 'bg-blue-50/60');
        }
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      row.classList.remove('opacity-45', 'border-primary');
      clearIndicators();
      if (ghostEl?.parentNode) ghostEl.parentNode.removeChild(ghostEl);
      ghostEl = null;
    };

    const onUp = () => {
      cleanup();
      if (dragging && targetSlot !== null) {
        const finalIdx = idx < targetSlot ? targetSlot - 1 : targetSlot;
        if (finalIdx !== idx && finalIdx >= 0 && finalIdx < this.presetDraftDocs.length) {
          const next = [...this.presetDraftDocs];
          const [moved] = next.splice(idx, 1);
          next.splice(finalIdx, 0, moved);
          this.presetDraftDocs = next;
          this.presetDirty = true;
          this._renderPresetsTab();
        }
      }
      dragging = false;
      targetSlot = null;
    };

    const onCancel = () => {
      dragging = false;
      targetSlot = null;
      cleanup();
    };

    row.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('button, input, select')) return;
      startY = e.clientY;
      dragging = false;
      targetSlot = null;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    });
  }

  _renderPresetsTab() {
    const presetsMap = masterRegistry.getPresetsMap();
    const names = Object.keys(presetsMap);
    if (!this.selectedPreset || !presetsMap[this.selectedPreset]) {
      this.selectedPreset = masterRegistry.getActivePresetName() || names[0] || '';
      this.presetDraftDocs = null;
      this.presetDirty = false;
    }

    if (!Array.isArray(this.presetDraftDocs)) {
      this.presetDraftDocs = [...(presetsMap[this.selectedPreset] || [])];
      this.presetDirty = false;
    }

    const selectEl = document.getElementById('masterPresetSelect');
    if (selectEl) {
      const frag = document.createDocumentFragment();
      names.forEach(n => {
        const count = n === this.selectedPreset ? this.presetDraftDocs.length : presetsMap[n].length;
        const opt = el('option', '', `${n} (${count} Docs)`);
        opt.value = n;
        if (n === this.selectedPreset) opt.selected = true;
        frag.appendChild(opt);
      });
      selectEl.textContent = '';
      selectEl.appendChild(frag);
    }

    this._syncSavePresetButtonState();

    const addSelect = document.getElementById('masterPresetAddDocSelect');
    const addBtn = document.getElementById('btnMasterAddDocToPreset');
    const existingInPreset = new Set(this.presetDraftDocs);
    if (addSelect) {
      const availableDocs = masterRegistry.getDocuments().filter(d => !existingInPreset.has(d.officialName));
      const frag = document.createDocumentFragment();
      if (availableDocs.length === 0) {
        const opt = el('option', '', 'All Master Documents Already Added');
        opt.value = '';
        opt.disabled = true;
        opt.selected = true;
        frag.appendChild(opt);
        if (addBtn) addBtn.disabled = true;
      } else {
        availableDocs.forEach((d, i) => {
          const label = d.shortCode ? `${d.officialName} [${d.shortCode}]` : d.officialName;
          const opt = el('option', '', label);
          opt.value = d.officialName;
          if (i === 0) opt.selected = true;
          frag.appendChild(opt);
        });
        if (addBtn) addBtn.disabled = false;
      }
      addSelect.textContent = '';
      addSelect.appendChild(frag);
    }

    const listHost = document.getElementById('masterPresetDocsList');
    if (!listHost) return;
    listHost.textContent = '';

    const docMap = new Map(masterRegistry.getDocuments().map(d => [d.officialName, d]));
    const fullDocs = this.presetDraftDocs;
    const search = cleanDocUpper(document.getElementById('masterPresetDocSearch')?.value);
    const sortMode = document.getElementById('masterPresetDocSort')?.value || 'sequence';

    let viewItems = fullDocs.map((title, idx) => ({
      title,
      origIdx: idx,
      shortCode: docMap.get(title)?.shortCode || ''
    })).filter(item => {
      if (!search) return true;
      return item.title.includes(search) || item.shortCode.includes(search);
    });

    if (sortMode === 'name-asc') viewItems.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortMode === 'code-asc') viewItems.sort((a, b) => (a.shortCode || 'ZZZ').localeCompare(b.shortCode || 'ZZZ'));

    const isFilteredOrSorted = Boolean(search) || sortMode !== 'sequence';

    if (viewItems.length === 0) {
      listHost.appendChild(el('div', 'py-6 text-center text-secondary text-[12px] rounded-xl border border-dashed border-outline-variant/40', 'No documents match your filter in this preset.'));
      return;
    }

    const frag = document.createDocumentFragment();
    viewItems.forEach((item) => {
      const idx = item.origIdx;
      const row = el('div', 'master-preset-doc-row flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 transition-all select-none');
      const left = el('div', 'flex items-center gap-2 min-w-0');
      if (!isFilteredOrSorted) {
        row.dataset.idx = String(idx);
        row.classList.add('cursor-grab', 'active:cursor-grabbing');
        const grip = el('span', 'material-symbols-outlined text-[16px] text-slate-400 hover:text-primary cursor-grab shrink-0', 'drag_indicator');
        grip.title = 'Drag up or down to reorder sequence';
        left.appendChild(grip);
        this._attachPresetPointerDrag(row, idx, listHost);
      }
      left.appendChild(el('span', 'font-mono-code text-[11px] text-secondary w-7 shrink-0', `#${idx + 1}`));
      left.appendChild(el('span', 'font-bold text-[12px] text-on-surface truncate', item.title));
      left.appendChild(
        el(
          'span',
          item.shortCode
            ? 'px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono-code text-[10px] font-bold shrink-0'
            : 'px-1.5 py-0.5 rounded bg-slate-100 text-slate-400 font-mono-code text-[10px] font-bold shrink-0',
          item.shortCode || '—'
        )
      );
      row.appendChild(left);

      const right = el('div', 'flex items-center gap-1 shrink-0');
      if (!isFilteredOrSorted) {
        const btnUp = el('button', 'px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high disabled:opacity-35 text-[11px] font-bold cursor-pointer', '▲');
        btnUp.type = 'button';
        btnUp.disabled = idx === 0;
        btnUp.addEventListener('click', () => {
          const next = [...this.presetDraftDocs];
          const [m] = next.splice(idx, 1);
          next.splice(idx - 1, 0, m);
          this.presetDraftDocs = next;
          this.presetDirty = true;
          this._renderPresetsTab();
        });

        const btnDown = el('button', 'px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high disabled:opacity-35 text-[11px] font-bold cursor-pointer', '▼');
        btnDown.type = 'button';
        btnDown.disabled = idx === fullDocs.length - 1;
        btnDown.addEventListener('click', () => {
          const next = [...this.presetDraftDocs];
          const [m] = next.splice(idx, 1);
          next.splice(idx + 1, 0, m);
          this.presetDraftDocs = next;
          this.presetDirty = true;
          this._renderPresetsTab();
        });
        right.appendChild(btnUp);
        right.appendChild(btnDown);
      }

      const btnRm = el('button', 'px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer', '✕');
      btnRm.type = 'button';
      btnRm.addEventListener('click', () => {
        this.presetDraftDocs = this.presetDraftDocs.filter((_, i) => i !== idx);
        this.presetDirty = true;
        this._renderPresetsTab();
      });

      right.appendChild(btnRm);
      row.appendChild(right);
      frag.appendChild(row);
    });
    listHost.appendChild(frag);
  }

  // =========================================================================
  // TAB 4: PRINT SETS (Dedicated Separate Tab — Matrix Table + Edit/Rename/Delete)
  // =========================================================================

  _bindPrintSetsTab() {
    document.getElementById('masterPrintSetSelect')?.addEventListener('change', (e) => {
      this.selectedNamedSetId = e.target.value;
      document.getElementById('masterRenamePrintSetRow')?.classList.add('hidden');
      this._renderPrintSetsTab();
    });
    document.getElementById('masterPrintSetSearch')?.addEventListener('input', () => this._renderPrintSetsTab());

    document.getElementById('btnMasterEditPrintSet')?.addEventListener('click', () => {
      const target = masterRegistry.getNamedPrintSetById(this.selectedNamedSetId) || masterRegistry.getNamedPrintSets()[0];
      if (!target) {
        toast.show('No Print Set Selected', 'Click + New Print Set first.', 'warning');
        return;
      }
      window.printStudioUI?.openMultiSetModal({
        mode: 'masterhub-edit',
        namedSetId: target.id,
        basePreset: target.basePreset,
        onSaved: (saved) => {
          if (saved?.id) this.selectedNamedSetId = saved.id;
          this._renderPrintSetsTab();
          this._updateHeaderCounts();
        }
      });
    });

    const openNewPrintSetModal = () => {
      const basePreset = this.selectedPreset || masterRegistry.getActivePresetName() || 'ADMISSION';
      window.printStudioUI?.openMultiSetModal({
        mode: 'masterhub-new',
        basePreset,
        onSaved: (saved) => {
          if (saved?.id) this.selectedNamedSetId = saved.id;
          this._renderPrintSetsTab();
          this._updateHeaderCounts();
        }
      });
    };
    document.getElementById('btnMasterNewPrintSet')?.addEventListener('click', openNewPrintSetModal);
    document.getElementById('btnMasterEmptyCreatePrintSet')?.addEventListener('click', openNewPrintSetModal);

    document.getElementById('btnMasterRenamePrintSet')?.addEventListener('click', () => {
      const target = masterRegistry.getNamedPrintSetById(this.selectedNamedSetId);
      const row = document.getElementById('masterRenamePrintSetRow');
      const inp = document.getElementById('masterRenamePrintSetInput');
      if (!target || !row) return;
      row.classList.toggle('hidden');
      if (!row.classList.contains('hidden') && inp) {
        inp.value = target.name;
        inp.focus();
        inp.select();
      }
    });

    const confirmRenamePrintSet = () => {
      const target = masterRegistry.getNamedPrintSetById(this.selectedNamedSetId);
      const inp = document.getElementById('masterRenamePrintSetInput');
      const newName = cleanDocUpper(inp?.value);
      if (!target || !newName) {
        toast.show('Enter Print Set Name', 'Type a new Print Set name.', 'warning');
        inp?.focus();
        return;
      }
      if (newName === target.name) {
        document.getElementById('masterRenamePrintSetRow')?.classList.add('hidden');
        return;
      }
      const ok = masterRegistry.renameNamedPrintSet(target.id, newName);
      if (!ok) {
        toast.show('Name Already Exists', `"${newName}" is already used by another Print Set.`, 'warning');
        inp?.focus();
        return;
      }
      document.getElementById('masterRenamePrintSetRow')?.classList.add('hidden');
      this._renderPrintSetsTab();
      this._updateHeaderCounts();
      toast.show('Print Set Renamed', `Renamed "${target.name}" → "${newName}".`, 'success');
    };

    document.getElementById('btnMasterConfirmRenamePrintSet')?.addEventListener('click', confirmRenamePrintSet);
    document.getElementById('masterRenamePrintSetInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmRenamePrintSet();
      } else if (e.key === 'Escape') {
        document.getElementById('masterRenamePrintSetRow')?.classList.add('hidden');
      }
    });
    document.getElementById('btnMasterCancelRenamePrintSet')?.addEventListener('click', () => {
      document.getElementById('masterRenamePrintSetRow')?.classList.add('hidden');
    });

    document.getElementById('btnMasterDeletePrintSet')?.addEventListener('click', () => {
      const target = masterRegistry.getNamedPrintSetById(this.selectedNamedSetId);
      if (!target) return;
      const ok = masterRegistry.deleteNamedPrintSet(target.id);
      const binId = masterRegistry._lastDeletedBinId;
      this.selectedNamedSetId = masterRegistry.getNamedPrintSets()[0]?.id || '';
      document.getElementById('masterRenamePrintSetRow')?.classList.add('hidden');
      this._renderPrintSetsTab();
      this._updateHeaderCounts();
      if (ok) {
        this._pushUndo(`Delete ${target.name}`, () => {
          if (binId) masterRegistry.restoreMasterRecycleItem(binId, true);
          this.selectedNamedSetId = target.id;
          return `Restored Print Set "${target.name}" cleanly.`;
        });
        this._showDeleteUndoToast('Print Set in Recycle Bin', `Moved Print Set "${target.name}" to Recycle Bin.`, 'info');
      }
    });
  }

  _renderPrintSetsTab() {
    const allNamedSets = masterRegistry.getNamedPrintSets();
    if (!this.selectedNamedSetId || !allNamedSets.some(ns => ns.id === this.selectedNamedSetId)) {
      this.selectedNamedSetId = allNamedSets[0]?.id || '';
    }

    const selectEl = document.getElementById('masterPrintSetSelect');
    const editBtn = document.getElementById('btnMasterEditPrintSet');
    const renameBtn = document.getElementById('btnMasterRenamePrintSet');
    const deleteBtn = document.getElementById('btnMasterDeletePrintSet');
    const summaryEl = document.getElementById('masterPresetSetRuleSummary');
    const emptyCard = document.getElementById('masterPrintSetEmptyCard');
    const tableWrap = document.getElementById('masterPrintSetMatrixTableWrap');
    const thead = document.getElementById('masterPrintSetMatrixHead');
    const tbody = document.getElementById('masterPrintSetMatrixBody');

    if (selectEl) {
      const frag = document.createDocumentFragment();
      if (allNamedSets.length === 0) {
        const opt = el('option', '', 'No Saved Print Sets Yet');
        opt.value = '';
        opt.disabled = true;
        opt.selected = true;
        frag.appendChild(opt);
      } else {
        allNamedSets.forEach(ns => {
          const opt = el('option', '', `${ns.name} (${ns.setCount} Sets • ${ns.basePreset})`);
          opt.value = ns.id;
          if (ns.id === this.selectedNamedSetId) opt.selected = true;
          frag.appendChild(opt);
        });
      }
      selectEl.textContent = '';
      selectEl.appendChild(frag);
    }

    const activeResolved = this.selectedNamedSetId
      ? masterRegistry.getResolvedSetsForNamedPrintSet(this.selectedNamedSetId)
      : null;

    [editBtn, renameBtn, deleteBtn].forEach(b => {
      if (b) b.disabled = !activeResolved;
    });

    if (!activeResolved) {
      if (summaryEl) summaryEl.textContent = '0 Saved Print Sets';
      emptyCard?.classList.remove('hidden');
      tableWrap?.classList.add('hidden');
      return;
    }

    emptyCard?.classList.add('hidden');
    tableWrap?.classList.remove('hidden');

    if (summaryEl) {
      summaryEl.textContent = `Base Preset: ${activeResolved.basePreset} • ${activeResolved.setCount} Sets • ${activeResolved.insertSeparator ? 'Separator ON' : 'Separator OFF'}`;
    }

    const docMap = new Map(masterRegistry.getDocuments().map(d => [d.officialName, d]));
    const search = cleanDocUpper(document.getElementById('masterPrintSetSearch')?.value);

    if (thead) {
      thead.textContent = '';
      const tr = el('tr');
      tr.appendChild(el('th', 'py-2 px-3 w-10 text-center border-r border-outline-variant/30 sticky left-0 bg-surface-container z-20', '#'));
      tr.appendChild(el('th', 'py-2 px-3 min-w-[210px] border-r border-outline-variant/30 sticky left-10 bg-surface-container z-20', 'Document (Short Name)'));

      activeResolved.resolvedSets.forEach((sInfo, idx) => {
        const th = el('th', 'py-2 px-2.5 text-center min-w-[84px] border-r border-outline-variant/25');
        th.appendChild(el('div', 'font-extrabold text-[11px] text-indigo-900 normal-case', `Set ${idx + 1}`));
        th.appendChild(el('div', 'text-[9.5px] font-mono-code font-bold text-emerald-700', `${sInfo.docs.length} Docs`));
        tr.appendChild(th);
      });
      thead.appendChild(tr);
    }

    if (tbody) {
      tbody.textContent = '';
      const filteredDocs = activeResolved.baseDocs
        .map((title, origIdx) => {
          const meta = docMap.get(title);
          return { title, origIdx, shortCode: meta?.shortCode || '' };
        })
        .filter(item => {
          if (!search) return true;
          return item.title.includes(search) || item.shortCode.includes(search);
        });

      if (filteredDocs.length === 0) {
        const emptyTr = el('tr');
        const emptyTd = el('td', 'py-6 text-center text-secondary text-[12px]', 'No documents match your search inside this Print Set.');
        emptyTd.colSpan = 2 + activeResolved.setCount;
        emptyTr.appendChild(emptyTd);
        tbody.appendChild(emptyTr);
        return;
      }

      const excludedPerSet = activeResolved.resolvedSets.map(s => new Set(s.excludedDocs.map(cleanDocUpper)));
      const frag = document.createDocumentFragment();
      filteredDocs.forEach(item => {
        const tr = el('tr', 'hover:bg-surface-container-low/70');
        tr.appendChild(el('td', 'py-1.5 px-3 text-center font-mono-code text-[11px] text-secondary border-r border-outline-variant/25 sticky left-0 bg-surface z-10', String(item.origIdx + 1)));

        const nameTd = el('td', 'py-1.5 px-3 border-r border-outline-variant/25 sticky left-10 bg-surface z-10');
        const nameRow = el('div', 'flex items-center gap-1.5 min-w-0');
        if (item.shortCode) {
          nameRow.appendChild(el('span', 'px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono-code text-[10px] font-extrabold shrink-0', item.shortCode));
        }
        nameRow.appendChild(el('span', 'font-bold text-[11.5px] text-on-surface truncate max-w-[230px]', item.title));
        nameTd.appendChild(nameRow);
        tr.appendChild(nameTd);

        for (let s = 0; s < activeResolved.setCount; s++) {
          const isIncluded = !excludedPerSet[s]?.has(cleanDocUpper(item.title));
          const td = el('td', 'py-1.5 px-2 text-center border-r border-outline-variant/20');
          td.appendChild(
            el(
              'span',
              isIncluded
                ? 'inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-100 text-emerald-700 font-extrabold text-[12px]'
                : 'inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-300 font-bold text-[12px]',
              isIncluded ? '✓' : '—'
            )
          );
          tr.appendChild(td);
        }
        frag.appendChild(tr);
      });
      tbody.appendChild(frag);
    }
  }

  // =========================================================================
  // TAB 5: DOCUMENT LINKING (Free-Style + Edit + Search / Filter / Sort)
  // =========================================================================

  _bindLinkTab() {
    document.getElementById('masterLinkSearch')?.addEventListener('input', () => this._renderLinksTab());
    document.getElementById('masterLinkFilterType')?.addEventListener('change', () => this._renderLinksTab());
    document.getElementById('masterLinkSort')?.addEventListener('change', () => this._renderLinksTab());

    document.getElementById('btnMasterAddLinkRule')?.addEventListener('click', () => this._openLinkForm(null));
    document.getElementById('btnCancelMasterLinkForm')?.addEventListener('click', () => {
      document.getElementById('masterLinkFormCard')?.classList.add('hidden');
      this.editingLinkId = null;
    });
    document.getElementById('masterLinkType')?.addEventListener('change', (e) => {
      const combInp = document.getElementById('masterLinkCombined');
      if (combInp) combInp.disabled = e.target.value === 'alias';
    });
    document.getElementById('btnSaveMasterLinkRule')?.addEventListener('click', () => this._saveLinkForm());
  }

  _populateLinkDatalist() {
    const dl = document.getElementById('masterLinkDocsDatalist');
    if (!dl) return;
    dl.textContent = '';
    masterRegistry.getDocuments().forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.officialName;
      opt.label = d.shortCode ? `[${d.shortCode}] ${d.officialName}` : d.officialName;
      dl.appendChild(opt);
    });
  }

  _openLinkForm(rule = null) {
    this._populateLinkDatalist();
    this.editingLinkId = rule?.id || null;
    const card = document.getElementById('masterLinkFormCard');
    const p1 = document.getElementById('masterLinkPart1');
    const p2 = document.getElementById('masterLinkPart2');
    const comb = document.getElementById('masterLinkCombined');
    const typeSel = document.getElementById('masterLinkType');
    if (rule) {
      if (p1) p1.value = rule.part1 || '';
      if (p2) p2.value = rule.part2 || '';
      if (comb) comb.value = rule.combined || '';
      if (typeSel) typeSel.value = rule.type || 'combined';
    } else {
      if (p1) p1.value = '';
      if (p2) p2.value = '';
      if (comb) comb.value = '';
      if (typeSel) typeSel.value = 'combined';
    }
    if (comb && typeSel) comb.disabled = typeSel.value === 'alias';
    card?.classList.remove('hidden');
    p1?.focus();
  }

  _saveLinkForm() {
    const part1 = cleanDocUpper(document.getElementById('masterLinkPart1')?.value);
    const part2 = cleanDocUpper(document.getElementById('masterLinkPart2')?.value);
    const combined = cleanDocUpper(document.getElementById('masterLinkCombined')?.value);
    const type = document.getElementById('masterLinkType')?.value || 'combined';

    if (!part1 || !part2 || part1 === part2) {
      toast.show('Invalid Doc 1 / Doc 2', 'Enter two different document names for Doc 1 and Doc 2.', 'warning');
      return;
    }
    if (type === 'combined' && (!combined || combined === part1 || combined === part2)) {
      toast.show('Invalid Combined Doc', 'Combined document must differ from Doc 1 and Doc 2.', 'warning');
      return;
    }

    const saved = this.editingLinkId
      ? masterRegistry.updateLinkedRule(this.editingLinkId, {
        part1,
        part2,
        combined: type === 'alias' ? part1 : combined,
        type
      })
      : masterRegistry.upsertLinkedRule({
        part1,
        part2,
        combined: type === 'alias' ? part1 : combined,
        type
      });

    if (!saved) {
      toast.show('Rule Not Saved', 'Check document values and try again.', 'error');
      return;
    }
    this.editingLinkId = null;
    document.getElementById('masterLinkFormCard')?.classList.add('hidden');
    this._renderLinksTab();
    this._updateHeaderCounts();
    toast.show('Link Saved Everywhere', `${saved.part1} + ${saved.part2} synced across all tools.`, 'success');
  }

  _renderLinksTab() {
    this._populateLinkDatalist();
    const tbody = document.getElementById('masterLinksTableBody');
    if (!tbody) return;
    tbody.textContent = '';

    const search = cleanDocUpper(document.getElementById('masterLinkSearch')?.value);
    const typeFilter = document.getElementById('masterLinkFilterType')?.value || 'all';
    const sortBy = document.getElementById('masterLinkSort')?.value || 'default';

    let rules = masterRegistry.getLinkedRules().filter(r => {
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (!search) return true;
      return cleanDocUpper(r.combined).includes(search) ||
        cleanDocUpper(r.part1).includes(search) ||
        cleanDocUpper(r.part2).includes(search);
    });

    if (sortBy === 'combined-asc') rules.sort((a, b) => (a.combined || '').localeCompare(b.combined || ''));
    else if (sortBy === 'part1-asc') rules.sort((a, b) => (a.part1 || '').localeCompare(b.part1 || ''));

    if (rules.length === 0) {
      const tr = el('tr');
      const td = el('td', 'px-3 py-6 text-center text-secondary italic', 'No linking rules match your filter.');
      td.colSpan = 5;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    rules.forEach(rule => {
      const tr = el('tr', 'hover:bg-surface-container-low/70');
      const tdType = el('td', 'px-3 py-2');
      tdType.appendChild(
        el(
          'span',
          `px-2 py-0.5 rounded text-[10px] font-bold uppercase ${rule.type === 'alias' ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-800'}`,
          rule.type === 'alias' ? 'ALIAS' : 'COMBINED'
        )
      );
      const tdComb = el('td', 'px-3 py-2 font-extrabold text-primary', rule.combined || rule.part1);
      const tdP1 = el('td', 'px-3 py-2 font-semibold text-on-surface', rule.part1);
      const tdP2 = el('td', 'px-3 py-2 font-semibold text-on-surface', rule.part2);

      const tdAct = el('td', 'px-3 py-2 text-right space-x-1 whitespace-nowrap');
      const btnEdit = el('button', 'px-2.5 py-1 rounded bg-surface-container hover:bg-primary/15 text-primary text-[11px] font-bold cursor-pointer', 'Edit');
      btnEdit.type = 'button';
      btnEdit.addEventListener('click', () => this._openLinkForm(rule));

      const btnDel = el('button', 'px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer', 'Delete');
      btnDel.type = 'button';
      btnDel.addEventListener('click', () => {
        const ok = masterRegistry.deleteLinkedRule(rule.id);
        const binId = masterRegistry._lastDeletedBinId;
        this._renderLinksTab();
        this._updateHeaderCounts();
        if (ok) {
          this._pushUndo('Delete Link Rule', () => {
            if (binId) masterRegistry.restoreMasterRecycleItem(binId, true);
            return `Restored Linking Rule "${rule.part1} + ${rule.part2}".`;
          });
          this._showDeleteUndoToast('Link in Recycle Bin', `"${rule.part1} + ${rule.part2}" moved to Recycle Bin.`, 'info');
        }
      });
      tdAct.appendChild(btnEdit);
      tdAct.appendChild(btnDel);

      tr.appendChild(tdType);
      tr.appendChild(tdComb);
      tr.appendChild(tdP1);
      tr.appendChild(tdP2);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }
}

export function initMasterHubUI() {
  const mgr = new MasterHubUIManager();
  mgr.init();
  if (typeof window !== 'undefined') {
    window.masterHubUI = mgr;
  }
  return mgr;
}
