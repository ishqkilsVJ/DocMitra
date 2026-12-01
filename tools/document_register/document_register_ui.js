/**
 * Document Register UI Controller (DocMitra Suite) — Master Workstation V3
 * Screen-Fit Live A4 Stage, Dedicated Master Settings Modal Window (Bulk Renamer/PDF Studio style),
 * 10 Pre-loaded Realistic Maharashtrian Student Dummies,
 * Interactive Spreadsheet Roster Grid with In-Row Photo Picker & Thumbnail Preview,
 * Document Master List Manager, 2-Way Synchronized College Name & Header Lines,
 * Word-like Element Customizer (Editable Field Labels, Underline Toggle: Dotted/Solid),
 * Clean Draggable Rows (No text icons), Dedicated Submission Date Column with 1-Click 📅 Calendar Picker,
 * 5 Table Styles, 1-Click Fit to 1 A4 Page, and Full JSON Backup/Restore.
 * 
 * STRICT RULE: Follows DocMitra Administrative Bento Workstation standards.
 * All toasts routed through shared/toast.js.
 */

import { DocumentRegisterEngine, getTodayDateString, getTodayDisplayDate, formatDisplayDate } from './document_register_logic.js';
import { toast } from '../../shared/toast.js';

export class DocumentRegisterUI {
  constructor() {
    this.engine = new DocumentRegisterEngine();
    this.currentZoom = 0.72;
    this.isFitZoomMode = true;
    this.sidebarSearchQuery = '';
    this.sidebarYearFilter = 'all';
    this.activePhotoUploadStudentId = null;
    this.activeDateEditIndex = null;
    this._isBatchPrinting = false;
    this.draggedDocIndex = -1;
  }

  init() {
    this.engine.init();
    this._bindElements();
    this._bindEvents();
    this._renderAll();
    requestAnimationFrame(() => this._applyAutoResponsiveZoom());
    console.info('[DocMitra] Document Register Master Workstation V3 initialized successfully.');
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

    // Left Student Directory Sidebar (290px)
    this.elLeftSidebar = document.getElementById('docregLeftSidebar');
    this.elSidebarTotalCount = document.getElementById('docregSidebarTotalCount');
    this.elBtnSidebarAddStudent = document.getElementById('docregBtnSidebarAddStudent');
    this.elSidebarSearchInput = document.getElementById('docregSidebarSearchInput');
    this.elBtnSidebarClearSearch = document.getElementById('docregBtnSidebarClearSearch');
    this.elSidebarYearFilters = document.getElementById('docregSidebarYearFilters');
    this.elSidebarStudentList = document.getElementById('docregSidebarStudentList');

    // Settings Button in Sub-Header (replaces Configure Template)
    this.elBtnOpenMasterSettings = document.getElementById('docregBtnOpenMasterSettings');

    // Stage & A4 Page
    this.elMainStage = document.getElementById('docregMainStage');
    this.elPreviewViewport = document.getElementById('docregPreviewViewport');
    this.elA4Page = document.getElementById('docregA4Page');
    this.elStageDocCountBadge = document.getElementById('docregStageDocCountBadge');
    this.elChecklistStatsBadge = document.getElementById('docregChecklistStatsBadge');
    this.elTableStyleBadge = document.getElementById('docregTableStyleBadge');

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

    // Master Settings Modal
    this.elMasterSettingsModal = document.getElementById('docregMasterSettingsModal');
    this.elBtnCloseMasterSettingsModalTop = document.getElementById('docregBtnCloseMasterSettingsModalTop');
    this.elBtnCloseMasterSettingsModalFooter = document.getElementById('docregBtnCloseMasterSettingsModalFooter');
    this.masterTabBtns = document.querySelectorAll('.master-tab-btn');

    // Modal Panels
    this.panelStudents = document.getElementById('panelStudents');
    this.panelPresets = document.getElementById('panelPresets');
    this.panelHeader = document.getElementById('panelHeader');
    this.panelElements = document.getElementById('panelElements');
    this.panelFit = document.getElementById('panelFit');

    // Panel 1: Students Roster Grid Elements
    this.elSpreadsheetTableBody = document.getElementById('docregSpreadsheetTableBody');
    this.elMasterRosterCountBadge = document.getElementById('docregMasterRosterCountBadge');
    this.elBtnAddStudentRow = document.getElementById('docregBtnAddStudentRow');
    this.elBtnToggleQuickPaste = document.getElementById('docregBtnToggleQuickPaste');
    this.elQuickPasteDrawer = document.getElementById('docregQuickPasteDrawer');
    this.elBtnCloseQuickPasteDrawer = document.getElementById('docregBtnCloseQuickPasteDrawer');
    this.elQuickPasteDrawerTextarea = document.getElementById('docregQuickPasteDrawerTextarea');
    this.elBtnProcessDrawerPaste = document.getElementById('docregBtnProcessDrawerPaste');
    this.elBtnReset10Dummies = document.getElementById('docregBtnReset10Dummies');
    this.elBtnDownloadRosterCsv = document.getElementById('docregBtnDownloadRosterCsv');
    this.elBtnTriggerRosterCsvImport = document.getElementById('docregBtnTriggerRosterCsvImport');
    this.elFileInputRosterCsv = document.getElementById('docregFileInputRosterCsv');
    this.elHiddenRosterPhotoInput = document.getElementById('docregHiddenRosterPhotoInput');

    // Panel 2: Document Master List Elements
    this.elMasterDocListTableBody = document.getElementById('docregMasterDocListTableBody');
    this.elMasterNewDocInput = document.getElementById('docregMasterNewDocInput');
    this.elBtnAddMasterDoc = document.getElementById('docregBtnAddMasterDoc');
    this.elBtnSyncRenameMasterTab = document.getElementById('docregBtnSyncRenameMasterTab');

    // Panel 3: Header & College Branding
    this.elMasterCollegeNameInput = document.getElementById('docregMasterCollegeNameInput');
    this.elMasterLogoPreview = document.getElementById('docregMasterLogoPreview');
    this.elBtnMasterUploadLogo = document.getElementById('docregBtnMasterUploadLogo');
    this.elBtnMasterRemoveLogo = document.getElementById('docregBtnMasterRemoveLogo');
    this.elHiddenLogoInput = document.getElementById('docregHiddenLogoInput');
    this.badgeShapeBtns = document.querySelectorAll('.badge-shape-btn');
    this.elMasterBadgeLabel = document.getElementById('docregMasterBadgeLabel');
    this.elBtnMasterAddHeaderLine = document.getElementById('docregBtnMasterAddHeaderLine');
    this.elMasterHeaderLinesList = document.getElementById('docregMasterHeaderLinesList');

    // Panel 4: Element & Word-like Style Customizer
    this.labelInputs = {
      studentName: document.getElementById('labelInput_studentName'),
      admissionNo: document.getElementById('labelInput_admissionNo'),
      rollNo: document.getElementById('labelInput_rollNo'),
      aadhaarNo: document.getElementById('labelInput_aadhaarNo'),
      dob: document.getElementById('labelInput_dob'),
      course: document.getElementById('labelInput_course')
    };
    this.chkShowUnderline = document.getElementById('chkShowUnderline');
    this.underlineRadios = document.querySelectorAll('input[name="underlineStyleRadio"]');
    this.elPhotoPositionSelect = document.getElementById('docregPhotoPositionSelect');

    // Panel 5: Page Fit & Table Styles
    this.elBtnModalFit1Page = document.getElementById('docregBtnModalFit1Page');
    this.modalTableStyleOptions = document.querySelectorAll('.table-style-option');
    this.modalTableStyleRadios = document.querySelectorAll('input[name="modalTableStyleRadio"]');
    this.sliderRowHeightModal = document.getElementById('sliderRowHeightModal');
    this.labelRowHeightModal = document.getElementById('labelRowHeightModal');
    this.sliderFontSizeModal = document.getElementById('sliderFontSizeModal');
    this.labelFontSizeModal = document.getElementById('labelFontSizeModal');
    this.sliderSigGapModal = document.getElementById('sliderSigGapModal');
    this.labelSigGapModal = document.getElementById('labelSigGapModal');
    this.sliderSideMarginModal = document.getElementById('sliderSideMarginModal');
    this.labelSideMarginModal = document.getElementById('labelSideMarginModal');

    // Hidden Date Picker Helper
    this.elHiddenDatePickerInput = document.getElementById('docregHiddenDatePickerInput');
  }

  _bindEvents() {
    // Top Ribbon Student Dropdown Change
    this.elStudentDropdownSelect?.addEventListener('change', (e) => {
      if (e.target.value) {
        this.engine.setActiveStudent(e.target.value);
        this._renderAll();
        toast.info(`Switched to ${this.engine.getActiveStudent()?.name || 'student'}`);
      }
    });

    // Active Student Pill opens Master Settings Roster Tab
    this.elActiveStudentPill?.addEventListener('click', () => {
      this._openMasterSettingsModal('panelStudents');
    });

    // School No & Academic Year Inputs
    this.elInputSchoolNo?.addEventListener('input', (e) => {
      this.engine.setSchoolNo(e.target.value);
      this._renderLiveReceiptPreview();
    });

    this.elInputAcademicYear?.addEventListener('input', (e) => {
      this.engine.setAcademicYear(e.target.value);
      this._renderLiveReceiptPreview();
    });

    // Category Preset Dropdown Toggle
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

    // Sync Presets from Rename Tool
    this.elBtnImportRenameToolPresets?.addEventListener('click', (e) => {
      e.stopPropagation();
      const count = this.engine.importRenameToolPresets();
      this._renderPresetsDropdown();
      toast.success(`Synced ${count} checklists from Rename Tool!`);
    });

    this.elBtnSyncRenameMasterTab?.addEventListener('click', () => {
      const count = this.engine.importRenameToolPresets();
      this._renderPresetsDropdown();
      this._renderMasterDocList();
      toast.success(`Synced ${count} checklists from Rename Tool!`);
    });

    // Layout Switcher: Full Page vs Split 2-in-1
    this.elBtnLayoutSingle?.addEventListener('click', () => {
      this.engine.saveSettings({ layoutMode: 'single' });
      this._updateLayoutButtons();
      this._renderLiveReceiptPreview();
      toast.info('Layout set to Full Single A4 Page');
    });

    this.elBtnLayoutDual?.addEventListener('click', () => {
      this.engine.saveSettings({ layoutMode: 'dual' });
      this._updateLayoutButtons();
      this._renderLiveReceiptPreview();
      toast.info('Layout set to Split 2-in-1 Dual Copy');
    });

    // Zoom Controls
    this.elBtnZoomIn?.addEventListener('click', () => {
      this.isFitZoomMode = false;
      this._setZoom(this.currentZoom + 0.05);
    });
    this.elBtnZoomOut?.addEventListener('click', () => {
      this.isFitZoomMode = false;
      this._setZoom(this.currentZoom - 0.05);
    });
    this.elBtnZoomFit?.addEventListener('click', () => {
      this.isFitZoomMode = true;
      this._fitZoomToWindow();
    });

    window.addEventListener('resize', () => {
      if (this.isFitZoomMode) {
        this._applyAutoResponsiveZoom();
      }
    });

    if (typeof ResizeObserver !== 'undefined' && this.elPreviewViewport) {
      this._viewportObserver = new ResizeObserver(() => {
        if (this.isFitZoomMode) {
          this._applyAutoResponsiveZoom();
        }
      });
      this._viewportObserver.observe(this.elPreviewViewport);
    }

    // Left Sidebar: + Add Student Quick Action (Choice 1-A)
    this.elBtnSidebarAddStudent?.addEventListener('click', () => {
      const targetYear = this.sidebarYearFilter !== 'all' ? this.sidebarYearFilter : '1st Year';
      const nextNum = String(this.engine.students.length + 1).padStart(4, '0');
      const currentYearNum = new Date().getFullYear();
      const student = this.engine.addStudent({
        name: 'NEW STUDENT',
        admissionNo: `ADM-${currentYearNum}-${nextNum}`,
        rollNo: '',
        year: targetYear,
        course: 'GNM Nursing',
        category: 'OPEN'
      });
      this.sidebarSearchQuery = '';
      if (this.elSidebarSearchInput) this.elSidebarSearchInput.value = '';
      this.elBtnSidebarClearSearch?.classList.add('hidden');

      this.engine.setActiveStudent(student.id);
      this._renderAll();
      this._openMasterSettingsModal('panelStudents');

      // Focus the newly added row's name input in Master Roster Modal
      const newNameInput = this.elSpreadsheetTableBody?.querySelector(`tr[data-id="${student.id}"] input[data-field="name"]`);
      if (newNameInput) {
        newNameInput.scrollIntoView({ block: 'center', behavior: 'smooth' });
        newNameInput.focus();
        newNameInput.select();
      }
      toast.success(`Added student in ${targetYear}`);
    });

    // Left Sidebar: Instant Search Input
    this.elSidebarSearchInput?.addEventListener('input', (e) => {
      this.sidebarSearchQuery = e.target.value || '';
      if (this.sidebarSearchQuery.trim()) {
        this.elBtnSidebarClearSearch?.classList.remove('hidden');
      } else {
        this.elBtnSidebarClearSearch?.classList.add('hidden');
      }
      this._renderLeftSidebar();
    });

    this.elBtnSidebarClearSearch?.addEventListener('click', () => {
      this.sidebarSearchQuery = '';
      if (this.elSidebarSearchInput) this.elSidebarSearchInput.value = '';
      this.elBtnSidebarClearSearch?.classList.add('hidden');
      this._renderLeftSidebar();
      this.elSidebarSearchInput?.focus();
    });

    // Left Sidebar: Academic Year Filter Pills
    this.elSidebarYearFilters?.addEventListener('click', (e) => {
      const pill = e.target.closest('.docreg-year-pill');
      if (!pill) return;
      this.sidebarYearFilter = pill.dataset.year || 'all';
      this._renderLeftSidebar();
    });

    // Left Sidebar: Event Delegation for 1-Click Student Receipt Selection (supports 150+ rows at 60fps)
    this.elSidebarStudentList?.addEventListener('click', (e) => {
      const rowBtn = e.target.closest('.docreg-sidebar-row');
      if (!rowBtn) return;
      const studentId = rowBtn.dataset.id;
      if (!studentId || studentId === this.engine.activeStudentId) return;
      this.engine.setActiveStudent(studentId);
      this._renderAll();
    });

    // Sub-Header Settings Button Opens Master Settings Modal (Choice 3-A)
    this.elBtnOpenMasterSettings?.addEventListener('click', () => this._openMasterSettingsModal('panelStudents'));
    this.elBtnCloseMasterSettingsModalTop?.addEventListener('click', () => this._closeMasterSettingsModal());
    this.elBtnCloseMasterSettingsModalFooter?.addEventListener('click', () => this._closeMasterSettingsModal());

    // Master Settings Navigation Tabs Switching
    this.masterTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.id.replace('tabBtn', 'panel');
        this._switchMasterTab(targetId);
      });
    });

    // Panel 1: Students Roster Buttons
    this.elBtnAddStudentRow?.addEventListener('click', () => {
      const student = this.engine.addStudent({
        name: 'NEW CANDIDATE',
        course: 'GNM Nursing',
        category: 'OPEN'
      });
      this.engine.setActiveStudent(student.id);
      this._renderSpreadsheetRoster();
      this._renderAll();
      toast.success('New student row added to Roster!');
    });

    this.elBtnToggleQuickPaste?.addEventListener('click', () => {
      this.elQuickPasteDrawer?.classList.toggle('hidden');
    });

    this.elBtnCloseQuickPasteDrawer?.addEventListener('click', () => {
      this.elQuickPasteDrawer?.classList.add('hidden');
    });

    this.elBtnProcessDrawerPaste?.addEventListener('click', () => {
      const text = this.elQuickPasteDrawerTextarea?.value || '';
      if (!text.trim()) {
        toast.warning('Please paste student names first');
        return;
      }
      const count = this.engine.parseQuickPasteNames(text, 'ST', 'GNM Nursing');
      this.elQuickPasteDrawerTextarea.value = '';
      this.elQuickPasteDrawer.classList.add('hidden');
      this._renderSpreadsheetRoster();
      this._renderAll();
      toast.success(`Added ${count} students to Roster!`);
    });

    this.elBtnReset10Dummies?.addEventListener('click', () => {
      this.engine.resetStudentsToDefault();
      this.engine.setActiveStudent(this.engine.students[0]?.id);
      this._renderSpreadsheetRoster();
      this._renderAll();
      toast.success('Roster reset to 10 default Maharashtrian student dummies!');
    });

    // In-Row Student Photo Picker Input Handler
    this.elHiddenRosterPhotoInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file || !this.activePhotoUploadStudentId) return;

      this._compressPhoto(file, (dataUrl) => {
        this.engine.updateStudentPhoto(this.activePhotoUploadStudentId, dataUrl);
        this._renderSpreadsheetRoster();
        this._renderLiveReceiptPreview();
        this._renderActiveStudentPill();
        toast.success('Student photo updated and attached to receipt!');
      });
      e.target.value = '';
    });

    // CSV Roster Export / Import
    this.elBtnDownloadRosterCsv?.addEventListener('click', () => {
      const csvStr = this.engine.generateCsvTemplate();
      const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DocMitra_Student_Roster_${this.engine.academicYear}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Downloaded Student Roster CSV Template!');
    });

    this.elBtnTriggerRosterCsvImport?.addEventListener('click', () => {
      this.elFileInputRosterCsv?.click();
    });

    this.elFileInputRosterCsv?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target.result;
        const parsed = this.engine.parseCsvData(text);
        if (parsed.length === 0) {
          toast.error('No valid student rows found in CSV');
          return;
        }
        const imported = this.engine.importStudents(parsed);
        this._renderSpreadsheetRoster();
        this._renderAll();
        toast.success(`Imported ${imported} students into Roster!`);
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Panel 2: Master Document List
    this.elBtnAddMasterDoc?.addEventListener('click', () => {
      const name = this.elMasterNewDocInput?.value.trim();
      if (!name) return;
      const student = this.engine.getActiveStudent();
      if (student) {
        const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
        this.engine.insertDocumentAt(student.id, this.engine.activePreset, receipt.documents.length - 1, name);
      }
      this.elMasterNewDocInput.value = '';
      this._renderMasterDocList();
      this._renderLiveReceiptPreview();
      toast.success(`Added document: ${name}`);
    });

    // Panel 3: 2-Way Synchronized College Name Input
    this.elMasterCollegeNameInput?.addEventListener('input', (e) => {
      const newName = e.target.value;
      this.engine.saveSettings({ collegeName: newName });
      this._renderHeaderLinesRepeater();
      this._renderLiveReceiptPreview();
    });

    // Logo Upload & Remove
    this.elBtnMasterUploadLogo?.addEventListener('click', () => {
      this.elHiddenLogoInput?.click();
    });

    this.elHiddenLogoInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      this._compressPhoto(file, (dataUrl) => {
        this.engine.saveSettings({ logoDataUrl: dataUrl });
        this._renderLogoPreviews();
        this._renderLiveReceiptPreview();
        toast.success('College logo uploaded!');
      });
      e.target.value = '';
    });

    this.elBtnMasterRemoveLogo?.addEventListener('click', () => {
      this.engine.saveSettings({ logoDataUrl: '' });
      this._renderLogoPreviews();
      this._renderLiveReceiptPreview();
      toast.info('College logo removed');
    });

    // Badge Shape Selector Buttons
    this.badgeShapeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.badgeShapeBtns.forEach(b => {
          b.className = 'badge-shape-btn py-1.5 px-2 rounded border border-outline-variant/40 hover:bg-surface-container text-secondary text-[11px] font-bold text-center cursor-pointer';
        });
        btn.className = 'badge-shape-btn py-1.5 px-2 rounded border border-primary bg-primary/10 text-primary text-[11px] font-bold text-center cursor-pointer';
        const shape = btn.id.replace('badgeShape', '').toLowerCase();
        this.engine.saveSettings({ badgeShape: shape });
        this._renderLiveReceiptPreview();
      });
    });

    this.elMasterBadgeLabel?.addEventListener('input', (e) => {
      this.engine.saveSettings({ badgeLabel: e.target.value.trim().toUpperCase() });
      this._renderLiveReceiptPreview();
    });

    this.elBtnMasterAddHeaderLine?.addEventListener('click', () => {
      const lines = this.engine.settings.headerLines || [];
      lines.push({
        id: String(Date.now()),
        text: "NEW HEADER SUB-TITLE",
        size: 13,
        bold: false,
        color: "#334155",
        enabled: true
      });
      this.engine.saveSettings({ headerLines: lines });
      this._renderHeaderLinesRepeater();
      this._renderLiveReceiptPreview();
    });

    // Panel 4: Element Customizer Field Labels
    Object.entries(this.labelInputs).forEach(([key, input]) => {
      input?.addEventListener('input', (e) => {
        const labels = this.engine.settings.labels || {};
        labels[key] = e.target.value;
        this.engine.saveSettings({ labels });
        this._renderLiveReceiptPreview();
      });
    });

    // Underline Toggle & Style
    this.chkShowUnderline?.addEventListener('change', (e) => {
      this.engine.saveSettings({ showUnderline: e.target.checked });
      this._renderLiveReceiptPreview();
    });

    this.underlineRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        if (radio.checked) {
          this.engine.saveSettings({ underlineStyle: radio.value });
          this._renderLiveReceiptPreview();
        }
      });
    });

    this.elPhotoPositionSelect?.addEventListener('change', (e) => {
      this.engine.saveSettings({ photoPosition: e.target.value });
      this._renderLiveReceiptPreview();
    });

    // Panel 5: Page Fit & Table Styles
    this.elBtnModalFit1Page?.addEventListener('click', () => {
      const student = this.engine.getActiveStudent();
      const receipt = this.engine.getOrCreateStudentReceipt(student?.id, this.engine.activePreset);
      const docCount = receipt?.documents?.length || 18;
      const fit = this.engine.calculate1PageFit(docCount);

      this.engine.saveSettings({
        rowHeight: fit.rowHeight,
        tableFontSize: fit.tableFontSize,
        signatureGap: fit.signatureGap
      });
      this._renderModalStyleSliders();
      this._applyTableStyleToSheet();
      this._renderLiveReceiptPreview();
      toast.success(`1-Page Fit calculated! Rows: ${fit.rowHeight}mm, Font: ${fit.tableFontSize}px`);
    });

    // Table Style Radio Change
    this.modalTableStyleRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        if (radio.checked) {
          const style = radio.value;
          this.engine.saveSettings({ tableStyle: style });
          this._applyTableStyleToSheet();
          this._renderLiveReceiptPreview();
          toast.info(`Table style set to: ${style.toUpperCase()}`);
        }
      });
    });

    // Dimensional Sliders in Modal
    this.sliderRowHeightModal?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      this.labelRowHeightModal.textContent = `${val.toFixed(1)} mm`;
      this.engine.saveSettings({ rowHeight: val });
      this._applyTableStyleToSheet();
    });

    this.sliderFontSizeModal?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      this.labelFontSizeModal.textContent = `${val.toFixed(1)} px`;
      this.engine.saveSettings({ tableFontSize: val });
      this._applyTableStyleToSheet();
    });

    this.sliderSigGapModal?.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      this.labelSigGapModal.textContent = `${val} mm`;
      this.engine.saveSettings({ signatureGap: val });
      this._applyTableStyleToSheet();
    });

    this.sliderSideMarginModal?.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      this.labelSideMarginModal.textContent = `${val} mm`;
      this.engine.saveSettings({ tableSide: val });
      this._applyTableStyleToSheet();
    });

    // Hidden Date Picker Helper Event
    this.elHiddenDatePickerInput?.addEventListener('change', (e) => {
      const newDate = e.target.value;
      if (newDate && this.activeDateEditIndex !== null) {
        const student = this.engine.getActiveStudent();
        if (student) {
          this.engine.updateDocumentDate(student.id, this.engine.activePreset, this.activeDateEditIndex, newDate);
          this._renderLiveReceiptPreview();
          toast.success(`Submission date updated: ${formatDisplayDate(newDate)}`);
        }
      }
      this.activeDateEditIndex = null;
    });

    // Bottom Bar Buttons
    this.elBtnSaveDraft?.addEventListener('click', () => {
      const student = this.engine.getActiveStudent();
      if (!student) return;
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, false, true);
      this._updateFooterTelemetry();
      this._renderLeftSidebar();
      toast.success('Draft saved locally!');
    });

    this.elBtnBackupMenuToggle?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.elBackupFloatingMenu?.classList.toggle('hidden');
    });

    this.elBtnExportBackupJson?.addEventListener('click', () => {
      const jsonStr = this.engine.exportDatabaseToJson();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DocMitra_Document_Register_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.elBackupFloatingMenu?.classList.add('hidden');
      toast.success('Exported complete JSON database backup!');
    });

    this.elBtnImportBackupJson?.addEventListener('click', () => {
      this.elFileInputBackupJson?.click();
      this.elBackupFloatingMenu?.classList.add('hidden');
    });

    this.elFileInputBackupJson?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        const res = this.engine.importDatabaseFromJson(evt.target.result);
        if (res.success) {
          this._renderAll();
          toast.success('Database backup restored successfully!');
        } else {
          toast.error(`Restore failed: ${res.error}`);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Save & Print Button (F8)
    this.elBtnSaveAndPrint?.addEventListener('click', () => {
      this._executeSaveAndPrint();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'F8') {
        e.preventDefault();
        this._executeSaveAndPrint();
      }
    });

    // Print All Students Batch Button
    this.elBtnPrintAllStudents?.addEventListener('click', () => {
      this._executeBatchPrintAll();
    });
  }

  // --- RENDERING PIPELINE ---

  _renderAll() {
    this._renderActiveStudentPill();
    this._renderStudentDropdown();
    this._renderLeftSidebar();
    this._renderPresetsDropdown();
    this._updateLayoutButtons();
    this._renderSpreadsheetRoster();
    this._renderMasterDocList();
    this._renderHeaderAndBrandingTab();
    this._renderElementCustomizerTab();
    this._renderModalStyleSliders();
    this._renderLiveReceiptPreview();
    this._updateFooterTelemetry();
  }

  _getInitials(name) {
    const parts = String(name || 'S').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'ST';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  _renderLeftSidebar() {
    const allStudents = this.engine.students || [];
    const activeStudent = this.engine.getActiveStudent();
    const activeId = activeStudent?.id || null;

    if (this.elSidebarTotalCount) {
      this.elSidebarTotalCount.textContent = String(allStudents.length);
    }

    // Compute live year counts across full roster
    const counts = { all: allStudents.length, '1st Year': 0, '2nd Year': 0, '3rd Year': 0 };
    allStudents.forEach(s => {
      const y = s.year || '1st Year';
      if (counts[y] !== undefined) counts[y]++;
    });

    if (this.elSidebarYearFilters) {
      this.elSidebarYearFilters.querySelectorAll('.docreg-year-pill').forEach(pill => {
        const y = pill.dataset.year;
        const countEl = pill.querySelector(`[data-year-count="${y}"]`);
        if (countEl) countEl.textContent = `(${counts[y] ?? 0})`;

        const isSelected = y === this.sidebarYearFilter;
        if (isSelected) {
          pill.className = 'docreg-year-pill active px-2 py-1 rounded-lg text-[10px] font-bold border border-primary bg-primary text-white flex items-center justify-between cursor-pointer transition-all';
        } else {
          pill.className = 'docreg-year-pill px-2 py-1 rounded-lg text-[10px] font-semibold border border-outline-variant/40 bg-surface-container-low text-on-surface-variant hover:bg-surface-container flex items-center justify-between cursor-pointer transition-all';
        }
      });
    }

    if (!this.elSidebarStudentList) return;

    const query = (this.sidebarSearchQuery || '').trim().toLowerCase();
    const filtered = allStudents.filter(s => {
      const matchesYear = this.sidebarYearFilter === 'all' || (s.year || '1st Year') === this.sidebarYearFilter;
      if (!matchesYear) return false;
      if (!query) return true;
      return (
        (s.name || '').toLowerCase().includes(query) ||
        (s.rollNo || '').toLowerCase().includes(query) ||
        (s.admissionNo || '').toLowerCase().includes(query)
      );
    });

    if (filtered.length === 0) {
      this.elSidebarStudentList.innerHTML = `
        <div class="py-10 px-3 text-center text-secondary text-[11px] space-y-1.5">
          <span class="material-symbols-outlined text-[28px] opacity-40 block mx-auto">person_search</span>
          <p class="font-semibold">No matching students</p>
          <p class="text-[10px] opacity-75">Try another search or Academic Year filter</p>
        </div>
      `;
      return;
    }

    const html = filtered.map(s => {
      const isActive = s.id === activeId;
      const status = this.engine.getStudentReceiptStatus(s.id, this.engine.activePreset);
      const pillClass = status.state === 'done'
        ? 'is-done'
        : (status.state === 'partial' ? 'is-partial' : 'is-pending');

      const avatarHtml = s.photoDataUrl
        ? `<img src="${s.photoDataUrl}" alt="" class="w-8 h-8 rounded-lg object-cover border border-outline-variant/40 shrink-0">`
        : `<div class="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-primary dark:text-blue-300 font-bold text-[11px] flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800">${this._escapeHtml(this._getInitials(s.name))}</div>`;

      const subtitle = s.rollNo
        ? `${s.year || '1st Year'} • Roll: ${s.rollNo}`
        : `${s.year || '1st Year'} • Adm: ${s.admissionNo || 'N/A'}`;

      return `
        <button type="button" class="docreg-sidebar-row ${isActive ? 'is-active' : ''}" data-id="${s.id}">
          ${avatarHtml}
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1">
              <span class="text-[11.5px] font-bold text-on-surface truncate">${this._escapeHtml(s.name || 'UNNAMED')}</span>
            </div>
            <div class="flex items-center justify-between gap-1 mt-0.5">
              <span class="text-[10px] text-secondary font-mono-code truncate">${this._escapeHtml(subtitle)}</span>
              <span class="docreg-status-pill ${pillClass}">${this._escapeHtml(status.label)}</span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    this.elSidebarStudentList.innerHTML = html;
  }

  _renderActiveStudentPill() {
    const student = this.engine.getActiveStudent();
    if (!student) {
      if (this.elActiveStudentName) this.elActiveStudentName.textContent = 'No Student Selected';
      if (this.elActiveStudentBadge) this.elActiveStudentBadge.textContent = 'EMPTY';
      if (this.elActiveStudentMeta) this.elActiveStudentMeta.textContent = 'Add student to start';
      return;
    }

    if (this.elActiveStudentName) this.elActiveStudentName.textContent = student.name || 'UNNAMED';
    if (this.elActiveStudentBadge) this.elActiveStudentBadge.textContent = student.category || 'ST';
    if (this.elActiveStudentMeta) {
      this.elActiveStudentMeta.textContent = `${student.year || '1st Year'} • Roll: ${student.rollNo || 'N/A'}`;
    }

    if (this.elStudentAvatarMini) {
      if (student.photoDataUrl) {
        this.elStudentAvatarMini.innerHTML = `<img src="${student.photoDataUrl}" class="w-full h-full object-cover">`;
      } else {
        this.elStudentAvatarMini.innerHTML = `<span class="material-symbols-outlined text-[18px] text-amber-400">person</span>`;
      }
    }
  }

  _renderStudentDropdown() {
    if (!this.elStudentDropdownSelect) return;
    const students = this.engine.students || [];
    const activeStudent = this.engine.getActiveStudent();

    this.elStudentDropdownSelect.innerHTML = students.map((s, idx) => {
      const isSelected = activeStudent && s.id === activeStudent.id;
      return `<option value="${s.id}" ${isSelected ? 'selected' : ''}>${idx + 1}. ${s.name} (${s.admissionNo || 'No ID'})</option>`;
    }).join('');
  }

  _renderPresetsDropdown() {
    const presets = this.engine.presets || {};
    const activePreset = this.engine.activePreset;

    if (this.elCurrentPresetLabel) {
      this.elCurrentPresetLabel.textContent = activePreset;
    }

    if (this.elPresetMenuItems) {
      this.elPresetMenuItems.innerHTML = Object.keys(presets).map(name => {
        const isSelected = name === activePreset;
        return `
          <button type="button" class="docreg-preset-item w-full text-left px-3 py-1.5 hover:bg-surface-container flex items-center justify-between text-[11px] font-bold ${isSelected ? 'text-primary bg-primary/10' : 'text-on-surface'} cursor-pointer" data-preset="${name}">
            <span>${name}</span>
            <span class="text-[10px] font-mono-code text-secondary">(${presets[name]?.length || 0})</span>
          </button>
        `;
      }).join('');

      this.elPresetMenuItems.querySelectorAll('.docreg-preset-item').forEach(btn => {
        btn.addEventListener('click', () => {
          const presetName = btn.dataset.preset;
          this.engine.setActivePreset(presetName);
          this.elPresetFloatingMenu?.classList.add('hidden');
          this._renderAll();
          toast.info(`Active Preset set to: ${presetName}`);
        });
      });
    }
  }

  _updateLayoutButtons() {
    const isDual = this.engine.settings.layoutMode === 'dual';
    if (this.elBtnLayoutSingle && this.elBtnLayoutDual) {
      if (isDual) {
        this.elBtnLayoutDual.className = 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer shadow-xs';
        this.elBtnLayoutSingle.className = 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
      } else {
        this.elBtnLayoutSingle.className = 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer shadow-xs';
        this.elBtnLayoutDual.className = 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
      }
    }
  }

  // --- SPREADSHEET ROSTER GRID WITH IN-ROW PHOTO PICKER ---

  _renderSpreadsheetRoster() {
    if (!this.elSpreadsheetTableBody) return;
    const students = this.engine.students || [];
    const activeStudent = this.engine.getActiveStudent();

    if (this.elMasterRosterCountBadge) {
      this.elMasterRosterCountBadge.textContent = String(students.length);
    }

    if (students.length === 0) {
      this.elSpreadsheetTableBody.innerHTML = `
        <tr>
          <td colspan="11" class="py-8 text-center text-slate-400">
            No students found in Roster. Click <strong>+ Add Student</strong> or <strong>Reset 10 Dummies</strong>.
          </td>
        </tr>
      `;
      return;
    }

    this.elSpreadsheetTableBody.innerHTML = students.map((s, idx) => {
      const isActive = activeStudent && s.id === activeStudent.id;
      const photoHtml = s.photoDataUrl
        ? `<div class="relative group w-9 h-9 mx-auto">
             <img src="${s.photoDataUrl}" class="w-9 h-9 rounded-md object-cover border border-slate-300 shadow-2xs">
             <button type="button" class="btn-clear-roster-photo absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white rounded-full text-[9px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" data-id="${s.id}" title="Remove Photo">✕</button>
           </div>`
        : `<button type="button" class="btn-pick-roster-photo px-1.5 py-1 bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 rounded text-[10px] font-bold text-secondary flex items-center justify-center gap-0.5 mx-auto cursor-pointer" data-id="${s.id}" title="Upload Passport Photo">
             <span class="material-symbols-outlined text-[13px]">add_a_photo</span>
           </button>`;

      return `
        <tr class="roster-grid-row ${isActive ? 'bg-blue-50/70 dark:bg-blue-950/40 font-semibold' : 'hover:bg-surface-container-low'} transition-colors" data-id="${s.id}">
          <td class="py-2 px-2 text-center font-mono-code text-secondary text-[11px]">${idx + 1}</td>
          <td class="py-2 px-1 text-center">${photoHtml}</td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-bold text-on-surface uppercase w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${s.id}" data-field="name" value="${this._escapeHtml(s.name)}">
          </td>
          <td class="py-2 px-2">
            <select class="cell-grid-select text-[11px] font-bold bg-transparent border border-outline-variant/30 rounded px-1 py-0.5 w-full" data-id="${s.id}" data-field="year">
              <option value="1st Year" ${(s.year || '1st Year') === '1st Year' ? 'selected' : ''}>1st Year</option>
              <option value="2nd Year" ${s.year === '2nd Year' ? 'selected' : ''}>2nd Year</option>
              <option value="3rd Year" ${s.year === '3rd Year' ? 'selected' : ''}>3rd Year</option>
            </select>
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-mono-code text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${s.id}" data-field="admissionNo" value="${this._escapeHtml(s.admissionNo || '')}">
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-mono-code text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${s.id}" data-field="rollNo" value="${this._escapeHtml(s.rollNo || '')}">
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${s.id}" data-field="course" value="${this._escapeHtml(s.course || 'GNM Nursing')}">
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-mono-code text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${s.id}" data-field="aadhaarNo" value="${this._escapeHtml(s.aadhaarNo || '')}">
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${s.id}" data-field="dob" value="${this._escapeHtml(s.dob || '')}">
          </td>
          <td class="py-2 px-2">
            <select class="cell-grid-select text-[11px] font-bold bg-transparent border border-outline-variant/30 rounded px-1 py-0.5" data-id="${s.id}" data-field="category">
              <option value="OPEN" ${s.category === 'OPEN' ? 'selected' : ''}>OPEN</option>
              <option value="OBC" ${s.category === 'OBC' ? 'selected' : ''}>OBC</option>
              <option value="SC" ${s.category === 'SC' ? 'selected' : ''}>SC</option>
              <option value="ST" ${s.category === 'ST' ? 'selected' : ''}>ST</option>
              <option value="NT / VJ" ${s.category === 'NT / VJ' ? 'selected' : ''}>NT / VJ</option>
              <option value="EWS" ${s.category === 'EWS' ? 'selected' : ''}>EWS</option>
            </select>
          </td>
          <td class="py-2 px-2 text-center">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="btn-select-roster-student p-1 text-blue-600 hover:bg-blue-100 rounded cursor-pointer" data-id="${s.id}" title="Select this student for receipt">
                <span class="material-symbols-outlined text-[15px]">check_circle</span>
              </button>
              <button type="button" class="btn-del-roster-student p-1 text-rose-600 hover:bg-rose-100 rounded cursor-pointer" data-id="${s.id}" title="Delete student">
                <span class="material-symbols-outlined text-[15px]">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    this._bindSpreadsheetEvents();
  }

  _bindSpreadsheetEvents() {
    // In-row input edits
    this.elSpreadsheetTableBody.querySelectorAll('.cell-grid-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const id = input.dataset.id;
        const field = input.dataset.field;
        const val = input.value.trim();
        this.engine.updateStudent(id, { [field]: field === 'name' ? val.toUpperCase() : val });
        this._renderActiveStudentPill();
        this._renderLeftSidebar();
        this._renderLiveReceiptPreview();
      });
    });

    this.elSpreadsheetTableBody.querySelectorAll('.cell-grid-select').forEach(sel => {
      sel.addEventListener('change', () => {
        const id = sel.dataset.id;
        const field = sel.dataset.field || 'category';
        const val = sel.value;
        this.engine.updateStudent(id, { [field]: val });
        this._renderActiveStudentPill();
        this._renderLeftSidebar();
        this._renderLiveReceiptPreview();
      });
    });

    // In-row photo picker
    this.elSpreadsheetTableBody.querySelectorAll('.btn-pick-roster-photo').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activePhotoUploadStudentId = btn.dataset.id;
        this.elHiddenRosterPhotoInput?.click();
      });
    });

    // In-row clear photo
    this.elSpreadsheetTableBody.querySelectorAll('.btn-clear-roster-photo').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        this.engine.updateStudentPhoto(id, '');
        this._renderSpreadsheetRoster();
        this._renderLeftSidebar();
        this._renderLiveReceiptPreview();
        this._renderActiveStudentPill();
        toast.info('Student photo cleared');
      });
    });

    // Select student
    this.elSpreadsheetTableBody.querySelectorAll('.btn-select-roster-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        this.engine.setActiveStudent(id);
        this._renderAll();
        toast.info(`Selected: ${this.engine.getActiveStudent()?.name}`);
      });
    });

    // Delete student
    this.elSpreadsheetTableBody.querySelectorAll('.btn-del-roster-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        this.engine.deleteStudent(id);
        this._renderSpreadsheetRoster();
        this._renderAll();
        toast.info('Student removed from Roster');
      });
    });
  }

  // --- DOCUMENT MASTER LIST TAB ---

  _renderMasterDocList() {
    if (!this.elMasterDocListTableBody) return;
    const student = this.engine.getActiveStudent();
    if (!student) return;
    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const docs = receipt?.documents || [];

    this.elMasterDocListTableBody.innerHTML = docs.map((doc, idx) => {
      return `
        <tr class="hover:bg-surface-container-low" data-idx="${idx}">
          <td class="py-2 px-3 text-center font-mono-code text-[11px] text-secondary">${idx + 1}</td>
          <td class="py-2 px-3">
            <input class="master-doc-name-input font-bold text-on-surface w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-idx="${idx}" value="${this._escapeHtml(doc.name)}">
          </td>
          <td class="py-2 px-3 text-center">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="btn-master-move-up p-1 hover:bg-surface-container rounded text-secondary ${idx === 0 ? 'opacity-30 pointer-events-none' : 'cursor-pointer'}" data-idx="${idx}" title="Move Up">▲</button>
              <button type="button" class="btn-master-move-down p-1 hover:bg-surface-container rounded text-secondary ${idx === docs.length - 1 ? 'opacity-30 pointer-events-none' : 'cursor-pointer'}" data-idx="${idx}" title="Move Down">▼</button>
            </div>
          </td>
          <td class="py-2 px-3 text-center">
            <button type="button" class="btn-master-del-doc p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer" data-idx="${idx}" title="Delete document">
              <span class="material-symbols-outlined text-[16px]">delete</span>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Bind master doc list edits
    this.elMasterDocListTableBody.querySelectorAll('.master-doc-name-input').forEach(input => {
      input.addEventListener('change', () => {
        const idx = parseInt(input.dataset.idx, 10);
        docs[idx].name = input.value.trim().toUpperCase();
        this.engine.saveStudentReceipt(student.id, this.engine.activePreset, docs, false);
        this._renderLiveReceiptPreview();
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-move-up').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        if (idx > 0) {
          this.engine.reorderDocument(student.id, this.engine.activePreset, idx, idx - 1);
          this._renderMasterDocList();
          this._renderLiveReceiptPreview();
        }
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-move-down').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        if (idx < docs.length - 1) {
          this.engine.reorderDocument(student.id, this.engine.activePreset, idx, idx + 1);
          this._renderMasterDocList();
          this._renderLiveReceiptPreview();
        }
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-del-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        this.engine.deleteDocumentAt(student.id, this.engine.activePreset, idx);
        this._renderMasterDocList();
        this._renderLiveReceiptPreview();
        toast.info('Document deleted');
      });
    });
  }

  // --- HEADER & COLLEGE BRANDING TAB ---

  _renderHeaderAndBrandingTab() {
    const s = this.engine.settings;
    if (this.elMasterCollegeNameInput) {
      this.elMasterCollegeNameInput.value = s.collegeName || 'DEOMOGRA SCHOOL OF NURSING, NANDURBAR';
    }

    if (this.elMasterBadgeLabel) {
      this.elMasterBadgeLabel.value = s.badgeLabel || 'NO.';
    }

    // Badge Shape Active State
    const shape = s.badgeShape || 'circle';
    this.badgeShapeBtns.forEach(btn => {
      const btnShape = btn.id.replace('badgeShape', '').toLowerCase();
      if (btnShape === shape) {
        btn.className = 'badge-shape-btn py-1.5 px-2 rounded border border-primary bg-primary/10 text-primary text-[11px] font-bold text-center cursor-pointer';
      } else {
        btn.className = 'badge-shape-btn py-1.5 px-2 rounded border border-outline-variant/40 hover:bg-surface-container text-secondary text-[11px] font-bold text-center cursor-pointer';
      }
    });

    this._renderLogoPreviews();
    this._renderHeaderLinesRepeater();
  }

  _renderLogoPreviews() {
    const dataUrl = this.engine.settings.logoDataUrl;
    if (this.elMasterLogoPreview) {
      if (dataUrl) {
        this.elMasterLogoPreview.innerHTML = `<img src="${dataUrl}" class="w-full h-full object-contain">`;
      } else {
        this.elMasterLogoPreview.innerHTML = 'SEAL';
      }
    }
  }

  _renderHeaderLinesRepeater() {
    if (!this.elMasterHeaderLinesList) return;
    const lines = this.engine.settings.headerLines || [];

    this.elMasterHeaderLinesList.innerHTML = lines.map((line, idx) => {
      return `
        <div class="flex items-center gap-2 p-2 bg-surface rounded-lg border border-outline-variant/40 text-[11px]" data-idx="${idx}">
          <input type="checkbox" class="chk-line-enabled rounded text-primary" ${line.enabled !== false ? 'checked' : ''} title="Toggle Line">
          <input type="text" class="input-line-text flex-1 px-2 py-1 font-bold rounded bg-surface-container border border-outline-variant/40 outline-none" value="${this._escapeHtml(line.text)}">
          <input type="number" class="input-line-size w-14 px-1 py-1 text-center rounded bg-surface-container border border-outline-variant/40 font-mono-code" value="${line.size || 14}" min="9" max="28" title="Font size in px">
          <input type="color" class="input-line-color w-7 h-7 p-0 rounded border border-outline-variant/40 cursor-pointer" value="${line.color || '#111111'}" title="Text color">
          <button type="button" class="btn-remove-line p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer" title="Delete Line">
            <span class="material-symbols-outlined text-[15px]">delete</span>
          </button>
        </div>
      `;
    }).join('');

    this.elMasterHeaderLinesList.querySelectorAll('.flex').forEach(row => {
      const idx = parseInt(row.dataset.idx, 10);
      row.querySelector('.input-line-text')?.addEventListener('input', (e) => {
        lines[idx].text = e.target.value;
        if (idx === 0) {
          this.engine.settings.collegeName = e.target.value;
          if (this.elMasterCollegeNameInput) this.elMasterCollegeNameInput.value = e.target.value;
        }
        this.engine.saveSettings({ headerLines: lines });
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.input-line-size')?.addEventListener('change', (e) => {
        lines[idx].size = parseInt(e.target.value, 10);
        this.engine.saveSettings({ headerLines: lines });
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.input-line-color')?.addEventListener('change', (e) => {
        lines[idx].color = e.target.value;
        this.engine.saveSettings({ headerLines: lines });
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.chk-line-enabled')?.addEventListener('change', (e) => {
        lines[idx].enabled = e.target.checked;
        this.engine.saveSettings({ headerLines: lines });
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.btn-remove-line')?.addEventListener('click', () => {
        lines.splice(idx, 1);
        this.engine.saveSettings({ headerLines: lines });
        this._renderHeaderLinesRepeater();
        this._renderLiveReceiptPreview();
      });
    });
  }

  // --- ELEMENT & WORD-LIKE STYLE TAB ---

  _renderElementCustomizerTab() {
    const s = this.engine.settings;
    const labels = s.labels || {};

    Object.entries(this.labelInputs).forEach(([key, input]) => {
      if (input) input.value = labels[key] || '';
    });

    if (this.chkShowUnderline) {
      this.chkShowUnderline.checked = s.showUnderline !== false;
    }

    const currentUnderline = s.underlineStyle || 'dotted';
    this.underlineRadios.forEach(r => {
      r.checked = r.value === currentUnderline;
    });

    if (this.elPhotoPositionSelect) {
      this.elPhotoPositionSelect.value = s.photoPosition || 'right';
    }
  }

  // --- PAGE FIT & TABLE STYLES TAB ---

  _renderModalStyleSliders() {
    const s = this.engine.settings;
    const currentStyle = s.tableStyle || 'academic';

    this.modalTableStyleOptions.forEach(card => {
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

    if (this.sliderRowHeightModal) this.sliderRowHeightModal.value = s.rowHeight || 7.0;
    if (this.labelRowHeightModal) this.labelRowHeightModal.textContent = `${(s.rowHeight || 7.0).toFixed(1)} mm`;
    if (this.sliderFontSizeModal) this.sliderFontSizeModal.value = s.tableFontSize || 11.0;
    if (this.labelFontSizeModal) this.labelFontSizeModal.textContent = `${(s.tableFontSize || 11.0).toFixed(1)} px`;
    if (this.sliderSigGapModal) this.sliderSigGapModal.value = s.signatureGap || 45;
    if (this.labelSigGapModal) this.labelSigGapModal.textContent = `${s.signatureGap || 45} mm`;
    if (this.sliderSideMarginModal) this.sliderSideMarginModal.value = s.tableSide || 6;
    if (this.labelSideMarginModal) this.labelSideMarginModal.textContent = `${s.tableSide || 6} mm`;
  }

  _applyTableStyleToSheet() {
    if (!this.elA4Page) return;
    const s = this.engine.settings;
    const style = s.tableStyle || 'academic';

    this.elA4Page.classList.remove('style-academic', 'style-bento', 'style-minimalist', 'style-compact', 'style-ledger');
    this.elA4Page.classList.add(`style-${style}`);

    this.elA4Page.style.setProperty('--row-height', `${s.rowHeight || 7.0}mm`);
    this.elA4Page.style.setProperty('--table-font-size', `${s.tableFontSize || 11.0}px`);
    this.elA4Page.style.setProperty('--sig-gap', `${s.signatureGap || 45}mm`);
    this.elA4Page.style.setProperty('--table-side', `${s.tableSide || 6}mm`);

    if (this.elTableStyleBadge) {
      this.elTableStyleBadge.textContent = `STYLE: ${style.toUpperCase()}`;
    }
  }

  // --- LIVE A4 RECEIPT SHEET RENDERING ---

  _renderLiveReceiptPreview() {
    if (!this.elA4Page || this._isBatchPrinting) return;
    const student = this.engine.getActiveStudent();
    const settings = this.engine.settings;
    const isDual = settings.layoutMode === 'dual';

    if (!student) {
      this.elA4Page.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center py-24 text-center text-slate-400">
          <span class="material-symbols-outlined text-[48px] text-slate-300 mb-2">receipt_long</span>
          <p class="font-bold text-[16px] text-slate-700">Receipt Preview Standby</p>
          <p class="text-[12px] max-w-sm mt-1">Select or add a candidate from Master Settings to generate the official A4 Document Checklist.</p>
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
    const labels = settings.labels || {};
    const showUnderline = settings.showUnderline !== false;
    const underlineClass = showUnderline ? `has-underline underline-${settings.underlineStyle || 'dotted'}` : '';

    // College Logo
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

    // Top-Right Badge
    const serialBadgeHtml = `
      <div class="serial badge-shape-${badgeShape}" title="School Form No.">
        <span class="badge-lbl">${this._escapeHtml(badgeLabel)}</span>
        <span class="badge-num">${this._escapeHtml(schoolNo)}</span>
      </div>
    `;

    // Dynamic Header Lines (2-Way synced)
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

    // Student Passport Photo Box
    let photoBoxHtml = '';
    if (settings.photoPosition !== 'none') {
      if (student.photoDataUrl) {
        photoBoxHtml = `
          <div class="student-photo-box" style="${settings.photoPosition === 'left' ? 'left: 4mm; right: auto;' : 'right: 4mm;'}" title="Student Photo">
            <img src="${student.photoDataUrl}" alt="${this._escapeHtml(student.name)}">
          </div>
        `;
      } else {
        photoBoxHtml = `
          <div class="student-photo-box" style="${settings.photoPosition === 'left' ? 'left: 4mm; right: auto;' : 'right: 4mm;'}" title="Affix Student Photo">
            <span class="placeholder-text" style="font-size: 9px; font-weight: bold; color: #64748b; text-align: center;">STUDENT<br>PHOTO</span>
          </div>
        `;
      }
    }

    // Student Details Section with Underline Toggles & Safe Photo Box Clearance
    const detailsPadStyle = settings.photoPosition === 'none'
      ? ''
      : (settings.photoPosition === 'left' ? 'padding-left: 30mm;' : 'padding-right: 30mm;');

    const detailsHtml = `
      <div class="details layout-1-col" style="${detailsPadStyle}">
        <div class="row" style="margin-bottom: 2mm;">
          <span class="tag">&bull; ${this._escapeHtml(labels.studentName || 'NAME OF STUDENT')} :-</span>
          <span class="student-val ${underlineClass} font-bold uppercase" style="min-width: 52mm;">${this._escapeHtml(student.name || '')}</span>
        </div>
        <div class="row" style="margin-bottom: 2mm;">
          <span class="tag">&bull; ${this._escapeHtml(labels.course || 'COURSE')} :-</span>
          <span class="student-val ${underlineClass} font-semibold" style="min-width: 34mm;">${this._escapeHtml(student.course || 'GNM Nursing')}</span>
          <span class="tag" style="margin-left: 4mm;">&bull; ${this._escapeHtml(labels.rollNo || 'ROLL NO.')} :-</span>
          <span class="student-val ${underlineClass}" style="min-width: 18mm;">${this._escapeHtml(student.rollNo || 'N/A')}</span>
        </div>
        <div class="row" style="margin-bottom: 2mm;">
          <span class="tag">&bull; ${this._escapeHtml(labels.aadhaarNo || 'AADHAAR CARD NO.')} :-</span>
          <span class="student-val ${underlineClass} font-mono-code" style="min-width: 34mm;">${this._escapeHtml(student.aadhaarNo || '')}</span>
          ${student.dob ? `
            <span class="tag" style="margin-left: 4mm;">&bull; ${this._escapeHtml(labels.dob || 'DOB')} :-</span>
            <span class="student-val ${underlineClass}" style="min-width: 20mm;">${this._escapeHtml(student.dob)}</span>
          ` : ''}
        </div>
      </div>
    `;

    // 5-Column Table Rows: Sr. No (Clean 1..N), Doc Name, OK (✓/✗), Date (📅), Remarks, Action
    const tableRowsHtml = docs.map((doc, idx) => {
      const isOk = doc.submitted;
      const displayDate = doc.date ? formatDisplayDate(doc.date) : '';

      return `
        <tr draggable="true" data-idx="${idx}" class="doc-item-row">
          <td class="cell-sr" style="text-align: center; font-weight: bold;">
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
          <td style="text-align: center; white-space: nowrap;">
            <span class="in-sheet-doc-date font-mono-code text-[11px]">${displayDate}</span>
            <button type="button" class="btn-row-date-picker no-print" data-idx="${idx}" title="Change Submission Date">📅</button>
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

    // Quick-Add Bottom Row
    const quickAddRowHtml = `
      <tr class="add-row no-print">
        <td style="text-align: center; font-weight: bold; color: #64748b;">${docs.length + 1}</td>
        <td>
          <input id="quickAddDocName" class="cell-input" placeholder="＋ Type new document title here & press Enter...">
        </td>
        <td style="text-align: center;">
          <input id="quickAddDocOk" class="cell-input ok-input" placeholder="✓ / ✗" style="width: 24px; text-align: center;">
        </td>
        <td style="text-align: center; color: #94a3b8; font-size: 10px;">Auto Today</td>
        <td>
          <input id="quickAddDocRemark" class="cell-input" placeholder="Remark...">
        </td>
        <td class="action-col remove-col no-print">
          <button id="btnQuickAddSubmit" type="button" class="row-action-btn btn-insert-row font-bold px-2" title="Add document">＋ Add</button>
        </td>
      </tr>
    `;

    return `
      <!-- Header -->
      <div class="header">
        ${logoHtml}
        ${serialBadgeHtml}
        ${headerLinesHtml}
      </div>

      <!-- Student Photo Box -->
      ${photoBoxHtml}

      <!-- Details Section with Underlines -->
      ${detailsHtml}

      <!-- 5-Column Document Table -->
      <table class="doc-table">
        <thead>
          <tr>
            <th style="width: 12mm;">SR.NO</th>
            <th style="width: 78mm;">NAME OF DOCUMENT</th>
            <th style="width: 16mm;">OK</th>
            <th style="width: 26mm;">DATE</th>
            <th>Remark</th>
            <th class="action-col remove-col no-print" style="width: 22mm;">Action</th>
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
          <div style="font-size: 10px; color: #555; font-weight: bold; text-transform: uppercase;">(${this._escapeHtml(student.name || '')})</div>
        </div>
        ${settings.signatures.principal.enabled ? `
          <div class="sig">
            <div class="sig-line"></div>
            <div>${settings.signatures.principal.label || 'PRINCIPAL / AUTHORITY'}</div>
            <div style="font-size: 10px; color: #555; font-weight: normal;">(SEAL & SIGN)</div>
          </div>
        ` : ''}
      </div>
    `;
  }

  _bindInSheetEvents(student, receipt) {
    if (!this.elA4Page) return;

    // 1-Click OK Toggle Button (Choice 3-A)
    this.elA4Page.querySelectorAll('.btn-ok-toggle').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.idx, 10);
        this.engine.toggleDocumentStatus(student.id, this.engine.activePreset, idx);
        this._renderLiveReceiptPreview();
        this._renderLeftSidebar();
        this._updateFooterTelemetry();
      });
    });

    // Dedicated Date Picker Button (📅)
    this.elA4Page.querySelectorAll('.btn-row-date-picker').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.idx, 10);
        this.activeDateEditIndex = idx;
        const currentDoc = receipt.documents[idx];
        if (this.elHiddenDatePickerInput) {
          this.elHiddenDatePickerInput.value = currentDoc.date || getTodayDateString();
          this.elHiddenDatePickerInput.showPicker?.() || this.elHiddenDatePickerInput.click();
        }
      });
    });

    // In-sheet Document Name & Remark Inputs
    this.elA4Page.querySelectorAll('.in-sheet-doc-name').forEach(input => {
      input.addEventListener('change', () => {
        const idx = parseInt(input.dataset.idx, 10);
        receipt.documents[idx].name = input.value.trim().toUpperCase();
        this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, false);
      });
    });

    this.elA4Page.querySelectorAll('.in-sheet-doc-remark').forEach(input => {
      input.addEventListener('change', () => {
        const idx = parseInt(input.dataset.idx, 10);
        receipt.documents[idx].remarks = input.value.trim();
        this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, false);
      });
    });

    // In-row Insert Below (＋)
    this.elA4Page.querySelectorAll('.btn-insert-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.idx, 10);
        const res = this.engine.insertDocumentAt(student.id, this.engine.activePreset, idx, 'NEW DOCUMENT');
        this._renderLiveReceiptPreview();
        if (res) {
          const nextInput = this.elA4Page.querySelector(`.in-sheet-doc-name[data-idx="${res.newIdx}"]`);
          if (nextInput) {
            nextInput.focus();
            nextInput.select();
          }
        }
      });
    });

    // In-row Delete (🗑)
    this.elA4Page.querySelectorAll('.btn-del-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.idx, 10);
        this.engine.deleteDocumentAt(student.id, this.engine.activePreset, idx);
        this._renderLiveReceiptPreview();
        this._renderLeftSidebar();
        this._updateFooterTelemetry();
      });
    });

    // Drag-and-Drop Row Reordering (Clean without ugly text icons)
    this.elA4Page.querySelectorAll('tr.doc-item-row').forEach(row => {
      row.addEventListener('dragstart', (e) => {
        this.draggedDocIndex = parseInt(row.dataset.idx, 10);
        e.dataTransfer.effectAllowed = 'move';
        row.classList.add('opacity-50');
      });

      row.addEventListener('dragend', () => {
        row.classList.remove('opacity-50');
        this.draggedDocIndex = -1;
      });

      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      });

      row.addEventListener('drop', (e) => {
        e.preventDefault();
        const targetIdx = parseInt(row.dataset.idx, 10);
        if (this.draggedDocIndex !== -1 && this.draggedDocIndex !== targetIdx) {
          this.engine.reorderDocument(student.id, this.engine.activePreset, this.draggedDocIndex, targetIdx);
          this._renderLiveReceiptPreview();
        }
      });
    });

    // Quick-Add Bottom Row
    const quickAddName = this.elA4Page.querySelector('#quickAddDocName');
    const quickAddRemark = this.elA4Page.querySelector('#quickAddDocRemark');
    const btnQuickSubmit = this.elA4Page.querySelector('#btnQuickAddSubmit');

    const handleQuickAdd = () => {
      const name = quickAddName?.value.trim();
      if (!name) return;
      const remark = quickAddRemark?.value.trim() || '';
      this.engine.insertDocumentAt(student.id, this.engine.activePreset, receipt.documents.length - 1, {
        name,
        submitted: false,
        remarks: remark
      });
      this._renderLiveReceiptPreview();
      const nextQuick = this.elA4Page.querySelector('#quickAddDocName');
      if (nextQuick) nextQuick.focus();
    };

    quickAddName?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleQuickAdd();
      }
    });

    btnQuickSubmit?.addEventListener('click', handleQuickAdd);
  }

  // --- MODAL CONTROLS & ZOOM ---

  _openMasterSettingsModal(activePanelId = 'panelStudents') {
    if (!this.elMasterSettingsModal) return;
    this.elMasterSettingsModal.classList.remove('hidden');
    this._switchMasterTab(activePanelId);
  }

  _closeMasterSettingsModal() {
    if (!this.elMasterSettingsModal) return;
    this.elMasterSettingsModal.classList.add('hidden');
    this._renderAll();
  }

  _switchMasterTab(panelId) {
    const panels = [
      { id: 'panelStudents', tab: 'tabBtnStudents' },
      { id: 'panelPresets', tab: 'tabBtnPresets' },
      { id: 'panelHeader', tab: 'tabBtnHeader' },
      { id: 'panelElements', tab: 'tabBtnElements' },
      { id: 'panelFit', tab: 'tabBtnFit' }
    ];

    panels.forEach(p => {
      const panelEl = document.getElementById(p.id);
      const tabEl = document.getElementById(p.tab);
      const isTarget = p.id === panelId;

      if (panelEl) {
        if (isTarget) panelEl.classList.remove('hidden');
        else panelEl.classList.add('hidden');
      }

      if (tabEl) {
        if (isTarget) {
          tabEl.className = 'master-tab-btn active px-3.5 py-2 text-[12px] font-bold flex items-center gap-1.5 border-b-2 border-primary text-primary cursor-pointer transition-colors';
        } else {
          tabEl.className = 'master-tab-btn px-3.5 py-2 text-[12px] font-semibold text-secondary hover:text-on-surface flex items-center gap-1.5 border-b-2 border-transparent cursor-pointer transition-colors';
        }
      }
    });

    if (panelId === 'panelStudents') this._renderSpreadsheetRoster();
    if (panelId === 'panelPresets') this._renderMasterDocList();
    if (panelId === 'panelHeader') this._renderHeaderAndBrandingTab();
    if (panelId === 'panelElements') this._renderElementCustomizerTab();
    if (panelId === 'panelFit') this._renderModalStyleSliders();
  }

  _setZoom(scale) {
    this.currentZoom = Math.max(0.4, Math.min(1.4, scale));
    if (this.elA4Page) {
      this.elA4Page.style.transform = `scale(${this.currentZoom})`;
      // Trim excess whitespace below scaled A4 box when scaled down
      const collapseBottom = this.currentZoom < 1 ? -Math.round(1122 * (1 - this.currentZoom)) : 0;
      this.elA4Page.style.marginBottom = `${collapseBottom}px`;
    }
    if (this.elZoomLabel) {
      this.elZoomLabel.textContent = this.isFitZoomMode
        ? 'Fit'
        : `${Math.round(this.currentZoom * 100)}%`;
    }
  }

  _applyAutoResponsiveZoom() {
    if (!this.elPreviewViewport || !this.elA4Page) return;
    const vw = this.elPreviewViewport.clientWidth;
    const vh = this.elPreviewViewport.clientHeight;
    if (vw <= 0 || vh <= 0) return;

    const availW = vw - 36;
    const availH = vh - 32;
    const scaleW = availW / 794;
    const scaleH = availH / 1122;
    // Ensure zero horizontal overflow and readable fit on both 1366x768 & 1920x1080
    const targetScale = Math.max(0.48, Math.min(1.05, Math.min(scaleW, scaleH)));
    this._setZoom(targetScale);
  }

  _fitZoomToWindow() {
    this.isFitZoomMode = true;
    this._applyAutoResponsiveZoom();
  }

  _updateFooterTelemetry() {
    const student = this.engine.getActiveStudent();
    if (!student) return;
    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const docs = receipt.documents || [];
    const received = docs.filter(d => d.submitted).length;

    if (this.elFooterStudentName) this.elFooterStudentName.textContent = student.name || 'UNNAMED';
    if (this.elFooterDocsStatus) this.elFooterDocsStatus.textContent = `${received} / ${docs.length} Received`;
    if (this.elFooterRevisionText) this.elFooterRevisionText.textContent = `Revision #${receipt.revision || 0}`;
    if (this.elChecklistStatsBadge) this.elChecklistStatsBadge.textContent = `${received} / ${docs.length} Received`;
  }

  // --- PHOTO COMPRESSION UTILITY ---

  _compressPhoto(file, callback) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 320;
        let w = img.width;
        let h = img.height;
        if (w > h) {
          if (w > maxDim) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          }
        } else {
          if (h > maxDim) {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        callback(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // --- SAVE & PRINT WORKFLOW ---

  _executeSaveAndPrint() {
    const student = this.engine.getActiveStudent();
    if (!student) {
      toast.warning('No student selected to print');
      return;
    }
    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const saved = this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, true, true);
    this._renderAll();
    toast.success(`Saved revision #${saved.revision} & opening print dialog...`);
    window.print();
  }

  _executeBatchPrintAll() {
    const students = this.engine.students || [];
    if (students.length === 0) {
      toast.warning('No enrolled students in Roster to print');
      return;
    }

    this._isBatchPrinting = true;
    const settings = this.engine.settings;
    const allReceiptsHtml = students.map(student => {
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      return `
        <div class="sheet style-${settings.tableStyle || 'academic'} batch-page" style="page-break-after: always; margin-bottom: 20mm;">
          ${this._buildSingleReceiptHtml(student, receipt, receipt.documents, settings, 'LIST OF DOCUMENT (ORIGNAL)')}
        </div>
      `;
    }).join('');

    const originalContent = this.elA4Page.innerHTML;
    this.elA4Page.innerHTML = allReceiptsHtml;

    toast.info(`Preparing batch print for ${students.length} students...`);
    setTimeout(() => {
      window.print();
      this.elA4Page.innerHTML = originalContent;
      this._isBatchPrinting = false;
      this._bindInSheetEvents(this.engine.getActiveStudent(), this.engine.getOrCreateStudentReceipt(this.engine.getActiveStudent()?.id, this.engine.activePreset));
    }, 400);
  }

  _escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

export function initDocumentRegisterUI() {
  const ui = new DocumentRegisterUI();
  ui.init();
  return ui;
}
