/**
 * DocMitra Unified Master Data Hub UI Controller
 * Manages the central #docmitraMasterHubModal (Master Students, Master Documents/Codes, Unified Presets)
 * and keeps Bulk Renamer, Print Studio, Document Register, and Follow-up Desk synchronized 2-way.
 */

import { masterRegistry, cleanDocUpper } from '../core/master-registry.js';
import { toast } from './toast.js';

function el(tag, className = '', text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

export class MasterHubUIManager {
  constructor() {
    this.activeTab = 'students'; // 'students' | 'docs' | 'presets' | 'links'
    this.editingStudentId = null;
    this.editingDocId = null;
    this.editingDocOldName = '';
    this.editingLinkId = null;
    this.studentPhotoDraft = '';
    this.selectedPreset = '';
  }

  init() {
    masterRegistry.init();
    this._bindOpenClose();
    this._bindTabs();
    this._bindStudentTab();
    this._bindDocTab();
    this._bindPresetTab();
    this._bindLinkTab();

    window.addEventListener('docmitra:master-changed', () => {
      const modal = document.getElementById('docmitraMasterHubModal');
      if (modal && !modal.classList.contains('hidden')) {
        this.renderActiveTab();
      }
    });
  }

  open(tab = 'students') {
    masterRegistry.init();
    const modal = document.getElementById('docmitraMasterHubModal');
    if (!modal) return;
    if (!this.selectedPreset) {
      this.selectedPreset = masterRegistry.getActivePresetName();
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
    void card.offsetWidth; // trigger reflow for repeated shakes
    card.classList.add('docmitra-shake');
    setTimeout(() => card.classList.remove('docmitra-shake'), 500);
  }

  _bindOpenClose() {
    document.getElementById('btnOpenMasterHub')?.addEventListener('click', () => this.open('students'));
    document.getElementById('btnCloseMasterHub')?.addEventListener('click', () => this.close());
    document.getElementById('btnDoneMasterHub')?.addEventListener('click', () => this.close());
    document.getElementById('docmitraMasterHubModal')?.addEventListener('click', (e) => {
      if (e.target?.id === 'docmitraMasterHubModal') this.close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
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

    ['students', 'docs', 'presets', 'links'].forEach(key => {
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
    else if (this.activeTab === 'links') this._renderLinksTab();
  }

  _updateHeaderCounts() {
    const sCount = document.getElementById('masterHubCountStudents');
    const dCount = document.getElementById('masterHubCountDocs');
    const pCount = document.getElementById('masterHubCountPresets');
    const lCount = document.getElementById('masterHubCountLinks');
    if (sCount) sCount.textContent = String(masterRegistry.getStudents().length);
    if (dCount) dCount.textContent = String(masterRegistry.getDocuments().length);
    if (pCount) pCount.textContent = String(Object.keys(masterRegistry.getPresetsMap()).length);
    if (lCount) lCount.textContent = String(masterRegistry.getLinkedRules().length);
  }

  // =========================================================================
  // TAB 1: MASTER STUDENTS DIRECTORY
  // =========================================================================

  _bindStudentTab() {
    document.getElementById('masterStudentSearch')?.addEventListener('input', () => this._renderStudentsTab());
    document.getElementById('btnMasterAddStudent')?.addEventListener('click', () => this._openStudentForm(null));
    document.getElementById('btnCancelMasterStudentForm')?.addEventListener('click', () => {
      document.getElementById('masterStudentFormCard')?.classList.add('hidden');
      this.editingStudentId = null;
    });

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

    document.getElementById('btnSaveMasterStudentForm')?.addEventListener('click', () => this._saveStudentForm());
  }

  _openStudentForm(student = null) {
    const card = document.getElementById('masterStudentFormCard');
    if (!card) return;
    this.editingStudentId = student?.id || null;
    this.studentPhotoDraft = student?.photoDataUrl || '';

    const setVal = (id, v) => {
      const node = document.getElementById(id);
      if (node) node.value = v || '';
    };
    setVal('masterStudentName', student?.name || '');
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

    // Dynamic custom columns (CET APP., AIR NO., etc.)
    const customHost = document.getElementById('masterStudentCustomFieldsHost');
    if (customHost) {
      while (customHost.firstChild) customHost.removeChild(customHost.firstChild);
      const cols = masterRegistry.getCustomColumns();
      cols.forEach(col => {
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

    card.classList.remove('hidden');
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
    if (this.editingStudentId) {
      const idx = list.findIndex(s => s.id === this.editingStudentId);
      if (idx !== -1) {
        list[idx] = {
          ...list[idx],
          name,
          admissionNo: getVal('masterStudentAdmNo'),
          rollNo: getVal('masterStudentRollNo'),
          year: getVal('masterStudentYear') || '1st Year',
          course: getVal('masterStudentCourse') || 'GNM Nursing',
          category: getVal('masterStudentCategory') || 'OPEN',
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
        admissionNo: getVal('masterStudentAdmNo'),
        rollNo: getVal('masterStudentRollNo'),
        year: getVal('masterStudentYear') || '1st Year',
        course: getVal('masterStudentCourse') || 'GNM Nursing',
        category: getVal('masterStudentCategory') || 'OPEN',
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
    document.getElementById('masterStudentFormCard')?.classList.add('hidden');
    this.editingStudentId = null;
    this._renderStudentsTab();
    this._updateHeaderCounts();
    toast.show('Master Student Saved', `Synced "${name}" across Document Register, Renamer & Print Studio.`, 'success');
  }

  _renderStudentsTab() {
    const tbody = document.getElementById('masterStudentsTableBody');
    if (!tbody) return;
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    const query = cleanDocUpper(document.getElementById('masterStudentSearch')?.value);
    const cols = masterRegistry.getCustomColumns();
    const customLabel = cols.slice(0, 2).map(c => c.label).join(' / ') || 'Extra Info';
    const extraHead = document.getElementById('masterStudentCustomColHead');
    if (extraHead) extraHead.textContent = customLabel;

    const students = masterRegistry.getStudents().filter(s => {
      if (!query) return true;
      return cleanDocUpper(s.name).includes(query) ||
        cleanDocUpper(s.admissionNo).includes(query) ||
        cleanDocUpper(s.rollNo).includes(query);
    });

    if (students.length === 0) {
      const tr = el('tr');
      const td = el('td', 'py-8 text-center text-secondary text-[12px]', 'No students found. Click "+ Add Student" to create one.');
      td.colSpan = 6;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    students.forEach((s, idx) => {
      const tr = el('tr', 'hover:bg-surface-container-low/70 border-b border-outline-variant/20');
      tr.appendChild(el('td', 'py-2 px-3 font-mono-code text-[11px] text-secondary', String(idx + 1)));

      const nameTd = el('td', 'py-2 px-3');
      const wrap = el('div', 'flex items-center gap-2');
      if (s.photoDataUrl) {
        const img = el('img', 'w-7 h-7 rounded-full object-cover border border-outline-variant/50 shrink-0');
        img.src = s.photoDataUrl;
        wrap.appendChild(img);
      } else {
        const initials = (s.name || 'S').split(' ').slice(0, 2).map(w => w[0] || '').join('');
        wrap.appendChild(el('div', 'w-7 h-7 rounded-full bg-primary/15 text-primary font-bold text-[10px] flex items-center justify-center shrink-0', initials));
      }
      const txt = el('div', 'min-w-0');
      txt.appendChild(el('div', 'font-bold text-[12px] text-on-surface truncate', s.name));
      txt.appendChild(el('div', 'text-[10px] text-secondary font-mono-code', `${s.year || '1st Year'} • ${s.course || 'GNM'}`));
      wrap.appendChild(txt);
      nameTd.appendChild(wrap);
      tr.appendChild(nameTd);

      tr.appendChild(el('td', 'py-2 px-3 font-mono-code text-[11px] font-semibold', s.admissionNo || '—'));
      tr.appendChild(el('td', 'py-2 px-3 font-mono-code text-[11px] font-bold text-primary', s.rollNo || '—'));

      const customSummary = cols.slice(0, 2).map(c => s.customFields?.[c.key] || '—').join(' | ');
      tr.appendChild(el('td', 'py-2 px-3 font-mono-code text-[11px] text-secondary', customSummary || '—'));

      const actTd = el('td', 'py-2 px-3 text-right whitespace-nowrap');
      const btnEdit = el('button', 'px-2 py-1 rounded bg-surface-container hover:bg-primary/15 text-primary text-[11px] font-bold mr-1 cursor-pointer', 'Edit');
      btnEdit.type = 'button';
      btnEdit.addEventListener('click', () => this._openStudentForm(s));

      const btnDel = el('button', 'px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer', 'Delete');
      btnDel.type = 'button';
      btnDel.addEventListener('click', () => {
        const next = masterRegistry.getStudents().filter(item => item.id !== s.id);
        masterRegistry.setStudents(next, true);
        this._renderStudentsTab();
        this._updateHeaderCounts();
        toast.show('Student Removed', `Removed "${s.name}" from Master Directory.`, 'info');
      });
      actTd.appendChild(btnEdit);
      actTd.appendChild(btnDel);
      tr.appendChild(actTd);
      tbody.appendChild(tr);
    });
  }

  // =========================================================================
  // TAB 2: MASTER DOCUMENTS, SHORT CODES & PRIORITY BADGES
  // =========================================================================

  _bindDocTab() {
    document.getElementById('masterDocSearch')?.addEventListener('input', () => this._renderDocsTab());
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
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);
    const aliases = String(document.getElementById('masterDocAliases')?.value || '')
      .split(',')
      .map(s => cleanDocUpper(s))
      .filter(Boolean);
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
    toast.show('Master Document Synced', `"${officialName}" [${shortCode || 'NO CODE'}] updated across Renamer, Print & Doc Register.`, 'success');
  }

  _renderDocsTab() {
    const tbody = document.getElementById('masterDocsTableBody');
    if (!tbody) return;
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    const query = cleanDocUpper(document.getElementById('masterDocSearch')?.value);
    const docs = masterRegistry.getDocuments().filter(d => {
      if (!query) return true;
      return d.officialName.includes(query) ||
        d.shortCode.includes(query) ||
        d.keywords.some(k => k.toUpperCase().includes(query)) ||
        d.aliases.some(a => a.includes(query));
    });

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
      codeTd.appendChild(el('span', 'px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono-code text-[11px] font-bold', doc.shortCode || '—'));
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
  // TAB 3: UNIFIED PRESETS + PRINT SET SUB-RULE LINK
  // =========================================================================

  _bindPresetTab() {
    document.getElementById('masterPresetSelect')?.addEventListener('change', (e) => {
      this.selectedPreset = e.target.value;
      masterRegistry.setActivePreset(this.selectedPreset);
      this._renderPresetsTab();
    });

    document.getElementById('btnMasterNewPreset')?.addEventListener('click', () => {
      const input = document.getElementById('masterNewPresetInput');
      const raw = cleanDocUpper(input?.value);
      if (!raw) {
        toast.show('Enter Preset Name', 'Type a new preset name first.', 'warning');
        input?.focus();
        return;
      }
      const existing = masterRegistry.getPresetsMap()[raw];
      if (existing) {
        this.selectedPreset = raw;
        masterRegistry.setActivePreset(raw);
      } else {
        const curList = masterRegistry.getPresetsMap()[this.selectedPreset] || [];
        masterRegistry.upsertPreset(raw, curList, true);
        this.selectedPreset = raw;
      }
      if (input) input.value = '';
      this._renderPresetsTab();
      this._updateHeaderCounts();
      toast.show('Unified Preset Created', `"${raw}" is now ready in Renamer, Print Studio & Doc Register.`, 'success');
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
      this._renderPresetsTab();
      this._updateHeaderCounts();
      toast.show('Preset Deleted', `Deleted "${target}".`, 'info');
    });

    document.getElementById('btnMasterAddDocToPreset')?.addEventListener('click', () => {
      const picker = document.getElementById('masterPresetAddDocSelect');
      const docName = cleanDocUpper(picker?.value);
      if (!docName || !this.selectedPreset) return;
      const map = masterRegistry.getPresetsMap();
      const list = map[this.selectedPreset] || [];
      if (list.includes(docName)) {
        toast.show('Already in Preset', `"${docName}" is already in "${this.selectedPreset}".`, 'warning');
        return;
      }
      masterRegistry.upsertPreset(this.selectedPreset, [...list, docName], false);
      this._renderPresetsTab();
      toast.show('Document Added', `Added "${docName}" to "${this.selectedPreset}".`, 'success');
    });

    document.getElementById('btnMasterOpenPrintSetMatrix')?.addEventListener('click', () => {
      this.close();
      document.getElementById('tabModPrint')?.click();
      setTimeout(() => {
        if (window.printStudioUI) {
          window.printStudioUI.engine.setActivePreset(this.selectedPreset);
          window.printStudioUI.renderPresetSelector();
          window.printStudioUI.openMultiSetModal();
        }
      }, 80);
    });
  }

  _renderPresetsTab() {
    const presetsMap = masterRegistry.getPresetsMap();
    const names = Object.keys(presetsMap);
    if (!this.selectedPreset || !presetsMap[this.selectedPreset]) {
      this.selectedPreset = masterRegistry.getActivePresetName() || names[0] || '';
    }

    const selectEl = document.getElementById('masterPresetSelect');
    if (selectEl) {
      while (selectEl.firstChild) selectEl.removeChild(selectEl.firstChild);
      names.forEach(n => {
        const opt = el('option', '', `${n} (${presetsMap[n].length} Docs)`);
        opt.value = n;
        if (n === this.selectedPreset) opt.selected = true;
        selectEl.appendChild(opt);
      });
    }

    const addSelect = document.getElementById('masterPresetAddDocSelect');
    if (addSelect) {
      while (addSelect.firstChild) addSelect.removeChild(addSelect.firstChild);
      masterRegistry.getDocuments().forEach(d => {
        const opt = el('option', '', d.shortCode ? `${d.officialName} [${d.shortCode}]` : d.officialName);
        opt.value = d.officialName;
        addSelect.appendChild(opt);
      });
    }

    // Print Sets summary badge for this preset
    const setSummaryEl = document.getElementById('masterPresetSetRuleSummary');
    if (setSummaryEl) {
      let setDesc = '1 Set (Standard All Docs)';
      try {
        const rawSets = localStorage.getItem('docmitra_print_set_configs');
        const allSets = rawSets ? JSON.parse(rawSets) : {};
        const cfg = allSets?.[this.selectedPreset];
        if (cfg && cfg.setCount > 1) {
          setDesc = `${cfg.setCount} Print Sets Configured (Sub-Rule only — Master Preset untouched)`;
        }
      } catch {}
      setSummaryEl.textContent = setDesc;
    }

    const listHost = document.getElementById('masterPresetDocsList');
    if (!listHost) return;
    while (listHost.firstChild) listHost.removeChild(listHost.firstChild);

    const docMap = new Map(masterRegistry.getDocuments().map(d => [d.officialName, d]));
    const docs = presetsMap[this.selectedPreset] || [];
    docs.forEach((docTitle, idx) => {
      const meta = docMap.get(docTitle);
      const row = el('div', 'flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30');
      const left = el('div', 'flex items-center gap-2 min-w-0');
      left.appendChild(el('span', 'font-mono-code text-[11px] text-secondary w-6 shrink-0', `#${idx + 1}`));
      left.appendChild(el('span', 'font-bold text-[12px] text-on-surface truncate', docTitle));
      if (meta?.shortCode) {
        left.appendChild(el('span', 'px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono-code text-[10px] font-bold shrink-0', meta.shortCode));
      }
      row.appendChild(left);

      const right = el('div', 'flex items-center gap-1 shrink-0');
      const btnUp = el('button', 'px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-[11px] font-bold cursor-pointer', '▲');
      btnUp.type = 'button';
      btnUp.disabled = idx === 0;
      btnUp.addEventListener('click', () => {
        const next = [...docs];
        const [m] = next.splice(idx, 1);
        next.splice(idx - 1, 0, m);
        masterRegistry.upsertPreset(this.selectedPreset, next, false);
        this._renderPresetsTab();
      });

      const btnDown = el('button', 'px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-[11px] font-bold cursor-pointer', '▼');
      btnDown.type = 'button';
      btnDown.disabled = idx === docs.length - 1;
      btnDown.addEventListener('click', () => {
        const next = [...docs];
        const [m] = next.splice(idx, 1);
        next.splice(idx + 1, 0, m);
        masterRegistry.upsertPreset(this.selectedPreset, next, false);
        this._renderPresetsTab();
      });

      const btnRm = el('button', 'px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer', '✕');
      btnRm.type = 'button';
      btnRm.addEventListener('click', () => {
        const next = docs.filter((_, i) => i !== idx);
        masterRegistry.upsertPreset(this.selectedPreset, next, false);
        this._renderPresetsTab();
      });

      right.appendChild(btnUp);
      right.appendChild(btnDown);
      right.appendChild(btnRm);
      row.appendChild(right);
      listHost.appendChild(row);
    });

    // Render full resolved Set 1 / Set 2 / Set 3 document sequences inside Master Hub
    const setsHost = document.getElementById('masterPresetSetsPreview');
    if (setsHost) {
      while (setsHost.firstChild) setsHost.removeChild(setsHost.firstChild);
      const resolvedSets = masterRegistry.getPresetResolvedSets(this.selectedPreset);
      resolvedSets.forEach((setInfo, sIdx) => {
        const card = el('div', 'p-3 rounded-xl bg-surface-container-low border border-indigo-200/70 space-y-2');
        const head = el('div', 'flex items-center justify-between gap-2');
        head.appendChild(el('span', 'text-[12px] font-extrabold text-indigo-950', `Set ${sIdx + 1}: ${setInfo.label}`));
        head.appendChild(el('span', 'px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-mono-code text-[10px] font-bold', `${setInfo.docs.length} Docs`));
        card.appendChild(head);

        if (setInfo.excludedDocs.length > 0) {
          card.appendChild(el('div', 'text-[10.5px] font-semibold text-rose-700', `Skipped: ${setInfo.excludedDocs.join(', ')}`));
        }

        const ol = el('div', 'flex flex-wrap gap-1');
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
  }

  // =========================================================================
  // TAB 4: UNIFIED DOCUMENT LINKING RULES
  // =========================================================================

  _bindLinkTab() {
    document.getElementById('btnMasterAddLinkRule')?.addEventListener('click', () => this._openLinkForm(null));
    document.getElementById('btnCancelMasterLinkForm')?.addEventListener('click', () => {
      document.getElementById('masterLinkFormCard')?.classList.add('hidden');
      this.editingLinkId = null;
    });
    document.getElementById('masterLinkPart1')?.addEventListener('change', () => this._populateLinkDocSelects('part1'));
    document.getElementById('masterLinkPart2')?.addEventListener('change', () => this._populateLinkDocSelects('part2'));
    document.getElementById('masterLinkType')?.addEventListener('change', (e) => {
      const combSel = document.getElementById('masterLinkCombined');
      if (combSel) combSel.disabled = e.target.value === 'alias';
    });
    document.getElementById('btnSaveMasterLinkRule')?.addEventListener('click', () => this._saveLinkForm());
  }

  /**
   * Smart Cascading Dropdown Exclusion:
   * - Doc 2 hides whichever Doc 1 is currently selected
   * - Combined Doc hides BOTH Doc 1 and Doc 2 so duplicate selection is impossible
   */
  _populateLinkDocSelects(changedStage = '') {
    const docs = masterRegistry.getDocuments();
    const p1 = document.getElementById('masterLinkPart1');
    const p2 = document.getElementById('masterLinkPart2');
    const comb = document.getElementById('masterLinkCombined');
    if (!p1 || !p2 || !comb) return;

    const fillSelect = (sel, excludedNames = new Set()) => {
      const prev = sel.value;
      sel.textContent = '';
      const allowed = docs.filter(d => !excludedNames.has(d.officialName));
      allowed.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d.officialName;
        opt.textContent = d.shortCode ? `${d.officialName} [${d.shortCode}]` : d.officialName;
        sel.appendChild(opt);
      });
      if (prev && allowed.some(d => d.officialName === prev)) {
        sel.value = prev;
      } else if (allowed.length > 0) {
        sel.value = allowed[0].officialName;
      }
    };

    if (!changedStage) {
      fillSelect(p1, new Set());
    }
    const p1Val = p1.value;
    fillSelect(p2, new Set(p1Val ? [p1Val] : []));
    const p2Val = p2.value;
    const combEx = new Set();
    if (p1Val) combEx.add(p1Val);
    if (p2Val) combEx.add(p2Val);
    fillSelect(comb, combEx);
  }

  _openLinkForm(rule = null) {
    this._populateLinkDocSelects();
    this.editingLinkId = rule?.id || null;
    const card = document.getElementById('masterLinkFormCard');
    const p1 = document.getElementById('masterLinkPart1');
    const p2 = document.getElementById('masterLinkPart2');
    const comb = document.getElementById('masterLinkCombined');
    const typeSel = document.getElementById('masterLinkType');
    if (rule) {
      if (p1) p1.value = rule.part1;
      if (p2) p2.value = rule.part2;
      if (comb) comb.value = rule.combined;
      if (typeSel) typeSel.value = rule.type || 'combined';
    } else {
      if (typeSel) typeSel.value = 'combined';
    }
    if (comb && typeSel) comb.disabled = typeSel.value === 'alias';
    card?.classList.remove('hidden');
  }

  _saveLinkForm() {
    const part1 = document.getElementById('masterLinkPart1')?.value || '';
    const part2 = document.getElementById('masterLinkPart2')?.value || '';
    const combined = document.getElementById('masterLinkCombined')?.value || '';
    const type = document.getElementById('masterLinkType')?.value || 'combined';

    if (!part1 || !part2 || part1 === part2) {
      toast.show('Select Different Docs', 'Please select two distinct documents for Doc 1 and Doc 2.', 'warning');
      return;
    }
    if (type === 'combined' && (!combined || combined === part1 || combined === part2)) {
      toast.show('Invalid Combined Doc', 'Combined document must be different from Doc 1 and Doc 2.', 'warning');
      return;
    }

    const saved = masterRegistry.upsertLinkedRule({
      id: this.editingLinkId || '',
      part1,
      part2,
      combined: type === 'alias' ? part1 : combined,
      type
    });
    if (!saved) {
      toast.show('Rule Not Saved', 'Check document selections and try again.', 'error');
      return;
    }
    this.editingLinkId = null;
    document.getElementById('masterLinkFormCard')?.classList.add('hidden');
    this._renderLinksTab();
    toast.show('Link Saved Everywhere', `${saved.part1} + ${saved.part2} synced across all tools.`, 'success');
  }

  _renderLinksTab() {
    this._populateLinkDocSelects();
    const tbody = document.getElementById('masterLinksTableBody');
    if (!tbody) return;
    tbody.textContent = '';

    const rules = masterRegistry.getLinkedRules();
    if (rules.length === 0) {
      const tr = el('tr');
      const td = el('td', 'px-3 py-6 text-center text-secondary italic', 'No linking rules configured yet.');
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
      const btnDel = el('button', 'px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer', 'Delete');
      btnDel.type = 'button';
      btnDel.addEventListener('click', () => {
        masterRegistry.deleteLinkedRule(rule.id);
        this._renderLinksTab();
        this._updateHeaderCounts();
        toast.show('Link Removed', 'Document linking rule removed everywhere.', 'info');
      });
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
