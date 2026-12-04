/**
 * tools/pdf_studio/test_pdf_studio_cp067_qa.js
 * Automated QA Verification Suite for CP-067:
 * - High-Contrast Pill Toggle Switch for Compress Output
 * - Smooth Drag-and-Drop Card Reordering Styles & 5px Pointer Guard
 * - Clean Up Redundant DOSSIER & Duplicate Size in Top Queue Bar
 * - Rename OUTPUT DOSSIER: to OUTPUT FILE:
 * - Removal of 'Drag cards to set merge sequence' text
 * - DOM & CSS Parity across pdf_studio.html, app/index.html & pdf_studio.css
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('====================================================');
console.log('🧪 Starting Dual-MCP QA Suite for CP-067 (Merge PDF UI Polish)');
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
// TEST 1: HTML Markup Parity (pdf_studio.html & app/index.html)
// ----------------------------------------------------
console.log('--- TEST GROUP 1: HTML Markup & Component Parity ---');

const pdfHtmlPath = path.resolve(__dirname, '../pdf_studio.html');
const appHtmlPath = path.resolve(__dirname, '../../../app/index.html');

const pdfHtml = fs.readFileSync(pdfHtmlPath, 'utf8');
const appHtml = fs.readFileSync(appHtmlPath, 'utf8');

// 1.1: Metric Chip 2 has id="chipCurrentTotalSize"
assert(pdfHtml.includes('id="chipCurrentTotalSize"'), 'pdf_studio.html has id="chipCurrentTotalSize"');
assert(appHtml.includes('id="chipCurrentTotalSize"'), 'app/index.html has id="chipCurrentTotalSize"');

// 1.2: OUTPUT DOSSIER: renamed to OUTPUT FILE:
assert(pdfHtml.includes('OUTPUT FILE:'), 'pdf_studio.html has "OUTPUT FILE:" label');
assert(appHtml.includes('OUTPUT FILE:'), 'app/index.html has "OUTPUT FILE:" label');
assert(!pdfHtml.includes('OUTPUT DOSSIER:'), 'pdf_studio.html does NOT contain old "OUTPUT DOSSIER:"');
assert(!appHtml.includes('OUTPUT DOSSIER:'), 'app/index.html does NOT contain old "OUTPUT DOSSIER:"');

// 1.3: Removed drag helper badge text
assert(!pdfHtml.includes('Drag cards to set merge sequence'), 'pdf_studio.html removed drag helper text');
assert(!appHtml.includes('Drag cards to set merge sequence'), 'app/index.html removed drag helper text');

// 1.4: High-contrast pill toggle switch classes
assert(pdfHtml.includes('bg-slate-300'), 'pdf_studio.html toggle has high-contrast bg-slate-300 track');
assert(appHtml.includes('bg-slate-300'), 'app/index.html toggle has high-contrast bg-slate-300 track');
assert(pdfHtml.includes('peer-checked:bg-emerald-500'), 'pdf_studio.html toggle has peer-checked:bg-emerald-500');
assert(appHtml.includes('peer-checked:bg-emerald-500'), 'app/index.html toggle has peer-checked:bg-emerald-500');

// ----------------------------------------------------
// TEST 2: Scoped CSS Verification (pdf_studio.css)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 2: Scoped CSS & Fluid Kanban Transitions ---');

const cssPath = path.resolve(__dirname, '../pdf_studio.css');
const css = fs.readFileSync(cssPath, 'utf8');

assert(css.includes('.docket-card[draggable="true"]'), 'pdf_studio.css styles draggable cards');
assert(css.includes('cursor: grab'), 'pdf_studio.css has cursor: grab on draggable cards');
assert(css.includes('cursor: grabbing'), 'pdf_studio.css has cursor: grabbing on active draggable cards');
assert(css.includes('transform 200ms'), 'pdf_studio.css has smooth 200ms transform transition');
assert(css.includes('scale(1.03)'), 'pdf_studio.css has scale(1.03) lift on .card-dragging');
assert(css.includes('dashed #0037b0'), 'pdf_studio.css has blue dashed drop-zone indicator on .card-drag-over');

// ----------------------------------------------------
// TEST 3: UI Logic & Pointer Guard (pdf_studio_ui.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 3: UI Logic & 5px Pointer Guard ---');

const uiJsPath = path.resolve(__dirname, '../pdf_studio_ui.js');
const uiJs = fs.readFileSync(uiJsPath, 'utf8');

assert(uiJs.includes('Math.hypot(e.clientX - ptrStartX, e.clientY - ptrStartY) > 5'), '5px pointer movement guard prevents accidental preview open');
assert(uiJs.includes('this.isDraggingCard || ptrHasMoved'), 'Card click listener checks both isDraggingCard and ptrHasMoved');
assert(uiJs.includes("chipCurrent.classList.toggle('hidden', toolName === 'merge_pdf')"), 'updateToolState hides chipCurrent in merge_pdf mode');

// ----------------------------------------------------
// TEST 4: Production UI Bundle Integrity (app/assets/js/app.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 4: Production UI Bundle Integrity ---');

const bundlePath = path.resolve(__dirname, '../../../app/assets/js/app.js');
const bundle = fs.readFileSync(bundlePath, 'utf8');

assert(bundle.includes('chipCurrentTotalSize'), 'Bundle includes chipCurrentTotalSize');
assert(bundle.includes('Math.hypot'), 'Bundle includes 5px pointer drag guard (Math.hypot)');
assert(bundle.includes('generateSmartMergeFilename'), 'Bundle includes smart filename generator');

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
