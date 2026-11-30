/**
 * Document Register UI Controller (DocMitra Suite) — Bento Workstation V2
 * 65/35 Always-Visible Live A4 Stage & Right Control Dock,
 * 1-Click OK Toggle with Auto-SUBMITTED Remark, Inline Row Insert Below, Drag Reordering,
 * Quick-Add Row on Enter, 5 Table Styles, 1-Click Fit to 1 A4 Page, Unlimited Header Lines,
 * Selectable Badge Shapes, Date Picker, and JSON Backup/Restore.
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
    this._isBatchPrinting = false;
    this.draggedDocIndex = -1;
  }

  init() {
    this.engine.init();
    this._bindElements();
    this._bindEvents();
    this._renderAll();
    console.info('[DocMitra] Document Register Bento Workstation V2 initialized successfully.');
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
    this.elBtnPrintAllStudents = document.getElementById('docregBtnPrintAllStudents');
    this.elBtnLayoutSingle = document.getElementById('docregBtnLayoutSingle');
    this.elBtnLayoutDual = document.getElementById('docregBtnLayoutDual');
    this.elBtnZoomIn = document.getElementById('docregBtnZoomIn');
    this.elBtnZoomOut = document.getElementById('docregBtnZoomOut');
    this.elBtnZoomFit = document.getElementById('docregBtnZoomFit');
    this.elZoomLabel = document.getElementById('docregZoomLabel');

    // Stage & A4 Page (65% width)
    this.elMainStage = document.getElementById('docregMainStage');
    this.elPreviewViewport = document.getElementById('docregPreviewViewport');
    this.elA4Page = document.getElementById('docregA4Page');
    this.elStageDocCountBadge = document.getElementById('docregStageDocCountBadge');
    this.elChecklistStatsBadge = document.getElementById('docregChecklistStatsBadge');
    this.elTableStyleBadge = document.getElementById('docregTableStyleBadge');

    // Control Dock Navigation Tabs (35% width)
    this.dockTabStudents = document.getElementById('dockTabStudents');
    this.dockTabPresets = document.getElementById('dockTabPresets');
    this.dockTabHeader = document.getElementById('dockTabHeader');
    this.dockTabStyle = document.getElementById('dockTabStyle');
    this.dockTabSettings = document.getElementById('dockTabSettings');

    // Control Dock Panels
    this.dockPanelStudents = document.getElementById('dockPanelStudents');
    this.dockPanelPresets = document.getElementById('dockPanelPresets');
    this.dockPanelHeader = document.getElementById('dockPanelHeader');
    this.dockPanelStyle = document.getElementById('dockPanelStyle');
    this.dockPanelSettings = document.getElementById('dockPanelSettings');

    // Panel 1: Students Elements
    this.elDockPasteTextarea = document.getElementById('docregDockPasteTextarea');
    this.elDockPasteCategory = document.getElementById('docregDockPasteCategory');
    this.elBtnDockProcessPaste = document.getElementById('docregBtnDockProcessPaste');
    this.elBtnAddSingleStudent = document.getElementById('docregBtnAddSingleStudent');
    this.elDockStudentList = document.getElementById('docregDockStudentList');
    this.elDockStudentCount = document.getElementById('docregDockStudentCount');
    this.elBtnOpenFullRosterModal = document.getElementById('docregBtnOpenFullRosterModal');
    this.elBtnDockDownloadCsv = document.getElementById('docregBtnDockDownloadCsv');
    this.elBtnDockTriggerCsvImport = document.getElementById('docregBtnDockTriggerCsvImport');
    this.elDockFileInputCsv = document.getElementById('docregDockFileInputCsv');

    // Panel 2: Presets Elements
    this.elDockMasterDocsTextarea = document.getElementById('docregDockMasterDocsTextarea');
    this.elBtnDockLoadCurrentDocs = document.getElementById('docregBtnDockLoadCurrentDocs');
    this.elBtnDockSaveMasterDocs = document.getElementById('docregBtnDockSaveMasterDocs');
    this.elBtnDockApplyMasterDocs = document.getElementById('docregBtnDockApplyMasterDocs');
    this.elBtnDockSyncRenameTool = document.getElementById('docregBtnDockSyncRenameTool');
    this.elDockPresetsChips = document.getElementById('docregDockPresetsChips');

    // Panel 3: Header & Student Fields Elements
    this.elDockCollegeName = document.getElementById('docregDockCollegeName');
    this.elDockLogoBox = document.getElementById('docregDockLogoBox');
    this.elDockLogoFileInput = document.getElementById('docregDockLogoFileInput');
    this.elBtnDockUploadLogo = document.getElementById('docregBtnDockUploadLogo');
    this.elBtnDockRemoveLogo = document.getElementById('docregBtnDockRemoveLogo');
    this.badgeShapeBtns = document.querySelectorAll('.badge-shape-btn');
    this.elDockBadgeLabel = document.getElementById('docregDockBadgeLabel');
    this.elDockBadgeNumber = document.getElementById('docregDockBadgeNumber');
    this.elDockHeaderLinesContainer = document.getElementById('docregDockHeaderLinesContainer');
    this.elBtnAddHeaderLine = document.getElementById('docregBtnAddHeaderLine');
    this.btnLayout1Col = document.getElementById('btnLayout1Col');
    this.btnLayout2Col = document.getElementById('btnLayout2Col');
    this.chkShowRollNo = document.getElementById('chkShowRollNo');
    this.chkShowAadhaarNo = document.getElementById('chkShowAadhaarNo');
    this.chkShowStudentPhoto = document.getElementById('chkShowStudentPhoto');

    // Panel 4: Style & Fit Elements
    this.elBtnFit1Page = document.getElementById('docregBtnFit1Page');
    this.tableStyleOptions = document.querySelectorAll('.table-style-option');
    this.tableStyleRadios = document.querySelectorAll('input[name="tableStyleRadio"]');
    this.sliderRowHeight = document.getElementById('sliderRowHeight');
    this.labelRowHeight = document.getElementById('labelRowHeight');
    this.sliderFontSize = document.getElementById('sliderFontSize');
    this.labelFontSize = document.getElementById('labelFontSize');
    this.sliderSigGap = document.getElementById('sliderSigGap');
    this.labelSigGap = document.getElementById('labelSigGap');
    this.sliderSideMargin = document.getElementById('sliderSideMargin');
    this.labelSideMargin = document.getElementById('labelSideMargin');

    // Panel 5: Settings Elements
    this.elDockClerkName = document.getElementById('docregDockClerkName');
    this.chkSigClerk = document.getElementById('chkSigClerk');
    this.chkSigStudent = document.getElementById('chkSigStudent');
    this.chkSigPrincipal = document.getElementById('chkSigPrincipal');
    this.elBtnDockResetTemplate = document.getElementById('docregBtnDockResetTemplate');

    // Bottom Bar
    this.elBottomBar = document.getElementById('docregBottomBar');
    this.elFooterStudentName = document.getElementById('docregFooterStudentName');
    this.elFooterDocsStatus = document.getElementById('docregFooterDocsStatus');
    this.elFooterRevisionText = document.getElementById('docregFooterRevisionText');
    this.elBtnSaveDraft = document.getElementById('docregBtnSaveDraft');
    this.elBtnBackupMenuToggle = document.getElementById('docregBtnBackupMenuToggle');
    this.elBackupFloatingMenu = document.getElementById('docregBackupFloatingMenu');
    this.elBtnExportBackupJson = document.getElementById('docregBtnExportBackupJson');
    this.elBtnImportBackupJson = document.getElementById('docregBtnImportBackupJson');
    this.elFileInputBackupJson = document.getElementById('docregFileInputBackupJson');
    this.elBtnSaveAndPrint = document.getElementById('docregBtnSaveAndPrint');

    // Full Roster Modal Elements
    this.elFullRosterModal = document.getElementById('docregFullRosterModal');
    this.elBtnCloseFullRosterModal = document.getElementById('docregBtnCloseFullRosterModal');
    this.elBtnCloseFullRosterModalFooter = document.getElementById('docregBtnCloseFullRosterModalFooter');
    this.elFullRosterTableBody = document.getElementById('docregFullRosterTableBody');
    this.elBtnAddMasterStudentRow = document.getElementById('docregBtnAddMasterStudentRow');

    // Hidden helper inputs
    this.elHiddenPhotoInput = document.getElementById('docregHiddenPhotoInput');
    this.elHiddenDatePickerInput = document.getElementById('docregHiddenDatePickerInput');
  }

  _bindEvents() {
    // Dock Tab Navigation Switching (Choice 1-A)
    const tabs = [
      { btn: this.dockTabStudents, panel: this.dockPanelStudents },
      { btn: this.dockTabPresets, panel: this.dockPanelPresets },
      { btn: this.dockTabHeader, panel: this.dockPanelHeader },
      { btn: this.dockTabStyle, panel: this.dockPanelStyle },
      { btn: this.dockTabSettings, panel: this.dockPanelSettings }
    ];

    tabs.forEach(({ btn, panel }) => {
      btn?.addEventListener('click', () => {
        tabs.forEach(t => {
          t.btn?.classList.remove('active');
          t.panel?.classList.add('hidden');
        });
        btn.classList.add('active');
        panel?.classList.remove('hidden');
      });
    });

    // Top Student Dropdown & Inputs
    this.elStudentDropdownSelect?.addEventListener('change', () => {
      const val = this.elStudentDropdownSelect.value;
      if (val) {
        this.engine.setActiveStudent(val);
        this._renderAll();
      }
    });

    this.elInputSchoolNo?.addEventListener('input', () => {
      this.engine.setSchoolNo(this.elInputSchoolNo.value);
      this._updateSchoolBadge();
    });

    this.elInputAcademicYear?.addEventListener('input', () => {
      this.engine.setAcademicYear(this.elInputAcademicYear.value);
      this._updateBatchTitle();
    });

    // Preset Floating Menu
    this.elBtnPresetDropdown?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.elPresetFloatingMenu?.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!this.elPresetFloatingMenu?.contains(e.target) && !this.elBtnPresetDropdown?.contains(e.target)) {
        this.elPresetFloatingMenu?.classList.add('hidden');
      }
      if (!this.elBackupFloatingMenu?.contains(e.target) && !this.elBtnBackupMenuToggle?.contains(e.target)) {
        this.elBackupFloatingMenu?.classList.add('hidden');
      }
    });

    // Print All Students
    this.elBtnPrintAllStudents?.addEventListener('click', () => this.printAllStudents());

    // Layout Switcher (Single / Dual)
    this.elBtnLayoutSingle?.addEventListener('click', () => this._setLayoutMode('single'));
    this.elBtnLayoutDual?.addEventListener('click', () => this._setLayoutMode('dual'));

    // Zoom Controls
    this.elBtnZoomIn?.addEventListener('click', () => this._setZoom(this.currentZoom + 0.1));
    this.elBtnZoomOut?.addEventListener('click', () => this._setZoom(this.currentZoom - 0.1));
    this.elBtnZoomFit?.addEventListener('click', () => this._setZoom(0.75));

    // Panel 1: Students Events
    this.elBtnDockProcessPaste?.addEventListener('click', () => {
      const text = this.elDockPasteTextarea?.value || '';
      const cat = this.elDockPasteCategory?.value || 'OPEN';
      const added = this.engine.parseQuickPasteNames(text, cat);
      if (added > 0) {
        if (!this.engine.activeStudentId && this.engine.students.length > 0) {
          this.engine.setActiveStudent(this.engine.students[0].id);
        }
        this.elDockPasteTextarea.value = '';
        this._renderAll();
        toast.show(`Added ${added} students to roster!`, 'Intake Complete', 'success');
      } else {
        toast.show('Please enter at least one student name.', 'No Names Found', 'warning');
      }
    });

    this.elBtnAddSingleStudent?.addEventListener('click', () => {
      const name = prompt('Enter Student Full Name:');
      if (name && name.trim()) {
        const student = this.engine.addStudent({ name: name.trim() });
        this.engine.setActiveStudent(student.id);
        this._renderAll();
        toast.show(`Added ${student.name}`, 'Student Enrolled', 'success');
      }
    });

    // Full Roster Master Table Modal
    this.elBtnOpenFullRosterModal?.addEventListener('click', () => this.openFullRosterModal());
    this.elActiveStudentPill?.addEventListener('click', () => this.openFullRosterModal());
    this.elBtnCloseFullRosterModal?.addEventListener('click', () => this.closeFullRosterModal());
    this.elBtnCloseFullRosterModalFooter?.addEventListener('click', () => this.closeFullRosterModal());
    this.elBtnAddMasterStudentRow?.addEventListener('click', () => {
      this.engine.addStudent({ name: 'NEW STUDENT' });
      this._renderFullRosterTable();
      this._renderAll();
    });

    // CSV Download & Import
    this.elBtnDockDownloadCsv?.addEventListener('click', () => {
      const csv = this.engine.generateCsvTemplate();
      this._downloadFile(csv, 'DocMitra_Student_Template.csv', 'text/csv;charset=utf-8;');
      toast.show('CSV template downloaded', 'Excel Ready', 'success');
    });

    this.elBtnDockTriggerCsvImport?.addEventListener('click', () => this.elDockFileInputCsv?.click());
    this.elDockFileInputCsv?.addEventListener('change', (e) => {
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
              toast.show(`Imported ${count} students from CSV!`, 'Import Successful', 'success');
            } else {
              toast.show('No valid records found in file', 'Invalid CSV', 'warning');
            }
          } catch (err) {
            toast.show('Failed to parse CSV file', 'Import Error', 'error');
          }
        };
        reader.readAsText(file);
      }
      e.target.value = '';
    });

    // Panel 2: Presets Events
    this.elBtnDockLoadCurrentDocs?.addEventListener('click', () => {
      const student = this.engine.getActiveStudent();
      if (!student) return;
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      if (this.elDockMasterDocsTextarea) {
        this.elDockMasterDocsTextarea.value = receipt.documents.map(d => `${d.name} | ${d.status || ''} | ${d.remarks || ''}`).join('\n');
      }
      toast.show('Loaded current document items into master list', 'List Loaded', 'info');
    });

    this.elBtnDockSaveMasterDocs?.addEventListener('click', () => {
      const pName = prompt('Enter Preset Name:', this.engine.activePreset);
      if (!pName || !pName.trim()) return;
      const lines = (this.elDockMasterDocsTextarea?.value || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const docNames = lines.map(line => line.split('|')[0].trim()).filter(Boolean);
      if (docNames.length > 0) {
        this.engine.addCustomPreset(pName.trim().toUpperCase(), docNames);
        this.engine.activePreset = pName.trim().toUpperCase();
        this._renderAll();
        toast.show(`Saved preset "${pName.trim().toUpperCase()}"`, 'Preset Created', 'success');
      }
    });

    this.elBtnDockApplyMasterDocs?.addEventListener('click', () => {
      const student = this.engine.getActiveStudent();
      if (!student) return;
      const lines = (this.elDockMasterDocsTextarea?.value || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) return;

      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      receipt.documents = lines.map((line, idx) => {
        const parts = line.split('|').map(p => p.trim());
        const name = parts[0].toUpperCase();
        const status = parts[1] || '';
        const remarks = parts[2] || (status === '✓' ? 'SUBMITTED' : '');
        return {
          id: Math.random().toString(36).substring(2, 9),
          name,
          submitted: status === '✓',
          status,
          date: status === '✓' ? getTodayDateString() : '',
          remarks,
          order: idx + 1
        };
      });

      this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, false);
      this._renderAll();
      toast.show(`Applied ${receipt.documents.length} documents to student`, 'Checklist Updated', 'success');
    });

    this.elBtnDockSyncRenameTool?.addEventListener('click', () => {
      const count = this.engine.importRenameToolPresets();
      this._renderAll();
      toast.show(`Synchronized ${count} checklists from Rename Tool`, 'Presets Synced', 'success');
    });

    // Panel 3: Header & Student Fields Events
    this.elDockCollegeName?.addEventListener('input', () => {
      this.engine.settings.collegeName = this.elDockCollegeName.value.trim();
      this.engine.saveSettings({ collegeName: this.engine.settings.collegeName });
      this._renderLiveReceiptPreview();
    });

    this.elBtnDockUploadLogo?.addEventListener('click', () => this.elDockLogoFileInput?.click());
    this.elDockLogoFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (file) {
        try {
          const compressed = await this.engine.compressImage(file, 200, 200, 0.9);
          this.engine.settings.logoDataUrl = compressed;
          this.engine.saveSettings({ logoDataUrl: compressed });
          this._renderLogoPreview();
          this._renderLiveReceiptPreview();
          toast.show('Logo uploaded and applied to letterhead', 'Logo Updated', 'success');
        } catch (err) {
          toast.show('Failed to process logo image', 'Image Error', 'error');
        }
      }
      e.target.value = '';
    });

    this.elBtnDockRemoveLogo?.addEventListener('click', () => {
      this.engine.settings.logoDataUrl = '';
      this.engine.saveSettings({ logoDataUrl: '' });
      this._renderLogoPreview();
      this._renderLiveReceiptPreview();
      toast.show('Logo removed', 'Letterhead Cleared', 'info');
    });

    // Badge Shape Buttons
    this.badgeShapeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.badgeShapeBtns.forEach(b => {
          b.className = 'badge-shape-btn py-1 px-1 rounded border border-outline-variant/40 hover:bg-surface-container text-secondary text-center cursor-pointer';
        });
        btn.className = 'badge-shape-btn py-1 px-1 rounded border border-primary bg-primary/10 text-primary text-center cursor-pointer';
        const shape = btn.id.replace('badgeShape', '').toLowerCase();
        this.engine.settings.badgeShape = shape;
        this.engine.saveSettings({ badgeShape: shape });
        this._renderLiveReceiptPreview();
      });
    });

    this.elDockBadgeLabel?.addEventListener('input', () => {
      this.engine.settings.badgeLabel = this.elDockBadgeLabel.value.trim().toUpperCase();
      this.engine.saveSettings({ badgeLabel: this.engine.settings.badgeLabel });
      this._updateSchoolBadge();
    });

    this.elDockBadgeNumber?.addEventListener('input', () => {
      this.engine.setSchoolNo(this.elDockBadgeNumber.value.trim());
      if (this.elInputSchoolNo) this.elInputSchoolNo.value = this.engine.schoolNo;
      this._updateSchoolBadge();
    });

    this.elBtnAddHeaderLine?.addEventListener('click', () => {
      const newLine = {
        id: String(Date.now()),
        text: 'NEW HEADER SUBTITLE',
        size: 13,
        bold: true,
        color: '#111111',
        enabled: true
      };
      this.engine.settings.headerLines.push(newLine);
      this.engine.saveSettings({ headerLines: this.engine.settings.headerLines });
      this._renderHeaderLinesRepeater();
      this._renderLiveReceiptPreview();
    });

    // Student Layout Toggle (1-Col vs 2-Col)
    this.btnLayout1Col?.addEventListener('click', () => {
      this.btnLayout1Col.className = 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer';
      this.btnLayout2Col.className = 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
      this.engine.settings.studentFieldsLayout = '1-col';
      this.engine.saveSettings({ studentFieldsLayout: '1-col' });
      this._renderLiveReceiptPreview();
    });

    this.btnLayout2Col?.addEventListener('click', () => {
      this.btnLayout2Col.className = 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer';
      this.btnLayout1Col.className = 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
      this.engine.settings.studentFieldsLayout = '2-col';
      this.engine.saveSettings({ studentFieldsLayout: '2-col' });
      this._renderLiveReceiptPreview();
    });

    this.chkShowRollNo?.addEventListener('change', () => {
      this.engine.settings.showRoll = this.chkShowRollNo.checked;
      this.engine.saveSettings({ showRoll: this.chkShowRollNo.checked });
      this._renderLiveReceiptPreview();
    });

    this.chkShowAadhaarNo?.addEventListener('change', () => {
      this.engine.settings.showAadhar = this.chkShowAadhaarNo.checked;
      this.engine.saveSettings({ showAadhar: this.chkShowAadhaarNo.checked });
      this._renderLiveReceiptPreview();
    });

    this.chkShowStudentPhoto?.addEventListener('change', () => {
      this.engine.settings.showPhoto = this.chkShowStudentPhoto.checked;
      this.engine.saveSettings({ showPhoto: this.chkShowStudentPhoto.checked });
      this._renderLiveReceiptPreview();
    });

    // Panel 4: Table Style & 1-Page Fit Events
    this.tableStyleOptions.forEach(card => {
      card.addEventListener('click', () => {
        const style = card.dataset.style;
        this.tableStyleOptions.forEach(c => {
          c.className = 'table-style-option flex items-center justify-between p-2 rounded-lg border border-outline-variant/40 hover:bg-surface-container cursor-pointer';
          const r = c.querySelector('input[type="radio"]');
          if (r) r.checked = false;
        });
        card.className = 'table-style-option flex items-center justify-between p-2 rounded-lg border border-primary bg-primary/5 cursor-pointer';
        const radio = card.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;

        this.engine.settings.tableStyle = style;
        this.engine.saveSettings({ tableStyle: style });
        this._applyTableStyleToSheet();
        toast.show(`Table format set to ${style.toUpperCase()}`, 'Style Updated', 'info');
      });
    });

    // Dimensional Sliders
    this.sliderRowHeight?.addEventListener('input', () => {
      const val = parseFloat(this.sliderRowHeight.value);
      this.engine.settings.rowHeight = val;
      if (this.labelRowHeight) this.labelRowHeight.textContent = `${val.toFixed(1)} mm`;
      this.elA4Page?.style.setProperty('--row-height', `${val}mm`);
      this.engine.saveSettings({ rowHeight: val });
    });

    this.sliderFontSize?.addEventListener('input', () => {
      const val = parseFloat(this.sliderFontSize.value);
      this.engine.settings.tableFontSize = val;
      if (this.labelFontSize) this.labelFontSize.textContent = `${val.toFixed(1)} px`;
      this.elA4Page?.style.setProperty('--table-font-size', `${val}px`);
      this.engine.saveSettings({ tableFontSize: val });
    });

    this.sliderSigGap?.addEventListener('input', () => {
      const val = parseInt(this.sliderSigGap.value, 10);
      this.engine.settings.signatureGap = val;
      if (this.labelSigGap) this.labelSigGap.textContent = `${val} mm`;
      this.elA4Page?.style.setProperty('--sig-gap', `${val}mm`);
      this.engine.saveSettings({ signatureGap: val });
    });

    this.sliderSideMargin?.addEventListener('input', () => {
      const val = parseInt(this.sliderSideMargin.value, 10);
      this.engine.settings.tableSide = val;
      if (this.labelSideMargin) this.labelSideMargin.textContent = `${val} mm`;
      this.elA4Page?.style.setProperty('--table-side', `${val}mm`);
      this.engine.saveSettings({ tableSide: val });
    });

    // 1-Click "Fit to 1 A4 Page" Hero Button (Choice 2-A)
    this.elBtnFit1Page?.addEventListener('click', () => {
      const student = this.engine.getActiveStudent();
      const receipt = this.engine.getOrCreateStudentReceipt(student?.id, this.engine.activePreset);
      const docCount = receipt?.documents?.length || 18;

      const fit = this.engine.calculate1PageFit(docCount);
      this.engine.settings.rowHeight = fit.rowHeight;
      this.engine.settings.tableFontSize = fit.tableFontSize;
      this.engine.settings.signatureGap = fit.signatureGap;

      this.engine.saveSettings({
        rowHeight: fit.rowHeight,
        tableFontSize: fit.tableFontSize,
        signatureGap: fit.signatureGap
      });

      if (this.sliderRowHeight) this.sliderRowHeight.value = fit.rowHeight;
      if (this.labelRowHeight) this.labelRowHeight.textContent = `${fit.rowHeight.toFixed(1)} mm`;
      if (this.sliderFontSize) this.sliderFontSize.value = fit.tableFontSize;
      if (this.labelFontSize) this.labelFontSize.textContent = `${fit.tableFontSize.toFixed(1)} px`;
      if (this.sliderSigGap) this.sliderSigGap.value = fit.signatureGap;
      if (this.labelSigGap) this.labelSigGap.textContent = `${fit.signatureGap} mm`;

      this._applyTableStyleToSheet();
      toast.show(`Checklist optimized to fit 1 A4 page cleanly (${docCount} documents)`, 'Auto-Fit Applied', 'success');
    });

    // Panel 5: Settings Events
    this.elDockClerkName?.addEventListener('input', () => {
      this.engine.settings.signatures.clerk.clerkName = this.elDockClerkName.value.trim().toUpperCase();
      this.engine.saveSettings({ signatures: this.engine.settings.signatures });
      this._renderLiveReceiptPreview();
    });

    this.chkSigClerk?.addEventListener('change', () => {
      this.engine.settings.signatures.clerk.enabled = this.chkSigClerk.checked;
      this.engine.saveSettings({ signatures: this.engine.settings.signatures });
      this._renderLiveReceiptPreview();
    });

    this.chkSigStudent?.addEventListener('change', () => {
      this.engine.settings.signatures.student.enabled = this.chkSigStudent.checked;
      this.engine.saveSettings({ signatures: this.engine.settings.signatures });
      this._renderLiveReceiptPreview();
    });

    this.chkSigPrincipal?.addEventListener('change', () => {
      this.engine.settings.signatures.principal.enabled = this.chkSigPrincipal.checked;
      this.engine.saveSettings({ signatures: this.engine.settings.signatures });
      this._renderLiveReceiptPreview();
    });

    this.elBtnDockResetTemplate?.addEventListener('click', () => {
      if (confirm('Reset letterhead and template settings to default Deomogra?')) {
        this.engine.saveSettings(this.engine.settings = { ...this.engine.settings, ...this.engine.DEFAULT_SETTINGS });
        this._renderAll();
        toast.show('Template reset to default Deomogra specifications', 'Reset Complete', 'info');
      }
    });

    // Bottom Bar Buttons
    this.elBtnSaveDraft?.addEventListener('click', () => {
      this._saveCurrentReceipt(false);
      toast.show('Receipt checklist state saved locally', 'Draft Saved', 'success');
    });

    this.elBtnBackupMenuToggle?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.elBackupFloatingMenu?.classList.toggle('hidden');
    });

    this.elBtnExportBackupJson?.addEventListener('click', () => {
      const jsonStr = this.engine.exportDatabaseToJson();
      this._downloadFile(jsonStr, `DocMitra_Document_Register_Backup_${getTodayDateString()}.json`, 'application/json');
      this.elBackupFloatingMenu?.classList.add('hidden');
      toast.show('Full database backup exported to JSON', 'Backup Ready', 'success');
    });

    this.elBtnImportBackupJson?.addEventListener('click', () => {
      this.elBackupFloatingMenu?.classList.add('hidden');
      this.elFileInputBackupJson?.click();
    });

    this.elFileInputBackupJson?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          const res = this.engine.importDatabaseFromJson(evt.target.result);
          if (res.success) {
            this._renderAll();
            toast.show(`Database restored successfully! (${res.studentCount} students)`, 'Restore Complete', 'success');
          } else {
            toast.show(`Failed to restore backup: ${res.error}`, 'Restore Error', 'error');
          }
        };
        reader.readAsText(file);
      }
      e.target.value = '';
    });

    this.elBtnSaveAndPrint?.addEventListener('click', () => this.saveAndPrint());

    // Hidden photo upload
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

    // Hidden date picker helper
    this.elHiddenDatePickerInput?.addEventListener('change', () => {
      const rawDate = this.elHiddenDatePickerInput.value;
      if (rawDate) {
        const formatted = formatDisplayDate(rawDate);
        const student = this.engine.getActiveStudent();
        if (student) {
          this.engine.updateStudent(student.id, { admissionDate: formatted });
          const inSheetDate = this.elA4Page?.querySelector('.editable[data-field="admissionDate"]');
          if (inSheetDate) inSheetDate.value = formatted;
          toast.show(`Admission date set to ${formatted}`, 'Date Updated', 'info');
        }
      }
    });

    // Global Hotkeys (F8 = Save & Print, Ctrl+S = Save Draft, Esc = Dismiss)
    window.addEventListener('keydown', (e) => {
      const isVisible = !document.getElementById('view-document-register')?.classList.contains('hidden');
      if (!isVisible) return;

      if (e.key === 'F8') {
        e.preventDefault();
        this.saveAndPrint();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        this.saveAndPrint();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this._saveCurrentReceipt(false);
        toast.show('Receipt record saved', 'Quick Save', 'success');
      } else if (e.key === 'Escape') {
        this.closeFullRosterModal();
        this.elPresetFloatingMenu?.classList.add('hidden');
        this.elBackupFloatingMenu?.classList.add('hidden');
      }
    });
  }

  // --- RENDERING PIPELINE ---

  _renderAll() {
    this._renderTopRibbon();
    this._renderPresetMenu();
    this._renderDockStudents();
    this._renderDockPresets();
    this._renderDockHeaderSettings();
    this._renderDockStyleSettings();
    this._renderDockSettingsPanel();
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

    if (this.elInputSchoolNo) this.elInputSchoolNo.value = this.engine.schoolNo;
    if (this.elInputAcademicYear) this.elInputAcademicYear.value = this.engine.academicYear;
    if (this.elCurrentPresetLabel) this.elCurrentPresetLabel.textContent = this.engine.activePreset;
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

  _renderDockStudents() {
    if (this.elDockStudentCount) {
      this.elDockStudentCount.textContent = String(this.engine.students.length);
    }
    if (!this.elDockStudentList) return;
    this.elDockStudentList.innerHTML = '';

    this.engine.students.forEach(student => {
      const isSelected = student.id === this.engine.activeStudentId;
      const row = document.createElement('div');
      row.className = `p-2 flex items-center justify-between gap-2 hover:bg-surface-container transition-colors cursor-pointer ${isSelected ? 'bg-primary/10 font-bold border-l-2 border-primary' : ''}`;

      row.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <div class="w-6 h-6 rounded bg-surface border border-outline-variant/40 flex items-center justify-center overflow-hidden shrink-0 photo-trigger" title="Attach student photo">
            ${student.photoDataUrl ? `<img src="${student.photoDataUrl}" class="w-full h-full object-cover">` : `<span class="material-symbols-outlined text-[13px] text-secondary">person</span>`}
          </div>
          <div class="truncate text-[11px] leading-tight text-on-surface">
            <span class="block font-bold truncate">${this._escapeHtml(student.name)}</span>
            <span class="block text-[9.5px] text-secondary font-mono-code truncate">${this._escapeHtml(student.admissionNo || 'No Adm')} • ${student.category || 'OPEN'}</span>
          </div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" class="btn-del-student w-5 h-5 rounded hover:bg-rose-50 text-secondary hover:text-rose-600 flex items-center justify-center cursor-pointer" title="Delete Student">
            <span class="material-symbols-outlined text-[14px]">close</span>
          </button>
        </div>
      `;

      row.addEventListener('click', (e) => {
        if (e.target.closest('.photo-trigger')) {
          this.activePhotoUploadStudentId = student.id;
          this.elHiddenPhotoInput?.click();
          return;
        }
        if (e.target.closest('.btn-del-student')) {
          if (confirm(`Remove ${student.name} from roster?`)) {
            this.engine.deleteStudent(student.id);
            this._renderAll();
            toast.show(`Removed ${student.name}`, 'Student Deleted', 'info');
          }
          return;
        }
        this.engine.setActiveStudent(student.id);
        this._renderAll();
      });

      this.elDockStudentList.appendChild(row);
    });
  }

  _renderDockPresets() {
    if (!this.elDockPresetsChips) return;
    this.elDockPresetsChips.innerHTML = '';

    const presets = Object.keys(this.engine.presets);
    presets.forEach(pName => {
      const chip = document.createElement('button');
      chip.type = 'button';
      const isActive = this.engine.activePreset === pName;
      chip.className = `px-2 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${isActive ? 'bg-primary text-white shadow-xs' : 'bg-surface-container-low hover:bg-surface-container text-on-surface'}`;
      chip.textContent = pName;
      chip.addEventListener('click', () => {
        this.engine.activePreset = pName;
        localStorage.setItem('docmitra_docreg_active_preset', pName);
        this._renderAll();
        toast.show(`Switched to preset "${pName}"`, 'Preset Active', 'info');
      });
      this.elDockPresetsChips.appendChild(chip);
    });

    // Populate master docs textarea with current student's docs
    const student = this.engine.getActiveStudent();
    if (student && this.elDockMasterDocsTextarea && !this.elDockMasterDocsTextarea.value) {
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      this.elDockMasterDocsTextarea.value = receipt.documents.map(d => `${d.name} | ${d.status || ''} | ${d.remarks || ''}`).join('\n');
    }
  }

  _renderDockHeaderSettings() {
    const s = this.engine.settings;
    if (this.elDockCollegeName) this.elDockCollegeName.value = s.collegeName || '';
    if (this.elDockBadgeLabel) this.elDockBadgeLabel.value = s.badgeLabel || 'NO.';
    if (this.elDockBadgeNumber) this.elDockBadgeNumber.value = this.engine.schoolNo || '45';

    // Badge shape selection
    this.badgeShapeBtns.forEach(btn => {
      const shape = btn.id.replace('badgeShape', '').toLowerCase();
      if (shape === (s.badgeShape || 'circle')) {
        btn.className = 'badge-shape-btn py-1 px-1 rounded border border-primary bg-primary/10 text-primary text-center cursor-pointer';
      } else {
        btn.className = 'badge-shape-btn py-1 px-1 rounded border border-outline-variant/40 hover:bg-surface-container text-secondary text-center cursor-pointer';
      }
    });

    this._renderLogoPreview();
    this._renderHeaderLinesRepeater();

    // Student layout toggles
    if (s.studentFieldsLayout === '2-col') {
      if (this.btnLayout2Col) this.btnLayout2Col.className = 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer';
      if (this.btnLayout1Col) this.btnLayout1Col.className = 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
    } else {
      if (this.btnLayout1Col) this.btnLayout1Col.className = 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer';
      if (this.btnLayout2Col) this.btnLayout2Col.className = 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
    }

    if (this.chkShowRollNo) this.chkShowRollNo.checked = !!s.showRoll;
    if (this.chkShowAadhaarNo) this.chkShowAadhaarNo.checked = s.showAadhar !== false;
    if (this.chkShowStudentPhoto) this.chkShowStudentPhoto.checked = s.showPhoto !== false;
  }

  _renderLogoPreview() {
    if (!this.elDockLogoBox) return;
    if (this.engine.settings.logoDataUrl) {
      this.elDockLogoBox.innerHTML = `<img src="${this.engine.settings.logoDataUrl}" class="w-full h-full object-contain">`;
    } else {
      this.elDockLogoBox.innerHTML = `<span class="material-symbols-outlined text-[20px] text-secondary">image</span>`;
    }
  }

  _renderHeaderLinesRepeater() {
    if (!this.elDockHeaderLinesContainer) return;
    this.elDockHeaderLinesContainer.innerHTML = '';

    const lines = this.engine.settings.headerLines || [];
    lines.forEach((line, idx) => {
      const row = document.createElement('div');
      row.className = 'flex items-center gap-1.5 p-1 rounded bg-surface border border-outline-variant/30 text-[11px]';
      row.innerHTML = `
        <input type="text" value="${this._escapeHtml(line.text)}" class="line-text-input flex-1 bg-transparent px-1 py-0.5 font-bold outline-none border-b border-transparent focus:border-primary">
        <input type="number" min="10" max="24" value="${line.size || 14}" class="line-size-input w-10 text-center font-mono-code font-bold bg-transparent outline-none border-b border-transparent focus:border-primary" title="Font size (px)">
        <button type="button" class="btn-remove-line w-5 h-5 rounded hover:bg-rose-50 text-secondary hover:text-rose-600 flex items-center justify-center cursor-pointer" title="Remove line">✕</button>
      `;

      row.querySelector('.line-text-input')?.addEventListener('input', (e) => {
        line.text = e.target.value;
        this.engine.saveSettings({ headerLines: lines });
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.line-size-input')?.addEventListener('input', (e) => {
        line.size = parseInt(e.target.value, 10) || 14;
        this.engine.saveSettings({ headerLines: lines });
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.btn-remove-line')?.addEventListener('click', () => {
        lines.splice(idx, 1);
        this.engine.saveSettings({ headerLines: lines });
        this._renderHeaderLinesRepeater();
        this._renderLiveReceiptPreview();
      });

      this.elDockHeaderLinesContainer.appendChild(row);
    });
  }

  _renderDockStyleSettings() {
    const s = this.engine.settings;
    const currentStyle = s.tableStyle || 'academic';

    this.tableStyleOptions.forEach(card => {
      const style = card.dataset.style;
      const isChecked = style === currentStyle;
      const radio = card.querySelector('input[type="radio"]');
      if (radio) radio.checked = isChecked;
      if (isChecked) {
        card.className = 'table-style-option flex items-center justify-between p-2 rounded-lg border border-primary bg-primary/5 cursor-pointer';
      } else {
        card.className = 'table-style-option flex items-center justify-between p-2 rounded-lg border border-outline-variant/40 hover:bg-surface-container cursor-pointer';
      }
    });

    if (this.sliderRowHeight) this.sliderRowHeight.value = s.rowHeight || 7.0;
    if (this.labelRowHeight) this.labelRowHeight.textContent = `${(s.rowHeight || 7.0).toFixed(1)} mm`;
    if (this.sliderFontSize) this.sliderFontSize.value = s.tableFontSize || 11.0;
    if (this.labelFontSize) this.labelFontSize.textContent = `${(s.tableFontSize || 11.0).toFixed(1)} px`;
    if (this.sliderSigGap) this.sliderSigGap.value = s.signatureGap || 45;
    if (this.labelSigGap) this.labelSigGap.textContent = `${s.signatureGap || 45} mm`;
    if (this.sliderSideMargin) this.sliderSideMargin.value = s.tableSide || 6;
    if (this.labelSideMargin) this.labelSideMargin.textContent = `${s.tableSide || 6} mm`;

    this._applyTableStyleToSheet();
  }

  _applyTableStyleToSheet() {
    if (!this.elA4Page) return;
    const s = this.engine.settings;
    const style = s.tableStyle || 'academic';

    // Remove existing style classes
    this.elA4Page.classList.remove('style-academic', 'style-bento', 'style-minimalist', 'style-compact', 'style-ledger');
    this.elA4Page.classList.add(`style-${style}`);

    // Set live CSS variables
    this.elA4Page.style.setProperty('--row-height', `${s.rowHeight || 7.0}mm`);
    this.elA4Page.style.setProperty('--table-font-size', `${s.tableFontSize || 11.0}px`);
    this.elA4Page.style.setProperty('--sig-gap', `${s.signatureGap || 45}mm`);
    this.elA4Page.style.setProperty('--table-side', `${s.tableSide || 6}mm`);

    if (this.elTableStyleBadge) {
      this.elTableStyleBadge.textContent = `STYLE: ${style.toUpperCase()}`;
    }
  }

  _renderDockSettingsPanel() {
    const s = this.engine.settings;
    if (this.elDockClerkName) this.elDockClerkName.value = s.signatures.clerk.clerkName || 'VIJAY YADAV';
    if (this.chkSigClerk) this.chkSigClerk.checked = s.signatures.clerk.enabled;
    if (this.chkSigStudent) this.chkSigStudent.checked = s.signatures.student.enabled;
    if (this.chkSigPrincipal) this.chkSigPrincipal.checked = s.signatures.principal.enabled;
  }

  // --- LIVE A4 RECEIPT RENDERING & SMART INTERACTIONS ---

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
          <p class="text-[12px] max-w-sm mt-1">Select or add a candidate from the Students tab to generate the official A4 Document Checklist.</p>
        </div>
      `;
      return;
    }

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const docs = receipt.documents;

    if (isDual) {
      this.elA4Page.innerHTML = `
        ${this._buildSingleReceiptHtml(student, receipt, docs, settings, 'COLLEGE OFFICE COPY')}
        <div class="dual-split-divider"></div>
        ${this._buildSingleReceiptHtml(student, receipt, docs, settings, 'CANDIDATE ACKNOWLEDGEMENT COPY')}
      `;
    } else {
      this.elA4Page.innerHTML = this._buildSingleReceiptHtml(student, receipt, docs, settings, 'LIST OF DOCUMENT (ORIGNAL)');
    }

    this._applyTableStyleToSheet();
    this._bindInSheetEvents(student, receipt);

    if (this.elStageDocCountBadge) {
      this.elStageDocCountBadge.textContent = `${docs.length} Documents`;
    }
  }

  _buildSingleReceiptHtml(student, receipt, docs, settings, customTitle) {
    const schoolNo = this.engine.schoolNo || '45';
    const badgeShape = settings.badgeShape || 'circle';
    const badgeLabel = settings.badgeLabel || 'NO.';
    const is2Col = settings.studentFieldsLayout === '2-col';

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

    // Top-Right Selectable Badge (Circle / Stamp / Box)
    const serialBadgeHtml = `
      <div class="serial badge-shape-${badgeShape}" title="School Form No.">
        <span class="badge-lbl">${this._escapeHtml(badgeLabel)}</span>
        <span class="badge-num">${this._escapeHtml(schoolNo)}</span>
      </div>
    `;

    // Dynamic Unlimited Header Lines
    const headerLines = settings.headerLines || [];
    let headerLinesHtml = '';
    if (headerLines.length > 0) {
      headerLinesHtml = headerLines.filter(l => l.enabled !== false).map(l => {
        return `<div class="header-line" style="font-size: ${l.size || 14}px; font-weight: ${l.bold ? 'bold' : 'normal'}; color: ${l.color || '#111'};">${this._escapeHtml(l.text)}</div>`;
      }).join('');
    } else {
      headerLinesHtml = `
        <div class="header-line" style="font-size: 17px; font-weight: bold; color: #0d3859;">${this._escapeHtml(settings.collegeName)}</div>
        <div class="header-line" style="font-size: 16px; font-weight: bold; color: #111;">${this._escapeHtml(customTitle || settings.docTitle)}</div>
        <div class="header-line" style="font-size: 15px; font-weight: bold; color: #334155;">BATCH YEAR ${this._escapeHtml(this.engine.academicYear)}</div>
      `;
    }

    // Student Photo Box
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

    // Student Details Rows
    const rollRowHtml = settings.showRoll ? `
      <div class="row">
        <span class="tag">&bull; ${settings.rollLabel || 'ROLL NO.'} :-</span>
        <input class="editable in-sheet-student" data-field="rollNo" value="${this._escapeHtml(student.rollNo || '')}" placeholder="ENTER ROLL NO.">
      </div>
    ` : '';

    const aadharRowHtml = settings.showAadhar !== false ? `
      <div class="row">
        <span class="tag">&bull; ${settings.aadharLabel || 'AADHAAR CARD NO.'} :-</span>
        <input class="editable in-sheet-student" data-field="aadhaarNo" value="${this._escapeHtml(student.aadhaarNo || '')}" placeholder="ENTER 12-DIGIT AADHAAR NO.">
      </div>
    ` : '';

    // 4-Column Table Rows with 1-Click OK Toggle & Action Column
    const tableRowsHtml = docs.map((doc, idx) => {
      const isOk = doc.submitted;
      return `
        <tr draggable="true" data-idx="${idx}" class="doc-item-row">
          <td>
            <span class="drag-handle no-print" title="Drag to reorder">☷</span>
            <span>${idx + 1}</span>
          </td>
          <td>
            <input class="cell-input in-sheet-doc-name" data-idx="${idx}" value="${this._escapeHtml(doc.name)}" style="font-weight: bold;">
          </td>
          <td style="text-align: center;">
            <button type="button" class="btn-ok-toggle ${isOk ? 'is-ok' : 'is-pending'}" data-idx="${idx}" title="Click to toggle Submitted (✓ / ✗)">
              ${isOk ? '✓' : '✗'}
            </button>
          </td>
          <td>
            <input class="cell-input in-sheet-doc-remark" data-idx="${idx}" value="${this._escapeHtml(doc.remarks || '')}" placeholder="">
          </td>
          <td class="action-col remove-col no-print">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="row-action-btn btn-insert-row" data-idx="${idx}" title="Insert new document row below">＋</button>
              <button type="button" class="row-action-btn btn-del-row" data-idx="${idx}" title="Delete this document row">🗑</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    // Quick-Add Bottom Row (Auto-hide on print)
    const quickAddRowHtml = `
      <tr class="add-row no-print">
        <td style="text-align: center; font-weight: bold; color: #64748b;">${docs.length + 1}</td>
        <td>
          <input id="quickAddDocName" class="cell-input" placeholder="＋ Type new document title here & press Enter...">
        </td>
        <td style="text-align: center;">
          <input id="quickAddDocOk" class="cell-input ok-input" placeholder="✓ / ✗" style="width: 24px; text-align: center;">
        </td>
        <td>
          <input id="quickAddDocRemark" class="cell-input" placeholder="Remark...">
        </td>
        <td class="action-col remove-col no-print">
          <button id="btnQuickAddSubmit" type="button" class="row-action-btn btn-insert-row font-bold px-2" title="Add document">＋ Add</button>
        </td>
      </tr>
    `;

    const admissionDateVal = student.admissionDate || formatDisplayDate(getTodayDateString());

    return `
      <!-- Header -->
      <div class="header">
        ${logoHtml}
        ${serialBadgeHtml}
        ${headerLinesHtml}
      </div>

      <!-- Student Photo Box -->
      ${photoBoxHtml}

      <!-- Details Section with Bullets -->
      <div class="details ${is2Col ? 'layout-2-col' : 'layout-1-col'}">
        <div class="row">
          <span class="tag">&bull; ${settings.studentLabel || 'NAME OF STUDENT'} :-</span>
          <input class="editable in-sheet-student" data-field="name" value="${this._escapeHtml(student.name || '')}" placeholder="ENTER STUDENT FULL NAME" style="font-weight: bold; text-transform: uppercase;">
        </div>
        ${rollRowHtml}
        ${aadharRowHtml}
      </div>

      <!-- 4-Column Document Table -->
      <table class="doc-table">
        <thead>
          <tr>
            <th style="width: 14mm;">SR.NO</th>
            <th style="width: 90mm;">NAME OF DOCUMENT</th>
            <th style="width: 18mm;">OK</th>
            <th>Remark</th>
            <th class="action-col remove-col no-print" style="width: 24mm;">Action</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
          ${quickAddRowHtml}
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

      <!-- Date of Admission Row with Native Picker Trigger -->
      <div class="date-row">
        &bull; ${settings.dateLabel || 'DATE OF ADMISSION'} :- 
        <input class="editable in-sheet-student" data-field="admissionDate" value="${this._escapeHtml(admissionDateVal)}" style="width: 110px; display: inline-block;">
        <span id="btnTriggerDatePicker" class="btn-date-picker no-print" title="Pick Admission Date">
          <span class="material-symbols-outlined text-[16px]">calendar_today</span>
        </span>
      </div>
    `;
  }

  _bindInSheetEvents(student, receipt) {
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
        }
      });
    });

    // 3. 1-Click OK Toggle Button with Auto-SUBMITTED Remark (Choice 3-A)
    const okToggles = this.elA4Page.querySelectorAll('.btn-ok-toggle');
    okToggles.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        const updatedDoc = this.engine.toggleDocumentStatus(student.id, this.engine.activePreset, idx);
        if (updatedDoc) {
          this._renderLiveReceiptPreview();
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
        }
      });
    });

    // 5. In-Row Insert Below Button
    const insertBtns = this.elA4Page.querySelectorAll('.btn-insert-row');
    insertBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        const res = this.engine.insertDocumentAt(student.id, this.engine.activePreset, idx, 'NEW DOCUMENT');
        if (res) {
          this._renderLiveReceiptPreview();
          // Focus newly inserted row input
          setTimeout(() => {
            const newlyAddedInput = this.elA4Page.querySelector(`.in-sheet-doc-name[data-idx="${res.newIdx}"]`);
            if (newlyAddedInput) {
              newlyAddedInput.focus();
              newlyAddedInput.select();
            }
          }, 50);
          toast.show('New document row inserted below', 'Row Inserted', 'success');
        }
      });
    });

    // 6. In-Row Delete Button
    const delBtns = this.elA4Page.querySelectorAll('.btn-del-row');
    delBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        this.engine.deleteDocumentAt(student.id, this.engine.activePreset, idx);
        this._renderLiveReceiptPreview();
        this._renderFooterTelemetry();
        toast.show('Document row deleted', 'Row Removed', 'info');
      });
    });

    // 7. Drag-and-Drop Reordering
    const rows = this.elA4Page.querySelectorAll('.doc-item-row');
    rows.forEach(row => {
      row.addEventListener('dragstart', (e) => {
        this.draggedDocIndex = parseInt(row.dataset.idx, 10);
        e.dataTransfer.effectAllowed = 'move';
      });

      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      });

      row.addEventListener('drop', (e) => {
        e.preventDefault();
        const targetIdx = parseInt(row.dataset.idx, 10);
        if (this.draggedDocIndex >= 0 && this.draggedDocIndex !== targetIdx) {
          this.engine.reorderDocument(student.id, this.engine.activePreset, this.draggedDocIndex, targetIdx);
          this.draggedDocIndex = -1;
          this._renderLiveReceiptPreview();
        }
      });
    });

    // 8. Quick-Add Bottom Row (Enter key adds and refocuses next)
    const quickAddInput = this.elA4Page.querySelector('#quickAddDocName');
    const quickAddSubmit = this.elA4Page.querySelector('#btnQuickAddSubmit');
    const handleQuickAdd = () => {
      const name = quickAddInput?.value.trim();
      if (!name) {
        quickAddInput?.focus();
        return;
      }
      const okVal = this.elA4Page.querySelector('#quickAddDocOk')?.value.trim();
      const remarkVal = this.elA4Page.querySelector('#quickAddDocRemark')?.value.trim();
      const isOk = okVal === '✓' || okVal.toLowerCase() === 'v' || okVal.toLowerCase() === 'y' || okVal === '1';

      receipt.documents.push({
        id: Math.random().toString(36).substring(2, 9),
        name: name.toUpperCase(),
        submitted: isOk,
        status: isOk ? '✓' : '',
        date: isOk ? getTodayDateString() : '',
        remarks: remarkVal || (isOk ? 'SUBMITTED' : ''),
        order: receipt.documents.length + 1
      });

      this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, false);
      this._renderLiveReceiptPreview();
      // Keep quick add input focused for next entry
      setTimeout(() => {
        const nextInput = this.elA4Page.querySelector('#quickAddDocName');
        if (nextInput) nextInput.focus();
      }, 50);
      toast.show(`Added ${name.toUpperCase()}`, 'Document Added', 'success');
    };

    quickAddSubmit?.addEventListener('click', handleQuickAdd);
    quickAddInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleQuickAdd();
      }
    });

    // 9. Date Picker Button Trigger
    const btnDatePicker = this.elA4Page.querySelector('#btnTriggerDatePicker');
    btnDatePicker?.addEventListener('click', () => {
      this.elHiddenDatePickerInput?.showPicker ? this.elHiddenDatePickerInput.showPicker() : this.elHiddenDatePickerInput?.click();
    });
  }

  _updateSchoolBadge() {
    const badgeLbl = this.elA4Page?.querySelector('.serial .badge-lbl');
    const badgeNum = this.elA4Page?.querySelector('.serial .badge-num');
    if (badgeLbl) badgeLbl.textContent = this.engine.settings.badgeLabel || 'NO.';
    if (badgeNum) badgeNum.textContent = this.engine.schoolNo || '45';
  }

  _updateBatchTitle() {
    const batch = this.elA4Page?.querySelector('.batch');
    if (batch) {
      batch.textContent = `BATCH YEAR ${this.engine.academicYear || '2026-27'}`;
    }
  }

  // --- FULL ROSTER MASTER TABLE MODAL ---

  openFullRosterModal() {
    if (!this.elFullRosterModal) return;
    this._renderFullRosterTable();
    this.elFullRosterModal.classList.remove('hidden');
  }

  closeFullRosterModal() {
    this.elFullRosterModal?.classList.add('hidden');
  }

  _renderFullRosterTable() {
    if (!this.elFullRosterTableBody) return;
    this.elFullRosterTableBody.innerHTML = '';

    this.engine.students.forEach((student, idx) => {
      const isSelected = student.id === this.engine.activeStudentId;
      const tr = document.createElement('tr');
      tr.className = `hover:bg-surface-container transition-colors ${isSelected ? 'bg-primary/10 font-bold' : ''}`;

      tr.innerHTML = `
        <td class="py-2 px-2 text-center font-mono-code text-[11px]">${idx + 1}</td>
        <td class="py-2 px-2">
          <input class="master-input-name w-full bg-transparent border-b border-transparent focus:border-primary outline-none font-bold text-[12px] text-on-surface" value="${this._escapeHtml(student.name)}">
        </td>
        <td class="py-2 px-2">
          <input class="master-input-adm w-full bg-transparent border-b border-transparent focus:border-primary outline-none font-mono-code text-[11px] text-secondary" value="${this._escapeHtml(student.admissionNo || '')}">
        </td>
        <td class="py-2 px-2">
          <input class="master-input-roll w-full bg-transparent border-b border-transparent focus:border-primary outline-none font-mono-code text-[11px] text-secondary" value="${this._escapeHtml(student.rollNo || '')}">
        </td>
        <td class="py-2 px-2">
          <input class="master-input-aadhar w-full bg-transparent border-b border-transparent focus:border-primary outline-none font-mono-code text-[11px] text-secondary" value="${this._escapeHtml(student.aadhaarNo || '')}">
        </td>
        <td class="py-2 px-2">
          <select class="master-select-cat bg-transparent border border-outline-variant/30 rounded text-[11px] p-0.5 outline-none">
            <option value="OPEN" ${student.category === 'OPEN' ? 'selected' : ''}>OPEN</option>
            <option value="OBC" ${student.category === 'OBC' ? 'selected' : ''}>OBC</option>
            <option value="SC" ${student.category === 'SC' ? 'selected' : ''}>SC</option>
            <option value="ST" ${student.category === 'ST' ? 'selected' : ''}>ST</option>
            <option value="NT / VJ" ${student.category === 'NT / VJ' ? 'selected' : ''}>NT / VJ</option>
            <option value="EWS" ${student.category === 'EWS' ? 'selected' : ''}>EWS</option>
          </select>
        </td>
        <td class="py-2 px-2 text-center">
          <div class="flex items-center justify-center gap-1.5">
            <button type="button" class="btn-select-master px-2 py-0.5 text-[10px] font-bold rounded ${isSelected ? 'bg-emerald-600 text-white' : 'bg-primary text-white hover:bg-primary-container'} cursor-pointer">
              ${isSelected ? 'Active' : 'Select'}
            </button>
            <button type="button" class="btn-delete-master w-5 h-5 rounded hover:bg-rose-50 text-secondary hover:text-rose-600 flex items-center justify-center cursor-pointer" title="Delete">
              <span class="material-symbols-outlined text-[15px]">delete</span>
            </button>
          </div>
        </td>
      `;

      tr.querySelector('.master-input-name')?.addEventListener('change', (e) => {
        this.engine.updateStudent(student.id, { name: e.target.value.trim().toUpperCase() });
        this._renderAll();
      });

      tr.querySelector('.master-input-adm')?.addEventListener('change', (e) => {
        this.engine.updateStudent(student.id, { admissionNo: e.target.value.trim() });
        this._renderAll();
      });

      tr.querySelector('.master-input-roll')?.addEventListener('change', (e) => {
        this.engine.updateStudent(student.id, { rollNo: e.target.value.trim() });
        this._renderAll();
      });

      tr.querySelector('.master-input-aadhar')?.addEventListener('change', (e) => {
        this.engine.updateStudent(student.id, { aadhaarNo: e.target.value.trim() });
        this._renderAll();
      });

      tr.querySelector('.master-select-cat')?.addEventListener('change', (e) => {
        this.engine.updateStudent(student.id, { category: e.target.value });
        this._renderAll();
      });

      tr.querySelector('.btn-select-master')?.addEventListener('click', () => {
        this.engine.setActiveStudent(student.id);
        this.closeFullRosterModal();
        this._renderAll();
        toast.show(`Switched to student ${student.name}`, 'Student Active', 'info');
      });

      tr.querySelector('.btn-delete-master')?.addEventListener('click', () => {
        if (confirm(`Delete student ${student.name}?`)) {
          this.engine.deleteStudent(student.id);
          this._renderFullRosterTable();
          this._renderAll();
          toast.show(`Deleted ${student.name}`, 'Student Removed', 'info');
        }
      });

      this.elFullRosterTableBody.appendChild(tr);
    });
  }

  // --- BATCH PRINT ALL STUDENTS ---

  printAllStudents() {
    if (!this.engine.students || this.engine.students.length === 0) {
      toast.show('No students in roster to print.', 'Roster Empty', 'warning');
      return;
    }

    this._isBatchPrinting = true;
    const settings = this.engine.settings;

    const allSheetsHtml = this.engine.students.map(student => {
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      const docs = receipt.documents;
      const sheetContent = this._buildSingleReceiptHtml(student, receipt, docs, settings, 'LIST OF DOCUMENT (ORIGNAL)');
      return `<div class="sheet style-${settings.tableStyle || 'academic'}" style="page-break-after: always; margin-bottom: 20mm;">${sheetContent}</div>`;
    }).join('');

    this.elA4Page.innerHTML = `<div class="multi-page-print-wrapper">${allSheetsHtml}</div>`;
    toast.show(`Prepared batch print for ${this.engine.students.length} students. Opening print dialog...`, 'Batch Printing', 'info');

    setTimeout(() => {
      window.print();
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
      if (this.elChecklistStatsBadge) this.elChecklistStatsBadge.textContent = `${received} / ${docs.length} Received`;
    } else {
      if (this.elFooterStudentName) this.elFooterStudentName.textContent = 'None';
      if (this.elFooterDocsStatus) this.elFooterDocsStatus.textContent = '0 / 0 Received';
      if (this.elFooterRevisionText) this.elFooterRevisionText.textContent = 'Revision #0';
      if (this.elChecklistStatsBadge) this.elChecklistStatsBadge.textContent = '0 / 0 Received';
    }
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

    const savedRecord = this.engine.saveStudentReceipt(
      student.id,
      this.engine.activePreset,
      this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset).documents,
      true
    );

    this._renderAll();
    toast.show(`Saved revision #${savedRecord.revision}. Opening print dialog...`, 'Preparing Print', 'success');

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
