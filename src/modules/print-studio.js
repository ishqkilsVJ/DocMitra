/* ==========================================================================
   ClerkMaster — Document Print Studio (क्रमिक प्रिंट स्टुडिओ)
   1-Page Portrait Sequence, Multi-Preset Engine, Duplex & Smart Hybrid Printing
   ========================================================================== */

import { DEFAULT_SPELLING_RULES } from '../core/constants.js';
import { evaluateMatch } from '../libraries/document-matcher.js';
import { showToast } from '../ui/ui-library.js';
import { masterRegistry, DEFAULT_MASTER_PRESET_NAME } from '../core/master-registry.js';

export const PRINT_STORAGE_KEYS = {
  PRESETS: 'docmitra_print_presets',
  ACTIVE_PRESET: 'docmitra_print_active_preset',
  DOC_POOL: 'docmitra_print_doc_pool',
  SET_CONFIGS: 'docmitra_print_set_configs'
};

export const PRINTABLE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

export const DEFAULT_PRINT_DOC_POOL = [
  { id: 'aadhaar-card', outputName: 'AADHAAR CARD', shortcut: 'ADR', keywords: ['aadhaar card', 'aadhaar', 'aadhar card', 'aadhar', 'adhar', 'aadhhar', 'uid', 'adr'] },
  { id: '10th-marksheet', outputName: '10TH MARKSHEET CERTIFICATE', shortcut: '10MC', keywords: ['10th marksheet certificate', '10th marksheet', 'ssc marksheet', '10 marksheet', '10th mark', 'dahavi marksheet', '10m', '10mc'] },
  { id: '10th-passing', outputName: '10TH PASSING CERTIFICATE', shortcut: '10P', keywords: ['10th passing certificate', '10th passing', 'ssc passing', '10 passing', '10p'] },
  { id: '12th-marksheet', outputName: '12TH MARKSHEET CERTIFICATE', shortcut: '12MC', keywords: ['12th marksheet certificate', '12th marksheet', 'hsc marksheet', '12 marksheet', '12th mark', 'baravi marksheet', '12th marksheet cum certificate', '12m', '12mc'] },
  { id: '12th-passing-cum', outputName: '12TH PASSING CUM CERTIFICATE', shortcut: '12PC', keywords: ['12th passing cum certificate', '12th passing cum', '12th passing certificate', '12th passing', 'hsc passing', '12 passing', '12pc', '12p'] },
  { id: '12th-lc', outputName: '12TH LEAVING CERTIFICATE', shortcut: '12LC', keywords: ['12th leaving certificate', '12th lc', '12 lc', 'leaving certificate', 'school leaving', 'college leaving', '12th tc', 'transfer certificate', '12lc'] },
  { id: 'caste-certificate', outputName: 'CASTE CERTIFICATE', shortcut: 'CST', keywords: ['caste certificate', 'caste', 'cast certificate', 'cast', 'jati', 'cst'] },
  { id: 'validity-certificate', outputName: 'CASTE VALIDITY CERTIFICATE', shortcut: 'VLD', keywords: ['caste validity certificate', 'caste validity', 'validity certificate', 'validity', 'cvc', 'vld', 'val', 'tribe validity'] },
  { id: 'domicile-nationality', outputName: 'DOMICILE AND NATIONALITY CERTIFICATE', shortcut: 'DM', keywords: ['domicile and nationality certificate', 'domicile and nationality', 'domicile nationality', 'nationality and domicile', 'nationality domicile', 'domicile certificate', 'nationality certificate', 'domnat', 'natdom', 'dm'] },
  { id: 'income-certificate', outputName: 'INCOME CERTIFICATE', shortcut: 'INC', keywords: ['income certificate', 'tahsildar income', 'income', 'utpann', 'inc'] },
  { id: 'cet-application-form', outputName: 'CET APPLICATION FORM', shortcut: 'CETAF', keywords: ['cet application form', 'cet application', 'cet admit card', 'application confirmation form', 'cetaf'] },
  { id: 'apaar-id', outputName: 'APAAR ID', shortcut: 'APR', keywords: ['apaar id', 'apaar', 'abc id', 'apr'] },
  { id: 'cet-allotment', outputName: 'CET ALLOTMENT LETTER', shortcut: 'CETA', keywords: ['cet allotment letter', 'cet allotment', 'cap allotment letter', 'cap allotment', 'allotment letter', 'admission confirmation letter', 'ceta', 'cap'] }
];

export const BUILTIN_PRINT_PRESETS_EXTENDED = {
  [DEFAULT_MASTER_PRESET_NAME]: [
    "AADHAAR CARD",
    "10TH MARKSHEET CERTIFICATE",
    "10TH PASSING CERTIFICATE",
    "12TH MARKSHEET CERTIFICATE",
    "12TH PASSING CUM CERTIFICATE",
    "12TH LEAVING CERTIFICATE",
    "CASTE CERTIFICATE",
    "CASTE VALIDITY CERTIFICATE",
    "DOMICILE AND NATIONALITY CERTIFICATE",
    "INCOME CERTIFICATE",
    "CET APPLICATION FORM",
    "APAAR ID",
    "CET ALLOTMENT LETTER"
  ]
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
  '10TH ADMISSION'
]);

const DEFAULT_PRINT_PRESETS = {
  [DEFAULT_MASTER_PRESET_NAME]: [...BUILTIN_PRINT_PRESETS_EXTENDED[DEFAULT_MASTER_PRESET_NAME]]
};

// Print Studio State
let printDocs = [];
let dragSrcIndex = null;
let filterMode = 'strict'; // 'strict' | 'free'
let activePresetKey = DEFAULT_MASTER_PRESET_NAME;
let presets = { [DEFAULT_MASTER_PRESET_NAME]: [...BUILTIN_PRINT_PRESETS_EXTENDED[DEFAULT_MASTER_PRESET_NAME]] };

let printSettings = {
  sets: 1,
  duplexMode: 'hybrid', // 'single' | 'duplex' | 'hybrid'
  flipOrientation: 'long', // 'long' | 'short'
  reverseOrder: false,
  colorMode: 'grayscale', // 'grayscale' | 'color'
  showBanner: false,
  studentName: ''
};

const STORAGE_KEY = 'clerkmaster_print_presets';

/* ==========================================================================
   Pure Logic & Helper Functions (Headless & Unit-Testable)
   ========================================================================== */

/**
 * Identifies the canonical document type using ClerkMaster's intelligent matcher
 */
export function identifyDocType(filenameOrLabel) {
  if (!filenameOrLabel || typeof filenameOrLabel !== 'string') return '';
  const match = evaluateMatch(filenameOrLabel);
  if (match && match.docType) {
    return match.docType;
  }
  // Strip extensions, page annotations and clean up
  let clean = filenameOrLabel.replace(/\.[^/.]+$/, '');
  clean = clean.replace(/\s*\(p\.\d+\)/i, '');
  return clean.trim().toUpperCase();
}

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

/**
 * Sorts document cards strictly by the preset sequence rules
 */
export function sortDocsByPreset(docs, presetRules = []) {
  if (!Array.isArray(docs) || docs.length === 0) return [];
  if (!Array.isArray(presetRules) || presetRules.length === 0) return [...docs];

  return [...docs].sort((a, b) => {
    const docTypeA = a.docType || identifyDocType(a.label || a.name);
    const docTypeB = b.docType || identifyDocType(b.label || b.name);

    let indexA = presetRules.findIndex(rule => {
      const r = rule.toUpperCase();
      const t = docTypeA.toUpperCase();
      return r === t || t.includes(r) || r.includes(t);
    });

    let indexB = presetRules.findIndex(rule => {
      const r = rule.toUpperCase();
      const t = docTypeB.toUpperCase();
      return r === t || t.includes(r) || r.includes(t);
    });

    if (indexA === -1) indexA = 9999;
    if (indexB === -1) indexB = 9999;

    if (indexA !== indexB) {
      return indexA - indexB;
    }

    // Secondary sort: preserve multi-page order (p.1, p.2, etc.)
    return (a.pageNumber || 1) - (b.pageNumber || 1);
  });
}

/**
 * Prepares the final printable page sequence considering:
 * - Sets count (1..N)
 * - Reverse order (N..1)
 * - Duplex / Simplex / Smart Hybrid blank filler page padding
 * - Page 1 header banner
 */
export function buildPrintPagesList(docs, options = {}) {
  const {
    sets = 1,
    duplexMode = 'hybrid', // 'single' | 'duplex' | 'hybrid'
    reverseOrder = false,
    showBanner = false,
    studentName = ''
  } = options;

  if (!Array.isArray(docs) || docs.length === 0) return [];

  let baseList = [...docs];
  if (reverseOrder) {
    baseList.reverse();
  }

  const finalPages = [];
  const safeSets = Math.max(1, parseInt(sets, 10) || 1);

  for (let s = 1; s <= safeSets; s++) {
    const setPages = [];

    if (duplexMode === 'single') {
      // 1-to-1: Single-sided printing
      baseList.forEach((doc, idx) => {
        setPages.push({
          ...doc,
          setNumber: s,
          isFiller: false,
          showBannerOnPage: (s === 1 && idx === 0 && showBanner && Boolean(studentName))
        });
      });
    } else if (duplexMode === 'duplex') {
      // All Double-Sided: pad odd set total with 1 blank filler so next set starts on front
      baseList.forEach((doc, idx) => {
        setPages.push({
          ...doc,
          setNumber: s,
          isFiller: false,
          showBannerOnPage: (s === 1 && idx === 0 && showBanner && Boolean(studentName))
        });
      });
      if (setPages.length % 2 !== 0) {
        setPages.push({
          id: `filler_set_${s}`,
          label: 'Blank Page (Duplex Pad)',
          name: 'BLANK_PAGE',
          src: '',
          isFiller: true,
          setNumber: s
        });
      }
    } else if (duplexMode === 'hybrid') {
      // Smart Hybrid:
      // Single-page certificates get a blank filler behind them so they print on separate physical sheets!
      // Multi-page booklets print front-and-back duplex, padded with filler only if odd pages!
      const groups = [];
      let currentGroup = [];
      let lastSource = null;

      baseList.forEach(doc => {
        const sourceKey = doc.sourceFileId || doc.name.replace(/\s*\(p\.\d+\)/i, '');
        if (lastSource && lastSource !== sourceKey) {
          groups.push(currentGroup);
          currentGroup = [doc];
        } else {
          currentGroup.push(doc);
        }
        lastSource = sourceKey;
      });
      if (currentGroup.length > 0) {
        groups.push(currentGroup);
      }

      groups.forEach((grp, grpIdx) => {
        grp.forEach((pageDoc) => {
          setPages.push({
            ...pageDoc,
            setNumber: s,
            isFiller: false,
            showBannerOnPage: (s === 1 && setPages.length === 0 && showBanner && Boolean(studentName))
          });
        });

        // If single page or odd multi-page, add 1 filler back page
        if (grp.length % 2 !== 0) {
          setPages.push({
            id: `hybrid_filler_${s}_${grpIdx}`,
            label: 'Blank Page (Separate Sheet)',
            name: 'BLANK_PAGE',
            src: '',
            isFiller: true,
            setNumber: s
          });
        }
      });
    }

    finalPages.push(...setPages);
  }

  return finalPages;
}

/* ==========================================================================
   Presets Storage & Management
   ========================================================================== */

function loadPresetsFromStorage() {
  presets = { "DEOMOGRA NURSING": [...BUILTIN_PRINT_PRESETS_EXTENDED["DEOMOGRA NURSING"]] };
  if (typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          presets = { "DEOMOGRA NURSING": [...BUILTIN_PRINT_PRESETS_EXTENDED["DEOMOGRA NURSING"]], ...parsed };
          for (const legacyKey of LEGACY_BUILTIN_PRINT_PRESETS) {
            delete presets[legacyKey];
          }
        }
      }
    } catch (e) {
      console.warn('Could not read presets from localStorage:', e);
    }
  }
}

function savePresetsToStorage() {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
    } catch (e) {
      console.warn('Could not save presets to localStorage:', e);
    }
  }
}

export function getPrintPresets() {
  return presets;
}

export function getPrintDocs() {
  return printDocs;
}

export function setPrintDocs(docs) {
  printDocs = Array.isArray(docs) ? docs : [];
}

export function getPrintSettings() {
  return printSettings;
}

/* ==========================================================================
   UI Rendering & Card Interactions
   ========================================================================== */

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }[char]));
}

export function renderPresetDropdown() {
  const select = document.getElementById('printPresetSelect');
  if (!select) return;

  select.innerHTML = '';
  const keys = Object.keys(presets);
  keys.forEach(k => {
    const opt = document.createElement('option');
    opt.value = k;
    opt.textContent = k;
    if (k === activePresetKey) opt.selected = true;
    select.appendChild(opt);
  });

  renderPresetBadges();
}

export function renderPresetBadges() {
  const container = document.getElementById('printPresetBadgesBar');
  if (!container) return;

  const currentRules = presets[activePresetKey] || [];
  if (currentRules.length === 0) {
    container.innerHTML = '<span style="color: var(--muted); font-size: 11px;">(कोणतेही नियम परिभाषित नाहीत)</span>';
    return;
  }

  let html = `<strong style="color: var(--primary); font-size: 11.5px;">${escapeHtml(activePresetKey)} क्रम:</strong> `;
  html += currentRules.map((rule, idx) => `
    <span style="background: var(--surface-subtle); border: 1px solid var(--line); color: var(--ink); font-weight: 700; padding: 2px 7px; border-radius: 4px; font-size: 11px;">
      ${idx + 1}. ${escapeHtml(rule)}
    </span>
  `).join(' <span style="color: var(--muted); font-size: 10px;">➔</span> ');

  container.innerHTML = html;
}

export function renderPrintDocs() {
  const grid = document.getElementById('printCardsGrid');
  const emptyState = document.getElementById('printEmptyState');
  const badge = document.getElementById('printDocCountBadge');

  if (!grid) return;

  if (printDocs.length === 0) {
    if (emptyState) emptyState.style.display = 'flex';
    grid.innerHTML = '';
    if (badge) badge.textContent = '0 कागदपत्रे';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  if (badge) badge.textContent = `${printDocs.length} कागदपत्रे`;

  grid.innerHTML = '';

  printDocs.forEach((doc, index) => {
    const card = document.createElement('div');
    card.className = 'printDocCard';
    card.draggable = true;
    card.dataset.index = index;

    card.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 8px; background: var(--surface-subtle); padding: 4px 6px; border-radius: 6px; border: 1px solid var(--line-subtle);">
        <div style="display: flex; align-items: center; gap: 4px;">
          <span style="cursor: grab; color: var(--muted); font-size: 11px;">⋮⋮</span>
          <span style="background: var(--primary); color: #fff; font-weight: 800; font-size: 10px; width: 18px; height: 18px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
            ${index + 1}
          </span>
        </div>
        <input type="text" value="${escapeHtml(doc.label)}" class="printCardLabelInput" data-index="${index}" style="font-size: 11px; font-weight: 700; color: var(--ink); background: transparent; border: none; border-bottom: 1px dashed var(--line); text-align: center; width: 100%; outline: none;" title="${escapeHtml(doc.label)}">
        <div style="display: flex; align-items: center; gap: 2px;">
          <button type="button" class="btnRotateCard" data-index="${index}" style="background: transparent; border: none; cursor: pointer; color: var(--muted); font-size: 11px; padding: 2px 4px;" title="90° फिरवा">↻</button>
          <button type="button" class="btnMoveCardLeft" data-index="${index}" style="background: transparent; border: none; cursor: pointer; color: var(--muted); font-size: 11px; padding: 2px 4px; ${index === 0 ? 'opacity: 0.3; pointer-events: none;' : ''}" title="मागे सरकवा">◀</button>
          <button type="button" class="btnMoveCardRight" data-index="${index}" style="background: transparent; border: none; cursor: pointer; color: var(--muted); font-size: 11px; padding: 2px 4px; ${index === printDocs.length - 1 ? 'opacity: 0.3; pointer-events: none;' : ''}" title="पुढे सरकवा">▶</button>
          <button type="button" class="btnDeleteCard" data-index="${index}" style="background: transparent; border: none; cursor: pointer; color: var(--red); font-size: 11px; padding: 2px 4px;" title="काढून टाका">✕</button>
        </div>
      </div>

      <div style="flex: 1; min-height: 140px; display: flex; align-items: center; justify-content: center; background: #fafafa; border: 1px solid var(--line-subtle); border-radius: 6px; overflow: hidden; padding: 4px;">
        <img src="${doc.src}" style="max-height: 130px; max-width: 100%; object-fit: contain; transform: rotate(${doc.rotation}deg); transition: transform 0.2s;" alt="${escapeHtml(doc.name)}" />
      </div>

      <div style="margin-top: 6px; display: flex; align-items: center; justify-content: space-between; font-size: 10px; color: var(--muted);">
        <span style="max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(doc.name)}">
          ${escapeHtml(doc.name)}
        </span>
        <span style="background: var(--green-bg); color: var(--green); border: 1px solid var(--green-border); font-weight: 700; padding: 1px 4px; border-radius: 4px; font-size: 9.5px;">
          ${escapeHtml(doc.docType || 'DOC')}
        </span>
      </div>
    `;

    // Card Drag and Drop Listeners
    card.addEventListener('dragstart', (e) => {
      dragSrcIndex = index;
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      dragSrcIndex = null;
    });

    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    });

    card.addEventListener('drop', (e) => {
      e.preventDefault();
      if (dragSrcIndex !== null && dragSrcIndex !== index) {
        const movedItem = printDocs.splice(dragSrcIndex, 1)[0];
        printDocs.splice(index, 0, movedItem);
        renderPrintDocs();
      }
    });

    grid.appendChild(card);
  });

  // Attach card event listeners
  grid.querySelectorAll('.printCardLabelInput').forEach(input => {
    input.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.index, 10);
      if (printDocs[idx]) {
        printDocs[idx].label = e.target.value.trim() || printDocs[idx].label;
      }
    });
  });

  grid.querySelectorAll('.btnRotateCard').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index, 10);
      rotatePrintDoc(idx);
    });
  });

  grid.querySelectorAll('.btnMoveCardLeft').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index, 10);
      movePrintDoc(idx, -1);
    });
  });

  grid.querySelectorAll('.btnMoveCardRight').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index, 10);
      movePrintDoc(idx, 1);
    });
  });

  grid.querySelectorAll('.btnDeleteCard').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index, 10);
      deletePrintDoc(idx);
    });
  });
}

export function rotatePrintDoc(index) {
  if (printDocs[index]) {
    printDocs[index].rotation = (printDocs[index].rotation + 90) % 360;
    renderPrintDocs();
  }
}

export function rotateAllPrintDocs() {
  if (printDocs.length === 0) return;
  printDocs.forEach(d => {
    d.rotation = (d.rotation + 90) % 360;
  });
  renderPrintDocs();
  showToast('सर्व कागदपत्रे ९० अंश फिरवली आहेत', 'info');
}

export function movePrintDoc(index, delta) {
  const newIndex = index + delta;
  if (newIndex >= 0 && newIndex < printDocs.length) {
    const item = printDocs.splice(index, 1)[0];
    printDocs.splice(newIndex, 0, item);
    renderPrintDocs();
  }
}

export function deletePrintDoc(index) {
  if (printDocs[index]) {
    printDocs.splice(index, 1);
    renderPrintDocs();
  }
}

export function clearPrintDocs() {
  if (printDocs.length === 0) return;
  if (confirm('सर्व कागदपत्रे काढून टाकायची आहेत का?')) {
    printDocs = [];
    renderPrintDocs();
    showToast('सर्व कागदपत्रे क्लियर केली', 'info');
  }
}

export function nextStudent() {
  if (printDocs.length > 0) {
    if (!confirm('नवीन विद्यार्थ्यासाठी कागदपत्रे क्लियर करायची आहेत का?')) {
      return;
    }
  }
  printDocs = [];
  const nameInput = document.getElementById('printStudentNameInput');
  if (nameInput) nameInput.value = '';
  printSettings.studentName = '';
  renderPrintDocs();
  showToast('नवीन विद्यार्थ्यासाठी वर्कस्पेस तयार आहे 👤', 'success');
}

/* ==========================================================================
   File Ingestion & Local Canvas PDF Rendering (100% Offline)
   ========================================================================== */

export async function handlePrintFiles(files) {
  if (!files || files.length === 0) return;

  const currentRules = presets[activePresetKey] || [];
  let addedCount = 0;
  let detectedStudent = '';

  for (const file of Array.from(files)) {
    const cleanFileName = file.name.replace(/\.[^/.]+$/, '');
    const docType = identifyDocType(cleanFileName);

    // If student name not yet set, attempt extraction
    if (!detectedStudent) {
      const candidate = extractStudentName(cleanFileName);
      if (candidate && candidate.length > 2 && candidate.toUpperCase() !== docType.toUpperCase()) {
        detectedStudent = candidate;
      }
    }

    // STRICT FILTER MODE: Ignore files not belonging to active preset
    if (filterMode === 'strict' && currentRules.length > 0) {
      const matchesPreset = currentRules.some(rule => {
        const r = rule.toUpperCase();
        const t = docType.toUpperCase();
        return r === t || t.includes(r) || r.includes(t);
      });

      if (!matchesPreset) {
        continue; // Skip irrelevant file
      }
    }

    // Handle Image
    if (file.type.startsWith('image/')) {
      const dataUrl = await readFileAsDataUrl(file);
      printDocs.push({
        id: `pdoc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sourceFileId: file.name,
        name: file.name,
        label: cleanFileName,
        docType: docType || 'PHOTO',
        src: dataUrl,
        rotation: 0,
        pageNumber: 1,
        totalPages: 1,
        isMultiPage: false,
        originalFile: file
      });
      addedCount++;
    }
    // Handle PDF
    else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      try {
        const arrayBuf = await file.arrayBuffer();
        if (typeof window !== 'undefined' && window.pdfjsLib) {
          const typedarray = new Uint8Array(arrayBuf);
          const pdf = await window.pdfjsLib.getDocument(typedarray).promise;

          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale: 1.8 }); // Sharp high-DPI A4
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            await page.render({ canvasContext: ctx, viewport }).promise;
            const pageDataUrl = canvas.toDataURL('image/jpeg', 0.92);

            const pageLabel = pdf.numPages > 1 ? `${cleanFileName} (p.${pageNum})` : cleanFileName;
            printDocs.push({
              id: `pdoc_${Date.now()}_${pageNum}_${Math.random().toString(36).slice(2, 6)}`,
              sourceFileId: file.name,
              name: pdf.numPages > 1 ? `${file.name} (p.${pageNum})` : file.name,
              label: pageLabel,
              docType: docType || 'PDF DOC',
              src: pageDataUrl,
              rotation: 0,
              pageNumber: pageNum,
              totalPages: pdf.numPages,
              isMultiPage: pdf.numPages > 1,
              originalFile: file
            });
            addedCount++;
          }
        }
      } catch (err) {
        console.error('PDF Read error:', err);
        showToast(`PDF वाचता आली नाही: ${file.name}`, 'error');
      }
    }
  }

  // Update student name input if found
  if (detectedStudent) {
    const nameInput = document.getElementById('printStudentNameInput');
    if (nameInput && !nameInput.value.trim()) {
      nameInput.value = detectedStudent;
      printSettings.studentName = detectedStudent;
    }
  }

  // Auto-sort according to active preset
  if (currentRules.length > 0) {
    printDocs = sortDocsByPreset(printDocs, currentRules);
  }

  renderPrintDocs();
  if (addedCount > 0) {
    showToast(`${addedCount} कागदपत्रे जोडली व क्रमाने लावली ⚡`, 'success');
  } else if (filterMode === 'strict') {
    showToast('निवडलेल्या Preset मधील कोणतीही फाईल आढळली नाही. Free Upload मोड वापरून पहा.', 'warning');
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * 1-Click Import from currently active student folder in Renamer workspace
 */
export async function importFromRenamerWorkspace(files = [], folderName = '') {
  if (!files || files.length === 0) {
    showToast('चालू विद्यार्थ्याच्या फोल्डरमध्ये कोणत्याही फाईल्स उपलब्ध नाहीत.', 'warning');
    return;
  }

  const nameInput = document.getElementById('printStudentNameInput');
  if (nameInput && folderName) {
    nameInput.value = folderName;
    printSettings.studentName = folderName;
  }

  await handlePrintFiles(files);
}

/* ==========================================================================
   Preset Actions (Apply, Save, Delete)
   ========================================================================== */

export function applyPresetSequence() {
  if (printDocs.length === 0) {
    showToast('आधी कागदपत्रे अपलोड करा!', 'warning');
    return;
  }

  const currentRules = presets[activePresetKey] || [];
  if (currentRules.length === 0) {
    showToast('निवडलेल्या Preset मध्ये नियम नाहीत.', 'warning');
    return;
  }

  printDocs = sortDocsByPreset(printDocs, currentRules);
  renderPrintDocs();
  showToast(`'${activePresetKey}' क्रम यशस्वीपणे लागू केला ⚡`, 'success');
}

export function saveCurrentAsPreset() {
  if (printDocs.length === 0) {
    showToast('नवीन Preset बनवण्यासाठी आधी काही फायली अपलोड करून क्रम लावा!', 'warning');
    return;
  }

  const name = prompt('नवीन Preset ला नाव द्या (उदा. SCHEME C / CET ADMISSION):');
  if (!name || !name.trim()) return;

  const trimmed = name.trim();
  // Extract pure document types from loaded cards
  const uniqueTypes = [];
  printDocs.forEach(d => {
    const t = d.docType || identifyDocType(d.label || d.name);
    if (t && !uniqueTypes.includes(t)) {
      uniqueTypes.push(t);
    }
  });

  if (uniqueTypes.length === 0) {
    showToast('कागदपत्रांचे प्रकार ओळखता आले नाहीत.', 'warning');
    return;
  }

  presets[trimmed] = uniqueTypes;
  activePresetKey = trimmed;
  savePresetsToStorage();
  renderPresetDropdown();
  showToast(`'${trimmed}' Preset सेव्ह झाला!`, 'success');
}

export function deleteCurrentPreset() {
  if (DEFAULT_PRINT_PRESETS[activePresetKey]) {
    alert(`'${activePresetKey}' हा मुख्य सिस्टीम Preset डिलीट करता येणार नाही.`);
    return;
  }

  if (confirm(`'${activePresetKey}' हा Custom Preset नक्की डिलीट करायचा आहे का?`)) {
    delete presets[activePresetKey];
    activePresetKey = Object.keys(presets)[0] || 'DEOMOGRA NURSING';
    savePresetsToStorage();
    renderPresetDropdown();
    showToast('Preset डिलीट केला.', 'info');
  }
}

/* ==========================================================================
   Print Engine Trigger & DOM Construction
   ========================================================================== */

export async function triggerPrint() {
  if (printDocs.length === 0) {
    showToast('प्रिंट करण्यासाठी आधी कागदपत्रे जोडा!', 'warning');
    return;
  }

  // Update latest settings from form inputs
  const setsSelect = document.getElementById('printSettingSets');
  const duplexSelect = document.getElementById('printSettingDuplex');
  const flipSelect = document.getElementById('printSettingFlip');
  const colorSelect = document.getElementById('printSettingColor');
  const reverseCheck = document.getElementById('printSettingReverse');
  const bannerCheck = document.getElementById('printSettingBanner');
  const nameInput = document.getElementById('printStudentNameInput');

  if (setsSelect) printSettings.sets = parseInt(setsSelect.value, 10) || 1;
  if (duplexSelect) printSettings.duplexMode = duplexSelect.value;
  if (flipSelect) printSettings.flipOrientation = flipSelect.value;
  if (colorSelect) printSettings.colorMode = colorSelect.value;
  if (reverseCheck) printSettings.reverseOrder = reverseCheck.checked;
  if (bannerCheck) printSettings.showBanner = bannerCheck.checked;
  if (nameInput) printSettings.studentName = nameInput.value.trim();

  // Generate page list
  const pages = buildPrintPagesList(printDocs, printSettings);
  if (pages.length === 0) return;

  // Build hidden printable container
  let container = document.getElementById('printStudioOutputContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'printStudioOutputContainer';
    document.body.appendChild(container);
  }

  container.innerHTML = '';
  const isGrayscale = printSettings.colorMode === 'grayscale';

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const pageCard = document.createElement('div');
    pageCard.className = `printPageCard ${isGrayscale ? 'printGrayscale' : ''} ${page.isFiller ? 'printBlankFiller' : ''}`;

    if (page.isFiller) {
      pageCard.innerHTML = `<div style="visibility: hidden;">BLANK PAGE FOR DUPLEX</div>`;
    } else {
      let bannerHtml = '';
      if (page.showBannerOnPage && printSettings.studentName) {
        bannerHtml = `
          <div class="printPageBanner">
            ${escapeHtml(printSettings.studentName)}
          </div>
        `;
      }

      // Check if image requires rotation
      let imageSrc = page.src;
      let transformStyle = '';
      if (page.rotation && page.rotation % 360 !== 0) {
        transformStyle = `transform: rotate(${page.rotation}deg);`;
      }

      pageCard.innerHTML = `
        ${bannerHtml}
        <img src="${imageSrc}" style="${transformStyle}" alt="${escapeHtml(page.name)}" />
      `;
    }

    container.appendChild(pageCard);
  }

  // Trigger native print
  window.print();

  // Clean up printable container after print
  window.addEventListener('afterprint', () => {
    if (container) container.innerHTML = '';
  }, { once: true });
}

/* ==========================================================================
   Module Lifecycle & Initialization
   ========================================================================== */

export function initPrintStudio() {
  if (typeof document === 'undefined') return;

  loadPresetsFromStorage();

  const dropZone = document.getElementById('printDropZone');
  const fileInput = document.getElementById('printFileInput');
  const presetSelect = document.getElementById('printPresetSelect');
  const btnStrict = document.getElementById('btnFilterStrict');
  const btnFree = document.getElementById('btnFilterFree');
  const nameInput = document.getElementById('printStudentNameInput');

  // Populate presets dropdown
  renderPresetDropdown();

  // DropZone setup
  if (dropZone && fileInput) {
    dropZone.addEventListener('click', () => fileInput.click());

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => {
      dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    });

    ['dragenter', 'dragover'].forEach(ev => {
      dropZone.addEventListener(ev, () => dropZone.classList.add('drag-over'));
    });

    ['dragleave', 'drop'].forEach(ev => {
      dropZone.addEventListener(ev, () => dropZone.classList.remove('drag-over'));
    });

    dropZone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files) {
        handlePrintFiles(e.dataTransfer.files);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target && e.target.files) {
        handlePrintFiles(e.target.files);
        fileInput.value = '';
      }
    });
  }

  // Preset Select change
  if (presetSelect) {
    presetSelect.addEventListener('change', (e) => {
      activePresetKey = e.target.value;
      renderPresetBadges();
    });
  }

  // Filter mode toggle
  if (btnStrict && btnFree) {
    btnStrict.addEventListener('click', () => {
      filterMode = 'strict';
      btnStrict.classList.add('active');
      btnFree.classList.remove('active');
      showToast('फक्त नियमातील फायली (Auto Filter) चालू आहे ⚡', 'info');
    });

    btnFree.addEventListener('click', () => {
      filterMode = 'free';
      btnFree.classList.add('active');
      btnStrict.classList.remove('active');
      showToast('सर्व फायली (Free Upload) चालू आहे 📁', 'info');
    });
  }

  // Student Name input
  if (nameInput) {
    nameInput.addEventListener('input', (e) => {
      printSettings.studentName = e.target.value.trim();
    });
  }

  // Action Buttons
  const applyPresetBtn = document.getElementById('printApplyPresetBtn');
  if (applyPresetBtn) applyPresetBtn.addEventListener('click', applyPresetSequence);

  const savePresetBtn = document.getElementById('printSavePresetBtn');
  if (savePresetBtn) savePresetBtn.addEventListener('click', saveCurrentAsPreset);

  const deletePresetBtn = document.getElementById('printDeletePresetBtn');
  if (deletePresetBtn) deletePresetBtn.addEventListener('click', deleteCurrentPreset);

  const rotateAllBtn = document.getElementById('printRotateAllBtn');
  if (rotateAllBtn) rotateAllBtn.addEventListener('click', rotateAllPrintDocs);

  const clearAllBtn = document.getElementById('printClearAllBtn');
  if (clearAllBtn) clearAllBtn.addEventListener('click', clearPrintDocs);

  const nextStudentBtn = document.getElementById('printNextStudentBtn');
  if (nextStudentBtn) nextStudentBtn.addEventListener('click', nextStudent);

  const triggerMainBtn = document.getElementById('printTriggerMainBtn');
  if (triggerMainBtn) triggerMainBtn.addEventListener('click', triggerPrint);

  renderPrintDocs();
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
  'DOMICILE & NATIONALITY': 'DOMICILE AND NATIONALITY CERTIFICATE',
  'DOMICILE AND NATIONALITY': 'DOMICILE AND NATIONALITY CERTIFICATE',
  'NATIONALITY AND DOMICILE CERTIFICATE': 'DOMICILE AND NATIONALITY CERTIFICATE',
  'DOMICILE AND NATIONALITY CERTIFICATE': 'DOMICILE AND NATIONALITY CERTIFICATE',
  '10TH MARKSHEET CERTIFICATE': '10TH MARKSHEET',
  '10TH MARKSHEET': '10TH MARKSHEET',
  '12TH MARKSHEET CUM CERTIFICATE': '12TH MARKSHEET',
  '12TH MARKSHEET': '12TH MARKSHEET',
  '12TH LEAVING CERTIFICATE': '12TH LC',
  'LEAVING CERTIFICATE': '12TH LC',
  '12TH LC': '12TH LC',
  '10TH PASSING': '10TH PASSING CERTIFICATE',
  '12TH PASSING CUM CERTIFICATE': '12TH PASSING CUM CERTIFICATE',
  '12TH PASSING CERTIFICATE': '12TH PASSING CUM CERTIFICATE',
  '12TH PASSING': '12TH PASSING CUM CERTIFICATE',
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

  // Never allow 10th to match 12th
  const r10 = /\b10TH\b/.test(canonRule);
  const r12 = /\b12TH\b/.test(canonRule);
  const c10 = /\b10TH\b/.test(canonCand);
  const c12 = /\b12TH\b/.test(canonCand);
  if (r10 !== c10 || r12 !== c12) return false;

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
    Object.entries(this.presets).forEach(([k, v]) => masterRegistry.upsertPreset(k, v, false));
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

  createPreset(name, docs = []) {
    const clean = String(name || '').toUpperCase().trim();
    if (!clean || this.presets[clean]) return false;
    const uniqueDocs = Array.from(new Set(docs.map(d => masterRegistry.resolveCanonicalDocName(d)).filter(Boolean)));
    masterRegistry.upsertPreset(clean, uniqueDocs, true);
    this.presets = masterRegistry.getPresetsMap();
    this.activePreset = clean;
    this.loadDocPool();
    this.savePresets();
    return clean;
  }

  updatePresetDocs(presetName = this.activePreset, docs = []) {
    const cleanName = String(presetName || '').toUpperCase().trim();
    if (!cleanName) return false;
    const uniqueDocs = Array.from(new Set((docs || []).map(d => masterRegistry.resolveCanonicalDocName(d)).filter(Boolean)));
    masterRegistry.upsertPreset(cleanName, uniqueDocs, true);
    this.presets = masterRegistry.getPresetsMap();
    this.activePreset = cleanName;
    this.loadDocPool();
    this.savePresets();
    return true;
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
    const uniqueDocs = Array.from(new Set(fallbackDocs.map(d => masterRegistry.resolveCanonicalDocName(d)).filter(Boolean)));

    masterRegistry.upsertPreset(candidate, uniqueDocs, true);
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
    masterRegistry.upsertPreset(target, [...srcDocs], true);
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

  resolveDocumentMatch(filename = '') {
    const normalized = normalizeFilenameForMatch(filename);
    if (!normalized) return { matchedDocType: '', confidence: 0, matchedKeyword: '', studentName: '' };

    // Build flattened sorted candidates: exact shortcuts & longest multi-word keywords first
    const candidates = [];
    for (const item of this.docPool) {
      if (item.shortcut) {
        candidates.push({ item, kw: item.shortcut.toLowerCase(), isShortcut: true, len: item.shortcut.length + 100 });
      }
      (item.keywords || []).forEach(kw => {
        const cleanKw = String(kw || '').trim().toLowerCase();
        if (cleanKw) candidates.push({ item, kw: cleanKw, isShortcut: false, len: cleanKw.length });
      });
      candidates.push({ item, kw: item.outputName.toLowerCase(), isShortcut: false, len: item.outputName.length });
    }
    candidates.sort((a, b) => b.len - a.len);

    for (const cand of candidates) {
      if (violatesStandardGuard(normalized, cand.item.outputName)) continue;
      const re = new RegExp(`(?:^|\\b)${escapeRegex(cand.kw)}(?:$|\\b)`, 'i');
      if (re.test(normalized)) {
        const remainder = normalized.replace(re, ' ').replace(/\s+/g, ' ').trim();
        return {
          matchedDocType: cand.item.outputName,
          confidence: cand.isShortcut ? 100 : 95,
          matchedKeyword: cand.kw,
          studentName: remainder ? remainder.toUpperCase() : ''
        };
      }
    }

    // Fallback to document-matcher.js regex dictionary
    const evalRes = evaluateMatch(filename);
    if (evalRes && evalRes.docType) {
      return {
        matchedDocType: evalRes.docType.toUpperCase(),
        confidence: evalRes.confidence || 85,
        matchedKeyword: evalRes.matchedKeyword || '',
        studentName: extractStudentName(filename).toUpperCase()
      };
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

      const res = this.resolveDocumentMatch(file.name);
      if (!res.matchedDocType) {
        skippedFiles.push({ file, reason: 'Unrecognized document type' });
        continue;
      }

      const ruleIdx = rules.findIndex(ruleName => isPresetRuleMatch(ruleName, res.matchedDocType));
      if (ruleIdx === -1) {
        skippedFiles.push({ file, matchedDocType: res.matchedDocType, reason: `Not in "${presetName}" preset` });
        continue;
      }

      const canonKey = canonicalizeDocKey(rules[ruleIdx] || res.matchedDocType);
      if (seenRuleIdx.has(ruleIdx) || (canonKey && seenCanonDoc.has(canonKey))) {
        skippedFiles.push({ file, matchedDocType: res.matchedDocType, reason: 'Duplicate document skipped (use Queue copies or Sets)' });
        continue;
      }

      if (fileSig) seenFileSig.add(fileSig);
      seenRuleIdx.add(ruleIdx);
      if (canonKey) seenCanonDoc.add(canonKey);

      matchedPresetIndices.add(ruleIdx);
      matchedEntries.push({
        file,
        ruleIdx,
        presetLabel: rules[ruleIdx],
        matchedDocType: res.matchedDocType,
        confidence: res.confidence,
        studentName: res.studentName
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
    const insertSeparator = config?.insertSeparator !== false;
    const rawSets = Array.isArray(config?.sets) ? config.sets : [];
    const sets = [];
    for (let i = 0; i < safeCount; i++) {
      const existing = rawSets[i] || {};
      const label = String(existing.label || `Set ${i + 1}`).trim() || `Set ${i + 1}`;
      const excludedDocs = Array.isArray(existing.excludedDocs)
        ? Array.from(new Set(existing.excludedDocs.map(d => String(d || '').toUpperCase().trim()).filter(Boolean)))
        : [];
      sets.push({ label, excludedDocs });
    }
    return { setCount: safeCount, insertSeparator, sets };
  }

  getPresetSetConfig(presetName = this.activePreset) {
    return this.normalizeSetConfig(this.setConfigs[presetName]);
  }

  savePresetSetConfig(presetName = this.activePreset, config = {}) {
    if (!presetName) return this.normalizeSetConfig({ setCount: 1, insertSeparator: true });
    const clean = this.normalizeSetConfig(config);
    this.setConfigs[presetName] = clean;
    this.saveSetConfigs();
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
    const contributingLinkedDocs = new Set();
    const missingRules = [];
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
          safeDocs.forEach(d => {
            const cDoc = masterRegistry.resolveCanonicalDocName(d?.docType || d?.name || '');
            if (cDoc && (linkInfo.viaDoc === cDoc || linkInfo.viaDoc.split(' + ').includes(cDoc))) {
              contributingLinkedDocs.add(cDoc);
            }
          });
        } else {
          missingRules.push({ ruleName, presetIndex: idx });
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
      } else {
        displaySlots.push({
          isMissingDummy: true,
          isLinkedOk: false,
          docType: presetRules[m],
          presetIndex: m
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
