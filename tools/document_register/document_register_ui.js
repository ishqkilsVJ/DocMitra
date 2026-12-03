/**
 * Document Register UI Controller (DocMitra Suite) — V4 Master Workstation & Free-Style Designer
 * Features:
 * - Left 290px Student Directory Bento Sidebar (Instant Search, Year Pills, Status Badges, 1-Click Call)
 * - Master Settings Modal (4 Tabs):
 *   1. Student List: Comfortable horizontal grid, Explicit ✏️ Edit Student Details sub-modal,
 *      Dynamic Custom Columns (+ Add Custom Column synced to Excel/CSV & Mail-Merge Receipt)
 *   2. Document Master List: Add, Reorder, Delete, and ✏️ Pencil Inline Edit (Save ✓ / Cancel ×)
 *   3. Header & Footer: Complete Header/Logo/Badge/Batch controls, Built-in & Custom Field Toggles,
 *      and Fully Editable Footer (Clerk, Candidate, Principal, Date blocks)
 *   4. Element Designer & Page Fit: MS Word / Mail-Merge Free-Style Canvas (`Unlock Layout`),
 *      Zoom-Compensated Drag Engine, Floating Style Bar, 1-Click Fit to 1 A4 Page, 5 Table Styles,
 *      Sliders, and Save as Global Master Template Preset.
 * 
 * STRICT RULE: All toasts routed through shared/toast.js. Strict @media print fidelity.
 */

import { DocumentRegisterEngine, DEFAULT_SETTINGS, DEFAULT_CANVAS_ELEMENTS, PREMIUM_LAYOUT_TEMPLATES, getTodayDateString, formatDisplayDate } from './document_register_logic.js';
import { masterRegistry } from '../../src/core/master-registry.js';
import { toast } from '../../shared/toast.js';
import html2canvas from 'html2canvas';

const PX_PER_MM = 96 / 25.4;

export class DocumentRegisterUI {
  constructor() {
    this.engine = new DocumentRegisterEngine();
    this.currentZoom = 0.72;
    this.isFitZoomMode = true;
    this.sidebarSearchQuery = '';
    this.sidebarYearFilter = 'all';
    this.activePhotoUploadStudentId = null;
    this.editingStudentId = null;
    this.editingStudentTempPhoto = '';
    this.editingMasterDocIdx = null;
    this.activeDateEditIndex = null;
    this.selectedCanvasElementId = 'field_name';
    this._isBatchPrinting = false;
    this._isSystemPrinting = false;
    this._pendingPrintStudents = [];
    this.printPreviewZoom = 0.72;
    this.masterEditPresetName = null;
    this.draggedDocIndex = -1;
    this.selectedStudentIds = new Set();
    this.unlockedStudentRows = new Set();
    this.deleteReceiptTargetStudentId = null;
    this.studioSelectedElId = 'field_name';
    this.studioFieldStyleTarget = 'label'; // 'label' | 'value'
    this.studioZoom = 0.68;
    this.rosterSubView = 'home'; // 'home' | 'quickPaste' | 'recycleBin'
    this.tab2SubView = 'home';   // 'home' (Master Registry) | 'presets'
    this.editingReceiptFieldKey = null;
    this.lastPdfCompletionInfo = null;
  }

  init() {
    this.engine.init();
    this.masterEditPresetName = this.engine.activePreset;
    this._bindElements();
    this._bindEvents();
    this._renderAll();
    requestAnimationFrame(() => this._applyAutoResponsiveZoom());

    window.addEventListener('docmitra:master-changed', () => {
      this.engine._suppressMasterEmit = true;
      try {
        masterRegistry.init(true);
        const masterMap = masterRegistry.getPresetsMap();
        if (Object.keys(masterMap).length > 0) {
          this.engine.presets = masterMap;
          localStorage.setItem('docmitra_docreg_presets', JSON.stringify(masterMap));
        }
        this.engine.loadStudents();
        this.engine.loadRecycleBin();
        const badgeMap = masterRegistry.getDocumentBadgeMap();
        this.engine.settings.documentBadges = { ...(this.engine.settings.documentBadges || {}), ...badgeMap };
        this.engine.settings.customColumns = masterRegistry.getCustomColumns();
      } finally {
        this.engine._suppressMasterEmit = false;
      }
      this._renderAll();
    });
    console.info('[DocMitra] Document Register Master Workstation V4 initialized successfully.');
  }

  _bindElements() {
    // Top Ribbon
    this.elActiveStudentPill = document.getElementById('docregActiveStudentPill');
    this.elStudentAvatarMini = document.getElementById('docregStudentAvatarMini');
    this.elActiveStudentName = document.getElementById('docregActiveStudentName');
    this.elActiveStudentBadge = document.getElementById('docregActiveStudentBadge');
    this.elActiveStudentMeta = document.getElementById('docregActiveStudentMeta');
    this.elBtnPrevStudent = document.getElementById('docregBtnPrevStudent');
    this.elNavPositionLabel = document.getElementById('docregNavPositionLabel');
    this.elBtnNextStudent = document.getElementById('docregBtnNextStudent');
    this.elStudentDropdownSelect = document.getElementById('docregStudentDropdownSelect');
    this.elInputSchoolNo = document.getElementById('docregInputSchoolNo');
    this.elInputAcademicYear = document.getElementById('docregInputAcademicYear');
    this.elBtnPresetDropdown = document.getElementById('docregBtnPresetDropdown');
    this.elCurrentPresetLabel = document.getElementById('docregCurrentPresetLabel');
    this.elCurrentPresetDefaultStar = document.getElementById('docregCurrentPresetDefaultStar');
    this.elBtnOpenSavePresetModal = document.getElementById('docregBtnOpenSavePresetModal');
    this.elBtnMenuSaveAsPreset = document.getElementById('docregBtnMenuSaveAsPreset');
    this.elPresetFloatingMenu = document.getElementById('docregPresetFloatingMenu');
    this.elPresetMenuItems = document.getElementById('docregPresetMenuItems');
    this.elBtnImportRenameToolPresets = document.getElementById('docregBtnImportRenameToolPresets');
    this.elBtnLayoutSingle = document.getElementById('docregBtnLayoutSingle');
    this.elBtnLayoutDual = document.getElementById('docregBtnLayoutDual');
    this.elBtnZoomIn = document.getElementById('docregBtnZoomIn');
    this.elBtnZoomOut = document.getElementById('docregBtnZoomOut');
    this.elBtnZoomFit = document.getElementById('docregBtnZoomFit');
    this.elZoomLabel = document.getElementById('docregZoomLabel');

    // Left Student Directory Sidebar
    this.elLeftSidebar = document.getElementById('docregLeftSidebar');
    this.elSidebarTotalCount = document.getElementById('docregSidebarTotalCount');
    this.elBtnSidebarAddStudent = document.getElementById('docregBtnSidebarAddStudent');
    this.elSidebarSearchInput = document.getElementById('docregSidebarSearchInput');
    this.elBtnSidebarClearSearch = document.getElementById('docregBtnSidebarClearSearch');
    this.elSidebarYearFilters = document.getElementById('docregSidebarYearFilters');
    this.elChkSelectAllVisible = document.getElementById('docregChkSelectAllVisible');
    this.elSidebarSelectedCount = document.getElementById('docregSidebarSelectedCount');
    this.elBtnSelectGenerated = document.getElementById('docregBtnSelectGenerated');
    this.elBtnGeneratePending = document.getElementById('docregBtnGeneratePending');
    this.elSidebarStudentList = document.getElementById('docregSidebarStudentList');

    // Stage Sub-Header & Canvas Toolbar
    this.elBtnToggleDateColumn = document.getElementById('docregBtnToggleDateColumn');
    this.elToggleDateColLabel = document.getElementById('docregToggleDateColLabel');
    this.elChkStudentCopy = document.getElementById('docregChkStudentCopy');
    this.elLblStudentCopyToggle = document.getElementById('docregLblStudentCopyToggle');
    this.elChkCollegeCopy = document.getElementById('docregChkCollegeCopy');
    this.elLblCollegeCopyToggle = document.getElementById('docregLblCollegeCopyToggle');
    this.elBtnToggleUnlockLayout = document.getElementById('docregBtnToggleUnlockLayout');
    this.elBtnOpenMasterSettings = document.getElementById('docregBtnOpenMasterSettings');
    this.elCanvasToolbar = document.getElementById('docregCanvasToolbar');
    this.elSelectedElBadge = document.getElementById('docregSelectedElBadge');
    this.elElFontSize = document.getElementById('docregElFontSize');
    this.elElColor = document.getElementById('docregElColor');
    this.elElBtnBold = document.getElementById('docregElBtnBold');
    this.elElBtnItalic = document.getElementById('docregElBtnItalic');
    this.elAlignBtns = document.querySelectorAll('.docreg-el-align-btn');
    this.elElWidthMm = document.getElementById('docregElWidthMm');
    this.elBtnCanvasFit1Page = document.getElementById('docregBtnCanvasFit1Page');
    this.elBtnCanvasResetLayout = document.getElementById('docregBtnCanvasResetLayout');
    this.elBtnCanvasSaveMaster = document.getElementById('docregBtnCanvasSaveMaster');

    // Stage & A4 Page
    this.elMainStage = document.getElementById('docregMainStage');
    this.elPreviewViewport = document.getElementById('docregPreviewViewport');
    this.elA4Page = document.getElementById('docregA4Page');
    this.elStageExtraCopies = document.getElementById('docregStageExtraCopies');
    this.elPdfExportStage = document.getElementById('docregPdfExportStage');
    this.elBatchPrintContainer = document.getElementById('docregBatchPrintContainer');

    // Full-Screen In-App 1:1 Print Preview Modal
    this.elPrintPreviewModal = document.getElementById('docregPrintPreviewModal');
    this.elBtnPreviewBack = document.getElementById('docregBtnPreviewBack');
    this.elBtnPreviewClose = document.getElementById('docregBtnPreviewClose');
    this.elPrintPreviewSheetBadge = document.getElementById('docregPrintPreviewSheetBadge');
    this.elBtnPreviewTriggerPrint = document.getElementById('docregBtnPreviewTriggerPrint');
    this.elPrintPreviewSheetsHost = document.getElementById('docregPrintPreviewSheetsHost');
    this.previewZoomBtns = document.querySelectorAll('.docreg-preview-zoom-btn');
    this.elStageDocCountBadge = document.getElementById('docregStageDocCountBadge');
    this.elChecklistStatsBadge = document.getElementById('docregChecklistStatsBadge');
    this.elTableStyleBadge = document.getElementById('docregTableStyleBadge');

    // Bottom Bar
    this.elBottomBar = document.getElementById('docregBottomBar');
    this.elFooterStudentName = document.getElementById('docregFooterStudentName');
    this.elFooterDocsStatus = document.getElementById('docregFooterDocsStatus');
    this.elFooterRevisionText = document.getElementById('docregFooterRevisionText');
    this.elGeneratedStatusGroup = document.getElementById('docregGeneratedStatusGroup');
    this.elGeneratedDateBadge = document.getElementById('docregGeneratedDateBadge');
    this.elBtnDeleteActiveReceipt = document.getElementById('docregBtnDeleteActiveReceipt');
    this.elBtnSaveDraft = document.getElementById('docregBtnSaveDraft');
    this.elBatchSelectedControls = document.getElementById('docregBatchSelectedControls');
    this.elChkSeparateBatchPdfs = document.getElementById('docregChkSeparateBatchPdfs');
    this.elBtnPrintSelected = document.getElementById('docregBtnPrintSelected');
    this.elBtnPrintSelectedLabel = document.getElementById('docregBtnPrintSelectedLabel');
    this.elBtnSaveAndPrint = document.getElementById('docregBtnSaveAndPrint');

    // PDF Completion Summary Modal (Matches Compress PDF UX)
    this.elPdfCompletionModal = document.getElementById('docregPdfCompletionModal');
    this.elPdfCompletionTitle = document.getElementById('docregPdfCompletionTitle');
    this.elPdfCompletionSubtitle = document.getElementById('docregPdfCompletionSubtitle');
    this.elPdfCompletionFilesList = document.getElementById('docregPdfCompletionFilesList');
    this.elPdfCompletionFolderPath = document.getElementById('docregPdfCompletionFolderPath');
    this.elBtnCompletionOpenFolder = document.getElementById('docregBtnCompletionOpenFolder');
    this.elBtnCompletionOpenFile = document.getElementById('docregBtnCompletionOpenFile');
    this.elBtnCompletionDone = document.getElementById('docregBtnCompletionDone');

    // Master Settings Modal (4 Tabs)
    this.elMasterSettingsModal = document.getElementById('docregMasterSettingsModal');
    this.elBtnCloseMasterSettingsModalTop = document.getElementById('docregBtnCloseMasterSettingsModalTop');
    this.elBtnCloseMasterSettingsModalFooter = document.getElementById('docregBtnCloseMasterSettingsModalFooter');
    this.masterTabBtns = document.querySelectorAll('.master-tab-btn');

    // Tab 1: Student List + Custom Columns + Recycle Bin + Scrollbar Controls
    this.elCustomColInput = document.getElementById('docregCustomColInput');
    this.elBtnAddCustomCol = document.getElementById('docregBtnAddCustomCol');
    this.elCustomColsPills = document.getElementById('docregCustomColsPills');
    this.elBtnToggleRecycleBin = document.getElementById('docregBtnToggleRecycleBin');
    this.elRecycleBinCountBadge = document.getElementById('docregRecycleBinCountBadge');
    this.elRecycleBinDrawer = document.getElementById('docregRecycleBinDrawer');
    this.elRecycleBinItemsList = document.getElementById('docregRecycleBinItemsList');
    this.elBtnEmptyRecycleBin = document.getElementById('docregBtnEmptyRecycleBin');
    this.elBtnCloseRecycleBinDrawer = document.getElementById('docregBtnCloseRecycleBinDrawer');
    this.elSpreadsheetScrollContainer = document.getElementById('docregSpreadsheetScrollContainer');
    this.elBtnRosterLockAll = document.getElementById('docregBtnRosterLockAll');
    this.elBtnRosterScrollLeft = document.getElementById('docregBtnRosterScrollLeft');
    this.elBtnRosterScrollRight = document.getElementById('docregBtnRosterScrollRight');
    this.elSpreadsheetTableHead = document.getElementById('docregSpreadsheetTableHead');
    this.elSpreadsheetTableBody = document.getElementById('docregSpreadsheetTableBody');
    this.elRosterDeletedColsBar = document.getElementById('docregRosterDeletedColsBar');
    this.elMasterRosterCountBadge = document.getElementById('docregMasterRosterCountBadge');
    this.elBtnAddStudentRow = document.getElementById('docregBtnAddStudentRow');
    this.elBtnToggleQuickPaste = document.getElementById('docregBtnToggleQuickPaste');
    this.elBtnRosterViewHome = document.getElementById('docregBtnRosterViewHome');
    this.elRosterHomeView = document.getElementById('docregRosterHomeView');
    this.elQuickPasteDrawer = document.getElementById('docregQuickPasteDrawer');
    this.elBtnCloseQuickPasteDrawer = document.getElementById('docregBtnCloseQuickPasteDrawer');
    this.elQuickPasteDrawerTextarea = document.getElementById('docregQuickPasteDrawerTextarea');
    this.elBtnProcessDrawerPaste = document.getElementById('docregBtnProcessDrawerPaste');
    this.elBtnReset10Dummies = document.getElementById('docregBtnReset10Dummies');
    this.elBtnDownloadDefaultTemplate = document.getElementById('docregBtnDownloadDefaultTemplate');
    this.elBtnExportYearWiseExcel = document.getElementById('docregBtnExportYearWiseExcel');
    this.elBtnTriggerRosterCsvImport = document.getElementById('docregBtnTriggerRosterCsvImport');
    this.elFileInputRosterCsv = document.getElementById('docregFileInputRosterCsv');
    this.elHiddenRosterPhotoInput = document.getElementById('docregHiddenRosterPhotoInput');

    // Edit Student Sub-Modal Elements
    this.elEditStudentModal = document.getElementById('docregEditStudentModal');
    this.elBtnCloseEditStudentModalTop = document.getElementById('docregBtnCloseEditStudentModalTop');
    this.elBtnCancelEditStudent = document.getElementById('docregBtnCancelEditStudent');
    this.elBtnSaveEditStudent = document.getElementById('docregBtnSaveEditStudent');
    this.elBtnEditStudentPrev = document.getElementById('docregBtnEditStudentPrev');
    this.elBtnEditStudentNext = document.getElementById('docregBtnEditStudentNext');
    this.elEditStudentPosBadge = document.getElementById('docregEditStudentPosBadge');
    this.elBtnEditStudentDeleteReceipt = document.getElementById('docregBtnEditStudentDeleteReceipt');
    this.elEditStudentPhotoPreview = document.getElementById('editStudentPhotoPreview');
    this.elEditStudentInputName = document.getElementById('editStudentInputName');
    this.elBtnEditStudentUploadPhoto = document.getElementById('docregBtnEditStudentUploadPhoto');
    this.elBtnEditStudentClearPhoto = document.getElementById('docregBtnEditStudentClearPhoto');
    this.elEditStudentInputYear = document.getElementById('editStudentInputYear');
    this.elEditStudentInputCategory = document.getElementById('editStudentInputCategory');
    this.elEditStudentInputAdmNo = document.getElementById('editStudentInputAdmNo');
    this.elEditStudentInputRollNo = document.getElementById('editStudentInputRollNo');
    this.elEditStudentInputCourse = document.getElementById('editStudentInputCourse');
    this.elEditStudentInputAadhaar = document.getElementById('editStudentInputAadhaar');
    this.elEditStudentInputDob = document.getElementById('editStudentInputDob');
    this.elEditStudentInputMobile = document.getElementById('editStudentInputMobile');
    this.elEditStudentCustomFieldsSection = document.getElementById('docregEditStudentCustomFieldsSection');
    this.elEditStudentCustomFieldsContainer = document.getElementById('docregEditStudentCustomFieldsContainer');

    // Tab 2: Master Document Registry (Home) & Presets Manager
    this.elBtnTab2Home = document.getElementById('docregBtnTab2Home');
    this.elBtnTab2Presets = document.getElementById('docregBtnTab2Presets');
    this.elTab2MasterTotalBadge = document.getElementById('docregTab2MasterTotalBadge');
    this.elTab2MasterHomeView = document.getElementById('docregTab2MasterHomeView');
    this.elTab2PresetsView = document.getElementById('docregTab2PresetsView');
    this.elGlobalNewMasterDocInput = document.getElementById('docregGlobalNewMasterDocInput');
    this.elGlobalNewMasterBadgeSelect = document.getElementById('docregGlobalNewMasterBadgeSelect');
    this.elBtnGlobalAddMasterDoc = document.getElementById('docregBtnGlobalAddMasterDoc');
    this.elTab2GlobalRegistryBody = document.getElementById('docregTab2GlobalRegistryBody');
    this.elMasterPickFromPoolSelect = document.getElementById('docregMasterPickFromPoolSelect');
    this.elBtnAddMasterDocFromPool = document.getElementById('docregBtnAddMasterDocFromPool');
    this.elMasterPresetSelect = document.getElementById('docregMasterPresetSelect');
    this.elBtnMasterSetDefaultPreset = document.getElementById('docregBtnMasterSetDefaultPreset');
    this.elBtnMasterNewPreset = document.getElementById('docregBtnMasterNewPreset');
    this.elBtnMasterSaveCurrentTable = document.getElementById('docregBtnMasterSaveCurrentTable');
    this.elBtnMasterDeletePreset = document.getElementById('docregBtnMasterDeletePreset');
    this.elMasterDocListScrollbox = document.getElementById('docregMasterDocListScrollbox');
    this.elMasterDocListTableBody = document.getElementById('docregMasterDocListTableBody');
    this.elMasterNewDocInput = document.getElementById('docregMasterNewDocInput');
    this.elBtnAddMasterDoc = document.getElementById('docregBtnAddMasterDoc');

    // Simplified Single-Action Add / Edit Document Modal (#docregDocEditorModal)
    this.elBtnOpenAddDocModal = document.getElementById('docregBtnOpenAddDocModal');
    this.elDocEditorModal = document.getElementById('docregDocEditorModal');
    this.elDocModalTitle = document.getElementById('docregDocModalTitle');
    this.elDocEditorForm = document.getElementById('docregDocEditorForm');
    this.elDocModalNameInput = document.getElementById('docregDocModalNameInput');
    this.elDocModalBadgeSelect = document.getElementById('docregDocModalBadgeSelect');
    this.elDocModalPresetSelect = document.getElementById('docregDocModalPresetSelect');
    this.elBtnDocModalClose = document.getElementById('docregBtnDocModalClose');
    this.elBtnDocModalCancel = document.getElementById('docregBtnDocModalCancel');

    // Save Preset & Delete Receipt Confirmation Modals
    this.elSavePresetModal = document.getElementById('docregSavePresetModal');
    this.elSavePresetDocCount = document.getElementById('docregSavePresetDocCount');
    this.elSavePresetNameInput = document.getElementById('docregSavePresetNameInput');
    this.elChkSetAsDefaultTemplate = document.getElementById('docregChkSetAsDefaultTemplate');
    this.elBtnCloseSavePresetTop = document.getElementById('docregBtnCloseSavePresetTop');
    this.elBtnCancelSavePreset = document.getElementById('docregBtnCancelSavePreset');
    this.elBtnConfirmSavePreset = document.getElementById('docregBtnConfirmSavePreset');

    this.elDeleteReceiptModal = document.getElementById('docregDeleteReceiptModal');
    this.elDeleteReceiptMeta = document.getElementById('docregDeleteReceiptMeta');
    this.elBtnCloseDeleteReceiptTop = document.getElementById('docregBtnCloseDeleteReceiptTop');
    this.elBtnCancelDeleteReceipt = document.getElementById('docregBtnCancelDeleteReceipt');
    this.elBtnConfirmDeleteReceipt = document.getElementById('docregBtnConfirmDeleteReceipt');

    // Tab 3: Header, Fields & Footer (Unified + Live Previews)
    this.elTab3HeaderLivePreview = document.getElementById('docregTab3HeaderLivePreview');
    this.elTab3FooterLivePreview = document.getElementById('docregTab3FooterLivePreview');
    this.elTab3NewFieldInput = document.getElementById('docregTab3NewFieldInput');
    this.elBtnTab3AddCustomField = document.getElementById('docregBtnTab3AddCustomField');
    this.elMasterLogoPreview = document.getElementById('docregMasterLogoPreview');
    this.elBtnMasterUploadLogo = document.getElementById('docregBtnMasterUploadLogo');
    this.elBtnMasterRemoveLogo = document.getElementById('docregBtnMasterRemoveLogo');
    this.elHiddenLogoInput = document.getElementById('docregHiddenLogoInput');
    this.badgeShapeBtns = document.querySelectorAll('.badge-shape-btn');
    this.elMasterBadgeLabel = document.getElementById('docregMasterBadgeLabel');
    this.elBadgeValueSourceSelect = document.getElementById('docregBadgeValueSourceSelect');
    this.elStudioBadgeBorderStyle = document.getElementById('studioBadgeBorderStyle');
    this.elStudioBadgeNumSize = document.getElementById('studioBadgeNumSize');
    this.elStudioBadgeLblColor = document.getElementById('studioBadgeLblColor');
    this.elStudioBadgeNumColor = document.getElementById('studioBadgeNumColor');
    this.elStudioBadgeBorderColor = document.getElementById('studioBadgeBorderColor');
    this.elStudioCopyBadgesPreview = document.getElementById('studioCopyBadgesPreview');
    this.elInputStudentCopyLabel = document.getElementById('docregInputStudentCopyLabel');
    this.elInputCollegeCopyLabel = document.getElementById('docregInputCollegeCopyLabel');
    this.elStudioInputStudentCopyColor = document.getElementById('studioInputStudentCopyColor');
    this.elStudioInputStudentCopyBg = document.getElementById('studioInputStudentCopyBg');
    this.elStudioInputStudentCopyBorder = document.getElementById('studioInputStudentCopyBorder');
    this.elStudioInputCollegeCopyColor = document.getElementById('studioInputCollegeCopyColor');
    this.elStudioInputCollegeCopyBg = document.getElementById('studioInputCollegeCopyBg');
    this.elStudioInputCollegeCopyBorder = document.getElementById('studioInputCollegeCopyBorder');
    this.elStudioSelectStudentCopyStyle = document.getElementById('studioSelectStudentCopyStyle');
    this.elStudioSelectCollegeCopyStyle = document.getElementById('studioSelectCollegeCopyStyle');
    this.elStudioInputStudentCopySize = document.getElementById('studioInputStudentCopySize');
    this.elStudioInputCollegeCopySize = document.getElementById('studioInputCollegeCopySize');

    // Studio Partition Inline Geometry & Style Controls
    this.studioHdrTargetId = 'collegeName';
    this.studioHdrTargetBtns = document.querySelectorAll('.studio-hdr-target-btn');
    this.elStudioHdrPosX = document.getElementById('studioHdrPosX');
    this.elStudioHdrPosY = document.getElementById('studioHdrPosY');
    this.elStudioHdrWidthMm = document.getElementById('studioHdrWidthMm');
    this.elStudioHdrAlign = document.getElementById('studioHdrAlign');
    this.elStudioLogoPosX = document.getElementById('studioLogoPosX');
    this.elStudioLogoPosY = document.getElementById('studioLogoPosY');
    this.elStudioLogoWidthMm = document.getElementById('studioLogoWidthMm');
    this.elStudioBadgePosX = document.getElementById('studioBadgePosX');
    this.elStudioBadgePosY = document.getElementById('studioBadgePosY');
    this.elStudioBadgeWidthMm = document.getElementById('studioBadgeWidthMm');
    this.elStudioPhotoPosX = document.getElementById('studioPhotoPosX');
    this.elStudioPhotoPosY = document.getElementById('studioPhotoPosY');
    this.elStudioPhotoWidthMm = document.getElementById('studioPhotoWidthMm');
    this.elStudioPhotoBorderColor = document.getElementById('studioPhotoBorderColor');
    this.elStudioTablePosX = document.getElementById('studioTablePosX');
    this.elStudioTablePosY = document.getElementById('studioTablePosY');
    this.elStudioTableWidthMm = document.getElementById('studioTableWidthMm');
    this.elStudioFooterTargetSelect = document.getElementById('studioFooterTargetSelect');
    this.elStudioFtrFontSize = document.getElementById('studioFtrFontSize');
    this.elStudioFtrColor = document.getElementById('studioFtrColor');
    this.elStudioFtrBtnBold = document.getElementById('studioFtrBtnBold');
    this.elStudioFtrBtnItalic = document.getElementById('studioFtrBtnItalic');
    this.elStudioFtrPosX = document.getElementById('studioFtrPosX');
    this.elStudioFtrPosY = document.getElementById('studioFtrPosY');
    this.elStudioFtrWidthMm = document.getElementById('studioFtrWidthMm');
    this.elStudioInlineFieldEditorCard = document.getElementById('studioInlineFieldEditorCard');

    // In-App Custom Prompt Modal (Replaces native window.prompt / tauri.localhost dialogs)
    this.elCustomPromptModal = document.getElementById('docregCustomPromptModal');
    this.elCustomPromptTitle = document.getElementById('docregCustomPromptTitle');
    this.elCustomPromptLabel = document.getElementById('docregCustomPromptLabel');
    this.elCustomPromptInput = document.getElementById('docregCustomPromptInput');
    this.elCustomPromptConfirmBtn = document.getElementById('docregCustomPromptConfirmBtn');
    this.elCustomPromptCancelBtn = document.getElementById('docregCustomPromptCancelBtn');
    this.elCustomPromptCloseBtn = document.getElementById('docregCustomPromptCloseBtn');
    this.elBtnMasterAddHeaderLine = document.getElementById('docregBtnMasterAddHeaderLine');
    this.elMasterHeaderLinesList = document.getElementById('docregMasterHeaderLinesList');
    this.elTab3DeletedFieldsRestoreBar = document.getElementById('docregTab3DeletedFieldsRestoreBar');
    this.elReceiptFieldCheckboxes = document.getElementById('docregReceiptFieldCheckboxes');
    this.elTab3FieldsArrangerRows = document.getElementById('docregTab3FieldsArrangerRows');
    this.elTab3FieldsLivePreview = document.getElementById('docregTab3FieldsLivePreview');
    this.arrLinesBtns = document.querySelectorAll('.btn-tab3-arr-lines');

    // Tab 3 Section B: Footer Controls
    this.chkFooterClerkEnabled = document.getElementById('chkFooterClerkEnabled');
    this.inputFooterClerkTitle = document.getElementById('inputFooterClerkTitle');
    this.inputFooterClerkName = document.getElementById('inputFooterClerkName');
    this.inputFooterClerkSubtitle = document.getElementById('inputFooterClerkSubtitle');
    this.chkFooterStudentEnabled = document.getElementById('chkFooterStudentEnabled');
    this.inputFooterStudentTitle = document.getElementById('inputFooterStudentTitle');
    this.chkFooterStudentAutoName = document.getElementById('chkFooterStudentAutoName');
    this.inputFooterStudentSubtitle = document.getElementById('inputFooterStudentSubtitle');
    this.chkFooterPrincipalEnabled = document.getElementById('chkFooterPrincipalEnabled');
    this.inputFooterPrincipalTitle = document.getElementById('inputFooterPrincipalTitle');
    this.inputFooterPrincipalSubtitle = document.getElementById('inputFooterPrincipalSubtitle');
    this.chkFooterDateEnabled = document.getElementById('chkFooterDateEnabled');
    this.inputFooterDateLabel = document.getElementById('inputFooterDateLabel');

    // Tab 4: Element Designer & Page Fit (Dynamic Custom-Synced Field Labels)
    this.elModalActiveTemplateBadge = document.getElementById('docregModalActiveTemplateBadge');
    this.elBtnModalUnlockDesigner = document.getElementById('docregBtnModalUnlockDesigner');
    this.elBtnModalSaveMasterTpl = document.getElementById('docregBtnModalSaveMasterTpl');
    this.elBtnModalResetCanvas = document.getElementById('docregBtnModalResetCanvas');
    this.elMasterTemplateSelect = document.getElementById('docregMasterTemplateSelect');
    this.elDynamicElementLabelInputs = document.getElementById('docregDynamicElementLabelInputs');
    this.elElementsSyncCountBadge = document.getElementById('docregElementsSyncCountBadge');

    // Dedicated Visual A4 Layout Studio Modal (#docregLayoutStudioModal)
    this.elLayoutStudioModal = document.getElementById('docregLayoutStudioModal');
    this.elStudioActiveThemeBadge = document.getElementById('docregStudioActiveThemeBadge');
    this.elStudioCustomTplName = document.getElementById('docregStudioCustomTplName');
    this.elBtnStudioSaveCustomTpl = document.getElementById('docregBtnStudioSaveCustomTpl');
    this.elBtnStudioFit1Page = document.getElementById('docregBtnStudioFit1Page');
    this.elBtnStudioResetLayout = document.getElementById('docregBtnStudioResetLayout');
    this.elBtnStudioLockAndApply = document.getElementById('docregBtnStudioLockAndApply');
    this.elBtnCloseLayoutStudio = document.getElementById('docregBtnCloseLayoutStudio');
    this.elStudioBuiltInThemesGrid = document.getElementById('docregStudioBuiltInThemesGrid');
    this.elStudioCustomThemesList = document.getElementById('docregStudioCustomThemesList');
    this.elStudioInputBorderColor = document.getElementById('studioInputBorderColor');
    this.elStudioLabelBorderColor = document.getElementById('studioLabelBorderColor');
    this.elStudioInputHeaderBg = document.getElementById('studioInputHeaderBg');
    this.elBtnStudioClearHeaderBg = document.getElementById('docregBtnStudioClearHeaderBg');
    this.elStudioInputTableHeaderBg = document.getElementById('studioInputTableHeaderBg');
    this.elStudioInputTableHeaderText = document.getElementById('studioInputTableHeaderText');
    this.elStudioSliderRowHeight = document.getElementById('studioSliderRowHeight');
    this.elStudioInputRowHeightMm = document.getElementById('studioInputRowHeightMm');
    this.elStudioLabelRowHeight = document.getElementById('studioLabelRowHeight');
    this.elStudioSliderTableFont = document.getElementById('studioSliderTableFont');
    this.elStudioInputTableFontPx = document.getElementById('studioInputTableFontPx');
    this.elStudioLabelTableFont = document.getElementById('studioLabelTableFont');
    this.elStudioSelectBorderStyle = document.getElementById('studioSelectBorderStyle');
    this.elStudioSelectTableStyle = document.getElementById('studioSelectTableStyle');
    this.elStudioSelectFontFamily = document.getElementById('studioSelectFontFamily');
    this.elStudioSelectPhotoPosition = document.getElementById('studioSelectPhotoPosition');
    this.elStudioLeftSettingsPane = document.getElementById('docregStudioLeftSettingsPane');
    this.elStudioSelectedElBadge = document.getElementById('studioSelectedElBadge');
    this.elStudioFieldStyleTargetTabs = document.getElementById('studioFieldStyleTargetTabs');
    this.elStudioBtnTargetLabelStyle = document.getElementById('studioBtnTargetLabelStyle');
    this.elStudioBtnTargetValueStyle = document.getElementById('studioBtnTargetValueStyle');
    this.elStudioFieldRenameRow = document.getElementById('studioFieldRenameRow');
    this.elStudioElRenameInput = document.getElementById('studioElRenameInput');
    this.elStudioBtnDeleteField = document.getElementById('studioBtnDeleteField');
    this.elStudioElFontSize = document.getElementById('studioElFontSize');
    this.elStudioElWidthMm = document.getElementById('studioElWidthMm');
    this.elStudioElColor = document.getElementById('studioElColor');
    this.elStudioElPosX = document.getElementById('studioElPosX');
    this.elStudioElPosY = document.getElementById('studioElPosY');
    this.elStudioElBtnBold = document.getElementById('studioElBtnBold');
    this.elStudioElBtnItalic = document.getElementById('studioElBtnItalic');
    this.elStudioElBtnUnderline = document.getElementById('studioElBtnUnderline');
    this.studioAlignBtns = document.querySelectorAll('.studio-el-align-btn');
    this.elStudioFieldsChecklist = document.getElementById('docregStudioFieldsChecklist');
    this.elStudioClerkNameInput = document.getElementById('studioClerkNameInput');
    this.elStudioClerkSubInput = document.getElementById('studioClerkSubInput');
    this.elBtnStudioZoomOut = document.getElementById('docregBtnStudioZoomOut');
    this.elStudioZoomLabel = document.getElementById('docregStudioZoomLabel');
    this.elBtnStudioZoomIn = document.getElementById('docregBtnStudioZoomIn');
    this.elBtnStudioZoomFit = document.getElementById('docregBtnStudioZoomFit');
    this.elStudioCanvasStage = document.getElementById('docregStudioCanvasStage');
    this.elStudioCanvasWrapper = document.getElementById('docregStudioCanvasWrapper');
    this.elStudioA4Page = document.getElementById('docregStudioA4Page');
    this.chkShowUnderline = document.getElementById('chkShowUnderline');
    this.underlineRadios = document.querySelectorAll('input[name="underlineStyleRadio"]');
    this.elPhotoPositionSelect = document.getElementById('docregPhotoPositionSelect');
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
    // Top Ribbon Student Dropdown & Prev/Next Change
    this.elStudentDropdownSelect?.addEventListener('change', (e) => {
      if (e.target.value) {
        this._selectStudent(e.target.value);
      }
    });

    this.elBtnPrevStudent?.addEventListener('click', () => this._navigateStudent(-1));
    this.elBtnNextStudent?.addEventListener('click', () => this._navigateStudent(1));

    this.elActiveStudentPill?.addEventListener('click', () => {
      this._openMasterSettingsModal('docregPanelStudents');
    });

    this.elBtnOpenSavePresetModal?.addEventListener('click', () => this._openSavePresetModal());
    this.elBtnMenuSaveAsPreset?.addEventListener('click', () => {
      this.elPresetFloatingMenu?.classList.add('hidden');
      this._openSavePresetModal();
    });

    this.elBtnCloseSavePresetTop?.addEventListener('click', () => this._closeSavePresetModal());
    this.elBtnCancelSavePreset?.addEventListener('click', () => this._closeSavePresetModal());
    this.elBtnConfirmSavePreset?.addEventListener('click', () => this._confirmSavePreset());
    this.elSavePresetNameInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._confirmSavePreset();
      }
    });

    this.elBtnDeleteActiveReceipt?.addEventListener('click', () => this._openDeleteReceiptModal());
    this.elBtnCloseDeleteReceiptTop?.addEventListener('click', () => this._closeDeleteReceiptModal());
    this.elBtnCancelDeleteReceipt?.addEventListener('click', () => this._closeDeleteReceiptModal());
    this.elBtnConfirmDeleteReceipt?.addEventListener('click', () => this._confirmDeleteReceipt());

    this.elInputSchoolNo?.addEventListener('input', (e) => {
      this.engine.setSchoolNo(e.target.value);
      this._renderLiveReceiptPreview();
    });

    this.elInputAcademicYear?.addEventListener('input', (e) => {
      this.engine.setAcademicYear(e.target.value);
      this._renderLiveReceiptPreview();
    });

    this.elBtnPresetDropdown?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.elPresetFloatingMenu?.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!this.elPresetFloatingMenu?.contains(e.target) && !this.elBtnPresetDropdown?.contains(e.target)) {
        this.elPresetFloatingMenu?.classList.add('hidden');
      }
    });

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

    // Layout Switcher
    this.elBtnLayoutSingle?.addEventListener('click', () => {
      this.engine.saveSettings({ layoutMode: 'single' });
      this._updateLayoutButtons();
      this._renderLiveReceiptPreview();
    });

    this.elBtnLayoutDual?.addEventListener('click', () => {
      this.engine.saveSettings({ layoutMode: 'dual' });
      this._updateLayoutButtons();
      this._renderLiveReceiptPreview();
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

    // Ctrl + Mouse Wheel smooth zoom on Main A4 Live Preview
    this.elPreviewViewport?.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        this.isFitZoomMode = false;
        const delta = e.deltaY < 0 ? 0.06 : -0.06;
        this._setZoom(this.currentZoom + delta);
      }
    }, { passive: false });

    // Ctrl + Mouse Wheel smooth zoom & Preview Toolbar on Visual A4 Layout Studio
    this.elStudioCanvasStage?.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.06 : -0.06;
        this._setStudioZoom((this.studioZoom || 0.72) + delta);
      }
    }, { passive: false });

    this.elBtnStudioZoomOut?.addEventListener('click', () => this._setStudioZoom((this.studioZoom || 0.72) - 0.08));
    this.elBtnStudioZoomIn?.addEventListener('click', () => this._setStudioZoom((this.studioZoom || 0.72) + 0.08));
    this.elBtnStudioZoomFit?.addEventListener('click', () => this._fitStudioCanvasZoom());

    // Exclusive Auto-Collapse Accordions in 2-Column Left Settings Panel (Minimize/Maximize)
    this.elStudioLeftSettingsPane?.querySelectorAll('.docreg-studio-acc-header').forEach(hdr => {
      hdr.addEventListener('click', () => {
        const item = hdr.closest('.docreg-studio-acc-item');
        const sec = item?.dataset.studioSec;
        if (!sec) return;
        const alreadyOpen = item.classList.contains('is-open');
        this._setStudioActiveAccordion(alreadyOpen ? null : sec);
      });
    });

    window.addEventListener('resize', () => {
      if (this.isFitZoomMode) this._applyAutoResponsiveZoom();
    });

    if (typeof ResizeObserver !== 'undefined' && this.elPreviewViewport) {
      this._viewportObserver = new ResizeObserver(() => {
        if (this.isFitZoomMode) this._applyAutoResponsiveZoom();
      });
      this._viewportObserver.observe(this.elPreviewViewport);
    }

    // Left Sidebar Controls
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
      this._openEditStudentModal(student.id);
    });

    this.elSidebarSearchInput?.addEventListener('input', (e) => {
      this.sidebarSearchQuery = e.target.value || '';
      if (this.sidebarSearchQuery.trim()) this.elBtnSidebarClearSearch?.classList.remove('hidden');
      else this.elBtnSidebarClearSearch?.classList.add('hidden');
      this._renderLeftSidebar();
    });

    this.elBtnSidebarClearSearch?.addEventListener('click', () => {
      this.sidebarSearchQuery = '';
      if (this.elSidebarSearchInput) this.elSidebarSearchInput.value = '';
      this.elBtnSidebarClearSearch?.classList.add('hidden');
      this._renderLeftSidebar();
      this.elSidebarSearchInput?.focus();
    });

    this.elSidebarYearFilters?.addEventListener('click', (e) => {
      const pill = e.target.closest('.docreg-year-pill');
      if (!pill) return;
      this.sidebarYearFilter = pill.dataset.year || 'all';
      this._renderLeftSidebar();
    });

    this.elSidebarStudentList?.addEventListener('change', (e) => {
      const chk = e.target.closest('.docreg-student-checkbox');
      if (!chk) return;
      const studentId = chk.dataset.id;
      if (!studentId) return;
      if (chk.checked) this.selectedStudentIds.add(studentId);
      else this.selectedStudentIds.delete(studentId);
      this._syncSelectionControls();
    });

    this.elSidebarStudentList?.addEventListener('click', (e) => {
      if (e.target.closest('.docreg-checkbox-wrap') || e.target.closest('.docreg-student-checkbox')) {
        return;
      }
      const rowBtn = e.target.closest('.docreg-sidebar-row');
      if (!rowBtn) return;
      const studentId = rowBtn.dataset.id;
      if (!studentId || studentId === this.engine.activeStudentId) return;
      this._selectStudent(studentId);
    });

    this.elChkSelectAllVisible?.addEventListener('change', (e) => {
      const filtered = this._getFilteredSidebarStudents();
    this._updateNavPositionControls(filtered);
      if (e.target.checked) {
        filtered.forEach(s => this.selectedStudentIds.add(s.id));
      } else {
        filtered.forEach(s => this.selectedStudentIds.delete(s.id));
      }
      this._renderLeftSidebar();
    });

    this.elBtnSelectGenerated?.addEventListener('click', () => {
      const filtered = this._getFilteredSidebarStudents();
    this._updateNavPositionControls(filtered);
      filtered.forEach(s => this.selectedStudentIds.delete(s.id));
      let matched = 0;
      filtered.forEach(s => {
        const st = this.engine.getStudentReceiptStatus(s.id, this.engine.activePreset);
        if (st.isGenerated) {
          this.selectedStudentIds.add(s.id);
          matched++;
        }
      });
      this._renderLeftSidebar();
      toast.info(`Selected ${matched} generated student receipt(s) in current filter.`);
    });

    this.elBtnGeneratePending?.addEventListener('click', () => {
      const filtered = this._getFilteredSidebarStudents();
      this._updateNavPositionControls(filtered);
      filtered.forEach(s => this.selectedStudentIds.delete(s.id));
      let matched = 0;
      filtered.forEach(s => {
        const st = this.engine.getStudentReceiptStatus(s.id, this.engine.activePreset);
        if (!st.isGenerated) {
          this.selectedStudentIds.add(s.id);
          matched++;
        }
      });
      this._renderLeftSidebar();
      if (matched > 0) {
        toast.info(`Selected ${matched} pending student(s) in current filter.`);
      } else {
        toast.info('All students in the current filter already have generated receipts.');
      }
    });

    // Sub-Header Settings & Unlock Layout Toggle (Opens directly to Visual A4 Layout Studio — Single Gate Architecture)
    this.elBtnOpenMasterSettings?.addEventListener('click', () => this._openMasterSettingsModal('docregPanelDesigner'));
    this.elBtnCloseMasterSettingsModalTop?.addEventListener('click', () => this._closeMasterSettingsModal());
    this.elBtnCloseMasterSettingsModalFooter?.addEventListener('click', () => this._closeMasterSettingsModal());

    this.elBtnToggleUnlockLayout?.addEventListener('click', () => {
      const currentlyUnlocked = Boolean(this.engine.settings.canvasTemplate?.unlocked);
      this._setCanvasUnlockedState(!currentlyUnlocked);
    });

    // Master Settings Modal Navigation Tabs (4 Tabs)
    this.masterTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.id.replace('docregTabBtn', 'docregPanel');
        this._switchMasterTab(targetId);
      });
    });

    // Tab 1: Custom Columns Add
    this.elBtnAddCustomCol?.addEventListener('click', () => this._handleAddCustomColumn());
    this.elCustomColInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._handleAddCustomColumn();
      }
    });

    // Tab 1: Student List Actions
    this.elBtnAddStudentRow?.addEventListener('click', () => {
      const student = this.engine.addStudent({
        name: 'NEW CANDIDATE',
        course: 'GNM Nursing',
        category: 'OPEN'
      });
      this.engine.setActiveStudent(student.id);
      this._renderAll();
      this._openEditStudentModal(student.id);
    });

    // Tab 1: Exclusive Sub-Views (Home | Quick Paste | Recycle Bin)
    this.elBtnRosterViewHome?.addEventListener('click', () => this._setRosterSubView('home'));
    this.elBtnToggleQuickPaste?.addEventListener('click', () => this._setRosterSubView('quickPaste'));
    this.elBtnCloseQuickPasteDrawer?.addEventListener('click', () => this._setRosterSubView('home'));

    this.elBtnProcessDrawerPaste?.addEventListener('click', () => {
      const text = this.elQuickPasteDrawerTextarea?.value || '';
      if (!text.trim()) {
        toast.warning('Please paste student names first');
        return;
      }
      const count = this.engine.parseQuickPasteNames(text, 'ST', 'GNM Nursing');
      this.elQuickPasteDrawerTextarea.value = '';
      this._setRosterSubView('home');
      this._renderAll();
      toast.success(`Added ${count} students to Student List!`);
    });

    // Tab 1: Mini Recycle Bin + Row Lock/Unlock + Prominent Scroll Controls
    this.elBtnToggleRecycleBin?.addEventListener('click', () => {
      this._setRosterSubView('recycleBin');
      this._renderRecycleBin();
    });
    this.elBtnCloseRecycleBinDrawer?.addEventListener('click', () => {
      this._setRosterSubView('home');
    });
    this.elBtnEmptyRecycleBin?.addEventListener('click', () => {
      this.engine.emptyRecycleBin();
      this._renderRecycleBin();
      toast.info('Recycle Bin permanently emptied.');
    });
    this.elBtnRosterLockAll?.addEventListener('click', () => {
      this.unlockedStudentRows.clear();
      this._renderSpreadsheetRoster();
      toast.info('All Student List rows locked 🔒');
    });
    this.elBtnRosterScrollLeft?.addEventListener('click', () => {
      this.elSpreadsheetScrollContainer?.scrollBy({ left: -340, behavior: 'smooth' });
    });
    this.elBtnRosterScrollRight?.addEventListener('click', () => {
      this.elSpreadsheetScrollContainer?.scrollBy({ left: 340, behavior: 'smooth' });
    });

    // Photo Picker Handler (supports both Spreadsheet Grid & Edit Student Sub-Modal)
    this.elHiddenRosterPhotoInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      this._compressPhoto(file, (dataUrl) => {
        if (this.editingStudentId && this.elEditStudentModal && !this.elEditStudentModal.classList.contains('hidden')) {
          this.editingStudentTempPhoto = dataUrl;
          this._renderEditModalPhotoPreview(dataUrl);
          toast.info('Photo ready — click Save Student Details to apply');
        } else if (this.activePhotoUploadStudentId) {
          this.engine.updateStudentPhoto(this.activePhotoUploadStudentId, dataUrl);
          this._renderAll();
          toast.success('Student photo updated!');
        }
      });
      e.target.value = '';
    });

    // 1. Default Template Excel (.xlsx) Export (Current active columns + all Custom Columns)
    this.elBtnDownloadDefaultTemplate?.addEventListener('click', async () => {
      try {
        const res = await this.engine.generateTemplateXlsxBytes();
        const fileName = `DocMitra_Default_Template_${this.engine.academicYear || '2026-27'}.xlsx`;
        const saveRes = await this._saveBinaryFileWithDialog(
          res.bytes,
          fileName,
          'xlsx',
          'Excel Workbook (*.xlsx)',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        if (saveRes.cancelled) return;
        toast.success(`Default Excel Template saved (${res.headers.length} columns incl. ${res.customColumnsCount} custom)!`);
      } catch (err) {
        console.error('[DocRegister] Default Excel template export failed:', err);
        toast.error(`Failed to export Default Excel Template: ${err.message}`);
      }
    });

    // 2. Full Multi-Sheet Year-Wise Student Data Export (.xlsx)
    this.elBtnExportYearWiseExcel?.addEventListener('click', async () => {
      try {
        const res = await this.engine.exportRosterToXlsxBytes();
        const fileName = `DocMitra_Students_YearWise_${this.engine.academicYear || '2026-27'}.xlsx`;
        const saveRes = await this._saveBinaryFileWithDialog(
          res.bytes,
          fileName,
          'xlsx',
          'Excel Workbook (*.xlsx)',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        if (saveRes.cancelled) return;
        toast.success(`Exported ${res.totalStudents} students across ${res.sheetNames.length} year sheet(s): ${res.sheetNames.join(', ')}`);
      } catch (err) {
        console.error('[DocRegister] Year-wise Excel export failed:', err);
        toast.error(`Failed to export Excel data: ${err.message}`);
      }
    });

    this.elBtnTriggerRosterCsvImport?.addEventListener('click', () => this.elFileInputRosterCsv?.click());

    // 3. Smart Real Excel (.xlsx) & CSV Roster Import (Reads ALL sheets + custom columns + smart upsert)
    this.elFileInputRosterCsv?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const isXlsx = /\.xlsx?$/i.test(file.name);
        let parsedStudents = [];
        let sheetCount = 1;

        if (isXlsx) {
          const buf = await file.arrayBuffer();
          const xlsxRes = await this.engine.parseXlsxData(buf);
          parsedStudents = xlsxRes.students || [];
          sheetCount = xlsxRes.sheetNames?.length || 1;
        } else {
          const text = await file.text();
          parsedStudents = this.engine.parseCsvData(text);
        }

        if (parsedStudents.length === 0) {
          toast.error('No valid student rows found in the selected Excel / CSV file.');
          e.target.value = '';
          return;
        }

        const stats = this.engine.importStudentsDetailed(parsedStudents);
        this._renderAll();
        const sheetNote = isXlsx ? ` across ${sheetCount} sheet(s)` : '';
        toast.success(`Excel/CSV Import complete${sheetNote}: ${stats.addedCount} added, ${stats.updatedCount} updated.`);
      } catch (err) {
        console.error('[DocRegister] Excel/CSV import failed:', err);
        toast.error(`Failed to import file: ${err.message}`);
      }
      e.target.value = '';
    });

    // Edit Student Sub-Modal Actions
    this.elBtnCloseEditStudentModalTop?.addEventListener('click', () => this._closeEditStudentModal());
    this.elBtnCancelEditStudent?.addEventListener('click', () => this._closeEditStudentModal());
    this.elBtnSaveEditStudent?.addEventListener('click', () => this._saveEditStudentModal(false));
    this.elBtnEditStudentPrev?.addEventListener('click', () => this._navigateEditStudentModal(-1));
    this.elBtnEditStudentNext?.addEventListener('click', () => this._navigateEditStudentModal(1));
    this.elBtnEditStudentUploadPhoto?.addEventListener('click', () => this.elHiddenRosterPhotoInput?.click());

    // Stage Sub-Header: Date Column ON / OFF Toggle
    this.elBtnToggleDateColumn?.addEventListener('click', () => {
      const nextShow = this.engine.settings.showDateColumn === false;
      this.engine.saveSettings({ showDateColumn: nextShow });
      this._renderDateColumnToggleButton();
      this._renderLiveReceiptPreview();
      toast.info(nextShow ? 'Date Column ON (Shows Date & auto-stamps today on OK ✓)' : 'Date Column OFF (Hidden on Receipt & Print)');
    });

    // Stage Sub-Header: Student Copy & College Copy Checkboxes
    const bindCopyToggle = (el, key) => {
      el?.addEventListener('change', (e) => {
        const cur = { ...(this.engine.settings.copyOptions || DEFAULT_SETTINGS.copyOptions) };
        cur[key] = e.target.checked;
        this.engine.saveSettings({ copyOptions: cur });
        this._renderCopyTogglesState();
        this._renderTab3LivePreviews();
        this._renderLiveReceiptPreview();
      });
    };
    bindCopyToggle(this.elChkStudentCopy, 'studentCopyEnabled');
    bindCopyToggle(this.elChkCollegeCopy, 'collegeCopyEnabled');
    this.elBtnEditStudentClearPhoto?.addEventListener('click', () => {
      this.editingStudentTempPhoto = '';
      this._renderEditModalPhotoPreview('');
    });
    this.elBtnEditStudentDeleteReceipt?.addEventListener('click', () => {
      const sid = this.editingStudentId;
      this._closeEditStudentModal();
      if (sid) this._openDeleteReceiptModal(sid);
    });

    // Tab 2: Master Document Registry (Home), Presets Manager & Unified Add/Edit Doc Modal
    this.elBtnTab2Home?.addEventListener('click', () => this._setTab2SubView('home'));
    this.elBtnTab2Presets?.addEventListener('click', () => this._setTab2SubView('presets'));
    this.elBtnOpenAddDocModal?.addEventListener('click', () => {
      this._openDocEditorModal('add', { targetPreset: this.masterEditPresetName || this.engine.activePreset });
    });
    this.elBtnDocModalClose?.addEventListener('click', () => this._closeDocEditorModal());
    this.elBtnDocModalCancel?.addEventListener('click', () => this._closeDocEditorModal());
    this.elDocEditorForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      this._saveDocEditorModal();
    });

    const addGlobalMasterDoc = () => {
      const title = (this.elGlobalNewMasterDocInput?.value || '').trim();
      if (!title) {
        toast.warning('Enter a document title (e.g. ANTI-RAGGING AFFIDAVIT)');
        this.elGlobalNewMasterDocInput?.focus();
        return;
      }
      const badge = this.elGlobalNewMasterBadgeSelect?.value || '';
      this.engine.addMasterDocumentGlobal(title, badge);
      if (this.elGlobalNewMasterDocInput) this.elGlobalNewMasterDocInput.value = '';
      this._renderMasterDocList();
      this._renderLiveReceiptPreview();
      toast.success(`Added "${title.toUpperCase()}" to Master Registry!`);
    };
    this.elBtnGlobalAddMasterDoc?.addEventListener('click', addGlobalMasterDoc);
    this.elGlobalNewMasterDocInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addGlobalMasterDoc();
      }
    });

    this.elBtnAddMasterDocFromPool?.addEventListener('click', () => {
      const targetPreset = this.masterEditPresetName || this.engine.activePreset;
      const chosen = (this.elMasterPickFromPoolSelect?.value || '').trim();
      if (!chosen) return;
      const ok = this.engine.addDocumentToPreset(targetPreset, chosen);
      this._renderPresetsDropdown();
      this._renderMasterDocList();
      this._renderLiveReceiptPreview();
      if (ok) toast.success(`Added "${chosen}" to ${targetPreset}`);
      else toast.info(`"${chosen}" is already inside ${targetPreset}`);
    });

    this.elMasterPresetSelect?.addEventListener('change', (e) => {
      this.masterEditPresetName = e.target.value;
      this.editingMasterDocIdx = null;
      this._renderMasterDocList();
    });

    this.elBtnMasterSetDefaultPreset?.addEventListener('click', () => {
      const targetPreset = this.masterEditPresetName || this.engine.activePreset;
      if (this.engine.setDefaultPreset(targetPreset)) {
        this._renderPresetsDropdown();
        this._renderMasterDocList();
        toast.success(`Set "${targetPreset}" as Default Template for new students!`);
      }
    });

    this.elBtnMasterNewPreset?.addEventListener('click', () => {
      this._openSavePresetModal('');
    });

    this.elBtnMasterSaveCurrentTable?.addEventListener('click', () => {
      const targetPreset = this.masterEditPresetName || this.engine.activePreset;
      const student = this.engine.getActiveStudent();
      const receipt = student ? this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset) : null;
      const docs = receipt?.documents || [];
      this.engine.saveTableAsPreset(targetPreset, docs, false);
      this._renderAll();
      toast.success(`Saved active table (${docs.length} docs) into preset "${targetPreset}"!`);
    });

    this.elBtnMasterDeletePreset?.addEventListener('click', () => {
      const keys = Object.keys(this.engine.presets || {});
      if (keys.length <= 1) {
        toast.warning('Cannot delete the last remaining preset.');
        return;
      }
      const targetPreset = this.masterEditPresetName || this.engine.activePreset;
      if (this.engine.deletePreset(targetPreset)) {
        this.masterEditPresetName = this.engine.activePreset;
        this._renderAll();
        toast.info(`Deleted preset "${targetPreset}"`);
      }
    });

    this.elBtnAddMasterDoc?.addEventListener('click', () => this._handleAddMasterDoc());
    this.elMasterNewDocInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._handleAddMasterDoc();
      }
    });

    // Tab 3 Section A: Logo, Badge & Header (Live Preview + Studio Canvas Sync)
    this.elBtnMasterUploadLogo?.addEventListener('click', () => this.elHiddenLogoInput?.click());
    this.elHiddenLogoInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      this._compressPhoto(file, (dataUrl) => {
        this.engine.saveSettings({ logoDataUrl: dataUrl });
        this._renderLogoPreviews();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
        toast.success('College logo uploaded!');
      });
      e.target.value = '';
    });

    this.elBtnMasterRemoveLogo?.addEventListener('click', () => {
      this.engine.saveSettings({ logoDataUrl: '' });
      this._renderLogoPreviews();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
      toast.info('College logo removed');
    });

    const refreshAfterBadgeOrCopyChange = () => {
      this._renderCopyTogglesState();
      this._renderStudioCopyBadgesPreview();
      this._renderTab3LivePreviews();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    };

    const updateBadgeStyleProp = (patch) => {
      const cur = { ...(DEFAULT_SETTINGS.badgeStyle || {}), ...(this.engine.settings.badgeStyle || {}) };
      const next = { ...cur, ...patch };
      this.engine.saveSettings({
        badgeShape: next.shape || this.engine.settings.badgeShape || 'stamp',
        badgeStyle: next
      });
      refreshAfterBadgeOrCopyChange();
    };

    this.badgeShapeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const shape = btn.id.replace('badgeShape', '').toLowerCase();
        const defaultBorder = shape === 'stamp' ? 'dashed' : 'solid';
        updateBadgeStyleProp({ shape, borderStyle: defaultBorder });
        this._renderHeaderAndFooterTab();
      });
    });

    this.elStudioBadgeBorderStyle?.addEventListener('change', (e) => {
      updateBadgeStyleProp({ borderStyle: e.target.value || 'dashed' });
    });

    this.elStudioBadgeNumSize?.addEventListener('input', (e) => {
      const sz = parseFloat(e.target.value);
      if (!Number.isNaN(sz)) updateBadgeStyleProp({ numberFontSize: Math.max(9, Math.min(28, sz)) });
    });

    this.elStudioBadgeLblColor?.addEventListener('input', (e) => {
      updateBadgeStyleProp({ labelColor: e.target.value });
    });

    this.elStudioBadgeNumColor?.addEventListener('input', (e) => {
      updateBadgeStyleProp({ numberColor: e.target.value });
    });

    this.elStudioBadgeBorderColor?.addEventListener('input', (e) => {
      updateBadgeStyleProp({ borderColor: e.target.value });
    });

    this.elMasterBadgeLabel?.addEventListener('input', (e) => {
      this.engine.saveSettings({ badgeLabel: e.target.value.trim().toUpperCase() });
      refreshAfterBadgeOrCopyChange();
    });

    this.elBadgeValueSourceSelect?.addEventListener('change', (e) => {
      this.engine.saveSettings({ badgeValueSource: e.target.value || 'rollNo' });
      refreshAfterBadgeOrCopyChange();
      toast.success('Top-Right Badge source updated!');
    });

    const updateCopyOptionProp = (key, val) => {
      const cur = { ...(this.engine.settings.copyOptions || DEFAULT_SETTINGS.copyOptions) };
      cur[key] = val;
      this.engine.saveSettings({ copyOptions: cur });
      refreshAfterBadgeOrCopyChange();
    };

    const bindCopyLabelInput = (el, key, fallbackLabel) => {
      el?.addEventListener('input', (e) => {
        updateCopyOptionProp(key, e.target.value);
      });
      el?.addEventListener('blur', (e) => {
        if (!e.target.value.trim()) {
          e.target.value = fallbackLabel;
          updateCopyOptionProp(key, fallbackLabel);
        }
      });
    };
    bindCopyLabelInput(this.elInputStudentCopyLabel, 'studentCopyLabel', 'STUDENT COPY');
    bindCopyLabelInput(this.elInputCollegeCopyLabel, 'collegeCopyLabel', 'COLLEGE COPY');

    const bindCopyPropInput = (el, key, evt = 'input', transform = v => v) => {
      el?.addEventListener(evt, (e) => {
        updateCopyOptionProp(key, transform(e.target.value));
      });
    };
    const bindCopyStyleSelect = (el, prefix) => {
      el?.addEventListener('change', (e) => {
        const styleKind = e.target.value;
        const cur = { ...(this.engine.settings.copyOptions || DEFAULT_SETTINGS.copyOptions) };
        const defaultAccent = prefix === 'studentCopy' ? '#1d4ed8' : '#be123c';
        const defaultTint = prefix === 'studentCopy' ? '#eff6ff' : '#fff1f2';
        const borderCol = cur[`${prefix}Border`] || cur[`${prefix}Color`] || defaultAccent;
        const nextPatch = { [`${prefix}Style`]: styleKind };
        if (styleKind === 'solid') {
          nextPatch[`${prefix}Bg`] = borderCol === '#ffffff' ? defaultAccent : borderCol;
          nextPatch[`${prefix}Color`] = '#ffffff';
          nextPatch[`${prefix}Border`] = borderCol === '#ffffff' ? defaultAccent : borderCol;
        } else if (styleKind === 'stamp') {
          const inkCol = cur[`${prefix}Border`] && cur[`${prefix}Border`] !== '#ffffff' ? cur[`${prefix}Border`] : defaultAccent;
          nextPatch[`${prefix}Bg`] = '#ffffff';
          nextPatch[`${prefix}Color`] = inkCol;
          nextPatch[`${prefix}Border`] = inkCol;
        } else {
          const inkCol = cur[`${prefix}Border`] && cur[`${prefix}Border`] !== '#ffffff' ? cur[`${prefix}Border`] : defaultAccent;
          nextPatch[`${prefix}Bg`] = defaultTint;
          nextPatch[`${prefix}Color`] = inkCol;
          nextPatch[`${prefix}Border`] = inkCol;
        }
        this.engine.saveSettings({ copyOptions: { ...cur, ...nextPatch } });
        this._renderHeaderAndFooterTab();
        refreshAfterBadgeOrCopyChange();
      });
    };
    bindCopyPropInput(this.elStudioInputStudentCopyColor, 'studentCopyColor');
    bindCopyPropInput(this.elStudioInputStudentCopyBg, 'studentCopyBg');
    bindCopyPropInput(this.elStudioInputStudentCopyBorder, 'studentCopyBorder');
    bindCopyPropInput(this.elStudioInputCollegeCopyColor, 'collegeCopyColor');
    bindCopyPropInput(this.elStudioInputCollegeCopyBg, 'collegeCopyBg');
    bindCopyPropInput(this.elStudioInputCollegeCopyBorder, 'collegeCopyBorder');
    bindCopyStyleSelect(this.elStudioSelectStudentCopyStyle, 'studentCopy');
    bindCopyStyleSelect(this.elStudioSelectCollegeCopyStyle, 'collegeCopy');
    bindCopyPropInput(this.elStudioInputStudentCopySize, 'studentCopyFontSize', 'input', v => {
      const n = parseFloat(v);
      return Number.isNaN(n) ? 8.5 : Math.max(7, Math.min(15, n));
    });
    bindCopyPropInput(this.elStudioInputCollegeCopySize, 'collegeCopyFontSize', 'input', v => {
      const n = parseFloat(v);
      return Number.isNaN(n) ? 8.5 : Math.max(7, Math.min(15, n));
    });

    this.elBtnMasterAddHeaderLine?.addEventListener('click', () => {
      const lines = [...(this.engine.settings.headerLines || [])];
      const themeColor = this.engine.settings.sheetTheme?.textColor || this.engine.settings.sheetTheme?.accentColor || '#111827';
      lines.push({
        id: String(Date.now()),
        text: "NEW HEADER SUB-TITLE",
        size: 16,
        bold: false,
        italic: false,
        color: themeColor,
        enabled: true
      });
      this.engine.saveSettings({ headerLines: lines });
      this._renderHeaderLinesRepeater();
      this._renderTab3LivePreviews();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });

    const addCustomFromTab3 = () => {
      const label = (this.elTab3NewFieldInput?.value || '').trim();
      if (!label) {
        toast.warning('Enter a new column/field name (e.g. Blood Group)');
        this.elTab3NewFieldInput?.focus();
        return;
      }
      const col = this.engine.addCustomColumn(label);
      if (this.elTab3NewFieldInput) this.elTab3NewFieldInput.value = '';
      if (col?.key) {
        this.studioSelectedFieldElId = `field_${col.key}`;
        this.studioSelectedElId = this.studioSelectedFieldElId;
      }
      this._renderAll();
      this._renderHeaderAndFooterTab();
      this._renderStudioInspectorState();
      this._renderLayoutStudioCanvas();
      toast.success(col?.restoredBuiltIn
        ? `Restored "${col.label}" to both Student List & Receipt Fields!`
        : `Added "${col?.label}" to BOTH Student List & Receipt Fields!`);
    };
    this.elBtnTab3AddCustomField?.addEventListener('click', addCustomFromTab3);
    this.elTab3NewFieldInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCustomFromTab3();
      }
    });

    this.arrLinesBtns?.forEach(btn => {
      btn.addEventListener('click', () => {
        const count = parseInt(btn.dataset.lines, 10) === 2 ? 2 : 1;
        const colsMode = count === 2 ? '2-col' : '1-col';
        this.engine.setFieldArrangement({ linesCount: count });
        this.engine.syncFieldArrangementToCanvas(colsMode);
        this._renderHeaderAndFooterTab();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
        toast.info(`Switched metadata grid to ${count} Column${count > 1 ? 's' : ''} (Student Name alone on Line 1)`);
      });
    });

    // Tab 3 Section C: Editable Footer Inputs (Auto-Symmetric Left/Center/Right Positioning)
    const bindSigField = () => {
      const s = this.engine.settings;
      const signatures = {
        clerk: {
          ...s.signatures.clerk,
          enabled: this.chkFooterClerkEnabled?.checked ?? true,
          title: this.inputFooterClerkTitle?.value || 'Clerk / Receiver',
          label: this.inputFooterClerkTitle?.value || 'Clerk / Receiver',
          clerkName: this.inputFooterClerkName?.value || 'RAJESH PATIL',
          subtitle: this.inputFooterClerkSubtitle?.value ?? ''
        },
        student: {
          ...s.signatures.student,
          enabled: this.chkFooterStudentEnabled?.checked ?? true,
          title: this.inputFooterStudentTitle?.value || "Candidate's Signature",
          label: this.inputFooterStudentTitle?.value || "Candidate's Signature",
          autoSyncName: this.chkFooterStudentAutoName?.checked ?? true,
          subtitle: this.inputFooterStudentSubtitle?.value ?? ''
        },
        principal: {
          ...s.signatures.principal,
          enabled: this.chkFooterPrincipalEnabled?.checked ?? true,
          title: this.inputFooterPrincipalTitle?.value || 'PRINCIPAL',
          label: this.inputFooterPrincipalTitle?.value || 'PRINCIPAL',
          subtitle: this.inputFooterPrincipalSubtitle?.value ?? 'DR. S. K. DESHMUKH'
        }
      };
      const dateBlock = {
        enabled: this.chkFooterDateEnabled?.checked ?? true,
        label: this.inputFooterDateLabel?.value || 'DATE OF ADMISSION :'
      };
      const canvasEls = JSON.parse(JSON.stringify(s.canvasTemplate?.elements || DEFAULT_CANVAS_ELEMENTS));
      this.engine.syncSignatureFooterPositions(canvasEls, signatures);
      this.engine.saveSettings({
        signatures,
        dateBlock,
        canvasTemplate: {
          ...(s.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate),
          elements: canvasEls
        }
      });
      this._renderTab3LivePreviews();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    };

    [
      this.chkFooterClerkEnabled, this.inputFooterClerkTitle, this.inputFooterClerkName, this.inputFooterClerkSubtitle,
      this.chkFooterStudentEnabled, this.inputFooterStudentTitle, this.chkFooterStudentAutoName, this.inputFooterStudentSubtitle,
      this.chkFooterPrincipalEnabled, this.inputFooterPrincipalTitle, this.inputFooterPrincipalSubtitle,
      this.chkFooterDateEnabled, this.inputFooterDateLabel
    ].forEach(el => {
      if (!el) return;
      const evtName = (el.type === 'checkbox') ? 'change' : 'input';
      el.addEventListener(evtName, bindSigField);
    });

    // Tab 4: Element Designer & Page Fit Controls -> Launches Separate Dedicated Visual Layout Studio
    this.elBtnModalUnlockDesigner?.addEventListener('click', () => {
      this._openLayoutStudioModal();
    });

    this.elBtnModalSaveMasterTpl?.addEventListener('click', () => this._handleSaveMasterTemplate());
    this.elBtnCanvasSaveMaster?.addEventListener('click', () => this._handleSaveMasterTemplate());

    this.elBtnModalResetCanvas?.addEventListener('click', () => {
      this.engine.resetCanvasLayout();
      this._renderDesignerTab();
      this._renderLiveReceiptPreview();
      toast.info('Reset layout to Default Imperial Gold');
    });

    // Dedicated Visual Layout Studio Modal Bindings
    this.elBtnCloseLayoutStudio?.addEventListener('click', () => this._closeLayoutStudioModal(false));
    this.elBtnStudioLockAndApply?.addEventListener('click', () => this._lockAndApplyStudioLayout());
    this.elBtnStudioResetLayout?.addEventListener('click', () => {
      this.engine.resetCanvasLayout();
      this._renderLayoutStudioModal();
      this._renderLiveReceiptPreview();
      toast.info('Reset Studio layout to Default Imperial Gold');
    });
    this.elBtnStudioFit1Page?.addEventListener('click', () => {
      this._handleFit1Page();
      this._renderLayoutStudioModal();
    });
    this.elBtnStudioSaveCustomTpl?.addEventListener('click', () => {
      const name = (this.elStudioCustomTplName?.value || '').trim();
      if (!name) {
        toast.warning('Enter a Template Name (e.g. Royal Nursing Blue)');
        this.elStudioCustomTplName?.focus();
        return;
      }
      this.engine.saveMasterTemplate(name);
      if (this.elStudioCustomTplName) this.elStudioCustomTplName.value = '';
      this._renderLayoutStudioModal();
      this._renderDesignerTab();
      toast.success(`Saved Custom Layout Template "${name}"!`);
    });

    const updateThemeField = (patch) => {
      const nextTheme = { ...(this.engine.settings.sheetTheme || {}), sheetBg: '#ffffff', ...patch };
      this.engine.saveSettings({ sheetTheme: nextTheme });
      if (this.elStudioLabelBorderColor) this.elStudioLabelBorderColor.textContent = nextTheme.borderColor || '#111827';
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    };
    this.elStudioInputBorderColor?.addEventListener('input', (e) => updateThemeField({ id: 'custom-studio', borderColor: e.target.value }));
    this.elStudioInputHeaderBg?.addEventListener('input', (e) => updateThemeField({ id: 'custom-studio', headerBg: e.target.value }));
    this.elBtnStudioClearHeaderBg?.addEventListener('click', () => updateThemeField({ id: 'custom-studio', headerBg: 'transparent' }));
    this.elStudioInputTableHeaderBg?.addEventListener('input', (e) => updateThemeField({ id: 'custom-studio', tableHeaderBg: e.target.value }));
    this.elStudioInputTableHeaderText?.addEventListener('input', (e) => updateThemeField({ id: 'custom-studio', tableHeaderColor: e.target.value }));
    this.elStudioSelectBorderStyle?.addEventListener('change', (e) => updateThemeField({ id: 'custom-studio', borderStyle: e.target.value }));
    this.elStudioSelectFontFamily?.addEventListener('change', (e) => updateThemeField({ id: 'custom-studio', fontFamily: e.target.value }));
    const applyRowHeight = (rawVal) => {
      const val = Math.max(4.5, Math.min(14.0, parseFloat(rawVal) || 9.0));
      if (this.elStudioLabelRowHeight) this.elStudioLabelRowHeight.textContent = `${val.toFixed(1)}mm`;
      if (this.elStudioSliderRowHeight) this.elStudioSliderRowHeight.value = val;
      if (this.elStudioInputRowHeightMm) this.elStudioInputRowHeightMm.value = val.toFixed(1);
      this.engine.saveSettings({ rowHeight: val });
      this._renderLayoutStudioCanvas();
      this._applyTableStyleToSheet();
      this._renderLiveReceiptPreview();
    };
    this.elStudioSliderRowHeight?.addEventListener('input', (e) => applyRowHeight(e.target.value));
    this.elStudioInputRowHeightMm?.addEventListener('input', (e) => applyRowHeight(e.target.value));

    const applyTableFont = (rawVal) => {
      const val = Math.max(8.0, Math.min(16.0, parseFloat(rawVal) || 12.5));
      if (this.elStudioLabelTableFont) this.elStudioLabelTableFont.textContent = `${val}px`;
      if (this.elStudioSliderTableFont) this.elStudioSliderTableFont.value = val;
      if (this.elStudioInputTableFontPx) this.elStudioInputTableFontPx.value = val;
      this.engine.saveSettings({ tableFontSize: val });
      this._renderLayoutStudioCanvas();
      this._applyTableStyleToSheet();
      this._renderLiveReceiptPreview();
    };
    this.elStudioSliderTableFont?.addEventListener('input', (e) => applyTableFont(e.target.value));
    this.elStudioInputTableFontPx?.addEventListener('input', (e) => applyTableFont(e.target.value));
    this.elStudioSelectTableStyle?.addEventListener('change', (e) => {
      this.engine.saveSettings({ tableStyle: e.target.value });
      this._renderLayoutStudioCanvas();
      this._renderDesignerTab();
      this._renderLiveReceiptPreview();
    });
    this.elStudioSelectPhotoPosition?.addEventListener('change', (e) => {
      const pos = e.target.value;
      const visible = { ...(this.engine.settings.visibleReceiptFields || {}), photo: pos !== 'none' };
      const canvasEls = JSON.parse(JSON.stringify(this.engine.settings.canvasTemplate?.elements || DEFAULT_CANVAS_ELEMENTS));
      if (canvasEls.photo) {
        if (pos === 'left') canvasEls.photo.xMm = 12;
        else if (pos === 'right') canvasEls.photo.xMm = 176;
      }
      this.engine.saveSettings({
        photoPosition: pos,
        showPhoto: pos !== 'none',
        visibleReceiptFields: visible,
        canvasTemplate: { ...(this.engine.settings.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate), elements: canvasEls }
      });
      this._renderStudioSectionGeometryState();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });

    // Studio Inline Field Editor Card Controls (Single Source for Field Label vs Merged Value Styling)
    const getFieldTargetId = () => {
      if (this.studioSelectedFieldElId && this.studioSelectedFieldElId.startsWith('field_')) return this.studioSelectedFieldElId;
      if (this.studioSelectedElId && this.studioSelectedElId.startsWith('field_')) return this.studioSelectedElId;
      return 'field_name';
    };
    const applyStylePatchToSelectedField = (patch) => {
      const targetId = getFieldTargetId();
      this.engine.updateCanvasFieldStyle(targetId, this.studioFieldStyleTarget, patch);
    };

    this.elStudioBtnTargetLabelStyle?.addEventListener('click', () => {
      this.studioFieldStyleTarget = 'label';
      this._renderStudioInspectorState();
    });
    this.elStudioBtnTargetValueStyle?.addEventListener('click', () => {
      this.studioFieldStyleTarget = 'value';
      this._renderStudioInspectorState();
    });
    this.elStudioElRenameInput?.addEventListener('input', (e) => {
      const targetId = getFieldTargetId();
      const fieldKey = targetId.replace(/^field_/, '');
      const val = e.target.value;
      if (val.trim()) {
        this.engine.renameReceiptField(fieldKey, val.trim());
        this._renderLayoutStudioCanvas();
        this._renderSpreadsheetRoster();
        this._renderReceiptFieldToggles();
        this._renderLiveReceiptPreview();
      }
    });
    this.elStudioBtnDeleteField?.addEventListener('click', () => {
      const targetId = getFieldTargetId();
      const fieldKey = targetId.replace(/^field_/, '');
      if (this.engine.deleteReceiptField(fieldKey)) {
        this.studioSelectedFieldElId = 'field_name';
        this.studioSelectedElId = 'field_name';
        this._renderLayoutStudioModal();
        this._renderAll();
        toast.info('Removed field from Receipt & Student List cleanly.');
      }
    });

    this.elStudioElFontSize?.addEventListener('input', (e) => {
      applyStylePatchToSelectedField({ fontSize: parseFloat(e.target.value) || 11 });
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });
    this.elStudioElWidthMm?.addEventListener('input', (e) => {
      this.engine.updateCanvasElement(getFieldTargetId(), { wMm: Math.max(10, Math.min(200, parseFloat(e.target.value) || 60)) });
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });
    this.elStudioElColor?.addEventListener('input', (e) => {
      applyStylePatchToSelectedField({ color: e.target.value });
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });
    this.elStudioElPosX?.addEventListener('input', (e) => {
      this.engine.updateCanvasElement(getFieldTargetId(), { xMm: Math.max(0, Math.min(198, parseFloat(e.target.value) || 10)) });
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });
    this.elStudioElPosY?.addEventListener('input', (e) => {
      this.engine.updateCanvasElement(getFieldTargetId(), { yMm: Math.max(0, Math.min(285, parseFloat(e.target.value) || 10)) });
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });
    this.elStudioElBtnBold?.addEventListener('click', () => {
      const cur = this._getEffectiveInspectorStyle(getFieldTargetId());
      applyStylePatchToSelectedField({ bold: !cur.bold });
      this._renderStudioInspectorState();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });
    this.elStudioElBtnItalic?.addEventListener('click', () => {
      const cur = this._getEffectiveInspectorStyle(getFieldTargetId());
      applyStylePatchToSelectedField({ italic: !cur.italic });
      this._renderStudioInspectorState();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });
    this.elStudioElBtnUnderline?.addEventListener('click', () => {
      const cur = this._getEffectiveInspectorStyle(getFieldTargetId());
      applyStylePatchToSelectedField({ underline: !cur.underline });
      this._renderStudioInspectorState();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });
    this.studioAlignBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.engine.updateCanvasElement(getFieldTargetId(), { align: btn.dataset.align });
        this._renderStudioInspectorState();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });
    });

    // Studio Partition Inline Geometry & Style Bindings (Zero Separate Inspector!)
    const updateElGeo = (elId, patch) => {
      if (!elId) return;
      this.engine.updateCanvasElement(elId, patch);
      this._renderStudioSectionGeometryState();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    };
    this.studioHdrTargetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.studioHdrTargetId = btn.dataset.elId || 'collegeName';
        this.studioSelectedElId = this.studioHdrTargetId;
        this._renderStudioSectionGeometryState();
        this._renderLayoutStudioCanvas();
      });
    });
    this.elStudioHdrPosX?.addEventListener('input', (e) => updateElGeo(this.studioHdrTargetId || 'collegeName', { xMm: Math.max(0, Math.min(195, parseFloat(e.target.value) || 0)) }));
    this.elStudioHdrPosY?.addEventListener('input', (e) => updateElGeo(this.studioHdrTargetId || 'collegeName', { yMm: Math.max(0, Math.min(120, parseFloat(e.target.value) || 0)) }));
    this.elStudioHdrWidthMm?.addEventListener('input', (e) => updateElGeo(this.studioHdrTargetId || 'collegeName', { wMm: Math.max(20, Math.min(200, parseFloat(e.target.value) || 132)) }));
    this.elStudioHdrAlign?.addEventListener('change', (e) => updateElGeo(this.studioHdrTargetId || 'collegeName', { align: e.target.value || 'center' }));

    this.elStudioLogoPosX?.addEventListener('input', (e) => updateElGeo('logo', { xMm: Math.max(0, Math.min(190, parseFloat(e.target.value) || 0)) }));
    this.elStudioLogoPosY?.addEventListener('input', (e) => updateElGeo('logo', { yMm: Math.max(0, Math.min(120, parseFloat(e.target.value) || 0)) }));
    this.elStudioLogoWidthMm?.addEventListener('input', (e) => updateElGeo('logo', { wMm: Math.max(10, Math.min(60, parseFloat(e.target.value) || 24)) }));

    this.elStudioBadgePosX?.addEventListener('input', (e) => updateElGeo('badge', { xMm: Math.max(0, Math.min(195, parseFloat(e.target.value) || 0)) }));
    this.elStudioBadgePosY?.addEventListener('input', (e) => updateElGeo('badge', { yMm: Math.max(0, Math.min(120, parseFloat(e.target.value) || 0)) }));
    this.elStudioBadgeWidthMm?.addEventListener('input', (e) => updateElGeo('badge', { wMm: Math.max(12, Math.min(50, parseFloat(e.target.value) || 16)) }));

    this.elStudioPhotoPosX?.addEventListener('input', (e) => updateElGeo('photo', { xMm: Math.max(0, Math.min(195, parseFloat(e.target.value) || 0)) }));
    this.elStudioPhotoPosY?.addEventListener('input', (e) => updateElGeo('photo', { yMm: Math.max(0, Math.min(200, parseFloat(e.target.value) || 0)) }));
    this.elStudioPhotoWidthMm?.addEventListener('input', (e) => updateElGeo('photo', { wMm: Math.max(12, Math.min(50, parseFloat(e.target.value) || 24)) }));
    this.elStudioPhotoBorderColor?.addEventListener('input', (e) => updateThemeField({ id: 'custom-studio', photoBorderColor: e.target.value }));

    this.elStudioTablePosX?.addEventListener('input', (e) => updateElGeo('docTable', { xMm: Math.max(4, Math.min(60, parseFloat(e.target.value) || 12)) }));
    this.elStudioTablePosY?.addEventListener('input', (e) => updateElGeo('docTable', { yMm: Math.max(40, Math.min(150, parseFloat(e.target.value) || 66)) }));
    this.elStudioTableWidthMm?.addEventListener('input', (e) => updateElGeo('docTable', { wMm: Math.max(100, Math.min(200, parseFloat(e.target.value) || 186)) }));

    const getFtrId = () => this.elStudioFooterTargetSelect?.value || 'sigClerk';
    this.elStudioFooterTargetSelect?.addEventListener('change', () => {
      this.studioSelectedElId = getFtrId();
      this._renderStudioSectionGeometryState();
      this._renderLayoutStudioCanvas();
    });
    this.elStudioFtrFontSize?.addEventListener('input', (e) => updateElGeo(getFtrId(), { fontSize: Math.max(7, Math.min(20, parseFloat(e.target.value) || 11)) }));
    this.elStudioFtrColor?.addEventListener('input', (e) => updateElGeo(getFtrId(), { color: e.target.value }));
    this.elStudioFtrBtnBold?.addEventListener('click', () => {
      const id = getFtrId();
      const cur = this.engine.settings.canvasTemplate?.elements?.[id];
      updateElGeo(id, { bold: !cur?.bold });
    });
    this.elStudioFtrBtnItalic?.addEventListener('click', () => {
      const id = getFtrId();
      const cur = this.engine.settings.canvasTemplate?.elements?.[id];
      updateElGeo(id, { italic: !cur?.italic });
    });
    this.elStudioFtrPosX?.addEventListener('input', (e) => updateElGeo(getFtrId(), { xMm: Math.max(0, Math.min(195, parseFloat(e.target.value) || 14)) }));
    this.elStudioFtrPosY?.addEventListener('input', (e) => updateElGeo(getFtrId(), { yMm: Math.max(180, Math.min(288, parseFloat(e.target.value) || 248)) }));
    this.elStudioFtrWidthMm?.addEventListener('input', (e) => updateElGeo(getFtrId(), { wMm: Math.max(20, Math.min(190, parseFloat(e.target.value) || 52)) }));

    const syncStudioClerk = () => {
      const s = this.engine.settings;
      const signatures = {
        ...s.signatures,
        clerk: {
          ...(s.signatures?.clerk || {}),
          clerkName: this.elStudioClerkNameInput?.value || '',
          subtitle: this.elStudioClerkSubInput?.value ?? ''
        }
      };
      this.engine.saveSettings({ signatures });
      this._renderFooterControls();
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    };
    this.elStudioClerkNameInput?.addEventListener('input', syncStudioClerk);
    this.elStudioClerkSubInput?.addEventListener('input', syncStudioClerk);

    this.elBtnCanvasResetLayout?.addEventListener('click', () => {
      this.engine.resetCanvasLayout();
      this._renderCanvasToolbarState();
      this._renderLiveReceiptPreview();
      toast.info('Layout positions reset to default');
    });

    this.elMasterTemplateSelect?.addEventListener('change', (e) => {
      const tplName = e.target.value;
      this.engine.applyMasterTemplatePreset(tplName);
      this._renderAll();
      toast.success(`Applied template: ${tplName}`);
    });

    // Floating Word Style Toolbar Events
    this.elElFontSize?.addEventListener('input', (e) => {
      if (!this.selectedCanvasElementId) return;
      this.engine.updateCanvasElement(this.selectedCanvasElementId, { fontSize: parseFloat(e.target.value) || 11 });
      this._renderLiveReceiptPreview();
    });

    this.elElColor?.addEventListener('input', (e) => {
      if (!this.selectedCanvasElementId) return;
      this.engine.updateCanvasElement(this.selectedCanvasElementId, { color: e.target.value });
      this._renderLiveReceiptPreview();
    });

    this.elElBtnBold?.addEventListener('click', () => {
      if (!this.selectedCanvasElementId) return;
      const cur = this.engine.settings.canvasTemplate?.elements?.[this.selectedCanvasElementId];
      this.engine.updateCanvasElement(this.selectedCanvasElementId, { bold: !cur?.bold });
      this._renderCanvasToolbarState();
      this._renderLiveReceiptPreview();
    });

    this.elElBtnItalic?.addEventListener('click', () => {
      if (!this.selectedCanvasElementId) return;
      const cur = this.engine.settings.canvasTemplate?.elements?.[this.selectedCanvasElementId];
      this.engine.updateCanvasElement(this.selectedCanvasElementId, { italic: !cur?.italic });
      this._renderCanvasToolbarState();
      this._renderLiveReceiptPreview();
    });

    this.elAlignBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this.selectedCanvasElementId) return;
        this.engine.updateCanvasElement(this.selectedCanvasElementId, { align: btn.dataset.align });
        this._renderCanvasToolbarState();
        this._renderLiveReceiptPreview();
      });
    });

    this.elElWidthMm?.addEventListener('input', (e) => {
      if (!this.selectedCanvasElementId) return;
      const val = Math.max(10, Math.min(200, parseFloat(e.target.value) || 60));
      this.engine.updateCanvasElement(this.selectedCanvasElementId, { wMm: val });
      this._renderLiveReceiptPreview();
    });

    this.elBtnCanvasFit1Page?.addEventListener('click', () => this._handleFit1Page());
    this.elBtnModalFit1Page?.addEventListener('click', () => this._handleFit1Page());

    this.chkShowUnderline?.addEventListener('change', (e) => {
      this.engine.saveSettings({ showUnderline: e.target.checked });
      this._renderLayoutStudioCanvas();
      this._renderLiveReceiptPreview();
    });

    this.underlineRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        if (radio.checked) {
          this.engine.saveSettings({ underlineStyle: radio.value });
          this._renderLayoutStudioCanvas();
          this._renderLiveReceiptPreview();
        }
      });
    });

    this.elPhotoPositionSelect?.addEventListener('change', (e) => {
      const pos = e.target.value;
      const visible = { ...(this.engine.settings.visibleReceiptFields || {}), photo: pos !== 'none' };
      this.engine.saveSettings({ photoPosition: pos, showPhoto: pos !== 'none', visibleReceiptFields: visible });
      this._renderReceiptFieldToggles();
      this._renderLiveReceiptPreview();
    });

    this.modalTableStyleRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        if (radio.checked) {
          const style = radio.value;
          this.engine.saveSettings({ tableStyle: style });
          this._renderDesignerTab();
          this._renderLiveReceiptPreview();
        }
      });
    });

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

    // Hidden Date Picker Helper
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

    // Bottom Bar Actions
    this.elBtnSaveDraft?.addEventListener('click', () => {
      const student = this.engine.getActiveStudent();
      if (!student) return;
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      const saved = this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, true, true);
      this._renderAll();
      toast.success(`Receipt submitted for ${student.name} (Revision #${saved.revision})!`);
    });

    this.elBtnSaveAndPrint?.addEventListener('click', () => this._executeSaveAndPrint());
    this.elBtnPrintSelected?.addEventListener('click', () => this._executeBatchPrintSelected());

    // In-App 1:1 Print Preview Modal Controls (Back / Close / Print / Zoom / Escape / Native Close-Guard)
    this.elBtnPreviewBack?.addEventListener('click', () => this._closePrintPreviewModal());
    this.elBtnPreviewClose?.addEventListener('click', () => this._closePrintPreviewModal());
    this.elBtnPreviewTriggerPrint?.addEventListener('click', async () => {
      if (this._pendingPrintStudents?.length > 0) {
        await this._openSystemPrintForStudents(this._pendingPrintStudents);
      }
    });
    this.previewZoomBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const z = parseFloat(btn.dataset.zoom || '0.72') || 0.72;
        this._setPrintPreviewZoom(z);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.elPrintPreviewModal && !this.elPrintPreviewModal.classList.contains('hidden')) {
        e.preventDefault();
        this._closePrintPreviewModal();
      }
    });

    if (typeof window !== 'undefined' && window.__TAURI__?.event?.listen) {
      window.__TAURI__.event.listen('docreg-close-print-preview', () => {
        this._closePrintPreviewModal();
      }).catch(() => {});
    }

    // PDF Completion Modal Controls (Matches Compress PDF UX)
    this.elBtnCompletionOpenFolder?.addEventListener('click', () => {
      const folder = this.lastPdfCompletionInfo?.folderPath;
      const invoke = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
      if (folder && typeof invoke === 'function') {
        invoke('open_in_explorer', { path: folder }).catch(() => {});
      } else {
        toast.info(`Saved inside: ${folder || 'Downloads/DocMitra Receipts'}`);
      }
    });
    this.elBtnCompletionOpenFile?.addEventListener('click', () => {
      const filePath = this.lastPdfCompletionInfo?.primaryFilePath;
      const invoke = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
      if (filePath && typeof invoke === 'function') {
        invoke('open_file_external', { path: filePath }).catch(() => {});
      } else if (this.lastPdfCompletionInfo?.blobUrl) {
        window.open(this.lastPdfCompletionInfo.blobUrl, '_blank');
      }
    });
    this.elBtnCompletionDone?.addEventListener('click', () => this._closePdfCompletionModal());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.elPdfCompletionModal && !this.elPdfCompletionModal.classList.contains('hidden')) {
          e.preventDefault();
          this._closePdfCompletionModal();
          return;
        }
        if (this.elLayoutStudioModal && !this.elLayoutStudioModal.classList.contains('hidden')) {
          e.preventDefault();
          this._closeLayoutStudioModal(false);
          return;
        }
        if (this.elSavePresetModal && !this.elSavePresetModal.classList.contains('hidden')) {
          e.preventDefault();
          this._closeSavePresetModal();
          return;
        }
        if (this.elDeleteReceiptModal && !this.elDeleteReceiptModal.classList.contains('hidden')) {
          e.preventDefault();
          this._closeDeleteReceiptModal();
          return;
        }
      }

      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        const viewEl = document.getElementById('view-document-register');
        if (!viewEl || viewEl.classList.contains('hidden') || viewEl.offsetParent === null) return;
        const anyModalOpen = [
          this.elMasterSettingsModal,
          this.elEditStudentModal,
          this.elSavePresetModal,
          this.elDeleteReceiptModal,
          this.elLayoutStudioModal
        ].some(m => m && !m.classList.contains('hidden'));
        if (anyModalOpen) return;

        const ae = document.activeElement;
        if (ae && (ae.matches('input, textarea, select') || ae.isContentEditable)) return;

        e.preventDefault();
        this._navigateStudent(e.key === 'ArrowRight' ? 1 : -1);
      }
    });
  }

  // --- ACTION HANDLERS ---

  _selectStudent(studentId) {
    if (!studentId) return;
    this.engine.setActiveStudent(studentId);
    const savedRec = this.engine.getLatestGeneratedReceiptForStudent(studentId, this.engine.activePreset);
    if (savedRec && savedRec.presetName && this.engine.presets[savedRec.presetName]) {
      this.engine.setActivePreset(savedRec.presetName);
    }
    this._renderAll();
  }

  _navigateStudent(delta) {
    const visible = this._getFilteredSidebarStudents();
    if (!visible || visible.length === 0) return;
    const currentId = this.engine.activeStudentId;
    let idx = visible.findIndex(s => s.id === currentId);
    if (idx === -1) {
      idx = delta > 0 ? 0 : visible.length - 1;
    } else {
      const nextIdx = idx + delta;
      if (nextIdx < 0 || nextIdx >= visible.length) return;
      idx = nextIdx;
    }
    const target = visible[idx];
    if (target) {
      this._selectStudent(target.id);
      const row = this.elSidebarStudentList?.querySelector(`.docreg-sidebar-row[data-id="${target.id}"]`);
      row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  _updateNavPositionControls(filteredList = null) {
    const visible = filteredList || this._getFilteredSidebarStudents();
    const total = visible.length;
    const currentId = this.engine.activeStudentId;
    const idx = visible.findIndex(s => s.id === currentId);

    if (this.elNavPositionLabel) {
      this.elNavPositionLabel.textContent = total === 0
        ? '0/0'
        : `${idx === -1 ? '-' : idx + 1}/${total}`;
    }
    if (this.elBtnPrevStudent) {
      this.elBtnPrevStudent.disabled = total <= 1 || idx <= 0;
    }
    if (this.elBtnNextStudent) {
      this.elBtnNextStudent.disabled = total <= 1 || (idx !== -1 && idx >= total - 1);
    }
  }

  _openSavePresetModal(initialName = null) {
    const student = this.engine.getActiveStudent();
    const receipt = student ? this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset) : null;
    const docCount = receipt?.documents?.length || (this.engine.presets[this.engine.activePreset]?.length || 0);
    if (this.elSavePresetDocCount) this.elSavePresetDocCount.textContent = String(docCount);
    if (this.elSavePresetNameInput) {
      this.elSavePresetNameInput.value = initialName !== null ? initialName : '';
    }
    if (this.elChkSetAsDefaultTemplate) {
      this.elChkSetAsDefaultTemplate.checked = false;
    }
    this.elSavePresetModal?.classList.remove('hidden');
    requestAnimationFrame(() => this.elSavePresetNameInput?.focus());
  }

  _closeSavePresetModal() {
    this.elSavePresetModal?.classList.add('hidden');
  }

  _confirmSavePreset() {
    const rawName = (this.elSavePresetNameInput?.value || '').trim();
    if (!rawName) {
      toast.warning('Enter a Preset Name (e.g. ANM Document Student)');
      this.elSavePresetNameInput?.focus();
      return;
    }
    const setAsDefault = Boolean(this.elChkSetAsDefaultTemplate?.checked);
    const student = this.engine.getActiveStudent();
    const receipt = student ? this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset) : null;
    const docs = receipt?.documents || (this.engine.presets[this.engine.activePreset] || []);

    const res = this.engine.saveTableAsPreset(rawName, docs, setAsDefault);
    if (!res) return;

    this.masterEditPresetName = res.presetName;
    this._closeSavePresetModal();
    this._renderAll();
    toast.success(`Saved preset "${res.presetName}" (${res.docCount} docs)${setAsDefault ? ' & Set as Default Template ★' : ''}`);
  }

  _openDeleteReceiptModal(explicitStudentId = null) {
    const targetId = explicitStudentId || this.engine.getActiveStudent()?.id;
    const student = this.engine.students.find(s => s.id === targetId);
    if (!student) return;
    this.deleteReceiptTargetStudentId = student.id;
    const status = this.engine.getStudentReceiptStatus(student.id, this.engine.activePreset);
    if (!status.isGenerated) {
      toast.info(`${student.name} does not have a generated receipt yet.`);
      return;
    }
    const genDateStr = status.lastSaved ? formatDisplayDate(status.lastSaved.slice(0, 10)) : 'Today';
    const targetPreset = status.presetName || this.engine.activePreset;
    if (this.elDeleteReceiptMeta) {
      this.elDeleteReceiptMeta.textContent = `${student.name} • ${targetPreset} • Generated: ${genDateStr} (Rev #${status.revision || 0})`;
    }
    this.elDeleteReceiptModal?.classList.remove('hidden');
  }

  _closeDeleteReceiptModal() {
    this.deleteReceiptTargetStudentId = null;
    this.elDeleteReceiptModal?.classList.add('hidden');
  }

  _confirmDeleteReceipt() {
    const targetId = this.deleteReceiptTargetStudentId || this.engine.getActiveStudent()?.id;
    const student = this.engine.students.find(s => s.id === targetId);
    if (!student) return;
    const status = this.engine.getStudentReceiptStatus(student.id, this.engine.activePreset);
    const targetPreset = status.presetName || this.engine.activePreset;
    this.engine.moveReceiptToRecycleBin(student.id, targetPreset);
    this._closeDeleteReceiptModal();
    this._renderAll();
    toast.info(`Moved receipt for ${student.name} to Recycle Bin. Checklist reset to empty.`);
  }

  _setRosterSubView(viewName = 'home') {
    this.rosterSubView = viewName;
    if (this.elRosterHomeView) this.elRosterHomeView.classList.toggle('hidden', viewName !== 'home');
    if (this.elQuickPasteDrawer) this.elQuickPasteDrawer.classList.toggle('hidden', viewName !== 'quickPaste');
    if (this.elRecycleBinDrawer) this.elRecycleBinDrawer.classList.toggle('hidden', viewName !== 'recycleBin');

    if (this.elBtnRosterViewHome) {
      this.elBtnRosterViewHome.className = viewName === 'home'
        ? 'px-3.5 py-1.5 bg-slate-900 text-white border border-slate-800 rounded-lg text-[12px] font-bold flex items-center gap-1.5 cursor-pointer shadow-xs'
        : 'px-3.5 py-1.5 bg-surface text-on-surface hover:bg-surface-container-high border border-outline-variant/40 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer';
    }
    if (this.elBtnToggleQuickPaste) {
      this.elBtnToggleQuickPaste.className = viewName === 'quickPaste'
        ? 'px-3.5 py-1.5 bg-blue-600 text-white border border-blue-600 rounded-lg text-[12px] font-bold flex items-center gap-1.5 cursor-pointer shadow-xs'
        : 'px-3 py-1.5 bg-surface text-on-surface hover:bg-surface-container-high border border-outline-variant/40 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer';
    }
    if (this.elBtnToggleRecycleBin) {
      this.elBtnToggleRecycleBin.className = viewName === 'recycleBin'
        ? 'px-3 py-1.5 bg-rose-600 text-white border border-rose-600 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-xs'
        : 'px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer';
    }
  }

  _handleAddCustomColumn() {
    const label = this.elCustomColInput?.value.trim();
    if (!label) {
      toast.warning('Enter a custom column name (e.g. Blood Group)');
      this.elCustomColInput?.focus();
      return;
    }
    const col = this.engine.addCustomColumn(label);
    if (this.elCustomColInput) this.elCustomColInput.value = '';
    this._renderAll();
    toast.success(col?.restoredBuiltIn
      ? `Restored "${col.label}" to Student List & Receipt Fields!`
      : `Added column "${col?.label}" to BOTH Student List & Receipt Fields!`);
  }

  _handleAddMasterDoc() {
    const name = this.elMasterNewDocInput?.value.trim();
    if (!name) return;
    const targetPreset = this.masterEditPresetName || this.engine.activePreset;
    this.engine.addDocumentToPreset(targetPreset, name);
    if (this.elMasterNewDocInput) this.elMasterNewDocInput.value = '';
    this._renderPresetsDropdown();
    this._renderMasterDocList();
    this._renderLiveReceiptPreview();
    this._updateFooterTelemetry();
    toast.success(`Added "${name.toUpperCase()}" to ${targetPreset}`);
  }

  _handleFit1Page() {
    const student = this.engine.getActiveStudent();
    const receipt = this.engine.getOrCreateStudentReceipt(student?.id, this.engine.activePreset);
    const docCount = receipt?.documents?.length || 18;
    const fit = this.engine.calculate1PageFit(docCount);

    this.engine.saveSettings({
      rowHeight: fit.rowHeight,
      tableFontSize: fit.tableFontSize,
      signatureGap: fit.signatureGap
    });
    this._renderDesignerTab();
    this._applyTableStyleToSheet();
    this._renderLiveReceiptPreview();
    toast.success(`1-Page Fit applied! Rows: ${fit.rowHeight}mm, Font: ${fit.tableFontSize}px`);
  }

  _setCanvasUnlockedState(unlocked) {
    this.engine.setCanvasUnlocked(unlocked);
    this._renderCanvasToolbarState();
    this._renderLiveReceiptPreview();
    if (unlocked) {
      toast.info('Free-Style Layout Unlocked! Drag or click any element on A4 to style.');
    } else {
      toast.info('Layout Designer Locked.');
    }
  }

  _handleSaveMasterTemplate() {
    const activeName = this.engine.settings.canvasTemplate?.activeMasterTemplateName;
    const targetName = (!activeName || activeName === 'Deomogra Classic Flow') ? 'Custom Master Template' : activeName;
    this.engine.saveMasterTemplate(targetName);
    this._renderCanvasToolbarState();
    this._renderDesignerTab();
    this._renderLiveReceiptPreview();
    toast.success(`Saved & Applied Master Template "${targetName}" to all students!`);
  }

  // --- MASTER RENDERING PIPELINE ---

  _renderAll() {
    this._renderActiveStudentPill();
    this._renderStudentDropdown();
    this._renderLeftSidebar();
    this._renderPresetsDropdown();
    this._updateLayoutButtons();
    this._renderDateColumnToggleButton();
    this._renderCopyTogglesState();
    this._renderCustomColumnsPills();
    this._renderRecycleBin();
    this._renderSpreadsheetRoster();
    this._renderMasterDocList();
    this._renderHeaderAndFooterTab();
    this._renderDesignerTab();
    this._renderCanvasToolbarState();
    this._renderLiveReceiptPreview();
    this._updateFooterTelemetry();
  }

  _renderCopyTogglesState() {
    const opts = { ...DEFAULT_SETTINGS.copyOptions, ...(this.engine.settings.copyOptions || {}) };
    if (this.elChkStudentCopy) this.elChkStudentCopy.checked = Boolean(opts.studentCopyEnabled);
    if (this.elChkCollegeCopy) this.elChkCollegeCopy.checked = Boolean(opts.collegeCopyEnabled);
    if (this.elLblStudentCopyToggle) {
      this.elLblStudentCopyToggle.textContent = opts.studentCopyLabel || 'Student Copy';
    }
    if (this.elLblCollegeCopyToggle) {
      this.elLblCollegeCopyToggle.textContent = opts.collegeCopyLabel || 'College Copy';
    }
  }

  _renderDateColumnToggleButton() {
    const isOn = this.engine.settings.showDateColumn !== false;
    if (this.elToggleDateColLabel) {
      this.elToggleDateColLabel.textContent = isOn ? 'Date Col: ON' : 'Date Col: OFF';
    }
    if (this.elBtnToggleDateColumn) {
      this.elBtnToggleDateColumn.className = isOn
        ? 'px-2.5 py-0.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-[10.5px] font-extrabold flex items-center gap-1 cursor-pointer transition-all shrink-0 shadow-2xs'
        : 'px-2.5 py-0.5 rounded-xl border border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition-all shrink-0';
    }
  }

  _getInitials(name) {
    const parts = String(name || 'S').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'ST';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  _getFilteredSidebarStudents() {
    const allStudents = this.engine.students || [];
    const query = (this.sidebarSearchQuery || '').trim().toLowerCase();
    return allStudents.filter(s => {
      const matchesYear = this.sidebarYearFilter === 'all' || (s.year || '1st Year') === this.sidebarYearFilter;
      if (!matchesYear) return false;
      if (!query) return true;
      return (
        (s.name || '').toLowerCase().includes(query) ||
        (s.rollNo || '').toLowerCase().includes(query) ||
        (s.admissionNo || '').toLowerCase().includes(query)
      );
    });
  }

  _syncSelectionControls(filteredList = null) {
    const allStudents = this.engine.students || [];
    const validIds = new Set(allStudents.map(s => s.id));
    for (const id of Array.from(this.selectedStudentIds)) {
      if (!validIds.has(id)) this.selectedStudentIds.delete(id);
    }

    const filtered = filteredList || this._getFilteredSidebarStudents();
    const visibleSelectedCount = filtered.filter(s => this.selectedStudentIds.has(s.id)).length;
    const totalSelectedCount = this.selectedStudentIds.size;

    if (this.elChkSelectAllVisible) {
      this.elChkSelectAllVisible.checked = filtered.length > 0 && visibleSelectedCount === filtered.length;
      this.elChkSelectAllVisible.indeterminate = visibleSelectedCount > 0 && visibleSelectedCount < filtered.length;
    }

    if (this.elSidebarSelectedCount) {
      this.elSidebarSelectedCount.textContent = String(totalSelectedCount);
      this.elSidebarSelectedCount.classList.toggle('hidden', totalSelectedCount === 0);
    }

    if (this.elBatchSelectedControls) {
      this.elBatchSelectedControls.classList.toggle('hidden', totalSelectedCount === 0);
    }
    if (this.elBtnPrintSelected) {
      this.elBtnPrintSelected.classList.toggle('hidden', totalSelectedCount === 0);
      if (this.elBtnPrintSelectedLabel) {
        this.elBtnPrintSelectedLabel.textContent = `Print Selected (${totalSelectedCount})`;
      }
    }
  }

  _renderLeftSidebar() {
    const allStudents = this.engine.students || [];
    const activeStudent = this.engine.getActiveStudent();
    const activeId = activeStudent?.id || null;

    if (this.elSidebarTotalCount) {
      this.elSidebarTotalCount.textContent = String(allStudents.length);
    }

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
        pill.className = isSelected
          ? 'docreg-year-pill active px-2 py-1 rounded-lg text-[10px] font-bold border border-primary bg-primary text-white flex items-center justify-between cursor-pointer transition-all'
          : 'docreg-year-pill px-2 py-1 rounded-lg text-[10px] font-semibold border border-outline-variant/40 bg-surface-container-low text-on-surface-variant hover:bg-surface-container flex items-center justify-between cursor-pointer transition-all';
      });
    }

    if (!this.elSidebarStudentList) return;

    const filtered = this._getFilteredSidebarStudents();
    this._updateNavPositionControls(filtered);

    if (filtered.length === 0) {
      this.elSidebarStudentList.innerHTML = `
        <div class="py-10 px-3 text-center text-secondary text-[11px] space-y-1.5">
          <span class="material-symbols-outlined text-[28px] opacity-40 block mx-auto">person_search</span>
          <p class="font-semibold">No matching students</p>
          <p class="text-[10px] opacity-75">Try another search or Academic Year filter</p>
        </div>
      `;
      this._syncSelectionControls(filtered);
      return;
    }

    this.elSidebarStudentList.innerHTML = filtered.map(s => {
      const isActive = s.id === activeId;
      const isChecked = this.selectedStudentIds.has(s.id);
      const status = this.engine.getStudentReceiptStatus(s.id, this.engine.activePreset);

      let pillClass = 'is-pending';
      let pillLabel = 'Pending';
      if (status.state === 'done' || status.state === 'partial') {
        pillClass = 'is-done';
        pillLabel = `✓ Generated • ${status.submittedCount}/${status.totalCount}`;
      }

      const avatarHtml = s.photoDataUrl
        ? `<img src="${s.photoDataUrl}" alt="" class="w-8 h-8 rounded-lg object-cover border border-outline-variant/40 shrink-0">`
        : `<div class="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-primary dark:text-blue-300 font-bold text-[11px] flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800">${this._escapeHtml(this._getInitials(s.name))}</div>`;

      const subtitle = s.rollNo
        ? `${s.year || '1st Year'} • Roll: ${s.rollNo}`
        : `${s.year || '1st Year'} • Adm: ${s.admissionNo || 'N/A'}`;

      return `
        <div class="docreg-sidebar-row ${isActive ? 'is-active' : ''}" role="button" tabindex="0" data-id="${s.id}">
          <label class="docreg-checkbox-wrap shrink-0 flex items-center justify-center p-0.5 cursor-pointer" title="Select for batch printing">
            <input type="checkbox" class="docreg-student-checkbox w-3.5 h-3.5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer" data-id="${s.id}" ${isChecked ? 'checked' : ''}>
          </label>
          ${avatarHtml}
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1">
              <span class="text-[11.5px] font-bold text-on-surface truncate">${this._escapeHtml(s.name || 'UNNAMED')}</span>
            </div>
            <div class="flex items-center justify-between gap-1 mt-0.5">
              <span class="text-[10px] text-secondary font-mono-code truncate">${this._escapeHtml(subtitle)}</span>
              <span class="docreg-status-pill ${pillClass}">${this._escapeHtml(pillLabel)}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    this._syncSelectionControls(filtered);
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
    const defaultPreset = this.engine.getDefaultPresetName();
    if (this.elCurrentPresetLabel) this.elCurrentPresetLabel.textContent = activePreset;
    if (this.elCurrentPresetDefaultStar) {
      this.elCurrentPresetDefaultStar.classList.toggle('hidden', activePreset !== defaultPreset);
    }

    if (this.elPresetMenuItems) {
      this.elPresetMenuItems.innerHTML = Object.keys(presets).map(name => {
        const isSelected = name === activePreset;
        const isDefault = name === defaultPreset;
        const safeName = this._escapeHtml(name);
        return `
          <div class="docreg-preset-row flex items-center justify-between px-2.5 py-1.5 hover:bg-surface-container ${isSelected ? 'bg-primary/10' : ''}">
            <button type="button" class="docreg-preset-item flex-1 min-w-0 text-left flex items-center justify-between gap-2 text-[11px] font-bold ${isSelected ? 'text-primary' : 'text-on-surface'} cursor-pointer" data-preset="${safeName}">
              <span class="truncate">${safeName}</span>
              <span class="text-[10px] font-mono-code text-secondary shrink-0">(${presets[name]?.length || 0})</span>
            </button>
            <button type="button" class="docreg-preset-star-btn ml-1.5 px-1.5 py-0.5 rounded text-[12px] cursor-pointer shrink-0 ${isDefault ? 'text-amber-500 bg-amber-500/15 font-extrabold' : 'text-slate-400 hover:text-amber-500'}" data-preset="${safeName}" title="${isDefault ? 'Active Default Template for new students' : 'Set as Default Template'}">
              ${isDefault ? '★' : '☆'}
            </button>
          </div>
        `;
      }).join('');

      this.elPresetMenuItems.querySelectorAll('.docreg-preset-item').forEach(btn => {
        btn.addEventListener('click', () => {
          const presetName = btn.dataset.preset;
          this.engine.setActivePreset(presetName);
          this.masterEditPresetName = presetName;
          this.elPresetFloatingMenu?.classList.add('hidden');
          this._renderAll();
          toast.info(`Switched document list to preset: ${presetName} (student details preserved)`);
        });
      });

      this.elPresetMenuItems.querySelectorAll('.docreg-preset-star-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const presetName = btn.dataset.preset;
          if (this.engine.setDefaultPreset(presetName)) {
            this._renderPresetsDropdown();
            this._renderMasterDocList();
            toast.success(`"${presetName}" set as Default Template ★`);
          }
        });
      });
    }
  }

  _updateLayoutButtons() {
    const isDual = this.engine.settings.layoutMode === 'dual';
    if (this.elBtnLayoutSingle && this.elBtnLayoutDual) {
      this.elBtnLayoutDual.className = isDual
        ? 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer shadow-xs'
        : 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
      this.elBtnLayoutSingle.className = !isDual
        ? 'px-2 py-0.5 rounded bg-primary text-white cursor-pointer shadow-xs'
        : 'px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer';
    }
  }

  // --- TAB 1: STUDENT LIST + CUSTOM COLUMNS + EDIT MODAL ---

  _renderCustomColumnsPills() {
    if (!this.elCustomColsPills) return;
    const customCols = this.engine.settings.customColumns || [];
    if (customCols.length === 0) {
      this.elCustomColsPills.innerHTML = `<span class="text-[10px] text-secondary italic">No custom columns added yet. Add e.g. "Mother Name", "Blood Group", or "Mobile No."</span>`;
      return;
    }

    this.elCustomColsPills.innerHTML = customCols.map(c => `
      <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-[11px] font-bold">
        <span>${this._escapeHtml(c.label)}</span>
        <button type="button" class="btn-rename-custom-col text-blue-600 hover:text-blue-900 font-bold cursor-pointer text-[11px]" data-key="${c.key}" data-label="${this._escapeHtml(c.label)}" title="Rename Custom Column">✎</button>
        <button type="button" class="btn-delete-custom-col text-rose-600 hover:text-rose-800 font-bold cursor-pointer" data-id="${c.id}" title="Delete Custom Column from Student List & Receipt">✕</button>
      </span>
    `).join('');

    this.elCustomColsPills.querySelectorAll('.btn-rename-custom-col').forEach(btn => {
      btn.addEventListener('click', async () => {
        const nextName = await this._openInAppPromptModal({
          title: 'Rename Custom Column',
          label: 'Column & Receipt Field Label (syncs 2-way):',
          value: btn.dataset.label || ''
        });
        if (nextName && nextName.trim()) {
          this.engine.renameReceiptField(btn.dataset.key, nextName.trim());
          this._renderAll();
          toast.success(`Renamed column & field to "${nextName.trim()}"`);
        }
      });
    });

    this.elCustomColsPills.querySelectorAll('.btn-delete-custom-col').forEach(btn => {
      btn.addEventListener('click', () => {
        this.engine.deleteCustomColumn(btn.dataset.id);
        this._renderAll();
        toast.info('Column removed from BOTH Student List & Receipt Fields');
      });
    });
  }

  _renderRecycleBin() {
    const items = this.engine.getRecycleBinItems();
    if (this.elRecycleBinCountBadge) {
      this.elRecycleBinCountBadge.textContent = String(items.length);
    }
    if (!this.elRecycleBinItemsList) return;

    if (items.length === 0) {
      this.elRecycleBinItemsList.innerHTML = `
        <div class="py-4 text-center text-[11px] text-rose-800/70 dark:text-rose-300/80 font-medium">
          Recycle Bin is empty. Deleted student receipts and student records appear here safely before permanent removal.
        </div>
      `;
      return;
    }

    this.elRecycleBinItemsList.innerHTML = items.map(item => {
      const when = item.deletedAt ? formatDisplayDate(item.deletedAt.slice(0, 10)) : 'Today';
      const badge = item.type === 'student'
        ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-extrabold uppercase">Student</span>`
        : `<span class="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[9.5px] font-extrabold uppercase">Receipt</span>`;
      const meta = item.type === 'student'
        ? `${item.year || ''} ${item.rollNo ? '• Roll: ' + item.rollNo : ''}`
        : `${item.presetName || ''} • Rev #${item.revision || 0}`;

      return `
        <div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-surface border border-rose-200/70 dark:border-rose-900/50 text-[11px]">
          <div class="flex items-center gap-2 min-w-0">
            ${badge}
            <div class="min-w-0">
              <div class="font-bold text-on-surface truncate">${this._escapeHtml(item.studentName || 'Record')}</div>
              <div class="text-[10px] text-secondary font-mono-code truncate">${this._escapeHtml(meta)} • Deleted: ${when}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" class="btn-recycle-restore px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold cursor-pointer flex items-center gap-1" data-bin-id="${item.binId}">
              <span class="material-symbols-outlined text-[13px]">restore_from_trash</span>
              <span>Restore</span>
            </button>
            <button type="button" class="btn-recycle-purge px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-bold cursor-pointer flex items-center gap-1" data-bin-id="${item.binId}">
              <span class="material-symbols-outlined text-[13px]">delete_forever</span>
              <span>Delete Forever</span>
            </button>
          </div>
        </div>
      `;
    }).join('');

    this.elRecycleBinItemsList.querySelectorAll('.btn-recycle-restore').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = this.engine.restoreFromRecycleBin(btn.dataset.binId);
        if (res.success) {
          this._renderAll();
          toast.success(`Restored "${res.restored?.studentName}" cleanly!`);
        }
      });
    });

    this.elRecycleBinItemsList.querySelectorAll('.btn-recycle-purge').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.engine.permanentlyDeleteFromRecycleBin(btn.dataset.binId)) {
          this._renderRecycleBin();
          toast.info('Permanently erased from Recycle Bin.');
        }
      });
    });
  }

  _renderSpreadsheetRoster() {
    if (!this.elSpreadsheetTableHead || !this.elSpreadsheetTableBody) return;
    const students = this.engine.students || [];
    const customCols = this.engine.settings.customColumns || [];
    const activeStudent = this.engine.getActiveStudent();
    const deletedSet = new Set(this.engine.settings.deletedBuiltInFields || []);
    const colLabels = this.engine.settings.fieldColumnLabels || {};

    if (this.elMasterRosterCountBadge) {
      this.elMasterRosterCountBadge.textContent = String(students.length);
    }

    const builtInCols = [
      { key: 'photo', title: 'Photo', thCls: 'text-center w-12', noRename: true, cell: (s) => s.photoDataUrl ? `<img src="${s.photoDataUrl}" class="w-8 h-8 rounded-lg object-cover border border-slate-300 shadow-2xs mx-auto">` : `<div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 text-[10px] font-bold flex items-center justify-center mx-auto">${this._escapeHtml(this._getInitials(s.name))}</div>`, tdCls: 'text-center' },
      { key: 'name', title: colLabels.name || 'Student Full Name', thCls: 'min-w-[165px]', noDelete: true, cell: (s) => this._escapeHtml(s.name), tdCls: 'font-bold text-on-surface uppercase text-[11px] truncate max-w-[185px]' },
      { key: 'year', title: colLabels.year || 'Year', thCls: 'w-[84px]', cell: (s) => this._escapeHtml(s.year || '1st Year'), tdCls: 'text-[11px] font-semibold text-secondary whitespace-nowrap' },
      { key: 'admissionNo', title: colLabels.admissionNo || 'Admission No', thCls: 'w-[125px]', cell: (s) => this._escapeHtml(s.admissionNo || '—'), tdCls: 'font-mono-code text-[10.5px] text-on-surface whitespace-nowrap' },
      { key: 'rollNo', title: colLabels.rollNo || 'Roll No', thCls: 'w-[78px]', cell: (s) => this._escapeHtml(s.rollNo || '—'), tdCls: 'font-mono-code text-[11px] font-bold text-primary whitespace-nowrap' },
      { key: 'course', title: colLabels.course || 'Course', thCls: 'w-[105px]', cell: (s) => this._escapeHtml(s.course || 'GNM Nursing'), tdCls: 'text-[11px] text-on-surface truncate max-w-[100px]' },
      { key: 'aadhaarNo', title: colLabels.aadhaarNo || 'Aadhaar No', thCls: 'w-[125px]', cell: (s) => this._escapeHtml(s.aadhaarNo || '—'), tdCls: 'font-mono-code text-[10.5px] text-secondary whitespace-nowrap' },
      { key: 'dob', title: colLabels.dob || 'DOB', thCls: 'w-[94px]', cell: (s) => this._escapeHtml(s.dob || '—'), tdCls: 'font-mono-code text-[10.5px] text-secondary whitespace-nowrap' },
      { key: 'category', title: colLabels.category || 'Cat', thCls: 'w-[76px] text-center', cell: (s) => `<span class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-on-surface">${this._escapeHtml(s.category || 'OPEN')}</span>`, tdCls: 'text-center' }
    ].filter(c => !deletedSet.has(c.key));

    // Render Deleted Built-In Columns Restore Bar if any column was hidden via header ✕
    if (this.elRosterDeletedColsBar) {
      const deletedBuiltIns = [
        { key: 'photo', label: 'Photo' },
        { key: 'year', label: colLabels.year || 'Year' },
        { key: 'admissionNo', label: colLabels.admissionNo || 'Admission No' },
        { key: 'rollNo', label: colLabels.rollNo || 'Roll No' },
        { key: 'course', label: colLabels.course || 'Course' },
        { key: 'aadhaarNo', label: colLabels.aadhaarNo || 'Aadhaar No' },
        { key: 'dob', label: colLabels.dob || 'DOB' },
        { key: 'category', label: colLabels.category || 'Cat' }
      ].filter(c => deletedSet.has(c.key));
      if (deletedBuiltIns.length > 0) {
        this.elRosterDeletedColsBar.classList.remove('hidden');
        this.elRosterDeletedColsBar.innerHTML = `
          <span class="font-bold text-amber-800 dark:text-amber-300">Hidden Columns:</span>
          ${deletedBuiltIns.map(c => `
            <button type="button" class="btn-roster-restore-col px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-amber-300 text-amber-900 dark:text-amber-200 font-bold hover:bg-amber-100 cursor-pointer" data-key="${c.key}">
              + Restore ${this._escapeHtml(c.label)}
            </button>
          `).join('')}
        `;
        this.elRosterDeletedColsBar.querySelectorAll('.btn-roster-restore-col').forEach(btn => {
          btn.addEventListener('click', () => {
            this.engine.restoreBuiltInField(btn.dataset.key);
            this._renderAll();
            toast.success('Restored column to Student List & Receipt!');
          });
        });
      } else {
        this.elRosterDeletedColsBar.classList.add('hidden');
        this.elRosterDeletedColsBar.innerHTML = '';
      }
    }

    const renderColHdrActions = (key, title, opts = {}) => {
      const renameBtn = !opts.noRename
        ? `<button type="button" class="btn-roster-col-rename p-0.5 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 cursor-pointer transition-colors" data-key="${this._escapeHtml(key)}" data-label="${this._escapeHtml(title)}" title="Rename Column & Sync to Receipt">✎</button>`
        : '';
      const delBtn = !opts.noDelete
        ? `<button type="button" class="btn-roster-col-delete p-0.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors" data-key="${this._escapeHtml(key)}" data-label="${this._escapeHtml(title)}" title="Hide / Delete Column & Sync to Receipt">✕</button>`
        : '';
      return `<span class="inline-flex items-center gap-0.5 ml-1">${renameBtn}${delBtn}</span>`;
    };

    // Crisp Single-Screen Student List Table Header (2-Way Synced Columns + Inline Rename ✎ / Delete ✕)
    this.elSpreadsheetTableHead.innerHTML = `
      <tr>
        <th class="text-center w-9">Sr.</th>
        ${builtInCols.map(c => `<th class="${c.thCls}"><div class="inline-flex items-center justify-between gap-0.5 w-full"><span>${this._escapeHtml(c.title)}</span>${renderColHdrActions(c.key, c.title, c)}</div></th>`).join('')}
        ${customCols.map(c => `<th class="min-w-[115px] text-primary"><div class="inline-flex items-center justify-between gap-0.5 w-full"><span>${this._escapeHtml(c.label)}</span>${renderColHdrActions(c.key, c.label)}</div></th>`).join('')}
        <th class="text-center w-[124px]">Actions</th>
      </tr>
    `;

    this.elSpreadsheetTableHead.querySelectorAll('.btn-roster-col-rename').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const key = btn.dataset.key;
        const current = btn.dataset.label || '';
        const nextName = await this._openInAppPromptModal({
          title: 'Rename Column',
          label: 'Column Name (syncs 2-way with Receipt Fields & Studio):',
          value: current
        });
        if (nextName && nextName.trim() && nextName.trim() !== current) {
          this.engine.renameReceiptField(key, nextName.trim());
          this._renderAll();
          toast.success(`Renamed column to "${nextName.trim()}"!`);
        }
      });
    });

    this.elSpreadsheetTableHead.querySelectorAll('.btn-roster-col-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.dataset.key;
        const lbl = btn.dataset.label || key;
        if (this.engine.deleteReceiptField(key)) {
          this._renderAll();
          toast.info(`Removed column "${lbl}" from Student List & Receipt!`);
        }
      });
    });

    if (students.length === 0) {
      this.elSpreadsheetTableBody.innerHTML = `
        <tr>
          <td colspan="${2 + builtInCols.length + customCols.length}" class="py-8 text-center text-slate-400">
            No students found in Student List. Click <strong>+ Add Student</strong> or <strong>Import Excel / CSV</strong>.
          </td>
        </tr>
      `;
      return;
    }

    this.elSpreadsheetTableBody.innerHTML = students.map((s, idx) => {
      const isActive = activeStudent && s.id === activeStudent.id;
      const builtInCellsHtml = builtInCols.map(c => `<td class="${c.tdCls}">${c.cell(s)}</td>`).join('');
      const customCellsHtml = customCols.map(c => {
        const val = s.customFields?.[c.key] || '—';
        return `<td class="text-[11px] font-medium text-on-surface truncate max-w-[130px]" title="${this._escapeHtml(val)}">${this._escapeHtml(val)}</td>`;
      }).join('');

      return `
        <tr class="roster-grid-row ${idx % 2 === 1 ? 'bg-slate-50/70 dark:bg-slate-900/40' : 'bg-surface'} ${isActive ? 'ring-1 ring-inset ring-primary/40 bg-blue-50/60 dark:bg-blue-950/30' : 'hover:bg-blue-50/30'} transition-colors" data-id="${s.id}">
          <td class="text-center font-mono-code text-secondary text-[11px]">${idx + 1}</td>
          ${builtInCellsHtml}
          ${customCellsHtml}
          <td class="text-center">
            <div class="flex items-center justify-center gap-1.5">
              <button type="button" class="btn-edit-roster-student px-2 py-1 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md text-[10.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer transition-colors" data-id="${s.id}" title="Edit Student Details">
                <span class="material-symbols-outlined text-[13px]">edit</span>
                <span>Edit</span>
              </button>
              <button type="button" class="btn-del-roster-student px-2 py-1 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-md text-[10.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer transition-colors" data-id="${s.id}" title="Move student to Recycle Bin">
                <span class="material-symbols-outlined text-[13px]">delete</span>
                <span>Delete</span>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    this._bindSpreadsheetEvents();
  }

  _bindSpreadsheetEvents() {
    this.elSpreadsheetTableBody.querySelectorAll('.btn-edit-roster-student').forEach(btn => {
      btn.addEventListener('click', () => {
        this._openEditStudentModal(btn.dataset.id);
      });
    });

    this.elSpreadsheetTableBody.querySelectorAll('.btn-del-roster-student').forEach(btn => {
      btn.addEventListener('click', () => {
        this.unlockedStudentRows.delete(btn.dataset.id);
        this.engine.deleteStudent(btn.dataset.id);
        this._renderAll();
        toast.info('Moved student to Recycle Bin (Restorable)');
      });
    });
  }

  _openEditStudentModal(studentId) {
    const student = this.engine.students.find(s => s.id === studentId);
    if (!student || !this.elEditStudentModal) return;

    this.editingStudentId = studentId;
    this.editingStudentTempPhoto = student.photoDataUrl || '';
    this._renderEditModalPhotoPreview(this.editingStudentTempPhoto);

    const recStatus = this.engine.getStudentReceiptStatus(studentId, this.engine.activePreset);
    if (this.elBtnEditStudentDeleteReceipt) {
      this.elBtnEditStudentDeleteReceipt.classList.toggle('hidden', !recStatus.isGenerated);
    }

    if (this.elEditStudentInputName) this.elEditStudentInputName.value = student.name || '';
    if (this.elEditStudentInputYear) this.elEditStudentInputYear.value = student.year || '1st Year';
    if (this.elEditStudentInputCategory) this.elEditStudentInputCategory.value = student.category || 'OPEN';
    if (this.elEditStudentInputAdmNo) this.elEditStudentInputAdmNo.value = student.admissionNo || '';
    if (this.elEditStudentInputRollNo) this.elEditStudentInputRollNo.value = student.rollNo || '';
    if (this.elEditStudentInputCourse) this.elEditStudentInputCourse.value = student.course || 'GNM Nursing';
    if (this.elEditStudentInputAadhaar) this.elEditStudentInputAadhaar.value = student.aadhaarNo || '';
    if (this.elEditStudentInputDob) this.elEditStudentInputDob.value = student.dob || '';
    if (this.elEditStudentInputMobile) this.elEditStudentInputMobile.value = student.mobile || '';

    const customCols = this.engine.settings.customColumns || [];
    if (this.elEditStudentCustomFieldsSection && this.elEditStudentCustomFieldsContainer) {
      if (customCols.length > 0) {
        this.elEditStudentCustomFieldsSection.classList.remove('hidden');
        this.elEditStudentCustomFieldsContainer.innerHTML = customCols.map(c => {
          const val = student.customFields?.[c.key] || '';
          return `
            <div>
              <label class="block text-[11px] font-bold text-secondary mb-0.5">${this._escapeHtml(c.label)}</label>
              <input type="text" class="edit-student-custom-input w-full px-3 py-1.5 font-semibold rounded-lg bg-surface border border-outline-variant/50" data-custom-key="${c.key}" value="${this._escapeHtml(val)}">
            </div>
          `;
        }).join('');
      } else {
        this.elEditStudentCustomFieldsSection.classList.add('hidden');
        this.elEditStudentCustomFieldsContainer.innerHTML = '';
      }
    }

    // Update Prev / Next modal navigation position & disabled state
    const allStudents = this.engine.students || [];
    const posIdx = allStudents.findIndex(s => s.id === studentId);
    if (this.elEditStudentPosBadge) {
      this.elEditStudentPosBadge.textContent = allStudents.length > 0 ? `${posIdx + 1}/${allStudents.length}` : '0/0';
    }
    if (this.elBtnEditStudentPrev) {
      this.elBtnEditStudentPrev.disabled = allStudents.length <= 1 || posIdx <= 0;
    }
    if (this.elBtnEditStudentNext) {
      this.elBtnEditStudentNext.disabled = allStudents.length <= 1 || posIdx === -1 || posIdx >= allStudents.length - 1;
    }

    this.elEditStudentModal.classList.remove('hidden');
    this.elEditStudentInputName?.focus();
  }

  _navigateEditStudentModal(delta) {
    if (!this.editingStudentId) return;
    const allStudents = this.engine.students || [];
    const curIdx = allStudents.findIndex(s => s.id === this.editingStudentId);
    const nextIdx = curIdx + delta;
    if (curIdx === -1 || nextIdx < 0 || nextIdx >= allStudents.length) return;
    this._saveEditStudentModal(true);
    const nextStudent = allStudents[nextIdx];
    if (nextStudent) {
      this.engine.setActiveStudent(nextStudent.id);
      this._openEditStudentModal(nextStudent.id);
    }
  }

  _renderEditModalPhotoPreview(dataUrl) {
    if (!this.elEditStudentPhotoPreview) return;
    if (dataUrl) {
      this.elEditStudentPhotoPreview.innerHTML = `<img src="${dataUrl}" class="w-full h-full object-cover">`;
    } else {
      this.elEditStudentPhotoPreview.innerHTML = 'PHOTO';
    }
  }

  _closeEditStudentModal() {
    this.editingStudentId = null;
    this.elEditStudentModal?.classList.add('hidden');
  }

  _saveEditStudentModal(keepOpen = false) {
    if (!this.editingStudentId) return;
    const customFields = {};
    this.elEditStudentCustomFieldsContainer?.querySelectorAll('.edit-student-custom-input').forEach(inp => {
      customFields[inp.dataset.customKey] = inp.value.trim();
    });

    this.engine.updateStudent(this.editingStudentId, {
      name: (this.elEditStudentInputName?.value || '').trim().toUpperCase(),
      year: this.elEditStudentInputYear?.value || '1st Year',
      category: this.elEditStudentInputCategory?.value || 'OPEN',
      admissionNo: (this.elEditStudentInputAdmNo?.value || '').trim(),
      rollNo: (this.elEditStudentInputRollNo?.value || '').trim(),
      course: (this.elEditStudentInputCourse?.value || '').trim(),
      aadhaarNo: (this.elEditStudentInputAadhaar?.value || '').trim(),
      dob: (this.elEditStudentInputDob?.value || '').trim(),
      mobile: (this.elEditStudentInputMobile?.value || '').trim(),
      photoDataUrl: this.editingStudentTempPhoto || '',
      customFields
    });

    if (!keepOpen) {
      this._closeEditStudentModal();
    }
    this._renderAll();
    if (!keepOpen) {
      toast.success('Student details saved successfully!');
    }
  }

  // --- TAB 2: MASTER DOCUMENT REGISTRY (HOME) & PRESETS VIEW ---

  _renderPriorityBadgeHtml(docTitle) {
    const badge = this.engine.getDocumentBadge(docTitle);
    if (badge === 'necessary') return `<span class="docreg-priority-badge is-necessary">Necessary</span>`;
    if (badge === 'optional') return `<span class="docreg-priority-badge is-optional">Optional</span>`;
    if (badge === 'na') return `<span class="docreg-priority-badge is-na">N/A</span>`;
    return '';
  }

  _setTab2SubView(viewName = 'home') {
    this.tab2SubView = viewName;
    if (this.elTab2MasterHomeView) this.elTab2MasterHomeView.classList.toggle('hidden', viewName !== 'home');
    if (this.elTab2PresetsView) this.elTab2PresetsView.classList.toggle('hidden', viewName !== 'presets');

    if (this.elBtnTab2Home) {
      this.elBtnTab2Home.className = viewName === 'home'
        ? 'px-3.5 py-1.5 bg-slate-900 text-white border border-slate-800 rounded-lg text-[12px] font-bold flex items-center gap-1.5 cursor-pointer shadow-xs'
        : 'px-3.5 py-1.5 bg-surface text-on-surface hover:bg-surface-container-high border border-outline-variant/40 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer';
    }
    if (this.elBtnTab2Presets) {
      this.elBtnTab2Presets.className = viewName === 'presets'
        ? 'px-3.5 py-1.5 bg-primary text-white border border-primary rounded-lg text-[12px] font-bold flex items-center gap-1.5 cursor-pointer shadow-xs'
        : 'px-3.5 py-1.5 bg-surface text-on-surface hover:bg-surface-container-high border border-outline-variant/40 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer';
    }
    this._renderMasterDocList();
  }

  _renderTab2GlobalMasterRegistry() {
    const uniqueDocs = this.engine.getAllUniqueMasterDocuments();
    if (this.elTab2MasterTotalBadge) {
      this.elTab2MasterTotalBadge.textContent = String(uniqueDocs.length);
    }
    if (!this.elTab2GlobalRegistryBody) return;

    if (uniqueDocs.length === 0) {
      this.elTab2GlobalRegistryBody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-secondary">No documents in Master Registry yet. Add documents above!</td></tr>`;
      return;
    }

    this.elTab2GlobalRegistryBody.innerHTML = uniqueDocs.map((entry, idx) => `
      <tr class="hover:bg-surface-container-low">
        <td class="py-2 px-3 text-center font-mono-code text-[11px] text-secondary">${idx + 1}</td>
        <td class="py-2 px-3 font-bold text-on-surface">${this._escapeHtml(entry.title)}</td>
        <td class="py-2 px-3">
          <select class="sel-global-doc-badge w-full px-2 py-1 text-[11px] font-bold rounded bg-surface-container border border-outline-variant/40 cursor-pointer" data-title="${this._escapeHtml(entry.title)}">
            <option value="" ${entry.badge === '' ? 'selected' : ''}>None (Standard)</option>
            <option value="necessary" ${entry.badge === 'necessary' ? 'selected' : ''}>🟢 Necessary</option>
            <option value="optional" ${entry.badge === 'optional' ? 'selected' : ''}>🟡 Optional</option>
            <option value="na" ${entry.badge === 'na' ? 'selected' : ''}>⚪ Not Applicable</option>
          </select>
        </td>
        <td class="py-2 px-3">
          <div class="flex flex-wrap gap-1">
            ${entry.presets.length > 0
              ? entry.presets.map(p => `<span class="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-200 border border-blue-200 text-[9.5px] font-bold">${this._escapeHtml(p)}</span>`).join('')
              : `<span class="text-[10px] text-secondary italic">Master Pool Only</span>`}
          </div>
        </td>
        <td class="py-2 px-3 text-center">
          <div class="flex items-center justify-center gap-1">
            <button type="button" class="btn-global-edit-doc p-1 text-amber-600 hover:bg-amber-50 rounded cursor-pointer" data-title="${this._escapeHtml(entry.title)}" title="Edit Spelling Globally (updates all Presets & Badges)">
              <span class="material-symbols-outlined text-[16px]">edit</span>
            </button>
            <button type="button" class="btn-global-del-doc p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer" data-title="${this._escapeHtml(entry.title)}" title="Delete globally from all Presets">
              <span class="material-symbols-outlined text-[16px]">delete</span>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    this.elTab2GlobalRegistryBody.querySelectorAll('.sel-global-doc-badge').forEach(sel => {
      sel.addEventListener('change', () => {
        this.engine.setDocumentBadgeGlobal(sel.dataset.title, sel.value);
        this._renderMasterDocList();
        this._renderLiveReceiptPreview();
        toast.success(`Updated badge for "${sel.dataset.title}"`);
      });
    });

    this.elTab2GlobalRegistryBody.querySelectorAll('.btn-global-edit-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        const oldTitle = btn.dataset.title || '';
        const badges = this.engine.settings.documentBadges || {};
        const entry = uniqueDocs.find(u => u.title === oldTitle);
        this._openDocEditorModal('edit', {
          oldTitle,
          badge: badges[oldTitle] ?? 'necessary',
          targetPreset: entry?.presets?.[0] || this.masterEditPresetName || this.engine.activePreset
        });
      });
    });

    this.elTab2GlobalRegistryBody.querySelectorAll('.btn-global-del-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        const title = btn.dataset.title || '';
        this.engine.deleteMasterDocumentGlobal(title);
        this._renderPresetsDropdown();
        this._renderMasterDocList();
        this._renderLiveReceiptPreview();
        toast.info(`Deleted "${title}" from Master Registry & Presets.`);
      });
    });
  }

  _openDocEditorModal(mode = 'add', prefill = {}) {
    if (!this.elDocEditorModal) return;
    const isEdit = mode === 'edit' && Boolean(prefill.oldTitle);
    this.docModalEditingOldTitle = isEdit ? prefill.oldTitle : '';
    if (this.elDocModalTitle) this.elDocModalTitle.textContent = isEdit ? 'Edit Document' : 'Add Document';
    if (this.elDocModalNameInput) this.elDocModalNameInput.value = prefill.oldTitle || '';
    if (this.elDocModalBadgeSelect) {
      this.elDocModalBadgeSelect.value = prefill.badge !== undefined ? prefill.badge : 'necessary';
    }
    if (this.elDocModalPresetSelect) {
      const presetNames = Object.keys(this.engine.presets || {});
      const chosen = prefill.targetPreset !== undefined ? prefill.targetPreset : (this.masterEditPresetName || this.engine.activePreset);
      this.elDocModalPresetSelect.innerHTML = [
        `<option value="">Master List Only</option>`,
        ...presetNames.map(p => `<option value="${this._escapeHtml(p)}" ${p === chosen ? 'selected' : ''}>${this._escapeHtml(p)}</option>`)
      ].join('');
    }
    this.elDocEditorModal.classList.remove('hidden');
    setTimeout(() => this.elDocModalNameInput?.focus(), 40);
  }

  _closeDocEditorModal() {
    this.docModalEditingOldTitle = '';
    this.elDocEditorModal?.classList.add('hidden');
  }

  _saveDocEditorModal() {
    const rawName = (this.elDocModalNameInput?.value || '').trim();
    if (!rawName) {
      toast.warning('Enter a document name!');
      this.elDocModalNameInput?.focus();
      return;
    }
    const badge = this.elDocModalBadgeSelect?.value ?? 'necessary';
    const targetPreset = this.elDocModalPresetSelect?.value || '';
    const oldTitle = this.docModalEditingOldTitle || '';
    this.engine.addOrUpdateDocumentWithPreset({ oldTitle, newTitle: rawName, badge, targetPreset });
    this._closeDocEditorModal();
    this._renderPresetsDropdown();
    this._renderMasterDocList();
    this._renderLiveReceiptPreview();
    toast.success(oldTitle ? `Updated "${rawName.toUpperCase()}"!` : `Added "${rawName.toUpperCase()}"!`);
  }

  _renderMasterDocList() {
    this._renderTab2GlobalMasterRegistry();
    if (!this.elMasterDocListTableBody) return;
    const presets = this.engine.presets || {};
    const presetNames = Object.keys(presets);
    if (!this.masterEditPresetName || !presets[this.masterEditPresetName]) {
      this.masterEditPresetName = this.engine.activePreset;
    }
    const targetPreset = this.masterEditPresetName;
    const defaultPreset = this.engine.getDefaultPresetName();

    if (this.elMasterPresetSelect) {
      this.elMasterPresetSelect.innerHTML = presetNames.map(name => {
        const isDef = name === defaultPreset;
        return `<option value="${this._escapeHtml(name)}" ${name === targetPreset ? 'selected' : ''}>${this._escapeHtml(name)}${isDef ? ' ★ Default' : ''} (${presets[name]?.length || 0})</option>`;
      }).join('');
    }

    if (this.elMasterPickFromPoolSelect) {
      const uniquePool = this.engine.getAllUniqueMasterDocuments();
      const currentSet = new Set((presets[targetPreset] || []).map(d => d.toUpperCase()));
      this.elMasterPickFromPoolSelect.innerHTML = uniquePool.map(entry => {
        const inPreset = currentSet.has(entry.title);
        return `<option value="${this._escapeHtml(entry.title)}" ${inPreset ? 'disabled' : ''}>${this._escapeHtml(entry.title)}${inPreset ? ' (Already in Preset)' : ''}</option>`;
      }).join('');
    }

    if (this.elBtnMasterSetDefaultPreset) {
      const isDef = targetPreset === defaultPreset;
      this.elBtnMasterSetDefaultPreset.className = isDef
        ? 'px-2.5 py-1 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold cursor-pointer flex items-center gap-1'
        : 'px-2.5 py-1 rounded-lg border border-outline-variant/50 bg-surface-container text-secondary hover:text-amber-600 text-[11px] font-bold cursor-pointer flex items-center gap-1';
      this.elBtnMasterSetDefaultPreset.innerHTML = isDef ? '<span>★ Default Active</span>' : '<span>☆ Set Default</span>';
    }

    const docs = presets[targetPreset] || [];

    if (docs.length === 0) {
      this.elMasterDocListTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="py-8 text-center text-secondary text-[12px]">No documents in "${this._escapeHtml(targetPreset)}" yet. Pick from Master Registry above!</td>
        </tr>
      `;
      return;
    }

    this.elMasterDocListTableBody.innerHTML = docs.map((docTitle, idx) => {
      const badgeHtml = this._renderPriorityBadgeHtml(docTitle);
      return `
        <tr class="docreg-master-row hover:bg-surface-container-low" data-idx="${idx}">
          <td class="py-2 px-2 text-center select-none">
            <span class="docreg-drag-handle material-symbols-outlined text-[18px] inline-flex items-center justify-center p-0.5 rounded hover:bg-surface-container" data-idx="${idx}" title="Drag up/down cleanly straight to #1">drag_indicator</span>
          </td>
          <td class="py-2 px-3 text-center font-mono-code text-[11px] text-secondary">${idx + 1}</td>
          <td class="py-2 px-3"><span class="font-bold text-on-surface">${this._escapeHtml(docTitle)}</span>${badgeHtml}</td>
          <td class="py-2 px-3 text-center">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="btn-master-move-up p-1 hover:bg-surface-container rounded text-secondary ${idx === 0 ? 'opacity-30 pointer-events-none' : 'cursor-pointer'}" data-idx="${idx}" title="Move Up">▲</button>
              <button type="button" class="btn-master-move-down p-1 hover:bg-surface-container rounded text-secondary ${idx === docs.length - 1 ? 'opacity-30 pointer-events-none' : 'cursor-pointer'}" data-idx="${idx}" title="Move Down">▼</button>
            </div>
          </td>
          <td class="py-2 px-3 text-center">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="btn-master-edit-doc-modal p-1 text-amber-600 hover:bg-amber-50 rounded cursor-pointer" data-idx="${idx}" data-title="${this._escapeHtml(docTitle)}" title="Edit Document Name / Badge / Preset">
                <span class="material-symbols-outlined text-[16px]">edit</span>
              </button>
              <button type="button" class="btn-master-del-doc p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer" data-idx="${idx}" title="Remove from Preset (keeps in Master Registry)">
                <span class="material-symbols-outlined text-[16px]">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    // Bulletproof Pointer Drag-and-Drop Reorder with Auto-Scroll at Top/Bottom Edges (#18 -> #1 seamlessly)
    this.elMasterDocListTableBody.querySelectorAll('.docreg-drag-handle').forEach(handle => {
      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        const fromIdx = parseInt(handle.dataset.idx, 10);
        const rows = Array.from(this.elMasterDocListTableBody.querySelectorAll('.docreg-master-row'));
        const sourceRow = rows[fromIdx];
        if (!sourceRow) return;

        let targetIdx = fromIdx;
        let lastClientX = e.clientX;
        let lastClientY = e.clientY;
        let scrollRaf = null;
        sourceRow.classList.add('docreg-master-dragging');

        const scrollContainer = this.elMasterDocListScrollbox || this.elMasterDocListTableBody.closest('.overflow-y-auto');

        const updateHoverTarget = (cx, cy) => {
          rows.forEach(r => r.classList.remove('docreg-master-drag-over'));
          const hovered = document.elementFromPoint(cx, cy)?.closest('.docreg-master-row');
          if (hovered && this.elMasterDocListTableBody.contains(hovered)) {
            const hIdx = parseInt(hovered.dataset.idx, 10);
            if (!Number.isNaN(hIdx)) {
              targetIdx = hIdx;
              if (hIdx !== fromIdx) hovered.classList.add('docreg-master-drag-over');
            }
          } else if (rows.length > 0 && scrollContainer) {
            const cRect = scrollContainer.getBoundingClientRect();
            if (cy <= cRect.top + 38) {
              targetIdx = 0;
              if (fromIdx !== 0) rows[0].classList.add('docreg-master-drag-over');
            } else if (cy >= cRect.bottom - 20) {
              targetIdx = rows.length - 1;
              if (fromIdx !== targetIdx) rows[targetIdx].classList.add('docreg-master-drag-over');
            }
          }
        };

        const tickAutoScroll = () => {
          if (scrollContainer) {
            const rect = scrollContainer.getBoundingClientRect();
            const edgeThreshold = 68;
            let scrollDelta = 0;
            if (lastClientY < rect.top + edgeThreshold) {
              scrollDelta = -Math.max(4, Math.round(((rect.top + edgeThreshold) - lastClientY) * 0.35));
            } else if (lastClientY > rect.bottom - edgeThreshold) {
              scrollDelta = Math.max(4, Math.round((lastClientY - (rect.bottom - edgeThreshold)) * 0.35));
            }
            if (scrollDelta !== 0) {
              scrollContainer.scrollTop += scrollDelta;
              updateHoverTarget(lastClientX, lastClientY);
            }
          }
          scrollRaf = requestAnimationFrame(tickAutoScroll);
        };

        scrollRaf = requestAnimationFrame(tickAutoScroll);

        const onMove = (mv) => {
          lastClientX = mv.clientX;
          lastClientY = mv.clientY;
          updateHoverTarget(lastClientX, lastClientY);
        };

        const onUp = () => {
          if (scrollRaf) cancelAnimationFrame(scrollRaf);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          rows.forEach(r => r.classList.remove('docreg-master-dragging', 'docreg-master-drag-over'));
          if (targetIdx !== fromIdx && !Number.isNaN(targetIdx)) {
            this.editingMasterDocIdx = null;
            this.engine.reorderDocumentInPreset(targetPreset, fromIdx, targetIdx);
            this._renderPresetsDropdown();
            this._renderMasterDocList();
            this._renderLiveReceiptPreview();
            toast.success(`Moved document #${fromIdx + 1} to Position #${targetIdx + 1}`);
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    // Focus active inline edit input cleanly
    if (this.editingMasterDocIdx !== null) {
      const inp = this.elMasterDocListTableBody.querySelector(`#docregMasterInlineEditInput_${this.editingMasterDocIdx}`);
      if (inp) {
        inp.focus();
        inp.select();
      }
    }

    const saveDocEdit = (idx) => {
      const inp = this.elMasterDocListTableBody.querySelector(`#docregMasterInlineEditInput_${idx}`);
      if (inp && inp.value.trim()) {
        this.engine.updateDocumentInPreset(targetPreset, idx, inp.value.trim());
        toast.success(`Updated document: ${inp.value.trim().toUpperCase()}`);
      }
      this.editingMasterDocIdx = null;
      this._renderPresetsDropdown();
      this._renderMasterDocList();
      this._renderLiveReceiptPreview();
    };

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-edit-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        this.editingMasterDocIdx = parseInt(btn.dataset.idx, 10);
        this._renderMasterDocList();
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-save-doc').forEach(btn => {
      btn.addEventListener('click', () => saveDocEdit(parseInt(btn.dataset.idx, 10)));
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-cancel-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        this.editingMasterDocIdx = null;
        this._renderMasterDocList();
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.master-doc-inline-edit-input').forEach(inp => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveDocEdit(parseInt(inp.dataset.idx, 10));
        } else if (e.key === 'Escape') {
          e.preventDefault();
          this.editingMasterDocIdx = null;
          this._renderMasterDocList();
        }
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-move-up').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        if (idx > 0) {
          this.editingMasterDocIdx = null;
          this.engine.reorderDocumentInPreset(targetPreset, idx, idx - 1);
          this._renderPresetsDropdown();
          this._renderMasterDocList();
          this._renderLiveReceiptPreview();
        }
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-move-down').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        if (idx < docs.length - 1) {
          this.editingMasterDocIdx = null;
          this.engine.reorderDocumentInPreset(targetPreset, idx, idx + 1);
          this._renderPresetsDropdown();
          this._renderMasterDocList();
          this._renderLiveReceiptPreview();
        }
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-edit-doc-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        const docTitle = btn.dataset.title || '';
        const badges = this.engine.settings.documentBadges || {};
        this._openDocEditorModal('edit', {
          oldTitle: docTitle,
          badge: badges[docTitle] ?? '',
          targetPreset
        });
      });
    });

    this.elMasterDocListTableBody.querySelectorAll('.btn-master-del-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        this.editingMasterDocIdx = null;
        const idx = parseInt(btn.dataset.idx, 10);
        this.engine.deleteDocumentFromPreset(targetPreset, idx);
        this._renderPresetsDropdown();
        this._renderMasterDocList();
        this._renderLiveReceiptPreview();
        toast.info(`Removed document from ${targetPreset}`);
      });
    });
  }

  // --- TAB 3: UNIFIED HEADER, FIELDS & FOOTER WITH LIVE PREVIEWS ---

  _renderHeaderAndFooterTab() {
    const s = this.engine.settings;
    if (this.elMasterBadgeLabel) this.elMasterBadgeLabel.value = s.badgeLabel || 'ROLL NO.';

    const badgeSt = { ...(DEFAULT_SETTINGS.badgeStyle || {}), ...(s.badgeStyle || {}) };
    const shape = s.badgeShape || badgeSt.shape || 'stamp';
    this.badgeShapeBtns.forEach(btn => {
      const btnShape = btn.id.replace('badgeShape', '').toLowerCase();
      btn.className = (btnShape === shape || (shape === 'square' && btnShape === 'box'))
        ? 'badge-shape-btn docreg-studio-btn border-primary bg-primary/10 text-primary text-center px-1'
        : 'badge-shape-btn docreg-studio-btn bg-surface text-secondary hover:bg-surface-container text-center px-1';
    });

    if (this.elStudioBadgeBorderStyle) this.elStudioBadgeBorderStyle.value = badgeSt.borderStyle || (shape === 'stamp' ? 'dashed' : 'solid');
    if (this.elStudioBadgeNumSize) this.elStudioBadgeNumSize.value = badgeSt.numberFontSize ?? 15.5;
    if (this.elStudioBadgeLblColor) this.elStudioBadgeLblColor.value = badgeSt.labelColor || '#78350f';
    if (this.elStudioBadgeNumColor) this.elStudioBadgeNumColor.value = badgeSt.numberColor || '#1c1917';
    if (this.elStudioBadgeBorderColor) this.elStudioBadgeBorderColor.value = badgeSt.borderColor || '#b45309';

    if (this.elBadgeValueSourceSelect) {
      const customCols = s.customColumns || [];
      const builtInOpts = [
        { val: 'schoolNo', label: 'Fixed School Form No. (Header "No.")' },
        { val: 'rollNo', label: 'Student Roll / PRN No.' },
        { val: 'admissionNo', label: 'Student Admission No.' },
        { val: 'category', label: 'Student Category' },
        { val: 'year', label: 'Academic Year' }
      ];
      const customOpts = customCols.map(c => ({ val: c.key, label: `${c.label} [Custom Column]` }));
      const curSrc = s.badgeValueSource || 'rollNo';
      this.elBadgeValueSourceSelect.innerHTML = [...builtInOpts, ...customOpts].map(o => `
        <option value="${this._escapeHtml(o.val)}" ${curSrc === o.val ? 'selected' : ''}>${this._escapeHtml(o.label)}</option>
      `).join('');
    }

    if (this.chkShowUnderline) this.chkShowUnderline.checked = s.showUnderline !== false;
    const copyOpts = { ...DEFAULT_SETTINGS.copyOptions, ...(s.copyOptions || {}) };
    if (this.elInputStudentCopyLabel) this.elInputStudentCopyLabel.value = copyOpts.studentCopyLabel || 'STUDENT COPY';
    if (this.elInputCollegeCopyLabel) this.elInputCollegeCopyLabel.value = copyOpts.collegeCopyLabel || 'COLLEGE COPY';
    if (this.elStudioInputStudentCopyColor) this.elStudioInputStudentCopyColor.value = copyOpts.studentCopyColor || '#1d4ed8';
    if (this.elStudioInputStudentCopyBg) this.elStudioInputStudentCopyBg.value = copyOpts.studentCopyBg || '#eff6ff';
    if (this.elStudioInputStudentCopyBorder) this.elStudioInputStudentCopyBorder.value = copyOpts.studentCopyBorder || copyOpts.studentCopyColor || '#1d4ed8';
    if (this.elStudioInputCollegeCopyColor) this.elStudioInputCollegeCopyColor.value = copyOpts.collegeCopyColor || '#be123c';
    if (this.elStudioInputCollegeCopyBg) this.elStudioInputCollegeCopyBg.value = copyOpts.collegeCopyBg || '#fff1f2';
    if (this.elStudioInputCollegeCopyBorder) this.elStudioInputCollegeCopyBorder.value = copyOpts.collegeCopyBorder || copyOpts.collegeCopyColor || '#be123c';
    if (this.elStudioSelectStudentCopyStyle) this.elStudioSelectStudentCopyStyle.value = copyOpts.studentCopyStyle || 'outline';
    if (this.elStudioSelectCollegeCopyStyle) this.elStudioSelectCollegeCopyStyle.value = copyOpts.collegeCopyStyle || 'outline';
    if (this.elStudioInputStudentCopySize) this.elStudioInputStudentCopySize.value = copyOpts.studentCopyFontSize ?? 8.5;
    if (this.elStudioInputCollegeCopySize) this.elStudioInputCollegeCopySize.value = copyOpts.collegeCopyFontSize ?? 8.5;

    const currentUnderline = s.underlineStyle || 'dotted';
    this.underlineRadios.forEach(r => { r.checked = r.value === currentUnderline; });
    if (this.elPhotoPositionSelect) this.elPhotoPositionSelect.value = s.photoPosition || 'right';

    this._renderStudioCopyBadgesPreview();
    this._renderLogoPreviews();
    this._renderHeaderLinesRepeater();
    this._renderReceiptFieldToggles();
    this._renderFooterControls();
    this._renderTab3LivePreviews();
  }

  _buildCopyPillHtml(copyBadgeLabel, copyBadgeKey = 'student', settings = this.engine.settings) {
    const label = String(copyBadgeLabel || '').trim();
    if (!label) return '';
    const copyOpts = { ...DEFAULT_SETTINGS.copyOptions, ...(settings?.copyOptions || {}) };
    const isCollege = copyBadgeKey === 'college';
    const color = isCollege ? (copyOpts.collegeCopyColor || '#be123c') : (copyOpts.studentCopyColor || '#1d4ed8');
    const styleKind = isCollege ? (copyOpts.collegeCopyStyle || 'outline') : (copyOpts.studentCopyStyle || 'outline');
    const borderCol = isCollege ? (copyOpts.collegeCopyBorder || color) : (copyOpts.studentCopyBorder || color);
    const fallbackBg = styleKind === 'solid' ? color : (styleKind === 'stamp' ? 'transparent' : `${color}14`);
    const bgCol = isCollege ? (copyOpts.collegeCopyBg || fallbackBg) : (copyOpts.studentCopyBg || fallbackBg);
    const fontSize = Number(isCollege ? (copyOpts.collegeCopyFontSize ?? 8.5) : (copyOpts.studentCopyFontSize ?? 8.5)) || 8.5;

    let styleCls = 'is-copy-outline';
    if (styleKind === 'solid') styleCls = 'is-copy-solid';
    else if (styleKind === 'stamp') styleCls = 'is-copy-stamp';
    const styleCss = `background-color: ${bgCol}; color: ${color}; border-color: ${borderCol}; font-size: ${fontSize}px;`;

    const copyVariantCls = isCollege ? 'is-copy-college' : 'is-copy-student';
    return `<div class="docreg-copy-pill ${copyVariantCls} ${styleCls}" style="${styleCss}">${this._escapeHtml(label)}</div>`;
  }

  _buildCornerBadgeHtml(student, settings = this.engine.settings) {
    const badgeVal = this.engine.getBadgeDisplayValue(student);
    const badgeSt = { ...(DEFAULT_SETTINGS.badgeStyle || {}), ...(settings?.badgeStyle || {}) };
    const rawShape = settings?.badgeShape || badgeSt.shape || 'stamp';
    const shapeCls = rawShape === 'square' ? 'box' : rawShape;
    const badgeLabel = settings?.badgeLabel || 'ROLL NO.';
    const borderStyle = badgeSt.borderStyle || (shapeCls === 'stamp' ? 'dashed' : 'solid');
    const borderColor = badgeSt.borderColor || settings?.sheetTheme?.borderColor || '#b45309';
    const lblColor = badgeSt.labelColor || settings?.sheetTheme?.accentColor || '#78350f';
    const numColor = badgeSt.numberColor || '#1c1917';
    const lblSize = Number(badgeSt.labelFontSize ?? 8) || 8;
    const numSize = Number(badgeSt.numberFontSize ?? 15.5) || 15.5;

    const wrapStyle = `border-style: ${borderStyle}; border-color: ${borderColor};`;
    const lblStyle = `font-size: ${lblSize}px; color: ${lblColor};`;
    const numStyle = `font-size: ${numSize}px; color: ${numColor};`;

    return `
      <div class="serial badge-shape-${shapeCls}" style="${wrapStyle}" title="Badge Value (${this._escapeHtml(settings?.badgeValueSource || 'rollNo')})">
        <span class="badge-lbl" style="${lblStyle}">${this._escapeHtml(badgeLabel)}</span>
        <span class="badge-num" style="${numStyle}">${this._escapeHtml(badgeVal)}</span>
      </div>
    `;
  }

  _renderStudioCopyBadgesPreview() {
    if (!this.elStudioCopyBadgesPreview) return;
    const s = this.engine.settings;
    const copyOpts = { ...DEFAULT_SETTINGS.copyOptions, ...(s.copyOptions || {}) };
    const copy1Label = copyOpts.studentCopyLabel || 'STUDENT COPY';
    const copy2Label = copyOpts.collegeCopyLabel || 'COLLEGE COPY';
    const p1 = this._buildCopyPillHtml(copy1Label, 'student', s);
    const p2 = this._buildCopyPillHtml(copy2Label, 'college', s);
    this.elStudioCopyBadgesPreview.innerHTML = `
      <div class="flex flex-col items-center gap-0.5">
        <span class="text-[8.5px] font-bold text-slate-400 uppercase">${copyOpts.studentCopyEnabled ? 'Copy 1 (Active)' : 'Copy 1 (Off)'}</span>
        <div class="${copyOpts.studentCopyEnabled ? '' : 'opacity-45'}">${p1}</div>
      </div>
      <div class="w-px h-6 bg-slate-200"></div>
      <div class="flex flex-col items-center gap-0.5">
        <span class="text-[8.5px] font-bold text-slate-400 uppercase">${copyOpts.collegeCopyEnabled ? 'Copy 2 (Active)' : 'Copy 2 (Off)'}</span>
        <div class="${copyOpts.collegeCopyEnabled ? '' : 'opacity-45'}">${p2}</div>
      </div>
    `;
  }

  _renderTab3LivePreviews() {
    const s = this.engine.settings;
    const student = this.engine.getActiveStudent() || this.engine.students[0];

    // 1. Live Header Strip Preview
    if (this.elTab3HeaderLivePreview) {
      const logoHtml = s.logoDataUrl
        ? `<img src="${s.logoDataUrl}" class="w-16 h-16 object-contain shrink-0">`
        : `<div class="w-14 h-14 rounded-lg bg-slate-100 border border-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0">SEAL</div>`;
      const badgeVal = this.engine.getBadgeDisplayValue(student);
      const shapeCls = s.badgeShape === 'stamp'
        ? 'rounded-md border-2 border-dashed px-2.5 py-1'
        : (s.badgeShape === 'box' ? 'rounded-sm border-2 px-2.5 py-1' : 'w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center');
      const headerBg = (s.sheetTheme?.headerBg && s.sheetTheme.headerBg !== 'transparent') ? s.sheetTheme.headerBg : 'transparent';

      const lines = (s.headerLines || []).filter(l => l.enabled !== false);
      const linesHtml = lines.map((l, i) => `
        <div style="font-size: ${Math.max(11, Math.min(18, l.size || 14))}px; font-weight: ${l.bold ? 'bold' : 'normal'}; font-style: ${l.italic ? 'italic' : 'normal'}; color: ${l.color || '#111'}; line-height: 1.25;">${this._escapeHtml(i === 0 ? (s.collegeName || l.text) : l.text)}</div>
      `).join('');

      const copyBadgeTxt = this.engine.getActiveReceiptCopies(s)[0]?.label || '';
      this.elTab3HeaderLivePreview.innerHTML = `
        ${logoHtml}
        <div class="flex-1 text-center px-3 py-1 rounded" style="background-color: ${headerBg}; font-family: ${s.sheetTheme?.fontFamily === 'sans' ? 'Arial, sans-serif' : 'Georgia, serif'};">
          ${linesHtml || `<div class="font-bold text-[15px] text-slate-900">${this._escapeHtml(s.collegeName)}</div>`}
        </div>
        <div class="flex flex-col items-center gap-1 shrink-0">
          <div class="${shapeCls} border-slate-900 text-center shrink-0">
            <div class="text-[8px] font-extrabold uppercase">${this._escapeHtml(s.badgeLabel || 'NO.')}</div>
            <div class="text-[13px] font-black">${this._escapeHtml(badgeVal)}</div>
          </div>
          ${copyBadgeTxt ? `<div class="px-1.5 py-0.5 rounded-full border border-slate-700 text-[8px] font-extrabold uppercase bg-white text-slate-800 max-w-[90px] truncate">${this._escapeHtml(copyBadgeTxt)}</div>` : ''}
        </div>
      `;
    }

    // 2. Live Footer Signature Preview
    if (this.elTab3FooterLivePreview) {
      const sig = s.signatures || {};
      const db = s.dateBlock || { enabled: true, label: 'DATE OF ADMISSION :' };
      const admDate = student?.admissionDate || formatDisplayDate(getTodayDateString());
      const cols = [];
      if (sig.clerk?.enabled !== false) {
        cols.push(`
          <div class="text-center w-44">
            <div class="border-b border-slate-800 mb-1"></div>
            <div class="text-[11px] font-bold">${this._escapeHtml(sig.clerk?.title || 'Dealing Clerk / Receiver')}</div>
            ${sig.clerk?.clerkName ? `<div class="text-[10px] text-slate-600">(${this._escapeHtml(sig.clerk.clerkName)})</div>` : ''}
            ${sig.clerk?.subtitle ? `<div class="text-[9px] text-slate-500">${this._escapeHtml(sig.clerk.subtitle)}</div>` : ''}
          </div>
        `);
      }
      if (sig.student?.enabled !== false) {
        const sub = sig.student?.autoSyncName !== false ? (student?.name || 'CANDIDATE NAME') : (sig.student?.subtitle || '');
        cols.push(`
          <div class="text-center w-44">
            <div class="border-b border-slate-800 mb-1"></div>
            <div class="text-[11px] font-bold">${this._escapeHtml(sig.student?.title || "Candidate's Signature")}</div>
            ${sub ? `<div class="text-[10px] font-bold text-slate-600 uppercase">(${this._escapeHtml(sub)})</div>` : ''}
          </div>
        `);
      }
      if (sig.principal?.enabled) {
        cols.push(`
          <div class="text-center w-44">
            <div class="border-b border-slate-800 mb-1"></div>
            <div class="text-[11px] font-bold">${this._escapeHtml(sig.principal?.title || 'Principal')}</div>
            ${sig.principal?.subtitle ? `<div class="text-[9.5px] text-slate-500">(${this._escapeHtml(sig.principal.subtitle)})</div>` : ''}
          </div>
        `);
      }
      this.elTab3FooterLivePreview.innerHTML = `
        <div class="space-y-3">
          <div class="flex flex-wrap items-end justify-between gap-4 pt-3">${cols.join('') || '<span class="text-[11px] text-slate-400">All signature blocks disabled</span>'}</div>
          ${db.enabled !== false ? `<div class="text-[11px] font-bold pt-2 border-t border-slate-200/70">${this._escapeHtml(db.label || 'DATE OF ADMISSION :')} ${this._escapeHtml(admDate)}</div>` : ''}
        </div>
      `;
    }
  }

  _renderLogoPreviews() {
    const dataUrl = this.engine.settings.logoDataUrl;
    if (this.elMasterLogoPreview) {
      this.elMasterLogoPreview.innerHTML = dataUrl
        ? `<img src="${dataUrl}" class="w-full h-full object-contain">`
        : 'SEAL';
    }
  }

  _renderHeaderLinesRepeater() {
    if (!this.elMasterHeaderLinesList) return;
    const lines = this.engine.settings.headerLines || [];

    this.elMasterHeaderLinesList.innerHTML = lines.map((line, idx) => `
      <div class="p-1.5 bg-surface-container/60 rounded-lg border border-outline-variant/40 text-[10px] space-y-1" data-idx="${idx}">
        <div class="flex items-center gap-1">
          <input type="checkbox" class="chk-line-enabled rounded text-primary shrink-0" ${line.enabled !== false ? 'checked' : ''} title="Toggle Line">
          <span class="px-1 py-0.5 rounded bg-surface text-[9px] font-mono-code font-bold text-secondary shrink-0">${idx === 0 ? 'College' : 'L' + (idx + 1)}</span>
          <input type="number" class="input-line-size w-12 px-1 py-0.5 text-center rounded bg-surface border border-outline-variant/40 font-mono-code text-[10px]" value="${line.size || (idx === 0 ? 20 : 18)}" min="9" max="32" title="Font Size (px)">
          <span class="text-[9px] text-secondary">px</span>
          <input type="color" class="input-line-color w-6 h-5 p-0 rounded border border-outline-variant/40 cursor-pointer" value="${line.color || '#111111'}" title="Text Color">
          <button type="button" class="btn-line-bold px-1.5 py-0.5 rounded border text-[9.5px] font-extrabold cursor-pointer ${line.bold ? 'bg-primary text-white border-primary' : 'bg-surface text-secondary border-outline-variant/40'}" title="Toggle Bold">B</button>
          <button type="button" class="btn-line-italic px-1.5 py-0.5 rounded border text-[9.5px] italic font-serif cursor-pointer ${line.italic ? 'bg-primary text-white border-primary' : 'bg-surface text-secondary border-outline-variant/40'}" title="Toggle Italic">I</button>
          <button type="button" class="btn-remove-line ml-auto p-0.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer ${idx === 0 ? 'opacity-30 pointer-events-none' : ''}" title="${idx === 0 ? 'Primary College Name cannot be deleted' : 'Delete Line'}">
            <span class="material-symbols-outlined text-[14px]">delete</span>
          </button>
        </div>
        <input type="text" class="input-line-text w-full px-2 py-1 font-bold rounded bg-surface border border-outline-variant/40 outline-none text-[10.5px]" value="${this._escapeHtml(idx === 0 ? (this.engine.settings.collegeName || line.text) : line.text)}">
      </div>
    `).join('');

    const syncHeaderToCanvasEls = () => {
      const s = this.engine.settings;
      const canvasEls = JSON.parse(JSON.stringify(s.canvasTemplate?.elements || DEFAULT_CANVAS_ELEMENTS));
      if (lines[0] && canvasEls.collegeName) {
        canvasEls.collegeName.fontSize = lines[0].size || 20;
        canvasEls.collegeName.color = lines[0].color || '#0d3859';
        canvasEls.collegeName.bold = lines[0].bold !== false;
        canvasEls.collegeName.italic = Boolean(lines[0].italic);
      }
      if (lines[1] && canvasEls.headerSubtitles) {
        canvasEls.headerSubtitles.fontSize = lines[1].size || 18;
        canvasEls.headerSubtitles.color = lines[1].color || '#111111';
      }
      return { ...(s.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate), elements: canvasEls };
    };

    this.elMasterHeaderLinesList.querySelectorAll('[data-idx]').forEach(row => {
      const idx = parseInt(row.dataset.idx, 10);
      row.querySelector('.input-line-text')?.addEventListener('input', (e) => {
        lines[idx].text = e.target.value;
        const patch = { headerLines: lines };
        if (idx === 0) patch.collegeName = e.target.value;
        this.engine.saveSettings(patch);
        this._renderTab3LivePreviews();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.input-line-size')?.addEventListener('input', (e) => {
        lines[idx].size = Math.max(9, Math.min(32, parseInt(e.target.value, 10) || (idx === 0 ? 20 : 18)));
        this.engine.saveSettings({ headerLines: lines, canvasTemplate: syncHeaderToCanvasEls() });
        this._renderTab3LivePreviews();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.input-line-color')?.addEventListener('input', (e) => {
        lines[idx].color = e.target.value;
        this.engine.saveSettings({ headerLines: lines, canvasTemplate: syncHeaderToCanvasEls() });
        this._renderTab3LivePreviews();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.chk-line-enabled')?.addEventListener('change', (e) => {
        lines[idx].enabled = e.target.checked;
        this.engine.saveSettings({ headerLines: lines });
        this._renderTab3LivePreviews();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.btn-line-bold')?.addEventListener('click', () => {
        lines[idx].bold = !lines[idx].bold;
        this.engine.saveSettings({ headerLines: lines, canvasTemplate: syncHeaderToCanvasEls() });
        this._renderHeaderLinesRepeater();
        this._renderTab3LivePreviews();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.btn-line-italic')?.addEventListener('click', () => {
        lines[idx].italic = !lines[idx].italic;
        this.engine.saveSettings({ headerLines: lines, canvasTemplate: syncHeaderToCanvasEls() });
        this._renderHeaderLinesRepeater();
        this._renderTab3LivePreviews();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });

      row.querySelector('.btn-remove-line')?.addEventListener('click', () => {
        if (idx === 0) return;
        lines.splice(idx, 1);
        this.engine.saveSettings({ headerLines: lines });
        this._renderHeaderLinesRepeater();
        this._renderTab3LivePreviews();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });
    });
  }

  _getAllReceiptFieldDefinitions() {
    const deletedSet = new Set(this.engine.settings.deletedBuiltInFields || []);
    const colLabels = this.engine.settings.fieldColumnLabels || {};
    const builtIn = [
      { key: 'name', label: colLabels.name || 'Student Name', labelKey: 'studentName', fallback: 'NAME OF STUDENT', isCustom: false },
      { key: 'course', label: colLabels.course || 'Course', labelKey: 'course', fallback: 'COURSE', isCustom: false },
      { key: 'aadhaarNo', label: colLabels.aadhaarNo || 'Aadhaar Card No.', labelKey: 'aadhaarNo', fallback: 'AADHAAR CARD NO.', isCustom: false },
      { key: 'rollNo', label: colLabels.rollNo || 'Roll No.', labelKey: 'rollNo', fallback: 'ROLL NO.', isCustom: false },
      { key: 'admissionNo', label: colLabels.admissionNo || 'Admission No.', labelKey: 'admissionNo', fallback: 'ADMISSION NO.', isCustom: false },
      { key: 'dob', label: colLabels.dob || 'Date of Birth', labelKey: 'dob', fallback: 'DATE OF BIRTH', isCustom: false },
      { key: 'category', label: colLabels.category || 'Category', labelKey: 'category', fallback: 'CATEGORY', isCustom: false },
      { key: 'year', label: colLabels.year || 'Academic Year', labelKey: 'year', fallback: 'ACADEMIC YEAR', isCustom: false },
      { key: 'photo', label: 'Student Photo', labelKey: null, fallback: '', isCustom: false }
    ].filter(f => !deletedSet.has(f.key));

    const custom = (this.engine.settings.customColumns || []).map(c => ({
      key: c.key,
      label: c.label,
      labelKey: c.key,
      fallback: c.label.toUpperCase(),
      isCustom: true
    }));
    return [...builtIn, ...custom];
  }

  _autoDistributeFieldsIntoLines(linesCount = 2) {
    const allFields = this._getAllReceiptFieldDefinitions().filter(f => f.key !== 'photo');
    const visible = this.engine.settings.visibleReceiptFields || {};
    const curArr = this.engine.settings.studentFieldsArrangement || { linesCount: 2, order: [], lines: {} };
    const orderSet = new Set(allFields.map(f => f.key));
    const ordered = [
      ...(curArr.order || []).filter(k => orderSet.has(k)),
      ...allFields.map(f => f.key).filter(k => !(curArr.order || []).includes(k))
    ];
    const enabledOrdered = ordered.filter(k => Boolean(visible[k]));
    const nextLines = { ...(curArr.lines || {}) };
    const perLine = Math.max(1, Math.ceil(enabledOrdered.length / linesCount));
    enabledOrdered.forEach((k, idx) => {
      nextLines[k] = Math.min(linesCount, Math.floor(idx / perLine) + 1);
    });
    this.engine.setFieldArrangement({ linesCount, order: ordered, lines: nextLines });
  }

  _renderSectionBFieldsArranger() {
    const s = this.engine.settings;
    const arr = s.studentFieldsArrangement || { linesCount: 2, order: [], lines: {} };
    const colsMode = s.studentFieldsLayout === '2-col' ? '2-col' : '1-col';
    const colsCount = colsMode === '2-col' ? 2 : 1;
    const allFields = this._getAllReceiptFieldDefinitions().filter(f => f.key !== 'photo');
    const fieldMap = new Map(allFields.map(f => [f.key, f]));
    const visible = s.visibleReceiptFields || {};
    const labels = s.labels || {};
    const student = this.engine.getActiveStudent() || this.engine.students[0];

    this.arrLinesBtns?.forEach(btn => {
      const active = parseInt(btn.dataset.lines, 10) === colsCount;
      btn.className = active
        ? 'btn-tab3-arr-lines px-2.5 py-0.5 rounded font-bold border border-primary bg-primary text-white cursor-pointer'
        : 'btn-tab3-arr-lines px-2.5 py-0.5 rounded font-bold border border-outline-variant/40 bg-surface text-secondary hover:bg-surface-container cursor-pointer';
    });

    const otherOrderedEnabled = [
      ...(arr.order || []).filter(k => k !== 'name' && fieldMap.has(k) && visible[k]),
      ...allFields.map(f => f.key).filter(k => k !== 'name' && visible[k] && !(arr.order || []).includes(k))
    ];
    const hasNameVisible = Boolean(visible.name && fieldMap.has('name'));

    if (this.elTab3FieldsArrangerRows) {
      if (!hasNameVisible && otherOrderedEnabled.length === 0) {
        this.elTab3FieldsArrangerRows.innerHTML = `<div class="text-[10.5px] text-secondary italic py-1">No student fields enabled yet. Tick fields above to arrange & preview.</div>`;
      } else {
        const line1Html = hasNameVisible ? `
          <div class="flex items-center gap-2 p-1.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[10px]">
            <span class="px-1.5 py-0.5 rounded bg-primary text-white font-mono-code font-bold shrink-0">Line 1 (Full)</span>
            <div class="flex-1 px-2.5 py-1 rounded bg-white dark:bg-slate-800 border border-primary/40 font-extrabold text-on-surface flex items-center justify-between">
              <span>${this._escapeHtml(fieldMap.get('name').label)}</span>
              <span class="text-[9px] text-primary font-mono-code">Pinned Full-Width Line 1</span>
            </div>
          </div>
        ` : '';

        const gridCellsHtml = otherOrderedEnabled.length > 0 ? `
          <div class="p-1.5 rounded-lg bg-surface-container-low border border-outline-variant/30 space-y-1">
            <div class="flex items-center justify-between text-[9.5px] text-secondary font-bold px-0.5">
              <span>Line 2+ Grid (${colsCount === 2 ? '2 Columns — Drag any cell to swap & lock' : '1 Column — Drag vertically to reorder'})</span>
            </div>
            <div class="grid ${colsCount === 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">
              ${otherOrderedEnabled.map((k, idx) => {
                const def = fieldMap.get(k);
                return `
                  <div class="arr-drag-cell flex items-center justify-between gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-800 border border-primary/40 shadow-2xs text-[10.5px] font-bold text-on-surface cursor-grab active:cursor-grabbing" draggable="true" data-key="${k}" data-idx="${idx}">
                    <div class="flex items-center gap-1 min-w-0">
                      <span class="material-symbols-outlined text-[13px] text-slate-400">drag_indicator</span>
                      <span class="truncate">${this._escapeHtml(def.label)}</span>
                    </div>
                    <div class="flex items-center gap-0.5 shrink-0">
                      <button type="button" class="btn-arr-move px-1 text-slate-500 hover:text-primary cursor-pointer" data-key="${k}" data-dir="-1" title="Move Earlier">◀</button>
                      <button type="button" class="btn-arr-move px-1 text-slate-500 hover:text-primary cursor-pointer" data-key="${k}" data-dir="1" title="Move Later">▶</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : '';

        this.elTab3FieldsArrangerRows.innerHTML = line1Html + gridCellsHtml;

        const swapFieldKeys = (keyA, keyB) => {
          if (!keyA || !keyB || keyA === keyB) return;
          const fullOrder = [
            ...(arr.order || []).filter(k => fieldMap.has(k)),
            ...allFields.map(f => f.key).filter(k => !(arr.order || []).includes(k))
          ];
          const idxA = fullOrder.indexOf(keyA);
          const idxB = fullOrder.indexOf(keyB);
          if (idxA === -1 || idxB === -1) return;
          [fullOrder[idxA], fullOrder[idxB]] = [fullOrder[idxB], fullOrder[idxA]];
          this.engine.setFieldArrangement({ order: fullOrder });
          this.engine.syncFieldArrangementToCanvas(colsMode);
          this._renderSectionBFieldsArranger();
          this._renderLayoutStudioCanvas();
          this._renderLiveReceiptPreview();
        };

        this.elTab3FieldsArrangerRows.querySelectorAll('.btn-arr-move').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const key = btn.dataset.key;
            const dir = parseInt(btn.dataset.dir, 10);
            const curPos = otherOrderedEnabled.indexOf(key);
            const swapPos = curPos + dir;
            if (curPos === -1 || swapPos < 0 || swapPos >= otherOrderedEnabled.length) return;
            swapFieldKeys(key, otherOrderedEnabled[swapPos]);
          });
        });

        let dragKey = null;
        this.elTab3FieldsArrangerRows.querySelectorAll('.arr-drag-cell').forEach(cell => {
          cell.addEventListener('dragstart', (e) => {
            dragKey = cell.dataset.key;
            cell.classList.add('opacity-50');
            if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
          });
          cell.addEventListener('dragend', () => {
            cell.classList.remove('opacity-50');
            dragKey = null;
          });
          cell.addEventListener('dragover', (e) => {
            e.preventDefault();
            cell.classList.add('ring-2', 'ring-primary');
          });
          cell.addEventListener('dragleave', () => {
            cell.classList.remove('ring-2', 'ring-primary');
          });
          cell.addEventListener('drop', (e) => {
            e.preventDefault();
            cell.classList.remove('ring-2', 'ring-primary');
            const targetKey = cell.dataset.key;
            if (dragKey && targetKey && dragKey !== targetKey) {
              swapFieldKeys(dragKey, targetKey);
              toast.success('Swapped & locked cell position!');
            }
          });
        });
      }
    }

    if (this.elTab3FieldsLivePreview) {
      if (!hasNameVisible && otherOrderedEnabled.length === 0) {
        this.elTab3FieldsLivePreview.innerHTML = `<span class="text-slate-400 italic">No enabled fields selected.</span>`;
      } else {
        const renderChip = (k) => {
          const def = fieldMap.get(k);
          const lbl = labels[k] || (k === 'name' ? (labels.studentName || 'NAME OF STUDENT') : def.label.toUpperCase());
          const val = this._getStudentFieldDisplayValue(student, k) || 'Sample Value';
          return `<div class="truncate"><strong>&bull; ${this._escapeHtml(lbl)} :-</strong> <span class="underline decoration-dotted font-semibold">${this._escapeHtml(val)}</span></div>`;
        };
        const line1Preview = hasNameVisible ? `<div class="mb-1">${renderChip('name')}</div>` : '';
        const gridPreview = otherOrderedEnabled.length > 0
          ? `<div class="grid ${colsCount === 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-x-4 gap-y-1">${otherOrderedEnabled.map(renderChip).join('')}</div>`
          : '';
        this.elTab3FieldsLivePreview.innerHTML = line1Preview + gridPreview;
      }
    }
  }

  _renderReceiptFieldToggles() {
    const visible = this.engine.settings.visibleReceiptFields || {};
    const labels = this.engine.settings.labels || {};
    const deletedSet = new Set(this.engine.settings.deletedBuiltInFields || []);
    const allFields = this._getAllReceiptFieldDefinitions();

    // Render Restore Pill Bar if user previously deleted any built-in column
    if (this.elTab3DeletedFieldsRestoreBar) {
      const deletedBuiltIns = [
        { key: 'course', label: 'Course' },
        { key: 'aadhaarNo', label: 'Aadhaar Card No.' },
        { key: 'rollNo', label: 'Roll No.' },
        { key: 'admissionNo', label: 'Admission No.' },
        { key: 'dob', label: 'Date of Birth' },
        { key: 'category', label: 'Category' },
        { key: 'year', label: 'Academic Year' },
        { key: 'photo', label: 'Student Photo' },
        { key: 'name', label: 'Student Name' }
      ].filter(b => deletedSet.has(b.key));

      if (deletedBuiltIns.length > 0) {
        this.elTab3DeletedFieldsRestoreBar.classList.remove('hidden');
        this.elTab3DeletedFieldsRestoreBar.innerHTML = `
          <span class="font-bold text-amber-800 dark:text-amber-300">Deleted Fields:</span>
          ${deletedBuiltIns.map(b => `
            <button type="button" class="btn-restore-builtin-field px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-amber-300 text-amber-900 dark:text-amber-200 font-bold hover:bg-amber-100 cursor-pointer" data-key="${b.key}">
              + Restore ${this._escapeHtml(b.label)}
            </button>
          `).join('')}
        `;
        this.elTab3DeletedFieldsRestoreBar.querySelectorAll('.btn-restore-builtin-field').forEach(btn => {
          btn.addEventListener('click', () => {
            this.engine.restoreBuiltInField(btn.dataset.key);
            this._renderAll();
            toast.success('Restored field to BOTH Student List & Receipt!');
          });
        });
      } else {
        this.elTab3DeletedFieldsRestoreBar.classList.add('hidden');
        this.elTab3DeletedFieldsRestoreBar.innerHTML = '';
      }
    }

    if (this.elReceiptFieldCheckboxes) {
      this.elReceiptFieldCheckboxes.innerHTML = allFields.map(f => {
        const checked = visible[f.key] !== false && visible[f.key] !== undefined ? Boolean(visible[f.key]) : false;
        const displayLabel = f.labelKey
          ? (labels[f.labelKey] || labels[f.key] || f.fallback)
          : '';
        return `
          <div class="p-2 rounded-xl border ${checked ? 'border-primary/45 bg-primary/5' : 'border-outline-variant/30 bg-surface-container-low'} space-y-1.5 transition-colors">
            <div class="flex items-center justify-between gap-1.5">
              <label class="flex items-center gap-1.5 min-w-0 cursor-pointer flex-1">
                <input type="checkbox" class="chk-receipt-field-toggle rounded text-primary" data-field-key="${f.key}" ${checked ? 'checked' : ''}>
                <span class="font-bold text-on-surface truncate text-[11px]">${this._escapeHtml(f.label)}</span>
                ${f.isCustom ? `<span class="text-[9px] px-1 py-0.2 rounded bg-blue-100 text-blue-700 font-mono-code font-bold shrink-0">Custom</span>` : ''}
              </label>
              <div class="flex items-center gap-0.5 shrink-0">
                ${f.key !== 'photo' ? `
                  <button type="button" class="btn-edit-receipt-field p-1 rounded text-amber-700 hover:bg-amber-100 cursor-pointer" data-field-key="${f.key}" data-current-label="${this._escapeHtml(f.label)}" title="Rename Field & Student List Column (2-Way Sync)">
                    <span class="material-symbols-outlined text-[14px]">edit</span>
                  </button>
                ` : ''}
                ${f.key !== 'name' ? `
                  <button type="button" class="btn-delete-receipt-field p-1 rounded text-rose-600 hover:bg-rose-100 cursor-pointer" data-field-key="${f.key}" data-field-label="${this._escapeHtml(f.label)}" title="Delete from BOTH Receipt Fields & Student List">
                    <span class="material-symbols-outlined text-[14px]">delete</span>
                  </button>
                ` : ''}
              </div>
            </div>
            ${f.labelKey ? `
              <input type="text" class="input-receipt-field-label w-full px-2 py-1 text-[10.5px] font-bold rounded bg-surface border border-outline-variant/40 focus:border-primary outline-none" data-field-key="${f.key}" data-label-key="${f.labelKey}" data-custom="${f.isCustom ? '1' : '0'}" value="${this._escapeHtml(displayLabel)}" placeholder="Display label on receipt...">
            ` : '<div class="text-[10px] text-secondary italic px-0.5">Shows Student Passport Photo Box</div>'}
          </div>
        `;
      }).join('');

      this.elReceiptFieldCheckboxes.querySelectorAll('.chk-receipt-field-toggle').forEach(chk => {
        chk.addEventListener('change', () => {
          this.engine.toggleReceiptField(chk.dataset.fieldKey, chk.checked);
          if (chk.dataset.fieldKey && chk.dataset.fieldKey !== 'photo') {
            this.studioSelectedFieldElId = `field_${chk.dataset.fieldKey}`;
            this.studioSelectedElId = this.studioSelectedFieldElId;
            this._renderStudioInspectorState();
          }
          this._renderReceiptFieldToggles();
          this._renderLayoutStudioCanvas();
          this._renderLiveReceiptPreview();
        });
      });

      this.elReceiptFieldCheckboxes.querySelectorAll('.input-receipt-field-label').forEach(inp => {
        inp.addEventListener('focus', () => {
          const fk = inp.dataset.fieldKey;
          if (fk && fk !== 'photo') {
            this.studioSelectedFieldElId = `field_${fk}`;
            this.studioSelectedElId = this.studioSelectedFieldElId;
            this._renderStudioInspectorState();
            this._renderLayoutStudioCanvas();
          }
        });
      });

      this.elReceiptFieldCheckboxes.querySelectorAll('.btn-edit-receipt-field').forEach(btn => {
        btn.addEventListener('click', async () => {
          const cur = btn.dataset.currentLabel || '';
          const next = await this._openInAppPromptModal({
            title: 'Rename Receipt Field',
            label: 'Field Label (syncs 2-way to Student List column & Receipt):',
            value: cur
          });
          if (next && next.trim()) {
            this.engine.renameReceiptField(btn.dataset.fieldKey, next.trim());
            this._renderAll();
            this._renderHeaderAndFooterTab();
            this._renderLayoutStudioCanvas();
            toast.success(`Renamed to "${next.trim()}" across Receipt & Student List!`);
          }
        });
      });

      this.elReceiptFieldCheckboxes.querySelectorAll('.btn-delete-receipt-field').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.fieldKey;
          const lbl = btn.dataset.fieldLabel || key;
          this.engine.deleteReceiptField(key);
          this._renderAll();
          this._renderHeaderAndFooterTab();
          this._renderLayoutStudioCanvas();
          toast.info(`Deleted "${lbl}" from BOTH Receipt Fields & Student List!`);
        });
      });

      this.elReceiptFieldCheckboxes.querySelectorAll('.input-receipt-field-label').forEach(inp => {
        inp.addEventListener('input', (e) => {
          const key = inp.dataset.fieldKey;
          const labelKey = inp.dataset.labelKey;
          const isCustom = inp.dataset.custom === '1';
          const newVal = e.target.value;
          if (isCustom) {
            this.engine.updateCustomColumnLabel(key, newVal || key);
            this._renderCustomColumnsPills();
            this._renderSpreadsheetRoster();
          } else {
            const nextLabels = { ...(this.engine.settings.labels || {}), [labelKey]: newVal };
            if (labelKey === 'studentName') nextLabels.name = newVal;
            this.engine.saveSettings({ labels: nextLabels });
          }
          this._renderSectionBFieldsArranger();
          this._renderLayoutStudioCanvas();
          this._renderLiveReceiptPreview();
        });
      });
    }

    this._renderSectionBFieldsArranger();
  }

  _renderFooterControls() {
    const sig = this.engine.settings.signatures || {};
    const dateBlock = this.engine.settings.dateBlock || { enabled: true, label: 'DATE OF ADMISSION :' };

    if (this.chkFooterClerkEnabled) this.chkFooterClerkEnabled.checked = sig.clerk?.enabled !== false;
    if (this.inputFooterClerkTitle) this.inputFooterClerkTitle.value = sig.clerk?.title || sig.clerk?.label || 'Clerk / Receiver';
    if (this.inputFooterClerkName) this.inputFooterClerkName.value = sig.clerk?.clerkName || 'RAJESH PATIL';
    if (this.inputFooterClerkSubtitle) this.inputFooterClerkSubtitle.value = sig.clerk?.subtitle ?? '';

    if (this.chkFooterStudentEnabled) this.chkFooterStudentEnabled.checked = sig.student?.enabled !== false;
    if (this.inputFooterStudentTitle) this.inputFooterStudentTitle.value = sig.student?.title || sig.student?.label || "Candidate's Signature";
    if (this.chkFooterStudentAutoName) this.chkFooterStudentAutoName.checked = sig.student?.autoSyncName !== false;
    if (this.inputFooterStudentSubtitle) this.inputFooterStudentSubtitle.value = sig.student?.subtitle || '';

    if (this.chkFooterPrincipalEnabled) this.chkFooterPrincipalEnabled.checked = sig.principal?.enabled !== false;
    if (this.inputFooterPrincipalTitle) this.inputFooterPrincipalTitle.value = sig.principal?.title || sig.principal?.label || 'PRINCIPAL';
    if (this.inputFooterPrincipalSubtitle) this.inputFooterPrincipalSubtitle.value = sig.principal?.subtitle ?? 'DR. S. K. DESHMUKH';

    if (this.chkFooterDateEnabled) this.chkFooterDateEnabled.checked = dateBlock.enabled !== false;
    if (this.inputFooterDateLabel) this.inputFooterDateLabel.value = dateBlock.label || 'DATE OF ADMISSION :';
  }

  // --- TAB 4: ELEMENT DESIGNER & PAGE FIT ---

  _renderDesignerTab() {
    const s = this.engine.settings;
    const labels = s.labels || {};
    const canvas = s.canvasTemplate || {};

    if (this.elModalActiveTemplateBadge) {
      this.elModalActiveTemplateBadge.textContent = `Active: ${canvas.activeMasterTemplateName || 'Imperial Gold Diploma'}`;
    }

    if (this.elMasterTemplateSelect) {
      const savedNames = Object.keys(s.savedTemplatePresets || {});
      const builtInHtml = PREMIUM_LAYOUT_TEMPLATES.map(t => `
        <option value="${this._escapeHtml(t.name)}" ${t.name === canvas.activeMasterTemplateName ? 'selected' : ''}>★ ${this._escapeHtml(t.name)} (${this._escapeHtml(t.category)})</option>
      `).join('');
      const savedHtml = savedNames.map(n => `
        <option value="${this._escapeHtml(n)}" ${n === canvas.activeMasterTemplateName ? 'selected' : ''}>Saved: ${this._escapeHtml(n)}</option>
      `).join('');
      this.elMasterTemplateSelect.innerHTML = `<option value="Default Imperial Gold">Default: Imperial Gold Diploma</option>${builtInHtml}${savedHtml}`;
    }

    // Dynamic 1-to-1 Synced Student Field Labels (Built-in + Custom Columns)
    if (this.elDynamicElementLabelInputs) {
      const builtInFields = [
        { key: 'studentName', title: 'Student Name Label', fallback: 'NAME OF STUDENT', isCustom: false },
        { key: 'admissionNo', title: 'Admission No Label', fallback: 'ADMISSION NO.', isCustom: false },
        { key: 'rollNo', title: 'Roll / PRN No Label', fallback: 'ROLL NO.', isCustom: false },
        { key: 'aadhaarNo', title: 'Aadhaar Card Label', fallback: 'AADHAAR CARD NO.', isCustom: false },
        { key: 'dob', title: 'Date of Birth Label', fallback: 'DATE OF BIRTH', isCustom: false },
        { key: 'course', title: 'Course Label', fallback: 'COURSE', isCustom: false },
        { key: 'category', title: 'Category Label', fallback: 'CATEGORY', isCustom: false },
        { key: 'year', title: 'Academic Year Label', fallback: 'ACADEMIC YEAR', isCustom: false }
      ];
      const customFields = (s.customColumns || []).map(c => ({
        key: c.key,
        id: c.id,
        title: `${c.label} [Custom]`,
        fallback: c.label.toUpperCase(),
        isCustom: true
      }));
      const allLabelDefs = [...builtInFields, ...customFields];

      if (this.elElementsSyncCountBadge) {
        this.elElementsSyncCountBadge.textContent = `${allLabelDefs.length} Fields (${customFields.length} Custom)`;
      }

      this.elDynamicElementLabelInputs.innerHTML = allLabelDefs.map(f => {
        const val = labels[f.key] || (f.key === 'studentName' ? (labels.name || f.fallback) : f.fallback);
        return `
          <div class="space-y-1">
            <label class="block font-bold ${f.isCustom ? 'text-primary' : 'text-secondary'} truncate" title="${this._escapeHtml(f.title)}">${this._escapeHtml(f.title)}:</label>
            <input type="text" class="docreg-dynamic-el-label-input w-full px-2.5 py-1 font-bold rounded bg-surface border ${f.isCustom ? 'border-primary/40' : 'border-outline-variant/40'}" data-key="${this._escapeHtml(f.key)}" data-custom="${f.isCustom ? '1' : '0'}" value="${this._escapeHtml(val)}">
          </div>
        `;
      }).join('');

      this.elDynamicElementLabelInputs.querySelectorAll('.docreg-dynamic-el-label-input').forEach(inp => {
        inp.addEventListener('input', (e) => {
          const key = inp.dataset.key;
          const isCustom = inp.dataset.custom === '1';
          const newVal = e.target.value;
          if (isCustom) {
            this.engine.updateCustomColumnLabel(key, newVal || key);
            this._renderCustomColumnsPills();
            this._renderSpreadsheetRoster();
            this._renderReceiptFieldToggles();
          } else {
            const nextLabels = { ...(this.engine.settings.labels || {}), [key]: newVal };
            if (key === 'studentName') nextLabels.name = newVal;
            this.engine.saveSettings({ labels: nextLabels });
          }
          this._renderLiveReceiptPreview();
        });
      });
    }

    if (this.chkShowUnderline) this.chkShowUnderline.checked = s.showUnderline !== false;
    const copyOpts = { ...DEFAULT_SETTINGS.copyOptions, ...(s.copyOptions || {}) };
    if (this.elInputStudentCopyLabel) this.elInputStudentCopyLabel.value = copyOpts.studentCopyLabel || 'STUDENT COPY';
    if (this.elInputCollegeCopyLabel) this.elInputCollegeCopyLabel.value = copyOpts.collegeCopyLabel || 'COLLEGE COPY';
    if (this.elStudioInputStudentCopyColor) this.elStudioInputStudentCopyColor.value = copyOpts.studentCopyColor || '#1d4ed8';
    if (this.elStudioInputStudentCopyBg) this.elStudioInputStudentCopyBg.value = copyOpts.studentCopyBg || '#eff6ff';
    if (this.elStudioInputStudentCopyBorder) this.elStudioInputStudentCopyBorder.value = copyOpts.studentCopyBorder || copyOpts.studentCopyColor || '#1d4ed8';
    if (this.elStudioInputCollegeCopyColor) this.elStudioInputCollegeCopyColor.value = copyOpts.collegeCopyColor || '#be123c';
    if (this.elStudioInputCollegeCopyBg) this.elStudioInputCollegeCopyBg.value = copyOpts.collegeCopyBg || '#fff1f2';
    if (this.elStudioInputCollegeCopyBorder) this.elStudioInputCollegeCopyBorder.value = copyOpts.collegeCopyBorder || copyOpts.collegeCopyColor || '#be123c';
    const currentUnderline = s.underlineStyle || 'dotted';
    this.underlineRadios.forEach(r => { r.checked = r.value === currentUnderline; });
    if (this.elPhotoPositionSelect) this.elPhotoPositionSelect.value = s.photoPosition || 'right';

    const currentStyle = s.tableStyle || 'academic';
    this.modalTableStyleOptions.forEach(card => {
      const style = card.dataset.style;
      const isChecked = style === currentStyle;
      const radio = card.querySelector('input[type="radio"]');
      if (radio) radio.checked = isChecked;
      card.className = isChecked
        ? 'table-style-option flex items-center justify-between p-2 rounded-lg border border-primary bg-primary/5 cursor-pointer'
        : 'table-style-option flex items-center justify-between p-2 rounded-lg border border-outline-variant/40 hover:bg-surface-container cursor-pointer';
    });

    if (this.sliderRowHeightModal) this.sliderRowHeightModal.value = s.rowHeight || 9.0;
    if (this.labelRowHeightModal) this.labelRowHeightModal.textContent = `${(s.rowHeight || 9.0).toFixed(1)} mm`;
    if (this.sliderFontSizeModal) this.sliderFontSizeModal.value = s.tableFontSize || 12.5;
    if (this.labelFontSizeModal) this.labelFontSizeModal.textContent = `${(s.tableFontSize || 12.5).toFixed(1)} px`;
    if (this.sliderSigGapModal) this.sliderSigGapModal.value = s.signatureGap || 45;
    if (this.labelSigGapModal) this.labelSigGapModal.textContent = `${s.signatureGap || 45} mm`;
    if (this.sliderSideMarginModal) this.sliderSideMarginModal.value = s.tableSide || 6;
    if (this.labelSideMarginModal) this.labelSideMarginModal.textContent = `${s.tableSide || 6} mm`;
  }

  // --- DEDICATED VISUAL A4 LAYOUT STUDIO CONTROLLER ---

  _openInAppPromptModal({ title = 'Edit Value', label = 'Enter value:', value = '', confirmText = 'Save Changes' } = {}) {
    if (!this.elCustomPromptModal || !this.elCustomPromptInput) {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      let settled = false;
      if (this.elCustomPromptTitle) this.elCustomPromptTitle.textContent = title;
      if (this.elCustomPromptLabel) this.elCustomPromptLabel.textContent = label;
      if (this.elCustomPromptConfirmBtn) this.elCustomPromptConfirmBtn.textContent = confirmText;
      this.elCustomPromptInput.value = value || '';

      const finish = (result) => {
        if (settled) return;
        settled = true;
        this.elCustomPromptModal.classList.add('hidden');
        this.elCustomPromptConfirmBtn?.removeEventListener('click', onConfirm);
        this.elCustomPromptCancelBtn?.removeEventListener('click', onCancel);
        this.elCustomPromptCloseBtn?.removeEventListener('click', onCancel);
        this.elCustomPromptInput?.removeEventListener('keydown', onKeyDown);
        resolve(result);
      };
      const onConfirm = () => finish(this.elCustomPromptInput.value);
      const onCancel = () => finish(null);
      const onKeyDown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onConfirm();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        }
      };

      this.elCustomPromptConfirmBtn?.addEventListener('click', onConfirm);
      this.elCustomPromptCancelBtn?.addEventListener('click', onCancel);
      this.elCustomPromptCloseBtn?.addEventListener('click', onCancel);
      this.elCustomPromptInput?.addEventListener('keydown', onKeyDown);

      this.elCustomPromptModal.classList.remove('hidden');
      setTimeout(() => {
        this.elCustomPromptInput?.focus();
        this.elCustomPromptInput?.select();
      }, 30);
    });
  }

  _openLayoutStudioModal() {
    if (!this.elLayoutStudioModal) return;
    // Strict Explicit Save Guard: snapshot settings before opening Studio
    this._studioBackupSnapshot = JSON.parse(JSON.stringify(this.engine.settings));
    this._studioCommitted = false;

    if (!this.engine.settings.canvasTemplate?.useCustomLayout) {
      this.engine.saveSettings({
        canvasTemplate: {
          ...(this.engine.settings.canvasTemplate || {}),
          useCustomLayout: true
        }
      });
    }
    this._setStudioActiveAccordion('themes');
    this.elLayoutStudioModal.classList.remove('hidden');
    this._renderLayoutStudioModal();
  }

  _setStudioActiveAccordion(secName) {
    if (!this.elStudioLeftSettingsPane) return;
    this.elStudioLeftSettingsPane.querySelectorAll('.docreg-studio-acc-item').forEach(item => {
      const match = Boolean(secName && item.dataset.studioSec === secName);
      item.classList.toggle('is-open', match);
      const badge = item.querySelector('.docreg-studio-acc-state');
      if (badge) badge.textContent = match ? '−' : '+';
    });
  }

  _closeLayoutStudioModal(lockTemplate = false) {
    if (!this.elLayoutStudioModal) return;
    // Discard any unapplied Studio changes if user hits Close (×) / Esc / Cancel without clicking Lock & Apply
    if (!this._studioCommitted && this._studioBackupSnapshot) {
      this.engine.saveSettings(this._studioBackupSnapshot);
      this._studioBackupSnapshot = null;
      toast.info('Discarded unsaved Studio changes — Master Template unchanged');
    }
    if (lockTemplate) {
      this.engine.setCanvasUnlocked(false);
    }
    this.elLayoutStudioModal.classList.add('hidden');
    this._renderAll();
  }

  _lockAndApplyStudioLayout() {
    this._studioCommitted = true;
    this._studioBackupSnapshot = null;
    const canvas = this.engine.settings.canvasTemplate || {};
    this.engine.saveSettings({
      canvasTemplate: {
        ...canvas,
        useCustomLayout: true,
        unlocked: false
      }
    });
    this.elLayoutStudioModal?.classList.add('hidden');
    this._renderAll();
    toast.success(`Locked & Applied Master Template "${canvas.activeMasterTemplateName || 'Custom Layout'}" to all students!`);
  }

  _renderLayoutStudioModal() {
    const s = this.engine.settings;
    const theme = s.sheetTheme || {};
    const canvas = s.canvasTemplate || {};

    if (this.elStudioActiveThemeBadge) {
      this.elStudioActiveThemeBadge.textContent = canvas.activeMasterTemplateName || 'Imperial Gold Diploma';
    }
    if (this.elStudioInputBorderColor) this.elStudioInputBorderColor.value = theme.borderColor || '#111827';
    if (this.elStudioLabelBorderColor) this.elStudioLabelBorderColor.textContent = theme.borderColor || '#111827';
    if (this.elStudioInputHeaderBg && theme.headerBg && theme.headerBg !== 'transparent') {
      this.elStudioInputHeaderBg.value = theme.headerBg;
    }
    if (this.elStudioInputTableHeaderBg) this.elStudioInputTableHeaderBg.value = theme.tableHeaderBg || '#e2e8f0';
    if (this.elStudioInputTableHeaderText) this.elStudioInputTableHeaderText.value = theme.tableHeaderColor || '#0f172a';
    if (this.elStudioSliderRowHeight) this.elStudioSliderRowHeight.value = s.rowHeight || 9.0;
    if (this.elStudioInputRowHeightMm) this.elStudioInputRowHeightMm.value = (s.rowHeight || 9.0).toFixed(1);
    if (this.elStudioLabelRowHeight) this.elStudioLabelRowHeight.textContent = `${(s.rowHeight || 9.0).toFixed(1)}mm`;
    if (this.elStudioSliderTableFont) this.elStudioSliderTableFont.value = s.tableFontSize || 12.5;
    if (this.elStudioInputTableFontPx) this.elStudioInputTableFontPx.value = s.tableFontSize || 12.5;
    if (this.elStudioLabelTableFont) this.elStudioLabelTableFont.textContent = `${s.tableFontSize || 12.5}px`;
    if (this.elStudioSelectBorderStyle) this.elStudioSelectBorderStyle.value = theme.borderStyle || 'double';
    if (this.elStudioSelectTableStyle) this.elStudioSelectTableStyle.value = s.tableStyle || 'academic';
    if (this.elStudioSelectFontFamily) this.elStudioSelectFontFamily.value = theme.fontFamily || 'serif';
    if (this.elStudioSelectPhotoPosition) this.elStudioSelectPhotoPosition.value = s.photoPosition || 'right';

    this._renderHeaderAndFooterTab();
    this._renderLayoutStudioThemesGrid();
    this._renderLayoutStudioCustomThemesList();
    this._renderStudioSectionGeometryState();
    this._renderStudioInspectorState();
    this._renderLayoutStudioCanvas();
    requestAnimationFrame(() => this._fitStudioCanvasZoom());
  }

  _routeCanvasElementToAccordion(elId) {
    if (!elId) return;
    if (elId === 'collegeName' || elId === 'headerSubtitles') {
      this.studioHdrTargetId = elId;
      this._setStudioActiveAccordion('header');
    } else if (elId === 'logo' || elId === 'badge') {
      this._setStudioActiveAccordion('logo');
    } else if (elId === 'photo' || elId.startsWith('field_')) {
      if (elId.startsWith('field_')) {
        this.studioSelectedFieldElId = elId;
      }
      this._setStudioActiveAccordion('fields');
      if (elId.startsWith('field_')) {
        this.elStudioInlineFieldEditorCard?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    } else if (elId === 'docTable') {
      this._setStudioActiveAccordion('table');
    } else if (elId === 'sigClerk' || elId === 'sigStudent' || elId === 'sigPrincipal' || elId === 'dateRow') {
      if (this.elStudioFooterTargetSelect) this.elStudioFooterTargetSelect.value = elId;
      this._setStudioActiveAccordion('footer');
    }
    this._renderStudioSectionGeometryState();
    this._renderStudioInspectorState();
  }

  _renderStudioSectionGeometryState() {
    const els = this.engine.settings.canvasTemplate?.elements || DEFAULT_CANVAS_ELEMENTS;
    const theme = this.engine.settings.sheetTheme || {};

    // Header target toggle & geometry
    const hdrId = this.studioHdrTargetId || 'collegeName';
    const hdrEl = els[hdrId] || DEFAULT_CANVAS_ELEMENTS.collegeName;
    this.studioHdrTargetBtns?.forEach(btn => {
      const active = btn.dataset.elId === hdrId;
      btn.className = active
        ? 'studio-hdr-target-btn px-2 py-0.5 rounded bg-primary text-white cursor-pointer'
        : 'studio-hdr-target-btn px-2 py-0.5 rounded text-secondary cursor-pointer';
    });
    if (this.elStudioHdrPosX) this.elStudioHdrPosX.value = Math.round((hdrEl.xMm ?? 42) * 2) / 2;
    if (this.elStudioHdrPosY) this.elStudioHdrPosY.value = Math.round((hdrEl.yMm ?? 11) * 2) / 2;
    if (this.elStudioHdrWidthMm) this.elStudioHdrWidthMm.value = Math.round(hdrEl.wMm ?? 132);
    if (this.elStudioHdrAlign) this.elStudioHdrAlign.value = hdrEl.align || 'center';

    // Logo geometry
    const logoEl = els.logo || DEFAULT_CANVAS_ELEMENTS.logo;
    if (this.elStudioLogoPosX) this.elStudioLogoPosX.value = Math.round((logoEl.xMm ?? 12) * 2) / 2;
    if (this.elStudioLogoPosY) this.elStudioLogoPosY.value = Math.round((logoEl.yMm ?? 10) * 2) / 2;
    if (this.elStudioLogoWidthMm) this.elStudioLogoWidthMm.value = Math.round(logoEl.wMm ?? 24);

    // Badge geometry
    const badgeEl = els.badge || DEFAULT_CANVAS_ELEMENTS.badge;
    if (this.elStudioBadgePosX) this.elStudioBadgePosX.value = Math.round((badgeEl.xMm ?? 182) * 2) / 2;
    if (this.elStudioBadgePosY) this.elStudioBadgePosY.value = Math.round((badgeEl.yMm ?? 11) * 2) / 2;
    if (this.elStudioBadgeWidthMm) this.elStudioBadgeWidthMm.value = Math.round(badgeEl.wMm ?? 16);

    // Photo geometry & border color
    const photoEl = els.photo || DEFAULT_CANVAS_ELEMENTS.photo;
    if (this.elStudioPhotoPosX) this.elStudioPhotoPosX.value = Math.round((photoEl.xMm ?? 176) * 2) / 2;
    if (this.elStudioPhotoPosY) this.elStudioPhotoPosY.value = Math.round((photoEl.yMm ?? 35.5) * 2) / 2;
    if (this.elStudioPhotoWidthMm) this.elStudioPhotoWidthMm.value = Math.round(photoEl.wMm ?? 24);
    if (this.elStudioPhotoBorderColor) this.elStudioPhotoBorderColor.value = theme.photoBorderColor || theme.borderColor || '#b45309';

    // Table geometry
    const tblEl = els.docTable || DEFAULT_CANVAS_ELEMENTS.docTable;
    if (this.elStudioTablePosX) this.elStudioTablePosX.value = Math.round((tblEl.xMm ?? 12) * 2) / 2;
    if (this.elStudioTablePosY) this.elStudioTablePosY.value = Math.round((tblEl.yMm ?? 66) * 2) / 2;
    if (this.elStudioTableWidthMm) this.elStudioTableWidthMm.value = Math.round(tblEl.wMm ?? 186);

    // Footer geometry & style
    const ftrId = this.elStudioFooterTargetSelect?.value || 'sigClerk';
    const ftrEl = els[ftrId] || DEFAULT_CANVAS_ELEMENTS[ftrId] || DEFAULT_CANVAS_ELEMENTS.sigClerk;
    if (this.elStudioFtrFontSize) this.elStudioFtrFontSize.value = ftrEl.fontSize || 11;
    if (this.elStudioFtrColor) this.elStudioFtrColor.value = ftrEl.color || '#78350f';
    if (this.elStudioFtrPosX) this.elStudioFtrPosX.value = Math.round((ftrEl.xMm ?? 14) * 2) / 2;
    if (this.elStudioFtrPosY) this.elStudioFtrPosY.value = Math.round((ftrEl.yMm ?? 248) * 2) / 2;
    if (this.elStudioFtrWidthMm) this.elStudioFtrWidthMm.value = Math.round(ftrEl.wMm ?? 52);
    if (this.elStudioFtrBtnBold) {
      this.elStudioFtrBtnBold.className = ftrEl.bold
        ? 'docreg-studio-btn bg-primary text-white border-primary font-extrabold'
        : 'docreg-studio-btn bg-surface text-on-surface font-extrabold';
    }
    if (this.elStudioFtrBtnItalic) {
      this.elStudioFtrBtnItalic.className = ftrEl.italic
        ? 'docreg-studio-btn bg-primary text-white border-primary italic font-serif'
        : 'docreg-studio-btn bg-surface text-on-surface italic font-serif';
    }
  }

  _renderLayoutStudioThemesGrid() {
    if (!this.elStudioBuiltInThemesGrid) return;
    const activeId = this.engine.settings.sheetTheme?.id || 'deomogra-classic';

    this.elStudioBuiltInThemesGrid.innerHTML = PREMIUM_LAYOUT_TEMPLATES.map(tpl => {
      const isActive = tpl.id === activeId;
      return `
        <button type="button" class="docreg-studio-theme-card ${isActive ? 'is-active' : ''}" data-tpl-id="${this._escapeHtml(tpl.id)}" title="${this._escapeHtml(tpl.description)}">
          <div class="flex items-center gap-1.5 mb-1">
            <span class="w-4 h-4 rounded border-2 shrink-0" style="background-color: #ffffff; border-color: ${tpl.borderColor};"></span>
            <span class="w-4 h-4 rounded shrink-0" style="background-color: ${tpl.tableHeaderBg || tpl.accentColor};"></span>
            <span class="text-[9px] font-mono-code font-bold uppercase text-slate-500 ml-auto truncate">${this._escapeHtml(tpl.category)}</span>
          </div>
          <div class="text-[11px] font-bold text-slate-900 truncate">${this._escapeHtml(tpl.name)}</div>
        </button>
      `;
    }).join('');

    this.elStudioBuiltInThemesGrid.querySelectorAll('.docreg-studio-theme-card').forEach(btn => {
      btn.addEventListener('click', () => {
        this.engine.applyBuiltInPremiumTemplate(btn.dataset.tplId);
        this._renderLayoutStudioModal();
        this._renderLiveReceiptPreview();
        this._renderDesignerTab();
        toast.success(`Applied theme: ${this.engine.settings.canvasTemplate?.activeMasterTemplateName}`);
      });
    });
  }

  _renderLayoutStudioCustomThemesList() {
    if (!this.elStudioCustomThemesList) return;
    const saved = this.engine.settings.savedTemplatePresets || {};
    const names = Object.keys(saved);
    const activeName = this.engine.settings.canvasTemplate?.activeMasterTemplateName;

    if (names.length === 0) {
      this.elStudioCustomThemesList.innerHTML = `<div class="text-[10.5px] text-secondary italic py-1">No custom templates saved yet. Customize colors/positions & click Save Preset above.</div>`;
      return;
    }

    this.elStudioCustomThemesList.innerHTML = names.map(name => `
      <div class="flex items-center justify-between gap-1.5 p-1.5 rounded-lg border ${name === activeName ? 'border-primary bg-primary/10' : 'border-outline-variant/30 bg-surface-container-low'} text-[11px]">
        <button type="button" class="btn-studio-apply-custom flex-1 text-left font-bold text-on-surface truncate cursor-pointer" data-name="${this._escapeHtml(name)}">${this._escapeHtml(name)}</button>
        <button type="button" class="btn-studio-del-custom p-0.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer" data-name="${this._escapeHtml(name)}" title="Delete Custom Template">
          <span class="material-symbols-outlined text-[14px]">delete</span>
        </button>
      </div>
    `).join('');

    this.elStudioCustomThemesList.querySelectorAll('.btn-studio-apply-custom').forEach(btn => {
      btn.addEventListener('click', () => {
        this.engine.applyMasterTemplatePreset(btn.dataset.name);
        this._renderLayoutStudioModal();
        this._renderLiveReceiptPreview();
        this._renderDesignerTab();
        toast.success(`Loaded custom layout "${btn.dataset.name}"`);
      });
    });

    this.elStudioCustomThemesList.querySelectorAll('.btn-studio-del-custom').forEach(btn => {
      btn.addEventListener('click', () => {
        this.engine.deleteSavedMasterTemplate(btn.dataset.name);
        this._renderLayoutStudioCustomThemesList();
        this._renderDesignerTab();
        toast.info(`Deleted template "${btn.dataset.name}"`);
      });
    });
  }

  _renderLayoutStudioFieldsChecklist() {
    if (!this.elStudioFieldsChecklist) return;
    const visible = this.engine.settings.visibleReceiptFields || {};
    const allFields = this._getAllReceiptFieldDefinitions();

    this.elStudioFieldsChecklist.innerHTML = allFields.map(f => {
      const checked = Boolean(visible[f.key]);
      return `
        <label class="flex items-center gap-1.5 p-1.5 rounded border ${checked ? 'border-primary/40 bg-primary/5' : 'border-outline-variant/30'} cursor-pointer truncate">
          <input type="checkbox" class="chk-studio-field-toggle rounded text-primary" data-key="${this._escapeHtml(f.key)}" ${checked ? 'checked' : ''}>
          <span class="font-semibold truncate">${this._escapeHtml(f.label)}</span>
        </label>
      `;
    }).join('');

    this.elStudioFieldsChecklist.querySelectorAll('.chk-studio-field-toggle').forEach(chk => {
      chk.addEventListener('change', () => {
        this.engine.toggleReceiptField(chk.dataset.key, chk.checked);
        this._renderReceiptFieldToggles();
        this._renderLayoutStudioCanvas();
        this._renderLiveReceiptPreview();
      });
    });
  }

  _getEffectiveInspectorStyle(elId) {
    const els = this.engine.settings.canvasTemplate?.elements || DEFAULT_CANVAS_ELEMENTS;
    const elCfg = els[elId] || { fontSize: 11, color: '#111111', bold: false, italic: false };
    if (elId && elId.startsWith('field_')) {
      const subKey = this.studioFieldStyleTarget === 'value' ? 'valueStyle' : 'labelStyle';
      const sub = elCfg[subKey] || {};
      const isValueTarget = this.studioFieldStyleTarget === 'value';
      return {
        fontSize: sub.fontSize ?? elCfg.fontSize ?? 12,
        color: sub.color ?? (isValueTarget ? '#000000' : (elCfg.color ?? '#111111')),
        bold: sub.bold !== undefined ? Boolean(sub.bold) : (isValueTarget ? true : Boolean(elCfg.bold)),
        italic: sub.italic !== undefined ? Boolean(sub.italic) : Boolean(elCfg.italic),
        underline: sub.underline !== undefined
          ? Boolean(sub.underline)
          : (isValueTarget ? (this.engine.settings.showUnderline !== false) : false)
      };
    }
    return {
      fontSize: elCfg.fontSize || 11,
      color: elCfg.color || '#111111',
      bold: Boolean(elCfg.bold),
      italic: Boolean(elCfg.italic),
      underline: Boolean(elCfg.underline)
    };
  }

  _renderStudioInspectorState() {
    const els = this.engine.settings.canvasTemplate?.elements || DEFAULT_CANVAS_ELEMENTS;
    const fieldTargetId = (this.studioSelectedFieldElId && this.studioSelectedFieldElId.startsWith('field_'))
      ? this.studioSelectedFieldElId
      : (this.studioSelectedElId && this.studioSelectedElId.startsWith('field_') ? this.studioSelectedElId : 'field_name');
    this.studioSelectedFieldElId = fieldTargetId;
    const elCfg = els[fieldTargetId] || els.field_name;
    const fieldKey = fieldTargetId.replace(/^field_/, '');

    if (this.elStudioSelectedElBadge) {
      this.elStudioSelectedElBadge.textContent = elCfg ? (elCfg.label || fieldTargetId) : 'Select field';
    }
    if (this.elStudioFieldStyleTargetTabs) {
      this.elStudioFieldStyleTargetTabs.classList.remove('hidden');
      if (this.elStudioBtnTargetLabelStyle) {
        this.elStudioBtnTargetLabelStyle.className = this.studioFieldStyleTarget === 'label'
          ? 'h-8 rounded-lg text-[11px] font-extrabold bg-primary text-white cursor-pointer transition-colors'
          : 'h-8 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-on-surface cursor-pointer transition-colors';
      }
      if (this.elStudioBtnTargetValueStyle) {
        this.elStudioBtnTargetValueStyle.className = this.studioFieldStyleTarget === 'value'
          ? 'h-8 rounded-lg text-[11px] font-extrabold bg-emerald-600 text-white cursor-pointer transition-colors'
          : 'h-8 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-on-surface cursor-pointer transition-colors';
      }
    }
    if (this.elStudioFieldRenameRow) {
      this.elStudioFieldRenameRow.classList.remove('hidden');
      if (this.elStudioElRenameInput) {
        const labels = this.engine.settings.labels || {};
        this.elStudioElRenameInput.value = labels[fieldKey] || (fieldKey === 'name' ? (labels.studentName || 'NAME OF STUDENT') : fieldKey.toUpperCase());
      }
      if (this.elStudioBtnDeleteField) {
        this.elStudioBtnDeleteField.disabled = fieldKey === 'name';
        this.elStudioBtnDeleteField.classList.toggle('opacity-40', fieldKey === 'name');
      }
    }

    if (!elCfg) return;
    const st = this._getEffectiveInspectorStyle(fieldTargetId);
    if (this.elStudioElFontSize) this.elStudioElFontSize.value = st.fontSize || 11;
    if (this.elStudioElWidthMm) this.elStudioElWidthMm.value = Math.round(elCfg.wMm || 80);
    if (this.elStudioElColor) this.elStudioElColor.value = st.color || '#111111';
    if (this.elStudioElPosX) this.elStudioElPosX.value = Math.round((elCfg.xMm || 12) * 2) / 2;
    if (this.elStudioElPosY) this.elStudioElPosY.value = Math.round((elCfg.yMm || 37) * 2) / 2;
    if (this.elStudioElBtnBold) {
      this.elStudioElBtnBold.className = st.bold
        ? 'docreg-studio-btn bg-primary text-white border-primary font-extrabold'
        : 'docreg-studio-btn bg-surface text-on-surface font-extrabold';
    }
    if (this.elStudioElBtnItalic) {
      this.elStudioElBtnItalic.className = st.italic
        ? 'docreg-studio-btn bg-primary text-white border-primary italic font-serif'
        : 'docreg-studio-btn bg-surface text-on-surface italic font-serif';
    }
    if (this.elStudioElBtnUnderline) {
      this.elStudioElBtnUnderline.className = st.underline
        ? 'docreg-studio-btn bg-primary text-white border-primary underline font-bold'
        : 'docreg-studio-btn bg-surface text-on-surface underline font-bold';
    }
    this.studioAlignBtns.forEach(b => {
      const active = (elCfg.align || 'left') === b.dataset.align;
      b.className = active
        ? 'studio-el-align-btn docreg-studio-btn bg-primary text-white border-primary'
        : 'studio-el-align-btn docreg-studio-btn bg-surface text-on-surface';
    });
  }

  _setStudioZoom(scale) {
    if (!this.elStudioA4Page) return;
    this.studioZoom = Math.max(0.4, Math.min(1.5, scale));
    this.elStudioA4Page.style.transform = `scale(${this.studioZoom})`;
    this.elStudioA4Page.style.transformOrigin = 'top center';
    const collapseBottom = this.studioZoom < 1 ? -Math.round(1122 * (1 - this.studioZoom)) : 0;
    this.elStudioA4Page.style.marginBottom = `${collapseBottom}px`;
    if (this.elStudioZoomLabel) {
      this.elStudioZoomLabel.textContent = `${Math.round(this.studioZoom * 100)}%`;
    }
  }

  _fitStudioCanvasZoom() {
    if (!this.elStudioCanvasStage || !this.elStudioA4Page) return;
    const sw = this.elStudioCanvasStage.clientWidth;
    const sh = this.elStudioCanvasStage.clientHeight;
    if (sw <= 0 || sh <= 0) return;
    this._setStudioZoom(Math.max(0.45, Math.min(0.92, Math.min((sw - 48) / 794, (sh - 44) / 1122))));
  }

  _renderLayoutStudioCanvas() {
    if (!this.elStudioA4Page) return;
    const student = this.engine.getActiveStudent() || this.engine.students[0];
    if (!student) return;
    const settings = this.engine.settings;
    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const docs = receipt.documents;

    this.elStudioA4Page.classList.remove('style-academic', 'style-bento', 'style-minimalist', 'style-compact', 'style-ledger');
    this.elStudioA4Page.classList.add(`style-${settings.tableStyle || 'academic'}`, 'is-canvas-mode', 'is-canvas-unlocked', 'canvas-unlocked');
    // Pass forPdfExport = true inside Studio so the clerk designs against the exact clean PDF appearance without Action/+ Add noise
    this.elStudioA4Page.innerHTML = this._buildCanvasReceiptHtml(student, receipt, docs, settings, true, this.studioSelectedElId);
    this._applyTableStyleToSheet(this.elStudioA4Page);
    this._applySheetThemeVariables(this.elStudioA4Page, settings);
    this._bindStudioDragEvents();
  }

  _bindStudioDragEvents() {
    if (!this.elStudioA4Page) return;
    this.elStudioA4Page.querySelectorAll('.docreg-canvas-el').forEach(el => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const elId = el.dataset.elId;
        this.studioSelectedElId = elId;
        if (elId && elId.startsWith('field_')) {
          if (e.target.closest('.docreg-field-val')) this.studioFieldStyleTarget = 'value';
          else if (e.target.closest('.docreg-field-tag')) this.studioFieldStyleTarget = 'label';
        }
        this.elStudioA4Page.querySelectorAll('.docreg-canvas-el').forEach(n => n.classList.remove('is-selected'));
        el.classList.add('is-selected');
        this._routeCanvasElementToAccordion(elId);

        const startX = e.clientX;
        const startY = e.clientY;
        const origLeftMm = parseFloat(el.style.left) || 12;
        const origTopMm = parseFloat(el.style.top) || 12;
        let currentXMm = origLeftMm;
        let currentYMm = origTopMm;
        const scalePxPerMm = (this.studioZoom || 0.7) * PX_PER_MM;

        const onMove = (moveEvt) => {
          const dxMm = (moveEvt.clientX - startX) / scalePxPerMm;
          const dyMm = (moveEvt.clientY - startY) / scalePxPerMm;
          currentXMm = Math.round(Math.max(4, Math.min(198, origLeftMm + dxMm)) * 2) / 2;
          currentYMm = Math.round(Math.max(4, Math.min(285, origTopMm + dyMm)) * 2) / 2;
          el.style.left = `${currentXMm}mm`;
          el.style.top = `${currentYMm}mm`;
          if (this.elStudioElPosX) this.elStudioElPosX.value = currentXMm;
          if (this.elStudioElPosY) this.elStudioElPosY.value = currentYMm;
        };

        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          if (currentXMm !== origLeftMm || currentYMm !== origTopMm) {
            this.engine.updateCanvasElement(elId, { xMm: currentXMm, yMm: currentYMm });
            this._renderStudioSectionGeometryState();
            this._renderStudioInspectorState();
            this._renderLiveReceiptPreview();
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });
  }

  _applySheetThemeVariables(targetSheetEl, settings = this.engine.settings) {
    if (!targetSheetEl) return;
    const t = settings.sheetTheme || {};
    const hasCustomTheme = Boolean(
      (t.headerBg && t.headerBg !== 'transparent') ||
      (t.borderColor && t.borderColor !== '#111827') ||
      (t.borderStyle && t.borderStyle !== 'double') ||
      (t.tableHeaderBg && t.tableHeaderBg !== '#e2e8f0') ||
      (t.fontFamily && t.fontFamily !== 'serif')
    );
    targetSheetEl.classList.toggle('has-studio-theme', hasCustomTheme || Boolean(t.id && t.id !== 'deomogra-classic'));
    // ALWAYS pure crisp white sheet background (#ffffff) per clerk requirement
    targetSheetEl.style.setProperty('--docreg-sheet-bg', '#ffffff');
    targetSheetEl.style.setProperty('--docreg-header-bg', t.headerBg || 'transparent');
    targetSheetEl.style.setProperty('--docreg-border-color', t.borderColor || '#111827');
    targetSheetEl.style.setProperty('--docreg-border-style', t.borderStyle || 'double');
    targetSheetEl.style.setProperty('--docreg-border-width', t.borderStyle === 'none' ? '0px' : (t.borderStyle === 'double' ? '3px' : '1.8px'));
    targetSheetEl.style.setProperty('--docreg-text-color', t.textColor || '#111827');
    targetSheetEl.style.setProperty('--docreg-accent-color', t.accentColor || '#0d3859');
    targetSheetEl.style.setProperty('--docreg-tbl-hdr-bg', t.tableHeaderBg || '#e2e8f0');
    targetSheetEl.style.setProperty('--docreg-tbl-hdr-color', t.tableHeaderColor || '#0f172a');
    targetSheetEl.style.setProperty('--docreg-tbl-stripe', t.tableStripeBg || '#ffffff');
    targetSheetEl.style.setProperty('--docreg-tbl-border', t.tableBorderColor || '#1e293b');
    targetSheetEl.style.setProperty('--docreg-photo-border', t.photoBorderColor || t.borderColor || '#1e293b');
    targetSheetEl.style.setProperty('--docreg-underline-color', t.underlineColor || t.tableBorderColor || '#475569');
    targetSheetEl.style.setProperty('--docreg-font-family', t.fontFamily === 'sans'
      ? '"Inter", "Segoe UI", Arial, sans-serif'
      : '"Times New Roman", Georgia, serif');
  }

  _renderCanvasToolbarState() {
    const canvas = this.engine.settings.canvasTemplate || {};
    const unlocked = Boolean(canvas.unlocked);

    if (this.elBtnToggleUnlockLayout) {
      this.elBtnToggleUnlockLayout.className = unlocked
        ? 'px-2.5 py-1 bg-amber-500 text-slate-950 border border-amber-600 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer shadow-xs'
        : 'px-2.5 py-1 bg-surface-container hover:bg-amber-50 text-on-surface border border-outline-variant/50 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all';
      this.elBtnToggleUnlockLayout.innerHTML = unlocked
        ? `<span class="material-symbols-outlined text-[14px]">lock</span><span>Lock Layout</span>`
        : `<span class="material-symbols-outlined text-[14px]">lock_open</span><span>Unlock Layout</span>`;
    }

    if (this.elCanvasToolbar) {
      if (unlocked) this.elCanvasToolbar.classList.remove('hidden');
      else this.elCanvasToolbar.classList.add('hidden');
    }

    if (!unlocked) return;

    const elCfg = canvas.elements?.[this.selectedCanvasElementId];
    if (this.elSelectedElBadge) {
      this.elSelectedElBadge.textContent = elCfg ? `Selected: ${elCfg.label}` : 'Click any element on A4 to select';
    }
    if (elCfg) {
      if (this.elElFontSize) this.elElFontSize.value = elCfg.fontSize || 11;
      if (this.elElColor) this.elElColor.value = elCfg.color || '#111111';
      if (this.elElWidthMm) this.elElWidthMm.value = Math.round(elCfg.wMm || 80);
      if (this.elElBtnBold) {
        this.elElBtnBold.className = elCfg.bold
          ? 'w-6 h-6 rounded bg-blue-600 text-white border border-blue-400 font-extrabold text-[11px] cursor-pointer'
          : 'w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-extrabold text-[11px] cursor-pointer';
      }
      if (this.elElBtnItalic) {
        this.elElBtnItalic.className = elCfg.italic
          ? 'w-6 h-6 rounded bg-blue-600 text-white border border-blue-400 italic font-serif text-[11px] cursor-pointer'
          : 'w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 italic font-serif text-[11px] cursor-pointer';
      }
      this.elAlignBtns.forEach(b => {
        const active = (elCfg.align || 'left') === b.dataset.align;
        b.className = active
          ? 'docreg-el-align-btn px-1.5 py-0.5 bg-blue-600 text-white font-bold cursor-pointer'
          : 'docreg-el-align-btn px-1.5 py-0.5 hover:bg-slate-700 cursor-pointer';
      });
    }
  }

  _applyTableStyleToSheet(targetEl = this.elA4Page) {
    if (!targetEl) return;
    const s = this.engine.settings;
    const style = s.tableStyle || 'academic';

    if (targetEl === this.elA4Page) {
      targetEl.classList.remove('style-academic', 'style-bento', 'style-minimalist', 'style-compact', 'style-ledger');
      targetEl.classList.add(`style-${style}`);
    }

    const safeSigGap = Math.max(8, Math.min(20, Math.round((s.signatureGap || 45) * 0.32)));
    const safeTableSide = Math.max(0, Math.min(8, Number(s.tableSide ?? 2)));
    targetEl.style.setProperty('--row-height', `${s.rowHeight || 9.0}mm`);
    targetEl.style.setProperty('--table-font-size', `${s.tableFontSize || 12.5}px`);
    targetEl.style.setProperty('--sig-gap', `${safeSigGap}mm`);
    targetEl.style.setProperty('--table-side', `${safeTableSide}mm`);

    if (targetEl === this.elA4Page && this.elTableStyleBadge) {
      this.elTableStyleBadge.textContent = `STYLE: ${style.toUpperCase()}`;
    }
  }

  // --- LIVE A4 RECEIPT RENDERING (CLASSIC FLOW + FREE-STYLE MAIL-MERGE CANVAS) ---

  _renderLiveReceiptPreview() {
    if (!this.elA4Page || this._isBatchPrinting) return;
    const student = this.engine.getActiveStudent();
    const settings = this.engine.settings;
    const isDual = settings.layoutMode === 'dual';
    const canvasCfg = settings.canvasTemplate || {};
    const isCanvasMode = Boolean(canvasCfg.unlocked || canvasCfg.useCustomLayout);

    this.elA4Page.classList.toggle('is-canvas-mode', isCanvasMode && !isDual);
    this.elA4Page.classList.toggle('is-canvas-unlocked', Boolean(canvasCfg.unlocked) && !isDual);
    this.elA4Page.classList.toggle('is-single-flow', !isCanvasMode && !isDual);

    if (!student) {
      this.elA4Page.innerHTML = `
        <div class="sheet-frame h-full flex flex-col items-center justify-center py-24 text-center text-slate-400">
          <span class="material-symbols-outlined text-[48px] text-slate-300 mb-2">receipt_long</span>
          <p class="font-bold text-[16px] text-slate-700">Receipt Preview Standby</p>
          <p class="text-[12px] max-w-sm mt-1">Select or add a candidate from Student List to generate the official A4 Document Checklist.</p>
        </div>
      `;
      return;
    }

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const docs = receipt.documents;

    const copies = this.engine.getActiveReceiptCopies(settings);

    if (isDual) {
      this.elA4Page.innerHTML = `
        <div class="sheet-frame">
          <div class="dual-copy-half">${this._buildClassicReceiptHtml(student, receipt, docs, settings, 'COLLEGE OFFICE COPY', false, '', 'college')}</div>
          <div class="dual-split-divider"></div>
          <div class="dual-copy-half">${this._buildClassicReceiptHtml(student, receipt, docs, settings, 'CANDIDATE ACKNOWLEDGEMENT COPY', false, '', 'student')}</div>
        </div>
      `;
    } else if (isCanvasMode) {
      this.elA4Page.innerHTML = this._buildCanvasReceiptHtml(student, receipt, docs, settings, false, null, '', 'student');
      this._bindCanvasDragEvents();
    } else {
      this.elA4Page.innerHTML = `
        <div class="sheet-frame">
          ${this._buildClassicReceiptHtml(student, receipt, docs, settings, 'LIST OF DOCUMENT (ORIGNAL)', false, '', 'student')}
        </div>
      `;
    }

    this._applyTableStyleToSheet(this.elA4Page);
    this._applySheetThemeVariables(this.elA4Page, settings);
    this._bindInSheetEvents(student, receipt);
    this._setZoom(this.currentZoom || 0.72);

    if (this.elStageDocCountBadge) {
      this.elStageDocCountBadge.textContent = `${docs.length} Documents`;
    }
    return copies;
  }

  _getStudentFieldDisplayValue(student, key) {
    if (key.startsWith('custom_')) return student.customFields?.[key] || '';
    if (key === 'name') return student.name || '';
    if (key === 'course') return student.course || 'GNM Nursing';
    if (key === 'rollNo') return student.rollNo || 'N/A';
    if (key === 'aadhaarNo') return student.aadhaarNo || '';
    if (key === 'admissionNo') return student.admissionNo || '';
    if (key === 'dob') return student.dob || '';
    if (key === 'category') return student.category || '';
    if (key === 'year') return student.year || '';
    return '';
  }

  _buildTableMarkup(docs, settings, forPdfExport = false) {
    const showDateCol = settings.showDateColumn !== false;
    const tableRowsHtml = docs.map((doc, idx) => {
      const isOk = doc.submitted;
      const displayDate = doc.date ? formatDisplayDate(doc.date) : '';
      const badgeHtml = this._renderPriorityBadgeHtml(doc.name);

      const nameCellInner = forPdfExport
        ? `<div class="docreg-docname-row"><span class="pdf-cell-text font-bold">${this._escapeHtml(doc.name)}</span>${badgeHtml}</div>`
        : `<div class="docreg-docname-row"><input class="cell-input in-sheet-doc-name flex-1 min-w-0" data-idx="${idx}" value="${this._escapeHtml(doc.name)}" style="font-weight: bold;">${badgeHtml}</div>`;

      const okCellInner = forPdfExport
        ? `<span class="docreg-ok-badge ${isOk ? 'is-ok' : 'is-pending'}">${isOk ? '✓' : '✗'}</span>`
        : `<button type="button" class="btn-ok-toggle ${isOk ? 'is-ok' : 'is-pending'}" data-idx="${idx}" title="Click to toggle Submitted (✓ / ✗)">${isOk ? '✓' : '✗'}</button>`;

      const dateCellHtml = !showDateCol ? '' : (forPdfExport
        ? `<td class="col-date" style="white-space: nowrap;"><span class="pdf-cell-text in-sheet-doc-date font-mono-code text-[11px]">${displayDate}</span></td>`
        : `<td class="col-date" style="white-space: nowrap;"><input type="text" class="in-sheet-doc-date-input" data-idx="${idx}" value="${this._escapeHtml(displayDate)}" placeholder="DD/MM/YYYY" title="Type submission date directly (DD/MM/YYYY)"></td>`);

      const remarkCellInner = forPdfExport
        ? `<span class="pdf-cell-text">${this._escapeHtml(doc.remarks || '')}</span>`
        : `<input class="cell-input in-sheet-doc-remark" data-idx="${idx}" value="${this._escapeHtml(doc.remarks || '')}" placeholder="">`;

      const actionCellHtml = forPdfExport
        ? ''
        : `
          <td class="col-action action-col remove-col no-print">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="row-action-btn btn-insert-row" data-idx="${idx}" title="Insert new document row below">＋</button>
              <button type="button" class="row-action-btn btn-del-row" data-idx="${idx}" title="Delete this document row">🗑</button>
            </div>
          </td>
        `;

      return `
        <tr ${forPdfExport ? '' : 'draggable="true"'} data-idx="${idx}" class="doc-item-row">
          <td class="col-sr cell-sr" style="font-weight: bold;">
            <span class="pdf-cell-text">${idx + 1}</span>
          </td>
          <td class="col-name">${nameCellInner}</td>
          <td class="col-ok">${okCellInner}</td>
          ${dateCellHtml}
          <td class="col-remark">${remarkCellInner}</td>
          ${actionCellHtml}
        </tr>
      `;
    }).join('');

    const masterPool = !forPdfExport ? this.engine.getAllUniqueMasterDocuments() : [];
    const existingSet = new Set(docs.map(d => String(d.name || '').trim().toUpperCase()));
    const quickAddRowHtml = forPdfExport ? '' : `
      <tr class="add-row no-print">
        <td class="col-sr" style="font-weight: bold; color: #64748b;">${docs.length + 1}</td>
        <td class="col-name">
          <select id="quickAddDocSelect" class="w-full px-1.5 py-0.5 rounded bg-slate-50 border border-dashed border-slate-400 text-[10.5px] font-semibold text-slate-800 outline-none cursor-pointer" title="Pick from verified Master Document Registry (prevents spelling errors)">
            <option value="">＋ Select from Master Document List...</option>
            ${masterPool.map(m => {
              const already = existingSet.has(m.title);
              return `<option value="${this._escapeHtml(m.title)}" ${already ? 'disabled' : ''}>${this._escapeHtml(m.title)}${already ? ' (In Receipt)' : ''}</option>`;
            }).join('')}
          </select>
        </td>
        <td class="col-ok">
          <input id="quickAddDocOk" class="cell-input ok-input" placeholder="✓ / ✗" style="width: 24px; text-align: center; margin: 0 auto;">
        </td>
        ${showDateCol ? '<td class="col-date" style="color: #94a3b8; font-size: 10px;">Auto Today</td>' : ''}
        <td class="col-remark">
          <input id="quickAddDocRemark" class="cell-input" placeholder="Remark...">
        </td>
        <td class="col-action action-col remove-col no-print">
          <button id="btnQuickAddSubmit" type="button" class="row-action-btn btn-insert-row font-bold px-2" title="Add selected document">＋ Add</button>
        </td>
      </tr>
    `;

    return `
      <table class="doc-table">
        <thead>
          <tr>
            <th class="col-sr">SR.NO</th>
            <th class="col-name">NAME OF DOCUMENT</th>
            <th class="col-ok">OK</th>
            ${showDateCol ? '<th class="col-date">DATE</th>' : ''}
            <th class="col-remark">Remark</th>
            ${forPdfExport ? '' : '<th class="col-action action-col remove-col no-print">Action</th>'}
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
          ${quickAddRowHtml}
        </tbody>
      </table>
    `;
  }

  _buildCanvasReceiptHtml(student, receipt, docs, settings, forPdfExport = false, explicitSelectedId = null, copyBadgeLabel = null, copyBadgeKey = 'student') {
    const els = { ...DEFAULT_CANVAS_ELEMENTS, ...(settings.canvasTemplate?.elements || {}) };
    const visible = settings.visibleReceiptFields || {};
    const labels = settings.labels || {};
    const sig = settings.signatures || {};
    const dateBlock = settings.dateBlock || { enabled: true, label: 'DATE OF ADMISSION :' };
    const showUnderline = settings.showUnderline !== false;
    const underlineClass = showUnderline ? `has-underline underline-${settings.underlineStyle || 'dotted'}` : '';
    const selectedId = explicitSelectedId !== null ? explicitSelectedId : this.selectedCanvasElementId;

    const wrapEl = (id, innerHtml, extraStyle = '') => {
      const cfg = els[id] || { xMm: 12, yMm: 40, wMm: 80, fontSize: 11, color: '#111111', bold: false, italic: false, align: 'left' };
      const isSel = selectedId === id ? 'is-selected' : '';
      const styleStr = `left: ${cfg.xMm}mm; top: ${cfg.yMm}mm; width: ${cfg.wMm}mm; font-size: ${cfg.fontSize || 11}px; color: ${cfg.color || '#111111'}; font-weight: ${cfg.bold ? 'bold' : 'normal'}; font-style: ${cfg.italic ? 'italic' : 'normal'}; text-align: ${cfg.align || 'left'}; ${extraStyle}`;
      return `<div class="docreg-canvas-el ${isSel}" data-el-id="${id}" style="${styleStr}">${innerHtml}</div>`;
    };

    const parts = [];

    // 1. Logo
    const logoW = els.logo?.wMm || 24;
    const logoInner = settings.logoDataUrl
      ? `<img src="${settings.logoDataUrl}" class="logo" style="width: ${logoW}mm; height: ${logoW}mm; object-fit: contain;" alt="Logo">`
      : `<div class="logo flex items-center justify-center bg-slate-100 border border-slate-300 rounded text-slate-500 font-bold text-[10px]" style="width: ${logoW}mm; height: ${logoW}mm;">SEAL</div>`;
    parts.push(wrapEl('logo', logoInner));

    // 2. College Name
    const headerBg = settings.sheetTheme?.headerBg;
    const headerExtra = (headerBg && headerBg !== 'transparent') ? `background-color: ${headerBg}; padding: 3px 6px; border-radius: 4px;` : '';
    parts.push(wrapEl('collegeName', `<div>${this._escapeHtml(settings.collegeName || 'SUNRISE INSTITUTE OF NURSING, PUNE')}</div>`, headerExtra));

    // 3. Header Subtitles (skip line 0 since rendered by collegeName)
    const subLines = (settings.headerLines || []).slice(1).filter(l => l.enabled !== false);
    const subLinesHtml = subLines.map(l => `<div style="font-size:${l.size || 18}px; font-weight:${l.bold ? 'bold' : 'normal'}; font-style:${l.italic ? 'italic' : 'normal'}; color:${l.color || '#111111'}; line-height:1.25;">${this._escapeHtml(l.text)}</div>`).join('');
    parts.push(wrapEl('headerSubtitles', subLinesHtml));

    // 4. Dynamic Top-Right Corner Badge + Styled Print Copy Pill Below (on Print/Preview only)
    const cornerBadgeHtml = this._buildCornerBadgeHtml(student, settings);
    const copyPillHtml = this._buildCopyPillHtml(copyBadgeLabel, copyBadgeKey, settings);
    parts.push(wrapEl('badge', `
      <div class="flex flex-col items-center gap-1.5">
        ${cornerBadgeHtml}
        ${copyPillHtml}
      </div>
    `));

    // 5. Student Photo
    if (visible.photo !== false && settings.photoPosition !== 'none') {
      const photoW = els.photo?.wMm || 24;
      const photoH = Math.round(photoW * 1.16 * 2) / 2;
      const photoInner = student.photoDataUrl
        ? `<div class="student-photo-box" style="width:${photoW}mm; height:${photoH}mm;"><img src="${student.photoDataUrl}" alt=""></div>`
        : `<div class="student-photo-box" style="width:${photoW}mm; height:${photoH}mm;"><span style="font-size: 9px; font-weight: bold; color: #64748b; text-align: center;">STUDENT<br>PHOTO</span></div>`;
      parts.push(wrapEl('photo', photoInner));
    }

    // 6. Mail-Merge Student Fields (Built-in + Custom) with Independent Label & Merged Value Styles
    const allFields = this._getAllReceiptFieldDefinitions().filter(f => f.key !== 'photo');
    let maxFieldBottomY = 64;
    allFields.forEach(f => {
      if (!visible[f.key]) return;
      const elId = `field_${f.key}`;
      const fCfg = els[elId] || {};
      if (typeof fCfg.yMm === 'number') {
        maxFieldBottomY = Math.max(maxFieldBottomY, fCfg.yMm + 7);
      }
      const lSt = fCfg.labelStyle || {};
      const vSt = fCfg.valueStyle || {};
      const lblStyleStr = `font-size:${lSt.fontSize || fCfg.fontSize || 12}px; color:${lSt.color || fCfg.color || '#111111'}; font-weight:${(lSt.bold ?? fCfg.bold) ? 'bold' : 'normal'}; font-style:${(lSt.italic ?? fCfg.italic) ? 'italic' : 'normal'}; ${lSt.underline ? 'text-decoration: underline;' : ''}`;
      const valHasUnderline = vSt.underline !== undefined ? Boolean(vSt.underline) : showUnderline;
      const valUnderlineCls = valHasUnderline ? `has-underline underline-${settings.underlineStyle || 'dotted'}` : '';
      const valIsBold = vSt.bold !== undefined ? Boolean(vSt.bold) : true;
      const valColor = vSt.color || '#000000';
      const valStyleStr = `min-width: 22mm; font-size:${vSt.fontSize || fCfg.fontSize || 12}px; color:${valColor}; font-weight:${valIsBold ? '700' : 'normal'}; font-style:${(vSt.italic ?? fCfg.italic) ? 'italic' : 'normal'};`;

      const labelText = labels[f.key] || (f.key === 'name' ? (labels.studentName || 'NAME OF STUDENT') : f.label.toUpperCase());
      const valText = this._getStudentFieldDisplayValue(student, f.key);
      parts.push(wrapEl(elId, `
        <div style="white-space: nowrap; line-height: 1.35; padding-bottom: 2px;">
          <span class="tag docreg-field-tag" style="${lblStyleStr}">&bull; ${this._escapeHtml(labelText)} :-</span>
          <span class="student-val docreg-field-val ${valUnderlineCls}" style="${valStyleStr}"><span>${valText ? this._escapeHtml(valText) : '&nbsp;'}</span></span>
        </div>
      `));
    });

    // 7. Document Table (ensure safe clearance below lowest visible field & photo box)
    const tableCfg = { ...(els.docTable || { id: 'docTable', label: 'Document Table', xMm: 12, yMm: 70, wMm: 186, fontSize: 12.5, color: '#111111', align: 'left' }) };
    if ((tableCfg.yMm || 70) < maxFieldBottomY) {
      tableCfg.yMm = maxFieldBottomY;
    }
    const tableSel = selectedId === 'docTable' ? 'is-selected' : '';
    const tableStyleStr = `left: ${tableCfg.xMm}mm; top: ${tableCfg.yMm}mm; width: ${tableCfg.wMm}mm; font-size: ${tableCfg.fontSize || 11}px; color: ${tableCfg.color || '#111111'}; font-weight: ${tableCfg.bold ? 'bold' : 'normal'}; font-style: ${tableCfg.italic ? 'italic' : 'normal'}; text-align: ${tableCfg.align || 'left'};`;
    parts.push(`<div class="docreg-canvas-el ${tableSel}" data-el-id="docTable" style="${tableStyleStr}">${this._buildTableMarkup(docs, settings, forPdfExport)}</div>`);

    // 8. Admission Date Row (Directly Typable DD/MM/YYYY on Live Sheet, Static Text in Print)
    if (dateBlock.enabled !== false) {
      const admDate = student.admissionDate || formatDisplayDate(getTodayDateString());
      const admDateCtrl = forPdfExport
        ? `<span>${this._escapeHtml(admDate)}</span>`
        : `<input type="text" class="in-sheet-adm-date-input" value="${this._escapeHtml(admDate)}" placeholder="DD/MM/YYYY" title="Type Date of Admission directly (e.g. 01/12/2026)">`;
      parts.push(wrapEl('dateRow', `<div>${this._escapeHtml(dateBlock.label || 'DATE OF ADMISSION :')} ${admDateCtrl}</div>`));
    }

    // 9. Independent Footer Signatures (Clerk, Candidate, Principal)
    if (sig.clerk?.enabled !== false) {
      const title = sig.clerk?.title || sig.clerk?.label || 'Dealing Clerk / Receiver';
      const clerkName = sig.clerk?.clerkName || '';
      const sub = sig.clerk?.subtitle || '';
      parts.push(wrapEl('sigClerk', `
        <div class="sig-line" style="border-bottom: 1px solid #111; margin-bottom: 3px;"></div>
        <div style="font-weight: bold;">${this._escapeHtml(title)}</div>
        ${clerkName ? `<div style="font-size: 10px; color: #444;">(${this._escapeHtml(clerkName)})</div>` : ''}
        ${sub ? `<div style="font-size: 9px; color: #666;">${this._escapeHtml(sub)}</div>` : ''}
      `));
    }

    if (sig.student?.enabled !== false) {
      const title = sig.student?.title || sig.student?.label || "Candidate's Signature";
      const subText = sig.student?.autoSyncName !== false ? (student.name || '') : (sig.student?.subtitle || '');
      parts.push(wrapEl('sigStudent', `
        <div class="sig-line" style="border-bottom: 1px solid #111; margin-bottom: 3px;"></div>
        <div style="font-weight: bold;">${this._escapeHtml(title)}</div>
        ${subText ? `<div style="font-size: 10px; color: #444; font-weight: bold; text-transform: uppercase;">(${this._escapeHtml(subText)})</div>` : ''}
      `));
    }

    if (sig.principal?.enabled) {
      const title = sig.principal?.title || sig.principal?.label || 'PRINCIPAL';
      const sub = sig.principal?.subtitle ?? 'DR. S. K. DESHMUKH';
      parts.push(wrapEl('sigPrincipal', `
        <div class="sig-line" style="border-bottom: 1px solid #111; margin-bottom: 3px;"></div>
        <div style="font-weight: bold;">${this._escapeHtml(title)}</div>
        ${sub ? `<div style="font-size: 9.5px; color: #555;">(${this._escapeHtml(sub)})</div>` : ''}
      `));
    }

    return parts.join('');
  }

  _bindCanvasDragEvents() {
    if (!this.engine.settings.canvasTemplate?.unlocked || !this.elA4Page) return;

    this.elA4Page.querySelectorAll('.docreg-canvas-el').forEach(el => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const elId = el.dataset.elId;
        this.selectedCanvasElementId = elId;
        this.elA4Page.querySelectorAll('.docreg-canvas-el').forEach(n => n.classList.remove('is-selected'));
        el.classList.add('is-selected');
        this._renderCanvasToolbarState();

        const startX = e.clientX;
        const startY = e.clientY;
        const origLeftMm = parseFloat(el.style.left) || 12;
        const origTopMm = parseFloat(el.style.top) || 12;
        let currentXMm = origLeftMm;
        let currentYMm = origTopMm;
        const scalePxPerMm = (this.currentZoom || 1) * PX_PER_MM;

        const onMove = (moveEvt) => {
          const dxMm = (moveEvt.clientX - startX) / scalePxPerMm;
          const dyMm = (moveEvt.clientY - startY) / scalePxPerMm;
          currentXMm = Math.round(Math.max(4, Math.min(198, origLeftMm + dxMm)) * 2) / 2;
          currentYMm = Math.round(Math.max(4, Math.min(285, origTopMm + dyMm)) * 2) / 2;
          el.style.left = `${currentXMm}mm`;
          el.style.top = `${currentYMm}mm`;
        };

        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          if (currentXMm !== origLeftMm || currentYMm !== origTopMm) {
            this.engine.updateCanvasElement(elId, { xMm: currentXMm, yMm: currentYMm });
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });
  }

  _buildClassicReceiptHtml(student, receipt, docs, settings, customTitle, forPdfExport = false, copyBadgeLabel = null, copyBadgeKey = 'student') {
    const labels = settings.labels || {};
    const visible = settings.visibleReceiptFields || {};
    const sig = settings.signatures || {};
    const dateBlock = settings.dateBlock || { enabled: true, label: 'DATE OF ADMISSION :' };
    const showUnderline = settings.showUnderline !== false;
    const underlineClass = showUnderline ? `has-underline underline-${settings.underlineStyle || 'dotted'}` : '';

    // Logo
    const logoHtml = settings.logoDataUrl
      ? `<img src="${settings.logoDataUrl}" class="logo" alt="Logo">`
      : `<div class="logo flex items-center justify-center bg-slate-100 border border-slate-300 rounded text-slate-500 font-bold text-[10px]" style="width: 24mm; height: 24mm;">SEAL</div>`;

    // Badge + Styled Copy Pill cleanly below NO. Box
    const serialBadgeHtml = `
      <div class="docreg-badge-wrap">
        ${this._buildCornerBadgeHtml(student, settings)}
        ${this._buildCopyPillHtml(copyBadgeLabel, copyBadgeKey, settings)}
      </div>
    `;

    // Header Lines
    const headerLines = (settings.headerLines || []).filter(l => l.enabled !== false);
    let headerLinesHtml = headerLines.map((l, i) => {
      const txt = i === 0 ? (settings.collegeName || l.text) : l.text;
      return `<div class="header-line" style="font-size: ${l.size || 14}px; font-weight: ${l.bold ? 'bold' : 'normal'}; font-style: ${l.italic ? 'italic' : 'normal'}; color: ${l.color || '#111'};">${this._escapeHtml(txt)}</div>`;
    }).join('');
    if (!headerLinesHtml) {
      headerLinesHtml = `<div class="header-line" style="font-size: 17px; font-weight: bold; color: #0d3859;">${this._escapeHtml(settings.collegeName)}</div>`;
    }

    // Photo Box (Dedicated right/left slot so metadata never overlaps photo)
    const hasPhoto = visible.photo !== false && settings.photoPosition !== 'none';
    let photoBoxHtml = '';
    if (hasPhoto) {
      photoBoxHtml = student.photoDataUrl
        ? `<div class="student-photo-box"><img src="${student.photoDataUrl}" alt=""></div>`
        : `<div class="student-photo-box"><span class="placeholder-text" style="font-size: 9px; font-weight: bold; color: #64748b; text-align: center;">STUDENT<br>PHOTO</span></div>`;
    }
    const photoBandClass = settings.photoPosition === 'left' ? 'photo-left' : '';

    const allFieldDefs = this._getAllReceiptFieldDefinitions().filter(f => f.key !== 'photo' && visible[f.key]);
    const fieldMap = new Map(allFieldDefs.map(f => [f.key, f]));
    const arr = settings.studentFieldsArrangement || { linesCount: 2, order: [], lines: {} };
    const colsMode = settings.studentFieldsLayout === '2-col' ? '2-col' : '1-col';
    const otherOrdered = [
      ...(arr.order || []).filter(k => k !== 'name' && fieldMap.has(k)),
      ...allFieldDefs.map(f => f.key).filter(k => k !== 'name' && !(arr.order || []).includes(k))
    ];
    const themeLblColor = settings.sheetTheme?.fieldLabelColor || '';
    const renderClassicFieldChip = (f) => {
      const lbl = labels[f.key] || (f.key === 'name' ? (labels.studentName || 'NAME OF STUDENT') : f.label.toUpperCase());
      const val = this._getStudentFieldDisplayValue(student, f.key);
      return `
        <div class="inline-flex items-baseline gap-1 mb-1">
          <span class="tag" style="${themeLblColor ? `color:${themeLblColor};` : ''}">&bull; ${this._escapeHtml(lbl)} :-</span>
          <span class="student-val ${underlineClass} font-bold ${f.key === 'name' ? 'uppercase' : ''}" style="min-width: ${f.key === 'name' ? '52mm' : '24mm'}; color: #000000; font-weight: 700;"><span>${val ? this._escapeHtml(val) : '&nbsp;'}</span></span>
        </div>
      `;
    };
    const nameLineHtml = fieldMap.has('name') ? `<div class="w-full">${renderClassicFieldChip(fieldMap.get('name'))}</div>` : '';
    const otherGridHtml = otherOrdered.length > 0
      ? `<div style="${colsMode === '2-col' ? 'display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 10px;' : 'display: flex; flex-direction: column;'}">${otherOrdered.map(k => renderClassicFieldChip(fieldMap.get(k))).join('')}</div>`
      : '';
    const fieldRowsHtml = nameLineHtml + otherGridHtml;

    // Signatures Footer HTML
    const sigBlocks = [];
    if (sig.clerk?.enabled !== false) {
      const title = sig.clerk?.title || sig.clerk?.label || 'Dealing Clerk / Receiver';
      const clerkName = sig.clerk?.clerkName || '';
      const sub = sig.clerk?.subtitle || '';
      sigBlocks.push(`
        <div class="sig">
          <div class="sig-line"></div>
          <div>${this._escapeHtml(title)}</div>
          ${clerkName ? `<div style="font-size: 10px; color: #444; font-weight: normal;">(${this._escapeHtml(clerkName)})</div>` : ''}
          ${sub ? `<div style="font-size: 9px; color: #666; font-weight: normal;">${this._escapeHtml(sub)}</div>` : ''}
        </div>
      `);
    }
    if (sig.student?.enabled !== false) {
      const title = sig.student?.title || sig.student?.label || "Candidate's Signature";
      const subText = sig.student?.autoSyncName !== false ? (student.name || '') : (sig.student?.subtitle || '');
      sigBlocks.push(`
        <div class="sig">
          <div class="sig-line"></div>
          <div>${this._escapeHtml(title)}</div>
          ${subText ? `<div style="font-size: 10px; color: #444; font-weight: bold; text-transform: uppercase;">(${this._escapeHtml(subText)})</div>` : ''}
        </div>
      `);
    }
    if (sig.principal?.enabled) {
      const title = sig.principal?.title || sig.principal?.label || 'Principal / Competent Authority';
      const sub = sig.principal?.subtitle || 'SEAL & SIGN';
      sigBlocks.push(`
        <div class="sig">
          <div class="sig-line"></div>
          <div>${this._escapeHtml(title)}</div>
          ${sub ? `<div style="font-size: 9.5px; color: #555; font-weight: normal;">(${this._escapeHtml(sub)})</div>` : ''}
        </div>
      `);
    }

    const admDate = student.admissionDate || formatDisplayDate(getTodayDateString());
    const admDateHtml = forPdfExport
      ? `<span>${this._escapeHtml(admDate)}</span>`
      : `<input type="text" class="in-sheet-adm-date-input" value="${this._escapeHtml(admDate)}" placeholder="DD/MM/YYYY" title="Type Date of Admission directly (e.g. 01/12/2026)">`;
    const dateRowHtml = dateBlock.enabled !== false
      ? `<div class="date-row">${this._escapeHtml(dateBlock.label || 'DATE OF ADMISSION :')} ${admDateHtml}</div>`
      : '';

    return `
      <div class="header sheet-header-themed">
        ${logoHtml}
        ${serialBadgeHtml}
        ${headerLinesHtml}
      </div>
      <div class="student-info-band ${photoBandClass}">
        <div class="details" style="${settings.studentFieldsLayout === '2-col' ? 'display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 10px;' : ''}">${fieldRowsHtml}</div>
        ${hasPhoto ? `<div class="student-photo-slot">${photoBoxHtml}</div>` : ''}
      </div>
      ${this._buildTableMarkup(docs, settings, forPdfExport)}
      <div class="receipt-footer-anchor">
        ${sigBlocks.length > 0 ? `<div class="bottom">${sigBlocks.join('')}</div>` : ''}
        ${dateRowHtml ? `<div class="mt-2">${dateRowHtml}</div>` : ''}
      </div>
    `;
  }

  _bindInSheetEvents(student, receipt) {
    if (!this.elA4Page || this.engine.settings.canvasTemplate?.unlocked) return;

    this.elA4Page.querySelectorAll('.in-sheet-adm-date-input').forEach(input => {
      input.addEventListener('change', () => {
        const val = input.value.trim();
        this.engine.updateStudent(student.id, { admissionDate: val, _manualAdmDate: Boolean(val) });
        this._renderFooterControls();
        toast.success(`Admission date updated: ${val || 'Default Today'}`);
      });
    });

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

    this.elA4Page.querySelectorAll('.in-sheet-doc-date-input').forEach(input => {
      input.addEventListener('change', () => {
        const idx = parseInt(input.dataset.idx, 10);
        const val = input.value.trim();
        this.engine.updateDocumentDate(student.id, this.engine.activePreset, idx, val);
        this._renderLiveReceiptPreview();
        if (val) toast.success(`Submission date saved: ${val}`);
      });
    });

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

    this.elA4Page.querySelectorAll('.btn-insert-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.idx, 10);
        const res = this.engine.insertDocumentAt(student.id, this.engine.activePreset, idx, 'NEW DOCUMENT');
        this._renderLiveReceiptPreview();
        this._updateFooterTelemetry();
        if (res) {
          const nextInput = this.elA4Page.querySelector(`.in-sheet-doc-name[data-idx="${res.newIdx}"]`);
          if (nextInput) {
            nextInput.focus();
            nextInput.select();
          }
        }
      });
    });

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

    const quickAddSelect = this.elA4Page.querySelector('#quickAddDocSelect');
    const quickAddRemark = this.elA4Page.querySelector('#quickAddDocRemark');
    const btnQuickSubmit = this.elA4Page.querySelector('#btnQuickAddSubmit');

    const handleQuickAdd = () => {
      const name = quickAddSelect?.value.trim();
      if (!name) {
        toast.info('Select a document from the Master Document List dropdown.');
        quickAddSelect?.focus();
        return;
      }
      const remark = quickAddRemark?.value.trim() || '';
      this.engine.insertDocumentAt(student.id, this.engine.activePreset, receipt.documents.length - 1, {
        name,
        submitted: false,
        remarks: remark
      });
      this._renderLiveReceiptPreview();
      toast.success(`Added "${name}" to receipt`);
    };

    quickAddSelect?.addEventListener('change', () => {
      if (quickAddSelect.value) handleQuickAdd();
    });

    btnQuickSubmit?.addEventListener('click', handleQuickAdd);
  }

  // --- MODAL CONTROLS & ZOOM ---

  _openMasterSettingsModal(activePanelId = 'docregPanelDesigner') {
    if (!this.elMasterSettingsModal) return;
    this.elMasterSettingsModal.classList.remove('hidden');
    this._switchMasterTab(activePanelId);
  }

  _closeMasterSettingsModal() {
    if (!this.elMasterSettingsModal) return;
    this.editingMasterDocIdx = null;
    this.elMasterSettingsModal.classList.add('hidden');
    this._renderAll();
  }

  _switchMasterTab(panelId) {
    const panels = [
      { id: 'docregPanelStudents', tab: 'docregTabBtnStudents', hideTab: true },
      { id: 'docregPanelPresets', tab: 'docregTabBtnPresets', hideTab: true },
      { id: 'docregPanelDesigner', tab: 'docregTabBtnDesigner', hideTab: false }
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
        const hideCls = p.hideTab ? 'hidden ' : 'flex ';
        tabEl.className = isTarget
          ? `${hideCls}master-tab-btn active px-3.5 py-2 text-[12px] font-bold items-center gap-1.5 border-b-2 border-primary text-primary cursor-pointer transition-colors`
          : `${hideCls}master-tab-btn px-3.5 py-2 text-[12px] font-semibold text-secondary hover:text-on-surface items-center gap-1.5 border-b-2 border-transparent cursor-pointer transition-colors`;
      }
    });

    if (panelId === 'docregPanelStudents') {
      this._renderCustomColumnsPills();
      this._renderSpreadsheetRoster();
    }
    if (panelId === 'docregPanelPresets') this._renderMasterDocList();
    if (panelId === 'docregPanelDesigner') this._renderDesignerTab();
  }

  _setZoom(scale) {
    this.currentZoom = Math.max(0.4, Math.min(1.4, scale));
    const collapseBottom = this.currentZoom < 1 ? -Math.round(1122 * (1 - this.currentZoom)) : 0;
    if (this.elA4Page) {
      this.elA4Page.style.transform = `scale(${this.currentZoom})`;
      this.elA4Page.style.marginBottom = `${collapseBottom}px`;
    }
    if (this.elStageExtraCopies) {
      this.elStageExtraCopies.querySelectorAll('.sheet').forEach(sh => {
        sh.style.transformOrigin = 'top center';
        sh.style.transform = `scale(${this.currentZoom})`;
        sh.style.marginBottom = `${collapseBottom}px`;
      });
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

    const scaleW = (vw - 36) / 794;
    const scaleH = (vh - 32) / 1122;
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

    const status = this.engine.getStudentReceiptStatus(student.id, this.engine.activePreset);
    if (this.elGeneratedStatusGroup) {
      if (status.isGenerated) {
        this.elGeneratedStatusGroup.classList.remove('hidden');
        this.elGeneratedStatusGroup.classList.add('flex');
        const dateStr = status.lastSaved ? formatDisplayDate(status.lastSaved.slice(0, 10)) : formatDisplayDate(getTodayDateString());
        if (this.elGeneratedDateBadge) {
          this.elGeneratedDateBadge.textContent = `✓ Generated: ${dateStr}`;
        }
      } else {
        this.elGeneratedStatusGroup.classList.add('hidden');
        this.elGeneratedStatusGroup.classList.remove('flex');
      }
    }

    this._renderRightMissingPanel();
  }

  /**
   * Renders the Print-Studio style Right-Side Read-Only Missing Docs Watch Panel,
   * reflecting live receipt ticks, unchecks, preset changes & linked satisfaction.
   */
  _renderRightMissingPanel() {
    const loadedEl = document.getElementById('docregRightLoadedCountText');
    const missingEl = document.getElementById('docregRightMissingCountText');
    const pulseDot = document.getElementById('docregRightMissingPulseDot');
    const presetBadge = document.getElementById('docregRightPresetBadge');
    const host = document.getElementById('docregRightMissingList');
    if (!loadedEl && !host) return;

    const student = this.engine.getActiveStudent();
    const activePreset = this.engine.activePreset || 'ADMISSION';
    if (presetBadge) presetBadge.textContent = activePreset;

    const presetRules = Array.isArray(this.engine.presets?.[activePreset])
      ? this.engine.presets[activePreset]
      : (masterRegistry.getPresetsMap()[activePreset] || []);
    if (!student) {
      if (loadedEl) loadedEl.textContent = '0 Docs';
      if (missingEl) missingEl.textContent = `${presetRules.length} Docs`;
      if (pulseDot) pulseDot.classList.toggle('hidden', presetRules.length === 0);
      if (host) {
        host.textContent = '';
        const box = document.createElement('div');
        box.className = 'py-8 px-3 text-center text-secondary text-[11px]';
        box.textContent = 'Select or add a student to inspect missing documents.';
        host.appendChild(box);
      }
      return;
    }

    const receipt = this.engine.getOrCreateStudentReceipt(student.id, activePreset);
    const receiptDocs = receipt.documents || [];
    const submittedRows = receiptDocs.filter(d => d.submitted);
    const submittedNames = submittedRows.map(d => d.name).filter(Boolean);

    const masterDocMap = new Map(masterRegistry.getDocuments().map(d => [d.officialName, d]));
    const missingRules = [];
    const linkedSatisfied = [];

    presetRules.forEach((ruleName) => {
      const sat = masterRegistry.resolveSatisfiedDocInfo(ruleName, submittedNames);
      if (!sat.satisfied) {
        const meta = masterDocMap.get(masterRegistry.resolveCanonicalDocName(ruleName));
        missingRules.push({
          ruleName,
          shortCode: meta?.shortCode || '',
          badge: this.engine.getDocumentBadge(ruleName) || meta?.badge || ''
        });
      } else if (sat.viaLinked) {
        linkedSatisfied.push({
          ruleName,
          reason: sat.reason || `Via ${sat.viaDoc}`
        });
      }
    });

    const loadedCount = submittedRows.length;
    const missingCount = missingRules.length;

    if (loadedEl) loadedEl.textContent = `${loadedCount} Docs`;
    if (missingEl) missingEl.textContent = `${missingCount} Docs`;
    if (pulseDot) pulseDot.classList.toggle('hidden', missingCount === 0);
    if (!host) return;

    host.textContent = '';

    if (missingCount === 0) {
      const doneCard = document.createElement('div');
      doneCard.className = 'p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 flex items-center gap-2';
      const ic = document.createElement('span');
      ic.className = 'material-symbols-outlined text-[20px] text-emerald-600 shrink-0';
      ic.textContent = 'check_circle';
      doneCard.appendChild(ic);

      const col = document.createElement('div');
      col.className = 'min-w-0';
      const t1 = document.createElement('div');
      t1.className = 'text-[11.5px] font-extrabold';
      t1.textContent = 'All Preset Docs Submitted';
      const t2 = document.createElement('div');
      t2.className = 'text-[10px] text-emerald-700';
      t2.textContent = `Every required doc from "${activePreset}" is received.`;
      col.appendChild(t1);
      col.appendChild(t2);
      doneCard.appendChild(col);
      host.appendChild(doneCard);
    }

    linkedSatisfied.forEach((lk) => {
      const lCard = document.createElement('div');
      lCard.className = 'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50/70';
      const lLeft = document.createElement('div');
      lLeft.className = 'flex items-center gap-1.5 min-w-0 flex-1';
      const ic = document.createElement('span');
      ic.className = 'material-symbols-outlined text-[16px] text-emerald-600 shrink-0';
      ic.textContent = 'link';
      lLeft.appendChild(ic);

      const lCol = document.createElement('div');
      lCol.className = 'min-w-0 flex-1';
      const rName = document.createElement('div');
      rName.className = 'text-[10.5px] font-extrabold text-emerald-950 truncate';
      rName.textContent = lk.ruleName;
      const rSub = document.createElement('div');
      rSub.className = 'text-[9px] font-mono-code font-bold text-emerald-700 truncate';
      rSub.textContent = `LINKED OK • ${lk.reason}`;
      lCol.appendChild(rName);
      lCol.appendChild(rSub);
      lLeft.appendChild(lCol);
      lCard.appendChild(lLeft);
      host.appendChild(lCard);
    });

    missingRules.forEach((m) => {
      const item = document.createElement('div');
      item.className = 'flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-rose-300 bg-rose-50/75 shadow-2xs';

      const left = document.createElement('div');
      left.className = 'flex items-center gap-1.5 min-w-0 flex-1';

      const dotWrap = document.createElement('span');
      dotWrap.className = 'relative flex h-2 w-2 shrink-0';
      const ping = document.createElement('span');
      ping.className = 'animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-80';
      const dot = document.createElement('span');
      dot.className = 'relative inline-flex rounded-full h-2 w-2 bg-rose-600';
      dotWrap.appendChild(ping);
      dotWrap.appendChild(dot);
      left.appendChild(dotWrap);

      const col = document.createElement('div');
      col.className = 'min-w-0 flex-1';
      const titleEl = document.createElement('div');
      titleEl.className = 'text-[10.5px] font-extrabold text-rose-900 truncate';
      titleEl.textContent = m.ruleName;
      titleEl.title = m.ruleName;
      col.appendChild(titleEl);

      const metaParts = [];
      if (m.shortCode) metaParts.push(`[${m.shortCode}]`);
      if (m.badge) metaParts.push(m.badge.toUpperCase());
      metaParts.push('NOT RECEIVED');
      const subEl = document.createElement('div');
      subEl.className = 'text-[9px] font-mono-code text-rose-700 font-semibold truncate';
      subEl.textContent = metaParts.join(' • ');
      col.appendChild(subEl);

      left.appendChild(col);
      item.appendChild(left);
      host.appendChild(item);
    });
  }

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
        callback(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  async _saveBinaryFileWithDialog(bytesUint8, defaultFileName, extension, filterName, mimeType, options = {}) {
    const invoke = typeof window !== 'undefined'
      ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
      : null;

    if (typeof invoke === 'function') {
      const chosenPath = await invoke('pick_native_save_file', {
        defaultName: defaultFileName,
        extension,
        filterName
      });
      if (!chosenPath) {
        return { success: false, cancelled: true };
      }
      const extSuffix = `.${extension.replace(/^\./, '')}`;
      const finalPath = chosenPath.toLowerCase().endsWith(extSuffix.toLowerCase())
        ? chosenPath
        : `${chosenPath}${extSuffix}`;

      await invoke('write_binary_file', {
        path: finalPath,
        bytes: Array.from(bytesUint8)
      });

      if (options.openSavedFile) {
        invoke('open_file_external', { path: finalPath }).catch(() => {});
      } else {
        const parentFolder = finalPath.replace(/[\\/][^\\/]+$/, '');
        if (parentFolder) {
          invoke('open_in_explorer', { path: parentFolder }).catch(() => {});
        }
      }
      return { success: true, cancelled: false, path: finalPath };
    }

    // Browser / Playwright fallback
    const blob = new Blob([bytesUint8], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultFileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { success: true, cancelled: false, path: defaultFileName, isBrowserDownload: true };
  }

  _closePdfCompletionModal() {
    this.elPdfCompletionModal?.classList.add('hidden');
  }

  _showPdfCompletionModal(summary) {
    this.lastPdfCompletionInfo = summary;
    if (!this.elPdfCompletionModal) return;

    const count = summary.files?.length || 1;
    if (this.elPdfCompletionTitle) {
      this.elPdfCompletionTitle.textContent = count > 1
        ? `${count} Separate Receipt PDFs Saved!`
        : 'A4 Receipt PDF Saved Successfully!';
    }
    if (this.elPdfCompletionSubtitle) {
      this.elPdfCompletionSubtitle.textContent = count > 1
        ? `Saved ${count} numbered student PDFs directly to your Downloads folder.`
        : `Saved directly with zero manual prompts.`;
    }
    if (this.elPdfCompletionFilesList) {
      this.elPdfCompletionFilesList.innerHTML = (summary.files || []).map(f => `
        <div class="flex items-center justify-between gap-2 text-on-surface">
          <span class="truncate font-bold">📄 ${this._escapeHtml(f.fileName)}</span>
          <span class="text-[10px] text-emerald-600 font-bold shrink-0">${f.pageCount || 1} pg</span>
        </div>
      `).join('');
    }
    if (this.elPdfCompletionFolderPath) {
      this.elPdfCompletionFolderPath.textContent = summary.folderPath || 'Downloads\\DocMitra Receipts';
    }
    this.elPdfCompletionModal.classList.remove('hidden');
  }

  async _savePdfDirectToDownloads(bytesUint8, fileName) {
    const invoke = typeof window !== 'undefined'
      ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
      : null;

    if (typeof invoke === 'function') {
      const dlDir = await invoke('resolve_docmitra_downloads_dir');
      const fullPath = `${dlDir.replace(/[\\/]+$/, '')}\\${fileName}`;
      await invoke('write_binary_file', {
        path: fullPath,
        bytes: Array.from(bytesUint8)
      });
      return { success: true, folderPath: dlDir, fullPath, fileName };
    }

    // Browser / Playwright fallback
    const blob = new Blob([bytesUint8], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return { success: true, folderPath: 'Downloads\\DocMitra Receipts', fullPath: fileName, fileName, blobUrl: url };
  }

  async _renderStudentA4ToCanvas(student, stage, settings, isDual, isCanvasMode) {
    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    let inner = '';
    if (isDual) {
      inner = `
        <div class="sheet-frame">
          <div class="dual-copy-half">${this._buildClassicReceiptHtml(student, receipt, receipt.documents, settings, 'COLLEGE OFFICE COPY', true)}</div>
          <div class="dual-split-divider"></div>
          <div class="dual-copy-half">${this._buildClassicReceiptHtml(student, receipt, receipt.documents, settings, 'CANDIDATE ACKNOWLEDGEMENT COPY', true)}</div>
        </div>
      `;
    } else if (isCanvasMode) {
      inner = this._buildCanvasReceiptHtml(student, receipt, receipt.documents, settings, true);
    } else {
      inner = `
        <div class="sheet-frame">
          ${this._buildClassicReceiptHtml(student, receipt, receipt.documents, settings, 'LIST OF DOCUMENT (ORIGNAL)', true)}
        </div>
      `;
    }

    const sheetModeClass = isCanvasMode ? 'is-canvas-mode' : (!isDual ? 'is-single-flow' : '');
    stage.innerHTML = `
      <div class="sheet style-${settings.tableStyle || 'academic'} ${sheetModeClass} is-print-clean is-pdf-export">
        ${inner}
      </div>
    `;
    this._applyTableStyleToSheet(stage);

    const sheetEl = stage.querySelector('.sheet');
    this._applySheetThemeVariables(sheetEl, settings);
    if (!isDual && !isCanvasMode && sheetEl) {
      const docLen = receipt?.documents?.length || 18;
      if (docLen > 18) {
        const fit = this.engine.calculate1PageFit(docLen);
        sheetEl.style.setProperty('--row-height', `${Math.min(Number(settings.rowHeight || 7), fit.rowHeight)}mm`);
        sheetEl.style.setProperty('--table-font-size', `${Math.min(Number(settings.tableFontSize || 11), fit.tableFontSize)}px`);
        sheetEl.style.setProperty('--sig-gap', `${Math.min(Number(settings.signatureGap || 45), fit.signatureGap)}mm`);
      }
    }

    const imgs = Array.from(sheetEl.querySelectorAll('img'));
    await Promise.all(imgs.map(img => (typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve())));

    const activeBg = '#ffffff';
    return await html2canvas(sheetEl, {
      scale: 3,
      useCORS: true,
      backgroundColor: activeBg,
      logging: false,
      width: sheetEl.offsetWidth,
      height: sheetEl.offsetHeight,
      windowWidth: sheetEl.offsetWidth,
      windowHeight: sheetEl.offsetHeight,
      onclone: (clonedDoc) => {
        clonedDoc.documentElement.style.background = activeBg;
        clonedDoc.body.style.background = activeBg;
      }
    });
  }

  async _generateAndSaveA4Pdf(students, options = {}) {
    if (!Array.isArray(students) || students.length === 0) return null;
    const PDFDocument = window.PDFLib?.PDFDocument;
    if (!PDFDocument) {
      toast.error('PDF library not loaded yet. Please try again.');
      return null;
    }

    if (this.engine.settings.canvasTemplate?.unlocked) {
      this.engine.setCanvasUnlocked(false);
    }

    const stage = this.elPdfExportStage || (() => {
      const d = document.createElement('div');
      d.id = 'docregPdfExportStage';
      document.querySelector('.document-register-scope')?.appendChild(d) || document.body.appendChild(d);
      this.elPdfExportStage = d;
      return d;
    })();

    const settings = this.engine.settings;
    const isDual = settings.layoutMode === 'dual';
    const isCanvasMode = Boolean(settings.canvasTemplate?.useCustomLayout) && !isDual;
    const mode = options.separateFiles && students.length > 1 ? 'separate' : 'combined';
    const namingPlan = this.engine.buildSmartPdfFileNames(students, mode, this.sidebarYearFilter);

    try {
      const A4_WIDTH_PT = 595.28;
      const A4_HEIGHT_PT = 841.89;
      let lastRenderedCanvas = null;
      const savedEntries = [];
      let totalBytes = 0;

      if (namingPlan.mode === 'separate') {
        for (let i = 0; i < namingPlan.files.length; i++) {
          const item = namingPlan.files[i];
          toast.info(`Saving PDF ${i + 1} of ${namingPlan.files.length}: ${item.fileName}...`);
          const canvas = await this._renderStudentA4ToCanvas(item.student, stage, settings, isDual, isCanvasMode);
          lastRenderedCanvas = canvas;
          const pdfDoc = await PDFDocument.create();
          const pngBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
          const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
          const pngImage = await pdfDoc.embedPng(pngBytes);
          const page = pdfDoc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
          page.drawImage(pngImage, { x: 0, y: 0, width: A4_WIDTH_PT, height: A4_HEIGHT_PT });
          const pdfBytes = await pdfDoc.save();
          totalBytes += pdfBytes.length;
          const res = await this._savePdfDirectToDownloads(pdfBytes, item.fileName);
          savedEntries.push({ ...res, pageCount: 1 });
        }
      } else {
        const pdfDoc = await PDFDocument.create();
        for (let i = 0; i < students.length; i++) {
          if (students.length > 1) {
            toast.info(`Generating A4 PDF page ${i + 1} of ${students.length}...`);
          }
          const canvas = await this._renderStudentA4ToCanvas(students[i], stage, settings, isDual, isCanvasMode);
          lastRenderedCanvas = canvas;
          const pngBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
          const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
          const pngImage = await pdfDoc.embedPng(pngBytes);
          const page = pdfDoc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
          page.drawImage(pngImage, { x: 0, y: 0, width: A4_WIDTH_PT, height: A4_HEIGHT_PT });
        }
        const pdfBytes = await pdfDoc.save();
        totalBytes = pdfBytes.length;
        const res = await this._savePdfDirectToDownloads(pdfBytes, namingPlan.fileName);
        savedEntries.push({ ...res, pageCount: pdfDoc.getPageCount() });
      }

      const firstEntry = savedEntries[0] || {};
      if (typeof window !== 'undefined') {
        window.__DOCREG_LAST_PDF = {
          fileName: firstEntry.fileName,
          fileNames: savedEntries.map(e => e.fileName),
          pageCount: savedEntries.reduce((acc, e) => acc + (e.pageCount || 1), 0),
          byteLength: totalBytes,
          previewDataUrl: typeof lastRenderedCanvas?.toDataURL === 'function' ? lastRenderedCanvas.toDataURL('image/png') : null
        };
      }

      const invoke = typeof window !== 'undefined'
        ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
        : null;
      if (firstEntry.folderPath && typeof invoke === 'function') {
        invoke('open_in_explorer', { path: firstEntry.folderPath }).catch(() => {});
      }

      this._showPdfCompletionModal({
        folderPath: firstEntry.folderPath || 'Downloads\\DocMitra Receipts',
        primaryFilePath: firstEntry.fullPath,
        blobUrl: firstEntry.blobUrl,
        files: savedEntries
      });

      toast.success(`Saved ${savedEntries.length > 1 ? savedEntries.length + ' PDFs' : firstEntry.fileName} directly to Downloads!`);
      return firstEntry;
    } catch (err) {
      console.error('[DocRegister] Failed to generate A4 PDF:', err);
      toast.error(`PDF generation failed: ${err.message}`);
      return null;
    } finally {
      stage.innerHTML = '';
    }
  }

  _buildPrintableSheetsInto(hostContainer, students, withPreviewHeaders = false) {
    const settings = this.engine.settings;
    const isDual = settings.layoutMode === 'dual';
    const isCanvasMode = Boolean(settings.canvasTemplate?.useCustomLayout) && !isDual;
    const copies = this.engine.getActiveReceiptCopies(settings);

    hostContainer.innerHTML = '';
    const sheetElements = [];
    const totalEstimated = students.length * (isDual ? 1 : copies.length);

    students.forEach(student => {
      const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
      const copyList = isDual ? [copies[0] || { key: 'standard', label: '' }] : copies;
      copyList.forEach((copyItem, cIdx) => {
        let inner = '';
        if (isDual) {
          inner = `
            <div class="sheet-frame">
              <div class="dual-copy-half">${this._buildClassicReceiptHtml(student, receipt, receipt.documents, settings, 'COLLEGE OFFICE COPY', true, copies[0]?.label || '', copies[0]?.key || 'student')}</div>
              <div class="dual-split-divider"></div>
              <div class="dual-copy-half">${this._buildClassicReceiptHtml(student, receipt, receipt.documents, settings, 'CANDIDATE ACKNOWLEDGEMENT COPY', true, copies[1]?.label || copies[0]?.label || '', copies[1]?.key || 'college')}</div>
            </div>
          `;
        } else if (isCanvasMode) {
          inner = this._buildCanvasReceiptHtml(student, receipt, receipt.documents, settings, true, null, copyItem.label, copyItem.key || 'student');
        } else {
          inner = `
            <div class="sheet-frame">
              ${this._buildClassicReceiptHtml(student, receipt, receipt.documents, settings, 'LIST OF DOCUMENT (ORIGNAL)', true, copyItem.label, copyItem.key || 'student')}
            </div>
          `;
        }

        const sheetModeClass = isCanvasMode ? 'is-canvas-mode' : (!isDual ? 'is-single-flow' : '');
        const sheetEl = document.createElement('div');
        sheetEl.className = `sheet style-${settings.tableStyle || 'academic'} ${sheetModeClass} is-print-clean`;
        sheetEl.dataset.studentId = student.id;
        sheetEl.dataset.copyKey = copyItem.key || `copy_${cIdx}`;
        sheetEl.innerHTML = inner;

        if (withPreviewHeaders) {
          const wrap = document.createElement('div');
          wrap.className = 'docreg-preview-sheet-wrap';
          const lbl = document.createElement('div');
          lbl.className = 'docreg-preview-sheet-label';
          const sheetNum = sheetElements.length + 1;
          const copyTag = copyItem.label ? ` • ${copyItem.label}` : '';
          lbl.textContent = `Sheet ${sheetNum} of ${totalEstimated} — ${student.name || 'STUDENT'}${copyTag}`;
          wrap.appendChild(lbl);
          wrap.appendChild(sheetEl);
          hostContainer.appendChild(wrap);
        } else {
          hostContainer.appendChild(sheetEl);
        }

        this._applyTableStyleToSheet(sheetEl);
        this._applySheetThemeVariables(sheetEl, settings);

        if (!isDual && !isCanvasMode) {
          const docLen = receipt?.documents?.length || 18;
          if (docLen > 18) {
            const fit = this.engine.calculate1PageFit(docLen);
            sheetEl.style.setProperty('--row-height', `${Math.min(Number(settings.rowHeight || 7), fit.rowHeight)}mm`);
            sheetEl.style.setProperty('--table-font-size', `${Math.min(Number(settings.tableFontSize || 11), fit.tableFontSize)}px`);
            sheetEl.style.setProperty('--sig-gap', `${Math.min(Number(settings.signatureGap || 45), fit.signatureGap)}mm`);
          }
        }
        sheetElements.push(sheetEl);
      });
    });

    return { sheetElements, copies };
  }

  _setPrintPreviewZoom(scale) {
    this.printPreviewZoom = Math.max(0.45, Math.min(1.2, scale));
    const collapseBottom = this.printPreviewZoom < 1 ? -Math.round(1122 * (1 - this.printPreviewZoom)) : 0;
    this.elPrintPreviewSheetsHost?.querySelectorAll('.sheet').forEach(sh => {
      sh.style.transformOrigin = 'top center';
      sh.style.transform = `scale(${this.printPreviewZoom})`;
      sh.style.marginBottom = `${collapseBottom}px`;
    });
    this.previewZoomBtns?.forEach(btn => {
      const bz = parseFloat(btn.dataset.zoom || '0.72');
      const isMatch = Math.abs(bz - this.printPreviewZoom) < 0.03;
      btn.className = isMatch
        ? 'docreg-preview-zoom-btn px-2.5 py-1 rounded-lg bg-primary text-white cursor-pointer'
        : 'docreg-preview-zoom-btn px-2.5 py-1 rounded-lg text-slate-300 hover:text-white cursor-pointer';
    });
  }

  async _openPrintPreviewModal(students) {
    if (!Array.isArray(students) || students.length === 0) return false;
    if (!this.elPrintPreviewModal || !this.elPrintPreviewSheetsHost) {
      return await this._openSystemPrintForStudents(students);
    }

    if (this.engine.settings.canvasTemplate?.unlocked) {
      this.engine.setCanvasUnlocked(false);
    }

    this._pendingPrintStudents = students;
    const { sheetElements } = this._buildPrintableSheetsInto(this.elPrintPreviewSheetsHost, students, true);

    if (this.elPrintPreviewSheetBadge) {
      const cnt = sheetElements.length;
      this.elPrintPreviewSheetBadge.textContent = `Total: ${cnt} ${cnt === 1 ? 'Sheet' : 'Sheets'}`;
    }

    const bodyEl = document.getElementById('docregPrintPreviewBody');
    const vw = bodyEl?.clientWidth || window.innerWidth || 1200;
    const autoScale = Math.max(0.55, Math.min(0.88, (vw - 80) / 794));
    this._setPrintPreviewZoom(autoScale);

    this.elPrintPreviewModal.classList.remove('hidden');

    const invoke = typeof window !== 'undefined'
      ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
      : null;
    if (typeof invoke === 'function') {
      invoke('set_print_preview_active', { active: true }).catch(() => {});
    }

    const imgs = Array.from(this.elPrintPreviewSheetsHost.querySelectorAll('img'));
    await Promise.all(imgs.map(img => (typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve())));
    requestAnimationFrame(() => this.elBtnPreviewTriggerPrint?.focus());
    return true;
  }

  _closePrintPreviewModal() {
    if (this.elPrintPreviewModal) {
      this.elPrintPreviewModal.classList.add('hidden');
    }
    if (this.elPrintPreviewSheetsHost) {
      this.elPrintPreviewSheetsHost.innerHTML = '';
    }
    this._pendingPrintStudents = [];
    const invoke = typeof window !== 'undefined'
      ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
      : null;
    if (typeof invoke === 'function') {
      invoke('set_print_preview_active', { active: false }).catch(() => {});
    }
  }

  async _openSystemPrintForStudents(students) {
    if (!Array.isArray(students) || students.length === 0) return false;
    if (this.engine.settings.canvasTemplate?.unlocked) {
      this.engine.setCanvasUnlocked(false);
    }

    const container = this.elBatchPrintContainer || (() => {
      const el = document.createElement('div');
      el.id = 'docregBatchPrintContainer';
      el.className = 'document-register-scope';
      document.body.appendChild(el);
      this.elBatchPrintContainer = el;
      return el;
    })();

    // Mount print container directly onto document.body so NO app flex/overflow-hidden/dark-bg ancestor can ever clip Page 2 or bleed dark strip!
    const origParent = container.parentNode;
    if (origParent !== document.body) {
      document.body.appendChild(container);
    }
    container.classList.add('document-register-scope');

    const settings = this.engine.settings;
    const { sheetElements, copies } = this._buildPrintableSheetsInto(container, students, false);

    const imgs = Array.from(container.querySelectorAll('img'));
    await Promise.all(imgs.map(img => (typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve())));
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {});
    }

    const namingPlan = this.engine.buildSmartPdfFileNames(students, 'combined', this.sidebarYearFilter);
    const jobTitle = String(namingPlan.fileName || 'Document_Receipt').replace(/\.pdf$/i, '');
    const prevDocTitle = document.title;

    if (typeof window !== 'undefined') {
      window.__DOCREG_LAST_PRINT = {
        pageCount: sheetElements.length,
        studentCount: students.length,
        copyLabels: copies.map(c => c.label),
        jobTitle,
        mountedOnBody: container.parentNode === document.body,
        dateColVisible: settings.showDateColumn !== false
      };
    }

    this._isBatchPrinting = true;
    document.body.classList.add('docreg-is-batch-printing');
    document.title = jobTitle;

    const invoke = typeof window !== 'undefined'
      ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
      : null;
    if (typeof invoke === 'function') {
      invoke('set_print_preview_active', { active: true }).catch(() => {});
    }

    const cleanupPrint = () => {
      document.title = prevDocTitle;
      document.body.classList.remove('docreg-is-batch-printing');
      container.innerHTML = '';
      if (origParent && origParent !== document.body) {
        origParent.appendChild(container);
      }
      this._isBatchPrinting = false;
      const previewOpen = this.elPrintPreviewModal && !this.elPrintPreviewModal.classList.contains('hidden');
      if (typeof invoke === 'function' && !previewOpen) {
        invoke('set_print_preview_active', { active: false }).catch(() => {});
      }
      window.removeEventListener('afterprint', cleanupPrint);
    };
    window.addEventListener('afterprint', cleanupPrint, { once: true });

    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      window.print();
    } catch (err) {
      cleanupPrint();
      toast.error(`Print dialog failed: ${err.message}`);
      return false;
    }

    // Fallback cleanup if OS dialog was dismissed silently without firing afterprint
    setTimeout(() => {
      if (this._isBatchPrinting) cleanupPrint();
    }, 1500);
    return true;
  }

  async _executeSaveAndPrint() {
    let student = this.engine.getActiveStudent();
    if (!student) {
      toast.warning('No student selected to print');
      return;
    }
    if (this.engine.settings.canvasTemplate?.unlocked) {
      this.engine.setCanvasUnlocked(false);
    }
    // Stamp Today's current Date of Admission on Print unless explicitly customized inline
    if (!student._manualAdmDate) {
      const todayStr = formatDisplayDate(getTodayDateString());
      this.engine.updateStudent(student.id, { admissionDate: todayStr });
      student = this.engine.getActiveStudent();
    }
    const receipt = this.engine.getOrCreateStudentReceipt(student.id, this.engine.activePreset);
    const saved = this.engine.saveStudentReceipt(student.id, this.engine.activePreset, receipt.documents, true, true);
    this._renderAll();
    const copyCount = this.engine.getActiveReceiptCopies().length;
    toast.success(`Printed Rev #${saved.revision} — Today's Date Applied (${copyCount} ${copyCount > 1 ? 'copies' : 'page'})`);
    await this._openPrintPreviewModal([student]);
  }

  async _executeBatchPrintSelected(explicitStudents = null) {
    let students = Array.isArray(explicitStudents) && explicitStudents.length > 0
      ? explicitStudents
      : (this.engine.students || []).filter(s => this.selectedStudentIds.has(s.id));

    if (students.length === 0) {
      toast.warning('Select at least one student from the sidebar to print');
      return;
    }

    const todayStr = formatDisplayDate(getTodayDateString());
    students = students.map(st => {
      if (!st._manualAdmDate) {
        this.engine.updateStudent(st.id, { admissionDate: todayStr });
      }
      const latestSt = this.engine.students.find(x => x.id === st.id) || st;
      const rec = this.engine.getOrCreateStudentReceipt(latestSt.id, this.engine.activePreset);
      this.engine.saveStudentReceipt(latestSt.id, this.engine.activePreset, rec.documents, false, true);
      return latestSt;
    });
    this._renderAll();

    const copyCount = this.engine.getActiveReceiptCopies().length;
    const totalPages = students.length * (this.engine.settings.layoutMode === 'dual' ? 1 : copyCount);
    toast.info(`Previewing ${students.length} student(s) with Today's Date (${totalPages} A4 sheet(s))`);
    await this._openPrintPreviewModal(students);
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
