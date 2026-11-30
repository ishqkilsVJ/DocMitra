/**
 * Document Register UI Controller (DocMitra Suite)
 * Manages Bento Workstation, Interactive Checklist Table, Live A4 Receipt Preview,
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
  }

  init() {
    this.engine.init();
    this._bindElements();
    this._bindEvents();
    this._renderAll();
    console.info('[DocMitra] Document Register UI initialized successfully.');
  }

  _bindElements() {
    // Top Ribbon
    this.elActiveStudentPill = document.getElementById('docregActiveStudentPill');
    this.elStudentAvatarMini = document.getElementById('docregStudentAvatarMini');
    this.elActiveStudentName = document.getElementById('docregActiveStudentName');
    this.elActiveStudentBadge = document.getElementById('docregActiveStudentBadge');
    this.elActiveStudentMeta = document.getElementById('docregActiveStudentMeta');
    this.elBtnPresetDropdown = document.getElementById('docregBtnPresetDropdown');
    this.elCurrentPresetLabel = document.getElementById('docregCurrentPresetLabel');
    this.elPresetFloatingMenu = document.getElementById('docregPresetFloatingMenu');
    this.elPresetMenuItems = document.getElementById('docregPresetMenuItems');
    this.elBtnImportRenameToolPresets = document.getElementById('docregBtnImportRenameToolPresets');
    this.elBtnOpenRoster = document.getElementById('docregBtnOpenRoster');
    this.elRosterCountBadge = document.getElementById('docregRosterCountBadge');
    this.elBtnOpenSettings = document.getElementById('docregBtnOpenSettings');

    // Workstation Checklist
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

    if (this.elCurrentPresetLabel) {
      this.elCurrentPresetLabel.textContent = this.engine.activePreset;
    }

    if (this.elRosterCountBadge) {
      this.elRosterCountBadge.textContent = String(this.engine.students.length);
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
            <option value="Original" ${doc.status === 'Original' ? 'selected' : ''}>Original</option>
            <option value="Attested Copy" ${doc.status === 'Attested Copy' ? 'selected' : ''}>Attested Copy</option>
            <option value="Self Attested" ${doc.status === 'Self Attested' ? 'selected' : ''}>Self Attested</option>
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

  _renderLiveReceiptPreview() {
    if (!this.elA4Page) return;

    const student = this.engine.getActiveStudent();
    const settings = this.engine.settings;
    const isDual = settings.layoutMode === 'dual';

    if (!student) {
      this.elA4Page.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center py-20 text-center text-slate-400">
          <span class="material-symbols-outlined text-[48px] text-slate-300 mb-2">receipt_long</span>
          <p class="font-bold text-[16px] text-slate-700">Receipt Preview Standby</p>
          <p class="text-[12px] max-w-sm mt-1">Select a candidate from the Student Roster to generate an authentic A4 Document Submission & Acknowledgement Receipt.</p>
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
      // Single Full Page A4 Layout
      this.elA4Page.innerHTML = this._buildSingleReceiptHtml(student, receipt, docs, settings, 'DOCUMENT SUBMISSION & ACKNOWLEDGEMENT RECEIPT');
    }
  }

  _buildSingleReceiptHtml(student, receipt, docs, settings, copyTitle) {
    const enabledFields = settings.enabledFields.filter(f => f.enabled);
    const isDual = settings.layoutMode === 'dual';
    const printDate = formatDisplayDate(getTodayDateString());
    const revision = receipt.revision || 0;

    // College logo rendering
    let logoHtml = '';
    if (settings.logoDataUrl) {
      logoHtml = `<img src="${settings.logoDataUrl}" class="w-14 h-14 object-contain">`;
    } else {
      logoHtml = `<div class="w-14 h-14 rounded-lg bg-slate-100 border border-slate-300 flex items-center justify-center font-bold text-slate-600 text-[10px]">SEAL</div>`;
    }

    // Dynamic Student Fields Grid
    const studentFieldsHtml = enabledFields.map(f => {
      let val = student[f.key] || '-';
      if (f.key === 'dob' && val) val = formatDisplayDate(val);
      return `
        <div class="flex items-center text-[11px] leading-tight">
          <span class="font-bold text-slate-600 w-28 shrink-0">${f.label}:</span>
          <span class="font-semibold text-slate-900 truncate">${this._escapeHtml(val)}</span>
        </div>
      `;
    }).join('');

    // Document Table Rows
    const docRowsHtml = docs.map((doc, idx) => {
      const isChecked = doc.submitted;
      const statusText = doc.status || 'Original';
      const formattedDate = doc.date ? formatDisplayDate(doc.date) : '-';

      return `
        <tr class="border-b border-slate-300 ${isChecked ? 'bg-slate-50/50' : ''}">
          <td class="py-1 px-1.5 text-center font-mono-code text-[10px] border-r border-slate-300">${idx + 1}</td>
          <td class="py-1 px-2 font-semibold text-[11px] border-r border-slate-300 text-slate-900">${this._escapeHtml(doc.name)}</td>
          <td class="py-1 px-2 text-center text-[10px] font-bold border-r border-slate-300 ${isChecked ? 'text-emerald-700' : 'text-slate-400'}">
            ${isChecked ? '✓ YES (' + statusText + ')' : '✕ NO'}
          </td>
          <td class="py-1 px-2 text-center font-mono-code text-[10px] border-r border-slate-300 text-slate-700">${formattedDate}</td>
          <td class="py-1 px-2 text-[10px] text-slate-600">${this._escapeHtml(doc.remarks || '-')}</td>
        </tr>
      `;
    }).join('');

    // Student photo box
    let photoBoxHtml = '';
    if (student.photoDataUrl) {
      photoBoxHtml = `
        <div class="w-20 h-24 border border-slate-400 p-0.5 rounded shadow-2xs shrink-0 overflow-hidden bg-white">
          <img src="${student.photoDataUrl}" class="w-full h-full object-cover">
        </div>
      `;
    } else {
      photoBoxHtml = `
        <div class="w-20 h-24 border-2 border-dashed border-slate-300 rounded shrink-0 flex flex-col items-center justify-center text-center p-1 bg-slate-50">
          <span class="material-symbols-outlined text-[20px] text-slate-400">person</span>
          <span class="text-[9px] text-slate-400 font-bold mt-1">AFFIX PHOTO</span>
        </div>
      `;
    }

    return `
      <div class="a4-receipt-box ${isDual ? 'text-[11px]' : ''}">
        
        <!-- Header: College Letterhead & Logo -->
        <div class="flex items-center justify-between gap-3 pb-2 border-b-2 border-slate-900">
          ${settings.logoPosition === 'left' ? logoHtml : ''}
          <div class="flex-1 text-center">
            <h1 class="font-extrabold text-[15px] uppercase tracking-wide text-slate-950 font-serif leading-tight">${this._escapeHtml(settings.collegeName)}</h1>
            <p class="text-[10px] font-semibold text-slate-700 uppercase mt-0.5">${this._escapeHtml(settings.collegeSubtitle)}</p>
            <p class="text-[9px] text-slate-600 mt-0.5">${this._escapeHtml(settings.collegeAddress)}</p>
          </div>
          ${settings.logoPosition === 'right' ? logoHtml : (settings.logoPosition === 'center' ? '' : '<div class="w-14"></div>')}
        </div>

        <!-- Receipt Title Bar & Meta -->
        <div class="flex items-center justify-between py-1 border-b border-slate-300 text-[10px] bg-slate-100 px-2 mt-1 font-semibold text-slate-800">
          <span class="font-mono-code">ACADEMIC YEAR: ${this._escapeHtml(settings.academicYear)}</span>
          <span class="font-extrabold tracking-wider uppercase text-slate-950">${copyTitle}</span>
          <span class="font-mono-code">DATE: ${printDate} ${revision > 0 ? '(Rev #' + revision + ')' : ''}</span>
        </div>

        <!-- Student Information & Photo Box -->
        <div class="flex items-start justify-between gap-4 p-2 bg-white border-b border-slate-300 my-1">
          <div class="flex-1 grid grid-cols-2 gap-x-4 gap-y-1">
            ${studentFieldsHtml}
          </div>
          ${photoBoxHtml}
        </div>

        <!-- Submitted Documents Table -->
        <table class="w-full border-collapse border border-slate-300 my-1 text-left">
          <thead class="bg-slate-200/80 text-slate-900 font-bold text-[10px] uppercase border-b border-slate-300">
            <tr>
              <th class="py-1 px-1.5 text-center w-8 border-r border-slate-300">Sr.</th>
              <th class="py-1 px-2 border-r border-slate-300">Document Particulars</th>
              <th class="py-1 px-2 text-center w-28 border-r border-slate-300">Submission Status</th>
              <th class="py-1 px-2 text-center w-24 border-r border-slate-300">Date Received</th>
              <th class="py-1 px-2 w-28">Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${docRowsHtml}
          </tbody>
        </table>

        <!-- Acknowledgement Declaration Text -->
        <p class="text-[9px] text-slate-700 italic my-2 px-1">
          <strong>Declaration:</strong> ${this._escapeHtml(settings.acknowledgementText)}
        </p>

        <!-- Signatures & Authority Block -->
        <div class="grid grid-cols-3 gap-4 pt-6 border-t border-slate-300 text-center mt-3">
          <!-- Student Signature -->
          <div>
            <div class="h-7 border-b border-slate-400"></div>
            <span class="block text-[10px] font-bold text-slate-900 mt-1">${settings.signatures.student.label}</span>
            <span class="block text-[9px] text-slate-600 truncate">(${this._escapeHtml(student.name)})</span>
          </div>

          <!-- Clerk / Receiver Signature -->
          <div>
            <div class="h-7 border-b border-slate-400"></div>
            <span class="block text-[10px] font-bold text-slate-900 mt-1">${settings.signatures.clerk.label}</span>
            <span class="block text-[9px] text-slate-600">(${this._escapeHtml(settings.signatures.clerk.clerkName || 'Dealing Clerk')})</span>
          </div>

          <!-- Principal Signature / Seal -->
          <div>
            <div class="h-7 border-b border-slate-400"></div>
            <span class="block text-[10px] font-bold text-slate-900 mt-1">${settings.signatures.principal.label}</span>
            <span class="block text-[9px] text-slate-600">(With College Seal)</span>
          </div>
        </div>

      </div>
    `;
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
    if (this.elSetAcademicYear) this.elSetAcademicYear.value = s.academicYear || '';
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
    this.engine.saveSettings({
      collegeName: this.elSetCollegeName?.value.trim() || 'COLLEGE NAME',
      academicYear: this.elSetAcademicYear?.value.trim() || '2026 - 2027',
      collegeSubtitle: this.elSetCollegeSubtitle?.value.trim() || '',
      collegeAddress: this.elSetCollegeAddress?.value.trim() || '',
      logoPosition: this.elSetLogoPosition?.value || 'left',
      acknowledgementText: this.elSetAcknowledgementText?.value.trim() || '',
      signatures: {
        student: { enabled: !!this.elChkSigStudent?.checked, label: "Candidate's Signature" },
        clerk: { enabled: !!this.elChkSigClerk?.checked, label: "Dealing Clerk / Receiver", clerkName: this.elSetClerkName?.value.trim() || 'Dealing Clerk' },
        principal: { enabled: !!this.elChkSigPrincipal?.checked, label: "Principal / Competent Authority" }
      }
    });

    this.closeSettingsModal();
    this._renderLiveReceiptPreview();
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
