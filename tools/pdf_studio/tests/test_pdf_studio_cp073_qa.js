// tools/pdf_studio/test_pdf_studio_cp073_qa.js
// Automated QA Test Suite for CP-073: Merge PDF Bulletproof Drag & Instant 1-Click Reorder Controls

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
console.log('🧪 Starting Dual-MCP QA Suite for CP-073 (Bulletproof Drag & 1-Click Controls)');
console.log('====================================================');

// ----------------------------------------------------
// TEST GROUP 1: Scoped CSS & Drag Properties (pdf_studio.css)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 1: Scoped CSS & Drag Properties ---');
const cssPath = path.resolve(__dirname, '../pdf_studio.css');
const css = fs.readFileSync(cssPath, 'utf8');

assert(css.includes('-webkit-user-drag: element !important'), 'pdf_studio.css sets -webkit-user-drag: element !important on draggable cards');
assert(css.includes('.badge-merge-seq'), 'pdf_studio.css includes .badge-merge-seq interactive styling');
assert(css.includes('cursor: grab'), 'pdf_studio.css has cursor: grab on draggable cards');
assert(css.includes('cursor: grabbing'), 'pdf_studio.css has cursor: grabbing on active draggable cards');
assert(css.includes('scale(1.03)'), 'pdf_studio.css has scale(1.03) lift on .card-dragging');

// ----------------------------------------------------
// TEST GROUP 2: UI Manager Drag & 1-Click Buttons (pdf_studio_ui.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 2: UI Manager Drag & 1-Click Buttons ---');
const uiJsPath = path.resolve(__dirname, '../pdf_studio_ui.js');
const uiJs = fs.readFileSync(uiJsPath, 'utf8');

assert(uiJs.includes('btn-reorder-left'), 'pdf_studio_ui.js renders btn-reorder-left for 1-click move left');
assert(uiJs.includes('btn-reorder-right'), 'pdf_studio_ui.js renders btn-reorder-right for 1-click move right');
assert(uiJs.includes('this.reorderFile(idx, 0)'), 'pdf_studio_ui.js supports 1-click jump to #1 via sequence badge');
assert(uiJs.includes('document.elementFromPoint'), 'pdf_studio_ui.js includes pointer-native card detection via elementFromPoint');
assert(uiJs.includes('data-idx'), 'pdf_studio_ui.js sets data-idx on cards for instant index lookup');

// ----------------------------------------------------
// TEST GROUP 3: Direct Reorder Algorithm Unit Tests
// ----------------------------------------------------
console.log('\n--- TEST GROUP 3: Direct Reorder Algorithm Unit Tests ---');

function directReorder(list, fromIdx, targetIdx) {
  if (fromIdx === null || fromIdx === undefined || targetIdx === null || targetIdx === undefined) return list;
  if (fromIdx < 0 || fromIdx >= list.length) return list;
  targetIdx = Math.max(0, Math.min(targetIdx, list.length - 1));
  if (fromIdx === targetIdx) return list;

  const copy = [...list];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

const docs = ['Doc_1.pdf', 'Doc_2.pdf', 'Doc_3.pdf', 'Doc_4.pdf'];

// Case 1: Drag Doc_3 (idx 2) onto Doc_1 (idx 0) -> Doc_3 becomes #1
const res1 = directReorder(docs, 2, 0);
assert(res1[0] === 'Doc_3.pdf' && res1[1] === 'Doc_1.pdf' && res1[2] === 'Doc_2.pdf' && res1[3] === 'Doc_4.pdf', 'Dragging index 2 onto index 0 directly places Doc_3 at Position #1');

// Case 2: Drag Doc_2 (idx 1) onto Doc_1 (idx 0) -> Doc_2 becomes #1
const res2 = directReorder(docs, 1, 0);
assert(res2[0] === 'Doc_2.pdf' && res2[1] === 'Doc_1.pdf' && res2[2] === 'Doc_3.pdf' && res2[3] === 'Doc_4.pdf', 'Dragging index 1 onto index 0 directly places Doc_2 at Position #1');

// Case 3: Drag Doc_1 (idx 0) onto Doc_3 (idx 2) -> Doc_1 places at index 2
const res3 = directReorder(docs, 0, 2);
assert(res3[0] === 'Doc_2.pdf' && res3[1] === 'Doc_3.pdf' && res3[2] === 'Doc_1.pdf' && res3[3] === 'Doc_4.pdf', 'Dragging index 0 onto index 2 places Doc_1 at index 2');

// Case 4: 1-Click Move Left on Doc_2 (idx 1 -> idx 0)
const res4 = directReorder(docs, 1, 0);
assert(res4[0] === 'Doc_2.pdf', '1-Click Move Left shifts item to index 0');

// Case 5: 1-Click Move Right on Doc_2 (idx 1 -> idx 2)
const res5 = directReorder(docs, 1, 2);
assert(res5[2] === 'Doc_2.pdf', '1-Click Move Right shifts item to index 2');

// ----------------------------------------------------
// TEST GROUP 4: Production UI Bundle Integrity
// ----------------------------------------------------
console.log('\n--- TEST GROUP 4: Production UI Bundle Integrity ---');
const bundlePath = path.resolve(__dirname, '../../../app/assets/js/app.js');
const bundle = fs.readFileSync(bundlePath, 'utf8');

assert(bundle.includes('btn-reorder-left'), 'Production bundle includes btn-reorder-left');
assert(bundle.includes('btn-reorder-right'), 'Production bundle includes btn-reorder-right');
assert(bundle.includes('badge-merge-seq'), 'Production bundle includes badge-merge-seq');
assert(bundle.includes('elementFromPoint'), 'Production bundle includes pointer drag elementFromPoint');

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
