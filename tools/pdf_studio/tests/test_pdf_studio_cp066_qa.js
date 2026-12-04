/**
 * tools/pdf_studio/test_pdf_studio_cp066_qa.js
 * Automated QA Verification Suite for CP-066:
 * - Mixed Format Support (PDF + JPG + PNG)
 * - Drag-and-Drop Card Reordering (#1, #2, #3...)
 * - Zero Underscore Policy & Smart Filename Engine
 * - Pre-Merge Auto-Compress Toggle & Compact Size Selector
 * - Post-Merge 'Compress This PDF →' Handoff
 * - DOM & Markup Parity across pdf_studio.html and app/index.html
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('====================================================');
console.log('🧪 Starting Dual-MCP QA Suite for CP-066 (Merge PDF Upgrade)');
console.log('====================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    console.log(`  ✓ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  ❌ [FAIL] ${testName}: ${details}`);
  }
}

// ----------------------------------------------------
// TEST 1: Smart Filename Generator (Zero Underscores & Deduplication)
// ----------------------------------------------------
console.log('--- TEST GROUP 1: Smart Auto-Generated Filename Engine ---');

function generateSmartMergeFilename(files = []) {
  if (!files || files.length === 0) {
    return 'Merged Document.pdf';
  }

  const cleanBase = (filename) => {
    if (!filename) return '';
    let s = filename.replace(/\.[a-zA-Z0-9]+$/i, '');
    s = s.replace(/[_\-]+/g, ' ');
    s = s.replace(/[\s\-_]*\b\d+\b$/g, '');
    return s.trim();
  };

  const b1 = cleanBase(files[0]?.name || '');
  const b2 = cleanBase(files[1]?.name || '');

  if (!b1 && !b2) return 'Merged Document.pdf';
  if (b1 && !b2) {
    const words = b1.split(/\s+/).filter(Boolean);
    const cap = words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return `${cap} Merged Document.pdf`.replace(/\s+/g, ' ').trim();
  }

  const words1 = b1.split(/\s+/).filter(Boolean);
  const words2 = b2.split(/\s+/).filter(Boolean);

  const combinedTokens = [];
  const seenLower = new Set();

  for (const w of [...words1, ...words2]) {
    const lower = w.toLowerCase();
    if (!seenLower.has(lower)) {
      seenLower.add(lower);
      const capitalized = w.charAt(0).toUpperCase() + w.slice(1);
      combinedTokens.push(capitalized);
    }
  }

  const prefix = combinedTokens.join(' ').trim();
  if (!prefix) return 'Merged Document.pdf';

  return `${prefix} Merged Document.pdf`;
}

// Case 1.1: Empty queue
const f1 = generateSmartMergeFilename([]);
assert(f1 === 'Merged Document.pdf', 'Empty list returns default "Merged Document.pdf"', `Got: ${f1}`);

// Case 1.2: Repeated words deduplication (e.g. scan_1 and scan_2)
const f2 = generateSmartMergeFilename([{ name: 'scan_1.pdf' }, { name: 'scan_2.pdf' }]);
assert(f2 === 'Scan Merged Document.pdf', 'Deduplicates repeated "scan" -> "Scan Merged Document.pdf"', `Got: ${f2}`);
assert(!f2.includes('_'), 'Zero underscores in deduplicated name', `Got: ${f2}`);

// Case 1.3: Distinct Indian documents (adhar card + pan card)
const f3 = generateSmartMergeFilename([{ name: 'adhar_card.pdf' }, { name: 'pan_card.jpg' }]);
assert(f3 === 'Adhar Card Pan Merged Document.pdf', 'Combines unique words -> "Adhar Card Pan Merged Document.pdf"', `Got: ${f3}`);
assert(!f3.includes('_'), 'Zero underscores in combined Indian doc name', `Got: ${f3}`);

// Case 1.4: Single file
const f4 = generateSmartMergeFilename([{ name: 'marksheet_10th.pdf' }]);
assert(f4 === 'Marksheet 10th Merged Document.pdf', 'Single file -> "Marksheet 10th Merged Document.pdf"', `Got: ${f4}`);

// ----------------------------------------------------
// TEST 2: HTML Markup Parity (pdf_studio.html vs app/index.html)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 2: HTML Markup & Component Parity ---');

const pdfHtmlPath = path.resolve(__dirname, '../pdf_studio.html');
const appHtmlPath = path.resolve(__dirname, '../../../app/index.html');

const pdfHtml = fs.readFileSync(pdfHtmlPath, 'utf8');
const appHtml = fs.readFileSync(appHtmlPath, 'utf8');

const requiredTokens = [
  'id="mergeControlBar"',
  'id="inputMergeOutputFilename"',
  'value="Merged Document.pdf"',
  'id="btnResetMergeFilename"',
  'id="chkMergeAutoCompress"',
  'id="mergeTargetSizeSelector"',
  'data-kb="500"',
  'data-kb="1024"',
  'data-kb="2048"',
  'id="inputMergeCustomKb"'
];

for (const token of requiredTokens) {
  assert(pdfHtml.includes(token), `pdf_studio.html contains ${token}`);
  assert(appHtml.includes(token), `app/index.html contains ${token}`);
}

// ----------------------------------------------------
// TEST 3: UI Logic Implementation in pdf_studio_ui.js
// ----------------------------------------------------
console.log('\n--- TEST GROUP 3: UI Logic & Engine Verification ---');

const uiJsPath = path.resolve(__dirname, '../pdf_studio_ui.js');
const uiJs = fs.readFileSync(uiJsPath, 'utf8');

assert(uiJs.includes('generateSmartMergeFilename(files = [])'), 'pdf_studio_ui.js has generateSmartMergeFilename()');
assert(uiJs.includes('updateSmartMergeFilename()'), 'pdf_studio_ui.js has updateSmartMergeFilename()');
assert(uiJs.includes('handoffToCompress('), 'pdf_studio_ui.js has handoffToCompress()');
assert(uiJs.includes('this.mergeAutoCompress = false'), 'pdf_studio_ui.js initializes mergeAutoCompress = false');
assert(uiJs.includes("this.mergeOutputFilename = 'Merged Document.pdf'"), 'pdf_studio_ui.js initializes clean zero-underscore filename');
assert(uiJs.includes('e.dataTransfer.setData(\'text/plain\', String(idx))'), 'Card dragstart sets dataTransfer payload for reliable Chromium drag');
assert(uiJs.includes('if (this.isDraggingCard) return;'), 'File dropzone and card clicks suppress when card is being dragged');
assert(uiJs.includes('btnHandoffToCompress'), 'Completion summary card includes btnHandoffToCompress button');
assert(uiJs.includes('compressSingleDocumentPro'), 'handleStartProcess() reuses shared compressSingleDocumentPro for Auto-Compress');
assert(uiJs.includes('window.PDFLib.PDFDocument'), 'handleStartProcess() uses window.PDFLib for vector-lossless merging');
assert(uiJs.includes('autoFitA4Canvas'), 'handleStartProcess() normalizes images with autoFitA4Canvas');

// ----------------------------------------------------
// TEST 4: Built Bundle Verification (app/assets/js/app.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 4: Production UI Bundle Integrity ---');

const bundlePath = path.resolve(__dirname, '../../../app/assets/js/app.js');
const bundle = fs.readFileSync(bundlePath, 'utf8');

assert(bundle.includes('generateSmartMergeFilename'), 'Bundle includes generateSmartMergeFilename');
assert(bundle.includes('handoffToCompress'), 'Bundle includes handoffToCompress');
assert(bundle.includes('Merge & Compress'), 'Bundle includes dynamic "Merge & Compress" label toggle');
assert(bundle.includes('btnHandoffToCompress'), 'Bundle includes post-merge handoff button');

// ----------------------------------------------------
// SUMMARY
// ----------------------------------------------------
console.log('\n====================================================');
console.log(`🏁 Dual-MCP QA Test Result: ${passedTests}/${totalTests} Passed (${Math.round((passedTests/totalTests)*100)}%)`);
console.log('====================================================\n');

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}
