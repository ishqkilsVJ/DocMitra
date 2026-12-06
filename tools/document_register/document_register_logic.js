/**
 * Document Register Logic & Data Engine (DocMitra Suite)
 * Hybrid Deomogra Nursing School & Administrative Bento Architecture
 * Pure Data Models, LocalStorage Persistence, Dynamic CSV/Excel Generator & Parser,
 * 1-Page Fit Calculator, JSON Backup/Restore, Interactive Row Manipulation & Smart Toggles.
 * 
 * STRICT RULE: Pure business logic, zero direct DOM manipulation.
 */

import { masterRegistry } from '../../src/core/master-registry.js';
import writeXlsxFile from 'write-excel-file/universal';
import readXlsxFile from 'read-excel-file/universal';

// LocalStorage Keys
export const STORAGE_KEYS = {
  STUDENTS: 'docmitra_docreg_students',
  SETTINGS: 'docmitra_docreg_settings',
  PRESETS: 'docmitra_docreg_presets',
  RECORDS: 'docmitra_docreg_records',
  RECYCLE_BIN: 'docmitra_docreg_recycle_bin',
  ACTIVE_STUDENT_ID: 'docmitra_docreg_active_student_id',
  ACTIVE_PRESET: 'docmitra_docreg_active_preset',
  SCHOOL_NO: 'docmitra_docreg_school_no',
  ACADEMIC_YEAR: 'docmitra_docreg_academic_year'
};

// Official 13-Document Checklist Sequence (Final Canonical ADMISSION List)
export const DEOMOGRA_DEFAULT_DOCS = [
  ['AADHAAR CARD', '✓', ''],
  ['10TH MARKSHEET CERTIFICATE', '✓', ''],
  ['10TH PASSING CERTIFICATE', '✓', ''],
  ['12TH MARKSHEET CERTIFICATE', '✓', ''],
  ['12TH PASSING CERTIFICATE', '✓', ''],
  ['12TH LEAVING CERTIFICATE', '✓', ''],
  ['CASTE CERTIFICATE', '✓', ''],
  ['VALIDITY CERTIFICATE', '✓', ''],
  ['NATIONALITY AND DOMICILE CERTIFICATE', '✓', ''],
  ['INCOME CERTIFICATE', '✓', ''],
  ['CET APPLICATION FORM', '', ''],
  ['APAAR ID', '', ''],
  ['CET ALLOTMENT LETTER', '', '']
];

export const DEFAULT_DOCUMENT_BADGES = {
  'AADHAAR CARD': 'necessary',
  '10TH MARKSHEET CERTIFICATE': 'necessary',
  '10TH PASSING CERTIFICATE': 'necessary',
  '12TH MARKSHEET CERTIFICATE': 'necessary',
  '12TH PASSING CERTIFICATE': 'necessary',
  '12TH LEAVING CERTIFICATE': 'necessary',
  'CASTE CERTIFICATE': 'necessary',
  'VALIDITY CERTIFICATE': 'necessary',
  'NATIONALITY AND DOMICILE CERTIFICATE': 'necessary',
  'INCOME CERTIFICATE': 'necessary',
  'CET APPLICATION FORM': 'optional',
  'APAAR ID': 'optional',
  'CET ALLOTMENT LETTER': 'optional'
};

// Strictly 2 Canonical Built-in Presets (ADMISSION + EXTRA)
export const BUILTIN_PRESETS = {
  "ADMISSION": DEOMOGRA_DEFAULT_DOCS.map(d => d[0]),
  "EXTRA": [
    '10TH MARKSHEET CUM CERTIFICATE',
    '12TH MARKSHEET CUM CERTIFICATE',
    '1ST YEAR MARKSHEET',
    '2ND YEAR MARKSHEET',
    '3RD YEAR MARKSHEET',
    '4TH YEAR MARKSHEET',
    'ATTEMPT CERTIFICATE',
    'BANK PASSBOOK',
    'BONAFIDE CERTIFICATE',
    'DEGREE CERTIFICATE',
    'DOMICILE CERTIFICATE',
    'GAP CERTIFICATE',
    'MEDICAL FITNESS CERTIFICATE',
    'NATIONALITY CERTIFICATE',
    'PARENT DECLARATION',
    'PASSING CERTIFICATE',
    'PHOTO',
    'REGISTRATION CERTIFICATE',
    'SELF DECLARATION'
  ]
};

export const DEFAULT_CANVAS_ELEMENTS = {
  logo: { id: "logo", label: "College Logo", xMm: 12, yMm: 10, wMm: 24, hMm: 24, fontSize: 10, bold: true, italic: false, color: "#64748b", align: "center" },
  collegeName: { id: "collegeName", label: "College Name", xMm: 42, yMm: 11, wMm: 132, fontSize: 20, bold: true, italic: false, color: "#78350f", align: "center" },
  headerSubtitles: { id: "headerSubtitles", label: "Header Subtitles", xMm: 42, yMm: 20, wMm: 132, fontSize: 20, bold: true, italic: false, color: "#ff0000", align: "center" },
  badge: { id: "badge", label: "Number Badge", xMm: 182, yMm: 11, wMm: 16, hMm: 16, fontSize: 15.5, bold: true, italic: false, color: "#1c1917", align: "center" },
  photo: { id: "photo", label: "Student Photo", xMm: 176, yMm: 35.5, wMm: 24, hMm: 28, fontSize: 9, bold: true, italic: false, color: "#64748b", align: "center" },
  field_name: { id: "field_name", label: "{NAME OF STUDENT}", xMm: 12, yMm: 37, wMm: 158, fontSize: 12, bold: true, italic: false, color: "#92400e", align: "left", labelStyle: { fontSize: 13, color: "#92400e", bold: true, italic: false, underline: false }, valueStyle: { fontSize: 14.5, color: "#1c1917", bold: true, italic: false, underline: false } },
  field_course: { id: "field_course", label: "{Course}", xMm: 96, yMm: 58, wMm: 74, fontSize: 11, bold: false, italic: false, color: "#92400e", align: "left", labelStyle: { color: "#92400e", bold: true, italic: false }, valueStyle: { color: "#1c1917", bold: false, italic: false, underline: true } },
  field_rollNo: { id: "field_rollNo", label: "{Roll No}", xMm: 96, yMm: 65, wMm: 74, fontSize: 11, bold: false, italic: false, color: "#92400e", align: "left", labelStyle: { color: "#92400e", bold: true, italic: false }, valueStyle: { color: "#1c1917", bold: false, italic: false, underline: true } },
  field_aadhaarNo: { id: "field_aadhaarNo", label: "{Aadhaar No}", xMm: 12, yMm: 44, wMm: 82, fontSize: 11, bold: false, italic: false, color: "#92400e", align: "left", labelStyle: { fontSize: 13, color: "#92400e", bold: true, italic: false, underline: false }, valueStyle: { fontSize: 13, color: "#1c1917", bold: false, italic: false, underline: false } },
  field_dob: { id: "field_dob", label: "{Date of Birth}", xMm: 12, yMm: 65, wMm: 82, fontSize: 11, bold: false, italic: false, color: "#92400e", align: "left", labelStyle: { fontSize: 13, color: "#92400e", bold: true, italic: false, underline: false }, valueStyle: { fontSize: 13, color: "#1c1917", bold: false, italic: false, underline: false } },
  field_admissionNo: { id: "field_admissionNo", label: "{Admission No}", xMm: 96, yMm: 44, wMm: 74, fontSize: 11, bold: false, italic: false, color: "#92400e", align: "left", labelStyle: { fontSize: 13, color: "#92400e", bold: true, italic: false, underline: false }, valueStyle: { fontSize: 13, color: "#1c1917", bold: false, italic: false, underline: false } },
  field_category: { id: "field_category", label: "{Category}", xMm: 12, yMm: 58, wMm: 82, fontSize: 11, bold: false, italic: false, color: "#92400e", align: "left", labelStyle: { color: "#92400e", bold: true, italic: false }, valueStyle: { color: "#1c1917", bold: false, italic: false, underline: true } },
  field_year: { id: "field_year", label: "{Year}", xMm: 12, yMm: 72, wMm: 82, fontSize: 11, bold: false, italic: false, color: "#92400e", align: "left", labelStyle: { color: "#92400e", bold: true, italic: false }, valueStyle: { color: "#1c1917", bold: false, italic: false, underline: true } },
  field_custom_cet_app: { id: "field_custom_cet_app", label: "{CET APP.}", xMm: 12, yMm: 51, wMm: 82, fontSize: 12, bold: false, italic: false, color: "#111111", align: "left", labelStyle: { fontSize: 13, color: "#953309", bold: true, italic: false, underline: false }, valueStyle: { fontSize: 13, color: "#0f0f0f", bold: false, italic: false, underline: true } },
  field_custom_air_no: { id: "field_custom_air_no", label: "{AIR NO.}", xMm: 96, yMm: 51, wMm: 74, fontSize: 12, bold: false, italic: false, color: "#111111", align: "left", labelStyle: { fontSize: 13, color: "#852e00", bold: true, italic: false, underline: false }, valueStyle: { fontSize: 13, color: "#111111", bold: false, italic: false, underline: false } },
  docTable: { id: "docTable", label: "Document Table", xMm: 12, yMm: 66, wMm: 186, fontSize: 12.5, bold: false, italic: false, color: "#1c1917", align: "left" },
  sigClerk: { id: "sigClerk", label: "Clerk Signature", xMm: 13, yMm: 262.5, wMm: 52, fontSize: 11, bold: true, italic: false, color: "#78350f", align: "center" },
  sigStudent: { id: "sigStudent", label: "Candidate Signature", xMm: 79.5, yMm: 263.5, wMm: 52, fontSize: 11, bold: true, italic: false, color: "#1c1917", align: "center" },
  sigPrincipal: { id: "sigPrincipal", label: "Principal Signature", xMm: 145, yMm: 262.5, wMm: 52, fontSize: 11, bold: true, italic: false, color: "#78350f", align: "center" },
  dateRow: { id: "dateRow", label: "Admission Date Row", xMm: 11, yMm: 276.5, wMm: 85, fontSize: 11, bold: true, italic: false, color: "#78350f", align: "left" }
};

// 14 Crisp White-Paper Designer A4 Themes (Rich colored Headers, Tables, Borders & Typography — zero pink/grey sheet wash)
export const PREMIUM_LAYOUT_TEMPLATES = [
  {
    id: "deomogra-classic",
    name: "Deomogra Classic Navy",
    category: "Classic",
    description: "Crisp white paper with deep navy title, classic silver table & official double border.",
    sheetBg: "#ffffff",
    headerBg: "transparent",
    borderColor: "#111827",
    borderStyle: "double",
    accentColor: "#0d3859",
    textColor: "#111827",
    tableHeaderBg: "#e2e8f0",
    tableHeaderColor: "#0f172a",
    tableStripeBg: "#ffffff",
    tableBorderColor: "#1e293b",
    fieldLabelColor: "#0d3859",
    fieldValueColor: "#111827",
    photoBorderColor: "#1e293b",
    underlineColor: "#475569",
    fontFamily: "serif",
    tableStyle: "academic",
    photoPosition: "right",
    badgeShape: "circle",
    studentFieldsLayout: "1-col"
  },
  {
    id: "royal-sapphire",
    name: "Royal Sapphire Institutional",
    category: "University",
    description: "Pure white A4 with Royal Cobalt banner ribbon, navy table headers & crisp double frame.",
    sheetBg: "#ffffff",
    headerBg: "#dbeafe",
    borderColor: "#1e40af",
    borderStyle: "double",
    accentColor: "#1e3a8a",
    textColor: "#0f172a",
    tableHeaderBg: "#1e40af",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#f8fafc",
    tableBorderColor: "#93c5fd",
    fieldLabelColor: "#1e3a8a",
    fieldValueColor: "#0f172a",
    photoBorderColor: "#1e40af",
    underlineColor: "#60a5fa",
    fontFamily: "sans",
    tableStyle: "ledger",
    photoPosition: "right",
    badgeShape: "box",
    studentFieldsLayout: "2-col"
  },
  {
    id: "emerald-clinical",
    name: "Emerald Clinical Guard",
    category: "Nursing",
    description: "Crisp white medical form with forest emerald heading, soft mint table header & clean rules.",
    sheetBg: "#ffffff",
    headerBg: "#ecfdf5",
    borderColor: "#047857",
    borderStyle: "solid",
    accentColor: "#065f46",
    textColor: "#064e3b",
    tableHeaderBg: "#047857",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#f0fdf4",
    tableBorderColor: "#6ee7b7",
    fieldLabelColor: "#047857",
    fieldValueColor: "#064e3b",
    photoBorderColor: "#059669",
    underlineColor: "#34d399",
    fontFamily: "sans",
    tableStyle: "bento",
    photoPosition: "right",
    badgeShape: "circle",
    studentFieldsLayout: "1-col"
  },
  {
    id: "heritage-gold",
    name: "Imperial Gold Diploma",
    category: "Heritage",
    description: "Crisp white paper framed in antique gold double border with warm gold table header.",
    sheetBg: "#ffffff",
    headerBg: "#fef9c3",
    borderColor: "#b45309",
    borderStyle: "double",
    accentColor: "#78350f",
    textColor: "#1c1917",
    tableHeaderBg: "#fef3c7",
    tableHeaderColor: "#78350f",
    tableStripeBg: "#ffffff",
    tableBorderColor: "#d97706",
    fieldLabelColor: "#92400e",
    fieldValueColor: "#1c1917",
    photoBorderColor: "#b45309",
    underlineColor: "#d97706",
    fontFamily: "serif",
    tableStyle: "academic",
    photoPosition: "right",
    badgeShape: "stamp",
    studentFieldsLayout: "2-col"
  },
  {
    id: "burgundy-crest",
    name: "Burgundy University Crest",
    category: "Crest",
    description: "Sharp white certificate layout with deep crimson header ink, maroon border & stamp badge.",
    sheetBg: "#ffffff",
    headerBg: "#fff1f2",
    borderColor: "#9f1239",
    borderStyle: "double",
    accentColor: "#881337",
    textColor: "#1f2937",
    tableHeaderBg: "#9f1239",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#fffafb",
    tableBorderColor: "#fda4af",
    fieldLabelColor: "#9f1239",
    fieldValueColor: "#1f2937",
    photoBorderColor: "#be123c",
    underlineColor: "#fb7185",
    fontFamily: "serif",
    tableStyle: "ledger",
    photoPosition: "right",
    badgeShape: "stamp",
    studentFieldsLayout: "1-col"
  },
  {
    id: "midnight-bento",
    name: "Midnight Executive Bento",
    category: "Executive",
    description: "Clean white sheet with jet-slate table header, sharp geometric rules & compact 2-col layout.",
    sheetBg: "#ffffff",
    headerBg: "#f1f5f9",
    borderColor: "#0f172a",
    borderStyle: "solid",
    accentColor: "#0f172a",
    textColor: "#0f172a",
    tableHeaderBg: "#0f172a",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#f8fafc",
    tableBorderColor: "#cbd5e1",
    fieldLabelColor: "#334155",
    fieldValueColor: "#0f172a",
    photoBorderColor: "#334155",
    underlineColor: "#64748b",
    fontFamily: "sans",
    tableStyle: "bento",
    photoPosition: "right",
    badgeShape: "box",
    studentFieldsLayout: "2-col"
  },
  {
    id: "teal-nursing",
    name: "Teal Nursing Ledger",
    category: "Medical",
    description: "Pure white nursing sheet with deep clinical teal title bar & alternating aqua ledger rows.",
    sheetBg: "#ffffff",
    headerBg: "#f0fdfa",
    borderColor: "#0f766e",
    borderStyle: "double",
    accentColor: "#115e59",
    textColor: "#134e4a",
    tableHeaderBg: "#0f766e",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#f0fdfa",
    tableBorderColor: "#5eead4",
    fieldLabelColor: "#0f766e",
    fieldValueColor: "#134e4a",
    photoBorderColor: "#0d9488",
    underlineColor: "#2dd4bf",
    fontFamily: "sans",
    tableStyle: "ledger",
    photoPosition: "left",
    badgeShape: "circle",
    studentFieldsLayout: "2-col"
  },
  {
    id: "saffron-indigo",
    name: "Saffron & Indigo Official",
    category: "Government",
    description: "Government inspection ready: crisp white page with saffron header band & indigo grid.",
    sheetBg: "#ffffff",
    headerBg: "#fff7ed",
    borderColor: "#c2410c",
    borderStyle: "double",
    accentColor: "#9a3412",
    textColor: "#1e1b4b",
    tableHeaderBg: "#312e81",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#fffaf5",
    tableBorderColor: "#fdba74",
    fieldLabelColor: "#9a3412",
    fieldValueColor: "#1e1b4b",
    photoBorderColor: "#c2410c",
    underlineColor: "#fb923c",
    fontFamily: "serif",
    tableStyle: "academic",
    photoPosition: "right",
    badgeShape: "stamp",
    studentFieldsLayout: "1-col"
  },
  {
    id: "violet-academic",
    name: "Violet Modern Academic",
    category: "Modern",
    description: "Clean white backdrop with royal purple header banner & soft violet zebra table rows.",
    sheetBg: "#ffffff",
    headerBg: "#f5f3ff",
    borderColor: "#5b21b6",
    borderStyle: "solid",
    accentColor: "#4c1d95",
    textColor: "#1e1b4b",
    tableHeaderBg: "#5b21b6",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#faf5ff",
    tableBorderColor: "#c4b5fd",
    fieldLabelColor: "#5b21b6",
    fieldValueColor: "#1e1b4b",
    photoBorderColor: "#6d28d9",
    underlineColor: "#a78bfa",
    fontFamily: "sans",
    tableStyle: "bento",
    photoPosition: "right",
    badgeShape: "circle",
    studentFieldsLayout: "2-col"
  },
  {
    id: "monochrome-sharp",
    name: "Minimalist Monochrome Pro",
    category: "Print Pro",
    description: "High-speed laser print crispness: stark white paper, bold black rules & ultra-clear spacing.",
    sheetBg: "#ffffff",
    headerBg: "transparent",
    borderColor: "#000000",
    borderStyle: "solid",
    accentColor: "#000000",
    textColor: "#000000",
    tableHeaderBg: "#111827",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#f9fafb",
    tableBorderColor: "#374151",
    fieldLabelColor: "#111827",
    fieldValueColor: "#000000",
    photoBorderColor: "#111827",
    underlineColor: "#4b5563",
    fontFamily: "sans",
    tableStyle: "minimalist",
    photoPosition: "right",
    badgeShape: "box",
    studentFieldsLayout: "2-col"
  },
  {
    id: "crimson-navy-dual",
    name: "Prestigia Navy & Gold",
    category: "Certificate",
    description: "Formal graduation checklist style: gold double border, deep navy banner & bold table.",
    sheetBg: "#ffffff",
    headerBg: "#eff6ff",
    borderColor: "#b45309",
    borderStyle: "double",
    accentColor: "#0d3859",
    textColor: "#0f172a",
    tableHeaderBg: "#0d3859",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#fefce8",
    tableBorderColor: "#1e3a8a",
    fieldLabelColor: "#0d3859",
    fieldValueColor: "#78350f",
    photoBorderColor: "#b45309",
    underlineColor: "#d97706",
    fontFamily: "serif",
    tableStyle: "ledger",
    photoPosition: "right",
    badgeShape: "circle",
    studentFieldsLayout: "1-col"
  },
  {
    id: "olive-secretariat",
    name: "Olive Scholarship Ledger",
    category: "Scholarship",
    description: "White secretariat sheet accented in olive moss headers for MahaDBT / Scholarship filing.",
    sheetBg: "#ffffff",
    headerBg: "#f7fee7",
    borderColor: "#3f6212",
    borderStyle: "double",
    accentColor: "#365314",
    textColor: "#1a2e05",
    tableHeaderBg: "#3f6212",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#f7fee7",
    tableBorderColor: "#bef264",
    fieldLabelColor: "#3f6212",
    fieldValueColor: "#1a2e05",
    photoBorderColor: "#4d7c0f",
    underlineColor: "#84cc16",
    fontFamily: "serif",
    tableStyle: "academic",
    photoPosition: "right",
    badgeShape: "stamp",
    studentFieldsLayout: "1-col"
  },
  {
    id: "slate-registrar",
    name: "Slate Compact Registrar",
    category: "Compact",
    description: "White A4 high-density register for 25–35 documents on 1 clean page with steel borders.",
    sheetBg: "#ffffff",
    headerBg: "#f8fafc",
    borderColor: "#334155",
    borderStyle: "solid",
    accentColor: "#1e293b",
    textColor: "#0f172a",
    tableHeaderBg: "#334155",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#f8fafc",
    tableBorderColor: "#94a3b8",
    fieldLabelColor: "#334155",
    fieldValueColor: "#0f172a",
    photoBorderColor: "#475569",
    underlineColor: "#64748b",
    fontFamily: "sans",
    tableStyle: "compact",
    photoPosition: "right",
    badgeShape: "box",
    studentFieldsLayout: "2-col"
  },
  {
    id: "cobalt-modern-stripe",
    name: "Cobalt Clean Grid",
    category: "Modern",
    description: "White sheet with bright cobalt blue header bar, pill-like visual hierarchy & left photo option.",
    sheetBg: "#ffffff",
    headerBg: "#e0f2fe",
    borderColor: "#0369a1",
    borderStyle: "solid",
    accentColor: "#0c4a6e",
    textColor: "#0f172a",
    tableHeaderBg: "#0284c7",
    tableHeaderColor: "#ffffff",
    tableStripeBg: "#f0f9ff",
    tableBorderColor: "#7dd3fc",
    fieldLabelColor: "#0369a1",
    fieldValueColor: "#0f172a",
    photoBorderColor: "#0284c7",
    underlineColor: "#38bdf8",
    fontFamily: "sans",
    tableStyle: "bento",
    photoPosition: "left",
    badgeShape: "circle",
    studentFieldsLayout: "2-col"
  }
];

// Default Settings & Template Configuration (V5.8 Imperial Gold Studio & Unified Fields)
export const DEFAULT_SETTINGS = {
  collegeName: "SUNRISE INSTITUTE OF NURSING, PUNE",
  docTitle: "LIST OF DOCUMENTS (ORIGINAL)",
  batchTitle: "BATCH YEAR",
  academicYear: "2026-27",
  showBatchLine: true,
  schoolNo: "45",
  badgeShape: "stamp", // 'circle' | 'rounded' | 'box' | 'stamp'
  badgeLabel: "ROLL NO.", // 'NO.' | 'ADM. NO.' | 'ROLL NO.' | 'FORM NO.'
  badgeValueSource: "rollNo", // 'schoolNo' | 'rollNo' | 'admissionNo' | 'category' | 'year' | customKey
  badgeStyle: {
    shape: "stamp",        // 'circle' | 'rounded' | 'box' | 'stamp'
    borderStyle: "dashed", // 'solid' | 'dashed' | 'dotted' | 'double'
    labelFontSize: 8,
    numberFontSize: 15.5,
    labelColor: "#78350f",
    numberColor: "#1c1917",
    borderColor: "#b45309"
  },
  sheetTheme: {
    id: "heritage-gold",
    sheetBg: "#ffffff",
    headerBg: "#fef9c3",
    borderColor: "#b45309",
    borderStyle: "double",
    accentColor: "#78350f",
    textColor: "#1c1917",
    tableHeaderBg: "#fef3c7",
    tableHeaderColor: "#78350f",
    tableStripeBg: "#ffffff",
    tableBorderColor: "#d97706",
    fieldLabelColor: "#92400e",
    fieldValueColor: "#1c1917",
    photoBorderColor: "#b45309",
    underlineColor: "#d97706",
    fontFamily: "serif"
  },
  showDateColumn: false, // Stage Toolbar Toggle: Date Col ON / OFF across Preview & Print
  documentBadges: { ...DEFAULT_DOCUMENT_BADGES }, // Global Priority Badges: { [CANONICAL_UPPER_TITLE]: 'necessary' | 'optional' | 'na' | '' }
  copyOptions: {
    studentCopyEnabled: true,
    studentCopyLabel: "STUDENT COPY",
    studentCopyColor: "#1d4ed8",
    studentCopyBg: "#eff6ff",
    studentCopyBorder: "#1d4ed8",
    studentCopyStyle: "outline", // 'outline' | 'solid' | 'stamp'
    studentCopyFontSize: 8.5,
    collegeCopyEnabled: true,
    collegeCopyLabel: "COLLEGE COPY",
    collegeCopyColor: "#be123c",
    collegeCopyBg: "#fff1f2",
    collegeCopyBorder: "#be123c",
    collegeCopyStyle: "outline", // 'outline' | 'solid' | 'stamp'
    collegeCopyFontSize: 8.5
  },
  studentLabel: "NAME OF STUDENT",
  rollLabel: "ROLL NO.",
  aadharLabel: "AADHAAR CARD NO.",
  clerkLabel: "CLERK NAME",
  dateLabel: "DATE OF ADMISSION",
  showRoll: false,
  showAadhar: true,
  showPhoto: true,      // Photo Box ON
  showUnderline: true,  // Underline toggle for student details
  underlineStyle: "dotted", // 'dotted' | 'solid'
  labels: {
    name: "NAME OF STUDENT",
    studentName: "NAME OF STUDENT",
    admissionNo: "ADMISSION NO.",
    rollNo: "ROLL NO.",
    aadhaarNo: "AADHAAR CARD NO.",
    dob: "DATE OF BIRTH",
    course: "COURSE",
    category: "CATEGORY",
    year: "ACADEMIC YEAR",
    batch: "BATCH YEAR",
    custom_air_no: "AIR NO.",
    custom_cet_app: "CET APP."
  },
  customColumns: [
    { id: "col_default_air_no", key: "custom_air_no", label: "AIR NO." },
    { id: "col_default_cet_app", key: "custom_cet_app", label: "CET APP." }
  ],
  deletedBuiltInFields: [], // Built-in column/field keys removed from both Student List & Receipt Fields (restorable)
  fieldColumnLabels: {
    name: "NAME OF STUDENT",
    dob: "Date of Birth"
  },
  studentFieldsArrangement: {
    linesCount: 2, // 1 | 2 lines on Receipt metadata band
    order: ["name", "aadhaarNo", "category", "course", "admissionNo", "dob", "rollNo", "year", "custom_cet_app", "custom_air_no"],
    lines: {
      name: 1,
      rollNo: 2,
      category: 1,
      course: 1,
      admissionNo: 2,
      dob: 2,
      aadhaarNo: 1,
      year: 3,
      custom_air_no: 2,
      custom_cet_app: 2
    }
  },
  visibleReceiptFields: {
    name: true,
    course: false,
    aadhaarNo: true,
    rollNo: false,
    admissionNo: true,
    dob: false,
    category: false,
    year: false,
    photo: true,
    custom_air_no: true,
    custom_cet_app: true
  },
  headerFontScale: 1.0,
  studentFontScale: 1.0,
  photoPosition: "right", // 'right' | 'left' | 'none'
  logoPosition: "left",   // 'left' | 'center' | 'right'
  tableStyle: "academic", // 'academic' | 'bento' | 'minimalist' | 'compact' | 'ledger'
  tableSide: 5,         // mm
  rowHeight: 10.0,      // mm
  tableFontSize: 12.5,  // px
  headerSpacing: 2.0,   // mm
  signatureGap: 56,     // mm
  studentFieldsLayout: "2-col", // '1-col' | '2-col'
  logoDataUrl: "",
  layoutMode: "single", // 'single' (Full A4) | 'dual' (Split 2-in-1 A4)
  headerLines: [
    { id: "1", text: "SUNRISE INSTITUTE OF NURSING, PUNE", size: 20, bold: true, color: "#78350f", enabled: true },
    { id: "2", text: "LIST OF DOCUMENTS (ORIGINAL)", size: 20, bold: true, color: "#ff0000", enabled: true },
    { id: "3", text: "BATCH YEAR 2026-27", size: 20, bold: true, color: "#0011ff", enabled: true }
  ],
  enabledFields: [
    { key: "admissionNo", label: "Admission No", enabled: true, required: true },
    { key: "rollNo", label: "Roll No", enabled: true, required: false },
    { key: "name", label: "NAME OF STUDENT", enabled: true, required: true },
    { key: "year", label: "Academic Year (1st/2nd/3rd)", enabled: true, required: false },
    { key: "category", label: "Category / Caste", enabled: true, required: false },
    { key: "dob", label: "Date of Birth", enabled: true, required: false },
    { key: "aadhaarNo", label: "Aadhaar Card No", enabled: true, required: false },
    { key: "panNo", label: "PAN Card No", enabled: false, required: false },
    { key: "mobile", label: "Mobile / Contact", enabled: true, required: false },
    { key: "course", label: "Course / Branch", enabled: true, required: false },
    { key: "custom_air_no", label: "AIR NO.", enabled: true, required: false, isCustom: true },
    { key: "custom_cet_app", label: "CET APP.", enabled: true, required: false, isCustom: true }
  ],
  signatures: {
    clerk: { enabled: true, title: "Clerk / Receiver", label: "Clerk / Receiver", clerkName: "RAJESH PATIL", subtitle: "" },
    student: { enabled: true, title: "Candidate's Signature", label: "Candidate's Signature", subtitle: "", autoSyncName: true },
    principal: { enabled: true, title: "PRINCIPAL", label: "PRINCIPAL", subtitle: "DR. S. K. DESHMUKH" }
  },
  dateBlock: {
    enabled: true,
    label: "DATE OF ADMISSION :"
  },
  canvasTemplate: {
    useCustomLayout: true,
    unlocked: false,
    activeMasterTemplateName: "Imperial Gold Diploma",
    elements: JSON.parse(JSON.stringify(DEFAULT_CANVAS_ELEMENTS))
  },
  savedTemplatePresets: {},
  showSealBox: true,
  defaultPresetName: "ADMISSION",
  acknowledgementText: "Received the above original / attested photocopies of documents from the candidate for verification and institutional admission record."
};

export const ACADEMIC_YEARS = ["1st Year", "2nd Year", "3rd Year"];

// 10 Pre-loaded Realistic Maharashtrian Student Records (4 in 1st Year, 3 in 2nd Year, 3 in 3rd Year)
export const DEFAULT_STUDENTS_LIST = [
  {
    name: "RAHUL RAMESH PATIL",
    admissionNo: "ADM-2026-0001",
    rollNo: "101",
    year: "1st Year",
    aadhaarNo: "9876 5432 1001",
    category: "ST",
    course: "GNM Nursing",
    dob: "2005-06-15",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113251", custom_air_no: "1241" }
  },
  {
    name: "SNEHA SURESH DESHMUKH",
    admissionNo: "ADM-2026-0002",
    rollNo: "102",
    year: "1st Year",
    aadhaarNo: "9876 5432 1002",
    category: "OBC",
    course: "GNM Nursing",
    dob: "2005-08-22",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113252", custom_air_no: "1242" }
  },
  {
    name: "ROHAN SUNIL PAWAR",
    admissionNo: "ADM-2026-0003",
    rollNo: "103",
    year: "1st Year",
    aadhaarNo: "9876 5432 1003",
    category: "OPEN",
    course: "GNM Nursing",
    dob: "2004-12-10",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113253", custom_air_no: "1243" }
  },
  {
    name: "POOJA SANTOSH SHINDE",
    admissionNo: "ADM-2026-0004",
    rollNo: "104",
    year: "1st Year",
    aadhaarNo: "9876 5432 1004",
    category: "ST",
    course: "GNM Nursing",
    dob: "2005-03-18",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113254", custom_air_no: "1244" }
  },
  {
    name: "AMIT KUMAR SHARMA",
    admissionNo: "ADM-2026-0005",
    rollNo: "105",
    year: "2nd Year",
    aadhaarNo: "9876 5432 1005",
    category: "OPEN",
    course: "GNM Nursing",
    dob: "2005-01-25",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113255", custom_air_no: "1245" }
  },
  {
    name: "KIRAN DILIP JADHAV",
    admissionNo: "ADM-2026-0006",
    rollNo: "106",
    year: "2nd Year",
    aadhaarNo: "9876 5432 1006",
    category: "OBC",
    course: "GNM Nursing",
    dob: "2005-07-30",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113256", custom_air_no: "1246" }
  },
  {
    name: "MANISH MOHAN KALE",
    admissionNo: "ADM-2026-0007",
    rollNo: "107",
    year: "2nd Year",
    aadhaarNo: "9876 5432 1007",
    category: "SC",
    course: "GNM Nursing",
    dob: "2004-11-05",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113257", custom_air_no: "1247" }
  },
  {
    name: "ANJALI SURESH PADVI",
    admissionNo: "ADM-2026-0008",
    rollNo: "108",
    year: "3rd Year",
    aadhaarNo: "5076 0835 5179",
    category: "ST",
    course: "GNM Nursing",
    dob: "2005-09-12",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113258", custom_air_no: "1248" }
  },
  {
    name: "ROHAN SUNITA GAIKWAD",
    admissionNo: "ADM-2026-0009",
    rollNo: "109",
    year: "3rd Year",
    aadhaarNo: "9876 5432 1009",
    category: "SC",
    course: "GNM Nursing",
    dob: "2005-04-03",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113259", custom_air_no: "1249" }
  },
  {
    name: "KAVITA SANJAY SHINDE",
    admissionNo: "ADM-2026-0010",
    rollNo: "110",
    year: "3rd Year",
    aadhaarNo: "9876 5432 1010",
    category: "NT / VJ",
    course: "GNM Nursing",
    dob: "2005-10-20",
    admissionDate: "",
    clerkName: "RAJESH PATIL",
    photoDataUrl: "",
    customFields: { custom_cet_app: "262113260", custom_air_no: "1250" }
  }
];

/**
 * Generates an RFC 4122 v4 UUID
 */
export function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Returns today's date formatted as DD/MM/YYYY
 */
export function getTodayDisplayDate() {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Returns today's date formatted as YYYY-MM-DD
 */
export function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats date string to DD/MM/YYYY
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  if (dateStr.includes('/')) return dateStr;
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

/**
 * DocumentRegisterEngine manages state, persistence, import/export, and revisions.
 */
export class DocumentRegisterEngine {
  constructor() {
    this.students = [];
    this.settings = { ...DEFAULT_SETTINGS };
    this.presets = {
      "ADMISSION": [...BUILTIN_PRESETS["ADMISSION"]],
      "EXTRA": [...BUILTIN_PRESETS["EXTRA"]]
    };
    this.records = {}; // studentId_preset -> ReceiptRecord
    this.recycleBin = []; // Array of { binId, type, studentId, studentName, presetName, deletedAt, receiptData?, studentData?, relatedRecords? }
    this.activeStudentId = null;
    this.activePreset = "ADMISSION";
    this.schoolNo = "45";
    this.academicYear = "2026-27";
    this._suppressMasterEmit = false;
  }

  /**
   * Initializes and loads all data from LocalStorage
   */
  init() {
    this._suppressMasterEmit = true;
    try {
      masterRegistry.init(true);
      this.loadSettings();
      this.loadPresets();
      this.loadStudents();
      this.loadRecords();
      this.loadRecycleBin();
    } finally {
      this._suppressMasterEmit = false;
    }

    const savedSchoolNo = localStorage.getItem(STORAGE_KEYS.SCHOOL_NO);
    if (savedSchoolNo) this.schoolNo = savedSchoolNo;

    const savedAcdYear = localStorage.getItem(STORAGE_KEYS.ACADEMIC_YEAR);
    if (savedAcdYear) this.academicYear = savedAcdYear;

    // Set initial active student if available
    const savedActiveId = localStorage.getItem(STORAGE_KEYS.ACTIVE_STUDENT_ID);
    if (savedActiveId && this.students.some(s => s.id === savedActiveId)) {
      this.activeStudentId = savedActiveId;
    } else if (this.students.length > 0) {
      this.activeStudentId = this.students[0].id;
    }

    const savedPreset = localStorage.getItem(STORAGE_KEYS.ACTIVE_PRESET);
    if (savedPreset && this.presets[savedPreset]) {
      this.activePreset = savedPreset;
    } else if (this.settings.defaultPresetName && this.presets[this.settings.defaultPresetName]) {
      this.activePreset = this.settings.defaultPresetName;
    }
  }

  // --- SETTINGS ---
  loadSettings() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) {
        const parsed = JSON.parse(data);
        this.settings = {
          ...DEFAULT_SETTINGS,
          ...parsed,
          defaultPresetName: parsed.defaultPresetName || DEFAULT_SETTINGS.defaultPresetName,
          labels: { ...DEFAULT_SETTINGS.labels, ...(parsed.labels || {}) },
          visibleReceiptFields: (() => {
            const merged = { ...DEFAULT_SETTINGS.visibleReceiptFields, ...(parsed.visibleReceiptFields || {}) };
            if (Array.isArray(parsed.customColumns)) {
              const activeSet = new Set(parsed.customColumns.map(c => c.key));
              Object.keys(merged).forEach(k => {
                if (k.startsWith('custom_') && !activeSet.has(k)) delete merged[k];
              });
            }
            return merged;
          })(),
          dateBlock: { ...DEFAULT_SETTINGS.dateBlock, ...(parsed.dateBlock || {}) },
          customColumns: Array.isArray(parsed.customColumns) ? parsed.customColumns : [...DEFAULT_SETTINGS.customColumns],
          deletedBuiltInFields: Array.isArray(parsed.deletedBuiltInFields) ? parsed.deletedBuiltInFields : [],
          fieldColumnLabels: { ...DEFAULT_SETTINGS.fieldColumnLabels, ...(parsed.fieldColumnLabels || {}) },
          studentFieldsArrangement: {
            linesCount: Math.min(2, parsed.studentFieldsArrangement?.linesCount || DEFAULT_SETTINGS.studentFieldsArrangement.linesCount),
            order: Array.isArray(parsed.studentFieldsArrangement?.order)
              ? parsed.studentFieldsArrangement.order
              : [...DEFAULT_SETTINGS.studentFieldsArrangement.order],
            lines: {
              ...DEFAULT_SETTINGS.studentFieldsArrangement.lines,
              ...(parsed.studentFieldsArrangement?.lines || {})
            }
          },
          showDateColumn: parsed.showDateColumn !== undefined ? Boolean(parsed.showDateColumn) : DEFAULT_SETTINGS.showDateColumn,
          documentBadges: { ...DEFAULT_DOCUMENT_BADGES, ...(parsed.documentBadges || {}) },
          copyOptions: {
            ...DEFAULT_SETTINGS.copyOptions,
            ...(parsed.copyOptions || {})
          },
          badgeStyle: {
            ...DEFAULT_SETTINGS.badgeStyle,
            ...(parsed.badgeStyle || {}),
            shape: parsed.badgeShape || parsed.badgeStyle?.shape || DEFAULT_SETTINGS.badgeStyle.shape
          },
          savedTemplatePresets: parsed.savedTemplatePresets || {},
          badgeValueSource: parsed.badgeValueSource || DEFAULT_SETTINGS.badgeValueSource,
          sheetTheme: { ...DEFAULT_SETTINGS.sheetTheme, ...(parsed.sheetTheme || {}) },
          signatures: {
            clerk: { ...DEFAULT_SETTINGS.signatures.clerk, ...(parsed.signatures?.clerk || {}) },
            student: { ...DEFAULT_SETTINGS.signatures.student, ...(parsed.signatures?.student || {}) },
            principal: { ...DEFAULT_SETTINGS.signatures.principal, ...(parsed.signatures?.principal || {}) }
          },
          canvasTemplate: {
            ...DEFAULT_SETTINGS.canvasTemplate,
            ...(parsed.canvasTemplate || {}),
            elements: {
              ...JSON.parse(JSON.stringify(DEFAULT_CANVAS_ELEMENTS)),
              ...(parsed.canvasTemplate?.elements || {})
            }
          }
        };
        // Backward compatibility for signature title/label
        ['clerk', 'student', 'principal'].forEach(role => {
          const sig = this.settings.signatures[role];
          if (!sig.title) sig.title = sig.label || DEFAULT_SETTINGS.signatures[role].title;
          if (!sig.label) sig.label = sig.title;
        });

        // Auto-migrate legacy footer coordinates so Admission Date stays strictly below Clerk Signature
        const canvasEls = this.settings.canvasTemplate?.elements;
        if (canvasEls?.dateRow && canvasEls?.sigClerk && Number(canvasEls.dateRow.yMm) < Number(canvasEls.sigClerk.yMm)) {
          canvasEls.sigClerk.yMm = 248;
          if (canvasEls.sigStudent) canvasEls.sigStudent.yMm = 248;
          if (canvasEls.sigPrincipal) canvasEls.sigPrincipal.yMm = 248;
          canvasEls.dateRow.yMm = 274;
        }

        if (Array.isArray(this.settings.enabledFields)) {
          const hasYear = this.settings.enabledFields.some(f => f.key === 'year');
          if (!hasYear) {
            this.settings.enabledFields.splice(3, 0, {
              key: "year",
              label: "Academic Year (1st/2nd/3rd)",
              enabled: true,
              required: false
            });
          }
        }
      } else {
        this.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
        const existingMasterCustomRaw = localStorage.getItem('docmitra_master_custom_columns');
        if (existingMasterCustomRaw !== null) {
          this.settings.customColumns = masterRegistry.getCustomColumns();
        } else {
          masterRegistry.setCustomColumns(this.settings.customColumns || [], false);
        }
      }
      const masterBadges = masterRegistry.getDocumentBadgeMap();
      if (masterBadges && Object.keys(masterBadges).length > 0) {
        this.settings.documentBadges = {
          ...(this.settings.documentBadges || {}),
          ...masterBadges
        };
      }
    } catch (e) {
      console.warn('[DocRegister] Failed to load settings:', e);
      this.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    }
  }

  saveSettings(newSettings) {
    if (!newSettings) newSettings = {};

    // 2-Way Sync between collegeName and headerLines[0].text
    if (newSettings.collegeName && newSettings.collegeName !== this.settings.collegeName) {
      if (this.settings.headerLines && this.settings.headerLines[0]) {
        this.settings.headerLines[0].text = newSettings.collegeName;
      }
    }
    if (newSettings.headerLines && newSettings.headerLines[0] && newSettings.headerLines[0].text) {
      newSettings.collegeName = newSettings.headerLines[0].text;
    }

    this.settings = { ...this.settings, ...newSettings };
    if (this.settings.headerLines && this.settings.headerLines[0]) {
      this.settings.headerLines[0].text = this.settings.collegeName;
    }

    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      if (newSettings.customColumns !== undefined) {
        masterRegistry.setCustomColumns(this.settings.customColumns, !this._suppressMasterEmit);
      }
      if (newSettings.documentBadges !== undefined) {
        Object.entries(newSettings.documentBadges || {}).forEach(([title, b]) => {
          masterRegistry.upsertDocument({ officialName: title, badge: b });
        });
      }
    } catch (e) {
      console.error('[DocRegister] Failed to save settings:', e);
    }
    return this.settings;
  }

  setSchoolNo(val) {
    this.schoolNo = String(val || '45').trim();
    localStorage.setItem(STORAGE_KEYS.SCHOOL_NO, this.schoolNo);
  }

  setAcademicYear(val) {
    this.academicYear = String(val || '2026-27').trim();
    localStorage.setItem(STORAGE_KEYS.ACADEMIC_YEAR, this.academicYear);
  }

  // --- CUSTOM COLUMNS & RECEIPT FIELD TOGGLES ---

  addCustomColumn(label) {
    const cleanLabel = String(label || '').trim();
    if (!cleanLabel) return null;

    // 1. Check if user is re-adding a previously deleted built-in column (restore 2-way cleanly)
    const builtInMatch = (DEFAULT_SETTINGS.enabledFields || []).find(
      f => f.label.toLowerCase() === cleanLabel.toLowerCase() ||
        f.key.toLowerCase() === cleanLabel.toLowerCase() ||
        (this.settings.labels?.[f.key] || '').toLowerCase() === cleanLabel.toLowerCase()
    );
    if (builtInMatch && (this.settings.deletedBuiltInFields || []).includes(builtInMatch.key)) {
      this.restoreBuiltInField(builtInMatch.key);
      return { id: builtInMatch.key, key: builtInMatch.key, label: cleanLabel, restoredBuiltIn: true };
    }

    const baseSlug = cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'field';

    const cols = Array.isArray(this.settings.customColumns) ? [...this.settings.customColumns] : [];
    const existing = cols.find(c => c.label.toLowerCase() === cleanLabel.toLowerCase());
    if (existing) {
      // Ensure it is visible on receipt & arranged cleanly if user tried adding it again
      const nextVisible = { ...(this.settings.visibleReceiptFields || {}), [existing.key]: true };
      this.saveSettings({ visibleReceiptFields: nextVisible });
      this.syncFieldArrangementToCanvas(this.settings.studentFieldsLayout);
      return existing;
    }

    let key = `custom_${baseSlug}`;
    let suffix = 2;
    while (cols.some(c => c.key === key)) {
      key = `custom_${baseSlug}_${suffix++}`;
    }

    const col = {
      id: generateUUID(),
      key,
      label: cleanLabel
    };
    cols.push(col);

    // Ensure canvas element slot exists cleanly and inherits Active Theme label style + crisp Black Bold value
    const customIndex = cols.length - 1;
    const slotIdx = customIndex + 1;
    const targetY = 64 + Math.floor(slotIdx / 2) * 7;
    const activeTheme = this.settings.sheetTheme || DEFAULT_SETTINGS.sheetTheme;
    const themeLblColor = activeTheme.fieldLabelColor || activeTheme.accentColor || "#111827";
    const showUnderline = this.settings.showUnderline !== false;
    const canvasEls = { ...(this.settings.canvasTemplate?.elements || {}) };
    canvasEls[`field_${key}`] = {
      id: `field_${key}`,
      label: `{${cleanLabel}}`,
      xMm: slotIdx % 2 === 0 ? 12 : 96,
      yMm: targetY,
      wMm: 78,
      fontSize: 12,
      bold: true,
      italic: false,
      color: themeLblColor,
      align: "left",
      labelStyle: {
        fontSize: 12,
        color: themeLblColor,
        bold: true,
        italic: false,
        underline: false
      },
      valueStyle: {
        fontSize: 12,
        color: "#000000",
        bold: true,
        italic: false,
        underline: showUnderline
      }
    };
    if (canvasEls.docTable && (canvasEls.docTable.yMm || 70) < targetY + 7) {
      canvasEls.docTable = { ...canvasEls.docTable, yMm: targetY + 8 };
    }

    const visibleFields = { ...(this.settings.visibleReceiptFields || {}), [key]: true };
    const nextLabels = { ...(this.settings.labels || {}), [key]: cleanLabel.toUpperCase() };
    const nextEnabledFields = Array.isArray(this.settings.enabledFields) ? [...this.settings.enabledFields] : [];
    if (!nextEnabledFields.some(f => f.key === key)) {
      nextEnabledFields.push({ key, label: cleanLabel, enabled: true, required: false, isCustom: true });
    }

    const arr = this.settings.studentFieldsArrangement || DEFAULT_SETTINGS.studentFieldsArrangement;
    const nextOrder = Array.isArray(arr.order) ? [...arr.order] : [];
    if (!nextOrder.includes(key)) nextOrder.push(key);
    const nextLineMap = { ...(arr.lines || {}), [key]: arr.linesCount || 2 };

    this.saveSettings({
      customColumns: cols,
      labels: nextLabels,
      enabledFields: nextEnabledFields,
      visibleReceiptFields: visibleFields,
      studentFieldsArrangement: {
        ...arr,
        order: nextOrder,
        lines: nextLineMap
      },
      canvasTemplate: {
        ...(this.settings.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate),
        elements: canvasEls
      }
    });
    this.syncFieldArrangementToCanvas(this.settings.studentFieldsLayout);

    return col;
  }

  updateCustomColumnLabel(colIdOrKey, newLabel) {
    const cleanLabel = String(newLabel || '').trim();
    if (!cleanLabel) return false;
    const cols = Array.isArray(this.settings.customColumns) ? [...this.settings.customColumns] : [];
    const idx = cols.findIndex(c => c.id === colIdOrKey || c.key === colIdOrKey);
    if (idx === -1) return false;

    const key = cols[idx].key;
    cols[idx] = { ...cols[idx], label: cleanLabel };
    const nextLabels = { ...(this.settings.labels || {}), [key]: cleanLabel.toUpperCase() };
    const nextEnabledFields = (this.settings.enabledFields || []).map(f => f.key === key ? { ...f, label: cleanLabel } : f);
    const canvasEls = { ...(this.settings.canvasTemplate?.elements || {}) };
    if (canvasEls[`field_${key}`]) {
      canvasEls[`field_${key}`] = { ...canvasEls[`field_${key}`], label: `{${cleanLabel}}` };
    }

    this.saveSettings({
      customColumns: cols,
      labels: nextLabels,
      enabledFields: nextEnabledFields,
      canvasTemplate: {
        ...(this.settings.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate),
        elements: canvasEls
      }
    });
    if (!this._suppressMasterEmit) {
      masterRegistry.renameStudentColumn(key, cleanLabel, null, false);
    }
    return true;
  }

  /**
   * Resolves ordered copy badges to render/print for each student receipt:
   * - Single Copy: 1 A4 page with that copy badge below the NO. box
   * - Both Ticked: 2 separate A4 pages per student (Copy 1 + Copy 2)
   * - Neither Ticked: 1 clean A4 page without a copy badge
   */
  getActiveReceiptCopies(settings = this.settings) {
    const opts = { ...DEFAULT_SETTINGS.copyOptions, ...(settings?.copyOptions || {}) };
    const copies = [];
    if (opts.studentCopyEnabled) {
      const color = opts.studentCopyColor || '#1d4ed8';
      copies.push({
        key: 'student',
        label: String(opts.studentCopyLabel || 'STUDENT COPY').trim() || 'STUDENT COPY',
        color,
        bg: opts.studentCopyBg || '#eff6ff',
        border: opts.studentCopyBorder || color,
        style: opts.studentCopyStyle || 'outline',
        fontSize: Number(opts.studentCopyFontSize ?? 8.5) || 8.5
      });
    }
    if (opts.collegeCopyEnabled) {
      const color = opts.collegeCopyColor || '#be123c';
      copies.push({
        key: 'college',
        label: String(opts.collegeCopyLabel || 'COLLEGE COPY').trim() || 'COLLEGE COPY',
        color,
        bg: opts.collegeCopyBg || '#fff1f2',
        border: opts.collegeCopyBorder || color,
        style: opts.collegeCopyStyle || 'outline',
        fontSize: Number(opts.collegeCopyFontSize ?? 8.5) || 8.5
      });
    }
    if (copies.length === 0) {
      copies.push({ key: 'standard', label: '', color: '' });
    }
    return copies;
  }

  /**
   * Gets or creates receipt record safely without auto-marking as Generated.
   */
  getBadgeDisplayValue(student = null) {
    const src = this.settings.badgeValueSource || 'schoolNo';
    if (src === 'schoolNo' || src === 'receiptNo') return this.schoolNo || '45';
    if (!student) return this.schoolNo || '45';
    if (src === 'rollNo') return student.rollNo || '-';
    if (src === 'admissionNo' || src === 'admNo') return student.admissionNo || '-';
    if (src === 'category') return student.category || '-';
    if (src === 'year') return student.year || '-';
    if (src.startsWith('custom_') && student.customFields) {
      return student.customFields[src] || '-';
    }
    return student[src] || this.schoolNo || '45';
  }

  deleteCustomColumn(colIdOrKey) {
    const cols = Array.isArray(this.settings.customColumns) ? this.settings.customColumns : [];
    const target = cols.find(c => c.id === colIdOrKey || c.key === colIdOrKey);
    if (!target) return false;

    const nextCols = cols.filter(c => c.id !== target.id);
    const nextVisible = { ...(this.settings.visibleReceiptFields || {}) };
    delete nextVisible[target.key];

    const nextLabels = { ...(this.settings.labels || {}) };
    delete nextLabels[target.key];

    const nextEnabledFields = (this.settings.enabledFields || []).filter(f => f.key !== target.key);

    const canvasEls = { ...(this.settings.canvasTemplate?.elements || {}) };
    delete canvasEls[`field_${target.key}`];

    const arr = this.settings.studentFieldsArrangement || DEFAULT_SETTINGS.studentFieldsArrangement;
    const nextOrder = (arr.order || []).filter(k => k !== target.key);
    const nextLineMap = { ...(arr.lines || {}) };
    delete nextLineMap[target.key];

    this.saveSettings({
      customColumns: nextCols,
      labels: nextLabels,
      enabledFields: nextEnabledFields,
      visibleReceiptFields: nextVisible,
      studentFieldsArrangement: { ...arr, order: nextOrder, lines: nextLineMap },
      canvasTemplate: {
        ...(this.settings.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate),
        elements: canvasEls
      }
    });
    if (!this._suppressMasterEmit) {
      masterRegistry.deleteStudentColumn(target.key, false);
    }

    this.students.forEach(s => {
      if (s.customFields && target.key in s.customFields) {
        delete s.customFields[target.key];
      }
    });
    this.saveStudents();
    return true;
  }

  /**
   * 2-Way Sync Rename: Updates BOTH Receipt Label AND Student List Column Name cleanly
   */
  renameReceiptField(fieldKey, newLabel) {
    const clean = String(newLabel || '').trim();
    if (!clean || !fieldKey) return false;

    if (fieldKey.startsWith('custom_')) {
      const ok = this.updateCustomColumnLabel(fieldKey, clean);
      if (ok && !this._suppressMasterEmit) {
        masterRegistry.renameStudentColumn(fieldKey, clean, null, false);
      }
      return ok;
    }

    const nextLabels = { ...(this.settings.labels || {}), [fieldKey]: clean.toUpperCase() };
    if (fieldKey === 'name') nextLabels.studentName = clean.toUpperCase();

    const nextColLabels = { ...(this.settings.fieldColumnLabels || {}), [fieldKey]: clean };
    const nextEnabled = (this.settings.enabledFields || []).map(f => f.key === fieldKey ? { ...f, label: clean } : f);
    const canvasEls = { ...(this.settings.canvasTemplate?.elements || {}) };
    if (canvasEls[`field_${fieldKey}`]) {
      canvasEls[`field_${fieldKey}`] = { ...canvasEls[`field_${fieldKey}`], label: `{${clean}}` };
    }

    this.saveSettings({
      labels: nextLabels,
      fieldColumnLabels: nextColLabels,
      enabledFields: nextEnabled,
      canvasTemplate: {
        ...(this.settings.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate),
        elements: canvasEls
      }
    });
    if (!this._suppressMasterEmit) {
      masterRegistry.renameStudentColumn(fieldKey, clean, null, false);
    }
    return true;
  }

  /**
   * 2-Way Sync Delete: Removes Custom column permanently OR deletes Built-in field from BOTH Student List & Receipt Fields
   */
  deleteReceiptField(fieldKey) {
    if (!fieldKey || fieldKey === 'name' || fieldKey === 'photo') return false;
    if (fieldKey.startsWith('custom_')) {
      return this.deleteCustomColumn(fieldKey);
    }

    const deleted = Array.isArray(this.settings.deletedBuiltInFields) ? [...this.settings.deletedBuiltInFields] : [];
    if (!deleted.includes(fieldKey)) deleted.push(fieldKey);

    const nextVisible = { ...(this.settings.visibleReceiptFields || {}), [fieldKey]: false };
    const nextEnabled = (this.settings.enabledFields || []).map(f => f.key === fieldKey ? { ...f, enabled: false } : f);

    const patch = {
      deletedBuiltInFields: deleted,
      visibleReceiptFields: nextVisible,
      enabledFields: nextEnabled
    };
    if (fieldKey === 'photo') {
      patch.showPhoto = false;
      patch.photoPosition = 'none';
    }
    this.saveSettings(patch);
    if (!this._suppressMasterEmit) {
      masterRegistry.deleteStudentColumn(fieldKey, false);
    }
    return true;
  }

  restoreBuiltInField(fieldKey) {
    if (!fieldKey) return false;
    const deleted = (this.settings.deletedBuiltInFields || []).filter(k => k !== fieldKey);
    const nextVisible = { ...(this.settings.visibleReceiptFields || {}), [fieldKey]: true };
    const nextEnabled = (this.settings.enabledFields || []).map(f => f.key === fieldKey ? { ...f, enabled: true } : f);
    const patch = {
      deletedBuiltInFields: deleted,
      visibleReceiptFields: nextVisible,
      enabledFields: nextEnabled
    };
    if (fieldKey === 'photo') {
      patch.showPhoto = true;
      patch.photoPosition = this.settings.photoPosition === 'none' ? 'right' : this.settings.photoPosition;
    }
    this.saveSettings(patch);
    if (!this._suppressMasterEmit) {
      masterRegistry.restoreBuiltInStudentColumn(fieldKey, false);
    }
    return true;
  }

  setFieldArrangement(arrangementPatch) {
    const cur = this.settings.studentFieldsArrangement || DEFAULT_SETTINGS.studentFieldsArrangement;
    const next = {
      linesCount: arrangementPatch.linesCount ?? cur.linesCount ?? 2,
      order: Array.isArray(arrangementPatch.order) ? arrangementPatch.order : [...(cur.order || [])],
      lines: { ...(cur.lines || {}), ...(arrangementPatch.lines || {}) }
    };
    return this.saveSettings({ studentFieldsArrangement: next });
  }

  /**
   * Independent Label Style vs Merged Value Style setter for Studio Inspector
   */
  updateCanvasFieldStyle(elementId, styleTarget, stylePatch) {
    const canvas = this.settings.canvasTemplate || JSON.parse(JSON.stringify(DEFAULT_SETTINGS.canvasTemplate));
    const currentEl = canvas.elements?.[elementId] || { id: elementId, xMm: 12, yMm: 40, wMm: 80, fontSize: 12, bold: false, italic: false, color: "#111111", align: "left" };
    const key = styleTarget === 'value' ? 'valueStyle' : 'labelStyle';
    const baseStyle = {
      fontSize: currentEl.fontSize || 11,
      color: currentEl.color || '#111111',
      bold: Boolean(currentEl.bold),
      italic: Boolean(currentEl.italic),
      underline: styleTarget === 'value' ? (this.settings.showUnderline !== false) : false
    };
    const nextSub = { ...baseStyle, ...(currentEl[key] || {}), ...stylePatch };
    return this.updateCanvasElement(elementId, { [key]: nextSub });
  }

  buildSmartPdfFileNames(students, mode = 'combined', activeYearFilter = 'all') {
    const clean = (s) => String(s || 'Student').trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Receipt';
    const list = Array.isArray(students) ? students : [];
    if (list.length === 0) return { mode: 'combined', files: [] };

    if (mode === 'separate' && list.length > 1) {
      return {
        mode: 'separate',
        files: list.map((st, idx) => ({
          student: st,
          fileName: `${String(idx + 1).padStart(2, '0')}_${clean(st.name)}.pdf`
        }))
      };
    }

    if (list.length === 1) {
      return {
        mode: 'single',
        fileName: `${clean(list[0].name)}.pdf`,
        files: [{ student: list[0], fileName: `${clean(list[0].name)}.pdf` }]
      };
    }

    const filterLabel = (activeYearFilter && activeYearFilter !== 'all')
      ? `${clean(activeYearFilter)}_Students`
      : clean(this.activePreset || 'All_Students');
    const batchName = `${filterLabel}_Receipts.pdf`;
    return {
      mode: 'combined',
      fileName: batchName,
      files: [{ students: list, fileName: batchName }]
    };
  }

  toggleReceiptField(fieldKey, enabled) {
    const nextVisible = {
      ...(this.settings.visibleReceiptFields || {}),
      [fieldKey]: Boolean(enabled)
    };
    const patch = { visibleReceiptFields: nextVisible };
    if (fieldKey === 'photo') {
      patch.showPhoto = Boolean(enabled);
      patch.photoPosition = enabled ? (this.settings.photoPosition === 'none' ? 'right' : this.settings.photoPosition) : 'none';
    }
    if (fieldKey === 'rollNo') patch.showRoll = Boolean(enabled);
    if (fieldKey === 'aadhaarNo') patch.showAadhar = Boolean(enabled);

    return this.saveSettings(patch);
  }

  // --- MS WORD / MAIL-MERGE CANVAS TEMPLATE ENGINE ---

  updateCanvasElement(elementId, patch) {
    const canvas = this.settings.canvasTemplate || JSON.parse(JSON.stringify(DEFAULT_SETTINGS.canvasTemplate));
    const currentEl = canvas.elements?.[elementId] || { id: elementId, xMm: 12, yMm: 40, wMm: 80, fontSize: 12, bold: false, italic: false, color: "#111111", align: "left" };
    const updatedElements = {
      ...(canvas.elements || {}),
      [elementId]: { ...currentEl, ...patch }
    };
    return this.saveSettings({
      canvasTemplate: {
        ...canvas,
        useCustomLayout: true,
        elements: updatedElements
      }
    });
  }

  setCanvasUnlocked(unlocked) {
    const canvas = this.settings.canvasTemplate || JSON.parse(JSON.stringify(DEFAULT_SETTINGS.canvasTemplate));
    return this.saveSettings({
      canvasTemplate: {
        ...canvas,
        unlocked: Boolean(unlocked)
      }
    });
  }

  saveMasterTemplate(presetName = "Custom Master Template") {
    const cleanName = String(presetName || "Custom Master Template").trim();
    const s = this.settings;
    const canvas = s.canvasTemplate || JSON.parse(JSON.stringify(DEFAULT_SETTINGS.canvasTemplate));

    const snapshot = {
      name: cleanName,
      savedAt: new Date().toISOString(),
      elements: JSON.parse(JSON.stringify(canvas.elements || DEFAULT_CANVAS_ELEMENTS)),
      visibleReceiptFields: { ...(s.visibleReceiptFields || {}) },
      signatures: JSON.parse(JSON.stringify(s.signatures || DEFAULT_SETTINGS.signatures)),
      dateBlock: { ...(s.dateBlock || DEFAULT_SETTINGS.dateBlock) },
      sheetTheme: { ...(s.sheetTheme || DEFAULT_SETTINGS.sheetTheme) },
      headerLines: JSON.parse(JSON.stringify(s.headerLines || DEFAULT_SETTINGS.headerLines)),
      photoPosition: s.photoPosition || "right",
      studentFieldsLayout: s.studentFieldsLayout || "1-col",
      tableStyle: s.tableStyle,
      rowHeight: s.rowHeight,
      tableFontSize: s.tableFontSize,
      signatureGap: s.signatureGap,
      showUnderline: s.showUnderline,
      underlineStyle: s.underlineStyle,
      badgeShape: s.badgeShape,
      badgeLabel: s.badgeLabel,
      badgeValueSource: s.badgeValueSource || "rollNo",
      badgeStyle: { ...(s.badgeStyle || DEFAULT_SETTINGS.badgeStyle) },
      copyOptions: { ...(s.copyOptions || DEFAULT_SETTINGS.copyOptions) }
    };

    const presets = { ...(s.savedTemplatePresets || {}), [cleanName]: snapshot };
    return this.saveSettings({
      savedTemplatePresets: presets,
      canvasTemplate: {
        ...canvas,
        useCustomLayout: Boolean(canvas.useCustomLayout),
        unlocked: false,
        activeMasterTemplateName: cleanName
      }
    });
  }

  /**
   * Symmetric Signature Footer Auto-Placement:
   * - 3 enabled: Clerk Left (14mm), Candidate Center (79mm), Principal Right (144mm)
   * - 2 enabled: Left (14mm) + Right (140mm) with balanced center gap
   * - 1 enabled: Left (14mm)
   */
  syncSignatureFooterPositions(canvasEls, sigObj = this.settings.signatures) {
    const sig = sigObj || DEFAULT_SETTINGS.signatures;
    const enabledKeys = [];
    if (sig.clerk?.enabled !== false) enabledKeys.push('sigClerk');
    if (sig.student?.enabled !== false) enabledKeys.push('sigStudent');
    if (sig.principal?.enabled) enabledKeys.push('sigPrincipal');

    if (enabledKeys.length === 3) {
      if (canvasEls.sigClerk) canvasEls.sigClerk = { ...canvasEls.sigClerk, xMm: 14, yMm: 248, wMm: 52 };
      if (canvasEls.sigStudent) canvasEls.sigStudent = { ...canvasEls.sigStudent, xMm: 79, yMm: 248, wMm: 52 };
      if (canvasEls.sigPrincipal) canvasEls.sigPrincipal = { ...canvasEls.sigPrincipal, xMm: 144, yMm: 248, wMm: 52 };
    } else if (enabledKeys.length === 2) {
      canvasEls[enabledKeys[0]] = { ...(canvasEls[enabledKeys[0]] || DEFAULT_CANVAS_ELEMENTS[enabledKeys[0]]), xMm: 14, yMm: 248, wMm: 58 };
      canvasEls[enabledKeys[1]] = { ...(canvasEls[enabledKeys[1]] || DEFAULT_CANVAS_ELEMENTS[enabledKeys[1]]), xMm: 138, yMm: 248, wMm: 58 };
    } else if (enabledKeys.length === 1) {
      canvasEls[enabledKeys[0]] = { ...(canvasEls[enabledKeys[0]] || DEFAULT_CANVAS_ELEMENTS[enabledKeys[0]]), xMm: 14, yMm: 248, wMm: 58 };
    }
    return canvasEls;
  }

  /**
   * Synchronize Line 1 (Student Name full-width alone) + Line 2+ (1-Col or 2-Col ordered cells) to Canvas
   */
  syncFieldArrangementToCanvas(layoutMode = null) {
    const colsMode = layoutMode === '1-col' || layoutMode === '2-col'
      ? layoutMode
      : (this.settings.studentFieldsLayout === '2-col' ? '2-col' : '1-col');
    const visible = this.settings.visibleReceiptFields || {};
    const deletedSet = new Set(this.settings.deletedBuiltInFields || []);
    const arr = this.settings.studentFieldsArrangement || DEFAULT_SETTINGS.studentFieldsArrangement;
    const allKeys = [
      'name', 'course', 'rollNo', 'aadhaarNo', 'dob', 'admissionNo', 'category', 'year',
      ...(this.settings.customColumns || []).map(c => c.key)
    ].filter(k => !deletedSet.has(k));

    const otherOrdered = [
      ...(arr.order || []).filter(k => k !== 'name' && allKeys.includes(k)),
      ...allKeys.filter(k => k !== 'name' && !(arr.order || []).includes(k))
    ];

    const canvasEls = JSON.parse(JSON.stringify(this.settings.canvasTemplate?.elements || DEFAULT_CANVAS_ELEMENTS));
    if (canvasEls.field_name) {
      canvasEls.field_name = { ...canvasEls.field_name, xMm: 12, yMm: 37, wMm: 158 };
    }

    const visibleOthers = otherOrdered.filter(k => Boolean(visible[k]));
    const hiddenOthers = otherOrdered.filter(k => !visible[k]);
    const orderedForCoords = [...visibleOthers, ...hiddenOthers];
    let maxY = 44;

    const activeTheme = this.settings.sheetTheme || DEFAULT_SETTINGS.sheetTheme;
    const themeLblColor = activeTheme.fieldLabelColor || activeTheme.accentColor || '#111827';
    const showUnderline = this.settings.showUnderline !== false;

    orderedForCoords.forEach((k, idx) => {
      const elId = `field_${k}`;
      const existing = canvasEls[elId] || {
        id: elId,
        label: `{${k}}`,
        fontSize: 12,
        bold: true,
        italic: false,
        color: themeLblColor,
        align: 'left',
        labelStyle: { fontSize: 12, color: themeLblColor, bold: true, italic: false, underline: false },
        valueStyle: { fontSize: 12, color: '#000000', bold: true, italic: false, underline: showUnderline }
      };
      const yMm = colsMode === '2-col' ? 44 + Math.floor(idx / 2) * 7 : 44 + idx * 6.5;
      const xMm = colsMode === '2-col' ? (idx % 2 === 0 ? 12 : 96) : 12;
      const wMm = colsMode === '2-col' ? (idx % 2 === 0 ? 82 : 74) : 158;
      canvasEls[elId] = { ...existing, xMm, yMm, wMm };
      if (visible[k]) maxY = Math.max(maxY, yMm + 7);
    });

    if (canvasEls.docTable) {
      canvasEls.docTable = { ...canvasEls.docTable, yMm: Math.max(66, Math.round(maxY + 1)) };
    }

    return this.saveSettings({
      studentFieldsLayout: colsMode,
      canvasTemplate: {
        ...(this.settings.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate),
        elements: canvasEls
      }
    });
  }

  applyBuiltInPremiumTemplate(templateId) {
    const tpl = PREMIUM_LAYOUT_TEMPLATES.find(t => t.id === templateId || t.name === templateId);
    if (!tpl) return null;

    const nextHeaders = JSON.parse(JSON.stringify(this.settings.headerLines || DEFAULT_SETTINGS.headerLines));
    if (nextHeaders[0]) nextHeaders[0].color = tpl.accentColor;

    const currentEls = JSON.parse(JSON.stringify(this.settings.canvasTemplate?.elements || DEFAULT_CANVAS_ELEMENTS));
    if (currentEls.collegeName) currentEls.collegeName.color = tpl.accentColor;
    if (currentEls.headerSubtitles) currentEls.headerSubtitles.color = tpl.textColor;
    if (currentEls.badge) currentEls.badge.color = tpl.accentColor;
    if (currentEls.docTable) currentEls.docTable.color = tpl.textColor;
    if (currentEls.dateRow) currentEls.dateRow.color = tpl.accentColor;
    if (currentEls.sigClerk) currentEls.sigClerk.color = tpl.accentColor;
    if (currentEls.sigStudent) currentEls.sigStudent.color = tpl.textColor;
    if (currentEls.sigPrincipal) currentEls.sigPrincipal.color = tpl.accentColor;

    // Style ALL Mail-Merge Student Field Labels with Theme & keep Merged Values crisp Bold Dark Black (#000000)
    const lblColor = tpl.fieldLabelColor || tpl.accentColor || '#111827';
    const valColor = '#000000';
    Object.keys(currentEls).forEach(elId => {
      if (elId.startsWith('field_')) {
        const el = currentEls[elId];
        currentEls[elId] = {
          ...el,
          color: lblColor,
          labelStyle: {
            ...(el.labelStyle || {}),
            color: lblColor,
            bold: true,
            italic: false
          },
          valueStyle: {
            ...(el.valueStyle || {}),
            color: valColor,
            bold: true,
            italic: false,
            underline: this.settings.showUnderline !== false
          }
        };
      }
    });

    this.syncSignatureFooterPositions(currentEls, this.settings.signatures);

    const safeLayoutMode = tpl.studentFieldsLayout === '2-col' ? '2-col' : '1-col';
    const nextBadgeShape = tpl.badgeShape || this.settings.badgeShape || 'stamp';
    const nextBadgeStyle = {
      ...(DEFAULT_SETTINGS.badgeStyle || {}),
      ...(this.settings.badgeStyle || {}),
      shape: nextBadgeShape,
      borderStyle: nextBadgeShape === 'stamp' ? 'dashed' : 'solid',
      labelColor: tpl.accentColor || '#78350f',
      numberColor: '#000000',
      borderColor: tpl.borderColor || '#b45309'
    };

    this.saveSettings({
      sheetTheme: {
        id: tpl.id,
        sheetBg: '#ffffff',
        headerBg: tpl.headerBg,
        borderColor: tpl.borderColor,
        borderStyle: tpl.borderStyle,
        accentColor: tpl.accentColor,
        textColor: tpl.textColor,
        tableHeaderBg: tpl.tableHeaderBg || '#e2e8f0',
        tableHeaderColor: tpl.tableHeaderColor || '#0f172a',
        tableStripeBg: tpl.tableStripeBg || '#ffffff',
        tableBorderColor: tpl.tableBorderColor || '#1e293b',
        fieldLabelColor: lblColor,
        fieldValueColor: valColor,
        photoBorderColor: tpl.photoBorderColor || tpl.borderColor || '#1e293b',
        underlineColor: tpl.underlineColor || tpl.tableBorderColor || '#475569',
        fontFamily: tpl.fontFamily
      },
      headerLines: nextHeaders,
      tableStyle: tpl.tableStyle || this.settings.tableStyle,
      photoPosition: tpl.photoPosition || this.settings.photoPosition,
      showPhoto: tpl.photoPosition !== 'none',
      badgeShape: nextBadgeShape,
      badgeStyle: nextBadgeStyle,
      studentFieldsLayout: safeLayoutMode,
      canvasTemplate: {
        ...(this.settings.canvasTemplate || DEFAULT_SETTINGS.canvasTemplate),
        activeMasterTemplateName: tpl.name,
        elements: currentEls
      }
    });

    return this.syncFieldArrangementToCanvas(safeLayoutMode);
  }

  applyMasterTemplatePreset(presetName) {
    if (!presetName || presetName === "Default Imperial Gold" || presetName === "Deomogra Classic Flow") {
      return this.resetCanvasLayout();
    }
    // Check built-in premium templates first
    const builtIn = PREMIUM_LAYOUT_TEMPLATES.find(t => t.id === presetName || t.name === presetName);
    if (builtIn) {
      return this.applyBuiltInPremiumTemplate(builtIn.id);
    }

    const presets = this.settings.savedTemplatePresets || {};
    const snapshot = presets[presetName];
    if (!snapshot) return null;

    return this.saveSettings({
      visibleReceiptFields: { ...(snapshot.visibleReceiptFields || this.settings.visibleReceiptFields) },
      signatures: JSON.parse(JSON.stringify(snapshot.signatures || this.settings.signatures)),
      dateBlock: { ...(snapshot.dateBlock || this.settings.dateBlock) },
      sheetTheme: { ...(snapshot.sheetTheme || DEFAULT_SETTINGS.sheetTheme) },
      headerLines: snapshot.headerLines ? JSON.parse(JSON.stringify(snapshot.headerLines)) : this.settings.headerLines,
      photoPosition: snapshot.photoPosition || this.settings.photoPosition,
      studentFieldsLayout: snapshot.studentFieldsLayout || this.settings.studentFieldsLayout,
      tableStyle: snapshot.tableStyle || this.settings.tableStyle,
      rowHeight: snapshot.rowHeight || this.settings.rowHeight,
      tableFontSize: snapshot.tableFontSize || this.settings.tableFontSize,
      signatureGap: snapshot.signatureGap || this.settings.signatureGap,
      showUnderline: snapshot.showUnderline !== undefined ? snapshot.showUnderline : this.settings.showUnderline,
      underlineStyle: snapshot.underlineStyle || this.settings.underlineStyle,
      badgeShape: snapshot.badgeShape || this.settings.badgeShape,
      badgeLabel: snapshot.badgeLabel || this.settings.badgeLabel,
      badgeValueSource: snapshot.badgeValueSource || this.settings.badgeValueSource,
      badgeStyle: snapshot.badgeStyle ? { ...DEFAULT_SETTINGS.badgeStyle, ...snapshot.badgeStyle } : this.settings.badgeStyle,
      copyOptions: snapshot.copyOptions ? { ...DEFAULT_SETTINGS.copyOptions, ...snapshot.copyOptions } : this.settings.copyOptions,
      canvasTemplate: {
        useCustomLayout: true,
        unlocked: false,
        activeMasterTemplateName: presetName,
        elements: JSON.parse(JSON.stringify(snapshot.elements || DEFAULT_CANVAS_ELEMENTS))
      }
    });
  }

  deleteSavedMasterTemplate(presetName) {
    if (!presetName) return false;
    const presets = { ...(this.settings.savedTemplatePresets || {}) };
    if (!(presetName in presets)) return false;
    delete presets[presetName];
    this.saveSettings({ savedTemplatePresets: presets });
    return true;
  }

  resetCanvasLayout() {
    const customElements = {};
    const defLblColor = DEFAULT_SETTINGS.sheetTheme.fieldLabelColor || '#92400e';
    (this.settings.customColumns || []).forEach((col, idx) => {
      customElements[`field_${col.key}`] = {
        id: `field_${col.key}`,
        label: `{${col.label}}`,
        xMm: idx % 2 === 0 ? 12 : 96,
        yMm: 64 + Math.floor(idx / 2) * 7,
        wMm: 78,
        fontSize: 12,
        bold: true,
        italic: false,
        color: defLblColor,
        align: "left",
        labelStyle: { fontSize: 12, color: defLblColor, bold: true, italic: false, underline: false },
        valueStyle: { fontSize: 12, color: "#000000", bold: true, italic: false, underline: true }
      };
    });

    return this.saveSettings({
      sheetTheme: { ...DEFAULT_SETTINGS.sheetTheme },
      badgeShape: DEFAULT_SETTINGS.badgeShape,
      badgeStyle: { ...DEFAULT_SETTINGS.badgeStyle },
      tableStyle: DEFAULT_SETTINGS.tableStyle,
      rowHeight: DEFAULT_SETTINGS.rowHeight,
      tableFontSize: DEFAULT_SETTINGS.tableFontSize,
      studentFieldsLayout: DEFAULT_SETTINGS.studentFieldsLayout,
      canvasTemplate: {
        useCustomLayout: true,
        unlocked: false,
        activeMasterTemplateName: "Imperial Gold Diploma",
        elements: {
          ...JSON.parse(JSON.stringify(DEFAULT_CANVAS_ELEMENTS)),
          ...customElements
        }
      }
    });
  }

  // --- PRESETS ---
  loadPresets() {
    const LEGACY_CLUTTER_PRESETS = new Set([
      'MAHA DBT', 'SWAYAM DEENDAYAL YOJANA', 'CET CELL ADMISSION',
      'ST CATEGORY', 'OBC CATEGORY', 'OPEN CATEGORY',
      'GNM BATCH 2026', 'GNM NURSING 2026', 'MH CET', 'GENERAL DOCUMENTS',
      '10TH ADMISSION', 'ADMISSION STANDARD'
    ]);
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRESETS);
      if (data) {
        const parsed = JSON.parse(data);
        const cleaned = {};
        Object.entries(parsed || {}).forEach(([k, v]) => {
          if (!LEGACY_CLUTTER_PRESETS.has(String(k).trim().toUpperCase()) && Array.isArray(v)) {
            cleaned[k] = v;
          }
        });
        this.presets = {
          "ADMISSION": Array.isArray(cleaned["ADMISSION"]) && cleaned["ADMISSION"].length > 0
            ? cleaned["ADMISSION"]
            : [...BUILTIN_PRESETS["ADMISSION"]],
          "EXTRA": Array.isArray(cleaned["EXTRA"]) && cleaned["EXTRA"].length > 0
            ? cleaned["EXTRA"]
            : [...BUILTIN_PRESETS["EXTRA"]],
          ...cleaned
        };
        this.savePresets();
      } else {
        this.presets = {
          "ADMISSION": [...BUILTIN_PRESETS["ADMISSION"]],
          "EXTRA": [...BUILTIN_PRESETS["EXTRA"]]
        };
      }
    } catch (e) {
      console.warn('[DocRegister] Failed to load presets:', e);
      this.presets = {
        "ADMISSION": [...BUILTIN_PRESETS["ADMISSION"]],
        "EXTRA": [...BUILTIN_PRESETS["EXTRA"]]
      };
    }
  }

  savePresets() {
    try {
      localStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(this.presets));
      if (!this._suppressMasterEmit) {
        masterRegistry.batchUpsertPresets(this.presets, this.activePreset);
      }
    } catch (e) {
      console.error('[DocRegister] Failed to save presets:', e);
    }
  }

  addCustomPreset(presetName, docList) {
    if (!presetName || !Array.isArray(docList)) return false;
    this.presets[presetName.trim()] = docList.map(d => String(d).trim()).filter(Boolean);
    this.savePresets();
    return true;
  }

  setActivePreset(presetName) {
    const clean = String(presetName || '').trim();
    if (!clean || !this.presets[clean]) return false;
    this.activePreset = clean;
    localStorage.setItem(STORAGE_KEYS.ACTIVE_PRESET, clean);
    return true;
  }

  getDefaultPresetName() {
    const def = this.settings.defaultPresetName;
    if (def && this.presets[def]) return def;
    const first = Object.keys(this.presets)[0];
    return first || "ADMISSION";
  }

  setDefaultPreset(presetName) {
    const clean = String(presetName || '').trim();
    if (!clean || !this.presets[clean]) return false;
    this.saveSettings({ defaultPresetName: clean });
    return true;
  }

  saveTableAsPreset(presetName, documentsOrNames = [], setAsDefault = false) {
    const cleanName = String(presetName || '').trim();
    if (!cleanName) return false;
    const docTitles = (Array.isArray(documentsOrNames) ? documentsOrNames : [])
      .map(d => (typeof d === 'string' ? d : d?.name))
      .map(s => String(s || '').trim().toUpperCase())
      .filter(Boolean);

    this.presets[cleanName] = docTitles;
    this.savePresets();
    this.setActivePreset(cleanName);
    if (setAsDefault) {
      this.setDefaultPreset(cleanName);
    }
    return { presetName: cleanName, docCount: docTitles.length, isDefault: Boolean(setAsDefault) };
  }

  renamePreset(oldName, newName) {
    const oldKey = String(oldName || '').trim();
    const newKey = String(newName || '').trim();
    if (!oldKey || !newKey || !this.presets[oldKey] || oldKey === newKey) return false;
    const docs = [...this.presets[oldKey]];
    delete this.presets[oldKey];
    this.presets[newKey] = docs;
    if (!this._suppressMasterEmit) masterRegistry.renamePreset(oldKey, newKey);
    this.savePresets();
    if (this.activePreset === oldKey) {
      this.setActivePreset(newKey);
    }
    if (this.settings.defaultPresetName === oldKey) {
      this.setDefaultPreset(newKey);
    }
    return true;
  }

  _syncUnsavedRecordsForPreset(presetName) {
    const clean = String(presetName || '').trim();
    const titles = this.presets[clean];
    if (!clean || !Array.isArray(titles)) return;
    Object.keys(this.records).forEach(key => {
      const rec = this.records[key];
      if (rec && rec.presetName === clean && !rec.isSaved && (rec.revision || 0) === 0) {
        delete this.records[key];
      }
    });
    this.saveRecords();
  }

  // --- MASTER DOCUMENT REGISTRY & PRIORITY BADGES (Global Deduplicated Pool) ---

  getDocumentBadge(docTitle) {
    const key = String(docTitle || '').trim().toUpperCase();
    return (this.settings.documentBadges || {})[key] || '';
  }

  setDocumentBadgeGlobal(docTitle, badge) {
    const key = String(docTitle || '').trim().toUpperCase();
    if (!key) return false;
    const valid = ['necessary', 'optional', 'na', ''].includes(badge) ? badge : '';
    const nextBadges = { ...(this.settings.documentBadges || {}) };
    if (valid) nextBadges[key] = valid;
    else delete nextBadges[key];
    this.saveSettings({ documentBadges: nextBadges });
    return true;
  }

  getAllUniqueMasterDocuments() {
    const map = new Map();
    const badges = this.settings.documentBadges || {};
    Object.entries(this.presets || {}).forEach(([presetName, docs]) => {
      (Array.isArray(docs) ? docs : []).forEach(rawTitle => {
        const clean = String(rawTitle || '').trim().toUpperCase();
        if (!clean) return;
        if (!map.has(clean)) {
          map.set(clean, { title: clean, badge: badges[clean] || '', presets: [] });
        }
        const entry = map.get(clean);
        if (!entry.presets.includes(presetName)) entry.presets.push(presetName);
      });
    });
    // Include standalone master registry docs stored in documentBadges / settings.masterDocsPool
    (this.settings.masterDocsPool || []).forEach(rawTitle => {
      const clean = String(rawTitle || '').trim().toUpperCase();
      if (clean && !map.has(clean)) {
        map.set(clean, { title: clean, badge: badges[clean] || '', presets: [] });
      }
    });
    // Include all canonical documents from Unified Master Registry (single source of truth)
    masterRegistry.getDocuments().forEach(doc => {
      const clean = String(doc?.officialName || '').trim().toUpperCase();
      if (clean && !map.has(clean)) {
        map.set(clean, { title: clean, badge: doc.badge || badges[clean] || '', presets: [] });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.title.localeCompare(b.title));
  }

  addMasterDocumentGlobal(docTitle, badge = '') {
    const clean = String(docTitle || '').trim().toUpperCase();
    if (!clean) return false;
    const pool = Array.isArray(this.settings.masterDocsPool) ? [...this.settings.masterDocsPool] : [];
    if (!pool.some(d => d.toUpperCase() === clean)) {
      pool.push(clean);
    }
    const nextBadges = { ...(this.settings.documentBadges || {}) };
    if (['necessary', 'optional', 'na'].includes(badge)) {
      nextBadges[clean] = badge;
    }
    this.saveSettings({ masterDocsPool: pool, documentBadges: nextBadges });
    return true;
  }

  /**
   * Unified Modal Add / Edit API:
   * Saves Document Name (handles global rename cleanly), Priority Badge, and Target Preset assignment.
   */
  addOrUpdateDocumentWithPreset({ oldTitle = '', newTitle = '', badge = '', targetPreset = '' } = {}) {
    const cleanNew = String(newTitle || '').trim().toUpperCase();
    const cleanOld = String(oldTitle || '').trim().toUpperCase();
    if (!cleanNew) return false;

    if (cleanOld && cleanOld !== cleanNew) {
      this.renameMasterDocumentGlobal(cleanOld, cleanNew);
    } else {
      this.addMasterDocumentGlobal(cleanNew, badge);
    }

    this.setDocumentBadgeGlobal(cleanNew, badge);

    const presetKey = String(targetPreset || '').trim();
    if (presetKey && Array.isArray(this.presets[presetKey])) {
      if (!this.presets[presetKey].some(d => String(d || '').trim().toUpperCase() === cleanNew)) {
        this.presets[presetKey].push(cleanNew);
        this.savePresets();
        this._syncUnsavedRecordsForPreset(presetKey);
      }
    }
    return true;
  }

  renameMasterDocumentGlobal(oldTitle, newTitle) {
    const oldClean = String(oldTitle || '').trim().toUpperCase();
    const newClean = String(newTitle || '').trim().toUpperCase();
    if (!oldClean || !newClean) return false;
    if (oldClean === newClean) return true;
    masterRegistry.upsertDocument({ oldName: oldClean, officialName: newClean });

    let changed = false;
    Object.keys(this.presets || {}).forEach(presetName => {
      const list = Array.isArray(this.presets[presetName]) ? this.presets[presetName] : [];
      const mapped = [];
      const seen = new Set();
      list.forEach(item => {
        const up = String(item || '').trim().toUpperCase();
        const nextVal = up === oldClean ? newClean : up;
        if (nextVal && !seen.has(nextVal)) {
          seen.add(nextVal);
          mapped.push(nextVal);
        }
        if (up === oldClean) changed = true;
      });
      this.presets[presetName] = mapped;
    });
    if (changed) this.savePresets();

    const pool = (this.settings.masterDocsPool || []).map(d => d.toUpperCase() === oldClean ? newClean : d.toUpperCase());
    const nextPool = Array.from(new Set(pool));
    const nextBadges = { ...(this.settings.documentBadges || {}) };
    if (nextBadges[oldClean]) {
      if (!nextBadges[newClean]) nextBadges[newClean] = nextBadges[oldClean];
      delete nextBadges[oldClean];
    }
    this.saveSettings({ masterDocsPool: nextPool, documentBadges: nextBadges });

    // Also update unsaved or active receipt rows so spelling syncs everywhere cleanly
    Object.keys(this.records || {}).forEach(recKey => {
      const rec = this.records[recKey];
      if (!rec || !Array.isArray(rec.documents)) return;
      rec.documents.forEach(d => {
        if (String(d.name || '').trim().toUpperCase() === oldClean) {
          d.name = newClean;
        }
      });
    });
    this.saveRecords();
    return true;
  }

  deleteMasterDocumentGlobal(docTitle) {
    const clean = String(docTitle || '').trim().toUpperCase();
    if (!clean) return false;

    if (!this._suppressMasterEmit) {
      masterRegistry.deleteDocument(clean);
    }

    Object.keys(this.presets || {}).forEach(presetName => {
      const list = Array.isArray(this.presets[presetName]) ? this.presets[presetName] : [];
      this.presets[presetName] = list.filter(d => String(d || '').trim().toUpperCase() !== clean);
    });
    this.savePresets();

    const nextPool = (this.settings.masterDocsPool || []).filter(d => d.toUpperCase() !== clean);
    const nextBadges = { ...(this.settings.documentBadges || {}) };
    delete nextBadges[clean];
    this.saveSettings({ masterDocsPool: nextPool, documentBadges: nextBadges });
    return true;
  }

  addDocumentToPreset(presetName, docTitle) {
    const cleanPreset = String(presetName || '').trim();
    const cleanDoc = String(docTitle || '').trim().toUpperCase();
    if (!cleanPreset || !cleanDoc) return false;
    if (!Array.isArray(this.presets[cleanPreset])) this.presets[cleanPreset] = [];
    if (this.presets[cleanPreset].some(d => String(d || '').trim().toUpperCase() === cleanDoc)) {
      return false; // Duplicate guard
    }
    this.presets[cleanPreset].push(cleanDoc);
    this.savePresets();
    this.addMasterDocumentGlobal(cleanDoc);
    this._syncUnsavedRecordsForPreset(cleanPreset);
    return true;
  }

  updateDocumentInPreset(presetName, idx, newTitle) {
    const cleanPreset = String(presetName || '').trim();
    const cleanDoc = String(newTitle || '').trim().toUpperCase();
    const list = this.presets[cleanPreset];
    if (!Array.isArray(list) || idx < 0 || idx >= list.length || !cleanDoc) return false;
    list[idx] = cleanDoc;
    this.savePresets();
    this._syncUnsavedRecordsForPreset(cleanPreset);
    return true;
  }

  deleteDocumentFromPreset(presetName, idx) {
    const cleanPreset = String(presetName || '').trim();
    const list = this.presets[cleanPreset];
    if (!Array.isArray(list) || idx < 0 || idx >= list.length) return false;
    list.splice(idx, 1);
    this.savePresets();
    this._syncUnsavedRecordsForPreset(cleanPreset);
    return true;
  }

  reorderDocumentInPreset(presetName, fromIdx, toIdx) {
    const cleanPreset = String(presetName || '').trim();
    const list = this.presets[cleanPreset];
    if (!Array.isArray(list) || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) return false;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    this.savePresets();
    this._syncUnsavedRecordsForPreset(cleanPreset);
    return true;
  }

  deletePreset(presetName) {
    if (this.presets[presetName]) {
      delete this.presets[presetName];
      this.savePresets();
      if (!this._suppressMasterEmit) masterRegistry.deletePreset(presetName);
      if (this.activePreset === presetName) {
        this.activePreset = Object.keys(this.presets)[0] || "ADMISSION STANDARD";
        localStorage.setItem(STORAGE_KEYS.ACTIVE_PRESET, this.activePreset);
      }
      if (this.settings.defaultPresetName === presetName) {
        this.saveSettings({ defaultPresetName: this.activePreset });
      }
      return true;
    }
    return false;
  }

  /**
   * Syncs presets directly from Unified Master Registry (zero cross-tool import)
   */
  syncFromMasterRegistryPresets() {
    masterRegistry.init();
    this.presets = masterRegistry.getPresetsMap();
    this.savePresets();
    return Object.keys(this.presets || {}).length;
  }

  normalizeYear(val) {
    const raw = String(val || '').trim().toLowerCase();
    if (!raw) return '1st Year';
    if (raw.includes('3') || raw.includes('third') || raw === 'ty') return '3rd Year';
    if (raw.includes('2') || raw.includes('second') || raw === 'sy') return '2nd Year';
    if (raw.includes('1') || raw.includes('first') || raw === 'fy') return '1st Year';
    return '1st Year';
  }

  // --- STUDENTS ---
  loadStudents() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.STUDENTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.students = parsed.map(s => ({
            ...s,
            admissionDate: s.admissionDate === '16/07/2026' ? '' : (s.admissionDate || ''),
            year: this.normalizeYear(s.year || '1st Year'),
            customFields: { ...(s.customFields || {}) }
          }));
          return;
        }
      }
      this.resetStudentsToDefault();
    } catch (e) {
      console.warn('[DocRegister] Failed to load students, resetting to default:', e);
      this.resetStudentsToDefault();
    }
  }

  resetStudentsToDefault() {
    this.students = DEFAULT_STUDENTS_LIST.map((s) => ({
      ...s,
      year: this.normalizeYear(s.year),
      customFields: { ...(s.customFields || {}) },
      id: generateUUID(),
      createdAt: new Date().toISOString()
    }));
    this.saveStudents();
  }

  updateStudentPhoto(studentId, photoDataUrl) {
    return this.updateStudent(studentId, { photoDataUrl: photoDataUrl || '' });
  }

  saveStudents() {
    try {
      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(this.students));
      masterRegistry.setStudents(this.students, !this._suppressMasterEmit);
    } catch (e) {
      console.error('[DocRegister] Failed to save students:', e);
    }
  }

  addStudent(studentData) {
    const student = {
      id: generateUUID(),
      admissionNo: studentData.admissionNo || '',
      rollNo: studentData.rollNo || '',
      year: this.normalizeYear(studentData.year || '1st Year'),
      batchYear: studentData.batchYear || this.academicYear || '2026-27',
      name: (studentData.name || '').trim().toUpperCase(),
      category: studentData.category || 'OPEN',
      dob: studentData.dob || '',
      aadhaarNo: studentData.aadhaarNo || '',
      panNo: studentData.panNo || '',
      mobile: studentData.mobile || '',
      course: studentData.course || 'GNM Nursing',
      admissionDate: studentData.admissionDate || getTodayDisplayDate(),
      clerkName: studentData.clerkName || this.settings.signatures.clerk.clerkName || 'RAJESH PATIL',
      photoDataUrl: studentData.photoDataUrl || '',
      customFields: { ...(studentData.customFields || {}) },
      createdAt: new Date().toISOString()
    };
    this.students.push(student);
    this.saveStudents();
    return student;
  }

  updateStudent(id, updateData) {
    const idx = this.students.findIndex(s => s.id === id);
    if (idx !== -1) {
      const nextData = { ...updateData };
      if (nextData.year !== undefined) {
        nextData.year = this.normalizeYear(nextData.year);
      }
      if (nextData.customFields) {
        nextData.customFields = {
          ...(this.students[idx].customFields || {}),
          ...nextData.customFields
        };
      }
      this.students[idx] = { ...this.students[idx], ...nextData };
      this.saveStudents();
      return this.students[idx];
    }
    return null;
  }

  /**
   * Moves student & all matching saved receipts into Recycle Bin (non-destructive soft delete)
   */
  deleteStudent(id) {
    return this.moveStudentToRecycleBin(id);
  }

  // --- RECYCLE BIN LIFECYCLE (SOFT DELETE + RESTORE + PERMANENT PURGE) ---

  loadRecycleBin() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.RECYCLE_BIN);
      this.recycleBin = data ? (JSON.parse(data) || []) : [];
    } catch (e) {
      console.warn('[DocRegister] Failed to load recycle bin:', e);
      this.recycleBin = [];
    }
  }

  saveRecycleBin() {
    try {
      localStorage.setItem(STORAGE_KEYS.RECYCLE_BIN, JSON.stringify(this.recycleBin));
    } catch (e) {
      console.error('[DocRegister] Failed to save recycle bin:', e);
    }
  }

  getRecycleBinItems() {
    return [...(this.recycleBin || [])];
  }

  moveStudentToRecycleBin(id) {
    const student = this.students.find(s => s.id === id);
    if (!student) return false;

    const relatedRecords = {};
    Object.keys(this.records).forEach(key => {
      if (key.startsWith(`${id}_`)) {
        relatedRecords[key] = JSON.parse(JSON.stringify(this.records[key]));
        delete this.records[key];
      }
    });

    this.recycleBin.unshift({
      binId: generateUUID(),
      type: 'student',
      studentId: id,
      studentName: student.name,
      rollNo: student.rollNo || '',
      admissionNo: student.admissionNo || '',
      year: student.year || '',
      deletedAt: new Date().toISOString(),
      studentData: JSON.parse(JSON.stringify(student)),
      relatedRecords
    });

    this.students = this.students.filter(s => s.id !== id);
    this.saveStudents();
    this.saveRecords();
    this.saveRecycleBin();

    if (this.activeStudentId === id) {
      this.activeStudentId = this.students[0]?.id || null;
      if (this.activeStudentId) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_STUDENT_ID, this.activeStudentId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_STUDENT_ID);
      }
    }
    return true;
  }

  moveReceiptToRecycleBin(studentId, presetName = this.activePreset) {
    if (!studentId) return null;
    const student = this.students.find(s => s.id === studentId);
    const recordKey = `${studentId}_${presetName}`;
    let matchedKey = null;
    let recToTrash = null;

    if (this.records[recordKey] && (this.records[recordKey].isSaved || (this.records[recordKey].revision || 0) >= 1)) {
      matchedKey = recordKey;
      recToTrash = this.records[recordKey];
    } else if (this.records[recordKey]) {
      // Un-saved draft rows exist; only trash if saved, otherwise check any saved receipt for student
      const otherKey = Object.keys(this.records).find(
        k => k.startsWith(`${studentId}_`) && (this.records[k]?.isSaved || (this.records[k]?.revision || 0) >= 1)
      );
      if (otherKey) {
        matchedKey = otherKey;
        recToTrash = this.records[otherKey];
      } else {
        matchedKey = recordKey;
        recToTrash = this.records[recordKey];
      }
    } else {
      const otherKey = Object.keys(this.records).find(
        k => k.startsWith(`${studentId}_`) && (this.records[k]?.isSaved || (this.records[k]?.revision || 0) >= 1)
      );
      if (otherKey) {
        matchedKey = otherKey;
        recToTrash = this.records[otherKey];
      }
    }

    if (!matchedKey || !recToTrash) return null;

    const trashEntry = {
      binId: generateUUID(),
      type: 'receipt',
      recordKey: matchedKey,
      studentId,
      studentName: student?.name || 'Student Record',
      rollNo: student?.rollNo || '',
      presetName: recToTrash.presetName || presetName,
      revision: recToTrash.revision || 0,
      deletedAt: new Date().toISOString(),
      receiptData: JSON.parse(JSON.stringify(recToTrash))
    };

    delete this.records[matchedKey];
    // Clean any un-saved sibling draft too
    if (this.records[recordKey] && matchedKey !== recordKey) {
      delete this.records[recordKey];
    }

    this.recycleBin.unshift(trashEntry);
    this.saveRecords();
    this.saveRecycleBin();
    return trashEntry;
  }

  restoreFromRecycleBin(binId) {
    const idx = this.recycleBin.findIndex(item => item.binId === binId);
    if (idx === -1) return { success: false, error: 'Item not found in Recycle Bin' };

    const item = this.recycleBin[idx];
    if (item.type === 'student' && item.studentData) {
      if (!this.students.some(s => s.id === item.studentData.id)) {
        this.students.push(item.studentData);
      }
      if (item.relatedRecords) {
        Object.entries(item.relatedRecords).forEach(([k, v]) => {
          this.records[k] = v;
        });
      }
      this.activeStudentId = item.studentData.id;
      localStorage.setItem(STORAGE_KEYS.ACTIVE_STUDENT_ID, this.activeStudentId);
      this.saveStudents();
      this.saveRecords();
    } else if (item.type === 'receipt' && item.receiptData) {
      const key = item.recordKey || `${item.studentId}_${item.presetName}`;
      this.records[key] = item.receiptData;
      this.saveRecords();
    }

    this.recycleBin.splice(idx, 1);
    this.saveRecycleBin();
    return { success: true, restored: item };
  }

  permanentlyDeleteFromRecycleBin(binId) {
    const before = this.recycleBin.length;
    this.recycleBin = this.recycleBin.filter(item => item.binId !== binId);
    if (this.recycleBin.length !== before) {
      this.saveRecycleBin();
      return true;
    }
    return false;
  }

  emptyRecycleBin() {
    this.recycleBin = [];
    this.saveRecycleBin();
    return true;
  }

  getActiveStudent() {
    if (!this.activeStudentId) return null;
    return this.students.find(s => s.id === this.activeStudentId) || null;
  }

  setActiveStudent(id) {
    if (this.students.some(s => s.id === id)) {
      this.activeStudentId = id;
      localStorage.setItem(STORAGE_KEYS.ACTIVE_STUDENT_ID, id);
      return true;
    }
    return false;
  }

  /**
   * Bulk adds students from copy-pasted multi-line text (one per line)
   */
  parseQuickPasteNames(text, defaultCategory = "OPEN", defaultCourse = "GNM Nursing", defaultYear = "1st Year") {
    if (!text) return 0;
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let addedCount = 0;
    const currentYear = new Date().getFullYear();
    const existingCount = this.students.length;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Clean leading numbers like "1.", "1)", "01." if present
      const cleanName = line.replace(/^\d+[\.\)\-\s]+/, '').trim().toUpperCase();
      if (cleanName.length > 0) {
        const autoAdmNo = `ADM-${currentYear}-${String(existingCount + addedCount + 1).padStart(4, '0')}`;
        this.addStudent({
          name: cleanName,
          admissionNo: autoAdmNo,
          rollNo: '',
          year: defaultYear,
          category: defaultCategory,
          course: defaultCourse
        });
        addedCount++;
      }
    }
    return addedCount;
  }

  // --- RECORDS & REVISION HISTORY ---
  loadRecords() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.RECORDS);
      if (data) {
        const parsed = JSON.parse(data);
        const cleaned = {};
        let didPurgeLegacy = false;
        Object.entries(parsed || {}).forEach(([k, rec]) => {
          // Purge pre-CP-084 un-saved dummy-ticked caches so un-generated students start cleanly unchecked
          if (rec && !rec.isSaved && (rec.revision || 0) === 0 && rec.schemaVersion !== 2) {
            didPurgeLegacy = true;
            return;
          }
          // Reset accidental V5.3 Gen Pending empty 0-submitted caches back to Pending unless explicitly submitted
          if (rec && rec.isSaved && (rec.revision || 0) === 0 && !rec.explicitlySubmitted) {
            const hasAnySubmitted = Array.isArray(rec.documents) && rec.documents.some(d => d && d.submitted);
            if (!hasAnySubmitted) {
              rec.isSaved = false;
              didPurgeLegacy = true;
            }
          }
          cleaned[k] = rec;
        });
        this.records = cleaned;
        if (didPurgeLegacy) this.saveRecords();
      } else {
        this.records = {};
      }
    } catch (e) {
      console.warn('[DocRegister] Failed to load records:', e);
      this.records = {};
    }
  }

  saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(this.records));
    } catch (e) {
      console.error('[DocRegister] Failed to save records:', e);
    }
  }

  /**
   * Gets or initializes the receipt record for the given student and preset.
   * Un-generated receipts ALWAYS start cleanly unchecked (empty OK, date & remarks).
   */
  getOrCreateStudentReceipt(studentId, presetName = this.activePreset) {
    if (!studentId) return null;

    const recordKey = `${studentId}_${presetName}`;
    let record = this.records[recordKey];

    // If no existing record, initialize fresh unchecked document list from preset
    if (!record) {
      const presetDocs = this.presets[presetName] || this.presets[this.getDefaultPresetName()] || BUILTIN_PRESETS["ADMISSION STANDARD"] || [];
      const documents = presetDocs.map((docName, idx) => ({
        id: generateUUID(),
        name: String(docName || '').trim(),
        submitted: false,
        status: '',
        date: '',
        remarks: '',
        order: idx + 1
      }));

      record = {
        studentId,
        presetName,
        documents,
        revision: 0,
        isSaved: false,
        schemaVersion: 2,
        lastSaved: new Date().toISOString()
      };
      this.records[recordKey] = record;
      this.saveRecords();
    }

    return record;
  }

  /**
   * Finds any saved/generated receipt for a student across presets (preferring preferredPreset first).
   */
  getLatestGeneratedReceiptForStudent(studentId, preferredPreset = this.activePreset) {
    if (!studentId) return null;
    const prefKey = `${studentId}_${preferredPreset}`;
    const prefRec = this.records[prefKey];
    if (prefRec && (prefRec.isSaved === true || (prefRec.revision || 0) >= 1)) {
      return prefRec;
    }
    const matches = Object.values(this.records).filter(
      r => r && r.studentId === studentId && (r.isSaved === true || (r.revision || 0) >= 1)
    );
    if (matches.length === 0) return null;
    matches.sort((a, b) => new Date(b.lastSaved || 0) - new Date(a.lastSaved || 0));
    return matches[0];
  }

  /**
   * Deletes ONLY the generated receipt data for a student + preset (archiving to Recycle Bin first).
   */
  deleteStudentReceipt(studentId, presetName = this.activePreset) {
    const moved = this.moveReceiptToRecycleBin(studentId, presetName);
    return Boolean(moved);
  }

  /**
   * Read-only receipt status summary for sidebar badges (Choice 2-A: Save-Triggered).
   * Never mutates this.records or localStorage so 150+ rows render instantaneously.
   */
  getStudentReceiptStatus(studentId, presetName = this.activePreset) {
    const fallbackList = this.presets[presetName] || this.presets[this.getDefaultPresetName()] || BUILTIN_PRESETS["MAHA DBT"];
    const defaultTotal = fallbackList ? fallbackList.length : 0;

    if (!studentId) {
      return { state: 'pending', label: 'Pending', submittedCount: 0, totalCount: defaultTotal, revision: 0, isGenerated: false, lastSaved: null, presetName };
    }

    const recordKey = `${studentId}_${presetName}`;
    let record = this.records[recordKey];
    if (!(record && (record.isSaved === true || (record.revision || 0) >= 1))) {
      // Fallback: check if this student has a saved receipt under another custom preset
      const otherSaved = Object.values(this.records).find(
        r => r && r.studentId === studentId && (r.isSaved === true || (r.revision || 0) >= 1)
      );
      if (otherSaved) record = otherSaved;
    }

    const hasExplicitSave = Boolean(record && (record.isSaved === true || (record.revision || 0) >= 1));

    if (!hasExplicitSave) {
      return { state: 'pending', label: 'Pending', submittedCount: 0, totalCount: defaultTotal, revision: 0, isGenerated: false, lastSaved: null, presetName };
    }

    const docs = Array.isArray(record.documents) ? record.documents : [];
    const totalCount = docs.length;
    const submittedCount = docs.filter(d => d && d.submitted).length;
    const revision = record.revision || 0;
    const lastSaved = record.lastSaved || null;

    if (totalCount > 0 && submittedCount === totalCount) {
      return {
        state: 'done',
        label: `${submittedCount}/${totalCount} Done`,
        submittedCount,
        totalCount,
        revision,
        isGenerated: true,
        lastSaved,
        presetName: record.presetName || presetName
      };
    }

    const revText = revision > 0 ? `Rev #${revision}` : 'Saved';
    return {
      state: 'partial',
      label: `${submittedCount}/${totalCount} • ${revText}`,
      submittedCount,
      totalCount,
      revision,
      isGenerated: true,
      lastSaved,
      presetName: record.presetName || presetName
    };
  }

  /**
   * Batch-initializes saved receipts with the active preset for pending students (1-click helper).
   */
  generatePendingReceipts(studentIds = null, presetName = this.activePreset) {
    const targetIds = Array.isArray(studentIds) && studentIds.length > 0
      ? studentIds
      : this.students.map(s => s.id);

    let initializedCount = 0;
    let skippedCount = 0;

    targetIds.forEach(studentId => {
      if (!studentId) return;
      const status = this.getStudentReceiptStatus(studentId, presetName);
      if (status.isGenerated) {
        skippedCount++;
        return;
      }

      const receipt = this.getOrCreateStudentReceipt(studentId, presetName);
      const recordKey = `${studentId}_${presetName}`;
      this.records[recordKey] = {
        studentId,
        presetName,
        documents: receipt.documents,
        revision: receipt.revision || 0,
        isSaved: true,
        explicitlySubmitted: true,
        schemaVersion: 2,
        lastSaved: new Date().toISOString()
      };
      initializedCount++;
    });

    if (initializedCount > 0) {
      this.saveRecords();
    }

    return { initializedCount, skippedCount };
  }

  /**
   * Saves updated document checklist items for the student
   */
  saveStudentReceipt(studentId, presetName, documents, incrementRevision = false, markSaved = false) {
    const recordKey = `${studentId}_${presetName}`;
    const prevRecord = this.records[recordKey] || { revision: 0, isSaved: false, explicitlySubmitted: false };
    const revision = incrementRevision ? (prevRecord.revision || 0) + 1 : (prevRecord.revision || 0);
    const isSaved = Boolean(prevRecord.isSaved || incrementRevision || markSaved);
    const explicitlySubmitted = Boolean(prevRecord.explicitlySubmitted || incrementRevision || markSaved);

    const record = {
      studentId,
      presetName,
      documents,
      revision,
      isSaved,
      explicitlySubmitted,
      schemaVersion: 2,
      lastSaved: new Date().toISOString()
    };

    this.records[recordKey] = record;
    this.saveRecords();
    return record;
  }

  // --- INTERACTIVE ROW OPERATIONS & SMART TOGGLE (CHOICE 3-A) ---

  toggleDocumentStatus(studentId, presetName, docIdx) {
    const receipt = this.getOrCreateStudentReceipt(studentId, presetName);
    if (!receipt || !receipt.documents[docIdx]) return null;

    const doc = receipt.documents[docIdx];
    const newStatus = !doc.submitted;
    doc.submitted = newStatus;
    doc.status = newStatus ? '✓' : '';

    if (newStatus) {
      if (this.settings.showDateColumn !== false && (!doc.date || doc.date.trim() === '')) {
        doc.date = getTodayDateString();
      }
      if (!doc.remarks || doc.remarks.trim() === '') {
        doc.remarks = 'SUBMITTED';
      }
    } else {
      doc.date = '';
      if (doc.remarks === 'SUBMITTED' || (doc.remarks && doc.remarks.startsWith('VIA '))) {
        doc.remarks = '';
      }
    }

    // Bi-Directional Unified Document Linking propagation (Choice A3)
    const allTitles = receipt.documents.map(d => d.name);
    const submittedTitles = receipt.documents.filter(d => d.submitted).map(d => d.name);
    const linkedPlan = masterRegistry.computeLinkedChecklistUpdates(doc.name, newStatus, allTitles, submittedTitles);
    (linkedPlan.targets || []).forEach(target => {
      const sibling = receipt.documents.find((d, i) =>
        i !== docIdx && masterRegistry.resolveCanonicalDocName(d.name) === target.canonicalName
      );
      if (!sibling) return;
      if (newStatus) {
        sibling.submitted = true;
        sibling.status = '✓';
        if (this.settings.showDateColumn !== false && (!sibling.date || sibling.date.trim() === '')) {
          sibling.date = getTodayDateString();
        }
        if (!sibling.remarks || sibling.remarks.trim() === '' || sibling.remarks === 'SUBMITTED' || sibling.remarks.startsWith('VIA ')) {
          sibling.remarks = target.reason || 'SUBMITTED';
        }
      } else if (sibling.remarks && sibling.remarks.startsWith('VIA ')) {
        sibling.submitted = false;
        sibling.status = '';
        sibling.date = '';
        sibling.remarks = '';
      }
    });

    this.saveStudentReceipt(studentId, presetName, receipt.documents, false);
    return doc;
  }

  updateDocumentDate(studentId, presetName, docIdx, newDate) {
    const receipt = this.getOrCreateStudentReceipt(studentId, presetName);
    if (!receipt || !receipt.documents[docIdx]) return null;
    receipt.documents[docIdx].date = String(newDate || '').trim();
    this.saveStudentReceipt(studentId, presetName, receipt.documents, false);
    return receipt.documents[docIdx];
  }

  insertDocumentAt(studentId, presetName, afterIdx, newDocData = 'NEW DOCUMENT') {
    const receipt = this.getOrCreateStudentReceipt(studentId, presetName);
    if (!receipt) return null;

    let docName = 'NEW DOCUMENT';
    let docSubmitted = false;
    let docRemarks = '';
    let docStatus = '';
    let docDate = '';

    if (typeof newDocData === 'string') {
      docName = newDocData || 'NEW DOCUMENT';
    } else if (typeof newDocData === 'object' && newDocData !== null) {
      docName = newDocData.name || 'NEW DOCUMENT';
      docSubmitted = !!newDocData.submitted;
      docRemarks = newDocData.remarks || '';
      docStatus = newDocData.status || '';
      docDate = newDocData.date || '';
    }

    const newDoc = {
      id: generateUUID(),
      name: String(docName).trim().toUpperCase(),
      submitted: docSubmitted,
      status: docStatus,
      date: docDate,
      remarks: docRemarks,
      order: afterIdx + 2
    };

    receipt.documents.splice(afterIdx + 1, 0, newDoc);
    // Recalculate orders
    receipt.documents.forEach((d, idx) => d.order = idx + 1);

    this.saveStudentReceipt(studentId, presetName, receipt.documents, false);
    return { newDoc, newIdx: afterIdx + 1 };
  }

  deleteDocumentAt(studentId, presetName, docIdx) {
    const receipt = this.getOrCreateStudentReceipt(studentId, presetName);
    if (!receipt || !receipt.documents[docIdx]) return null;

    receipt.documents.splice(docIdx, 1);
    receipt.documents.forEach((d, idx) => d.order = idx + 1);

    this.saveStudentReceipt(studentId, presetName, receipt.documents, false);
    return receipt.documents;
  }

  reorderDocument(studentId, presetName, fromIdx, toIdx) {
    const receipt = this.getOrCreateStudentReceipt(studentId, presetName);
    if (!receipt || fromIdx < 0 || toIdx < 0 || fromIdx >= receipt.documents.length || toIdx >= receipt.documents.length) {
      return null;
    }

    const item = receipt.documents.splice(fromIdx, 1)[0];
    receipt.documents.splice(toIdx, 0, item);
    receipt.documents.forEach((d, idx) => d.order = idx + 1);

    this.saveStudentReceipt(studentId, presetName, receipt.documents, false);
    return receipt.documents;
  }

  // --- 1-CLICK "FIT TO 1 A4 PAGE" SMART ALGORITHM (CHOICE 2-A) ---

  calculate1PageFit(docCount) {
    // Printable A4 height: 297mm minus outer margins (10mm top + 9mm bottom + 4mm double border buffer) = ~274mm
    // Header height: ~36mm
    // Student Details: ~20mm
    // Table Header: ~7mm
    // Quick Add row buffer: ~7mm
    // Date of Admission: ~6mm
    // Available remaining height for [Rows + Signature Gap]: ~274 - 76 = ~198mm
    const availableSpace = 198;

    let targetRowHeight = 7.0;
    let targetFontSize = 11.0;
    let targetSigGap = 45;

    if (docCount <= 18) {
      targetRowHeight = 7.0;
      targetFontSize = 11.0;
      targetSigGap = Math.max(35, Math.min(55, Math.round(availableSpace - (docCount * targetRowHeight))));
    } else if (docCount <= 24) {
      targetRowHeight = 6.0;
      targetFontSize = 10.0;
      targetSigGap = Math.max(25, Math.min(42, Math.round(availableSpace - (docCount * targetRowHeight))));
    } else if (docCount <= 30) {
      targetRowHeight = 5.2;
      targetFontSize = 9.5;
      targetSigGap = Math.max(18, Math.min(30, Math.round(availableSpace - (docCount * targetRowHeight))));
    } else {
      // 30+ items up to 36
      targetRowHeight = 4.7;
      targetFontSize = 8.5;
      targetSigGap = 15;
    }

    return {
      rowHeight: Math.round(targetRowHeight * 10) / 10,
      tableFontSize: Math.round(targetFontSize * 10) / 10,
      signatureGap: targetSigGap
    };
  }

  // --- JSON DATABASE BACKUP & RESTORE ENGINE ---

  exportDatabaseToJson() {
    const exportData = {
      version: "2.0",
      app: "DocMitra Document Register",
      exportedAt: new Date().toISOString(),
      schoolNo: this.schoolNo,
      academicYear: this.academicYear,
      activePreset: this.activePreset,
      settings: this.settings,
      presets: this.presets,
      students: this.students,
      records: this.records,
      recycleBin: this.recycleBin
    };
    return JSON.stringify(exportData, null, 2);
  }

  importDatabaseFromJson(jsonStr) {
    if (!jsonStr) return { success: false, error: "Empty file" };
    try {
      const data = JSON.parse(jsonStr);
      if (!data.students || !Array.isArray(data.students)) {
        return { success: false, error: "Invalid backup format: students array missing" };
      }

      if (data.settings) this.settings = { ...DEFAULT_SETTINGS, ...data.settings };
      if (data.presets) this.presets = { ...BUILTIN_PRESETS, ...data.presets };
      if (data.students) this.students = data.students;
      if (data.records) this.records = data.records;
      if (Array.isArray(data.recycleBin)) this.recycleBin = data.recycleBin;
      if (data.schoolNo) this.schoolNo = data.schoolNo;
      if (data.academicYear) this.academicYear = data.academicYear;
      if (data.activePreset) this.activePreset = data.activePreset;

      this.saveSettings(this.settings);
      this.savePresets();
      this.saveStudents();
      this.saveRecords();
      this.saveRecycleBin();
      localStorage.setItem(STORAGE_KEYS.SCHOOL_NO, this.schoolNo);
      localStorage.setItem(STORAGE_KEYS.ACADEMIC_YEAR, this.academicYear);
      localStorage.setItem(STORAGE_KEYS.ACTIVE_PRESET, this.activePreset);

      if (this.students.length > 0) {
        this.activeStudentId = this.students[0].id;
        localStorage.setItem(STORAGE_KEYS.ACTIVE_STUDENT_ID, this.activeStudentId);
      }

      return {
        success: true,
        studentCount: this.students.length,
        presetCount: Object.keys(this.presets).length
      };
    } catch (e) {
      console.error('Failed to import database JSON:', e);
      return { success: false, error: e.message };
    }
  }

  // --- DYNAMIC EXCEL (.XLSX MULTI-SHEET) & CSV ENGINE ---

  _getExcelColumnsSchema(includeStatusColumns = false) {
    const deletedSet = new Set(this.settings.deletedBuiltInFields || []);
    const colLabels = this.settings.fieldColumnLabels || {};
    const coreAlwaysInclude = new Set(['name', 'admissionNo', 'rollNo', 'year', 'category', 'course', 'dob', 'aadhaarNo', 'mobile']);
    const builtInFields = (this.settings.enabledFields || [])
      .filter(f => !deletedSet.has(f.key) && (f.enabled || coreAlwaysInclude.has(f.key)));
    const customColumns = this.settings.customColumns || [];

    const cols = [
      ...builtInFields.map(f => ({
        kind: 'builtin',
        key: f.key,
        label: colLabels[f.key] || f.label,
        width: f.key === 'name' ? 30 : (f.key === 'year' ? 24 : (f.key === 'aadhaarNo' || f.key === 'admissionNo' ? 20 : 18))
      })),
      ...customColumns.map(c => ({
        kind: 'custom',
        key: c.key,
        label: c.label,
        width: Math.max(18, Math.min(32, String(c.label || '').length + 6))
      }))
    ];

    if (includeStatusColumns) {
      cols.push(
        { kind: 'status', key: '_receiptStatus', label: 'Receipt Status', width: 20 },
        { kind: 'status', key: '_docsSubmitted', label: 'Documents Submitted', width: 20 }
      );
    }

    return cols;
  }

  _sanitizeSheetTitle(rawTitle, usedNames = new Set()) {
    let clean = String(rawTitle || 'Sheet').replace(/[\[\]:*?\/\\]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) clean = 'Sheet';
    clean = clean.slice(0, 31);
    let candidate = clean;
    let suffix = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      const suffixStr = ` ${suffix}`;
      candidate = clean.slice(0, 31 - suffixStr.length) + suffixStr;
      suffix++;
    }
    usedNames.add(candidate.toLowerCase());
    return candidate;
  }

  _buildStyledHeaderRow(cols) {
    return cols.map(c => ({
      value: String(c.label),
      type: String,
      fontWeight: 'bold',
      backgroundColor: '#1e3a8a',
      color: '#ffffff',
      align: 'center',
      alignVertical: 'center',
      height: 24,
      borderColor: '#cbd5e1',
      borderStyle: 'thin'
    }));
  }

  async _workbookToBytes(sheets) {
    const blob = await writeXlsxFile(sheets).toBlob();
    const arrBuf = await blob.arrayBuffer();
    return {
      blob,
      bytes: new Uint8Array(arrBuf),
      sheetNames: sheets.map(s => s.sheet)
    };
  }

  /**
   * Generates Default Blank Copy-Paste Excel Template (.xlsx) matching active fields + Custom Columns.
   */
  async generateTemplateXlsxBytes() {
    const cols = this._getExcelColumnsSchema(false);
    const headerRow = this._buildStyledHeaderRow(cols);

    const sampleMap = {
      admissionNo: 'ADM-2026-0001',
      rollNo: '101',
      name: 'ANJALI SURESH PADVI',
      year: '1st Year',
      category: 'ST',
      dob: '2006-05-15',
      aadhaarNo: '5076 0835 5179',
      panNo: 'ABCDE1234F',
      mobile: '9876543210',
      course: 'GNM Nursing'
    };

    const sampleRow = cols.map(c => ({
      value: c.kind === 'custom' ? `Sample ${c.label}` : (sampleMap[c.key] || ''),
      type: String,
      color: '#475569',
      fontStyle: 'italic',
      borderColor: '#e2e8f0',
      borderStyle: 'thin'
    }));

    const sheet = {
      sheet: 'Student Import Template',
      data: [headerRow, sampleRow],
      columns: cols.map(c => ({ width: c.width })),
      stickyRowsCount: 1
    };

    const result = await this._workbookToBytes([sheet]);
    return {
      ...result,
      headers: cols.map(c => c.label),
      customColumnsCount: (this.settings.customColumns || []).length
    };
  }

  /**
   * Exports complete student roster as Multi-Sheet Excel (.xlsx) grouped by Academic Year
   * (1 worksheet per distinct year, including ALL enabled built-in + custom columns + receipt status).
   */
  async exportRosterToXlsxBytes() {
    const cols = this._getExcelColumnsSchema(true);
    const headerRow = this._buildStyledHeaderRow(cols);
    const students = this.students || [];

    // Group students cleanly by normalized Academic Year
    const grouped = new Map();
    students.forEach(student => {
      const yr = student.year ? this.normalizeYear(student.year) : '1st Year';
      if (!grouped.has(yr)) grouped.set(yr, []);
      grouped.get(yr).push(student);
    });

    if (grouped.size === 0) {
      grouped.set('1st Year', []);
    }

    // Order canonical years first (1st Year, 2nd Year, 3rd Year), then any additional custom years naturally
    const orderedYears = [
      ...ACADEMIC_YEARS.filter(y => grouped.has(y)),
      ...Array.from(grouped.keys()).filter(y => !ACADEMIC_YEARS.includes(y)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    ];

    const usedNames = new Set();
    const sheets = orderedYears.map(yr => {
      const sheetName = this._sanitizeSheetTitle(yr, usedNames);
      const yrStudents = grouped.get(yr) || [];

      const dataRows = yrStudents.map((student, rowIdx) => {
        const status = this.getStudentReceiptStatus(student.id, this.activePreset);
        const bg = rowIdx % 2 === 1 ? '#f8fafc' : '#ffffff';

        return cols.map(c => {
          let val = '';
          if (c.kind === 'custom') {
            val = student.customFields?.[c.key] ?? '';
          } else if (c.kind === 'status') {
            if (c.key === '_receiptStatus') {
              val = status.isGenerated ? '✓ Generated' : 'Not Generated';
            } else {
              val = status.isGenerated
                ? `${status.submittedCount}/${status.totalCount}`
                : `0/${status.totalCount}`;
            }
          } else {
            val = student[c.key] ?? '';
          }

          return {
            value: String(val),
            type: String,
            backgroundColor: bg,
            borderColor: '#e2e8f0',
            borderStyle: 'thin'
          };
        });
      });

      return {
        sheet: sheetName,
        data: [headerRow, ...dataRows],
        columns: cols.map(c => ({ width: c.width })),
        stickyRowsCount: 1
      };
    });

    const result = await this._workbookToBytes(sheets);
    return {
      ...result,
      totalStudents: students.length,
      headers: cols.map(c => c.label),
      customColumnsCount: (this.settings.customColumns || []).length
    };
  }

  _formatCellValue(raw) {
    if (raw === null || raw === undefined) return '';
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
      const y = raw.getUTCFullYear();
      const m = String(raw.getUTCMonth() + 1).padStart(2, '0');
      const d = String(raw.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return String(raw).trim();
  }

  _parseTabularRowsToStudents(rows, sheetName = '') {
    if (!Array.isArray(rows) || rows.length < 2) return [];

    const headers = rows[0].map(h => this._formatCellValue(h).toLowerCase());
    if (headers.every(h => !h)) return [];

    const fieldMapping = {};
    const customFieldMapping = {};
    const ignoredCols = new Set();
    const enabledFields = this.settings.enabledFields || [];
    const customColumns = this.settings.customColumns || [];

    const readOnlyHeaders = ['receipt status', 'documents submitted', 'sr.no', 'sr no', 'serial no'];

    headers.forEach((hdr, colIdx) => {
      if (!hdr || readOnlyHeaders.includes(hdr)) {
        ignoredCols.add(colIdx);
        return;
      }

      // 1. Custom columns take top priority (exact label or key)
      for (const cc of customColumns) {
        if (hdr === cc.label.toLowerCase() || hdr === cc.key.toLowerCase()) {
          customFieldMapping[colIdx] = cc.key;
          return;
        }
      }

      // 2. Built-in configured fields
      for (const f of enabledFields) {
        const lbl = f.label.toLowerCase();
        const key = f.key.toLowerCase();
        if (hdr === lbl || hdr === key || hdr.includes(key) || lbl.includes(hdr)) {
          fieldMapping[colIdx] = f.key;
          break;
        }
      }

      // 3. Alias fallback
      if (!fieldMapping[colIdx]) {
        if (hdr.includes('name') || hdr.includes('student')) fieldMapping[colIdx] = 'name';
        else if (hdr.includes('adm') || hdr.includes('reg')) fieldMapping[colIdx] = 'admissionNo';
        else if (hdr.includes('roll')) fieldMapping[colIdx] = 'rollNo';
        else if (hdr.includes('year') || hdr === 'yr') fieldMapping[colIdx] = 'year';
        else if (hdr.includes('cat') || hdr.includes('caste')) fieldMapping[colIdx] = 'category';
        else if (hdr.includes('birth') || hdr.includes('dob')) fieldMapping[colIdx] = 'dob';
        else if (hdr.includes('aadhaar') || hdr.includes('aadhar') || hdr.includes('uid')) fieldMapping[colIdx] = 'aadhaarNo';
        else if (hdr.includes('pan')) fieldMapping[colIdx] = 'panNo';
        else if (hdr.includes('mobile') || hdr.includes('phone') || hdr.includes('contact')) fieldMapping[colIdx] = 'mobile';
        else if (hdr.includes('course') || hdr.includes('branch') || hdr.includes('class')) fieldMapping[colIdx] = 'course';
      }
    });

    // Infer default year from Excel worksheet tab name (e.g., "2nd Year" tab)
    const sheetLower = String(sheetName || '').toLowerCase();
    const inferredYearFromSheet = /(1st|2nd|3rd|first|second|third|fy|sy|ty|year)/i.test(sheetLower)
      ? this.normalizeYear(sheetName)
      : '1st Year';

    const parsedStudents = [];
    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      if (!Array.isArray(cols) || cols.length === 0) continue;

      const studentObj = {
        name: '',
        admissionNo: '',
        rollNo: '',
        year: inferredYearFromSheet,
        category: 'OPEN',
        dob: '',
        aadhaarNo: '',
        panNo: '',
        mobile: '',
        course: 'GNM Nursing',
        customFields: {}
      };

      let hasYearCell = false;
      cols.forEach((rawVal, colIdx) => {
        if (ignoredCols.has(colIdx)) return;
        const val = this._formatCellValue(rawVal);

        if (customFieldMapping[colIdx]) {
          studentObj.customFields[customFieldMapping[colIdx]] = val;
        } else {
          const fieldKey = fieldMapping[colIdx];
          if (fieldKey) {
            if (fieldKey === 'year' && val) {
              hasYearCell = true;
              studentObj.year = this.normalizeYear(val);
            } else if (fieldKey !== 'year' || val) {
              studentObj[fieldKey] = val;
            }
          }
        }
      });

      if (!hasYearCell) {
        studentObj.year = inferredYearFromSheet;
      }

      if (studentObj.name) {
        parsedStudents.push(studentObj);
      }
    }

    return parsedStudents;
  }

  /**
   * Parses all worksheets from a real `.xlsx` Blob / ArrayBuffer / Uint8Array.
   */
  async parseXlsxData(input) {
    if (!input) return { students: [], sheetNames: [] };
    const sheets = await readXlsxFile(input);
    const allStudents = [];
    const sheetNames = [];

    for (const sh of sheets) {
      sheetNames.push(sh.sheet);
      const parsed = this._parseTabularRowsToStudents(sh.data, sh.sheet);
      allStudents.push(...parsed);
    }

    return { students: allStudents, sheetNames };
  }

  generateCsvTemplate() {
    const cols = this._getExcelColumnsSchema(false);
    const headers = cols.map(c => `"${c.label.replace(/"/g, '""')}"`);

    const sampleValues = cols.map(c => {
      if (c.kind === 'custom') return `""`;
      switch (c.key) {
        case 'admissionNo': return `"ADM-2026-0001"`;
        case 'rollNo': return `"101"`;
        case 'name': return `"ANJALI SURESH PADVI"`;
        case 'year': return `"1st Year"`;
        case 'category': return `"ST"`;
        case 'dob': return `"2006-05-15"`;
        case 'aadhaarNo': return `"5076 0835 5179"`;
        case 'panNo': return `"ABCDE1234F"`;
        case 'mobile': return `"9876543210"`;
        case 'course': return `"GNM Nursing"`;
        default: return `""`;
      }
    });

    return '\uFEFF' + headers.join(',') + '\r\n' + sampleValues.join(',') + '\r\n';
  }

  exportRosterToCsv() {
    const cols = this._getExcelColumnsSchema(false);
    const headers = cols.map(c => `"${c.label.replace(/"/g, '""')}"`);

    const rows = this.students.map(student => {
      return cols.map(c => {
        const val = c.kind === 'custom'
          ? (student.customFields?.[c.key] || '')
          : (student[c.key] || '');
        return `"${String(val).replace(/"/g, '""')}"`;
      }).join(',');
    });

    return '\uFEFF' + headers.join(',') + '\r\n' + rows.join('\r\n') + '\r\n';
  }

  parseCsvData(csvText) {
    if (!csvText) return [];
    const cleanText = csvText.replace(/^\uFEFF/, '').trim();
    const lines = cleanText.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length < 2) return [];
    const rows = lines.map(line => this._parseCsvLine(line));
    return this._parseTabularRowsToStudents(rows, '');
  }

  _parseCsvLine(line) {
    const result = [];
    let cur = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        result.push(cur);
        cur = '';
      } else {
        cur += c;
      }
    }
    result.push(cur);
    return result;
  }

  importStudentsDetailed(studentsList) {
    let addedCount = 0;
    let updatedCount = 0;
    const currentYear = new Date().getFullYear();

    (studentsList || []).forEach(item => {
      const cleanName = String(item?.name || '').trim().toUpperCase();
      if (!cleanName) return;

      const normYear = this.normalizeYear(item.year || '1st Year');
      const cleanAdm = String(item.admissionNo || '').trim();

      // Match existing student by non-empty admissionNo OR exact (name + year) to prevent duplicates on round-trip
      const existing = this.students.find(s =>
        (cleanAdm && String(s.admissionNo || '').trim().toUpperCase() === cleanAdm.toUpperCase()) ||
        (String(s.name || '').trim().toUpperCase() === cleanName && this.normalizeYear(s.year || '1st Year') === normYear)
      );

      if (existing) {
        const patch = {
          name: cleanName,
          year: normYear,
          customFields: { ...(existing.customFields || {}), ...(item.customFields || {}) }
        };
        if (cleanAdm) patch.admissionNo = cleanAdm;
        if (item.rollNo) patch.rollNo = item.rollNo;
        if (item.category) patch.category = item.category;
        if (item.dob) patch.dob = item.dob;
        if (item.aadhaarNo) patch.aadhaarNo = item.aadhaarNo;
        if (item.panNo) patch.panNo = item.panNo;
        if (item.mobile) patch.mobile = item.mobile;
        if (item.course) patch.course = item.course;

        this.updateStudent(existing.id, patch);
        updatedCount++;
      } else {
        const autoAdmNo = cleanAdm || `ADM-${currentYear}-${String(this.students.length + 1).padStart(4, '0')}`;
        this.addStudent({
          name: cleanName,
          admissionNo: autoAdmNo,
          rollNo: item.rollNo || '',
          year: normYear,
          category: item.category || 'OPEN',
          dob: item.dob || '',
          aadhaarNo: item.aadhaarNo || '',
          panNo: item.panNo || '',
          mobile: item.mobile || '',
          course: item.course || 'GNM Nursing',
          customFields: { ...(item.customFields || {}) }
        });
        addedCount++;
      }
    });

    return { addedCount, updatedCount, totalProcessed: addedCount + updatedCount };
  }

  importStudents(studentsList) {
    return this.importStudentsDetailed(studentsList).totalProcessed;
  }

  async compressImage(imageFile, maxWidth = 300, maxHeight = 360, quality = 0.85) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth || h > maxHeight) {
            const ratio = Math.min(maxWidth / w, maxHeight / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error('Failed to load image for compression'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(imageFile);
    });
  }
}
