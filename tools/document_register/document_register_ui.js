/**
 * Document Register UI Controller (DocMitra Suite)
 * Manages Bento Workstation, Interactive Checklist Table, Live A4 Receipt Preview,
 * Deomogra School of Nursing Layout, Dual In-Sheet 2-Way Sync, Batch Printing,
 * Student Roster Modal, Dynamic CSV/Excel Import/Export, and Save & Print Engine.
 * 
 * STRICT RULE: Follows DocMitra Administrative Bento Workstation standards.
 * All toasts routed through shared/toast.js.
 */

import { DocumentRegisterEngine, getTodayDateString, formatDisplayDate } from './document_register_logic.js';
import { toast } from '../../shared/toast.js';

export class DocumentRegisterUI {
  constructor() {
    this.engine = new DocumentRegisterEngine();
    this.currentZoom = 0.75;
    this.activePhotoUploadStudentId = null;
    this.isEditingStudentId = null;
    this._isBatchPrinting = false;
  }

  init() {
    this.engine.init();
    this._bindElements();
    this._bindEvents();
    this._renderAll();
    console.info('[DocMitra] Document Register UI initialized successfully (Deomogra Hybrid Mode).');
  }

  _bindElements() {
    // Top Ribbon
    this.elActiveStudentPill = document.getElementById('docregActiveStudentPill');
    this.elStudentAvatarMini = document.getElementById('docregStudentAvatarMini');
    this.elActiveStudentName = document.getElementById('docregActiveStudentName');
    this.elActiveStudentBadge = document.getElementById('docregActiveStudentBadge');
    this.elActiveStudentMeta = document.getElementById('docregActiveStudentMeta');
    this.elStudentDropdownSelect = document.getElementById('docregStudentDropdownSelect');
    this.elInputSchoolNo = document.getElementById('docregInputSchoolNo');
    this.elInputAcademicYear = document.getElementById('docregInputAcademicYear');
    this.elBtnPresetDropdown = document.getElementById('docregBtnPresetDropdown');
    this.elCurrentPresetLabel = document.getElementById('docregCurrentPresetLabel');
    this.elPresetFloatingMenu = document.getElementById('docregPresetFloatingMenu');
    this.elPresetMenuItems = document.getElementById('docregPresetMenuItems');
    this.elBtnImportRenameToolPresets = document.getElementById('docregBtnImportRenameToolPresets');
    this.elBtnOpenRoster = document.getElementById('docregBtnOpenRoster');
    this.elRosterCountBadge = document.getElementById('docregRosterCountBadge');
    this.elBtnOpenSettings = document.getElementById('docregBtnOpenSettings');
    this.elBtnPrintAllStudents = document.getElementById('docregBtnPrintAllStudents');

    // Workstation Checklist
    this.elWorkstationLeft = document.getElementById('docregWorkstationLeft');
    this.elPresetChipsBar = document.getElementById('docregPresetChipsBar');
    this.elChecklistStatsBadge = document.getElementById('docregChecklistStatsBadge');
    this.elBtnSelectAll = document.getElementById('docregBtnSelectAll');
    this.elBtnDeselectAll = document.getElementById('docregBtnDeselectAll');
    this.elBtnEditAllDocs = document.getElementById('docregBtnEditAllDocs');
    this.elTableBody = document.getElementById('docregTableBody');
    this.elInputNewDocName = document.getElementById('docregInputNewDocName');
    this.elBtnAddNewDoc = document.getElementById('docregBtnAddNewDoc');

    // Preview
    this.elPreviewContainer = document.getElementById('docregPreviewContainer');
    this.elA4Page = document.getElementById('docregA4Page');
    this.elBtnLayoutSingle = document.getElementById('docregBtnLayoutSingle');
    this.elBtnLayoutDual = document.getElementById('docregBtnLayoutDual');
    this.elBtnZoomIn = document.getElementById('docregBtnZoomIn');
    this.elBtnZoomOut = document.getElementById('docregBtnZoomOut');
    this.elBtnZoomFit = document.getElementById('docregBtnZoomFit');
    this.elZoomLabel = document.getElementById('docregZoomLabel');

    // Bottom Bar
    this.elBottomBar = document.getElementById('docregBottomBar');
    this.elFooterStudentName = document.getElementById('docregFooterStudentName');
    this.elFooterDocsStatus = document.getElementById('docregFooterDocsStatus');
    this.elFooterRevisionText = document.getElementById('docregFooterRevisionText');
    this.elBtnSaveDraft = document.getElementById('docregBtnSaveDraft');
    this.elBtnSaveAndPrint = document.getElementById('docregBtnSaveAndPrint');

    // Roster Modal
    this.elRosterModal = document.getElementById('docregRosterModal');
    this.elBtnCloseRosterModal = document.getElementById('docregBtnCloseRosterModal');
    this.elModalStudentCount = document.getElementById('docregModalStudentCount');
    this.elTabRosterList = document.getElementById('docregTabRosterList');
    this.elTabRosterPaste = document.getElementById('docregTabRosterPaste');
    this.elTabRosterExcel = document.getElementById('docregTabRosterExcel');
    this.elRosterPaneList = document.getElementById('docregRosterPaneList');
    this.elRosterPanePaste = document.getElementById('docregRosterPanePaste');
    this.elRosterPaneExcel = document.getElementById('docregRosterPaneExcel');
    this.elInputSearchRoster = document.getElementById('docregInputSearchRoster');
    this.elBtnAddSingleStudentModal = document.getElementById('docregBtnAddSingleStudentModal');
    this.elRosterTableBody = document.getElementById('docregRosterTableBody');

    // Quick Paste Tab
    this.elPasteCategory = document.getElementById('docregPasteCategory');
    this.elPasteCourse = document.getElementById('docregPasteCourse');
    this.elPasteTextarea = document.getElementById('docregPasteTextarea');
    this.elBtnProcessPaste = document.getElementById('docregBtnProcessPaste');

    // Excel/CSV Tab
    this.elBtnDownloadTemplateCsv = document.getElementById('docregBtnDownloadTemplateCsv');
    this.elBtnExportCurrentRoster = document.getElementById('docregBtnExportCurrentRoster');
    this.elFileInputCsv = document.getElementById('docregFileInputCsv');
    this.elBtnTriggerImportCsv = document.getElementById('docregBtnTriggerImportCsv');

    // Settings Modal
    this.elSettingsModal = document.getElementById('docregSettingsModal');
    this.elBtnCloseSettingsModal = document.getElementById('docregBtnCloseSettingsModal');
    this.elBtnSaveSettingsModal = document.getElementById('docregBtnSaveSettingsModal');
    this.elSetCollegeName = document.getElementById('docregSetCollegeName');
    this.elSetAcademicYear = document.getElementById('docregSetAcademicYear');
    this.elSetCollegeSubtitle = document.getElementById('docregSetCollegeSubtitle');
    this.elSetCollegeAddress = document.getElementById('docregSetCollegeAddress');
    this.elLogoPreviewBox = document.getElementById('docregLogoPreviewBox');
    this.elFileInputLogo = document.getElementById('docregFileInputLogo');
    this.elBtnPickLogo = document.getElementById('docregBtnPickLogo');
    this.elBtnRemoveLogo = document.getElementById('docregBtnRemoveLogo');
    this.elSetLogoPosition = document.getElementById('docregSetLogoPosition');
    this.elDynamicFieldsToggles = document.getElementById('docregDynamicFieldsToggles');
    this.elChkSigStudent = document.getElementById('docregChkSigStudent');
    this.elChkSigClerk = document.getElementById('docregChkSigClerk');
    this.elSetClerkName = document.getElementById('docregSetClerkName');
    this.elChkSigPrincipal = document.getElementById('docregChkSigPrincipal');
    this.elSetAcknowledgementText = document.getElementById('docregSetAcknowledgementText');

    // Edit All Modal
    this.elEditAllModal = document.getElementById('docregEditAllModal');
    this.elBtnCloseEditAllModal = document.getElementById('docregBtnCloseEditAllModal');
    this.elEditAllTextarea = document.getElementById('docregEditAllTextarea');
    this.elBtnSaveEditAllModal = document.getElementById('docregBtnSaveEditAllModal');

    // Hidden photo picker input
    this.elHiddenPhotoInput = document.getElementById('docregHiddenPhotoInput');
  }

  _bindEvents() {
    // Preset floating menu toggle
    this.elBtnPresetDropdown?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.elPresetFloatingMenu?.classList.toggle('hidden');
    });

    // Close floating menu on outside click
    document.addEventListener('click', (e) => {
      if (!this.elPresetFloatingMenu?.contains(e.target) && !this.elBtnPresetDropdown?.contains(e.target)) {
        this.elPresetFloatingMenu?.classList.add('hidden');
      }
    });

    // Student fast dropdown selector
    this.elStudentDropdownSelect?.addEventListener('change', () => {
      const selectedId = this.elStudentDropdownSelect.value;
      if (selectedId) {
        this.engine.setActiveStudent(selectedId);
        this._renderAll();
      }
    });

    // School No input
    this.elInputSchoolNo?.addEventListener('input', () => {
      this.engine.setSchoolNo(this.elInputSchoolNo.value);
      this._updateSchoolBadge();
    });

    // Academic Year input
    this.elInputAcademicYear?.addEventListener('input', () => {
      this.engine.setAcademicYear(this.elInputAcademicYear.value);
      this._updateBatchTitle();
    });

    // Print All Students Button (Choice 3-A)
    this.elBtnPrintAllStudents?.addEventListener('click', () => {
      this.printAllStudents();
    });

    // Import from rename tool
    this.elBtnImportRenameToolPresets?.addEventListener('click', () => {
      const count = this.engine.importRenameToolPresets();
      this._renderPresetMenu();
      this._renderPresetChips();
      toast.show(`Imported ${count} presets from Rename Tool`, 'Presets Synchronized', 'success');
    });

    // Open Roster modal
    this.elBtnOpenRoster?.addEventListener('click', () => this.openRosterModal());
    this.elActiveStudentPill?.addEventListener('click', () => this.openRosterModal());
    this.elBtnCloseRosterModal?.addEventListener('click', () => this.closeRosterModal());

    // Roster tabs
    this.elTabRosterList?.addEventListener('click', () => this._switchRosterTab('list'));
    this.elTabRosterPaste?.addEventListener('click', () => this._switchRosterTab('paste'));
    this.elTabRosterExcel?.addEventListener('click', () => this._switchRosterTab('excel'));

    // Roster search
    this.elInputSearchRoster?.addEventListener('input', () => this._renderRosterList());

    // Add single student from modal
    this.elBtnAddSingleStudentModal?.addEventListener('click', () => {
      const name = prompt('Enter Student Full Name:');
      if (name && name.trim()) {
        const student = this.engine.addStudent({ name: name.trim() });
        this.engine.setActiveStudent(student.id);
        this._renderAll();
        toast.show(`Added ${student.name}`, 'Student Enrolled', 'success');
      }
    });

    // Quick Paste processing
    this.elBtnProcessPaste?.addEventListener('click', () => {
      const text = this.elPasteTextarea?.value || '';
      const cat = this.elPasteCategory?.value || 'OPEN';
      const course = this.elPasteCourse?.value || '';
      const added = this.engine.parseQuickPasteNames(text, cat, course);
      if (added > 0) {
        if (!this.engine.activeStudentId && this.engine.students.length > 0) {
          this.engine.setActiveStudent(this.engine.students[0].id);
        }
        this.elPasteTextarea.value = '';
        this._renderAll();
        this._switchRosterTab('list');
        toast.show(`Successfully added ${added} students!`, 'Batch Intake Complete', 'success');
      } else {
        toast.show('Please enter at least one valid student name.', 'No Names Found', 'warning');
      }
    });

    // Download CSV Template
    this.elBtnDownloadTemplateCsv?.addEventListener('click', () => {
      const csvData = this.engine.generateCsvTemplate();
      this._downloadFile(csvData, 'DocMitra_Student_Template.csv', 'text/csv;charset=utf-8;');
      toast.show('Template downloaded! Open in Excel to add students.', 'Template Generated', 'success');
    });

    // Export Current Roster
    this.elBtnExportCurrentRoster?.addEventListener('click', () => {
      const csvData = this.engine.exportRosterToCsv();
      this._downloadFile(csvData, `DocMitra_Students_${getTodayDateString()}.csv`, 'text/csv;charset=utf-8;');
      toast.show(`Exported ${this.engine.students.length} students to CSV.`, 'Export Ready', 'success');
    });

    // Trigger CSV Import
    this.elBtnTriggerImportCsv?.addEventListener('click', () => {
      this.elFileInputCsv?.click();
    });

    this.elFileInputCsv?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          try {
            const parsed = this.engine.parseCsvData(evt.target.result);
            if (parsed.length > 0) {
              const count = this.engine.importStudents(parsed);
              if (!this.engine.activeStudentId && this.engine.students.length > 0) {
                this.engine.setActiveStudent(this.engine.students[0].id);
              }
              this._renderAll();
              this._switchRosterTab('list');
              toast.show(`Imported ${count} students from CSV!`, 'Import Successful', 'success');
            } else {
              toast.show('No valid student records found in file.', 'Empty or Invalid CSV', 'warning');
            }
          } catch (err) {
            console.error('CSV Import Error:', err);
            toast.show('Failed to parse CSV file. Ensure standard format.', 'Import Failed', 'error');
          }
        };
        reader.readAsText(file);
      }
      e.target.value = '';
    });

    // Open Settings Modal
    this.elBtnOpenSettings?.addEventListener('click', () => this.openSettingsModal());
    this.elBtnCloseSettingsModal?.addEventListener('click', () => this.closeSettingsModal());
    this.elBtnSaveSettingsModal?.addEventListener('click', () => this._saveSettingsFromModal());

    // Logo upload
    this.elBtnPickLogo?.addEventListener('click', () => this.elFileInputLogo?.click());
    this.elFileInputLogo?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (file) {
        try {
          const compressed = await this.engine.compressImage(file, 200, 200, 0.9);
          this.engine.settings.logoDataUrl = compressed;
          this._renderLogoPreview();
          toast.show('Logo uploaded and optimized', 'Letterhead Updated', 'success');
        } catch (err) {
          toast.show('Failed to load logo image', 'Image Error', 'error');
        }
      }
      e.target.value = '';
    });
    this.elBtnRemoveLogo?.addEventListener('click', () => {
      this.engine.settings.logoDataUrl = '';
      this._renderLogoPreview();
      toast.show('Logo removed', 'Letterhead Updated', 'info');
    });

    // Hidden Photo Picker for student row
    this.elHiddenPhotoInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (file && this.activePhotoUploadStudentId) {
        try {
          const compressed = await this.engine.compressImage(file, 240, 300, 0.85);
          this.engine.updateStudent(this.activePhotoUploadStudentId, { photoDataUrl: compressed });
          this._renderAll();
          toast.show('Student photo updated', 'Photo Attached', 'success');
        } catch (err) {
          toast.show('Failed to compress photo', 'Photo Error', 'error');
        }
      }
      e.target.value = '';
      this.activePhotoUploadStudentId = null;
    });

    // Checklist Action Buttons
    this.elBtnSelectAll?.addEventListener('click', () => this._toggleAllDocuments(true));
    this.elBtnDeselectAll?.addEventListener('click', () => this._toggleAllDocuments(false));

    // Add new document row
    this.elBtnAddNewDoc?.addEventListener('click', () => this._addNewDocumentFromInput());
    this.elInputNewDocName?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._addNewDocumentFromInput();
      }
    });

    // Edit All Documents Modal
    this.elBtnEditAllDocs?.addEventListener('click', () => this.openEditAllModal());
    this.elBtnCloseEditAllModal?.addEventListener('click', () => this.closeEditAllModal());
    this.elBtnSaveEditAllModal?.addEventListener('click', () => this._saveEditAllModal());

    // Layout Mode (Single vs Dual)
    this.elBtnLayoutSingle?.addEventListener('click', () => this._setLayoutMode('single'));
    this.elBtnLayoutDual?.addEventListener('click', () => this._setLayoutMode('dual'));

    // Zoom Controls
    this.elBtnZoomIn?.addEventListener('click', () => this._setZoom(this.currentZoom + 0.1));
    this.elBtnZoomOut?.addEventListener('click', () => this._setZoom(this.currentZoom - 0.1));
    this.elBtnZoomFit?.addEventListener('click', () => this._setZoom(0.75));

    // Bottom Bar Buttons
    this.elBtnSaveDraft?.addEventListener('click', () => {
      this._saveCurrentReceipt(false);
      toast.show('Checklist state saved locally', 'Draft Saved', 'success');
    });

    this.elBtnSaveAndPrint?.addEventListener('click', () => {
      this.saveAndPrint();
    });

    // Global Hotkeys when inside view
    window.addEventListener('keydown', (e) => {
      const isVisible = !document.getElementById('view-document-register')?.classList.contains('hidden');
      if (!isVisible) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        this.saveAndPrint();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this._saveCurrentReceipt(false);
        toast.show('Receipt record saved', 'Quick Save', 'success');
      } else if (e.key === 'Escape') {
        this.closeRosterModal();
        this.closeSettingsModal();
        this.closeEditAllModal();
        this.elPresetFloatingMenu?.classList.add('hidden');
      }
    });
  }

  // --- RENDERING PIPELINE ---

  _renderAll() {
    this._renderTopRibbon();
    this._renderPresetMenu();
    this._renderPresetChips();
    this._renderChecklistTable();
    this._renderLiveReceiptPreview();
    this._renderFooterTelemetry();
  }

  _renderTopRibbon() {
    const student = this.engine.getActiveStudent();
    if (student) {
      if (this.elActiveStudentName) this.elActiveStudentName.textContent = student.name;
      if (this.elActiveStudentBadge) this.elActiveStudentBadge.textContent = student.category || 'OPEN';
      if (this.elActiveStudentMeta) {
        this.elActiveStudentMeta.textContent = `${student.admissionNo || 'No Adm No'} • ${student.course || 'Regular'}`;
      }
      if (this.elStudentAvatarMini) {
        if (student.photoDataUrl) {
          this.elStudentAvatarMini.innerHTML = `<img src="${student.photoDataUrl}" class="w-full h-full object-cover">`;
        } else {
          this.elStudentAvatarMini.innerHTML = `<span class="material-symbols-outlined text-[18px] text-amber-400">person</span>`;
        }
      }
    } else {
      if (this.elActiveStudentName) this.elActiveStudentName.textContent = 'No Student Selected';
      if (this.elActiveStudentBadge) this.elActiveStudentBadge.textContent = 'ROSTER EMPTY';
      if (this.elActiveStudentMeta) this.elActiveStudentMeta.textContent = 'Click to enroll or import students';
      if (this.elStudentAvatarMini) {
        this.elStudentAvatarMini.innerHTML = `<span class="material-symbols-outlined text-[18px] text-amber-400">group_add</span>`;
      }
    }

    // Populate fast student dropdown
    if (this.elStudentDropdownSelect) {
      this.elStudentDropdownSelect.innerHTML = '<option value="">-- Select Student --</option>';
      this.engine.students.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `${s.name} (${s.admissionNo || 'No Adm'})`;
        if (s.id === this.engine.activeStudentId) opt.selected = true;
        this.elStudentDropdownSelect.appendChild(opt);
      });
    }

    if (this.elInputSchoolNo) {
      this.elInputSchoolNo.value = this.engine.schoolNo;
    }

    if (this.elInputAcademicYear) {
      this.elInputAcademicYear.value = this.engine.academicYear;
    }

    if (this.elCurrentPresetLabel) {
      this.elCurrentPresetLabel.textContent = this.engine.activePreset;
    }

    if (this.elRosterCountBadge) {
      this.elRosterCountBadge.textContent = String(this.engine.students.length);
    }
  }

  _updateSchoolBadge() {
    const badge = this.elA4Page?.querySelector('.serial');
    if (badge) {
      badge.textContent = this.engine.schoolNo || '45';
    }
  }

  _updateBatchTitle() {
    const batch = this.elA4Page?.querySelector('.batch');
    if (batch) {
      batch.textContent = `${this.engine.settings.batchTitle || 'BATCH YEAR'} ${this.engine.academicYear || '2026-27'}`;
    }
  }

  _renderPresetMenu() {
    if (!this.elPresetMenuItems) return;
    this.elPresetMenuItems.innerHTML = '';

    const presets = Object.keys(this.engine.presets);
    presets.forEach(pName => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `w-full text-left px-3 py-2 text-[12px] flex items-center justify-between hover:bg-surface-container transition-colors cursor-pointer ${this.engine.activePreset === pName ? 'font-bold text-primary bg-primary/10' : 'text-on-surface'}`;
      btn.innerHTML = `
        <span class="truncate">${pName}</span>
        ${this.engine.activePreset === pName ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ''}
      `;
      btn.addEventListener('click', () => {
        this.engine.activePreset = pName;
        localStorage.setItem('docmitra_docreg_active_preset', pName);
        this.elPresetFloatingMenu?.classList.add('hidden');
        this._renderAll();
        toast.show(`Loaded ${pName} document list`, 'Preset Changed', 'info');
      });
      this.elPresetMenuItems.appendChild(btn);
    });
  }

  _renderPresetChips() {
    if (!this.elPresetChipsBar) return;
    this.elPresetChipsBar.innerHTML = `<span class="text-[10px] font-mono-code uppercase font-bold text-secondary mr-1">PRESETS:</span>`;

    const presets = Object.keys(this.engine.presets);
    presets.slice(0, 6).forEach(pName => {
      const chip = document.createElement('button');
      chip.type = 'button';
      const isActive = this.engine.activePreset === pName;
      chip.className = `px-2.5 py-1 text-[11px] font-semibold rounded-lg shrink-0 transition-all cursor-pointer ${isActive ? 'bg-primary text-white font-bold shadow-xs' : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant'}`;
      chip.textContent = pName;
      chip.addEventListener('click', () => {
        this.engine.activePreset = pName;
        localStorage.setItem('docmitra_docreg_active_preset', pName);
        this._renderAll();
        toast.show(`Switched to ${pName}`, 'Category Selected', 'info');
      });
      this.elPresetChipsBar.appendChild(chip);
    });
  }

  _renderChecklistTable() {
    if (!this.elTableBody) return;
    this.elTableBody.innerHTML = '';

    const student = this.engine.getActiveStudent();
    if (!student) {
      this.elTableBody.innerHTML = `
        <tr>
          <td colspan="8" class="py-12 text-center text-secondary">
            <span class="material-symbols-outlined text-[36px] text-secondary/40 block mb-2">person_search</span>
            <p class="font-bold text-[13px] text-on-surface mb-1">No Student Selected</p>
            <p class="text-[11px]">Click "Student Roster" to add or select a candidate.</p>
          </td>
        </tr>
      `;
      if (this.elChecklistStatsBadge) this.elChecklistStatsBadge.textContent = '0 / 0 Received';
      return;
    }

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const docs = receipt.documents;

    let receivedCount = 0;

    docs.forEach((doc, idx) => {
      if (doc.submitted) receivedCount++;

      const tr = document.createElement('tr');
      tr.className = `docreg-table-row border-b border-outline-variant/20 ${doc.submitted ? 'row-checked' : ''}`;
      tr.dataset.docId = doc.id;
      tr.dataset.idx = idx;

      tr.innerHTML = `
        <td class="py-2 px-1 text-center font-mono-code text-[11px] text-secondary">${idx + 1}</td>
        <td class="py-2 px-1 text-center">
          <input type="checkbox" class="doc-chk w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer" ${doc.submitted ? 'checked' : ''}>
        </td>
        <td class="py-2 px-2">
          <input type="text" value="${this._escapeHtml(doc.name)}" class="doc-name-input w-full bg-transparent hover:bg-surface focus:bg-surface px-1.5 py-0.5 rounded font-medium text-[12px] text-on-surface border border-transparent focus:border-primary outline-none transition-colors">
        </td>
        <td class="py-2 px-2">
          <select class="doc-status-select w-full text-[11px] font-semibold py-1 px-1.5 rounded bg-surface border border-outline-variant/40 text-on-surface outline-none">
            <option value="✓" ${doc.status === '✓' ? 'selected' : ''}>✓ OK</option>
            <option value="Original" ${doc.status === 'Original' ? 'selected' : ''}>Original</option>
            <option value="Attested" ${doc.status === 'Attested' ? 'selected' : ''}>Attested</option>
            <option value="Xerox" ${doc.status === 'Xerox' ? 'selected' : ''}>Xerox</option>
            <option value="Pending" ${doc.status === 'Pending' ? 'selected' : ''}>Pending</option>
          </select>
        </td>
        <td class="py-2 px-2">
          <input type="date" value="${doc.date || ''}" class="doc-date-input w-full text-[11px] font-mono-code py-0.5 px-1 rounded bg-surface border border-outline-variant/40 text-on-surface outline-none">
        </td>
        <td class="py-2 px-2">
          <input type="text" value="${this._escapeHtml(doc.remarks || '')}" placeholder="Remarks..." class="doc-remarks-input w-full text-[11px] py-0.5 px-1.5 rounded bg-surface border border-outline-variant/40 text-on-surface outline-none">
        </td>
        <td class="py-2 px-1 text-center">
          <div class="flex items-center justify-center gap-0.5">
            <button type="button" class="btn-move-up w-5 h-5 rounded hover:bg-surface-container flex items-center justify-center text-secondary hover:text-primary cursor-pointer" title="Move Up">▲</button>
            <button type="button" class="btn-move-down w-5 h-5 rounded hover:bg-surface-container flex items-center justify-center text-secondary hover:text-primary cursor-pointer" title="Move Down">▼</button>
          </div>
        </td>
        <td class="py-2 px-1 text-center">
          <button type="button" class="btn-delete-row w-5 h-5 rounded hover:bg-rose-100 hover:text-rose-600 text-secondary flex items-center justify-center cursor-pointer" title="Remove Document">✕</button>
        </td>
      `;

      // Event: Checkbox toggle (auto-stamps today's date)
      const chk = tr.querySelector('.doc-chk');
      const dateInput = tr.querySelector('.doc-date-input');
      chk?.addEventListener('change', () => {
        doc.submitted = chk.checked;
        doc.status = chk.checked ? '✓' : '';
        if (doc.submitted && !doc.date) {
          doc.date = getTodayDateString();
          if (dateInput) dateInput.value = doc.date;
        }
        this._saveCurrentReceipt(false);
        this._renderAll();
      });

      // Event: Date change
      dateInput?.addEventListener('change', () => {
        doc.date = dateInput.value;
        this._saveCurrentReceipt(false);
        this._renderLiveReceiptPreview();
      });

      // Event: Status change
      const statusSelect = tr.querySelector('.doc-status-select');
      statusSelect?.addEventListener('change', () => {
        doc.status = statusSelect.value;
        if (doc.status !== 'Pending') {
          doc.submitted = true;
          chk.checked = true;
        }
        this._saveCurrentReceipt(false);
        this._renderLiveReceiptPreview();
      });

      // Event: Inline name edit
      const nameInput = tr.querySelector('.doc-name-input');
      nameInput?.addEventListener('change', () => {
        const val = nameInput.value.trim();
        if (val) {
          doc.name = val;
          this._saveCurrentReceipt(false);
          this._renderLiveReceiptPreview();
        }
      });

      // Event: Remarks edit
      const remarksInput = tr.querySelector('.doc-remarks-input');
      remarksInput?.addEventListener('change', () => {
        doc.remarks = remarksInput.value.trim();
        this._saveCurrentReceipt(false);
        this._renderLiveReceiptPreview();
      });

      // Event: Move Up
      tr.querySelector('.btn-move-up')?.addEventListener('click', () => {
        if (idx > 0) {
          const temp = docs[idx];
          docs[idx] = docs[idx - 1];
          docs[idx - 1] = temp;
          this._saveCurrentReceipt(false);
          this._renderAll();
        }
      });

      // Event: Move Down
      tr.querySelector('.btn-move-down')?.addEventListener('click', () => {
        if (idx < docs.length - 1) {
          const temp = docs[idx];
          docs[idx] = docs[idx + 1];
          docs[idx + 1] = temp;
          this._saveCurrentReceipt(false);
          this._renderAll();
        }
      });

      // Event: Delete row
      tr.querySelector('.btn-delete-row')?.addEventListener('click', () => {
        docs.splice(idx, 1);
        this._saveCurrentReceipt(false);
        this._renderAll();
        toast.show('Document row removed', 'List Updated', 'info');
      });

      this.elTableBody.appendChild(tr);
    });

    if (this.elChecklistStatsBadge) {
      this.elChecklistStatsBadge.textContent = `${receivedCount} / ${docs.length} Received`;
    }
  }

  // --- AUTHENTIC DEOMOGRA LIVE A4 PREVIEW & 2-WAY SYNC (CHOICE 1-B & 2-A) ---

  _renderLiveReceiptPreview() {
    if (!this.elA4Page || this._isBatchPrinting) return;

    const student = this.engine.getActiveStudent();
    const settings = this.engine.settings;
    const isDual = settings.layoutMode === 'dual';

    if (!student) {
      this.elA4Page.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center py-20 text-center text-slate-400">
          <span class="material-symbols-outlined text-[48px] text-slate-300 mb-2">receipt_long</span>
          <p class="font-bold text-[16px] text-slate-700">Receipt Preview Standby</p>
          <p class="text-[12px] max-w-sm mt-1">Select a candidate from the Student Roster to generate an authentic Deomogra A4 Document Checklist.</p>
        </div>
      `;
      return;
    }

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const docs = receipt.documents;

    if (isDual) {
      // Split 2-in-1 Dual Copy Layout (College Copy + Student Copy)
      this.elA4Page.innerHTML = `
        ${this._buildSingleReceiptHtml(student, receipt, docs, settings, 'COLLEGE OFFICE COPY')}
        <div class="dual-split-divider"></div>
        ${this._buildSingleReceiptHtml(student, receipt, docs, settings, 'CANDIDATE ACKNOWLEDGEMENT COPY')}
      `;
    } else {
      // Authentic Deomogra Full A4 Page
      this.elA4Page.innerHTML = this._buildSingleReceiptHtml(student, receipt, docs, settings, 'LIST OF DOCUMENT (ORIGNAL)');
    }

    // Attach Dual Live-Sync Listeners (Choice 2-A)
    this._bindInSheetSyncEvents(student, receipt);
  }

  _buildSingleReceiptHtml(student, receipt, docs, settings, customTitle) {
    const isDual = settings.layoutMode === 'dual';
    const schoolNo = this.engine.schoolNo || '45';
    const academicYear = this.engine.academicYear || '2026-27';
    const docTitle = customTitle || settings.docTitle || 'LIST OF DOCUMENT (ORIGNAL)';
    const batchText = `${settings.batchTitle || 'BATCH YEAR'} ${academicYear}`;

    // Logo rendering (Left 24mm)
    let logoHtml = '';
    if (settings.logoDataUrl) {
      logoHtml = `<img src="${settings.logoDataUrl}" class="logo" alt="Logo">`;
    } else {
      logoHtml = `
        <div class="logo flex items-center justify-center bg-slate-100 border border-slate-300 rounded text-slate-500 font-bold text-[10px]" style="width: 24mm; height: 24mm;">
          SEAL
        </div>
      `;
    }

    // Right Circular School / Form / Serial Badge (Choice 1-B)
    const serialBadgeHtml = `<div class="serial" title="School Form No.">${schoolNo}</div>`;

    // Student Photo Box (Choice 1-B: Hybrid Deomogra + Photo Box)
    let photoBoxHtml = '';
    if (settings.showPhoto !== false) {
      if (student.photoDataUrl) {
        photoBoxHtml = `
          <div class="student-photo-box" title="Student Photo">
            <img src="${student.photoDataUrl}" alt="${this._escapeHtml(student.name)}">
          </div>
        `;
      } else {
        photoBoxHtml = `
          <div class="student-photo-box" title="Affix Student Photo">
            <span class="placeholder-text">STUDENT<br>PHOTO</span>
          </div>
        `;
      }
    }

    // 4-Column Table Rows: SR.NO | NAME OF DOCUMENT | OK | Remark
    const tableRowsHtml = docs.map((doc, idx) => {
      const okVal = doc.submitted ? (doc.status === '✓' ? '✓' : (doc.status || '✓')) : '';
      return `
        <tr>
          <td style="text-align: center; font-weight: bold;">${idx + 1}</td>
          <td>
            <input class="cell-input in-sheet-doc-name" data-idx="${idx}" value="${this._escapeHtml(doc.name)}" style="font-weight: bold;" title="Click to rename document in-sheet">
          </td>
          <td style="text-align: center;">
            <input class="cell-input ok-input in-sheet-doc-ok" data-idx="${idx}" value="${this._escapeHtml(okVal)}" placeholder="" title="Type ✓ or text to mark OK">
          </td>
          <td>
            <input class="cell-input in-sheet-doc-remark" data-idx="${idx}" value="${this._escapeHtml(doc.remarks || '')}" placeholder="" title="Type remark in-sheet">
          </td>
        </tr>
      `;
    }).join('');

    const admissionDateVal = student.admissionDate || formatDisplayDate(getTodayDateString());

    return `
      <!-- Deomogra Authentic Header -->
      <div class="header">
        ${logoHtml}
        ${serialBadgeHtml}
        <div class="school">${this._escapeHtml(settings.collegeName)}</div>
        <div class="title">${this._escapeHtml(docTitle)}</div>
        <div class="batch">${this._escapeHtml(batchText)}</div>
      </div>

      <!-- Student Photo Box (Choice 1-B) -->
      ${photoBoxHtml}

      <!-- Details Section with Bullets & In-Sheet Inputs -->
      <div class="details">
        <div class="row">
          <span class="tag">&bull; ${settings.studentLabel || 'NAME OF STUDENT'} :-</span>
          <input class="editable in-sheet-student" data-field="name" value="${this._escapeHtml(student.name || '')}" placeholder="ENTER STUDENT FULL NAME" style="font-weight: bold; text-transform: uppercase;">
        </div>
        <div class="row">
          <span class="tag">&bull; ${settings.rollLabel || 'ROLL NO.'} :-</span>
          <input class="editable in-sheet-student" data-field="rollNo" value="${this._escapeHtml(student.rollNo || '')}" placeholder="ENTER ROLL NO.">
        </div>
        <div class="row">
          <span class="tag">&bull; ${settings.aadharLabel || 'AADHAAR CARD NO.'} :-</span>
          <input class="editable in-sheet-student" data-field="aadhaarNo" value="${this._escapeHtml(student.aadhaarNo || '')}" placeholder="ENTER 12-DIGIT AADHAAR CARD NO.">
        </div>
      </div>

      <!-- 4-Column Document Checklist Table -->
      <table class="doc-table">
        <thead>
          <tr>
            <th style="width: 13mm;">SR.NO</th>
            <th style="width: 92mm;">NAME OF DOCUMENT</th>
            <th style="width: 16mm;">OK</th>
            <th>Remark</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
      </table>

      <!-- Bottom Signatures with Configurable Gap -->
      <div class="bottom" style="margin-top: ${settings.signatureGap || 45}mm;">
        <div class="sig">
          <div class="sig-line"></div>
          <div>${settings.signatures.clerk.label || 'CLERK NAME'}</div>
          <div style="font-size: 10px; color: #555; font-weight: normal;">(${this._escapeHtml(settings.signatures.clerk.clerkName || 'VIJAY YADAV')})</div>
        </div>
        <div class="sig">
          <div class="sig-line"></div>
          <div>${settings.signatures.student.label || 'STUDENT NAME'}</div>
          <div style="font-size: 10px; color: #555; font-weight: normal;">(${this._escapeHtml(student.name || '')})</div>
        </div>
      </div>

      <!-- Date of Admission Row -->
      <div class="date-row">
        &bull; ${settings.dateLabel || 'DATE OF ADMISSION'} :- 
        <input class="editable in-sheet-student" data-field="admissionDate" value="${this._escapeHtml(admissionDateVal)}" style="width: 120px; display: inline-block;">
      </div>
    `;
  }

  /**
   * Binds direct in-sheet 2-way real-time sync listeners (Choice 2-A)
   */
  _bindInSheetSyncEvents(student, receipt) {
    if (!this.elA4Page) return;

    // 1. In-sheet student details sync
    const studentInputs = this.elA4Page.querySelectorAll('.in-sheet-student');
    studentInputs.forEach(input => {
      const field = input.dataset.field;
      input.addEventListener('input', () => {
        const val = input.value;
        this.engine.updateStudent(student.id, { [field]: val });

        if (field === 'name') {
          if (this.elActiveStudentName) this.elActiveStudentName.textContent = val.toUpperCase();
          if (this.elFooterStudentName) this.elFooterStudentName.textContent = val.toUpperCase();
          // Update student signature label in-sheet
          const sigName = this.elA4Page.querySelector('.bottom .sig:nth-child(2) div:last-child');
          if (sigName) sigName.textContent = `(${val.toUpperCase()})`;
        }
      });
    });

    // 2. In-sheet document name edit
    const docNameInputs = this.elA4Page.querySelectorAll('.in-sheet-doc-name');
    docNameInputs.forEach(input => {
      const idx = parseInt(input.dataset.idx, 10);
      input.addEventListener('input', () => {
        const doc = receipt.documents[idx];
        if (doc) {
          doc.name = input.value;
          this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, false);
          // Sync to left workstation table
          const leftNameInput = this.elTableBody?.querySelector(`tr[data-idx="${idx}"] .doc-name-input`);
          if (leftNameInput) leftNameInput.value = doc.name;
        }
      });
    });

    // 3. In-sheet OK column edit
    const docOkInputs = this.elA4Page.querySelectorAll('.in-sheet-doc-ok');
    docOkInputs.forEach(input => {
      const idx = parseInt(input.dataset.idx, 10);
      input.addEventListener('input', () => {
        const doc = receipt.documents[idx];
        if (doc) {
          const raw = input.value.trim();
          const isOk = raw === '✓' || raw.toLowerCase() === 'v' || raw.toLowerCase() === 'y' || raw === '1' || (raw !== '' && raw !== '-');
          doc.submitted = isOk;
          doc.status = raw || (isOk ? '✓' : '');
          if (isOk && !doc.date) doc.date = getTodayDateString();

          this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, false);

          // Sync to left workstation table
          const leftRow = this.elTableBody?.querySelector(`tr[data-idx="${idx}"]`);
          if (leftRow) {
            const leftChk = leftRow.querySelector('.doc-chk');
            if (leftChk) leftChk.checked = isOk;
            if (isOk) leftRow.classList.add('row-checked');
            else leftRow.classList.remove('row-checked');
          }
          this._renderFooterTelemetry();
        }
      });
    });

    // 4. In-sheet remark edit
    const docRemarkInputs = this.elA4Page.querySelectorAll('.in-sheet-doc-remark');
    docRemarkInputs.forEach(input => {
      const idx = parseInt(input.dataset.idx, 10);
      input.addEventListener('input', () => {
        const doc = receipt.documents[idx];
        if (doc) {
          doc.remarks = input.value;
          this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, false);
          // Sync to left workstation table
          const leftRemark = this.elTableBody?.querySelector(`tr[data-idx="${idx}"] .doc-remarks-input`);
          if (leftRemark) leftRemark.value = doc.remarks;
        }
      });
    });
  }

  // --- BATCH PRINT ALL STUDENTS (CHOICE 3-A) ---

  printAllStudents() {
    if (!this.engine.students || this.engine.students.length === 0) {
      toast.show('No students in roster to print.', 'Roster Empty', 'warning');
      return;
    }

    this._isBatchPrinting = true;
    const settings = this.engine.settings;
    const originalHtml = this.elA4Page.innerHTML;

    // Build all sheets sequentially with page-break-after: always
    const allSheetsHtml = this.engine.students.map(student => {
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      const docs = receipt.documents;
      const sheetContent = this._buildSingleReceiptHtml(student, receipt, docs, settings, 'LIST OF DOCUMENT (ORIGNAL)');
      return `<div class="sheet" style="page-break-after: always; margin-bottom: 20mm;">${sheetContent}</div>`;
    }).join('');

    this.elA4Page.innerHTML = `<div class="multi-page-print-wrapper">${allSheetsHtml}</div>`;
    toast.show(`Prepared batch print for ${this.engine.students.length} students. Opening print dialog...`, 'Batch Printing', 'info');

    // Trigger Print
    setTimeout(() => {
      window.print();
      // Restore single preview after print dialog
      setTimeout(() => {
        this._isBatchPrinting = false;
        this._renderAll();
      }, 500);
    }, 250);
  }

  _renderFooterTelemetry() {
    const student = this.engine.getActiveStudent();
    if (student) {
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      const docs = receipt.documents;
      const received = docs.filter(d => d.submitted).length;

      if (this.elFooterStudentName) this.elFooterStudentName.textContent = student.name;
      if (this.elFooterDocsStatus) this.elFooterDocsStatus.textContent = `${received} / ${docs.length} Received`;
      if (this.elFooterRevisionText) this.elFooterRevisionText.textContent = `Revision #${receipt.revision || 0}`;
    } else {
      if (this.elFooterStudentName) this.elFooterStudentName.textContent = 'None';
      if (this.elFooterDocsStatus) this.elFooterDocsStatus.textContent = '0 / 0 Received';
      if (this.elFooterRevisionText) this.elFooterRevisionText.textContent = 'Revision #0';
    }
  }

  // --- ACTIONS & MODAL CONTROLLERS ---

  _toggleAllDocuments(received = true) {
    const student = this.engine.getActiveStudent();
    if (!student) return;

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const today = getTodayDateString();

    receipt.documents.forEach(doc => {
      doc.submitted = received;
      doc.status = received ? '✓' : '';
      if (received && !doc.date) doc.date = today;
    });

    this._saveCurrentReceipt(false);
    this._renderAll();
    toast.show(received ? 'All documents marked as received' : 'Checklist cleared', 'Bulk Updated', 'info');
  }

  _addNewDocumentFromInput() {
    const title = this.elInputNewDocName?.value.trim();
    if (!title) return;

    const student = this.engine.getActiveStudent();
    if (!student) {
      toast.show('Please select a student first.', 'No Active Student', 'warning');
      return;
    }

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    receipt.documents.push({
      id: Math.random().toString(36).substring(2, 9),
      name: title.toUpperCase(),
      submitted: false,
      status: 'Original',
      date: '',
      remarks: '',
      order: receipt.documents.length + 1
    });

    this.elInputNewDocName.value = '';
    this._saveCurrentReceipt(false);
    this._renderAll();
    toast.show(`Added ${title.toUpperCase()}`, 'Document Added', 'success');
  }

  _saveCurrentReceipt(incrementRevision = false) {
    const student = this.engine.getActiveStudent();
    if (!student) return;

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, incrementRevision);
  }

  saveAndPrint() {
    const student = this.engine.getActiveStudent();
    if (!student) {
      toast.show('Please enroll or select a student before printing.', 'No Student Selected', 'warning');
      return;
    }

    // 1. Save student receipt & increment revision count
    const savedRecord = this.engine.saveStudentReceipt(
      student.id,
      this.engine.activePreset,
      this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset).documents,
      true
    );

    this._renderAll();
    toast.show(`Saved revision #${savedRecord.revision}. Opening print dialog...`, 'Preparing Print', 'success');

    // 2. Immediate window.print() execution
    setTimeout(() => {
      window.print();
    }, 250);
  }

  // --- ZOOM & LAYOUT ---

  _setZoom(zoomLevel) {
    this.currentZoom = Math.max(0.4, Math.min(1.5, zoomLevel));
    if (this.elA4Page) {
      this.elA4Page.style.transform = `scale(${this.currentZoom})`;
    }
    if (this.elZoomLabel) {
      this.elZoomLabel.textContent = `${Math.round(this.currentZoom * 100)}%`;
    }
  }

  _setLayoutMode(mode) {
    this.engine.settings.layoutMode = mode;
    this.engine.saveSettings({ layoutMode: mode });

    if (this.elBtnLayoutSingle && this.elBtnLayoutDual) {
      if (mode === 'single') {
        this.elBtnLayoutSingle.className = 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer shadow-xs';
        this.elBtnLayoutDual.className = 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
      } else {
        this.elBtnLayoutSingle.className = 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
        this.elBtnLayoutDual.className = 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer shadow-xs';
      }
    }

    this._renderLiveReceiptPreview();
    toast.show(`Layout set to ${mode === 'single' ? 'Full A4 Page' : 'Split 2-in-1 Dual Copy'}`, 'Layout Updated', 'info');
  }

  // --- ROSTER MODAL CONTROLLERS ---

  openRosterModal() {
    if (!this.elRosterModal) return;
    this.elRosterModal.classList.remove('hidden');
    this._switchRosterTab('list');
    this._renderRosterList();
  }

  closeRosterModal() {
    this.elRosterModal?.classList.add('hidden');
  }

  _switchRosterTab(tab) {
    const tabs = [this.elTabRosterList, this.elTabRosterPaste, this.elTabRosterExcel];
    const panes = [this.elRosterPaneList, this.elRosterPanePaste, this.elRosterPaneExcel];

    tabs.forEach(t => {
      t?.classList.remove('border-b-2', 'border-primary', 'text-primary', 'font-bold');
      t?.classList.add('text-secondary', 'font-semibold');
    });
    panes.forEach(p => p?.classList.add('hidden'));

    if (tab === 'list') {
      this.elTabRosterList?.classList.add('border-b-2', 'border-primary', 'text-primary', 'font-bold');
      this.elRosterPaneList?.classList.remove('hidden');
      this._renderRosterList();
    } else if (tab === 'paste') {
      this.elTabRosterPaste?.classList.add('border-b-2', 'border-primary', 'text-primary', 'font-bold');
      this.elRosterPanePaste?.classList.remove('hidden');
    } else if (tab === 'excel') {
      this.elTabRosterExcel?.classList.add('border-b-2', 'border-primary', 'text-primary', 'font-bold');
      this.elRosterPaneExcel?.classList.remove('hidden');
    }
  }

  _renderRosterList() {
    if (!this.elRosterTableBody) return;
    this.elRosterTableBody.innerHTML = '';

    const query = (this.elInputSearchRoster?.value || '').toLowerCase().trim();
    const filtered = this.engine.students.filter(s => {
      return (
        s.name.toLowerCase().includes(query) ||
        (s.admissionNo && s.admissionNo.toLowerCase().includes(query)) ||
        (s.rollNo && s.rollNo.toLowerCase().includes(query))
      );
    });

    if (this.elModalStudentCount) {
      this.elModalStudentCount.textContent = String(this.engine.students.length);
    }

    if (filtered.length === 0) {
      this.elRosterTableBody.innerHTML = `
        <tr>
          <td colspan="7" class="py-8 text-center text-secondary">
            No students found matching "${query}". Use Quick Paste or Add Student.
          </td>
        </tr>
      `;
      return;
    }

    filtered.forEach(student => {
      const isSelected = student.id === this.engine.activeStudentId;
      const tr = document.createElement('tr');
      tr.className = `hover:bg-surface-container transition-colors ${isSelected ? 'bg-primary/10 font-semibold' : ''}`;

      tr.innerHTML = `
        <td class="py-2 px-3">
          <div class="photo-picker-trigger w-8 h-8 rounded-lg bg-surface border border-outline-variant/50 flex items-center justify-center cursor-pointer overflow-hidden hover:border-primary" title="Click to pick photo">
            ${student.photoDataUrl ? `<img src="${student.photoDataUrl}" class="w-full h-full object-cover">` : `<span class="material-symbols-outlined text-[18px] text-secondary">add_a_photo</span>`}
          </div>
        </td>
        <td class="py-2 px-3">
          <div class="font-bold text-[12px] text-on-surface">${this._escapeHtml(student.name)}</div>
          <div class="text-[10px] text-secondary">${this._escapeHtml(student.course || 'No Course')}</div>
        </td>
        <td class="py-2 px-3 font-mono-code text-[11px] text-slate-600">${this._escapeHtml(student.admissionNo || '-')}</td>
        <td class="py-2 px-3 font-mono-code text-[11px] text-slate-600">${this._escapeHtml(student.rollNo || '-')}</td>
        <td class="py-2 px-3">
          <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-surface-container text-on-surface border border-outline-variant/40">${student.category || 'OPEN'}</span>
        </td>
        <td class="py-2 px-3 font-mono-code text-[11px] text-slate-600">${this._escapeHtml(student.mobile || '-')}</td>
        <td class="py-2 px-3 text-center">
          <div class="flex items-center justify-center gap-1.5">
            <button type="button" class="btn-select-student px-2.5 py-1 text-[11px] font-bold rounded ${isSelected ? 'bg-emerald-600 text-white' : 'bg-primary text-white hover:bg-primary-container'} cursor-pointer">
              ${isSelected ? 'Selected' : 'Select'}
            </button>
            <button type="button" class="btn-delete-student w-6 h-6 rounded text-secondary hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer" title="Delete Student">
              <span class="material-symbols-outlined text-[16px]">delete</span>
            </button>
          </div>
        </td>
      `;

      // Select student
      tr.querySelector('.btn-select-student')?.addEventListener('click', () => {
        this.engine.setActiveStudent(student.id);
        this.closeRosterModal();
        this._renderAll();
        toast.show(`Loaded record for ${student.name}`, 'Student Selected', 'info');
      });

      // Photo picker trigger
      tr.querySelector('.photo-picker-trigger')?.addEventListener('click', () => {
        this.activePhotoUploadStudentId = student.id;
        this.elHiddenPhotoInput?.click();
      });

      // Delete student
      tr.querySelector('.btn-delete-student')?.addEventListener('click', () => {
        if (confirm(`Are you sure you want to delete ${student.name}?`)) {
          this.engine.deleteStudent(student.id);
          this._renderAll();
          this._renderRosterList();
          toast.show(`Deleted ${student.name}`, 'Student Removed', 'info');
        }
      });

      this.elRosterTableBody.appendChild(tr);
    });
  }

  // --- SETTINGS & TEMPLATE DESIGNER MODAL ---

  openSettingsModal() {
    if (!this.elSettingsModal) return;
    const s = this.engine.settings;

    if (this.elSetCollegeName) this.elSetCollegeName.value = s.collegeName || '';
    if (this.elSetAcademicYear) this.elSetAcademicYear.value = this.engine.academicYear || s.academicYear || '';
    if (this.elSetCollegeSubtitle) this.elSetCollegeSubtitle.value = s.collegeSubtitle || '';
    if (this.elSetCollegeAddress) this.elSetCollegeAddress.value = s.collegeAddress || '';
    if (this.elSetLogoPosition) this.elSetLogoPosition.value = s.logoPosition || 'left';
    if (this.elSetClerkName) this.elSetClerkName.value = s.signatures.clerk.clerkName || '';
    if (this.elSetAcknowledgementText) this.elSetAcknowledgementText.value = s.acknowledgementText || '';

    if (this.elChkSigStudent) this.elChkSigStudent.checked = s.signatures.student.enabled;
    if (this.elChkSigClerk) this.elChkSigClerk.checked = s.signatures.clerk.enabled;
    if (this.elChkSigPrincipal) this.elChkSigPrincipal.checked = s.signatures.principal.enabled;

    this._renderLogoPreview();
    this._renderDynamicFieldsToggles();

    this.elSettingsModal.classList.remove('hidden');
  }

  closeSettingsModal() {
    this.elSettingsModal?.classList.add('hidden');
  }

  _renderLogoPreview() {
    if (!this.elLogoPreviewBox) return;
    if (this.engine.settings.logoDataUrl) {
      this.elLogoPreviewBox.innerHTML = `<img src="${this.engine.settings.logoDataUrl}" class="w-full h-full object-contain">`;
    } else {
      this.elLogoPreviewBox.innerHTML = `<span class="material-symbols-outlined text-[24px] text-secondary">image</span>`;
    }
  }

  _renderDynamicFieldsToggles() {
    if (!this.elDynamicFieldsToggles) return;
    this.elDynamicFieldsToggles.innerHTML = '';

    this.engine.settings.enabledFields.forEach(f => {
      const lbl = document.createElement('label');
      lbl.className = 'flex items-center gap-2 p-2 rounded-lg bg-surface border border-outline-variant/30 text-[11px] font-semibold text-on-surface cursor-pointer hover:bg-surface-container';
      lbl.innerHTML = `
        <input type="checkbox" class="field-toggle-chk w-4 h-4 rounded text-primary" ${f.enabled ? 'checked' : ''} ${f.required ? 'disabled' : ''}>
        <span>${f.label}</span>
      `;
      const chk = lbl.querySelector('.field-toggle-chk');
      chk?.addEventListener('change', () => {
        f.enabled = chk.checked;
      });
      this.elDynamicFieldsToggles.appendChild(lbl);
    });
  }

  _saveSettingsFromModal() {
    const acdYear = this.elSetAcademicYear?.value.trim() || '2026-27';
    this.engine.setAcademicYear(acdYear);

    this.engine.saveSettings({
      collegeName: this.elSetCollegeName?.value.trim() || 'DEOMOGRA SCHOOL OF NURSING, NANDURBAR',
      academicYear: acdYear,
      collegeSubtitle: this.elSetCollegeSubtitle?.value.trim() || '',
      collegeAddress: this.elSetCollegeAddress?.value.trim() || '',
      logoPosition: this.elSetLogoPosition?.value || 'left',
      acknowledgementText: this.elSetAcknowledgementText?.value.trim() || '',
      signatures: {
        student: { enabled: !!this.elChkSigStudent?.checked, label: "STUDENT NAME" },
        clerk: { enabled: !!this.elChkSigClerk?.checked, label: "CLERK NAME", clerkName: this.elSetClerkName?.value.trim() || 'VIJAY YADAV' },
        principal: { enabled: !!this.elChkSigPrincipal?.checked, label: "PRINCIPAL SIGNATURE" }
      }
    });

    this.closeSettingsModal();
    this._renderAll();
    toast.show('Template settings saved & applied', 'Letterhead Ready', 'success');
  }

  // --- EDIT ALL DOCUMENTS MODAL ---

  openEditAllModal() {
    if (!this.elEditAllModal) return;
    const student = this.engine.getActiveStudent();
    if (!student) {
      toast.show('Select a student first.', 'No Active Student', 'warning');
      return;
    }

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    if (this.elEditAllTextarea) {
      this.elEditAllTextarea.value = receipt.documents.map(d => d.name).join('\n');
    }
    this.elEditAllModal.classList.remove('hidden');
  }

  closeEditAllModal() {
    this.elEditAllModal?.classList.add('hidden');
  }

  _saveEditAllModal() {
    const student = this.engine.getActiveStudent();
    if (!student || !this.elEditAllTextarea) return;

    const lines = this.elEditAllTextarea.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      toast.show('List cannot be completely empty.', 'Invalid List', 'warning');
      return;
    }

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const oldDocs = receipt.documents;

    // Preserve status/date/remarks for existing titles
    const updatedDocs = lines.map((name, idx) => {
      const upperName = name.toUpperCase();
      const existing = oldDocs.find(d => d.name.toUpperCase() === upperName);
      if (existing) {
        return { ...existing, name: upperName, order: idx + 1 };
      }
      return {
        id: Math.random().toString(36).substring(2, 9),
        name: upperName,
        submitted: false,
        status: 'Original',
        date: '',
        remarks: '',
        order: idx + 1
      };
    });

    receipt.documents = updatedDocs;
    this._saveCurrentReceipt(false);
    this.closeEditAllModal();
    this._renderAll();
    toast.show(`Updated checklist with ${updatedDocs.length} items`, 'Checklist Synchronized', 'success');
  }

  // --- UTILITIES ---

  _escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  _downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }
}

/**
 * Initializes and mounts DocumentRegisterUI
 */
export function initDocumentRegisterUI() {
  const ui = new DocumentRegisterUI();
  ui.init();
  if (typeof window !== 'undefined') {
    window.documentRegisterUI = ui;
  }
  return ui;
}
