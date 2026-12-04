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
    this.selectedPreset = '';
    this.presetDraftDocs = null;
    this.presetDirty = false;
    this.draggedPresetDocIdx = -1;
    this.selectedPrintSetPreset = '';
    this.selectedStudentIds = new Set();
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

    window.addEventListener('docmitra:master-changed', () => {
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

  _bindOpenClose() {
    document.getElementById('btnOpenMasterHub')?.addEventListener('click', () => this.open('students'));
    document.getElementById('btnCloseMasterHub')?.addEventListener('click', () => this.close());
    document.getElementById('btnDoneMasterHub')?.addEventListener('click', () => this.close());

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

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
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

  _switchTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.master-hub-tab-btn').forEach(btn => {
      const isAct = btn.dataset.masterTab === tab;
      btn.className = isAct
        ? 'master-hub-tab-btn px-3.5 py-2 rounded-xl text-[12px] font-bold bg-primary text-on-primary shadow-xs cursor-pointer flex items-center gap-1.5'
        : 'master-hub-tab-btn px-3.5 py-2 rounded-xl text-[12px] font-bold bg-surface-container text-on-surface-variant hover:bg-surface-container-high cursor-pointer flex items-center gap-1.5';
    });

    ['students', 'docs', 'presets', 'printsets', 'links'].forEach(key => {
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
  }

  _updateHeaderCounts() {
    const sCount = document.getElementById('masterHubCountStudents');
    const dCount = document.getElementById('masterHubCountDocs');
    const pCount = document.getElementById('masterHubCountPresets');
    const psCount = document.getElementById('masterHubCountPrintSets');
    const lCount = document.getElementById('masterHubCountLinks');

    if (sCount) sCount.textContent = String(masterRegistry.getStudents().length);
    if (dCount) dCount.textContent = String(masterRegistry.getDocuments().length);
    if (pCount) pCount.textContent = String(Object.keys(masterRegistry.getPresetsMap()).length);
    if (lCount) lCount.textContent = String(masterRegistry.getLinkedRules().length);

    if (psCount) {
      const targetPreset = this.selectedPrintSetPreset || this.selectedPreset || masterRegistry.getActivePresetName();
      const sets = masterRegistry.getPresetResolvedSets(targetPreset);
      psCount.textContent = String(sets.length || 1);
    }

    const recCount = document.getElementById('masterStudentRecycleCount');
    if (recCount) {
      recCount.textContent = String(masterRegistry.getDeletedStudents().students.length);
    }
  }

  // =========================================================================
  // TAB 1: STUDENT LIST (Full DocReg Grid + Bulk Ops + Excel + Recycle Bin)
  // =========================================================================

  _bindStudentTab() {
    document.getElementById('masterStudentSearch')?.addEventListener('input', () => this._renderStudentsTab());
    document.getElementById('masterStudentFilterYear')?.addEventListener('change', () => this._renderStudentsTab());
    document.getElementById('masterStudentFilterCourse')?.addEventListener('change', () => this._renderStudentsTab());
    document.getElementById('masterStudentSort')?.addEventListener('change', () => this._renderStudentsTab());

    document.getElementById('btnMasterAddStudent')?.addEventListener('click', () => this._openStudentForm(null));
    document.getElementById('btnCancelMasterStudentForm')?.addEventListener('click', () => this._closeStudentFormModal());
    document.getElementById('btnCloseMasterStudentModal')?.addEventListener('click', () => this._closeStudentFormModal());
    document.getElementById('btnSaveMasterStudentForm')?.addEventListener('click', () => this._saveStudentForm());

    // Photo picker
    const photoInput = document.getElementById('masterStudentPhotoInput');
    document.getElementById('btnMasterPickStudentPhoto')?.addEventListener('click', () => photoInput?.click());
    photoInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        this.studentPhotoDraft = String(reader.result || '');
        const img = document.getElementById('masterStudentPhotoPreview');
        if (img) {
          img.src = this.studentPhotoDraft;
          img.classList.remove('hidden');
        }
      };
      reader.readAsDataURL(file);
    });

    // Quick Paste Drawer
    document.getElementById('btnMasterStudentQuickPaste')?.addEventListener('click', () => {
      document.getElementById('masterStudentRecycleCard')?.classList.add('hidden');
      document.getElementById('masterStudentQuickPasteCard')?.classList.toggle('hidden');
    });
    document.getElementById('btnCloseMasterQuickPaste')?.addEventListener('click', () => {
      document.getElementById('masterStudentQuickPasteCard')?.classList.add('hidden');
    });
    document.getElementById('btnApplyMasterQuickPaste')?.addEventListener('click', () => {
      const ta = document.getElementById('masterQuickPasteTextarea');
      const rawText = ta?.value || '';
      if (!rawText.trim()) {
        toast.show('Paste Names First', 'Enter one student name per line.', 'warning');
        return;
      }
      const res = masterRegistry.parseQuickPasteLines(rawText, {
        batchYear: document.getElementById('masterQuickPasteBatch')?.value || DEFAULT_ACADEMIC_BATCH_YEAR,
        year: document.getElementById('masterQuickPasteYear')?.value || '1st Year',
        course: document.getElementById('masterQuickPasteCourse')?.value || 'GNM Nursing',
        category: document.getElementById('masterQuickPasteCategory')?.value || 'OPEN'
      });
      if (res.addedCount > 0) {
        if (ta) ta.value = '';
        document.getElementById('masterStudentQuickPasteCard')?.classList.add('hidden');
        this._renderStudentsTab();
        this._updateHeaderCounts();
        toast.show('Quick Paste Imported', `Added ${res.addedCount} student(s) and synced everywhere.`, 'success');
      }
    });

    // Recycle Bin Drawer
    document.getElementById('btnMasterStudentRecycleBin')?.addEventListener('click', () => {
      document.getElementById('masterStudentQuickPasteCard')?.classList.add('hidden');
      const card = document.getElementById('masterStudentRecycleCard');
      card?.classList.toggle('hidden');
      if (card && !card.classList.contains('hidden')) {
        this._renderRecycleBinList();
      }
    });
    document.getElementById('btnCloseMasterRecycleBin')?.addEventListener('click', () => {
      document.getElementById('masterStudentRecycleCard')?.classList.add('hidden');
    });
    document.getElementById('btnEmptyMasterRecycleBin')?.addEventListener('click', () => {
      masterRegistry.clearStudentRecycleBin();
      this._renderRecycleBinList();
      this._updateHeaderCounts();
      toast.show('Recycle Bin Emptied', 'Cleared all deleted student entries.', 'info');
    });

    // Custom Columns CRUD
    const addCustomCol = () => {
      const inp = document.getElementById('masterNewCustomColInput');
      const label = cleanDocUpper(inp?.value);
      if (!label) {
        toast.show('Column Name Required', 'Type a custom column label first.', 'warning');
        return;
      }
      const created = masterRegistry.addCustomColumn(label);
      if (!created) {
        toast.show('Already Exists', `Column "${label}" already exists.`, 'warning');
        return;
      }
      if (inp) inp.value = '';
      this._renderStudentsTab();
      toast.show('Custom Column Added', `Column "${created.label}" synced to Master Hub & Document Register.`, 'success');
    };
    document.getElementById('btnMasterAddCustomCol')?.addEventListener('click', addCustomCol);
    document.getElementById('masterNewCustomColInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCustomCol();
      }
    });

    // Bulk Selection Actions
    document.getElementById('btnMasterClearSelection')?.addEventListener('click', () => {
      this.selectedStudentIds.clear();
      this._renderStudentsTab();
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

    // Standalone Excel Default Template, Export Year-Wise, Import Excel/CSV (zero DocumentRegisterUI coupling)
    document.getElementById('btnMasterStudentTemplateXlsx')?.addEventListener('click', async () => {
      try {
        const customCols = masterRegistry.getCustomColumns();
        const res = await generateStudentTemplateXlsxBytes({ customColumns: customCols });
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
        const res = await exportStudentsRosterXlsxBytes({
          students: masterRegistry.getStudents(),
          customColumns: masterRegistry.getCustomColumns(),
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
        const customCols = masterRegistry.getCustomColumns();
        const isXlsx = /\.xlsx?$/i.test(file.name);
        let parsed = [];
        if (isXlsx) {
          const buf = await file.arrayBuffer();
          const xlsxRes = await parseStudentsXlsxBuffer(buf, { customColumns: customCols });
          parsed = xlsxRes.students || [];
        } else {
          const text = await file.text();
          parsed = parseStudentsCsvText(text, { customColumns: customCols });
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

  _openStudentForm(student = null) {
    const modal = document.getElementById('masterStudentFormModal');
    if (!modal) return;
    this.editingStudentId = student?.id || null;
    this.studentPhotoDraft = student?.photoDataUrl || '';

    const titleEl = document.getElementById('masterStudentFormTitle');
    if (titleEl) {
      titleEl.textContent = student ? `Edit Student — ${student.name || 'Record'}` : 'Add New Student Record';
    }

    const setVal = (id, v) => {
      const node = document.getElementById(id);
      if (node) node.value = v || '';
    };
    setVal('masterStudentName', student?.name || '');
    setVal('masterStudentBatchYear', student?.batchYear || DEFAULT_ACADEMIC_BATCH_YEAR);
    setVal('masterStudentAdmNo', student?.admissionNo || '');
    setVal('masterStudentRollNo', student?.rollNo || '');
    setVal('masterStudentYear', student?.year || '1st Year');
    setVal('masterStudentCourse', student?.course || 'GNM Nursing');
    setVal('masterStudentCategory', student?.category || 'OPEN');
    setVal('masterStudentAadhaar', student?.aadhaarNo || '');
    setVal('masterStudentDob', student?.dob || '');

    const img = document.getElementById('masterStudentPhotoPreview');
    if (img) {
      if (this.studentPhotoDraft) {
        img.src = this.studentPhotoDraft;
        img.classList.remove('hidden');
      } else {
        img.src = '';
        img.classList.add('hidden');
      }
    }

    const customHost = document.getElementById('masterStudentCustomFieldsHost');
    if (customHost) {
      while (customHost.firstChild) customHost.removeChild(customHost.firstChild);
      masterRegistry.getCustomColumns().forEach(col => {
        const wrap = el('label', 'space-y-1');
        wrap.appendChild(el('span', 'text-[10.5px] font-bold text-secondary block', col.label));
        const inp = el('input', 'w-full px-2.5 py-1.5 rounded-lg bg-surface border border-outline-variant/50 text-[12px] font-semibold');
        inp.type = 'text';
        inp.dataset.customColKey = col.key;
        inp.value = student?.customFields?.[col.key] || '';
        wrap.appendChild(inp);
        customHost.appendChild(wrap);
      });
    }

    modal.classList.remove('hidden');
    document.getElementById('masterStudentName')?.focus();
  }

  _saveStudentForm() {
    const name = cleanDocUpper(document.getElementById('masterStudentName')?.value);
    if (!name) {
      toast.show('Student Name Required', 'Enter Student Full Name.', 'warning');
      return;
    }

    const getVal = (id) => String(document.getElementById(id)?.value || '').trim();
    const customFields = {};
    document.querySelectorAll('#masterStudentCustomFieldsHost input[data-custom-col-key]').forEach(inp => {
      customFields[inp.dataset.customColKey] = inp.value.trim();
    });

    const list = masterRegistry.getStudents();
    const now = new Date().toISOString();
    const batchYear = getVal('masterStudentBatchYear') || DEFAULT_ACADEMIC_BATCH_YEAR;

    if (this.editingStudentId) {
      const idx = list.findIndex(s => s.id === this.editingStudentId);
      if (idx !== -1) {
        list[idx] = {
          ...list[idx],
          name,
          batchYear,
          admissionNo: getVal('masterStudentAdmNo'),
          rollNo: getVal('masterStudentRollNo'),
          year: getVal('masterStudentYear') || '1st Year',
          course: getVal('masterStudentCourse') || 'GNM Nursing',
          category: cleanDocUpper(getVal('masterStudentCategory')) || 'OPEN',
          aadhaarNo: getVal('masterStudentAadhaar'),
          dob: getVal('masterStudentDob'),
          photoDataUrl: this.studentPhotoDraft || '',
          customFields: { ...(list[idx].customFields || {}), ...customFields },
          updatedAt: now
        };
      }
    } else {
      const newId = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `stu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const added = {
        id: newId,
        name,
        batchYear,
        admissionNo: getVal('masterStudentAdmNo'),
        rollNo: getVal('masterStudentRollNo'),
        year: getVal('masterStudentYear') || '1st Year',
        course: getVal('masterStudentCourse') || 'GNM Nursing',
        category: cleanDocUpper(getVal('masterStudentCategory')) || 'OPEN',
        aadhaarNo: getVal('masterStudentAadhaar'),
        dob: getVal('masterStudentDob'),
        admissionDate: '',
        clerkName: '',
        photoDataUrl: this.studentPhotoDraft || '',
        customFields,
        createdAt: now
      };
      list.unshift(added);
      masterRegistry.setActiveStudentId(added.id, false);
    }

    masterRegistry.setStudents(list, true);
    this._closeStudentFormModal();
    this._renderStudentsTab();
    this._updateHeaderCounts();
    toast.show('Student Saved Everywhere', `Synced "${name}" across Bulk Renamer & Document Register.`, 'success');
  }

  _renderRecycleBinList() {
    const host = document.getElementById('masterRecycleBinList');
    if (!host) return;
    host.textContent = '';
    const { students } = masterRegistry.getDeletedStudents();
    if (students.length === 0) {
      host.appendChild(el('div', 'text-[11px] text-secondary py-3 text-center', 'Recycle Bin is empty.'));
      return;
    }
    students.forEach(item => {
      const row = el('div', 'flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-rose-200');
      const left = el('div', 'min-w-0');
      left.appendChild(el('div', 'font-bold text-[11.5px] text-on-surface truncate', item.studentName || item.studentData?.name || 'Unnamed'));
      left.appendChild(el('div', 'text-[10px] text-secondary font-mono-code', `${item.year || ''} • ${item.admissionNo || ''} • Deleted ${String(item.deletedAt || '').slice(0, 10)}`));
      row.appendChild(left);

      const act = el('div', 'flex items-center gap-1.5 shrink-0');
      const btnRestore = el('button', 'px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold cursor-pointer', 'Restore');
      btnRestore.type = 'button';
      btnRestore.addEventListener('click', () => {
        masterRegistry.restoreDeletedStudent(item.binId);
        this._renderRecycleBinList();
        this._renderStudentsTab();
        this._updateHeaderCounts();
        toast.show('Student Restored', `Restored "${item.studentName}" cleanly.`, 'success');
      });
      const btnPurge = el('button', 'px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-800 text-[10.5px] font-bold cursor-pointer', 'Purge');
      btnPurge.type = 'button';
      btnPurge.addEventListener('click', () => {
        masterRegistry.purgeDeletedStudent(item.binId);
        this._renderRecycleBinList();
        this._updateHeaderCounts();
      });
      act.appendChild(btnRestore);
      act.appendChild(btnPurge);
      row.appendChild(act);
      host.appendChild(row);
    });
  }

  _renderStudentsTab() {
    const allStudents = masterRegistry.getStudents();
    const cols = masterRegistry.getCustomColumns();

    // Update Custom Columns Pills Bar
    const colChips = document.getElementById('masterCustomColumnsChips');
    if (colChips) {
      colChips.textContent = '';
      cols.forEach(c => {
        const chip = el('span', 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-outline-variant/50 text-[10.5px] font-bold text-primary');
        chip.appendChild(el('span', '', c.label));
        const xBtn = el('button', 'text-rose-500 hover:text-rose-700 font-extrabold cursor-pointer ml-0.5', '×');
        xBtn.type = 'button';
        xBtn.title = `Remove column ${c.label}`;
        xBtn.addEventListener('click', () => {
          masterRegistry.deleteCustomColumn(c.key);
          this._renderStudentsTab();
          toast.show('Column Removed', `Removed custom column "${c.label}".`, 'info');
        });
        chip.appendChild(xBtn);
        colChips.appendChild(chip);
      });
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

    // Apply Search + Filter + Sort
    const query = cleanDocUpper(document.getElementById('masterStudentSearch')?.value);
    const yearFilter = document.getElementById('masterStudentFilterYear')?.value || 'ALL';
    const courseFilter = document.getElementById('masterStudentFilterCourse')?.value || 'ALL';
    const sortBy = document.getElementById('masterStudentSort')?.value || 'default';

    let filtered = allStudents.filter(s => {
      if (yearFilter !== 'ALL' && (s.year || '1st Year') !== yearFilter) return false;
      if (courseFilter !== 'ALL' && (s.course || '') !== courseFilter) return false;
      if (!query) return true;
      return cleanDocUpper(s.name).includes(query) ||
        cleanDocUpper(s.admissionNo).includes(query) ||
        cleanDocUpper(s.rollNo).includes(query) ||
        cleanDocUpper(s.batchYear).includes(query) ||
        cleanDocUpper(s.course).includes(query) ||
        cleanDocUpper(s.aadhaarNo).includes(query);
    });

    if (sortBy === 'name-asc') filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    else if (sortBy === 'name-desc') filtered.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    else if (sortBy === 'roll-asc') filtered.sort((a, b) => String(a.rollNo || '').localeCompare(String(b.rollNo || ''), undefined, { numeric: true }));
    else if (sortBy === 'adm-asc') filtered.sort((a, b) => String(a.admissionNo || '').localeCompare(String(b.admissionNo || ''), undefined, { numeric: true }));
    else if (sortBy === 'batch-desc') filtered.sort((a, b) => String(b.batchYear || '').localeCompare(String(a.batchYear || '')));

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

    // Build Table Head dynamically
    const thead = document.getElementById('masterStudentsTableHead');
    if (thead) {
      thead.textContent = '';
      const trH = el('tr');
      const chkTh = el('th', 'py-2 px-2.5 w-8 text-center');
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

      ['Sr.', 'Photo', 'Name of Student', 'Batch', 'Year', 'Admission No', 'Roll No', 'Course', 'Aadhaar No', 'DOB', 'Cat']
        .forEach(h => trH.appendChild(el('th', 'py-2 px-2 whitespace-nowrap', h)));
      cols.forEach(c => trH.appendChild(el('th', 'py-2 px-2 text-primary whitespace-nowrap', c.label)));
      trH.appendChild(el('th', 'py-2 px-3 text-right whitespace-nowrap', 'Actions'));
      thead.appendChild(trH);
    }

    // Build Table Body
    const tbody = document.getElementById('masterStudentsTableBody');
    if (!tbody) return;
    tbody.textContent = '';

    if (filtered.length === 0) {
      const tr = el('tr');
      const td = el('td', 'py-8 text-center text-secondary text-[12px]', 'No students found matching filters. Click "+ Add Student", "Quick Paste", or "Import Excel / CSV".');
      td.colSpan = 13 + cols.length;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    filtered.forEach((s, idx) => {
      const isChecked = this.selectedStudentIds.has(s.id);
      const tr = el('tr', `hover:bg-surface-container-low/70 border-b border-outline-variant/20 ${isChecked ? 'bg-indigo-50/40' : ''}`);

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

      tr.appendChild(el('td', 'py-2 px-2 font-bold text-[11.5px] text-on-surface uppercase max-w-[200px] truncate', s.name));
      tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[10.5px] font-semibold text-indigo-700 whitespace-nowrap', s.batchYear || DEFAULT_ACADEMIC_BATCH_YEAR));
      tr.appendChild(el('td', 'py-2 px-2 text-[11px] font-semibold text-secondary whitespace-nowrap', s.year || '1st Year'));
      tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[10.5px] whitespace-nowrap', s.admissionNo || '—'));
      tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[11px] font-bold text-primary whitespace-nowrap', s.rollNo || '—'));
      tr.appendChild(el('td', 'py-2 px-2 text-[11px] whitespace-nowrap', s.course || '—'));
      tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[10.5px] text-secondary whitespace-nowrap', s.aadhaarNo || '—'));
      tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[10.5px] text-secondary whitespace-nowrap', s.dob || '—'));

      const catTd = el('td', 'py-2 px-2');
      catTd.appendChild(el('span', 'px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-bold', s.category || 'OPEN'));
      tr.appendChild(catTd);

      cols.forEach(c => {
        tr.appendChild(el('td', 'py-2 px-2 font-mono-code text-[10.5px] text-on-surface whitespace-nowrap', s.customFields?.[c.key] || '—'));
      });

      const actTd = el('td', 'py-2 px-3 text-right whitespace-nowrap');
      const btnEdit = el('button', 'px-2 py-1 rounded bg-surface-container hover:bg-primary/15 text-primary text-[11px] font-bold mr-1 cursor-pointer', 'Edit');
      btnEdit.type = 'button';
      btnEdit.addEventListener('click', () => this._openStudentForm(s));

      const btnDel = el('button', 'px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer', 'Delete');
      btnDel.type = 'button';
      btnDel.addEventListener('click', () => {
        masterRegistry.moveStudentToRecycleBin(s.id, true);
        this.selectedStudentIds.delete(s.id);
        this._renderStudentsTab();
        this._updateHeaderCounts();
        toast.show('Moved to Recycle Bin', `"${s.name}" moved safely to Recycle Bin.`, 'info');
      });
      actTd.appendChild(btnEdit);
      actTd.appendChild(btnDel);
      tr.appendChild(actTd);
      tbody.appendChild(tr);
    });
  }

  // =========================================================================
  // TAB 2: DOCUMENT LIST (Search, Filter, Sort + Coded Pool)
  // =========================================================================

  _bindDocTab() {
    document.getElementById('masterDocSearch')?.addEventListener('input', () => this._renderDocsTab());
    document.getElementById('masterDocFilter')?.addEventListener('change', () => this._renderDocsTab());
    document.getElementById('masterDocSort')?.addEventListener('change', () => this._renderDocsTab());
    document.getElementById('btnMasterAddDoc')?.addEventListener('click', () => this._openDocForm(null));
    document.getElementById('btnCancelMasterDocForm')?.addEventListener('click', () => {
      document.getElementById('masterDocFormCard')?.classList.add('hidden');
      this.editingDocId = null;
      this.editingDocOldName = '';
    });
    document.getElementById('btnSaveMasterDocForm')?.addEventListener('click', () => this._saveDocForm());
  }

  _openDocForm(doc = null) {
    const card = document.getElementById('masterDocFormCard');
    if (!card) return;
    this.editingDocId = doc?.id || null;
    this.editingDocOldName = doc?.officialName || '';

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
    document.getElementById('masterDocOfficialName')?.focus();
  }

  _saveDocForm() {
    const officialName = cleanDocUpper(document.getElementById('masterDocOfficialName')?.value);
    if (!officialName) {
      toast.show('Document Name Required', 'Enter Official Document Name.', 'warning');
      return;
    }
    const shortCode = cleanDocUpper(document.getElementById('masterDocShortCode')?.value);
    const keywords = String(document.getElementById('masterDocKeywords')?.value || '')
      .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const aliases = String(document.getElementById('masterDocAliases')?.value || '')
      .split(',').map(s => cleanDocUpper(s)).filter(Boolean);
    const badge = document.getElementById('masterDocBadge')?.value || '';

    masterRegistry.upsertDocument({
      id: this.editingDocId || '',
      oldName: this.editingDocOldName,
      officialName,
      shortCode,
      keywords,
      aliases,
      badge
    });

    document.getElementById('masterDocFormCard')?.classList.add('hidden');
    this.editingDocId = null;
    this.editingDocOldName = '';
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
        if (res && (res.removedFromPresets?.length > 0 || res.unlinkedRules?.length > 0)) {
          this._triggerModalShake();
          const parts = [`Deleted "${doc.officialName}"`];
          if (res.removedFromPresets.length > 0) parts.push(`Removed from Presets: ${res.removedFromPresets.join(', ')}`);
          if (res.unlinkedRules.length > 0) parts.push(`Unlinked ${res.unlinkedRules.length} Link Rule(s)`);
          toast.show('Cascade Delete Warning', parts.join(' • '), 'warning');
        } else {
          toast.show('Document Deleted', `Removed "${doc.officialName}" from Master Registry.`, 'info');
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
      masterRegistry.setActivePreset(this.selectedPreset);
      this._renderPresetsTab();
    });
    document.getElementById('masterPresetDocSearch')?.addEventListener('input', () => this._renderPresetsTab());
    document.getElementById('masterPresetDocSort')?.addEventListener('change', () => this._renderPresetsTab());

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
      masterRegistry.deletePreset(target);
      this.selectedPreset = masterRegistry.getActivePresetName();
      this.presetDraftDocs = null;
      this.presetDirty = false;
      this._renderPresetsTab();
      this._updateHeaderCounts();
      toast.show('Preset Deleted', `Deleted "${target}".`, 'info');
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
      toast.show('Document Appended', `Added "${docName}" — click "Save Preset" or "Save New Preset".`, 'info');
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
      selectEl.textContent = '';
      names.forEach(n => {
        const count = n === this.selectedPreset ? this.presetDraftDocs.length : presetsMap[n].length;
        const opt = el('option', '', `${n} (${count} Docs)`);
        opt.value = n;
        if (n === this.selectedPreset) opt.selected = true;
        selectEl.appendChild(opt);
      });
    }

    this._syncSavePresetButtonState();

    const addSelect = document.getElementById('masterPresetAddDocSelect');
    const existingInPreset = new Set(this.presetDraftDocs);
    if (addSelect) {
      addSelect.textContent = '';
      masterRegistry.getDocuments().forEach(d => {
        if (existingInPreset.has(d.officialName)) return;
        const label = d.shortCode ? `${d.officialName} [${d.shortCode}]` : d.officialName;
        const opt = el('option', '', label);
        opt.value = d.officialName;
        addSelect.appendChild(opt);
      });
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

    viewItems.forEach((item) => {
      const idx = item.origIdx;
      const row = el('div', 'flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 transition-all');
      const left = el('div', 'flex items-center gap-2 min-w-0');
      if (!isFilteredOrSorted) {
        row.draggable = true;
        row.dataset.idx = String(idx);
        const grip = el('span', 'material-symbols-outlined text-[16px] text-slate-400 cursor-grab shrink-0', 'drag_indicator');
        grip.title = 'Drag to reorder sequence';
        left.appendChild(grip);

        row.addEventListener('dragstart', (e) => {
          this.draggedPresetDocIdx = idx;
          e.dataTransfer.effectAllowed = 'move';
          row.classList.add('opacity-45', 'border-primary');
        });
        row.addEventListener('dragend', () => {
          this.draggedPresetDocIdx = -1;
          row.classList.remove('opacity-45', 'border-primary');
        });
        row.addEventListener('dragover', (e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          row.classList.add('border-blue-400', 'bg-blue-50/40');
        });
        row.addEventListener('dragleave', () => {
          row.classList.remove('border-blue-400', 'bg-blue-50/40');
        });
        row.addEventListener('drop', (e) => {
          e.preventDefault();
          row.classList.remove('border-blue-400', 'bg-blue-50/40');
          if (this.draggedPresetDocIdx !== -1 && this.draggedPresetDocIdx !== idx) {
            const next = [...this.presetDraftDocs];
            const [moved] = next.splice(this.draggedPresetDocIdx, 1);
            next.splice(idx, 0, moved);
            this.presetDraftDocs = next;
            this.presetDirty = true;
            this._renderPresetsTab();
          }
        });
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
        const btnUp = el('button', 'px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-[11px] font-bold cursor-pointer', '▲');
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

        const btnDown = el('button', 'px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-[11px] font-bold cursor-pointer', '▼');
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
      listHost.appendChild(row);
    });
  }

  // =========================================================================
  // TAB 4: PRINT SETS (Dedicated Separate Tab — Connected to Print Studio Only)
  // =========================================================================

  _bindPrintSetsTab() {
    document.getElementById('masterPrintSetPresetSelect')?.addEventListener('change', (e) => {
      this.selectedPrintSetPreset = e.target.value;
      this._renderPrintSetsTab();
      this._updateHeaderCounts();
    });
    document.getElementById('masterPrintSetSearch')?.addEventListener('input', () => this._renderPrintSetsTab());
    document.getElementById('btnMasterOpenPrintSetMatrix')?.addEventListener('click', () => {
      const targetPreset = this.selectedPrintSetPreset || this.selectedPreset || masterRegistry.getActivePresetName();
      this.close();
      document.getElementById('tabModPrint')?.click();
      setTimeout(() => {
        if (window.printStudioUI) {
          window.printStudioUI.engine.setActivePreset(targetPreset);
          window.printStudioUI.renderPresetSelector();
          window.printStudioUI.openMultiSetModal();
        }
      }, 80);
    });
  }

  _renderPrintSetsTab() {
    const presetsMap = masterRegistry.getPresetsMap();
    const names = Object.keys(presetsMap);
    if (!this.selectedPrintSetPreset || !presetsMap[this.selectedPrintSetPreset]) {
      this.selectedPrintSetPreset = this.selectedPreset || masterRegistry.getActivePresetName() || names[0] || '';
    }

    const selectEl = document.getElementById('masterPrintSetPresetSelect');
    if (selectEl) {
      selectEl.textContent = '';
      names.forEach(n => {
        const setsCount = masterRegistry.getPresetResolvedSets(n).length;
        const opt = el('option', '', `${n} (${setsCount} Set${setsCount > 1 ? 's' : ''})`);
        opt.value = n;
        if (n === this.selectedPrintSetPreset) opt.selected = true;
        selectEl.appendChild(opt);
      });
    }

    const setSummaryEl = document.getElementById('masterPresetSetRuleSummary');
    const resolvedSets = masterRegistry.getPresetResolvedSets(this.selectedPrintSetPreset);
    if (setSummaryEl) {
      setSummaryEl.textContent = resolvedSets.length > 1
        ? `${resolvedSets.length} Sets Active (Print Studio Only)`
        : '1 Set (Standard All Docs)';
    }

    const setsHost = document.getElementById('masterPresetSetsPreview');
    if (!setsHost) return;
    setsHost.textContent = '';

    const docMap = new Map(masterRegistry.getDocuments().map(d => [d.officialName, d]));
    const search = cleanDocUpper(document.getElementById('masterPrintSetSearch')?.value);

    const visibleSets = resolvedSets.filter((setInfo, sIdx) => {
      if (!search) return true;
      const lbl = cleanDocUpper(`Set ${sIdx + 1}: ${setInfo.label}`);
      return lbl.includes(search) ||
        setInfo.docs.some(d => d.includes(search) || (docMap.get(d)?.shortCode || '').includes(search)) ||
        setInfo.excludedDocs.some(d => d.includes(search));
    });

    if (visibleSets.length === 0) {
      setsHost.appendChild(el('div', 'col-span-full py-6 text-center text-secondary text-[12px]', 'No Print Sets match your search.'));
      return;
    }

    visibleSets.forEach((setInfo, sIdx) => {
      const card = el('div', 'p-3.5 rounded-xl bg-surface-container-low border border-indigo-200/80 space-y-2');
      const head = el('div', 'flex items-center justify-between gap-2');
      head.appendChild(el('span', 'text-[12.5px] font-extrabold text-indigo-950', `Set ${sIdx + 1}: ${setInfo.label}`));
      head.appendChild(el('span', 'px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-mono-code text-[10px] font-bold', `${setInfo.docs.length} Docs`));
      card.appendChild(head);

      if (setInfo.excludedDocs.length > 0) {
        card.appendChild(el('div', 'text-[10.5px] font-semibold text-rose-700', `Excluded in this Set: ${setInfo.excludedDocs.join(', ')}`));
      }

      const ol = el('div', 'flex flex-wrap gap-1.5');
      setInfo.docs.forEach((dTitle, dIdx) => {
        const meta = docMap.get(dTitle);
        const chipText = meta?.shortCode ? `${dIdx + 1}. ${dTitle} [${meta.shortCode}]` : `${dIdx + 1}. ${dTitle}`;
        ol.appendChild(el('span', 'px-2 py-0.5 rounded bg-white border border-outline-variant/40 text-[10px] font-semibold text-slate-700', chipText));
      });
      if (setInfo.docs.length === 0) {
        ol.appendChild(el('span', 'text-[11px] text-secondary italic', 'No documents in this Set.'));
      }
      card.appendChild(ol);
      setsHost.appendChild(card);
    });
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
        masterRegistry.deleteLinkedRule(rule.id);
        this._renderLinksTab();
        this._updateHeaderCounts();
        toast.show('Link Removed', 'Document linking rule removed everywhere.', 'info');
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
