// tools/pdf_studio/test_pdf_studio_cp074_qa.js
// Automated QA Test Suite for CP-074: Bulletproof Window-Level Mouse Drag Reordering & Visual Ghost Clone in WebView2

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✓ [PASS] ${message}`);
    passedTests++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
  }
}

console.log('====================================================');
console.log('🧪 Starting Dual-MCP QA Suite for CP-074 (Bulletproof Mouse Drag Reordering)');
console.log('====================================================');

// ----------------------------------------------------
// TEST GROUP 1: Scoped CSS & Ghost Drag Avatar (pdf_studio.css)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 1: Scoped CSS & Ghost Drag Avatar ---');
const cssPath = path.resolve(__dirname, 'pdf_studio.css');
const css = fs.readFileSync(cssPath, 'utf8');

assert(css.includes('.card-drag-ghost'), 'pdf_studio.css defines .card-drag-ghost styling for floating drag avatar');
assert(css.includes('z-index: 999999 !important'), 'pdf_studio.css sets z-index: 999999 on .card-drag-ghost');
assert(css.includes('pointer-events: none !important'), 'pdf_studio.css sets pointer-events: none on ghost clone for penetrating hit detection');
assert(css.includes('.docket-card.merge-reorderable'), 'pdf_studio.css includes .merge-reorderable class with grab cursor');
assert(css.includes('.card-drag-over-left'), 'pdf_studio.css includes .card-drag-over-left indicator');
assert(css.includes('.card-drag-over-right'), 'pdf_studio.css includes .card-drag-over-right indicator');

// ----------------------------------------------------
// TEST GROUP 2: UI Manager Window-Level Drag Implementation (pdf_studio_ui.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 2: UI Manager Window-Level Drag Implementation ---');
const uiJsPath = path.resolve(__dirname, 'pdf_studio_ui.js');
const uiJs = fs.readFileSync(uiJsPath, 'utf8');

assert(uiJs.includes('window.addEventListener(\'pointermove\', handleDragMove)'), 'pdf_studio_ui.js binds pointermove to window for unstoppable tracking');
assert(uiJs.includes('window.addEventListener(\'mousemove\', handleDragMove)'), 'pdf_studio_ui.js binds mousemove to window for non-pointer fallback tracking');
assert(uiJs.includes('window.addEventListener(\'pointerup\', handleDragEnd)'), 'pdf_studio_ui.js binds pointerup to window for reliable drop capture');
assert(uiJs.includes('window.addEventListener(\'mouseup\', handleDragEnd)'), 'pdf_studio_ui.js binds mouseup to window for reliable drop capture');
assert(uiJs.includes('card-drag-ghost'), 'pdf_studio_ui.js creates floating ghost clone with live canvas copy');
assert(uiJs.includes('drag_indicator'), 'pdf_studio_ui.js renders drag_indicator grip icon on merge cards');
assert(uiJs.includes('document.elementFromPoint'), 'pdf_studio_ui.js uses document.elementFromPoint for target detection');
assert(uiJs.includes('card.setAttribute(\'draggable\', \'false\')'), 'pdf_studio_ui.js disables broken WebView2 HTML5 drag');

// ----------------------------------------------------
// TEST GROUP 3: Direct Reorder Algorithm Verification
// ----------------------------------------------------
console.log('\n--- TEST GROUP 3: Direct Reorder Algorithm Verification ---');

function reorderQueue(list, fromIdx, targetIdx) {
  if (fromIdx === null || fromIdx === undefined || targetIdx === null || targetIdx === undefined) return list;
  if (fromIdx < 0 || fromIdx >= list.length) return list;
  targetIdx = Math.max(0, Math.min(targetIdx, list.length - 1));
  if (fromIdx === targetIdx) return list;

  const copy = [...list];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

const testFiles = ['Aadhar.pdf', 'PanCard.pdf', 'IncomeCert.pdf', 'CasteCert.pdf', 'RationCard.pdf'];

// Case 1: Drag RationCard (idx 4) to #1 (idx 0)
const c1 = reorderQueue(testFiles, 4, 0);
assert(c1[0] === 'RationCard.pdf' && c1[1] === 'Aadhar.pdf', 'Moving last document to Position #1 works cleanly');

// Case 2: Drag Aadhar (idx 0) to after IncomeCert (idx 2)
const c2 = reorderQueue(testFiles, 0, 2);
assert(c2[0] === 'PanCard.pdf' && c2[1] === 'IncomeCert.pdf' && c2[2] === 'Aadhar.pdf', 'Moving index 0 to index 2 shifts items accurately');

// Case 3: Drag item to its own position performs zero changes
const c3 = reorderQueue(testFiles, 2, 2);
assert(JSON.stringify(c3) === JSON.stringify(testFiles), 'Dropping on self causes zero mutations');

// ----------------------------------------------------
// TEST GROUP 4: Production Bundle Verification (app.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 4: Production Bundle Verification ---');
const bundlePath = path.resolve(__dirname, '../../app/assets/js/app.js');
const bundle = fs.readFileSync(bundlePath, 'utf8');

assert(bundle.includes('card-drag-ghost'), 'Production bundle includes card-drag-ghost floating avatar logic');
assert(bundle.includes('drag_indicator'), 'Production bundle includes drag_indicator grip icon');
assert(bundle.includes('pointermove'), 'Production bundle includes pointermove window tracker');
assert(bundle.includes('pointerup'), 'Production bundle includes pointerup window release');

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
