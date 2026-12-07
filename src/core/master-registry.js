/**
 * DocMitra Unified Single-Source Master Registry
 * Centralizes Students, Documents (Official Name + Short Code + Keywords + Badge + Aliases),
 * and Shared Presets across Bulk Renamer, Print Studio, Document Register & Follow-up Desk.
 *
 * Works identically in both Browser DOM and Node.js headless unit tests.
 */

export const MASTER_STORAGE_KEYS = {
  DOCS: 'docmitra_master_docs',
  PRESETS: 'docmitra_master_presets',
  ACTIVE_PRESET: 'docmitra_master_active_preset',
  STUDENTS: 'docmitra_master_students',
  ACTIVE_STUDENT_ID: 'docmitra_master_active_student_id',
  CUSTOM_COLUMNS: 'docmitra_master_custom_columns',
  STUDENT_COLUMN_CONFIG: 'docmitra_master_student_col_config',
  LINKED_RULES: 'docmitra_master_linked_rules',
  NAMED_PRINT_SETS: 'docmitra_named_print_sets',
  RECYCLE_BIN: 'docmitra_docreg_recycle_bin',
  MASTER_RECYCLE_BIN: 'docmitra_master_recycle_bin',
  MIGRATED_VERSION: 'docmitra_master_version'
};

export const MASTER_SCHEMA_VERSION = 'v2.0.0';
export const DEFAULT_ACADEMIC_BATCH_YEAR = '2026-27';
export const DEFAULT_MASTER_PRESET_NAME = 'ADMISSION';
export const EXTRA_MASTER_PRESET_NAME = 'EXTRA';

export const VALID_STUDENT_COL_TYPES = ['text', 'number', 'date', 'photo'];

export const DEFAULT_BUILT_IN_STUDENT_COLUMNS = [
  { key: 'name', label: 'NAME OF STUDENT', defaultLabel: 'NAME OF STUDENT', type: 'text', required: true, deleteLocked: true, placeholder: 'SURNAME FIRSTNAME MIDDLENAME' },
  { key: 'photo', label: 'PHOTO', defaultLabel: 'PHOTO', type: 'photo', required: true, deleteLocked: true },
  { key: 'batchYear', label: 'BATCH', defaultLabel: 'BATCH', type: 'text', required: false, deleteLocked: false, placeholder: '2026-27' },
  { key: 'year', label: 'YEAR', defaultLabel: 'YEAR', type: 'select', required: false, deleteLocked: false, options: ['1st Year', '2nd Year', '3rd Year'] },
  { key: 'admissionNo', label: 'ADMISSION NO', defaultLabel: 'ADMISSION NO', type: 'text', required: false, deleteLocked: false, placeholder: 'ADM-2026-0011' },
  { key: 'rollNo', label: 'ROLL NO', defaultLabel: 'ROLL NO', type: 'text', required: false, deleteLocked: false, placeholder: '111' },
  { key: 'course', label: 'COURSE', defaultLabel: 'COURSE', type: 'text', required: false, deleteLocked: false, placeholder: 'GNM Nursing' },
  { key: 'aadhaarNo', label: 'AADHAAR NO', defaultLabel: 'AADHAAR NO', type: 'text', required: false, deleteLocked: false, placeholder: '1234 5678 9012' },
  { key: 'dob', label: 'DOB', defaultLabel: 'DOB', type: 'date', required: false, deleteLocked: false, placeholder: '' },
  { key: 'category', label: 'CAT', defaultLabel: 'CAT', type: 'text', required: false, deleteLocked: false, placeholder: 'OPEN / OBC / ST' }
];

export const DEFAULT_MASTER_LINKED_RULES = [
  {
    id: '10th-marksheet-passing-link',
    part1: '10TH MARKSHEET CERTIFICATE',
    part2: '10TH PASSING CERTIFICATE',
    combined: '10TH MARKSHEET CUM CERTIFICATE',
    type: 'combined'
  },
  {
    id: '12th-marksheet-passing-link',
    part1: '12TH MARKSHEET CERTIFICATE',
    part2: '12TH PASSING CERTIFICATE',
    combined: '12TH MARKSHEET CUM CERTIFICATE',
    type: 'combined'
  },
  {
    id: 'domicile-nationality-link',
    part1: 'DOMICILE CERTIFICATE',
    part2: 'NATIONALITY CERTIFICATE',
    combined: 'NATIONALITY AND DOMICILE CERTIFICATE',
    type: 'combined'
  }
];

const LEGACY_CLUTTER_PRESETS = new Set([
  'MAHA DBT FORM', 'MH CET FORM', 'SWAYAM FORM', 'SWAYAM / DEEN DAYAL SCHEME',
  'CET CELL', 'EDUCATIONAL DOCUMENTS', 'MSBNPE', 'MSBTE', 'GNM',
  'MAHA DBT', 'MH CET', 'SWAYAM DEENDAYAL YOJANA', 'CET CELL ADMISSION',
  'ST CATEGORY', 'OBC CATEGORY', 'OPEN CATEGORY',
  'GNM BATCH 2026', 'GNM NURSING 2026', 'GENERAL DOCUMENTS',
  '10TH ADMISSION', 'DEOMOGRA NURSING', 'ADMISSION STANDARD'
]);

const GENERIC_AUTO_KW_BLOCKLIST = new Set([
  'certificate', 'cert', 'form', 'card', 'letter', 'id', 'doc', 'document',
  'documents', 'copy', 'slip', 'scan', 'file', 'page', 'passing certificate',
  'declaration', 'pass'
]);

/**
 * Generates smart filename matching keywords automatically from Official Name & Short Code,
 * excluding generic standalone stopwords and any keywords already owned by other documents.
 */
export function generateKeywordsForDoc(officialName, shortCode = '', excludeKeywordsSet = null) {
  const clean = cleanDocUpper(officialName);
  const code = cleanDocUpper(shortCode);
  if (!clean) return [];
  const lower = clean.toLowerCase();
  const stripped = lower
    .replace(/\b(certificate|form|card|letter|id)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = stripped.split(' ').filter(w => w.length >= 2);
  const out = new Set();
  const tryAdd = (kw) => {
    const k = String(kw || '').trim().toLowerCase();
    if (!k || GENERIC_AUTO_KW_BLOCKLIST.has(k)) return;
    if (excludeKeywordsSet && excludeKeywordsSet.has(k)) return;
    out.add(k);
  };
  tryAdd(lower);
  if (code) tryAdd(code.toLowerCase());
  if (stripped && stripped !== lower) tryAdd(stripped);
  if (words.length >= 2) tryAdd(words.join(' '));
  return Array.from(out);
}

/**
 * Canonical Final 32 Master Documents (13 ADMISSION + 19 EXTRA).
 */
export const DEFAULT_MASTER_DOCS = [
  // --- ADMISSION (13 Core Documents) ---
  { id: 'aadhaar-card', officialName: 'AADHAAR CARD', shortCode: 'ADR', keywords: ['aadhaar card', 'aadhaar', 'aadhar card', 'aadhar', 'adhar', 'aadhhar', 'uid', 'adr', 'adh'], aliases: ['AADHAR CARD'], badge: 'necessary' },
  { id: '10th-marksheet', officialName: '10TH MARKSHEET CERTIFICATE', shortCode: '10M', keywords: ['10th marksheet certificate', '10th marksheet', 'ssc marksheet', '10 marksheet', '10th mark', 'dahavi marksheet', '10m', '10mc'], aliases: ['10TH MARKSHEET'], badge: 'necessary' },
  { id: '10th-passing', officialName: '10TH PASSING CERTIFICATE', shortCode: '10P', keywords: ['10th passing certificate', '10th passing', '10th pass', 'ssc passing', '10 passing', '10 pasing', '10p'], aliases: ['10TH PASSING'], badge: 'necessary' },
  { id: '12th-marksheet', officialName: '12TH MARKSHEET CERTIFICATE', shortCode: '12M', keywords: ['12th marksheet certificate', '12th marksheet', 'hsc marksheet', '12 marksheet', '12th mark', 'baravi marksheet', '12m', '12mc'], aliases: ['12TH MARKSHEET'], badge: 'necessary' },
  { id: '12th-passing', officialName: '12TH PASSING CERTIFICATE', shortCode: '12P', keywords: ['12th passing certificate', '12th passing cum certificate', '12th passing cum', '12th passing', '12th pass', 'hsc passing', '12 passing', '12 pasing', '12pc', '12p'], aliases: ['12TH PASSING CUM CERTIFICATE', '12TH PASSING'], badge: 'necessary' },
  { id: '12th-lc', officialName: '12TH LEAVING CERTIFICATE', shortCode: '12L', keywords: ['12th leaving certificate', '12th lc', '12 lc', '12 l', 'leaving certificate', 'school leaving', 'college leaving', '12th tc', 'transfer certificate', '12lc'], aliases: ['12TH LC', '12TH TC', 'LEAVING CERTIFICATE'], badge: 'necessary' },
  { id: 'caste-certificate', officialName: 'CASTE CERTIFICATE', shortCode: 'CST', keywords: ['caste certificate', 'caste', 'cast certificate', 'cast', 'jati', 'cst'], aliases: ['CAST CERTIFICATE'], badge: 'necessary' },
  { id: 'validity-certificate', officialName: 'VALIDITY CERTIFICATE', shortCode: 'VLD', keywords: ['validity certificate', 'caste validity certificate', 'caste validity', 'validity', 'cvc', 'vld', 'val', 'tribe validity'], aliases: ['CASTE VALIDITY CERTIFICATE'], badge: 'necessary' },
  { id: 'nationality-domicile', officialName: 'NATIONALITY AND DOMICILE CERTIFICATE', shortCode: 'ND', keywords: ['nationality and domicile certificate', 'domicile and nationality certificate', 'domicile and nationality', 'domicile nationality', 'nationality and domicile', 'nationality domicile', 'domnat', 'natdom', 'dn', 'dm', 'nd'], aliases: ['DOMICILE AND NATIONALITY CERTIFICATE'], badge: 'necessary' },
  { id: 'income-certificate', officialName: 'INCOME CERTIFICATE', shortCode: 'IC', keywords: ['income certificate', 'tahsildar income', 'income', 'utpann', 'form 16', 'inc', 'ic'], aliases: [], badge: 'necessary' },
  { id: 'cet-application-form', officialName: 'CET APPLICATION FORM', shortCode: 'CAF', keywords: ['cet application form', 'cet application', 'cet application confirmation', 'cet admit card', 'cap registration form', 'cet cell form', 'cetaf', 'caf'], aliases: ['CET APPLICATION CONFIRMATION', 'CET CELL FORM'], badge: 'optional' },
  { id: 'apaar-id', officialName: 'APAAR ID', shortCode: 'API', keywords: ['apaar id', 'apaar', 'abc id', 'academic bank of credits', 'apr', 'api'], aliases: ['ABC ID'], badge: 'optional' },
  { id: 'cet-allotment', officialName: 'CET ALLOTMENT LETTER', shortCode: 'CAL', keywords: ['cet allotment letter', 'cet allotment', 'cap allotment letter', 'cap allotment', 'allotment letter', 'admission confirmation letter', 'ceta', 'cap', 'cal'], aliases: ['CAP ALLOTMENT LETTER'], badge: 'optional' },

  // --- EXTRA (19 Additional Standard Documents) ---
  { id: '10th-marksheet-cum', officialName: '10TH MARKSHEET CUM CERTIFICATE', shortCode: '10MP', keywords: ['10th marksheet cum certificate', '10th marksheet and passing certificate', '10th marksheet and passing', '10th combined', '10mp'], aliases: ['10TH MARKSHEET AND PASSING CERTIFICATE', '10TH MARKSHEET AND PASSING'], badge: '' },
  { id: '12th-marksheet-cum', officialName: '12TH MARKSHEET CUM CERTIFICATE', shortCode: '12MP', keywords: ['12th marksheet cum certificate', '12th marksheet and passing certificate', '12th marksheet and passing', '12th combined', '12mp'], aliases: ['12TH MARKSHEET AND PASSING CERTIFICATE', '12TH MARKSHEET AND PASSING'], badge: '' },
  { id: '1st-year-marksheet', officialName: '1ST YEAR MARKSHEET', shortCode: '1Y', keywords: ['1st year marksheet', 'first year marksheet', 'fy marksheet', '1ym', '1y'], aliases: [], badge: '' },
  { id: '2nd-year-marksheet', officialName: '2ND YEAR MARKSHEET', shortCode: '2Y', keywords: ['2nd year marksheet', 'second year marksheet', 'sy marksheet', '2ym', '2y'], aliases: [], badge: '' },
  { id: '3rd-year-marksheet', officialName: '3RD YEAR MARKSHEET', shortCode: '3Y', keywords: ['3rd year marksheet', 'third year marksheet', 'ty marksheet', '3ym', '3y'], aliases: [], badge: '' },
  { id: '4th-year-marksheet', officialName: '4TH YEAR MARKSHEET', shortCode: '4Y', keywords: ['4th year marksheet', 'fourth year marksheet', 'final year marksheet', '4ym', '4y'], aliases: [], badge: '' },
  { id: 'attempt-certificate', officialName: 'ATTEMPT CERTIFICATE', shortCode: 'ATM', keywords: ['attempt certificate', 'attempt', 'att', 'atm'], aliases: [], badge: '' },
  { id: 'bank-passbook', officialName: 'BANK PASSBOOK', shortCode: 'BNK', keywords: ['bank passbook', 'passbook bank', 'passbook', 'bank account', 'npci seeded', 'bnk'], aliases: ['PASSBOOK BANK'], badge: '' },
  { id: 'bonafide-certificate', officialName: 'BONAFIDE CERTIFICATE', shortCode: 'BON', keywords: ['bonafide certificate', 'bonafide', 'college bonafide', 'bon'], aliases: [], badge: '' },
  { id: 'degree-certificate', officialName: 'DEGREE CERTIFICATE', shortCode: 'DEG', keywords: ['degree certificate', 'convocation certificate', 'diploma certificate', 'deg'], aliases: [], badge: '' },
  { id: 'domicile-certificate', officialName: 'DOMICILE CERTIFICATE', shortCode: 'DOM', keywords: ['domicile certificate', 'maharashtra domicile', 'dom'], aliases: [], badge: '' },
  { id: 'gap-certificate', officialName: 'GAP CERTIFICATE', shortCode: 'GAP', keywords: ['gap certificate', 'educational gap', 'gap affidavit', 'gap'], aliases: [], badge: '' },
  { id: 'medical-fitness', officialName: 'MEDICAL FITNESS CERTIFICATE', shortCode: 'MED', keywords: ['medical fitness certificate', 'fitness certificate', 'health certificate', 'med'], aliases: [], badge: '' },
  { id: 'nationality-certificate', officialName: 'NATIONALITY CERTIFICATE', shortCode: 'NAT', keywords: ['nationality certificate', 'nationality proof', 'nat'], aliases: [], badge: '' },
  { id: 'parent-declaration', officialName: 'PARENT DECLARATION', shortCode: 'PDC', keywords: ['parent declaration', 'father declaration', 'pdc'], aliases: [], badge: '' },
  { id: 'passing-certificate', officialName: 'PASSING CERTIFICATE', shortCode: 'PASS', keywords: ['degree passing certificate', 'diploma passing certificate', 'provisional passing certificate', 'degree passing', 'diploma passing', 'provisional certificate', 'dpc', 'passcert'], aliases: [], badge: '' },
  { id: 'photo', officialName: 'PHOTO', shortCode: 'PIC', keywords: ['photo', 'pic', 'pho', 'passport photo', 'photograph'], aliases: [], badge: '' },
  { id: 'registration-certificate', officialName: 'REGISTRATION CERTIFICATE', shortCode: 'REG', keywords: ['registration certificate', 'council registration', 'mnc registration', 'nursing registration', 'reg'], aliases: [], badge: '' },
  { id: 'self-declaration', officialName: 'SELF DECLARATION', shortCode: 'SDC', keywords: ['self declaration', 'sdc'], aliases: [], badge: '' }
];

export const DEFAULT_MASTER_PRESETS = {
  [DEFAULT_MASTER_PRESET_NAME]: [
    'AADHAAR CARD',
    '10TH MARKSHEET CERTIFICATE',
    '10TH PASSING CERTIFICATE',
    '12TH MARKSHEET CERTIFICATE',
    '12TH PASSING CERTIFICATE',
    '12TH LEAVING CERTIFICATE',
    'CASTE CERTIFICATE',
    'VALIDITY CERTIFICATE',
    'NATIONALITY AND DOMICILE CERTIFICATE',
    'INCOME CERTIFICATE',
    'CET APPLICATION FORM',
    'APAAR ID',
    'CET ALLOTMENT LETTER'
  ],
  [EXTRA_MASTER_PRESET_NAME]: [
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

function readStorageJson(key, fallback = null) {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorageJson(key, value) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[MasterRegistry] Failed writing ${key}:`, err);
  }
}

function readStorageStr(key, fallback = '') {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function writeStorageStr(key, val) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, String(val || ''));
  } catch { }
}

export function cleanDocUpper(val) {
  return String(val || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

export const PROTECTED_DOC_WORDS = new Set([
  'AADHAAR', 'AADHAR', 'ADHAR', 'AADHHAR', 'UID', 'ADR', 'ADH',
  'MARKSHEET', 'MARK', 'CERTIFICATE', 'CERT', 'PASSING', 'PASING', 'PASS',
  'LEAVING', 'SCHOOL', 'COLLEGE', 'TRANSFER', 'CASTE', 'CAST', 'JATI', 'TRIBE',
  'VALIDITY', 'CVC', 'VLD', 'VAL', 'NATIONALITY', 'DOMICILE', 'DOMNAT', 'NATDOM',
  'INCOME', 'UTPANN', 'TAHSILDAR', 'CET', 'CAP', 'ALLOTMENT', 'APPLICATION',
  'CONFIRMATION', 'ADMIT', 'HALL', 'TICKET', 'APAAR', 'ABC', 'ACADEMIC', 'CREDITS',
  'FORM', 'CARD', 'ID', 'BANK', 'PASSBOOK', 'ACCOUNT', 'NPCI', 'SEEDED',
  'BONAFIDE', 'GAP', 'AFFIDAVIT', 'MEDICAL', 'FITNESS', 'HEALTH', 'DEGREE',
  'CONVOCATION', 'DIPLOMA', 'PROVISIONAL', 'ATTEMPT', 'REGISTRATION', 'COUNCIL',
  'NURSING', 'MNC', 'MSBTE', 'MSBNPE', 'DECLARATION', 'PARENT', 'FATHER', 'MOTHER',
  'SELF', 'PHOTO', 'PIC', 'PASSPORT', 'PHOTOGRAPH', 'RECEIPT', 'FEES', 'FEE',
  'HOSTEL', 'SWAYAM', 'DEENDAYAL', 'DEEN', 'DAYAL', 'YOJANA', 'SCHEME', 'ONLINE',
  'MAHADBT', 'MAHA', 'DBT', 'SCHOLARSHIP', 'RATION', 'EWS', 'NCL', 'CREAMY',
  'LAYER', 'NON', 'AND', 'CUM', 'OF', 'FOR', 'IN', 'AT', 'BY', 'THE', 'TO',
  'YEAR', 'ANNUAL', 'SEMESTER', 'EXAM', 'FINAL', 'FIRST', 'SECOND', 'THIRD', 'FOURTH',
  'COPY', 'FRONT', 'BACK', 'PAGE', 'DOC', 'DOCUMENT', 'DOCUMENTS', 'FILE', 'SLIP',
  'LETTER', 'PROFILE', 'PRINT', 'SET', '1ST', '2ND', '3RD', '4TH', '10TH', '11TH', '12TH',
  'LC', 'TC', 'SSC', 'HSC', 'FY', 'SY', 'TY', '10M', '12M', '10P', '12P', '12L',
  '10MC', '12MC', '10MP', '12MP', '1Y', '2Y', '3Y', '4Y', 'BIRTH', 'DEATH',
  'MARRIAGE', 'VOTER', 'PAN', 'ELECTION', 'DRIVING', 'LICENSE', 'LICENCE', 'RESIDENCE'
]);

const GENERIC_STUB_WORDS = new Set([
  'CERTIFICATE', 'CERT', 'CARD', 'FORM', 'LETTER', 'ID', 'DOCUMENT', 'DOC', 'PAGE', 'COPY', 'PDF'
]);

/**
 * Normalizes a raw filename or title into uppercase space-separated words,
 * stripping file extensions and leading serial numbers (e.g., "01_") while
 * strictly preserving academic standards (10TH, 11TH, 12TH, 1ST..4TH).
 */
export function sanitizeDocBaseString(input) {
  let s = String(input || '').trim();
  if (!s) return '';
  s = s.replace(/\.(pdf|jpe?g|png|webp|tiff?|bmp)$/i, '');
  s = s.replace(/[_\-]+/g, ' ').replace(/[.]+/g, ' ');
  s = s.replace(/^\s*(?:0?\d{1,3})\s+(?!TH\b|ST\b|ND\b|RD\b|YEAR\b|YR\b|MARKSHEET\b|PASSING\b|LC\b|TC\b)/i, '');
  return cleanDocUpper(s);
}

/**
 * Collects likely student name tokens from Master Student records, explicit hints,
 * and non-document alphabetic words repeating across >= 2 titles in a batch.
 */
export function collectStudentTokens({ students = [], batchStrings = [], extraTokens = [] } = {}) {
  const tokenSet = new Set();
  const addNameTokens = (str) => {
    const clean = sanitizeDocBaseString(str);
    if (!clean) return;
    clean.split(' ').forEach(tok => {
      if (tok.length >= 3 && /^[A-Z]+$/.test(tok) && !PROTECTED_DOC_WORDS.has(tok)) {
        tokenSet.add(tok);
      }
    });
  };

  (Array.isArray(students) ? students : []).forEach(st => {
    if (st && st.name) addNameTokens(st.name);
  });
  (Array.isArray(extraTokens) ? extraTokens : []).forEach(addNameTokens);

  // Batch frequency analysis: words appearing in >= 2 different batch items that are not document words
  const freq = new Map();
  (Array.isArray(batchStrings) ? batchStrings : []).forEach(raw => {
    const clean = sanitizeDocBaseString(raw);
    if (!clean) return;
    const uniqueWords = new Set(clean.split(' ').filter(w => w.length >= 3 && /^[A-Z]+$/.test(w) && !PROTECTED_DOC_WORDS.has(w)));
    uniqueWords.forEach(w => freq.set(w, (freq.get(w) || 0) + 1));
  });
  freq.forEach((count, word) => {
    if (count >= 2) tokenSet.add(word);
  });

  return tokenSet;
}

/**
 * Strips known student name tokens from a normalized doc title while protecting
 * document structure so titles never collapse into empty or stub strings.
 */
export function stripStudentTokensFromDocTitle(rawTitle, studentTokens) {
  const clean = sanitizeDocBaseString(rawTitle);
  if (!clean || !studentTokens || studentTokens.size === 0) return clean;
  const words = clean.split(' ').filter(Boolean);
  const remaining = words.filter(w => !studentTokens.has(w));
  if (remaining.length === 0) return clean;
  if (remaining.length === 1 && GENERIC_STUB_WORDS.has(remaining[0]) && words.length > 1) {
    return clean;
  }
  return cleanDocUpper(remaining.join(' '));
}

function escapeRegExpSafe(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class DocMitraMasterRegistry {
  constructor() {
    this.docs = [];
    this.presets = {};
    this.activePreset = DEFAULT_MASTER_PRESET_NAME;
    this.students = [];
    this.activeStudentId = '';
    this.customColumns = [];
    this.studentColumnConfig = { labels: {}, deleted: [], types: {} };
    this.linkedRules = [];
    this._initialized = false;
  }

  init(forceReload = false) {
    if (this._initialized && !forceReload) return this;
    this._initialized = true;
    this._loadOrMigrate();
    return this;
  }

  _emitChange(scope = 'all', detail = {}) {
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('docmitra:master-changed', {
          detail: { scope, ...detail }
        }));
      } catch { }
    }
  }

  _loadOrMigrate() {
    const storedVer = readStorageStr(MASTER_STORAGE_KEYS.MIGRATED_VERSION, '');
    const storedDocs = readStorageJson(MASTER_STORAGE_KEYS.DOCS, null);
    const storedPresets = readStorageJson(MASTER_STORAGE_KEYS.PRESETS, null);
    const storedStudents = readStorageJson(MASTER_STORAGE_KEYS.STUDENTS, null);
    const storedCols = readStorageJson(MASTER_STORAGE_KEYS.CUSTOM_COLUMNS, null);
    const storedActivePreset = readStorageStr(MASTER_STORAGE_KEYS.ACTIVE_PRESET, '');
    const storedActiveStudent = readStorageStr(MASTER_STORAGE_KEYS.ACTIVE_STUDENT_ID, '');
    const isLegacyMasterUpgrade = Boolean(storedVer && !storedVer.startsWith('v1.8') && !storedVer.startsWith('v2.'));

    // 0. Load Master Students FIRST so student names are available for startup cleanup
    if (Array.isArray(storedStudents)) {
      this.students = storedStudents;
    } else {
      const legacyStudents = readStorageJson('docmitra_docreg_students', []);
      this.students = Array.isArray(legacyStudents) ? legacyStudents : [];
      if (this.students.length > 0) {
        writeStorageJson(MASTER_STORAGE_KEYS.STUDENTS, this.students);
      }
    }

    // 1. Master Documents
    let docsHealed = false;
    if (!isLegacyMasterUpgrade && Array.isArray(storedDocs) && storedDocs.length > 0) {
      const normalized = storedDocs.map(d => this._normalizeDocEntry(d)).filter(Boolean);
      const healedRes = this._healCanonicalDocs(normalized);
      this.docs = healedRes.docs;
      docsHealed = healedRes.changed;
    } else {
      const baseDocs = isLegacyMasterUpgrade
        ? DEFAULT_MASTER_DOCS.map(d => this._normalizeDocEntry(d)).filter(Boolean)
        : this._migrateLegacyDocuments();
      this.docs = this._healCanonicalDocs(baseDocs).docs;
      docsHealed = true;
    }

    // Collect known + cross-preset repeating student tokens to heal polluted docs & presets (e.g. SWAYAM ONLINE)
    const presetFlatStrings = [];
    if (storedPresets && typeof storedPresets === 'object') {
      Object.values(storedPresets).forEach(list => {
        if (Array.isArray(list)) list.forEach(item => presetFlatStrings.push(String(item || '')));
      });
    }
    const startupStudentTokens = collectStudentTokens({
      students: this.students,
      batchStrings: presetFlatStrings
    });

    const healPollutedRes = this._healPollutedDocs(this.docs, startupStudentTokens);
    this.docs = healPollutedRes.docs;
    const pollutedRenameMap = healPollutedRes.renameMap;
    if (docsHealed || healPollutedRes.changed) {
      this._persistDocsAndMirror();
    }

    // 2. Master Presets (strictly ADMISSION + EXTRA defaults on fresh or v1.8.0 upgrade)
    let presetsHealed = false;
    if (!isLegacyMasterUpgrade && storedPresets && typeof storedPresets === 'object' && Object.keys(storedPresets).length > 0) {
      const clean = {};
      Object.entries(storedPresets).forEach(([k, list]) => {
        const name = cleanDocUpper(k);
        if (!name || !Array.isArray(list)) return;
        const perPresetTokens = collectStudentTokens({
          students: this.students,
          batchStrings: list,
          extraTokens: Array.from(startupStudentTokens)
        });
        const resolvedList = Array.from(new Set(
          list.map(item => {
            const raw = cleanDocUpper(item);
            const mapped = pollutedRenameMap.get(raw) || raw;
            const resolved = this.resolveDocTitleForPreset(mapped, perPresetTokens);
            if (resolved !== raw) presetsHealed = true;
            return resolved;
          }).filter(Boolean)
        ));
        // Ensure clean newly stripped custom titles exist once in Master Docs (never student-named)
        resolvedList.forEach(docTitle => {
          if (!this.docs.some(d => d.officialName === docTitle)) {
            this.docs.push(this._normalizeDocEntry({ officialName: docTitle }));
            presetsHealed = true;
          }
        });
        clean[name] = resolvedList;
      });
      if (!clean[DEFAULT_MASTER_PRESET_NAME] || clean[DEFAULT_MASTER_PRESET_NAME].length === 0) {
        clean[DEFAULT_MASTER_PRESET_NAME] = [...DEFAULT_MASTER_PRESETS[DEFAULT_MASTER_PRESET_NAME]];
      }
      if (!clean[EXTRA_MASTER_PRESET_NAME]) {
        clean[EXTRA_MASTER_PRESET_NAME] = [...DEFAULT_MASTER_PRESETS[EXTRA_MASTER_PRESET_NAME]];
      }
      this.presets = clean;
      if (presetsHealed) {
        this._persistDocsAndMirror();
        this._persistPresetsAndMirror();
      }
    } else {
      this.presets = isLegacyMasterUpgrade
        ? {
          [DEFAULT_MASTER_PRESET_NAME]: [...DEFAULT_MASTER_PRESETS[DEFAULT_MASTER_PRESET_NAME]],
          [EXTRA_MASTER_PRESET_NAME]: [...DEFAULT_MASTER_PRESETS[EXTRA_MASTER_PRESET_NAME]]
        }
        : this._migrateLegacyPresets();
      this._persistPresetsAndMirror();
    }

    // 3. Active Preset
    const presetNames = Object.keys(this.presets);
    const normActive = cleanDocUpper(storedActivePreset) === 'ADMISSION STANDARD'
      ? DEFAULT_MASTER_PRESET_NAME
      : cleanDocUpper(storedActivePreset);
    if (!isLegacyMasterUpgrade && normActive && this.presets[normActive]) {
      this.activePreset = normActive;
    } else {
      this.activePreset = presetNames.includes(DEFAULT_MASTER_PRESET_NAME)
        ? DEFAULT_MASTER_PRESET_NAME
        : (presetNames[0] || DEFAULT_MASTER_PRESET_NAME);
      writeStorageStr(MASTER_STORAGE_KEYS.ACTIVE_PRESET, this.activePreset);
      writeStorageStr('docmitra_print_active_preset', this.activePreset);
      writeStorageStr('docmitra_docreg_active_preset', this.activePreset);
    }

    // 4. Custom Student Columns (synced with Document Register storage)

    if (Array.isArray(storedCols)) {
      this.customColumns = storedCols.map(c => ({ ...c, type: VALID_STUDENT_COL_TYPES.includes(c.type) ? c.type : 'text' }));
    } else {
      const docRegSettings = readStorageJson('docmitra_docreg_settings', null);
      this.customColumns = Array.isArray(docRegSettings?.customColumns)
        ? docRegSettings.customColumns.map(c => ({ ...c, type: VALID_STUDENT_COL_TYPES.includes(c.type) ? c.type : 'text' }))
        : [
          { id: 'col_default_air_no', key: 'custom_air_no', label: 'AIR NO.', type: 'text' },
          { id: 'col_default_cet_app', key: 'custom_cet_app', label: 'CET APP.', type: 'text' }
        ];
      writeStorageJson(MASTER_STORAGE_KEYS.CUSTOM_COLUMNS, this.customColumns);
    }

    const storedColCfg = readStorageJson(MASTER_STORAGE_KEYS.STUDENT_COLUMN_CONFIG, null);
    const docRegSettingsForCols = readStorageJson('docmitra_docreg_settings', null);
    if (storedColCfg && typeof storedColCfg === 'object') {
      this.studentColumnConfig = {
        labels: { ...(storedColCfg.labels || {}) },
        deleted: Array.isArray(storedColCfg.deleted) ? storedColCfg.deleted.filter(k => k !== 'name' && k !== 'photo') : [],
        types: { ...(storedColCfg.types || {}) }
      };
    } else {
      const inheritedLabels = {};
      const drLabels = docRegSettingsForCols?.fieldColumnLabels || {};
      Object.entries(drLabels).forEach(([k, v]) => {
        if (k === 'name' && cleanDocUpper(v) === 'NAME OF STUDENT') return;
        if (k === 'dob' && cleanDocUpper(v) === 'DATE OF BIRTH') return;
        if (v) inheritedLabels[k] = String(v).trim();
      });
      this.studentColumnConfig = {
        labels: inheritedLabels,
        deleted: Array.isArray(docRegSettingsForCols?.deletedBuiltInFields)
          ? docRegSettingsForCols.deletedBuiltInFields.filter(k => k !== 'name')
          : [],
        types: {}
      };
      writeStorageJson(MASTER_STORAGE_KEYS.STUDENT_COLUMN_CONFIG, this.studentColumnConfig);
    }

    this.activeStudentId = storedActiveStudent || readStorageStr('docmitra_docreg_active_student_id', '');

    // 5. Unified Document Linking Rules (Bi-directional Part1 + Part2 <-> Combined & Aliases)
    const storedLinks = readStorageJson(MASTER_STORAGE_KEYS.LINKED_RULES, null);
    if (!isLegacyMasterUpgrade && Array.isArray(storedLinks) && storedLinks.length > 0) {
      this.linkedRules = storedLinks.map(r => this._normalizeLinkedRule(r)).filter(Boolean);
    } else {
      this.linkedRules = isLegacyMasterUpgrade
        ? DEFAULT_MASTER_LINKED_RULES.map(r => this._normalizeLinkedRule(r)).filter(Boolean)
        : this._migrateLegacyLinkedRules();
      this._persistLinkedRulesAndMirror();
    }

    // 6. Named Print Sets (Print Studio Only — isolated from Master Presets)
    const storedNamedSets = readStorageJson(MASTER_STORAGE_KEYS.NAMED_PRINT_SETS, null);
    let namedSetsHealed = false;
    if (Array.isArray(storedNamedSets)) {
      this.namedPrintSets = storedNamedSets.map(s => this._normalizeNamedPrintSet(s)).filter(Boolean);
      if (this.namedPrintSets.length === storedNamedSets.length) {
        namedSetsHealed = JSON.stringify(this.namedPrintSets) !== JSON.stringify(storedNamedSets);
      }
    } else {
      const legacySetCfg = readStorageJson('docmitra_print_set_configs', {}) || {};
      const migrated = [];
      Object.entries(legacySetCfg).forEach(([pKey, cfg]) => {
        if (!cfg || typeof cfg !== 'object') return;
        const count = parseInt(cfg.setCount, 10) || 1;
        const hasEx = (cfg.sets || []).some(s => Array.isArray(s?.excludedDocs) && s.excludedDocs.length > 0);
        if (count > 1 || hasEx) {
          const norm = this._normalizeNamedPrintSet({
            name: `${cleanDocUpper(pKey)} ${count} SETS`,
            basePreset: cleanDocUpper(pKey),
            setCount: count,
            insertSeparator: cfg.insertSeparator !== false,
            sets: cfg.sets
          });
          if (norm) migrated.push(norm);
        }
      });
      this.namedPrintSets = migrated;
      if (migrated.length > 0) {
        namedSetsHealed = true;
      }
    }
    if (namedSetsHealed) {
      writeStorageJson(MASTER_STORAGE_KEYS.NAMED_PRINT_SETS, this.namedPrintSets);
    }

    // Heal Print Studio legacy print-set excludedDocs in docmitra_print_set_configs as well
    const rawSetCfg = readStorageJson('docmitra_print_set_configs', null);
    if (rawSetCfg && typeof rawSetCfg === 'object') {
      let setCfgChanged = false;
      Object.values(rawSetCfg).forEach(cfg => {
        if (!cfg || !Array.isArray(cfg.sets)) return;
        cfg.sets.forEach(s => {
          if (!Array.isArray(s?.excludedDocs)) return;
          const nextEx = Array.from(new Set(
            s.excludedDocs.map(ex => {
              const rawEx = cleanDocUpper(ex);
              const mapped = pollutedRenameMap.get(rawEx) || rawEx;
              return this.resolveDocTitleForPreset(mapped, startupStudentTokens);
            }).filter(Boolean)
          ));
          if (JSON.stringify(nextEx) !== JSON.stringify(s.excludedDocs)) {
            s.excludedDocs = nextEx;
            setCfgChanged = true;
          }
        });
      });
      if (setCfgChanged) {
        writeStorageJson('docmitra_print_set_configs', rawSetCfg);
      }
    }

    writeStorageStr(MASTER_STORAGE_KEYS.MIGRATED_VERSION, MASTER_SCHEMA_VERSION);
    this._persistPresetsAndMirror();
  }

  _healCanonicalDocs(docs = []) {
    const canonById = new Map();
    const canonByKey = new Map();
    DEFAULT_MASTER_DOCS.forEach(c => {
      const normC = this._normalizeDocEntry(c);
      if (!normC) return;
      canonById.set(normC.id, normC);
      canonByKey.set(normC.officialName, normC);
      normC.aliases.forEach(al => {
        if (!canonByKey.has(al)) canonByKey.set(al, normC);
      });
    });

    let changed = false;
    const out = [];
    const indexByCanonicalKey = new Map();

    (Array.isArray(docs) ? docs : []).forEach(entry => {
      if (!entry || !entry.officialName) return;
      const canon = canonById.get(entry.id)
        || canonByKey.get(entry.officialName)
        || (entry.aliases || []).map(a => canonByKey.get(cleanDocUpper(a))).find(Boolean)
        || null;

      if (!canon) {
        const dedupeKey = `custom:${entry.officialName}`;
        if (!indexByCanonicalKey.has(dedupeKey)) {
          indexByCanonicalKey.set(dedupeKey, out.length);
          out.push(entry);
        } else {
          changed = true;
        }
        return;
      }

      const mergeInto = (target, src) => {
        const hadMissingCode = !target.shortCode && Boolean(canon.shortCode);
        const nextCode = target.shortCode || canon.shortCode || '';
        const nextBadge = target.badge || src.badge || canon.badge || '';
        const mergedKwRaw = Array.from(new Set([...(target.keywords || []), ...(src.keywords || []), ...(canon.keywords || [])]));
        const mergedKw = mergedKwRaw.filter(kw => {
          const k = String(kw || '').trim().toLowerCase();
          if (!k) return false;
          if (canon.id === 'self-declaration' && k === 'declaration') return false;
          if (canon.id === 'passing-certificate' && (k === 'passing certificate' || k === 'pass')) return false;
          return true;
        });
        const mergedAl = Array.from(new Set([...(target.aliases || []), ...(src.aliases || []), ...(canon.aliases || [])]))
          .filter(a => a && a !== target.officialName);
        if (hadMissingCode || mergedKw.length !== (target.keywords || []).length || mergedAl.length !== (target.aliases || []).length || nextBadge !== target.badge) {
          changed = true;
        }
        target.shortCode = nextCode;
        target.badge = nextBadge;
        target.keywords = mergedKw;
        target.aliases = mergedAl;
      };

      const canonKey = `canon:${canon.id}`;
      if (indexByCanonicalKey.has(canonKey)) {
        const existingIdx = indexByCanonicalKey.get(canonKey);
        const existing = out[existingIdx];
        if (entry.officialName === canon.officialName && existing.officialName !== canon.officialName) {
          const cloned = { ...entry };
          mergeInto(cloned, existing);
          out[existingIdx] = cloned;
        } else {
          mergeInto(existing, entry);
        }
        changed = true;
      } else {
        const cloned = {
          ...entry,
          keywords: [...(entry.keywords || [])],
          aliases: [...(entry.aliases || [])]
        };
        mergeInto(cloned, cloned);
        indexByCanonicalKey.set(canonKey, out.length);
        out.push(cloned);
      }
    });

    // Deduplicate exact overlapping keywords across documents (most-specific / official match wins)
    const seenKwOwner = new Map();
    out.forEach(doc => {
      if (!Array.isArray(doc.keywords)) return;
      const filtered = [];
      for (const rawKw of doc.keywords) {
        const k = String(rawKw || '').trim().toLowerCase();
        if (!k) continue;
        if (!seenKwOwner.has(k)) {
          seenKwOwner.set(k, doc.officialName);
          filtered.push(k);
        } else if (seenKwOwner.get(k) !== doc.officialName) {
          changed = true;
        }
      }
      doc.keywords = filtered;
    });

    return { docs: out, changed };
  }

  _normalizeDocEntry(d) {
    if (!d) return null;
    const officialName = cleanDocUpper(d.officialName || d.outputName || d.name || '');
    if (!officialName) return null;
    const shortCode = cleanDocUpper(d.shortCode || d.shortcut || d.code || '');
    const providedKws = Array.isArray(d.keywords)
      ? d.keywords.map(k => String(k || '').trim().toLowerCase()).filter(Boolean)
      : [];
    const keywords = Array.from(new Set(
      providedKws.length > 0 ? providedKws : generateKeywordsForDoc(officialName, shortCode)
    ));
    const aliases = Array.from(new Set(
      (Array.isArray(d.aliases) ? d.aliases : []).map(a => cleanDocUpper(a)).filter(a => a && a !== officialName)
    ));
    const badge = ['necessary', 'optional', 'na', ''].includes(d.badge) ? d.badge : '';
    return {
      id: d.id || `doc_${officialName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      officialName,
      shortCode,
      keywords,
      aliases,
      badge
    };
  }

  _migrateLegacyDocuments() {
    const base = DEFAULT_MASTER_DOCS.map(d => this._normalizeDocEntry(d));
    const byUpper = new Map();
    base.forEach(item => {
      byUpper.set(item.officialName, item);
      item.aliases.forEach(al => byUpper.set(al, item));
      if (item.shortCode) byUpper.set(item.shortCode, item);
    });

    // Preserve user custom Print Studio docs (doc_*)
    const printPool = readStorageJson('docmitra_print_doc_pool', []);
    if (Array.isArray(printPool)) {
      printPool.forEach(p => {
        if (!String(p?.id || '').startsWith('doc_')) return;
        const clean = cleanDocUpper(p?.outputName);
        if (!clean || byUpper.has(clean)) return;
        const added = this._normalizeDocEntry({
          id: p.id,
          officialName: clean,
          shortCode: p.shortcut || '',
          keywords: p.keywords || []
        });
        base.push(added);
        byUpper.set(added.officialName, added);
      });
    }

    // Preserve Bulk Renamer user-defined custom shortcuts
    const customShortcuts = readStorageJson('docmitra_custom_shortcuts', []);
    if (Array.isArray(customShortcuts)) {
      customShortcuts.forEach(cs => {
        const clean = cleanDocUpper(cs?.canonical || cs?.label || cs?.code);
        const code = cleanDocUpper(cs?.code);
        if (!clean) return;
        const existing = byUpper.get(clean) || (code ? byUpper.get(code) : null);
        if (existing) {
          const mergedKw = new Set([...existing.keywords, ...(Array.isArray(cs.keywords) ? cs.keywords.map(k => String(k).toLowerCase()) : [])]);
          existing.keywords = Array.from(mergedKw);
        } else {
          const added = this._normalizeDocEntry({
            officialName: clean,
            shortCode: code,
            keywords: cs.keywords || []
          });
          base.push(added);
          byUpper.set(added.officialName, added);
        }
      });
    }

    return base;
  }

  _migrateLegacyPresets() {
    const out = {
      [DEFAULT_MASTER_PRESET_NAME]: [...DEFAULT_MASTER_PRESETS[DEFAULT_MASTER_PRESET_NAME]],
      [EXTRA_MASTER_PRESET_NAME]: [...DEFAULT_MASTER_PRESETS[EXTRA_MASTER_PRESET_NAME]]
    };

    const mergeSource = (obj, extractTitle) => {
      if (!obj || typeof obj !== 'object') return;
      Object.entries(obj).forEach(([rawKey, rawList]) => {
        const key = cleanDocUpper(rawKey);
        if (!key || !Array.isArray(rawList) || rawList.length === 0) return;
        if (LEGACY_CLUTTER_PRESETS.has(key) || key === DEFAULT_MASTER_PRESET_NAME || key === EXTRA_MASTER_PRESET_NAME) return;
        const mapped = Array.from(new Set(rawList.map(x => this._resolveDocFromList(extractTitle(x))).filter(Boolean)));
        if (mapped.length > 0 && !out[key]) {
          out[key] = mapped;
        }
      });
    };

    mergeSource(readStorageJson('docmitra_docreg_presets', null), x => x);
    mergeSource(readStorageJson('docmitra_print_presets', null), x => x);
    mergeSource(readStorageJson('docmitra_rename_presets', null), x => (typeof x === 'string' ? x : (x?.name || '')));
    return out;
  }

  // =========================================================================
  // DOCUMENT POOL CRUD & RESOLUTION
  // =========================================================================

  getDocuments() {
    this.init();
    return this.docs.map(d => ({ ...d, keywords: [...d.keywords], aliases: [...d.aliases] }));
  }

  _resolveDocFromList(input) {
    const clean = cleanDocUpper(input);
    if (!clean) return '';
    for (const d of this.docs) {
      if (d.officialName === clean) return d.officialName;
      if (d.shortCode && d.shortCode === clean) return d.officialName;
      if (d.aliases.includes(clean)) return d.officialName;
    }
    return clean;
  }

  resolveCanonicalDocName(input) {
    this.init();
    return this._resolveDocFromList(input);
  }

  _hasStandardMismatch(cleanUpper, candidateUpper) {
    const numMatchA = cleanUpper.match(/\b(10|11|12)(?:TH)?\b/);
    const numMatchB = candidateUpper.match(/\b(10|11|12)(?:TH)?\b/);
    if (numMatchA && numMatchB && numMatchA[1] !== numMatchB[1]) return true;
    const yrMatchA = cleanUpper.match(/\b([1-4])(?:ST|ND|RD|TH)?\s*YEAR\b/);
    const yrMatchB = candidateUpper.match(/\b([1-4])(?:ST|ND|RD|TH)?\s*YEAR\b/);
    if (yrMatchA && yrMatchB && yrMatchA[1] !== yrMatchB[1]) return true;
    return false;
  }

  _resolveByDocKeywords(cleanUpper, docsList = this.docs) {
    const clean = cleanDocUpper(cleanUpper);
    if (!clean || !Array.isArray(docsList) || docsList.length === 0) return '';

    const candidates = [];
    docsList.forEach(d => {
      if (!d || !d.officialName) return;
      const phrases = [
        d.officialName,
        d.shortCode,
        ...(Array.isArray(d.aliases) ? d.aliases : []),
        ...(Array.isArray(d.keywords) ? d.keywords : [])
      ];
      phrases.forEach(rawKw => {
        const kwUp = cleanDocUpper(rawKw);
        if (!kwUp || kwUp.length < 2) return;
        if (GENERIC_AUTO_KW_BLOCKLIST.has(kwUp.toLowerCase())) return;
        candidates.push({ officialName: d.officialName, kwUp });
      });
    });

    candidates.sort((a, b) => b.kwUp.length - a.kwUp.length);
    for (const c of candidates) {
      if (this._hasStandardMismatch(clean, c.officialName)) continue;
      if (this._hasStandardMismatch(clean, c.kwUp)) continue;
      const re = new RegExp(`(?:^|\\b)${escapeRegExpSafe(c.kwUp)}(?:$|\\b)`, 'i');
      if (re.test(clean)) {
        return c.officialName;
      }
    }
    return '';
  }

  _healPollutedDocs(docs = [], studentTokens = new Set()) {
    const defaultIds = new Set(DEFAULT_MASTER_DOCS.map(d => d.id));
    const list = Array.isArray(docs) ? docs : [];
    const cleanPool = list.filter(d => {
      if (!d || !d.officialName) return false;
      if (defaultIds.has(d.id)) return true;
      const words = cleanDocUpper(d.officialName).split(' ').filter(Boolean);
      return !words.some(w => studentTokens && studentTokens.has(w));
    });

    const renameMap = new Map();
    const out = [];
    const seenNames = new Set();
    let changed = false;

    // Preserve canonical/clean docs first so polluted duplicates always merge into canonical ones
    list.forEach(d => {
      if (!d || !d.officialName) return;
      if (defaultIds.has(d.id)) {
        if (!seenNames.has(d.officialName)) {
          seenNames.add(d.officialName);
          out.push(d);
        }
        return;
      }

      const words = cleanDocUpper(d.officialName).split(' ').filter(Boolean);
      const hasStudentToken = Boolean(studentTokens && words.some(w => studentTokens.has(w)));
      const kwMatch = this._resolveByDocKeywords(sanitizeDocBaseString(d.officialName), cleanPool);

      if (!hasStudentToken && !kwMatch) {
        if (!seenNames.has(d.officialName)) {
          seenNames.add(d.officialName);
          out.push(d);
        } else {
          changed = true;
        }
        return;
      }

      changed = true;
      if (kwMatch && kwMatch !== d.officialName) {
        renameMap.set(d.officialName, kwMatch);
        return;
      }

      const stripped = stripStudentTokensFromDocTitle(d.officialName, studentTokens);
      const finalTitle = this._resolveByDocKeywords(stripped, cleanPool) || stripped;
      if (finalTitle && finalTitle !== d.officialName) {
        renameMap.set(d.officialName, finalTitle);
        if (!seenNames.has(finalTitle)) {
          seenNames.add(finalTitle);
          out.push(this._normalizeDocEntry({
            ...d,
            officialName: finalTitle,
            keywords: generateKeywordsForDoc(finalTitle, d.shortCode)
          }));
        }
      } else if (!seenNames.has(d.officialName)) {
        seenNames.add(d.officialName);
        out.push(d);
      }
    });

    return { docs: out, renameMap, changed };
  }

  resolveDocTitleForPreset(rawInput, extraStudentTokens = null) {
    if (!this._initialized) this.init();
    const clean = sanitizeDocBaseString(rawInput);
    if (!clean) return '';

    const exact = this._resolveDocFromList(clean);
    if (exact !== clean) return exact;
    if (this.docs.some(d => d.officialName === exact)) return exact;

    const mergedTokens = collectStudentTokens({ students: this.students });
    if (extraStudentTokens) {
      if (extraStudentTokens instanceof Set) {
        extraStudentTokens.forEach(t => mergedTokens.add(cleanDocUpper(t)));
      } else if (Array.isArray(extraStudentTokens)) {
        extraStudentTokens.forEach(t => mergedTokens.add(cleanDocUpper(t)));
      }
    }

    const kwMatch = this._resolveByDocKeywords(clean, this.docs);
    if (kwMatch) return kwMatch;

    const stripped = stripStudentTokensFromDocTitle(clean, mergedTokens);
    if (stripped && stripped !== clean) {
      const strippedExact = this._resolveDocFromList(stripped);
      if (strippedExact !== stripped || this.docs.some(d => d.officialName === strippedExact)) {
        return strippedExact;
      }
      const strippedKwMatch = this._resolveByDocKeywords(stripped, this.docs);
      if (strippedKwMatch) return strippedKwMatch;
      return stripped;
    }

    return clean;
  }

  getDocumentBadgeMap() {
    this.init();
    const map = {};
    this.docs.forEach(d => {
      if (d.badge) map[d.officialName] = d.badge;
    });
    return map;
  }

  getOwnedKeywordsSet(excludeDocId = '') {
    this.init();
    const owned = new Set();
    for (const d of this.docs) {
      if (excludeDocId && d.id === excludeDocId) continue;
      if (d.officialName) owned.add(d.officialName.toLowerCase());
      if (d.shortCode) owned.add(d.shortCode.toLowerCase());
      (d.keywords || []).forEach(k => {
        const clean = String(k || '').trim().toLowerCase();
        if (clean) owned.add(clean);
      });
      (d.aliases || []).forEach(al => {
        const clean = String(al || '').trim().toLowerCase();
        if (clean) owned.add(clean);
      });
    }
    return owned;
  }

  generateUniqueKeywordsForDoc(officialName, shortCode = '', excludeDocId = '') {
    const owned = this.getOwnedKeywordsSet(excludeDocId);
    return generateKeywordsForDoc(officialName, shortCode, owned);
  }

  validateDocumentInput({ id = '', oldName = '', officialName = '', shortCode = '', keywords = [], aliases = [], mode = 'edit' } = {}) {
    this.init();
    const cleanName = cleanDocUpper(officialName);
    const cleanCode = cleanDocUpper(shortCode);
    const cleanOld = cleanDocUpper(oldName);
    const cleanKws = Array.from(new Set(
      (Array.isArray(keywords) ? keywords : String(keywords || '').split(','))
        .map(k => String(k || '').trim().toLowerCase())
        .filter(Boolean)
    ));
    const cleanAliases = Array.from(new Set(
      (Array.isArray(aliases) ? aliases : String(aliases || '').split(','))
        .map(a => cleanDocUpper(a))
        .filter(a => a && a !== cleanName)
    ));

    let excludeDocId = '';
    if (mode !== 'add') {
      const existing = (id ? this.docs.find(d => d.id === id) : null)
        || (cleanOld ? this.docs.find(d => d.officialName === cleanOld || d.aliases.includes(cleanOld)) : null);
      if (existing) excludeDocId = existing.id;
    }

    let nameConflict = null;
    let codeConflict = null;
    const keywordConflicts = [];
    const aliasConflicts = [];
    const seenConflictKws = new Set();

    for (const d of this.docs) {
      if (excludeDocId && d.id === excludeDocId) continue;

      if (!nameConflict && cleanName) {
        if (d.officialName === cleanName || d.aliases.includes(cleanName)) {
          nameConflict = {
            docId: d.id,
            docName: d.officialName,
            shortCode: d.shortCode || '',
            reason: d.officialName === cleanName ? 'officialName' : 'alias'
          };
        }
      }

      if (!codeConflict && cleanCode && d.shortCode === cleanCode) {
        codeConflict = {
          docId: d.id,
          code: cleanCode,
          docName: d.officialName
        };
      }

      for (const al of cleanAliases) {
        if (d.officialName === al || d.aliases.includes(al)) {
          aliasConflicts.push({ alias: al, docName: d.officialName });
        }
      }

      const docOwnedSet = new Set([
        ...(d.keywords || []).map(k => String(k || '').trim().toLowerCase()),
        ...(d.shortCode ? [d.shortCode.toLowerCase()] : []),
        ...(d.officialName ? [d.officialName.toLowerCase()] : []),
        ...(d.aliases || []).map(a => a.toLowerCase())
      ]);

      for (const kw of cleanKws) {
        if (seenConflictKws.has(kw)) continue;
        if (docOwnedSet.has(kw)) {
          seenConflictKws.add(kw);
          keywordConflicts.push({ keyword: kw, docId: d.id, docName: d.officialName });
        }
      }
    }

    const valid = Boolean(cleanName) && !nameConflict && !codeConflict && keywordConflicts.length === 0 && aliasConflicts.length === 0;
    return { valid, nameConflict, codeConflict, keywordConflicts, aliasConflicts };
  }

  upsertDocument({ id = '', officialName, oldName = '', shortCode = '', keywords = [], aliases = [], badge = undefined, mode = undefined, rejectDuplicate = false }) {
    this.init();
    const cleanName = cleanDocUpper(officialName);
    if (!cleanName) return null;

    const cleanOld = cleanDocUpper(oldName);
    const effectiveMode = mode || ((id || cleanOld) ? 'edit' : 'add');

    if (rejectDuplicate) {
      const validation = this.validateDocumentInput({
        id,
        oldName: cleanOld,
        officialName: cleanName,
        shortCode,
        keywords,
        aliases,
        mode: effectiveMode
      });
      if (!validation.valid) {
        return { error: 'validation-failed', validation };
      }
    }

    let idx = -1;
    if (id) idx = this.docs.findIndex(d => d.id === id);
    if (idx === -1 && cleanOld) idx = this.docs.findIndex(d => d.officialName === cleanOld || d.aliases.includes(cleanOld));
    if (idx === -1 && effectiveMode !== 'add') idx = this.docs.findIndex(d => d.officialName === cleanName || d.aliases.includes(cleanName));

    const prevName = idx !== -1 ? this.docs[idx].officialName : (cleanOld || cleanName);
    const mergedAliases = new Set([
      ...(idx !== -1 ? this.docs[idx].aliases : []),
      ...(Array.isArray(aliases) ? aliases.map(cleanDocUpper) : []),
      ...(prevName && prevName !== cleanName ? [prevName] : [])
    ]);
    mergedAliases.delete(cleanName);

    const existingEntry = idx !== -1 ? this.docs[idx] : {};
    const next = this._normalizeDocEntry({
      id: existingEntry.id || id,
      officialName: cleanName,
      shortCode: shortCode !== undefined ? shortCode : existingEntry.shortCode,
      keywords: Array.isArray(keywords) && keywords.length > 0 ? keywords : (existingEntry.keywords || []),
      aliases: Array.from(mergedAliases),
      badge: badge !== undefined ? badge : (existingEntry.badge || '')
    });

    if (idx !== -1) {
      this.docs[idx] = next;
    } else {
      this.docs.push(next);
    }

    // Cascade name changes cleanly into ALL Presets & Print Set exclusions
    if (prevName && prevName !== cleanName) {
      this._cascadeDocRename(prevName, cleanName);
    }

    this._persistDocsAndMirror();
    this._emitChange('docs', { doc: next, prevName });
    return next;
  }

  _clone(val) {
    if (val === undefined || val === null) return val;
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_) {
      return val;
    }
  }

  _newBinId(prefix = 'mbin') {
    return (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  _readMasterBin() {
    const raw = readStorageJson(MASTER_STORAGE_KEYS.MASTER_RECYCLE_BIN, []);
    return Array.isArray(raw) ? raw : [];
  }

  _writeMasterBin(items) {
    const clean = Array.isArray(items) ? items.slice(0, 250) : [];
    writeStorageJson(MASTER_STORAGE_KEYS.MASTER_RECYCLE_BIN, clean);
    return clean;
  }

  _pushMasterBinEntry(entry) {
    const bin = this._readMasterBin();
    const binId = entry.binId || this._newBinId('mbin');
    const wrapped = {
      ...entry,
      binId,
      deletedAt: entry.deletedAt || new Date().toISOString()
    };
    bin.unshift(wrapped);
    this._writeMasterBin(bin);
    this._lastDeletedBinId = binId;
    return binId;
  }

  deleteDocument(idOrName, opts = {}) {
    this.init();
    const target = cleanDocUpper(idOrName);
    const idx = this.docs.findIndex(d => d.id === idOrName || d.officialName === target);
    if (idx === -1) return { deleted: false, officialName: target, removedFromPresets: [], unlinkedRules: [], binId: '' };

    const removedDoc = this.docs[idx];
    const matchNames = new Set([removedDoc.officialName, ...(removedDoc.aliases || [])].map(cleanDocUpper));
    this.docs.splice(idx, 1);

    // 1. Cascade delete from ALL Presets (recording exact positions for Full Cascade Restore)
    const removedFromPresets = [];
    const cascadePresets = [];
    Object.keys(this.presets).forEach(pKey => {
      const list = this.presets[pKey];
      if (!Array.isArray(list)) return;
      const hitEntries = [];
      const filtered = [];
      list.forEach((title, docIdx) => {
        if (matchNames.has(cleanDocUpper(title))) {
          hitEntries.push({ index: docIdx, title });
        } else {
          filtered.push(title);
        }
      });
      if (hitEntries.length > 0) {
        this.presets[pKey] = filtered;
        removedFromPresets.push(pKey);
        cascadePresets.push({ presetName: pKey, entries: hitEntries });
      }
    });
    if (removedFromPresets.length > 0) {
      this._persistPresetsAndMirror();
    }

    // 2. Cascade delete from Print Studio Set Exclusions
    const cascadeSetConfigs = [];
    const setCfg = readStorageJson('docmitra_print_set_configs', null);
    if (setCfg && typeof setCfg === 'object') {
      let setChanged = false;
      Object.entries(setCfg).forEach(([pKey, cfg]) => {
        (cfg?.sets || []).forEach((s, sIdx) => {
          if (Array.isArray(s.excludedDocs)) {
            const removedEx = [];
            const nextEx = s.excludedDocs.filter(ex => {
              if (matchNames.has(cleanDocUpper(ex))) {
                removedEx.push(ex);
                return false;
              }
              return true;
            });
            if (removedEx.length > 0) {
              s.excludedDocs = nextEx;
              setChanged = true;
              cascadeSetConfigs.push({ presetName: pKey, setIdx: sIdx, titles: removedEx });
            }
          }
        });
      });
      if (setChanged) writeStorageJson('docmitra_print_set_configs', setCfg);
    }

    // 2B. Cascade delete from Named Print Sets
    const cascadeNamedPrintSets = [];
    if (Array.isArray(this.namedPrintSets) && this.namedPrintSets.length > 0) {
      let nsChanged = false;
      this.namedPrintSets.forEach(ns => {
        (ns.sets || []).forEach((s, sIdx) => {
          if (Array.isArray(s.excludedDocs)) {
            const removedEx = [];
            const nextEx = s.excludedDocs.filter(ex => {
              if (matchNames.has(cleanDocUpper(ex))) {
                removedEx.push(ex);
                return false;
              }
              return true;
            });
            if (removedEx.length > 0) {
              s.excludedDocs = nextEx;
              nsChanged = true;
              cascadeNamedPrintSets.push({ setId: ns.id, setIdx: sIdx, titles: removedEx });
            }
          }
        });
      });
      if (nsChanged) writeStorageJson(MASTER_STORAGE_KEYS.NAMED_PRINT_SETS, this.namedPrintSets);
    }

    // 3. Cascade unlink any broken Document Linking rules (keeping exact rule objects for restore)
    const unlinkedRules = [];
    const cascadeLinks = [];
    const nextLinks = [];
    (this.linkedRules || []).forEach(rule => {
      const hits = matchNames.has(cleanDocUpper(rule.part1))
        || matchNames.has(cleanDocUpper(rule.part2))
        || matchNames.has(cleanDocUpper(rule.combined));
      if (hits) {
        unlinkedRules.push(`${rule.part1} + ${rule.part2} -> ${rule.combined}`);
        cascadeLinks.push(this._clone(rule));
      } else {
        nextLinks.push(rule);
      }
    });
    if (unlinkedRules.length > 0) {
      this.linkedRules = nextLinks;
      this._persistLinkedRulesAndMirror();
    }

    let binId = '';
    if (!opts?.skipRecycleBin) {
      const summaryParts = [];
      if (removedFromPresets.length > 0) summaryParts.push(`${removedFromPresets.length} Preset(s)`);
      if (cascadeLinks.length > 0) summaryParts.push(`${cascadeLinks.length} Link(s)`);
      binId = this._pushMasterBinEntry({
        type: 'document',
        title: removedDoc.officialName,
        subtitle: [removedDoc.shortCode || 'NO CODE', removedDoc.badge ? removedDoc.badge.toUpperCase() : ''].filter(Boolean).join(' • '),
        cascadeSummary: summaryParts.join(' • '),
        docData: this._clone(removedDoc),
        cascadePresets,
        cascadeSetConfigs,
        cascadeNamedPrintSets,
        cascadeLinks
      });
    }

    this._persistDocsAndMirror();
    this._emitChange('all', { deletedDoc: removedDoc.officialName, removedFromPresets, unlinkedRules, binId });
    return { deleted: true, officialName: removedDoc.officialName, removedFromPresets, unlinkedRules, binId };
  }

  _cascadeDocRename(oldName, newName) {
    const oldUp = cleanDocUpper(oldName);
    const newUp = cleanDocUpper(newName);
    if (!oldUp || !newUp || oldUp === newUp) return;

    let presetsChanged = false;
    Object.keys(this.presets).forEach(pKey => {
      const list = this.presets[pKey];
      if (!Array.isArray(list)) return;
      const updated = list.map(title => (cleanDocUpper(title) === oldUp ? newUp : title));
      if (JSON.stringify(updated) !== JSON.stringify(list)) {
        this.presets[pKey] = Array.from(new Set(updated));
        presetsChanged = true;
      }
    });
    if (presetsChanged) {
      this._persistPresetsAndMirror();
    }

    // Update Print Studio Set Exclusions without breaking existing Set splits
    const setCfg = readStorageJson('docmitra_print_set_configs', null);
    if (setCfg && typeof setCfg === 'object') {
      let changed = false;
      Object.values(setCfg).forEach(cfg => {
        (cfg?.sets || []).forEach(s => {
          if (Array.isArray(s.excludedDocs)) {
            const nextEx = s.excludedDocs.map(ex => (cleanDocUpper(ex) === oldUp ? newUp : ex));
            if (JSON.stringify(nextEx) !== JSON.stringify(s.excludedDocs)) {
              s.excludedDocs = Array.from(new Set(nextEx));
              changed = true;
            }
          }
        });
      });
      if (changed) writeStorageJson('docmitra_print_set_configs', setCfg);
    }

    // Cascade doc rename cleanly into Named Print Sets
    if (Array.isArray(this.namedPrintSets) && this.namedPrintSets.length > 0) {
      let nsChanged = false;
      this.namedPrintSets.forEach(ns => {
        (ns.sets || []).forEach(s => {
          if (Array.isArray(s.excludedDocs)) {
            const nextEx = s.excludedDocs.map(ex => (cleanDocUpper(ex) === oldUp ? newUp : ex));
            if (JSON.stringify(nextEx) !== JSON.stringify(s.excludedDocs)) {
              s.excludedDocs = Array.from(new Set(nextEx));
              nsChanged = true;
            }
          }
        });
      });
      if (nsChanged) writeStorageJson(MASTER_STORAGE_KEYS.NAMED_PRINT_SETS, this.namedPrintSets);
    }

    // Cascade doc rename cleanly into Unified Document Linking rules
    let linksChanged = false;
    this.linkedRules = (this.linkedRules || []).map(rule => {
      const next = { ...rule };
      if (cleanDocUpper(next.part1) === oldUp) { next.part1 = newUp; linksChanged = true; }
      if (cleanDocUpper(next.part2) === oldUp) { next.part2 = newUp; linksChanged = true; }
      if (cleanDocUpper(next.combined) === oldUp) { next.combined = newUp; linksChanged = true; }
      return next;
    });
    if (linksChanged) {
      this._persistLinkedRulesAndMirror();
    }
  }

  _persistDocsAndMirror() {
    writeStorageJson(MASTER_STORAGE_KEYS.DOCS, this.docs);

    // Mirror to Print Studio DOC_POOL
    const printPool = this.docs.map(d => ({
      id: d.id,
      outputName: d.officialName,
      shortcut: d.shortCode,
      keywords: [...d.keywords]
    }));
    writeStorageJson('docmitra_print_doc_pool', printPool);

    // Mirror to Document Register Badges & Pool
    const docRegSettings = readStorageJson('docmitra_docreg_settings', null);
    if (docRegSettings && typeof docRegSettings === 'object') {
      docRegSettings.documentBadges = this.getDocumentBadgeMap();
      docRegSettings.masterDocsPool = this.docs.map(d => d.officialName);
      writeStorageJson('docmitra_docreg_settings', docRegSettings);
    }
  }

  // =========================================================================
  // UNIFIED PRESETS CRUD (Isolated from Print Set Sub-Rules)
  // =========================================================================

  getPresetsMap() {
    this.init();
    const copy = {};
    Object.entries(this.presets).forEach(([k, v]) => {
      copy[k] = [...v];
    });
    return copy;
  }

  getActivePresetName() {
    this.init();
    return this.activePreset;
  }

  setActivePreset(presetName) {
    this.init();
    let clean = cleanDocUpper(presetName);
    if (clean === 'ADMISSION STANDARD' && !this.presets[clean] && this.presets[DEFAULT_MASTER_PRESET_NAME]) {
      clean = DEFAULT_MASTER_PRESET_NAME;
    }
    if (!clean || !this.presets[clean]) return false;
    this.activePreset = clean;
    writeStorageStr(MASTER_STORAGE_KEYS.ACTIVE_PRESET, clean);
    writeStorageStr('docmitra_print_active_preset', clean);
    writeStorageStr('docmitra_docreg_active_preset', clean);
    writeStorageStr('docmitra_active_preset', clean);
    this._emitChange('presets', { activePreset: clean });
    return true;
  }

  upsertPreset(presetName, docNames = [], makeActive = false) {
    this.init();
    const clean = cleanDocUpper(presetName);
    if (!clean) return false;
    const rawInputs = (Array.isArray(docNames) ? docNames : [])
      .map(d => (typeof d === 'string' ? d : (d?.name || d?.officialName || '')))
      .filter(Boolean);
    const batchStudentTokens = collectStudentTokens({
      students: this.students,
      batchStrings: rawInputs
    });
    const normalizedDocs = Array.from(new Set(
      rawInputs
        .map(d => this.resolveDocTitleForPreset(d, batchStudentTokens))
        .filter(Boolean)
    ));
    // Auto-register any clean unknown doc into Master Pool (never polluted student names)
    let docsAdded = false;
    normalizedDocs.forEach(docTitle => {
      if (!this.docs.some(d => d.officialName === docTitle)) {
        this.docs.push(this._normalizeDocEntry({ officialName: docTitle }));
        docsAdded = true;
      }
    });
    if (docsAdded) this._persistDocsAndMirror();

    this.presets[clean] = normalizedDocs;
    if (makeActive) this.activePreset = clean;
    this._persistPresetsAndMirror();
    this._emitChange('presets', { presetName: clean });
    return true;
  }

  renamePreset(oldName, newName) {
    this.init();
    const oldUp = cleanDocUpper(oldName);
    const newUp = cleanDocUpper(newName);
    if (!oldUp || !newUp || !this.presets[oldUp] || (oldUp !== newUp && this.presets[newUp])) return false;
    if (oldUp === newUp) return true;
    const next = {};
    Object.entries(this.presets).forEach(([k, v]) => {
      next[k === oldUp ? newUp : k] = v;
    });
    this.presets = next;
    if (this.activePreset === oldUp) this.activePreset = newUp;

    // Migrate Print Set sub-rule key safely
    const setCfg = readStorageJson('docmitra_print_set_configs', null);
    if (setCfg && setCfg[oldUp]) {
      setCfg[newUp] = setCfg[oldUp];
      delete setCfg[oldUp];
      writeStorageJson('docmitra_print_set_configs', setCfg);
    }

    // Migrate Named Print Sets referencing renamed preset
    if (Array.isArray(this.namedPrintSets) && this.namedPrintSets.length > 0) {
      let nsChanged = false;
      this.namedPrintSets.forEach(ns => {
        if (ns.basePreset === oldUp) {
          ns.basePreset = newUp;
          nsChanged = true;
        }
      });
      if (nsChanged) writeStorageJson(MASTER_STORAGE_KEYS.NAMED_PRINT_SETS, this.namedPrintSets);
    }

    this._persistPresetsAndMirror();
    this._emitChange('presets', { oldName: oldUp, newName: newUp });
    return true;
  }

  deletePreset(presetName, opts = {}) {
    this.init();
    const clean = cleanDocUpper(presetName);
    if (!clean || !this.presets[clean] || Object.keys(this.presets).length <= 1) return false;
    const presetDocs = [...this.presets[clean]];
    const wasActive = this.activePreset === clean;
    delete this.presets[clean];
    if (wasActive) {
      this.activePreset = Object.keys(this.presets)[0] || DEFAULT_MASTER_PRESET_NAME;
    }

    // Clean up orphaned Print Set sub-rules for deleted preset
    const setCfg = readStorageJson('docmitra_print_set_configs', null);
    const setConfigSnapshot = (setCfg && setCfg[clean]) ? this._clone(setCfg[clean]) : null;
    if (setCfg && setCfg[clean]) {
      delete setCfg[clean];
      writeStorageJson('docmitra_print_set_configs', setCfg);
    }

    // Remove Named Print Sets bound to deleted preset
    const linkedNamedPrintSets = [];
    if (Array.isArray(this.namedPrintSets) && this.namedPrintSets.length > 0) {
      const remaining = [];
      this.namedPrintSets.forEach(ns => {
        if (ns.basePreset === clean) {
          linkedNamedPrintSets.push(this._clone(ns));
        } else {
          remaining.push(ns);
        }
      });
      if (linkedNamedPrintSets.length > 0) {
        this.namedPrintSets = remaining;
        writeStorageJson(MASTER_STORAGE_KEYS.NAMED_PRINT_SETS, this.namedPrintSets);
      }
    }

    let binId = '';
    if (!opts?.skipRecycleBin) {
      binId = this._pushMasterBinEntry({
        type: 'preset',
        title: clean,
        subtitle: `${presetDocs.length} Docs`,
        cascadeSummary: linkedNamedPrintSets.length > 0 ? `${linkedNamedPrintSets.length} Print Set(s)` : '',
        presetName: clean,
        presetDocs,
        setConfigSnapshot,
        linkedNamedPrintSets,
        wasActive
      });
    }

    this._persistPresetsAndMirror();
    this._emitChange('presets', { deleted: clean, binId });
    return true;
  }

  batchUpsertPresets(presetsMap = {}, activePreset = null) {
    this.init();
    if (!presetsMap || typeof presetsMap !== 'object') return false;
    let docsAdded = false;
    let changed = false;

    const allBatchStrings = [];
    Object.values(presetsMap).forEach(docNames => {
      if (Array.isArray(docNames)) {
        docNames.forEach(d => allBatchStrings.push(typeof d === 'string' ? d : (d?.name || d?.officialName || '')));
      }
    });
    const globalBatchTokens = collectStudentTokens({
      students: this.students,
      batchStrings: allBatchStrings
    });

    Object.entries(presetsMap).forEach(([rawName, docNames]) => {
      const clean = cleanDocUpper(rawName);
      if (!clean || !Array.isArray(docNames)) return;
      const rawInputs = docNames
        .map(d => (typeof d === 'string' ? d : (d?.name || d?.officialName || '')))
        .filter(Boolean);
      const localTokens = collectStudentTokens({
        students: this.students,
        batchStrings: rawInputs,
        extraTokens: Array.from(globalBatchTokens)
      });
      const normalizedDocs = Array.from(new Set(
        rawInputs
          .map(d => this.resolveDocTitleForPreset(d, localTokens))
          .filter(Boolean)
      ));
      normalizedDocs.forEach(docTitle => {
        if (!this.docs.some(d => d.officialName === docTitle)) {
          this.docs.push(this._normalizeDocEntry({ officialName: docTitle }));
          docsAdded = true;
        }
      });
      this.presets[clean] = normalizedDocs;
      changed = true;
    });

    if (activePreset) {
      const cleanAct = cleanDocUpper(activePreset);
      if (cleanAct && this.presets[cleanAct]) this.activePreset = cleanAct;
    }
    if (docsAdded) this._persistDocsAndMirror();
    if (changed) {
      this._persistPresetsAndMirror();
      this._emitChange('presets', { batchCount: Object.keys(presetsMap).length });
    }
    return changed;
  }

  _normalizeNamedPrintSet(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const cleanName = cleanDocUpper(raw.name);
    if (!cleanName) return null;
    const basePreset = cleanDocUpper(raw.basePreset || this.activePreset || DEFAULT_MASTER_PRESET_NAME) || DEFAULT_MASTER_PRESET_NAME;
    const safeCount = Math.max(1, Math.min(10, parseInt(raw.setCount, 10) || 1));
    const insertSeparator = raw.insertSeparator !== false;
    const rawSets = Array.isArray(raw.sets) ? raw.sets : [];
    const allExcluded = rawSets.flatMap(ex => (Array.isArray(ex?.excludedDocs) ? ex.excludedDocs : []));
    const exStudentTokens = collectStudentTokens({
      students: this.students,
      batchStrings: allExcluded
    });
    const sets = [];
    for (let i = 0; i < safeCount; i++) {
      const ex = rawSets[i] || {};
      const excludedDocs = Array.isArray(ex.excludedDocs)
        ? Array.from(new Set(
          ex.excludedDocs
            .map(d => this.resolveDocTitleForPreset(d, exStudentTokens))
            .filter(Boolean)
        ))
        : [];
      sets.push({ label: `Set ${i + 1}`, excludedDocs });
    }
    const id = String(raw.id || `pset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    return {
      id,
      name: cleanName,
      basePreset,
      setCount: safeCount,
      insertSeparator,
      sets,
      updatedAt: raw.updatedAt || new Date().toISOString()
    };
  }

  _persistNamedPrintSets() {
    writeStorageJson(MASTER_STORAGE_KEYS.NAMED_PRINT_SETS, this.namedPrintSets || []);
  }

  getNamedPrintSets() {
    this.init();
    return (this.namedPrintSets || []).map(ns => ({
      ...ns,
      sets: (ns.sets || []).map((s, idx) => ({
        label: `Set ${idx + 1}`,
        excludedDocs: [...(s.excludedDocs || [])]
      }))
    }));
  }

  getNamedPrintSetById(idOrName) {
    this.init();
    const target = String(idOrName || '').trim();
    const upper = cleanDocUpper(target);
    const found = (this.namedPrintSets || []).find(ns => ns.id === target || ns.name === upper);
    if (!found) return null;
    return {
      ...found,
      sets: (found.sets || []).map((s, idx) => ({
        label: `Set ${idx + 1}`,
        excludedDocs: [...(s.excludedDocs || [])]
      }))
    };
  }

  getNamedPrintSetsForPreset(presetName) {
    const pKey = cleanDocUpper(presetName || this.activePreset);
    return this.getNamedPrintSets().filter(ns => ns.basePreset === pKey);
  }

  upsertNamedPrintSet({ id = '', name, basePreset, setCount = 2, insertSeparator = true, sets = [] } = {}, emit = true) {
    this.init();
    const cleanName = cleanDocUpper(name);
    if (!cleanName) return null;
    const norm = this._normalizeNamedPrintSet({
      id: id || undefined,
      name: cleanName,
      basePreset: basePreset || this.activePreset || DEFAULT_MASTER_PRESET_NAME,
      setCount,
      insertSeparator,
      sets,
      updatedAt: new Date().toISOString()
    });
    if (!norm) return null;

    if (!Array.isArray(this.namedPrintSets)) this.namedPrintSets = [];
    const existingIdx = this.namedPrintSets.findIndex(ns => (id && ns.id === id) || ns.name === cleanName);
    if (existingIdx !== -1) {
      norm.id = this.namedPrintSets[existingIdx].id;
      this.namedPrintSets[existingIdx] = norm;
    } else {
      this.namedPrintSets.push(norm);
    }
    this._persistNamedPrintSets();
    if (emit) this._emitChange('printsets', { namedSetId: norm.id, name: norm.name, basePreset: norm.basePreset });
    return this.getNamedPrintSetById(norm.id);
  }

  renameNamedPrintSet(idOrName, newName, emit = true) {
    this.init();
    const cleanNew = cleanDocUpper(newName);
    if (!cleanNew) return false;
    const target = String(idOrName || '').trim();
    const upper = cleanDocUpper(target);
    const idx = (this.namedPrintSets || []).findIndex(ns => ns.id === target || ns.name === upper);
    if (idx === -1) return false;
    const conflict = this.namedPrintSets.some((ns, i) => i !== idx && ns.name === cleanNew);
    if (conflict) return false;
    this.namedPrintSets[idx].name = cleanNew;
    this.namedPrintSets[idx].updatedAt = new Date().toISOString();
    this._persistNamedPrintSets();
    if (emit) this._emitChange('printsets', { namedSetId: this.namedPrintSets[idx].id, name: cleanNew, renamed: true });
    return true;
  }

  deleteNamedPrintSet(idOrName, emit = true, opts = {}) {
    this.init();
    const target = String(idOrName || '').trim();
    const upper = cleanDocUpper(target);
    const idx = (this.namedPrintSets || []).findIndex(ns => ns.id === target || ns.name === upper);
    if (idx === -1) return false;

    const removed = this.namedPrintSets[idx];
    this.namedPrintSets.splice(idx, 1);

    let binId = '';
    if (!opts?.skipRecycleBin) {
      binId = this._pushMasterBinEntry({
        type: 'printset',
        title: removed.name,
        subtitle: `Base: ${removed.basePreset || 'ADMISSION'} • ${removed.setCount || 1} Set(s)`,
        cascadeSummary: '',
        namedSetData: this._clone(removed)
      });
    }

    this._persistNamedPrintSets();
    if (emit) this._emitChange('printsets', { deletedId: target, binId });
    return true;
  }

  getResolvedSetsForNamedPrintSet(idOrName) {
    this.init();
    const ns = this.getNamedPrintSetById(idOrName);
    if (!ns) return null;
    const baseDocs = [...(this.presets[ns.basePreset] || [])];
    const resolvedSets = ns.sets.slice(0, ns.setCount).map((s, idx) => {
      const excludedSet = new Set((s.excludedDocs || []).map(cleanDocUpper));
      const docs = baseDocs.filter(doc => !excludedSet.has(cleanDocUpper(doc)));
      return {
        label: `Set ${idx + 1}`,
        excludedDocs: Array.from(excludedSet),
        docs
      };
    });
    return { ...ns, baseDocs, resolvedSets };
  }

  getPresetPrintSetConfig(presetName) {
    this.init();
    const pKey = cleanDocUpper(presetName || this.activePreset);
    const allCfg = readStorageJson('docmitra_print_set_configs', {}) || {};
    const raw = allCfg[pKey];
    const safeCount = Math.max(1, Math.min(10, parseInt(raw?.setCount, 10) || 1));
    const insertSeparator = raw?.insertSeparator !== false;
    const rawSets = Array.isArray(raw?.sets) ? raw.sets : [];
    const sets = [];
    for (let i = 0; i < safeCount; i++) {
      const ex = rawSets[i] || {};
      const label = String(ex.label || `Set ${i + 1}`).trim() || `Set ${i + 1}`;
      const excludedDocs = Array.isArray(ex.excludedDocs)
        ? Array.from(new Set(ex.excludedDocs.map(cleanDocUpper).filter(Boolean)))
        : [];
      sets.push({ label, excludedDocs });
    }
    return { setCount: safeCount, insertSeparator, sets };
  }

  savePresetPrintSetConfig(presetName, config = {}, emit = true) {
    this.init();
    const pKey = cleanDocUpper(presetName || this.activePreset);
    if (!pKey) return null;
    const safeCount = Math.max(1, Math.min(10, parseInt(config?.setCount, 10) || 1));
    const insertSeparator = config?.insertSeparator !== false;
    const rawSets = Array.isArray(config?.sets) ? config.sets : [];
    const sets = [];
    for (let i = 0; i < safeCount; i++) {
      const ex = rawSets[i] || {};
      const label = String(ex.label || `Set ${i + 1}`).trim() || `Set ${i + 1}`;
      const excludedDocs = Array.isArray(ex.excludedDocs)
        ? Array.from(new Set(ex.excludedDocs.map(cleanDocUpper).filter(Boolean)))
        : [];
      sets.push({ label, excludedDocs });
    }
    const allCfg = readStorageJson('docmitra_print_set_configs', {}) || {};
    allCfg[pKey] = { setCount: safeCount, insertSeparator, sets };
    writeStorageJson('docmitra_print_set_configs', allCfg);
    if (emit) this._emitChange('presets', { presetName: pKey, printSetsUpdated: true });
    return allCfg[pKey];
  }

  renamePrintSetInPreset(presetName, setIdx, newLabel) {
    const pKey = cleanDocUpper(presetName || this.activePreset);
    const cleanLabel = String(newLabel || '').trim();
    if (!pKey || !cleanLabel) return false;
    const cfg = this.getPresetPrintSetConfig(pKey);
    if (setIdx < 0 || setIdx >= cfg.sets.length) return false;
    cfg.sets[setIdx].label = cleanLabel;
    this.savePresetPrintSetConfig(pKey, cfg, true);
    return true;
  }

  deletePrintSetFromPreset(presetName, setIdx) {
    const pKey = cleanDocUpper(presetName || this.activePreset);
    if (!pKey) return false;
    const cfg = this.getPresetPrintSetConfig(pKey);
    if (setIdx < 0 || setIdx >= cfg.sets.length) return false;
    if (cfg.sets.length <= 1) {
      return this.resetPresetPrintSets(pKey);
    }
    cfg.sets.splice(setIdx, 1);
    cfg.setCount = cfg.sets.length;
    this.savePresetPrintSetConfig(pKey, cfg, true);
    return true;
  }

  resetPresetPrintSets(presetName) {
    this.init();
    const pKey = cleanDocUpper(presetName || this.activePreset);
    if (!pKey) return false;
    const allCfg = readStorageJson('docmitra_print_set_configs', {}) || {};
    if (allCfg[pKey]) {
      delete allCfg[pKey];
      writeStorageJson('docmitra_print_set_configs', allCfg);
    }
    this._emitChange('presets', { presetName: pKey, printSetsReset: true });
    return true;
  }

  /**
   * Returns complete resolved Print Studio Set 1..N sequences for a Preset so Master Hub
   * can display exact docs per Set alongside the main Preset.
   */
  getPresetResolvedSets(presetName) {
    this.init();
    const pKey = cleanDocUpper(presetName || this.activePreset);
    const baseDocs = [...(this.presets[pKey] || [])];
    const allCfg = readStorageJson('docmitra_print_set_configs', {}) || {};
    const cfg = allCfg[pKey];
    if (!cfg || !Array.isArray(cfg.sets) || cfg.sets.length === 0) {
      return [{ label: 'Set 1 (Full)', excludedDocs: [], docs: baseDocs }];
    }
    const count = Math.max(1, Number(cfg.setCount || cfg.sets.length));
    return cfg.sets.slice(0, count).map((s, idx) => {
      const excludedSet = new Set((s.excludedDocs || []).map(cleanDocUpper));
      const docs = baseDocs.filter(doc => !excludedSet.has(cleanDocUpper(doc)));
      return {
        label: s.label || `Set ${idx + 1}`,
        excludedDocs: Array.from(excludedSet),
        docs
      };
    });
  }

  _persistPresetsAndMirror() {
    writeStorageJson(MASTER_STORAGE_KEYS.PRESETS, this.presets);
    writeStorageStr(MASTER_STORAGE_KEYS.ACTIVE_PRESET, this.activePreset);

    // Mirror cleanly to Document Register & Print Studio keys
    writeStorageJson('docmitra_docreg_presets', this.presets);
    writeStorageJson('docmitra_print_presets', this.presets);
    writeStorageStr('docmitra_print_active_preset', this.activePreset);
    writeStorageStr('docmitra_docreg_active_preset', this.activePreset);

    // Mirror cleanly to Bulk Renamer checklist objects ({ name, code })
    const docByTitle = new Map(this.docs.map(d => [d.officialName, d]));
    const renamerPresets = {};
    Object.entries(this.presets).forEach(([pName, list]) => {
      renamerPresets[pName] = list.map(title => {
        const doc = docByTitle.get(cleanDocUpper(title));
        return {
          name: title,
          code: doc?.shortCode || ''
        };
      });
    });
    writeStorageJson('docmitra_rename_presets', renamerPresets);
  }

  // =========================================================================
  // CENTRAL STUDENT DIRECTORY (Mirrored 2-way with Document Register)
  // =========================================================================

  getStudents() {
    this.init();
    const liveDocReg = readStorageJson('docmitra_docreg_students', null);
    if (Array.isArray(liveDocReg) && liveDocReg.length > 0 && this.students.length === 0) {
      this.students = liveDocReg;
      writeStorageJson(MASTER_STORAGE_KEYS.STUDENTS, this.students);
    }
    return this.students.map(s => ({ ...s, customFields: { ...(s.customFields || {}) } }));
  }

  setStudents(studentList = [], emit = true) {
    this.init();
    this.students = Array.isArray(studentList) ? JSON.parse(JSON.stringify(studentList)) : [];
    writeStorageJson(MASTER_STORAGE_KEYS.STUDENTS, this.students);
    writeStorageJson('docmitra_docreg_students', this.students);
    if (emit) this._emitChange('students');
  }

  getCustomColumns() {
    this.init();
    const hasStoredCustomKey = readStorageJson(MASTER_STORAGE_KEYS.CUSTOM_COLUMNS, null) !== null;
    if (!hasStoredCustomKey) {
      const docRegSettings = readStorageJson('docmitra_docreg_settings', null);
      if (Array.isArray(docRegSettings?.customColumns) && docRegSettings.customColumns.length > 0 && this.customColumns.length === 0) {
        this.customColumns = docRegSettings.customColumns;
      }
    }
    return this.customColumns.map(c => ({
      ...c,
      type: VALID_STUDENT_COL_TYPES.includes(c.type) ? c.type : 'text'
    }));
  }

  _persistColumnConfigAndMirror(emit = true) {
    writeStorageJson(MASTER_STORAGE_KEYS.STUDENT_COLUMN_CONFIG, this.studentColumnConfig);
    writeStorageJson(MASTER_STORAGE_KEYS.CUSTOM_COLUMNS, this.customColumns);

    const existingDocReg = readStorageJson('docmitra_docreg_settings', null);
    const docRegSettings = (existingDocReg && typeof existingDocReg === 'object') ? existingDocReg : {};
    const activeCustomKeys = new Set(this.customColumns.map(c => c.key));
    const staleCustomKeys = new Set();
    if (Array.isArray(existingDocReg?.customColumns)) {
      existingDocReg.customColumns.forEach(c => {
        if (c?.key && !activeCustomKeys.has(c.key)) staleCustomKeys.add(c.key);
      });
    }
    if (Array.isArray(existingDocReg?.enabledFields)) {
      existingDocReg.enabledFields.forEach(f => {
        if ((f?.isCustom || String(f?.key || '').startsWith('custom_')) && !activeCustomKeys.has(f.key)) {
          staleCustomKeys.add(f.key);
        }
      });
    }
    Object.keys(existingDocReg?.visibleReceiptFields || {}).forEach(k => {
      if (k.startsWith('custom_') && !activeCustomKeys.has(k)) staleCustomKeys.add(k);
    });
    Object.keys(existingDocReg?.labels || {}).forEach(k => {
      if (k.startsWith('custom_') && !activeCustomKeys.has(k)) staleCustomKeys.add(k);
    });

    docRegSettings.customColumns = JSON.parse(JSON.stringify(this.customColumns));
    docRegSettings.deletedBuiltInFields = [...(this.studentColumnConfig.deleted || [])];
    const nextColLabels = { ...(docRegSettings.fieldColumnLabels || {}) };
    const nextLabels = { ...(docRegSettings.labels || {}) };
    const nextCanvasEls = docRegSettings.canvasTemplate?.elements
      ? { ...docRegSettings.canvasTemplate.elements }
      : null;

    DEFAULT_BUILT_IN_STUDENT_COLUMNS.forEach(def => {
      const customLbl = this.studentColumnConfig.labels?.[def.key];
      const upperLbl = (customLbl || def.defaultLabel).toUpperCase();
      if (customLbl) {
        nextColLabels[def.key] = customLbl;
        nextLabels[def.key] = upperLbl;
        if (def.key === 'name') nextLabels.studentName = upperLbl;
      } else {
        delete nextColLabels[def.key];
        nextLabels[def.key] = upperLbl;
        if (def.key === 'name') nextLabels.studentName = upperLbl;
      }
      if (nextCanvasEls && nextCanvasEls[`field_${def.key}`]) {
        nextCanvasEls[`field_${def.key}`] = {
          ...nextCanvasEls[`field_${def.key}`],
          label: `{${upperLbl}}`
        };
      }
    });

    this.customColumns.forEach(cc => {
      const upperLbl = cleanDocUpper(cc.label);
      nextLabels[cc.key] = upperLbl;
      if (nextCanvasEls && nextCanvasEls[`field_${cc.key}`]) {
        nextCanvasEls[`field_${cc.key}`] = {
          ...nextCanvasEls[`field_${cc.key}`],
          label: `{${upperLbl}}`
        };
      }
    });

    staleCustomKeys.forEach(k => {
      delete nextLabels[k];
      if (docRegSettings.visibleReceiptFields && k in docRegSettings.visibleReceiptFields) {
        delete docRegSettings.visibleReceiptFields[k];
      }
      if (nextCanvasEls && `field_${k}` in nextCanvasEls) {
        delete nextCanvasEls[`field_${k}`];
      }
    });

    if (docRegSettings.studentFieldsArrangement) {
      const arr = { ...docRegSettings.studentFieldsArrangement };
      if (Array.isArray(arr.order)) {
        arr.order = arr.order.filter(k => !staleCustomKeys.has(k));
      }
      if (arr.lines && typeof arr.lines === 'object') {
        const nextArrLines = { ...arr.lines };
        staleCustomKeys.forEach(k => delete nextArrLines[k]);
        arr.lines = nextArrLines;
      }
      docRegSettings.studentFieldsArrangement = arr;
    }

    if (docRegSettings.visibleReceiptFields) {
      const deletedSet = new Set(docRegSettings.deletedBuiltInFields);
      deletedSet.forEach(k => {
        docRegSettings.visibleReceiptFields[k] = false;
      });
    }

    docRegSettings.fieldColumnLabels = nextColLabels;
    docRegSettings.labels = nextLabels;
    if (nextCanvasEls && docRegSettings.canvasTemplate) {
      docRegSettings.canvasTemplate = {
        ...docRegSettings.canvasTemplate,
        elements: nextCanvasEls
      };
    }

    if (Array.isArray(docRegSettings.enabledFields)) {
      const deletedSet = new Set(docRegSettings.deletedBuiltInFields);
      docRegSettings.enabledFields = docRegSettings.enabledFields
        .filter(f => !staleCustomKeys.has(f.key))
        .map(f => {
          const isDeleted = deletedSet.has(f.key);
          const renamed = nextColLabels[f.key];
          return {
            ...f,
            ...(renamed ? { label: renamed } : {}),
            ...(isDeleted ? { enabled: false } : {})
          };
        });
      this.customColumns.forEach(cc => {
        const match = docRegSettings.enabledFields.find(f => f.key === cc.key);
        if (match) {
          match.label = cc.label;
          match.type = cc.type || 'text';
          match.enabled = true;
        } else {
          docRegSettings.enabledFields.push({ key: cc.key, label: cc.label, type: cc.type || 'text', enabled: true, required: false, isCustom: true });
        }
      });
    }
    writeStorageJson('docmitra_docreg_settings', docRegSettings);
    if (emit) this._emitChange('students');
  }

  getStudentColumnConfig() {
    this.init();
    return {
      labels: { ...(this.studentColumnConfig?.labels || {}) },
      deleted: [...(this.studentColumnConfig?.deleted || [])].filter(k => k !== 'name' && k !== 'photo'),
      types: { ...(this.studentColumnConfig?.types || {}) }
    };
  }

  /**
   * Returns unified active + deleted columns schema for Master Hub Table, Add/Edit Modal & Excel Export/Import.
   */
  getStudentColumnsSchema() {
    this.init();
    const cfg = this.getStudentColumnConfig();
    const deletedSet = new Set(cfg.deleted);

    const activeBuiltIn = DEFAULT_BUILT_IN_STUDENT_COLUMNS
      .filter(col => !deletedSet.has(col.key))
      .map(col => ({
        ...col,
        kind: 'builtin',
        label: cfg.labels[col.key] || col.defaultLabel,
        type: (col.deleteLocked || col.key === 'year' || col.key === 'photo')
          ? col.type
          : (VALID_STUDENT_COL_TYPES.includes(cfg.types[col.key]) ? cfg.types[col.key] : col.type)
      }));

    const deletedBuiltIn = DEFAULT_BUILT_IN_STUDENT_COLUMNS
      .filter(col => deletedSet.has(col.key) && !col.deleteLocked)
      .map(col => ({
        ...col,
        kind: 'builtin',
        label: cfg.labels[col.key] || col.defaultLabel
      }));

    const activeCustom = this.getCustomColumns().map(col => ({
      ...col,
      kind: 'custom',
      deleteLocked: false,
      type: VALID_STUDENT_COL_TYPES.includes(col.type) ? col.type : 'text'
    }));

    return {
      activeBuiltIn,
      deletedBuiltIn,
      activeCustom,
      allActive: [...activeBuiltIn, ...activeCustom],
      fieldColumnLabels: cfg.labels,
      deletedBuiltInFields: cfg.deleted
    };
  }

  setCustomColumns(cols = [], emit = true) {
    this.init();
    this.customColumns = Array.isArray(cols)
      ? cols.map(c => ({ ...c, type: VALID_STUDENT_COL_TYPES.includes(c.type) ? c.type : 'text' }))
      : [];
    const activeKeys = new Set(this.customColumns.map(c => c.key));
    const bin = this._readMasterBin();
    const cleaned = bin.filter(b => !(b && b.type === 'column' && b.columnKind === 'custom' && activeKeys.has(b.columnKey)));
    if (cleaned.length !== bin.length) this._writeMasterBin(cleaned);
    this._persistColumnConfigAndMirror(emit);
  }

  addCustomColumn(label, type = 'text', emit = true) {
    this.init();
    // Backward compatibility if caller passes boolean emit as 2nd arg
    let colType = type;
    let shouldEmit = emit;
    if (typeof type === 'boolean') {
      shouldEmit = type;
      colType = 'text';
    }
    const cleanLabel = cleanDocUpper(label);
    if (!cleanLabel) return null;
    const cols = this.getCustomColumns();
    const builtInDuplicate = DEFAULT_BUILT_IN_STUDENT_COLUMNS.some(b =>
      cleanDocUpper(this.studentColumnConfig?.labels?.[b.key] || b.defaultLabel) === cleanLabel &&
      !(this.studentColumnConfig?.deleted || []).includes(b.key)
    );
    if (builtInDuplicate || cols.some(c => cleanDocUpper(c.label) === cleanLabel)) {
      return null;
    }
    const safeType = VALID_STUDENT_COL_TYPES.includes(colType) ? colType : 'text';
    const slug = cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || `col_${Date.now()}`;
    let uniqueKey = `custom_${slug}`;
    let n = 2;
    while (cols.some(c => c.key === uniqueKey)) {
      uniqueKey = `custom_${slug}_${n++}`;
    }
    const newCol = {
      id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      key: uniqueKey,
      label: cleanLabel,
      type: safeType
    };
    this.setCustomColumns([...cols, newCol], shouldEmit);
    return newCol;
  }

  renameStudentColumn(key, newLabel, newType = null, emit = true) {
    this.init();
    const cleanLabel = cleanDocUpper(newLabel);
    if (!key || !cleanLabel) return false;

    const customIdx = this.customColumns.findIndex(c => c.key === key || c.id === key);
    if (customIdx !== -1) {
      const next = [...this.customColumns];
      const cur = next[customIdx];
      next[customIdx] = {
        ...cur,
        label: cleanLabel,
        type: VALID_STUDENT_COL_TYPES.includes(newType) ? newType : (cur.type || 'text')
      };
      this.customColumns = next;
      this._persistColumnConfigAndMirror(emit);
      return true;
    }

    const builtIn = DEFAULT_BUILT_IN_STUDENT_COLUMNS.find(b => b.key === key);
    if (!builtIn) return false;

    this.studentColumnConfig.labels = { ...(this.studentColumnConfig.labels || {}), [key]: cleanLabel };
    if (VALID_STUDENT_COL_TYPES.includes(newType) && !builtIn.deleteLocked && key !== 'year' && key !== 'photo') {
      this.studentColumnConfig.types = { ...(this.studentColumnConfig.types || {}), [key]: newType };
    }
    this._persistColumnConfigAndMirror(emit);
    return true;
  }

  _removeColumnFromRecycleBin(columnKey, columnKind = null) {
    if (!columnKey && !columnKind) return;
    const bin = this._readMasterBin();
    const filtered = bin.filter(b => {
      if (!b || b.type !== 'column') return true;
      if (columnKey && b.columnKey === columnKey) return false;
      if (!columnKey && columnKind && b.columnKind === columnKind) return false;
      return true;
    });
    if (filtered.length !== bin.length) {
      this._writeMasterBin(filtered);
    }
  }

  deleteStudentColumn(key, emit = true) {
    this.init();
    if (!key || key === 'name' || key === 'photo') return false;

    const prevCustom = this.customColumns.find(c => c.key === key || c.id === key);
    if (prevCustom) {
      this.customColumns = this.customColumns.filter(c => c.key !== key && c.id !== key);
      this._removeColumnFromRecycleBin(prevCustom.key);
      const binId = this._pushMasterBinEntry({
        type: 'column',
        title: cleanDocUpper(prevCustom.label || prevCustom.key),
        subtitle: `Custom Column • ${prevCustom.type || 'text'}`,
        cascadeSummary: 'Student List, Form, Excel & DocReg Receipt',
        columnKind: 'custom',
        columnKey: prevCustom.key,
        columnData: { ...prevCustom }
      });
      this._persistColumnConfigAndMirror(emit);
      return { kind: 'custom', column: { ...prevCustom }, binId };
    }

    const builtIn = DEFAULT_BUILT_IN_STUDENT_COLUMNS.find(b => b.key === key);
    if (!builtIn || builtIn.deleteLocked) return false;

    const deleted = new Set(this.studentColumnConfig.deleted || []);
    if (deleted.has(key)) return false;
    deleted.add(key);
    this.studentColumnConfig.deleted = Array.from(deleted);
    this._removeColumnFromRecycleBin(key);
    const binId = this._pushMasterBinEntry({
      type: 'column',
      title: cleanDocUpper(this.studentColumnConfig?.labels?.[key] || builtIn.defaultLabel),
      subtitle: `Default Column • ${builtIn.type || 'text'}`,
      cascadeSummary: 'Student List, Form, Excel & DocReg Receipt',
      columnKind: 'builtin',
      columnKey: key
    });
    this._persistColumnConfigAndMirror(emit);
    return { kind: 'builtin', key, binId };
  }

  restoreBuiltInStudentColumn(key, emit = true) {
    this.init();
    const builtIn = DEFAULT_BUILT_IN_STUDENT_COLUMNS.find(b => b.key === key);
    if (!builtIn) return false;
    const prevLen = (this.studentColumnConfig.deleted || []).length;
    this.studentColumnConfig.deleted = (this.studentColumnConfig.deleted || []).filter(k => k !== key);
    if (this.studentColumnConfig.deleted.length === prevLen) return false;
    this._removeColumnFromRecycleBin(key);
    this._persistColumnConfigAndMirror(emit);
    return true;
  }

  resetStudentColumnsToDefault(emit = true) {
    this.init();
    this.studentColumnConfig = { labels: {}, deleted: [], types: {} };
    this._removeColumnFromRecycleBin(null, 'builtin');
    this._persistColumnConfigAndMirror(emit);
    return true;
  }

  deleteCustomColumn(key, emit = true) {
    return Boolean(this.deleteStudentColumn(key, emit));
  }

  /**
   * Bulk-updates Batch Year, Academic Year (1st/2nd/3rd), Course, Category, or customFields
   * across selected student IDs and mirrors cleanly to Document Register.
   */
  bulkUpdateStudents(studentIds = [], patch = {}, emit = true) {
    this.init();
    const idSet = new Set(Array.isArray(studentIds) ? studentIds : []);
    if (idSet.size === 0 || !patch || typeof patch !== 'object') {
      return { updatedCount: 0, students: this.getStudents() };
    }
    const cleanBatch = patch.batchYear !== undefined ? String(patch.batchYear || '').trim() : undefined;
    const cleanYear = patch.year !== undefined ? String(patch.year || '').trim() : undefined;
    const cleanCourse = patch.course !== undefined ? String(patch.course || '').trim() : undefined;
    const cleanCat = patch.category !== undefined ? cleanDocUpper(patch.category) : undefined;
    const now = new Date().toISOString();

    let updatedCount = 0;
    const nextList = this.getStudents().map(s => {
      if (!idSet.has(s.id)) return s;
      updatedCount++;
      return {
        ...s,
        ...(cleanBatch ? { batchYear: cleanBatch } : {}),
        ...(cleanYear ? { year: cleanYear } : {}),
        ...(cleanCourse ? { course: cleanCourse } : {}),
        ...(cleanCat ? { category: cleanCat } : {}),
        ...(patch.customFields && typeof patch.customFields === 'object'
          ? { customFields: { ...(s.customFields || {}), ...patch.customFields } }
          : {}),
        updatedAt: now
      };
    });

    if (updatedCount > 0) {
      this.setStudents(nextList, emit);
    }
    return { updatedCount, students: nextList };
  }

  /**
   * Parses multi-line quick-pasted student names (e.g. from WhatsApp / Excel) into Student entries.
   */
  parseQuickPasteLines(text, defaults = {}, emit = true) {
    this.init();
    const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return { addedCount: 0, added: [] };
    const existing = this.getStudents();
    const now = new Date().toISOString();
    const currentYear = new Date().getFullYear();
    const batchYear = String(defaults.batchYear || DEFAULT_ACADEMIC_BATCH_YEAR).trim();
    const year = String(defaults.year || '1st Year').trim();
    const course = String(defaults.course || 'GNM Nursing').trim();
    const category = cleanDocUpper(defaults.category || 'OPEN') || 'OPEN';

    const added = [];
    lines.forEach((rawLine, idx) => {
      const cleanName = cleanDocUpper(rawLine.replace(/^\d+[\.\)\-\s]+/, ''));
      if (!cleanName) return;
      const num = String(existing.length + added.length + 1).padStart(4, '0');
      const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `stu_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
      added.push({
        id,
        name: cleanName,
        admissionNo: `ADM-${currentYear}-${num}`,
        rollNo: '',
        batchYear,
        year,
        course,
        category,
        aadhaarNo: '',
        dob: '',
        admissionDate: '',
        clerkName: '',
        photoDataUrl: '',
        customFields: {},
        createdAt: now
      });
    });

    if (added.length > 0) {
      this.setStudents([...added, ...existing], emit);
    }
    return { addedCount: added.length, added };
  }

  getDeletedStudents() {
    this.init();
    const all = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    const arr = Array.isArray(all) ? all : [];
    return {
      all: arr,
      students: arr.filter(item => item && item.type === 'student' && item.studentData)
    };
  }

  moveStudentToRecycleBin(studentId, emit = true) {
    this.init();
    const list = this.getStudents();
    const target = list.find(s => s.id === studentId);
    if (!target) return false;

    const records = readStorageJson('docmitra_docreg_records', {}) || {};
    const relatedRecords = {};
    let recordsChanged = false;
    Object.keys(records).forEach(k => {
      if (k.startsWith(`${studentId}_`)) {
        relatedRecords[k] = records[k];
        delete records[k];
        recordsChanged = true;
      }
    });
    if (recordsChanged) {
      writeStorageJson('docmitra_docreg_records', records);
    }

    const bin = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    const nextBin = Array.isArray(bin) ? bin : [];
    const binId = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `bin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    nextBin.unshift({
      binId,
      type: 'student',
      studentId,
      studentName: target.name,
      rollNo: target.rollNo || '',
      admissionNo: target.admissionNo || '',
      year: target.year || '',
      batchYear: target.batchYear || DEFAULT_ACADEMIC_BATCH_YEAR,
      deletedAt: new Date().toISOString(),
      studentData: target,
      relatedRecords
    });
    writeStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, nextBin);
    this._lastDeletedBinId = binId;

    const remaining = list.filter(s => s.id !== studentId);
    if (this.activeStudentId === studentId) {
      this.setActiveStudentId(remaining[0]?.id || '', false);
    }
    this.setStudents(remaining, emit);
    return true;
  }

  moveStudentsToRecycleBin(studentIds = [], emit = true) {
    const ids = Array.from(new Set((studentIds || []).filter(Boolean)));
    const binIds = [];
    ids.forEach((id) => {
      if (this.moveStudentToRecycleBin(id, false)) {
        if (this._lastDeletedBinId) binIds.push(this._lastDeletedBinId);
      }
    });
    if (emit && binIds.length > 0) this._emitChange('students', { movedToBin: binIds });
    return { movedCount: binIds.length, binIds };
  }

  restoreDeletedStudent(binId, emit = true) {
    this.init();
    const bin = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    if (!Array.isArray(bin)) return false;
    const idx = bin.findIndex(item => item && item.binId === binId);
    if (idx === -1) return false;

    const item = bin[idx];
    if (item.studentData) {
      const list = this.getStudents();
      if (!list.some(s => s.id === item.studentData.id)) {
        this.setStudents([item.studentData, ...list], false);
      }
      if (item.relatedRecords && typeof item.relatedRecords === 'object') {
        const records = readStorageJson('docmitra_docreg_records', {}) || {};
        Object.entries(item.relatedRecords).forEach(([k, v]) => {
          records[k] = v;
        });
        writeStorageJson('docmitra_docreg_records', records);
      }
      this.setActiveStudentId(item.studentData.id, false);
    }

    bin.splice(idx, 1);
    writeStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, bin);
    if (emit) this._emitChange('students');
    return true;
  }

  purgeDeletedStudent(binId, emit = true) {
    this.init();
    const bin = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    if (!Array.isArray(bin)) return false;
    const next = bin.filter(item => item?.binId !== binId);
    if (next.length === bin.length) return false;
    writeStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, next);
    if (emit) this._emitChange('students');
    return true;
  }

  clearStudentRecycleBin(emit = true) {
    this.init();
    const bin = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    const next = Array.isArray(bin) ? bin.filter(item => item?.type !== 'student') : [];
    writeStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, next);
    if (emit) this._emitChange('students');
    return true;
  }

  _normalizeStudentBinItem(item) {
    return {
      ...item,
      type: 'student',
      title: item.studentName || item.studentData?.name || 'Unnamed Student',
      subtitle: [item.year || '', item.admissionNo || '', item.rollNo ? `Roll ${item.rollNo}` : ''].filter(Boolean).join(' • '),
      cascadeSummary: item.relatedRecords && Object.keys(item.relatedRecords).length > 0
        ? `${Object.keys(item.relatedRecords).length} Receipt Record(s)`
        : ''
    };
  }

  getMasterRecycleBinItems({ type = 'all', query = '' } = {}) {
    this.init();
    const docregRaw = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    const studentItems = (Array.isArray(docregRaw) ? docregRaw : [])
      .filter(item => item && item.type === 'student' && item.studentData)
      .map(item => this._normalizeStudentBinItem(item));

    const masterItems = this._readMasterBin().filter(item => item && item.binId && item.type);
    const merged = [...studentItems, ...masterItems].sort((a, b) =>
      String(b.deletedAt || '').localeCompare(String(a.deletedAt || ''))
    );

    const cleanType = String(type || 'all').toLowerCase();
    const cleanQuery = cleanDocUpper(query);
    return merged.filter(item => {
      if (cleanType !== 'all' && item.type !== cleanType) return false;
      if (!cleanQuery) return true;
      const hay = cleanDocUpper(`${item.title || ''} ${item.subtitle || ''} ${item.cascadeSummary || ''}`);
      return hay.includes(cleanQuery);
    });
  }

  getMasterRecycleBinCounts() {
    const items = this.getMasterRecycleBinItems({ type: 'all', query: '' });
    const counts = { total: items.length, student: 0, document: 0, preset: 0, printset: 0, link: 0, column: 0 };
    items.forEach(item => {
      if (item.type in counts) counts[item.type]++;
    });
    return counts;
  }

  _restoreMasterEntryObject(entry) {
    if (!entry || !entry.type) return false;

    if (entry.type === 'document' && entry.docData) {
      const doc = this._clone(entry.docData);
      const exists = this.docs.some(d => d.id === doc.id || d.officialName === cleanDocUpper(doc.officialName));
      if (!exists) {
        this.docs.push(this._normalizeDocEntry(doc));
        this._persistDocsAndMirror();
      }

      let presetsChanged = false;
      (entry.cascadePresets || []).forEach(({ presetName, entries }) => {
        const list = this.presets[presetName];
        if (!Array.isArray(list)) return;
        const sortedEntries = [...(entries || [])].sort((a, b) => (a.index || 0) - (b.index || 0));
        sortedEntries.forEach(({ index, title }) => {
          const cleanTitle = cleanDocUpper(title || doc.officialName);
          if (cleanTitle && !list.some(t => cleanDocUpper(t) === cleanTitle)) {
            const insertAt = Math.max(0, Math.min(Number.isFinite(index) ? index : list.length, list.length));
            list.splice(insertAt, 0, cleanTitle);
            presetsChanged = true;
          }
        });
      });
      if (presetsChanged) this._persistPresetsAndMirror();

      if (Array.isArray(entry.cascadeSetConfigs) && entry.cascadeSetConfigs.length > 0) {
        const setCfg = readStorageJson('docmitra_print_set_configs', null);
        if (setCfg && typeof setCfg === 'object') {
          let scChanged = false;
          entry.cascadeSetConfigs.forEach(({ presetName, setIdx, titles }) => {
            const targetSet = setCfg[presetName]?.sets?.[setIdx];
            if (targetSet && Array.isArray(targetSet.excludedDocs)) {
              (titles || []).forEach(t => {
                if (!targetSet.excludedDocs.includes(t)) {
                  targetSet.excludedDocs.push(t);
                  scChanged = true;
                }
              });
            }
          });
          if (scChanged) writeStorageJson('docmitra_print_set_configs', setCfg);
        }
      }

      if (Array.isArray(entry.cascadeNamedPrintSets) && entry.cascadeNamedPrintSets.length > 0) {
        let nsChanged = false;
        entry.cascadeNamedPrintSets.forEach(({ setId, setIdx, titles }) => {
          const ns = (this.namedPrintSets || []).find(n => n.id === setId);
          const targetSet = ns?.sets?.[setIdx];
          if (targetSet && Array.isArray(targetSet.excludedDocs)) {
            (titles || []).forEach(t => {
              if (!targetSet.excludedDocs.includes(t)) {
                targetSet.excludedDocs.push(t);
                nsChanged = true;
              }
            });
          }
        });
        if (nsChanged) this._persistNamedPrintSets();
      }

      if (Array.isArray(entry.cascadeLinks) && entry.cascadeLinks.length > 0) {
        let linksChanged = false;
        entry.cascadeLinks.forEach(rule => {
          const dup = this.linkedRules.some(r => r.id === rule.id);
          if (!dup) {
            this.linkedRules.push(this._clone(rule));
            linksChanged = true;
          }
        });
        if (linksChanged) this._persistLinkedRulesAndMirror();
      }
      return true;
    }

    if (entry.type === 'preset' && entry.presetName) {
      let targetName = cleanDocUpper(entry.presetName);
      if (this.presets[targetName]) {
        targetName = `${targetName} RESTORED`;
        let n = 2;
        while (this.presets[targetName]) {
          targetName = `${cleanDocUpper(entry.presetName)} RESTORED ${n++}`;
        }
      }
      this.presets[targetName] = [...(entry.presetDocs || [])];
      if (entry.wasActive) this.activePreset = targetName;
      this._persistPresetsAndMirror();

      if (entry.setConfigSnapshot) {
        const setCfg = readStorageJson('docmitra_print_set_configs', {}) || {};
        setCfg[targetName] = this._clone(entry.setConfigSnapshot);
        writeStorageJson('docmitra_print_set_configs', setCfg);
      }

      if (Array.isArray(entry.linkedNamedPrintSets) && entry.linkedNamedPrintSets.length > 0) {
        let nsChanged = false;
        entry.linkedNamedPrintSets.forEach(ns => {
          if (!this.namedPrintSets.some(x => x.id === ns.id)) {
            const restoredNs = this._clone(ns);
            restoredNs.basePreset = targetName;
            this.namedPrintSets.push(restoredNs);
            nsChanged = true;
          }
        });
        if (nsChanged) this._persistNamedPrintSets();
      }
      return true;
    }

    if (entry.type === 'printset' && entry.namedSetData) {
      const ns = this._clone(entry.namedSetData);
      if (!this.namedPrintSets.some(x => x.id === ns.id)) {
        if (this.namedPrintSets.some(x => x.name === ns.name)) {
          ns.name = `${ns.name} RESTORED`;
        }
        if (!this.presets[ns.basePreset]) {
          ns.basePreset = Object.keys(this.presets)[0] || DEFAULT_MASTER_PRESET_NAME;
        }
        this.namedPrintSets.push(ns);
        this._persistNamedPrintSets();
      }
      return true;
    }

    if (entry.type === 'link' && entry.linkData) {
      const rule = this._clone(entry.linkData);
      if (!this.linkedRules.some(r => r.id === rule.id)) {
        this.linkedRules.push(rule);
        this._persistLinkedRulesAndMirror();
      }
      return true;
    }

    if (entry.type === 'column') {
      if (entry.columnKind === 'custom' && entry.columnData) {
        const col = this._clone(entry.columnData);
        if (!this.customColumns.some(c => c.key === col.key || cleanDocUpper(c.label) === cleanDocUpper(col.label))) {
          this.customColumns = [
            ...this.customColumns,
            { ...col, type: VALID_STUDENT_COL_TYPES.includes(col.type) ? col.type : 'text' }
          ];
        }
        this._persistColumnConfigAndMirror(false);
        return true;
      }
      if (entry.columnKind === 'builtin' && entry.columnKey) {
        this.studentColumnConfig.deleted = (this.studentColumnConfig.deleted || []).filter(k => k !== entry.columnKey);
        this._persistColumnConfigAndMirror(false);
        return true;
      }
    }

    return false;
  }

  restoreMasterRecycleItem(binId, emit = true) {
    this.init();
    const docregRaw = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    const sItem = Array.isArray(docregRaw)
      ? docregRaw.find(i => i && i.binId === binId && i.type === 'student')
      : null;
    if (sItem) {
      const ok = this.restoreDeletedStudent(binId, emit);
      return { restored: ok, type: 'student', title: sItem.studentName || 'Student', binId };
    }

    const masterBin = this._readMasterBin();
    const idx = masterBin.findIndex(item => item && item.binId === binId);
    if (idx === -1) return { restored: false, type: '', title: '', binId };

    const entry = masterBin[idx];
    const ok = this._restoreMasterEntryObject(entry);
    if (ok) {
      masterBin.splice(idx, 1);
      this._writeMasterBin(masterBin);
      if (emit) this._emitChange('all', { restoredBinId: binId, type: entry.type });
    }
    return { restored: ok, type: entry.type, title: entry.title || '', binId };
  }

  bulkRestoreMasterRecycleItems(binIds = [], emit = true) {
    this.init();
    const ids = Array.from(new Set((binIds || []).filter(Boolean)));
    let restoredCount = 0;
    ids.forEach(binId => {
      const res = this.restoreMasterRecycleItem(binId, false);
      if (res.restored) restoredCount++;
    });
    if (emit && restoredCount > 0) this._emitChange('all', { bulkRestored: restoredCount });
    return { restoredCount };
  }

  purgeMasterRecycleItem(binId, emit = true) {
    this.init();
    const docregRaw = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    const sArr = Array.isArray(docregRaw) ? docregRaw : [];
    const sIdx = sArr.findIndex(i => i && i.binId === binId && i.type === 'student');
    if (sIdx !== -1) {
      const snapshot = this._clone(sArr[sIdx]);
      sArr.splice(sIdx, 1);
      writeStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, sArr);
      if (emit) this._emitChange('students', { purgedBinId: binId });
      return { purged: true, bucket: 'student', snapshots: [snapshot] };
    }

    const masterBin = this._readMasterBin();
    const mIdx = masterBin.findIndex(i => i && i.binId === binId);
    if (mIdx !== -1) {
      const snapshot = this._clone(masterBin[mIdx]);
      masterBin.splice(mIdx, 1);
      this._writeMasterBin(masterBin);
      if (emit) this._emitChange('all', { purgedBinId: binId });
      return { purged: true, bucket: 'master', snapshots: [snapshot] };
    }
    return { purged: false, bucket: '', snapshots: [] };
  }

  bulkPurgeMasterRecycleItems(binIds = [], emit = true) {
    this.init();
    const idSet = new Set((binIds || []).filter(Boolean));
    if (idSet.size === 0) return { purgedCount: 0, studentSnapshots: [], masterSnapshots: [] };

    const docregRaw = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
    const sArr = Array.isArray(docregRaw) ? docregRaw : [];
    const studentSnapshots = [];
    const nextDocreg = sArr.filter(item => {
      if (item && item.type === 'student' && idSet.has(item.binId)) {
        studentSnapshots.push(this._clone(item));
        return false;
      }
      return true;
    });
    if (studentSnapshots.length > 0) {
      writeStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, nextDocreg);
    }

    const masterBin = this._readMasterBin();
    const masterSnapshots = [];
    const nextMaster = masterBin.filter(item => {
      if (item && idSet.has(item.binId)) {
        masterSnapshots.push(this._clone(item));
        return false;
      }
      return true;
    });
    if (masterSnapshots.length > 0) {
      this._writeMasterBin(nextMaster);
    }

    const purgedCount = studentSnapshots.length + masterSnapshots.length;
    if (emit && purgedCount > 0) this._emitChange('all', { bulkPurged: purgedCount });
    return { purgedCount, studentSnapshots, masterSnapshots };
  }

  emptyMasterRecycleBin(filterType = 'all', emit = true) {
    this.init();
    const cleanType = String(filterType || 'all').toLowerCase();
    const studentSnapshots = [];
    const masterSnapshots = [];

    if (cleanType === 'all' || cleanType === 'student') {
      const docregRaw = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
      const sArr = Array.isArray(docregRaw) ? docregRaw : [];
      const keptDocreg = sArr.filter(item => {
        if (item && item.type === 'student') {
          studentSnapshots.push(this._clone(item));
          return false;
        }
        return true; // Preserves Document Register 'receipt' entries untouched!
      });
      if (studentSnapshots.length > 0) {
        writeStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, keptDocreg);
      }
    }

    if (cleanType !== 'student') {
      const masterBin = this._readMasterBin();
      const keptMaster = masterBin.filter(item => {
        if (item && (cleanType === 'all' || item.type === cleanType)) {
          masterSnapshots.push(this._clone(item));
          return false;
        }
        return true;
      });
      if (masterSnapshots.length > 0) {
        this._writeMasterBin(keptMaster);
      }
    }

    const clearedCount = studentSnapshots.length + masterSnapshots.length;
    if (emit && clearedCount > 0) this._emitChange('all', { recycleBinEmptied: clearedCount });
    return { clearedCount, studentSnapshots, masterSnapshots };
  }

  restorePurgedBinSnapshots({ studentSnapshots = [], masterSnapshots = [] } = {}, emit = true) {
    this.init();
    let restoredCount = 0;

    if (Array.isArray(studentSnapshots) && studentSnapshots.length > 0) {
      const docregRaw = readStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, []);
      const sArr = Array.isArray(docregRaw) ? docregRaw : [];
      const existingIds = new Set(sArr.map(x => x?.binId).filter(Boolean));
      const additions = studentSnapshots.filter(x => x && !existingIds.has(x.binId)).map(x => this._clone(x));
      if (additions.length > 0) {
        writeStorageJson(MASTER_STORAGE_KEYS.RECYCLE_BIN, [...additions, ...sArr]);
        restoredCount += additions.length;
      }
    }

    if (Array.isArray(masterSnapshots) && masterSnapshots.length > 0) {
      const masterBin = this._readMasterBin();
      const existingIds = new Set(masterBin.map(x => x?.binId).filter(Boolean));
      const additions = masterSnapshots.filter(x => x && !existingIds.has(x.binId)).map(x => this._clone(x));
      if (additions.length > 0) {
        this._writeMasterBin([...additions, ...masterBin]);
        restoredCount += additions.length;
      }
    }

    if (emit && restoredCount > 0) this._emitChange('all', { binSnapshotsRestored: restoredCount });
    return restoredCount;
  }

  getActiveStudentId() {
    this.init();
    return this.activeStudentId || readStorageStr('docmitra_docreg_active_student_id', '') || (this.students[0]?.id || '');
  }

  setActiveStudentId(studentId, emit = true) {
    this.init();
    this.activeStudentId = String(studentId || '');
    writeStorageStr(MASTER_STORAGE_KEYS.ACTIVE_STUDENT_ID, this.activeStudentId);
    writeStorageStr('docmitra_docreg_active_student_id', this.activeStudentId);
    if (emit) this._emitChange('students', { activeStudentId: this.activeStudentId });
  }

  /**
   * Damerau/Levenshtein edit distance for spelling-tolerant folder -> student matching.
   */
  _levenshtein(a, b) {
    if (a === b) return 0;
    const al = a.length;
    const bl = b.length;
    if (al === 0) return bl;
    if (bl === 0) return al;
    const dp = Array.from({ length: al + 1 }, () => new Array(bl + 1).fill(0));
    for (let i = 0; i <= al; i++) dp[i][0] = i;
    for (let j = 0; j <= bl; j++) dp[0][j] = j;
    for (let i = 1; i <= al; i++) {
      for (let j = 1; j <= bl; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
        }
      }
    }
    return dp[al][bl];
  }

  _tokenSimilarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const minLen = Math.min(a.length, b.length);
    const maxLen = Math.max(a.length, b.length);
    if (minLen >= 4 && (a.startsWith(b) || b.startsWith(a))) {
      return 0.85;
    }
    if (minLen < 3 || maxLen < 3) return 0;
    const dist = this._levenshtein(a, b);
    const sim = 1 - dist / maxLen;
    return sim >= 0.72 ? sim : 0;
  }

  /**
   * Smart spelling-tolerant match for Windows student folder names:
   * handles swapped tokens, minor spelling mistakes (DESHMUK SENHA), truncated prefixes, or Adm/Roll IDs.
   */
  findStudentByFolderName(folderName) {
    const cleanFolder = String(folderName || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
    if (!cleanFolder) return null;
    const students = this.getStudents();
    if (students.length === 0) return null;

    // 1. Exact full name or explicit Admission No / Roll No hit
    for (const s of students) {
      const sName = cleanDocUpper(s.name).replace(/[^A-Z0-9]+/g, ' ').trim();
      const sAdm = cleanDocUpper(s.admissionNo).replace(/[^A-Z0-9]+/g, ' ').trim();
      if (sName === cleanFolder || (sAdm && cleanFolder.includes(sAdm))) {
        return s;
      }
    }

    const noise = new Set(['2024', '2025', '2026', '2027', 'BATCH', 'ADMISSION', 'DOCUMENTS', 'DOCUMENT', 'DOCS', 'FOLDER', 'NEW', 'SCAN', 'GNM', 'ANM', 'BSC', 'CET', 'BACKUP', 'FILES']);
    const folderTokens = cleanFolder
      .split(' ')
      .filter(t => t.length >= 3 && !/^\d+$/.test(t) && !noise.has(t));
    if (folderTokens.length === 0) return null;

    // 2. Fuzzy token-set scoring (supports typos, swapped order, truncated endings)
    const folderCompact = folderTokens.join('');
    let bestStudent = null;
    let bestScore = 0;

    for (const s of students) {
      const sClean = cleanDocUpper(s.name).replace(/[^A-Z0-9]+/g, ' ').trim();
      const sTokens = sClean.split(' ').filter(t => t.length >= 2);
      if (sTokens.length === 0) continue;

      const usedFolderIdx = new Set();
      let matchedCount = 0;
      let weightedSum = 0;

      for (const st of sTokens) {
        let bestTokSim = 0;
        let bestIdx = -1;
        for (let i = 0; i < folderTokens.length; i++) {
          if (usedFolderIdx.has(i)) continue;
          const sim = this._tokenSimilarity(st, folderTokens[i]);
          if (sim > bestTokSim) {
            bestTokSim = sim;
            bestIdx = i;
          }
        }
        if (bestTokSim > 0 && bestIdx !== -1) {
          usedFolderIdx.add(bestIdx);
          matchedCount++;
          weightedSum += bestTokSim;
        }
      }

      if (matchedCount >= 2 && weightedSum >= 1.5) {
        if (weightedSum > bestScore) {
          bestScore = weightedSum;
          bestStudent = s;
        }
        continue;
      }

      // Concatenated fallback for spaceless/merged folder names like "SNEHADESHMUKH" or "DESHMUKHSNEHA"
      const sCompact = sTokens.join('');
      if (folderCompact.length >= 7 && sCompact.length >= 7) {
        const subHits = sTokens.filter(t => t.length >= 4 && folderCompact.includes(t)).length;
        if (subHits >= 2 && subHits > bestScore) {
          bestScore = subHits;
          bestStudent = s;
          continue;
        }
        const wholeSim = 1 - this._levenshtein(folderCompact, sCompact) / Math.max(folderCompact.length, sCompact.length);
        if (wholeSim >= 0.78 && wholeSim * 2 > bestScore) {
          bestScore = wholeSim * 2;
          bestStudent = s;
        }
      }
    }
    return bestStudent;
  }

  // =========================================================================
  // UNIFIED DOCUMENT LINKING ENGINE (Part1 + Part2 <-> Combined & Aliases)
  // =========================================================================

  _normalizeLinkedRule(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const type = raw.type === 'alias' ? 'alias' : 'combined';
    const part1 = this._resolveDocFromList(raw.part1);
    const part2 = this._resolveDocFromList(raw.part2);
    const combinedRaw = type === 'alias' ? (raw.combined || part1) : raw.combined;
    const combined = this._resolveDocFromList(combinedRaw);
    if (!part1 || !part2) return null;
    if (part1 === part2) return null;
    if (type === 'combined') {
      if (!combined || combined === part1 || combined === part2) return null;
    }
    const id = String(raw.id || `link_${part1}_${part2}_${combined}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    return { id, part1, part2, combined: combined || part1, type };
  }

  _migrateLegacyLinkedRules() {
    const base = DEFAULT_MASTER_LINKED_RULES.map(r => this._normalizeLinkedRule(r)).filter(Boolean);
    const seenSig = new Set(base.map(r => `${r.type}|${r.part1}|${r.part2}|${r.combined}`));

    const legacy = readStorageJson('docmitra_rename_linked_rules', []);
    if (Array.isArray(legacy)) {
      legacy.forEach(item => {
        const norm = this._normalizeLinkedRule(item);
        if (!norm) return;
        const sig = `${norm.type}|${norm.part1}|${norm.part2}|${norm.combined}`;
        if (!seenSig.has(sig)) {
          seenSig.add(sig);
          base.push(norm);
        }
      });
    }
    return base;
  }

  _persistLinkedRulesAndMirror() {
    writeStorageJson(MASTER_STORAGE_KEYS.LINKED_RULES, this.linkedRules);
    writeStorageJson('docmitra_rename_linked_rules', this.linkedRules);
  }

  getLinkedRules() {
    this.init();
    return (this.linkedRules || []).map(r => ({ ...r }));
  }

  setLinkedRules(rulesList = [], emit = true) {
    this.init();
    const seen = new Set();
    const normalized = [];
    (Array.isArray(rulesList) ? rulesList : []).forEach(r => {
      const n = this._normalizeLinkedRule(r);
      if (!n) return;
      const sig = `${n.type}|${n.part1}|${n.part2}|${n.combined}`;
      if (!seen.has(sig)) {
        seen.add(sig);
        normalized.push(n);
      }
    });
    this.linkedRules = normalized;
    this._persistLinkedRulesAndMirror();
    if (emit) this._emitChange('links', { count: normalized.length });
    return this.getLinkedRules();
  }

  upsertLinkedRule({ id = '', part1, part2, combined, type = 'combined' } = {}) {
    this.init();
    const norm = this._normalizeLinkedRule({ id, part1, part2, combined, type });
    if (!norm) return null;

    // Auto-register any referenced custom doc name cleanly in Master Pool
    let poolUpdated = false;
    [norm.part1, norm.part2, norm.combined].forEach(docTitle => {
      if (docTitle && !this.docs.some(d => d.officialName === docTitle)) {
        this.docs.push(this._normalizeDocEntry({ officialName: docTitle }));
        poolUpdated = true;
      }
    });
    if (poolUpdated) this._persistDocsAndMirror();

    const idx = this.linkedRules.findIndex(r =>
      (id && r.id === id) ||
      (r.type === norm.type && r.part1 === norm.part1 && r.part2 === norm.part2 && r.combined === norm.combined)
    );
    if (idx !== -1) {
      this.linkedRules[idx] = { ...norm, id: this.linkedRules[idx].id };
    } else {
      this.linkedRules.push(norm);
    }
    this._persistLinkedRulesAndMirror();
    this._emitChange(poolUpdated ? 'all' : 'links', { rule: norm });
    return norm;
  }

  updateLinkedRule(ruleId, patch = {}) {
    return this.upsertLinkedRule({ ...patch, id: ruleId });
  }

  deleteLinkedRule(ruleId, opts = {}) {
    this.init();
    const idx = this.linkedRules.findIndex(r => r.id === ruleId);
    if (idx === -1) return false;

    const removed = this.linkedRules[idx];
    this.linkedRules.splice(idx, 1);

    let binId = '';
    if (!opts?.skipRecycleBin) {
      binId = this._pushMasterBinEntry({
        type: 'link',
        title: `${removed.part1} + ${removed.part2}`,
        subtitle: removed.type === 'alias'
          ? 'ALIAS LINK'
          : `COMBINED → ${removed.combined}`,
        cascadeSummary: '',
        linkData: this._clone(removed)
      });
    }

    this._persistLinkedRulesAndMirror();
    this._emitChange('links', { deletedId: ruleId, binId });
    return true;
  }

  /**
   * Checks whether `targetDocName` is satisfied either directly OR bi-directionally via Linking Rules.
   * Also resolves partial contributions and expanded missing parts when `targetDocName` is a combined rule.
   */
  resolveSatisfiedDocInfo(targetDocName, presentDocsInput = [], customLinkedRules = null) {
    this.init();
    const canonTarget = this._resolveDocFromList(targetDocName);
    if (!canonTarget) {
      return {
        satisfied: false,
        viaLinked: false,
        matchType: 'none',
        viaDoc: '',
        reason: '',
        partial: false,
        contributingDocs: [],
        missingDocs: []
      };
    }

    const presentArr = Array.isArray(presentDocsInput)
      ? presentDocsInput
      : (presentDocsInput instanceof Set ? Array.from(presentDocsInput) : []);

    const canonPresent = new Set();
    presentArr.forEach(item => {
      const raw = typeof item === 'string' ? item : (item?.docType || item?.name || item?.officialName || '');
      const resolved = this._resolveDocFromList(raw);
      if (resolved) canonPresent.add(resolved);
      const rawUp = cleanDocUpper(raw);
      if (rawUp) canonPresent.add(rawUp);
    });

    const hasDoc = (docName) => {
      const canon = this._resolveDocFromList(docName);
      if (canon && canonPresent.has(canon)) return true;
      const up = cleanDocUpper(docName);
      if (up && canonPresent.has(up)) return true;
      const meta = this.docs.find(d => d.officialName === canon);
      if (meta && meta.aliases.some(al => canonPresent.has(al))) return true;
      return false;
    };

    if (hasDoc(canonTarget)) {
      return {
        satisfied: true,
        viaLinked: false,
        matchType: 'exact',
        viaDoc: canonTarget,
        reason: '',
        partial: false,
        contributingDocs: [canonTarget],
        missingDocs: []
      };
    }

    const activeLinks = (Array.isArray(customLinkedRules) && customLinkedRules.length > 0)
      ? customLinkedRules
      : (this.linkedRules || []);

    let unfulfilledCombined = null;

    for (const rule of activeLinks) {
      const p1 = this._resolveDocFromList(rule.part1);
      const p2 = this._resolveDocFromList(rule.part2);
      const comb = this._resolveDocFromList(rule.combined);
      const ruleType = rule.type === 'alias' ? 'alias' : 'combined';

      if (ruleType === 'combined') {
        // Case A: Preset/Checklist asks for Part 1 or Part 2, and Combined file is present
        if ((canonTarget === p1 || canonTarget === p2) && comb && hasDoc(comb)) {
          return {
            satisfied: true,
            viaLinked: true,
            matchType: 'combined-covers-part',
            viaDoc: comb,
            reason: `Via ${comb}`,
            partial: false,
            contributingDocs: [comb],
            missingDocs: []
          };
        }
        // Case B: Preset/Checklist asks for Combined
        if (canonTarget === comb && p1 && p2) {
          const hasP1 = hasDoc(p1);
          const hasP2 = hasDoc(p2);
          if (hasP1 && hasP2) {
            return {
              satisfied: true,
              viaLinked: true,
              matchType: 'parts-cover-combined',
              viaDoc: `${p1} + ${p2}`,
              reason: `Via ${p1} + ${p2}`,
              partial: false,
              contributingDocs: [p1, p2],
              missingDocs: []
            };
          }
          if (!unfulfilledCombined) {
            const contributingDocs = [];
            const missingDocs = [];
            if (hasP1) contributingDocs.push(p1); else missingDocs.push(p1);
            if (hasP2) contributingDocs.push(p2); else missingDocs.push(p2);
            unfulfilledCombined = {
              satisfied: false,
              viaLinked: false,
              matchType: contributingDocs.length > 0 ? 'partial-combined' : 'unfulfilled-combined',
              viaDoc: contributingDocs[0] || '',
              reason: '',
              partial: contributingDocs.length > 0,
              contributingDocs,
              missingDocs
            };
          }
        }
      } else if (ruleType === 'alias') {
        if (canonTarget === p1 && p2 && hasDoc(p2)) {
          return {
            satisfied: true,
            viaLinked: true,
            matchType: 'alias',
            viaDoc: p2,
            reason: `Via ${p2}`,
            partial: false,
            contributingDocs: [p2],
            missingDocs: []
          };
        }
        if (canonTarget === p2 && p1 && hasDoc(p1)) {
          return {
            satisfied: true,
            viaLinked: true,
            matchType: 'alias',
            viaDoc: p1,
            reason: `Via ${p1}`,
            partial: false,
            contributingDocs: [p1],
            missingDocs: []
          };
        }
      }
    }

    if (unfulfilledCombined) {
      return unfulfilledCombined;
    }

    return {
      satisfied: false,
      viaLinked: false,
      matchType: 'none',
      viaDoc: '',
      reason: '',
      partial: false,
      contributingDocs: [],
      missingDocs: [canonTarget]
    };
  }

  /**
   * Evaluates an entire preset checklist against present documents, expanding unfulfilled
   * combined rules into their remaining single missing parts (deduplicated).
   */
  evaluatePresetChecklist(presetRules = [], presentDocsInput = [], customLinkedRules = null) {
    this.init();
    const safeRules = Array.isArray(presetRules) ? presetRules : [];
    const presentArr = Array.isArray(presentDocsInput)
      ? presentDocsInput
      : (presentDocsInput instanceof Set ? Array.from(presentDocsInput) : []);

    const missingDocs = [];
    const seenMissing = new Set();
    const linkedSatisfied = [];
    const contributingDocs = new Set();
    const satisfiedRuleCanons = new Set();
    const countedPartialDocs = new Set();
    let completedCount = 0;

    safeRules.forEach((rawRule, idx) => {
      const ruleName = cleanDocUpper(typeof rawRule === 'string' ? rawRule : (rawRule?.name || rawRule?.officialName || ''));
      if (!ruleName) return;
      const canonRule = this._resolveDocFromList(ruleName);
      const sat = this.resolveSatisfiedDocInfo(ruleName, presentArr, customLinkedRules);

      if (sat.satisfied) {
        completedCount += 1;
        if (canonRule) satisfiedRuleCanons.add(canonRule);
        (sat.contributingDocs || []).forEach(c => contributingDocs.add(c));
        if (sat.viaLinked) {
          linkedSatisfied.push({
            ruleName,
            presetIndex: idx,
            viaDoc: sat.viaDoc,
            reason: sat.reason || `Via ${sat.viaDoc}`
          });
        }
        return;
      }

      (sat.contributingDocs || []).forEach(c => {
        contributingDocs.add(c);
        if (!satisfiedRuleCanons.has(c) && !countedPartialDocs.has(c)) {
          countedPartialDocs.add(c);
          completedCount += 1;
        }
      });

      const isCombinedExpanded = sat.matchType === 'partial-combined' || sat.matchType === 'unfulfilled-combined';
      (sat.missingDocs || []).forEach(missCanon => {
        const cleanMiss = this._resolveDocFromList(missCanon) || cleanDocUpper(missCanon);
        if (!cleanMiss || seenMissing.has(cleanMiss)) return;
        const missSat = this.resolveSatisfiedDocInfo(cleanMiss, presentArr, customLinkedRules);
        if (missSat.satisfied) return;
        seenMissing.add(cleanMiss);
        missingDocs.push({
          ruleName: cleanMiss,
          canonicalName: cleanMiss,
          presetIndex: idx,
          fromCombinedRule: isCombinedExpanded ? (canonRule || ruleName) : '',
          isPartial: Boolean(sat.partial)
        });
      });
    });

    const missingCount = missingDocs.length;
    const totalRequiredCount = completedCount + missingCount;

    return {
      missingDocs,
      linkedSatisfied,
      contributingDocs,
      completedCount,
      missingCount,
      totalRequiredCount
    };
  }

  /**
   * Resolves the first index inside `presetRules` that is linked to `docTitle` via Unified Linking Rules.
   */
  findLinkedPresetRuleIndex(docTitle, presetRules = []) {
    this.init();
    const canonDoc = this._resolveDocFromList(docTitle);
    if (!canonDoc || !Array.isArray(presetRules) || presetRules.length === 0) {
      return { ruleIndex: -1, ruleType: '', linkedToRule: '' };
    }

    const canonRules = presetRules.map(r => this._resolveDocFromList(r));
    const findRuleIdx = (targetCanon) => {
      if (!targetCanon) return -1;
      return canonRules.findIndex(r => r === targetCanon);
    };

    for (const rule of (this.linkedRules || [])) {
      const p1 = this._resolveDocFromList(rule.part1);
      const p2 = this._resolveDocFromList(rule.part2);
      const comb = this._resolveDocFromList(rule.combined);

      if (rule.type === 'combined') {
        if (canonDoc === comb) {
          const idx1 = findRuleIdx(p1);
          const idx2 = findRuleIdx(p2);
          const bestIdx = (idx1 !== -1 && idx2 !== -1) ? Math.min(idx1, idx2) : (idx1 !== -1 ? idx1 : idx2);
          if (bestIdx !== -1) {
            return { ruleIndex: bestIdx, ruleType: 'combined-covers-part', linkedToRule: presetRules[bestIdx] };
          }
        }
        if (canonDoc === p1 || canonDoc === p2) {
          const idxComb = findRuleIdx(comb);
          if (idxComb !== -1) {
            return { ruleIndex: idxComb, ruleType: 'parts-cover-combined', linkedToRule: presetRules[idxComb] };
          }
        }
      } else if (rule.type === 'alias') {
        if (canonDoc === p1) {
          const idx2 = findRuleIdx(p2);
          if (idx2 !== -1) return { ruleIndex: idx2, ruleType: 'alias', linkedToRule: presetRules[idx2] };
        }
        if (canonDoc === p2) {
          const idx1 = findRuleIdx(p1);
          if (idx1 !== -1) return { ruleIndex: idx1, ruleType: 'alias', linkedToRule: presetRules[idx1] };
        }
      }
    }

    return { ruleIndex: -1, ruleType: '', linkedToRule: '' };
  }

  /**
   * Returns Master Registry document metadata for all linked siblings of docs in `presetDocs`.
   */
  getLinkedSiblingsForPreset(presetDocs = []) {
    this.init();
    const present = new Set();
    (Array.isArray(presetDocs) ? presetDocs : []).forEach(item => {
      const raw = typeof item === 'string'
        ? item
        : (item?.officialName || item?.name || item?.canonical || (Array.isArray(item) ? item[0] : ''));
      const canon = this._resolveDocFromList(raw);
      if (canon) present.add(canon);
    });

    const siblingNames = new Set();
    for (const rule of (this.linkedRules || [])) {
      const p1 = this._resolveDocFromList(rule.part1);
      const p2 = this._resolveDocFromList(rule.part2);
      const comb = this._resolveDocFromList(rule.combined);
      const members = rule.type === 'alias' ? [p1, p2] : [p1, p2, comb];
      const touchesPreset = members.some(m => m && present.has(m));
      if (touchesPreset) {
        members.forEach(m => {
          if (m && !present.has(m)) siblingNames.add(m);
        });
      }
    }

    const docMap = new Map(this.docs.map(d => [d.officialName, d]));
    return Array.from(siblingNames).map(name => {
      const meta = docMap.get(name);
      return meta
        ? { ...meta, keywords: [...meta.keywords], aliases: [...meta.aliases] }
        : { officialName: name, shortCode: '', keywords: [name.toLowerCase()], aliases: [], badge: '' };
    });
  }

  /**
   * Computes auto-checked/unchecked sibling targets for Document Register receipts.
   */
  computeLinkedChecklistUpdates(toggledDocName, isSubmitted, allDocTitles = [], submittedDocsInput = []) {
    this.init();
    const canonToggled = this._resolveDocFromList(toggledDocName);
    if (!canonToggled) return { action: isSubmitted ? 'check' : 'uncheck', targets: [] };

    const titleByCanon = new Map();
    (Array.isArray(allDocTitles) ? allDocTitles : []).forEach(raw => {
      const clean = cleanDocUpper(raw);
      const canon = this._resolveDocFromList(clean);
      if (canon && !titleByCanon.has(canon)) titleByCanon.set(canon, clean);
    });

    const submittedCanonSet = new Set(
      (Array.isArray(submittedDocsInput) ? submittedDocsInput : Array.from(submittedDocsInput || []))
        .map(x => this._resolveDocFromList(x))
        .filter(Boolean)
    );
    if (isSubmitted) submittedCanonSet.add(canonToggled);
    else submittedCanonSet.delete(canonToggled);

    const shortLabel = (docTitle) => {
      const meta = this.docs.find(d => d.officialName === docTitle);
      return meta?.shortCode || docTitle;
    };

    const targets = [];
    const seenTarget = new Set();
    const pushTarget = (canonDoc, reason) => {
      if (!canonDoc || canonDoc === canonToggled || seenTarget.has(canonDoc)) return;
      if (!titleByCanon.has(canonDoc)) return;
      seenTarget.add(canonDoc);
      targets.push({ docName: titleByCanon.get(canonDoc), canonicalName: canonDoc, reason });
    };

    for (const rule of (this.linkedRules || [])) {
      const p1 = this._resolveDocFromList(rule.part1);
      const p2 = this._resolveDocFromList(rule.part2);
      const comb = this._resolveDocFromList(rule.combined);

      if (rule.type === 'combined') {
        if (isSubmitted) {
          if (canonToggled === comb) {
            const via = `VIA ${shortLabel(comb)}`;
            pushTarget(p1, via);
            pushTarget(p2, via);
          } else if (canonToggled === p1 && submittedCanonSet.has(p2)) {
            pushTarget(comb, `VIA ${shortLabel(p1)}+${shortLabel(p2)}`);
          } else if (canonToggled === p2 && submittedCanonSet.has(p1)) {
            pushTarget(comb, `VIA ${shortLabel(p1)}+${shortLabel(p2)}`);
          }
        } else {
          if (canonToggled === comb) {
            pushTarget(p1, '');
            pushTarget(p2, '');
          } else if (canonToggled === p1 || canonToggled === p2) {
            pushTarget(comb, '');
          }
        }
      } else if (rule.type === 'alias') {
        const peer = canonToggled === p1 ? p2 : (canonToggled === p2 ? p1 : '');
        if (peer) {
          pushTarget(peer, isSubmitted ? `VIA ${shortLabel(canonToggled)}` : '');
        }
      }
    }

    return { action: isSubmitted ? 'check' : 'uncheck', targets };
  }
}

export const masterRegistry = new DocMitraMasterRegistry();
