/* ==========================================================================
   ClerkMaster — Document Print Studio (क्रमिक प्रिंट स्टुडिओ)
   1-Page Portrait Sequence, Multi-Preset Engine, Duplex & Smart Hybrid Printing
   ========================================================================== */

import { DEFAULT_SPELLING_RULES } from '../../src/core/constants.js';
import { evaluateMatch } from '../../src/libraries/document-matcher.js';
import { masterRegistry, DEFAULT_MASTER_DOCS, DEFAULT_MASTER_PRESETS, DEFAULT_MASTER_PRESET_NAME, collectStudentTokens, sanitizeDocBaseString, stripStudentTokensFromDocTitle } from '../../src/core/master-registry.js';

export const PRINT_STORAGE_KEYS = {
  PRESETS: 'docmitra_print_presets',
  ACTIVE_PRESET: 'docmitra_print_active_preset',
  DOC_POOL: 'docmitra_print_doc_pool',
  SET_CONFIGS: 'docmitra_print_set_configs'
};

export const PRINTABLE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

export const DEFAULT_PRINT_DOC_POOL = DEFAULT_MASTER_DOCS.map(d => ({
  id: d.id,
  outputName: d.officialName,
  shortcut: d.shortCode,
  keywords: [...d.keywords]
}));

export const BUILTIN_PRINT_PRESETS_EXTENDED = {
  ADMISSION: [...DEFAULT_MASTER_PRESETS.ADMISSION],
  EXTRA: [...DEFAULT_MASTER_PRESETS.EXTRA]
};

const LEGACY_BUILTIN_PRINT_PRESETS = new Set([
  'MAHA DBT FORM',
  'MH CET FORM',
  'SWAYAM FORM',
  'SWAYAM / DEEN DAYAL SCHEME',
  'CET CELL',
  'EDUCATIONAL DOCUMENTS',
  'MSBNPE',
  'MSBTE',
  'GNM',
  'MAHA DBT',
  'MH CET',
  'SWAYAM DEENDAYAL YOJANA',
  'CET CELL ADMISSION',
  'ST CATEGORY',
  'OBC CATEGORY',
  'OPEN CATEGORY',
  'GNM BATCH 2026',
  'GNM NURSING 2026',
  'GENERAL DOCUMENTS',
  '10TH ADMISSION',
  'ADMISSION STANDARD'
]);

const DEFAULT_PRINT_PRESETS = {
  ADMISSION: [...BUILTIN_PRINT_PRESETS_EXTENDED.ADMISSION],
  EXTRA: [...BUILTIN_PRINT_PRESETS_EXTENDED.EXTRA]
};


/**
 * Extracts student name from filename if prefixed with document type
 * e.g., "10TH MARKSHEET GAVIT AMISHA KASHIRAM.pdf" -> "GAVIT AMISHA KASHIRAM"
 */
export function extractStudentName(filenameOrFolder) {
  if (!filenameOrFolder || typeof filenameOrFolder !== 'string') return '';
  let clean = filenameOrFolder.replace(/\.[^/.]+$/, '').trim();
  const match = evaluateMatch(clean);
  if (match && match.docType) {
    // Remove docType or pattern from string
    const docType = match.docType;
    let stripped = clean;
    const docRegex = new RegExp(`^${docType}\\b`, 'i');
    if (docRegex.test(stripped)) {
      stripped = stripped.replace(docRegex, '').trim();
    } else {
      // Try with words
      const words = docType.split(/\s+/);
      words.forEach(w => {
        if (w.length > 2) {
          const r = new RegExp(`\\b${w}\\b`, 'gi');
          stripped = stripped.replace(r, '').trim();
        }
      });
    }
    // Clean leading/trailing hyphens, underscores, dots
    stripped = stripped.replace(/^[-_.\s]+|[-_.\s]+$/g, '').trim();
    if (stripped.length >= 3) {
      return stripped;
    }
  }
  return clean;
}

/* ==========================================================================
   V2 Print Studio Engine: Presets, Document Pool & Smart Preset Matching
   ========================================================================== */

const DOC_SYNONYM_MAP = {
  'PASSBOOK BANK': 'BANK PASSBOOK',
  'BANK PASSBOOK': 'BANK PASSBOOK',
  'CASTE VALIDITY CERTIFICATE': 'VALIDITY CERTIFICATE',
  'CASTE VALIDITY': 'VALIDITY CERTIFICATE',
  'VALIDITY CERTIFICATE': 'VALIDITY CERTIFICATE',
  'DOMICILE & NATIONALITY': 'NATIONALITY AND DOMICILE CERTIFICATE',
  'DOMICILE AND NATIONALITY': 'NATIONALITY AND DOMICILE CERTIFICATE',
  'DOMICILE AND NATIONALITY CERTIFICATE': 'NATIONALITY AND DOMICILE CERTIFICATE',
  'NATIONALITY AND DOMICILE CERTIFICATE': 'NATIONALITY AND DOMICILE CERTIFICATE',
  '10TH MARKSHEET CERTIFICATE': '10TH MARKSHEET CERTIFICATE',
  '10TH MARKSHEET': '10TH MARKSHEET CERTIFICATE',
  '12TH MARKSHEET CERTIFICATE': '12TH MARKSHEET CERTIFICATE',
  '12TH MARKSHEET': '12TH MARKSHEET CERTIFICATE',
  '12TH MARKSHEET CUM CERTIFICATE': '12TH MARKSHEET CUM CERTIFICATE',
  '12TH MARKSHEET AND PASSING CERTIFICATE': '12TH MARKSHEET CUM CERTIFICATE',
  '10TH MARKSHEET CUM CERTIFICATE': '10TH MARKSHEET CUM CERTIFICATE',
  '10TH MARKSHEET AND PASSING CERTIFICATE': '10TH MARKSHEET CUM CERTIFICATE',
  '12TH LEAVING CERTIFICATE': '12TH LEAVING CERTIFICATE',
  'LEAVING CERTIFICATE': '12TH LEAVING CERTIFICATE',
  '12TH LC': '12TH LEAVING CERTIFICATE',
  '10TH PASSING': '10TH PASSING CERTIFICATE',
  '12TH PASSING CUM CERTIFICATE': '12TH PASSING CERTIFICATE',
  '12TH PASSING CERTIFICATE': '12TH PASSING CERTIFICATE',
  '12TH PASSING': '12TH PASSING CERTIFICATE',
  'CET ALLOTMENT LETTER': 'CET ALLOTMENT LETTER',
  'CAP ALLOTMENT LETTER': 'CET ALLOTMENT LETTER',
  'CAP ALLOTMENT': 'CET ALLOTMENT LETTER',
  'AADHAR CARD': 'AADHAAR CARD',
  'PASSPORT PHOTO': 'PHOTO',
  'PASSPORT PHOTO (5 COPIES)': 'PHOTO'
};

export function isPrintableFile(filename = '') {
  const lower = String(filename || '').trim().toLowerCase();
  return PRINTABLE_EXTENSIONS.some(ext => lower.endsWith(ext));
}

export function normalizeFilenameForMatch(filename = '') {
  let clean = String(filename || '')
    .replace(/^.*[\\/]/, '')
    .replace(/\.[^/.]+$/, '')
    .replace(/\(\s*p\.\d+\s*\)/gi, ' ')
    .replace(/[_\-.,()/\\[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (!clean) return '';
  const words = clean.split(' ').map(w => DEFAULT_SPELLING_RULES[w] || w);
  return words.join(' ').trim();
}

export function canonicalizeDocKey(docName = '') {
  const upper = String(docName || '')
    .toUpperCase()
    .replace(/&/g, ' AND ')
    .replace(/\s+/g, ' ')
    .trim();
  const mapped = DOC_SYNONYM_MAP[upper] || upper;
  return masterRegistry.resolveCanonicalDocName(mapped) || mapped;
}

const PRINT_STUDIO_NOISE_WORDS = new Set([
  'COMPRESSED', 'COMPRESS', 'SPLIT', 'SPLITTED', 'MERGED', 'MERGE',
  'ROTATED', 'ROTATE', 'CLEANED', 'CLEAN', 'ENHANCED', 'ENHANCE',
  'OPTIMIZED', 'OPTIMIZE', 'SCANNED', 'SCAN', 'EDITED', 'OUTPUT',
  'PRINT', 'FINAL', 'DRAFT', 'NEW', 'OLD', 'COPY', 'DUPLICATE'
]);

const PRINT_STUDIO_STUB_WORDS = new Set([
  'CERTIFICATE', 'CERT', 'CARD', 'FORM', 'LETTER', 'ID', 'DOCUMENT', 'DOC', 'PAGE', 'COPY', 'PDF'
]);

export function stripPrintStudioNoiseTags(input = '') {
  let s = String(input || '').trim();
  if (!s) return '';
  s = s.replace(/\.(pdf|jpe?g|png|webp|tiff?|bmp)$/i, '');
  s = s.replace(/\(\s*\d+\s*\)/g, ' ').replace(/\[\s*\d+\s*\]/g, ' ');
  s = s
    .replace(/(?:^|[\s_-])\d{1,2}[-_/.]\d{1,2}[-_/.]\d{2,4}(?=$|[\s_-])/g, ' ')
    .replace(/(?:^|[\s_-])\d{4}[-_/.]\d{1,2}[-_/.]\d{1,2}(?=$|[\s_-])/g, ' ');
  s = s.replace(/(?:^|[\s_-])\d+(?:\.\d+)?\s*(?:KB|MB|GB)(?=$|[\s_-])/gi, ' ');
  const base = sanitizeDocBaseString(s);
  if (!base) return '';
  const words = base.split(' ').filter(Boolean);
  const filtered = words.filter(w => !PRINT_STUDIO_NOISE_WORDS.has(w));
  if (filtered.length === 0) return base;
  if (filtered.length === 1 && PRINT_STUDIO_STUB_WORDS.has(filtered[0]) && words.length > 1) {
    return base;
  }
  return filtered.join(' ').trim();
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function violatesStandardGuard(normalizedText, candidateOutputName) {
  const target = canonicalizeDocKey(candidateOutputName);
  const textHas10 = /\b(10th|10|ssc|dahavi)\b/i.test(normalizedText);
  const textHas11 = /\b(11th|11)\b/i.test(normalizedText);
  const textHas12 = /\b(12th|12|hsc|baravi)\b/i.test(normalizedText);

  if (/\b10TH\b/.test(target) && (textHas11 || textHas12) && !textHas10) return true;
  if (/\b11TH\b/.test(target) && (textHas10 || textHas12) && !textHas11) return true;
  if (/\b12TH\b/.test(target) && (textHas10 || textHas11) && !textHas12) return true;
  if (target === 'PASSING CERTIFICATE' && (textHas10 || textHas11 || textHas12)) return true;
  return false;
}

export function isPresetRuleMatch(presetDocName, candidateDocName) {
  const canonRule = canonicalizeDocKey(presetDocName);
  const canonCand = canonicalizeDocKey(candidateDocName);
  if (!canonRule || !canonCand) return false;
  if (canonRule === canonCand) return true;

  // Handle composite/alias links cleanly (e.g. 10TH MARKSHEET AND PASSING)
  const stripCert = (s) => s.replace(/\s+CERTIFICATE$/i, '').trim();
  if (stripCert(canonRule) === stripCert(canonCand)) return true;

  // Never allow 10th / 11th / 12th to cross-match
  const r10 = /\b10TH\b/.test(canonRule);
  const r11 = /\b11TH\b/.test(canonRule);
  const r12 = /\b12TH\b/.test(canonRule);
  const c10 = /\b10TH\b/.test(canonCand);
  const c11 = /\b11TH\b/.test(canonCand);
  const c12 = /\b12TH\b/.test(canonCand);
  if (r10 !== c10 || r11 !== c11 || r12 !== c12) return false;

  return false;
}

export class PrintStudioEngine {
  constructor() {
    this.presets = {};
    this.activePreset = DEFAULT_MASTER_PRESET_NAME;
    this.docPool = [];
    this.setConfigs = {};
  }

  init() {
    masterRegistry.init(true);
    this.loadDocPool();
    this.loadPresets();
    this.loadSetConfigs();
    return this;
  }

  loadDocPool() {
    masterRegistry.init();
    this.docPool = masterRegistry.getDocuments().map(d => ({
      id: d.id,
      outputName: d.officialName,
      shortcut: d.shortCode || '',
      keywords: Array.from(new Set([...(d.keywords || []), ...(d.aliases || []).map(a => a.toLowerCase())]))
    }));
    this.saveDocPool();
    return this.docPool;
  }

  saveDocPool() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(PRINT_STORAGE_KEYS.DOC_POOL, JSON.stringify(this.docPool));
    } catch (e) {
      console.warn('[PrintStudio] Failed saving doc pool:', e);
    }
  }

  loadPresets() {
    masterRegistry.init();
    this.presets = masterRegistry.getPresetsMap();
    const names = Object.keys(this.presets);
    const savedActive = typeof localStorage !== 'undefined'
      ? localStorage.getItem(PRINT_STORAGE_KEYS.ACTIVE_PRESET)
      : '';
    if (savedActive && this.presets[savedActive]) {
      this.activePreset = savedActive;
    } else if (this.presets[masterRegistry.getActivePresetName()]) {
      this.activePreset = masterRegistry.getActivePresetName();
    } else {
      this.activePreset = this.presets[DEFAULT_MASTER_PRESET_NAME]
        ? DEFAULT_MASTER_PRESET_NAME
        : (names[0] || DEFAULT_MASTER_PRESET_NAME);
    }
    this.savePresets();
    return this.presets;
  }

  _mergeExternalPresetsInto(targetMap) {
    if (typeof localStorage === 'undefined') return 0;
    let addedCount = 0;

    // 1. Read Bulk Renamer Checklists / Presets
    for (const key of ['checklists', 'docmitra_rename_presets']) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') continue;
        for (const [pName, items] of Object.entries(parsed)) {
          if (!Array.isArray(items) || items.length === 0) continue;
          const cleanName = String(pName).toUpperCase().trim();
          if (LEGACY_BUILTIN_PRINT_PRESETS.has(cleanName)) continue;
          const normalizedDocs = items
            .map(entry => Array.isArray(entry) ? String(entry[0] || '') : String(entry?.name || entry || ''))
            .map(s => s.toUpperCase().trim())
            .filter(Boolean);
          if (normalizedDocs.length > 0 && !targetMap[cleanName]) {
            targetMap[cleanName] = Array.from(new Set(normalizedDocs));
            addedCount++;
          }
        }
      } catch {
        // Safe ignore
      }
    }

    // 2. Read Document Register Presets
    try {
      const rawDocReg = localStorage.getItem('docmitra_docreg_presets');
      if (rawDocReg) {
        const parsed = JSON.parse(rawDocReg);
        if (parsed && typeof parsed === 'object') {
          for (const [pName, items] of Object.entries(parsed)) {
            if (!Array.isArray(items) || items.length === 0) continue;
            const cleanName = String(pName).toUpperCase().trim();
            if (LEGACY_BUILTIN_PRINT_PRESETS.has(cleanName)) continue;
            const normalizedDocs = items.map(s => String(s || '').toUpperCase().trim()).filter(Boolean);
            if (normalizedDocs.length > 0 && !targetMap[cleanName]) {
              targetMap[cleanName] = Array.from(new Set(normalizedDocs));
              addedCount++;
            }
          }
        }
      }
    } catch {
      // Safe ignore
    }

    return addedCount;
  }

  syncExternalPresets() {
    const before = Object.keys(this.presets).length;
    this._mergeExternalPresetsInto(this.presets);
    masterRegistry.batchUpsertPresets(this.presets);
    this.presets = masterRegistry.getPresetsMap();
    this.savePresets();
    return Object.keys(this.presets).length - before;
  }

  savePresets() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(PRINT_STORAGE_KEYS.PRESETS, JSON.stringify(this.presets));
      localStorage.setItem(PRINT_STORAGE_KEYS.ACTIVE_PRESET, this.activePreset);
    } catch (e) {
      console.warn('[PrintStudio] Failed saving presets:', e);
    }
  }

  getPresetNames() {
    return Object.keys(this.presets);
  }

  getPresetDocs(presetName = this.activePreset) {
    return [...(this.presets[presetName] || [])];
  }

  setActivePreset(presetName) {
    if (!this.presets[presetName]) return false;
    this.activePreset = presetName;
    masterRegistry.setActivePreset(presetName);
    this.savePresets();
    return true;
  }

  sanitizeDocTitle(rawInput, extraStudentTokens = null) {
    const raw = typeof rawInput === 'string'
      ? rawInput
      : (rawInput?.docType || rawInput?.name || rawInput?.officialName || '');
    const sourceForMatch = (typeof rawInput === 'object' && rawInput?.name) ? rawInput.name : raw;

    // #1 Priority: Match directly against Master Document List (Official Name, ShortCode, Keywords)
    const directCandidates = [sourceForMatch, raw].filter((v, idx, arr) => v && arr.indexOf(v) === idx);
    for (const candidate of directCandidates) {
      const match = this.resolveDocumentMatch(candidate);
      if (match?.matchedDocType) {
        return masterRegistry.resolveDocTitleForPreset(match.matchedDocType, extraStudentTokens);
      }
    }

    // #2 Strip Print Studio noise tags (COMPRESSED, SPLIT, 300KB, COPY, (1), Dates) & re-check Master Document List
    const noiseCleaned = stripPrintStudioNoiseTags(raw) || stripPrintStudioNoiseTags(sourceForMatch);
    if (noiseCleaned) {
      const strippedMatch = this.resolveDocumentMatch(noiseCleaned);
      if (strippedMatch?.matchedDocType) {
        return masterRegistry.resolveDocTitleForPreset(strippedMatch.matchedDocType, extraStudentTokens);
      }
    }

    // #3 Strip known/cross-file student tokens & resolve cleanly for Preset-only storage
    const cleanBase = noiseCleaned || sanitizeDocBaseString(raw);
    const noStudent = stripStudentTokensFromDocTitle(cleanBase, extraStudentTokens);
    return masterRegistry.resolveDocTitleForPreset(noStudent || cleanBase, extraStudentTokens);
  }

  sanitizeDocsForPreset(items = [], extraHints = []) {
    const list = Array.isArray(items) ? items : [];
    const batchStrings = [];
    const extractedStudents = [...(Array.isArray(extraHints) ? extraHints : [])];

    list.forEach(item => {
      if (typeof item === 'string') {
        const cleaned = stripPrintStudioNoiseTags(item) || item;
        if (cleaned.trim()) batchStrings.push(cleaned);
        const m = this.resolveDocumentMatch(item);
        if (m?.studentName) extractedStudents.push(m.studentName);
      } else if (item && typeof item === 'object') {
        const rawLabel = item.docType || item.officialName || item.name || '';
        const rawFile = item.name || rawLabel;
        const cleanFile = stripPrintStudioNoiseTags(rawFile) || rawFile;
        const cleanLabel = stripPrintStudioNoiseTags(rawLabel) || rawLabel;
        if (cleanFile) batchStrings.push(cleanFile);
        if (cleanLabel && cleanLabel !== cleanFile) batchStrings.push(cleanLabel);
        if (item.studentName) extractedStudents.push(item.studentName);
        if (rawFile) {
          const m = this.resolveDocumentMatch(rawFile);
          if (m?.studentName) extractedStudents.push(m.studentName);
        }
      }
    });

    const studentTokens = collectStudentTokens({
      students: masterRegistry.getStudents(),
      batchStrings,
      extraTokens: extractedStudents
    });

    return list.map(item => this.sanitizeDocTitle(item, studentTokens)).filter(Boolean);
  }

  createPreset(name, docs = []) {
    const clean = String(name || '').toUpperCase().trim();
    if (!clean || this.presets[clean]) return false;
    const uniqueDocs = Array.from(new Set(this.sanitizeDocsForPreset(docs)));
    masterRegistry.upsertPreset(clean, uniqueDocs, true, { autoRegisterDocs: false });
    this.presets = masterRegistry.getPresetsMap();
    this.activePreset = clean;
    this.loadDocPool();
    this.savePresets();
    return clean;
  }

  updatePresetDocs(presetName = this.activePreset, docs = []) {
    const cleanName = String(presetName || '').toUpperCase().trim();
    if (!cleanName) return false;
    const uniqueDocs = Array.from(new Set(this.sanitizeDocsForPreset(docs)));
    masterRegistry.upsertPreset(cleanName, uniqueDocs, true, { autoRegisterDocs: false });
    this.presets = masterRegistry.getPresetsMap();
    this.activePreset = cleanName;
    this.loadDocPool();
    this.savePresets();
    return true;
  }

  mergeQueueIntoPresetDocs(presetName = this.activePreset, queueDocs = []) {
    const existing = this.getPresetDocs(presetName)
      .map(d => masterRegistry.resolveDocTitleForPreset(d))
      .filter(Boolean);
    const cleanQueue = Array.from(new Set(this.sanitizeDocsForPreset(queueDocs)));
    if (existing.length === 0) return cleanQueue;
    if (cleanQueue.length === 0) return existing;

    // Preserve all existing preset checklist items while honoring reordered queue slots & newly inserted extra docs
    const existingSet = new Set(existing);
    const reorderedExisting = cleanQueue.filter(d => existingSet.has(d));
    const reorderedSet = new Set(reorderedExisting);

    const merged = [];
    let rCursor = 0;
    for (const exDoc of existing) {
      if (reorderedSet.has(exDoc)) {
        if (rCursor < reorderedExisting.length) {
          merged.push(reorderedExisting[rCursor++]);
        }
      } else {
        merged.push(exDoc);
      }
    }
    while (rCursor < reorderedExisting.length) {
      merged.push(reorderedExisting[rCursor++]);
    }

    // Insert brand-new extra docs right after their preceding queued neighbor (or at start)
    for (let i = 0; i < cleanQueue.length; i++) {
      const qDoc = cleanQueue[i];
      if (existingSet.has(qDoc)) continue;
      const prevInQueue = i > 0 ? cleanQueue[i - 1] : null;
      const anchorIdx = prevInQueue ? merged.indexOf(prevInQueue) : -1;
      if (anchorIdx !== -1) {
        merged.splice(anchorIdx + 1, 0, qDoc);
      } else {
        const nextExisting = cleanQueue.slice(i + 1).find(d => merged.includes(d));
        const nextIdx = nextExisting ? merged.indexOf(nextExisting) : merged.length;
        merged.splice(nextIdx, 0, qDoc);
      }
    }

    return Array.from(new Set(merged));
  }

  createAutoNumberedSetPreset(basePresetName = this.activePreset, docs = [], setConfig = {}) {
    const rawBase = String(basePresetName || 'CUSTOM PRESET').toUpperCase().trim() || 'CUSTOM PRESET';
    const stripped = rawBase.replace(/\s+\d+$/, '').trim();
    const baseRoot = (stripped && stripped !== rawBase && this.presets[stripped]) ? stripped : rawBase;
    let suffix = 2;
    let candidate = `${baseRoot} ${suffix}`;
    while (this.presets[candidate]) {
      suffix++;
      candidate = `${baseRoot} ${suffix}`;
    }

    const fallbackDocs = (Array.isArray(docs) && docs.length > 0)
      ? docs
      : (this.presets[rawBase] || []);
    const uniqueDocs = Array.from(new Set(this.sanitizeDocsForPreset(fallbackDocs)));

    masterRegistry.upsertPreset(candidate, uniqueDocs, true, { autoRegisterDocs: false });
    this.presets = masterRegistry.getPresetsMap();
    this.setConfigs[candidate] = this.normalizeSetConfig(setConfig);
    this.activePreset = candidate;
    this.savePresets();
    this.saveSetConfigs();
    return candidate;
  }

  duplicatePreset(sourceName, newName) {
    const srcDocs = this.presets[sourceName];
    if (!srcDocs) return false;
    let target = String(newName || `${sourceName} COPY`).toUpperCase().trim();
    if (!target) return false;
    let suffix = 2;
    while (this.presets[target]) {
      target = `${String(newName || `${sourceName} COPY`).toUpperCase().trim()} ${suffix}`;
      suffix++;
    }
    masterRegistry.upsertPreset(target, [...srcDocs], true, { autoRegisterDocs: false });
    this.presets = masterRegistry.getPresetsMap();
    if (this.setConfigs[sourceName]) {
      this.setConfigs[target] = JSON.parse(JSON.stringify(this.setConfigs[sourceName]));
    }
    this.activePreset = target;
    this.savePresets();
    this.saveSetConfigs();
    return target;
  }

  renamePreset(oldName, newName) {
    const cleanNew = String(newName || '').toUpperCase().trim();
    if (!this.presets[oldName] || !cleanNew || (cleanNew !== oldName && this.presets[cleanNew])) return false;
    if (cleanNew === oldName) return true;
    masterRegistry.renamePreset(oldName, cleanNew);
    this.presets = masterRegistry.getPresetsMap();
    this.loadSetConfigs();
    if (this.activePreset === oldName) this.activePreset = cleanNew;
    this.savePresets();
    return true;
  }

  deletePreset(name) {
    const keys = Object.keys(this.presets);
    if (keys.length <= 1 || !this.presets[name]) return false;
    masterRegistry.deletePreset(name);
    this.presets = masterRegistry.getPresetsMap();
    if (this.setConfigs[name]) {
      delete this.setConfigs[name];
      this.saveSetConfigs();
    }
    if (this.activePreset === name) {
      this.activePreset = masterRegistry.getActivePresetName() || Object.keys(this.presets)[0];
    }
    this.savePresets();
    return true;
  }

  addDocToPreset(presetName, docName) {
    if (!this.presets[presetName]) return false;
    const cleanDoc = masterRegistry.resolveCanonicalDocName(docName);
    if (!cleanDoc) return false;
    if (this.presets[presetName].some(d => d.toUpperCase() === cleanDoc)) return false;
    const nextList = [...this.presets[presetName], cleanDoc];
    masterRegistry.upsertPreset(presetName, nextList, false);
    this.presets = masterRegistry.getPresetsMap();
    this.loadDocPool();
    this.savePresets();
    return true;
  }

  removeDocFromPreset(presetName, idx) {
    const list = this.presets[presetName];
    if (!list || idx < 0 || idx >= list.length) return false;
    const nextList = list.filter((_, i) => i !== idx);
    masterRegistry.upsertPreset(presetName, nextList, false);
    this.presets = masterRegistry.getPresetsMap();
    this.savePresets();
    return true;
  }

  reorderPresetDocs(presetName, fromIdx, toIdx) {
    const list = this.presets[presetName];
    if (!list || fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) return false;
    if (fromIdx === toIdx) return true;
    const nextList = [...list];
    const [moved] = nextList.splice(fromIdx, 1);
    nextList.splice(toIdx, 0, moved);
    masterRegistry.upsertPreset(presetName, nextList, false);
    this.presets = masterRegistry.getPresetsMap();
    this.savePresets();
    return true;
  }

  addDocumentType({ outputName, shortcut = '', keywords = [] }) {
    const cleanName = String(outputName || '').toUpperCase().trim();
    if (!cleanName) return null;
    const existing = this.docPool.find(d => d.outputName.toUpperCase() === cleanName);
    if (existing) return existing;

    const cleanShortcut = String(shortcut || '').toUpperCase().trim();
    const kwList = Array.from(new Set([
      ...(cleanShortcut ? [cleanShortcut.toLowerCase()] : []),
      cleanName.toLowerCase(),
      ...(Array.isArray(keywords) ? keywords : String(keywords || '').split(',')).map(k => k.trim().toLowerCase()).filter(Boolean)
    ]));
    const saved = masterRegistry.upsertDocument({
      id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      officialName: cleanName,
      shortCode: cleanShortcut,
      keywords: kwList
    });
    this.loadDocPool();
    return this.docPool.find(d => d.id === saved?.id || d.outputName === cleanName) || null;
  }

  updateDocumentType(docId, { outputName, shortcut = '', keywords = [] }) {
    const existing = this.docPool.find(d => d.id === docId);
    if (!existing) return false;
    const oldName = existing.outputName;
    const cleanName = String(outputName || oldName).toUpperCase().trim();
    const cleanShortcut = String(shortcut || '').toUpperCase().trim();
    const kwList = Array.from(new Set([
      ...(cleanShortcut ? [cleanShortcut.toLowerCase()] : []),
      cleanName.toLowerCase(),
      ...(Array.isArray(keywords) ? keywords : String(keywords || '').split(',')).map(k => k.trim().toLowerCase()).filter(Boolean)
    ]));
    masterRegistry.upsertDocument({
      id: docId,
      oldName,
      officialName: cleanName,
      shortCode: cleanShortcut,
      keywords: kwList
    });
    this.loadDocPool();
    this.presets = masterRegistry.getPresetsMap();
    this.loadSetConfigs();
    this.savePresets();
    return true;
  }

  deleteDocumentType(docId) {
    const ok = masterRegistry.deleteDocument(docId);
    if (!ok) return false;
    this.loadDocPool();
    return true;
  }

  resolveDocumentMatch(filename = '', extraPresetRules = null) {
    const normalized = normalizeFilenameForMatch(filename);
    if (!normalized) return { matchedDocType: '', confidence: 0, matchedKeyword: '', studentName: '' };

    // Build flattened sorted candidates from Master Document List (#1 Priority):
    // exact full filename shortcuts first, then longest keyword/outputName
    const candidates = [];
    for (const item of this.docPool) {
      if (item.shortcut) {
        const scLower = item.shortcut.toLowerCase();
        candidates.push({
          item,
          kw: scLower,
          isShortcut: true,
          len: normalized === scLower ? scLower.length + 200 : scLower.length
        });
      }
      (item.keywords || []).forEach(kw => {
        const cleanKw = String(kw || '').trim().toLowerCase();
        if (cleanKw) candidates.push({ item, kw: cleanKw, isShortcut: false, len: cleanKw.length });
      });
      candidates.push({ item, kw: item.outputName.toLowerCase(), isShortcut: false, len: item.outputName.length + 0.5 });
    }
    candidates.sort((a, b) => b.len - a.len);

    for (const cand of candidates) {
      if (violatesStandardGuard(normalized, cand.item.outputName)) continue;
      const re = new RegExp(`(?:^|\\b)${escapeRegex(cand.kw)}(?:$|\\b)`, 'i');
      if (re.test(normalized)) {
        const remainder = stripPrintStudioNoiseTags(normalized.replace(re, ' ')) || '';
        return {
          matchedDocType: cand.item.outputName,
          confidence: cand.isShortcut ? 100 : 95,
          matchedKeyword: cand.kw,
          studentName: remainder
        };
      }
    }

    // Fallback to document-matcher.js regex dictionary
    const evalRes = evaluateMatch(filename);
    if (evalRes && evalRes.docType) {
      const canonical = masterRegistry.resolveCanonicalDocName(evalRes.docType.toUpperCase()) || evalRes.docType.toUpperCase();
      return {
        matchedDocType: canonical,
        confidence: evalRes.confidence || 85,
        matchedKeyword: evalRes.matchedKeyword || '',
        studentName: stripPrintStudioNoiseTags(extractStudentName(filename)) || ''
      };
    }

    // Print-Studio-Only Fallback: match against active/supplied Preset rules (for custom preset-only docs not in Master Pool)
    const cleanNoise = stripPrintStudioNoiseTags(filename);
    const normClean = normalizeFilenameForMatch(cleanNoise || filename);
    const activeRules = Array.isArray(extraPresetRules)
      ? extraPresetRules
      : (Array.isArray(this.presets?.[this.activePreset]) ? this.presets[this.activePreset] : []);
    if (normClean && activeRules.length > 0) {
      const sortedRules = [...activeRules].sort((a, b) => String(b).length - String(a).length);
      for (const rule of sortedRules) {
        const cleanRule = String(rule || '').trim();
        if (!cleanRule) continue;
        if (violatesStandardGuard(normClean, cleanRule)) continue;
        const ruleLower = cleanRule.toLowerCase();
        const re = new RegExp(`(?:^|\\b)${escapeRegex(ruleLower)}(?:$|\\b)`, 'i');
        if (re.test(normClean)) {
          const remainder = stripPrintStudioNoiseTags(normClean.replace(re, ' ')) || '';
          return {
            matchedDocType: cleanRule,
            confidence: 88,
            matchedKeyword: ruleLower,
            studentName: remainder
          };
        }
      }
    }

    return { matchedDocType: '', confidence: 0, matchedKeyword: '', studentName: '' };
  }

  filterAndSequenceFiles(rawFiles = [], presetName = this.activePreset) {
    const rules = this.presets[presetName] || [];
    const printable = (rawFiles || []).filter(f => isPrintableFile(f?.name || f?.path || ''));
    const matchedEntries = [];
    const skippedFiles = [];
    const matchedPresetIndices = new Set();

    const seenRuleIdx = new Set();
    const seenCanonDoc = new Set();
    const seenFileSig = new Set();

    for (const file of printable) {
      const fileSig = String(file.path || file.name || '').toLowerCase().trim();
      if (fileSig && seenFileSig.has(fileSig)) {
        skippedFiles.push({ file, reason: 'Duplicate file skipped (use Queue copies or Sets)' });
        continue;
      }

      const res = this.resolveDocumentMatch(file.name, rules);
      if (!res.matchedDocType) {
        skippedFiles.push({ file, reason: 'Unrecognized document type' });
        continue;
      }

      let ruleIdx = rules.findIndex(ruleName => isPresetRuleMatch(ruleName, res.matchedDocType));
      let viaLinked = false;
      if (ruleIdx === -1) {
        const linkedHit = masterRegistry.findLinkedPresetRuleIndex(res.matchedDocType, rules);
        if (linkedHit.ruleIndex !== -1) {
          ruleIdx = linkedHit.ruleIndex;
          viaLinked = true;
        }
      }
      if (ruleIdx === -1) {
        skippedFiles.push({ file, matchedDocType: res.matchedDocType, reason: `Not in "${presetName}" preset` });
        continue;
      }

      const canonicalMatch = masterRegistry.resolveCanonicalDocName(res.matchedDocType) || res.matchedDocType;
      const canonKey = viaLinked
        ? canonicalizeDocKey(canonicalMatch)
        : canonicalizeDocKey(rules[ruleIdx] || canonicalMatch);
      if ((!viaLinked && seenRuleIdx.has(ruleIdx)) || (canonKey && seenCanonDoc.has(canonKey))) {
        skippedFiles.push({ file, matchedDocType: res.matchedDocType, reason: 'Duplicate document skipped (use Queue copies or Sets)' });
        continue;
      }

      if (fileSig) seenFileSig.add(fileSig);
      if (!viaLinked) seenRuleIdx.add(ruleIdx);
      if (canonKey) seenCanonDoc.add(canonKey);

      matchedPresetIndices.add(ruleIdx);
      matchedEntries.push({
        file,
        ruleIdx,
        presetLabel: viaLinked ? canonicalMatch : rules[ruleIdx],
        matchedDocType: canonicalMatch,
        confidence: res.confidence,
        studentName: res.studentName,
        viaLinked
      });
    }

    matchedEntries.sort((a, b) => {
      if (a.ruleIdx !== b.ruleIdx) return a.ruleIdx - b.ruleIdx;
      return String(a.file.name || '').localeCompare(String(b.file.name || ''), undefined, { numeric: true, sensitivity: 'base' });
    });

    return {
      presetName,
      totalScanned: printable.length,
      presetDocsCount: rules.length,
      matchedPresetDocsCount: matchedPresetIndices.size,
      matchedEntries,
      skippedFiles
    };
  }

  loadSetConfigs() {
    let loaded = {};
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(PRINT_STORAGE_KEYS.SET_CONFIGS);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') loaded = parsed;
        }
      } catch (e) {
        console.warn('[PrintStudio] Failed reading set configs:', e);
      }
    }
    this.setConfigs = loaded;
    return this.setConfigs;
  }

  saveSetConfigs() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(PRINT_STORAGE_KEYS.SET_CONFIGS, JSON.stringify(this.setConfigs));
    } catch (e) {
      console.warn('[PrintStudio] Failed saving set configs:', e);
    }
  }

  normalizeSetConfig(config = null) {
    const safeCount = Math.max(1, Math.min(10, parseInt(config?.setCount, 10) || 1));
    const insertSeparator = Boolean(config?.insertSeparator);
    const rawSets = Array.isArray(config?.sets) ? config.sets : [];
    const allExcluded = rawSets.flatMap(s => (Array.isArray(s?.excludedDocs) ? s.excludedDocs : []));
    const exStudentTokens = collectStudentTokens({
      students: masterRegistry.getStudents(),
      batchStrings: allExcluded
    });
    const sets = [];
    for (let i = 0; i < safeCount; i++) {
      const existing = rawSets[i] || {};
      const excludedDocs = Array.isArray(existing.excludedDocs)
        ? Array.from(new Set(
          existing.excludedDocs
            .map(d => this.sanitizeDocTitle(d, exStudentTokens))
            .filter(Boolean)
        ))
        : [];
      sets.push({ label: `Set ${i + 1}`, excludedDocs });
    }
    return { setCount: safeCount, insertSeparator, sets };
  }

  getPresetSetConfig(presetName = this.activePreset) {
    const key = String(presetName || this.activePreset || '').trim();
    if (key) {
      const fresh = masterRegistry.getPresetPrintSetConfig(key);
      if (fresh) {
        this.setConfigs[key] = fresh;
        return this.normalizeSetConfig(fresh);
      }
    }
    return this.normalizeSetConfig(this.setConfigs[presetName]);
  }

  savePresetSetConfig(presetName = this.activePreset, config = {}) {
    if (!presetName) return this.normalizeSetConfig({ setCount: 1, insertSeparator: false });
    const clean = this.normalizeSetConfig(config);
    this.setConfigs[presetName] = clean;
    this.saveSetConfigs();
    masterRegistry.savePresetPrintSetConfig(presetName, clean, true);
    return this.getPresetSetConfig(presetName);
  }

  resetPresetSetConfig(presetName = this.activePreset) {
    if (!presetName) return this.normalizeSetConfig({ setCount: 1, insertSeparator: true });
    delete this.setConfigs[presetName];
    this.saveSetConfigs();
    masterRegistry.resetPresetPrintSets(presetName);
    return this.getPresetSetConfig(presetName);
  }

  analyzeQueueAgainstPreset(loadedDocs = [], presetName = this.activePreset) {
    const presetRules = this.getPresetDocs(presetName);
    const safeDocs = Array.isArray(loadedDocs) ? loadedDocs : [];

    if (safeDocs.length === 0) {
      return {
        presetName,
        presetRules,
        loadedStates: [],
        matchedCount: 0,
        linkedCount: 0,
        extraCount: 0,
        missingRules: [],
        linkedSatisfiedRules: [],
        displaySlots: []
      };
    }

    const matchedRuleSet = new Set();
    const docMatchRuleIdx = new Array(safeDocs.length).fill(-1);
    const loadedStates = safeDocs.map((doc, idx) => {
      const docTitle = doc?.docType || doc?.name || '';
      const rIdx = presetRules.findIndex(ruleName =>
        isPresetRuleMatch(ruleName, docTitle) || canonicalizeDocKey(ruleName) === canonicalizeDocKey(docTitle)
      );
      if (rIdx !== -1) {
        matchedRuleSet.add(rIdx);
        docMatchRuleIdx[idx] = rIdx;
      }
      return {
        docIdx: idx,
        inPreset: rIdx !== -1,
        presetRuleIndex: rIdx
      };
    });

    const loadedTitles = safeDocs.map(doc => doc?.docType || doc?.name || '').filter(Boolean);
    const linkedRuleMap = new Map();
    const missingRuleMap = new Map();
    const contributingLinkedDocs = new Set();
    const missingRules = [];
    const seenMissingCanon = new Set();
    const loadedCanonSet = new Set(
      loadedTitles.map(t => masterRegistry.resolveCanonicalDocName(t)).filter(Boolean)
    );

    presetRules.forEach((ruleName, idx) => {
      if (!matchedRuleSet.has(idx)) {
        const linkInfo = masterRegistry.resolveSatisfiedDocInfo(ruleName, loadedTitles);
        if (linkInfo.satisfied) {
          linkedRuleMap.set(idx, {
            ruleName,
            presetIndex: idx,
            viaDoc: linkInfo.viaDoc,
            reason: linkInfo.reason
          });
          // Mark any loaded combined/part doc contributing to this link as fulfilling preset (not red EXTRA)
          (linkInfo.contributingDocs || []).forEach(cDoc => {
            if (cDoc) contributingLinkedDocs.add(cDoc);
          });
          safeDocs.forEach(d => {
            const cDoc = masterRegistry.resolveCanonicalDocName(d?.docType || d?.name || '');
            if (cDoc && (linkInfo.viaDoc === cDoc || linkInfo.viaDoc.split(' + ').includes(cDoc))) {
              contributingLinkedDocs.add(cDoc);
            }
          });
        } else {
          // Mark any loaded single part contributing toward an unfulfilled combined rule as valid (not red EXTRA)
          (linkInfo.contributingDocs || []).forEach(cDoc => {
            if (cDoc) contributingLinkedDocs.add(cDoc);
          });

          const isCombinedExpanded = linkInfo.matchType === 'partial-combined' || linkInfo.matchType === 'unfulfilled-combined';
          const candidates = (Array.isArray(linkInfo.missingDocs) && linkInfo.missingDocs.length > 0)
            ? linkInfo.missingDocs
            : [ruleName];

          const slotMissing = [];
          candidates.forEach(missDoc => {
            const missCanon = masterRegistry.resolveCanonicalDocName(missDoc) || missDoc;
            if (!missCanon || seenMissingCanon.has(missCanon)) return;
            if (loadedCanonSet.has(missCanon) || masterRegistry.resolveSatisfiedDocInfo(missCanon, loadedTitles).satisfied) {
              return;
            }
            seenMissingCanon.add(missCanon);
            const entry = {
              ruleName: isCombinedExpanded ? missCanon : ruleName,
              presetIndex: idx,
              fromCombinedRule: isCombinedExpanded ? ruleName : ''
            };
            missingRules.push(entry);
            slotMissing.push(entry);
          });

          if (slotMissing.length > 0) {
            missingRuleMap.set(idx, slotMissing);
          }
        }
      }
    });

    loadedStates.forEach((st, idx) => {
      if (!st.inPreset) {
        const cDoc = masterRegistry.resolveCanonicalDocName(safeDocs[idx]?.docType || safeDocs[idx]?.name || '');
        if (cDoc && contributingLinkedDocs.has(cDoc)) {
          st.inPreset = true;
          st.viaLinkedContributor = true;
        }
      }
    });

    const emittedSlots = new Set();
    const displaySlots = [];
    let ruleCursor = 0;

    const pushGapSlot = (m) => {
      if (linkedRuleMap.has(m)) {
        const lInfo = linkedRuleMap.get(m);
        displaySlots.push({
          isMissingDummy: false,
          isLinkedOk: true,
          docType: presetRules[m],
          presetIndex: m,
          viaDoc: lInfo.viaDoc,
          reason: lInfo.reason
        });
      } else if (missingRuleMap.has(m)) {
        missingRuleMap.get(m).forEach((mEntry) => {
          displaySlots.push({
            isMissingDummy: true,
            isLinkedOk: false,
            docType: mEntry.ruleName,
            presetIndex: m,
            fromCombinedRule: mEntry.fromCombinedRule || ''
          });
        });
      }
    };

    safeDocs.forEach((doc, idx) => {
      const rIdx = docMatchRuleIdx[idx];
      if (rIdx !== -1 && rIdx >= ruleCursor) {
        for (let m = ruleCursor; m < rIdx; m++) {
          if (!matchedRuleSet.has(m) && !emittedSlots.has(m)) {
            emittedSlots.add(m);
            pushGapSlot(m);
          }
        }
        ruleCursor = rIdx + 1;
      }
      displaySlots.push({
        isMissingDummy: false,
        isLinkedOk: false,
        docIdx: idx,
        doc,
        inPreset: Boolean(loadedStates[idx]?.inPreset),
        presetRuleIndex: rIdx
      });
    });

    for (let m = 0; m < presetRules.length; m++) {
      if (!matchedRuleSet.has(m) && !emittedSlots.has(m)) {
        emittedSlots.add(m);
        pushGapSlot(m);
      }
    }

    return {
      presetName,
      presetRules,
      loadedStates,
      matchedCount: matchedRuleSet.size,
      linkedCount: linkedRuleMap.size,
      extraCount: loadedStates.filter(s => !s.inPreset).length,
      missingRules,
      linkedSatisfiedRules: Array.from(linkedRuleMap.values()),
      displaySlots
    };
  }

  resolveSetPrintSequence(docs = [], setConfig = null) {
    const cfg = this.normalizeSetConfig(setConfig || this.getPresetSetConfig());
    const safeDocs = Array.isArray(docs) ? docs : [];
    const items = [];
    let activeSetsCount = 0;
    let totalDocItems = 0;
    let separatorPagesCount = 0;

    for (let s = 0; s < cfg.setCount; s++) {
      const setObj = cfg.sets[s] || { label: `Set ${s + 1}`, excludedDocs: [] };
      const excluded = setObj.excludedDocs || [];
      const includedDocs = safeDocs.filter(doc => {
        const docTitle = doc?.docType || doc?.name || '';
        return !excluded.some(ex => isPresetRuleMatch(ex, docTitle) || canonicalizeDocKey(ex) === canonicalizeDocKey(docTitle));
      });

      if (includedDocs.length === 0) continue;

      if (activeSetsCount > 0 && cfg.insertSeparator) {
        separatorPagesCount++;
        items.push({
          isSeparator: true,
          setNumber: s + 1,
          setLabel: setObj.label || `Set ${s + 1}`,
          cornerText: '.'
        });
      }

      activeSetsCount++;
      includedDocs.forEach(doc => {
        const copies = Math.max(1, Math.min(5, parseInt(doc?.copies, 10) || 1));
        for (let c = 0; c < copies; c++) {
          totalDocItems++;
          items.push({
            isSeparator: false,
            setNumber: s + 1,
            setLabel: setObj.label || `Set ${s + 1}`,
            copyIndex: c + 1,
            totalCopies: copies,
            doc
          });
        }
      });
    }

    return {
      items,
      summary: {
        configuredSets: cfg.setCount,
        activeSetsCount,
        totalDocItems,
        separatorPagesCount
      }
    };
  }
}
