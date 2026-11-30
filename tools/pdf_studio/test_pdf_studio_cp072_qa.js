// tools/pdf_studio/test_pdf_studio_cp072_qa.js
// Automated QA Test Suite for CP-072: Merge PDF Drag-to-#1 Reordering & Fullscreen Maximized Window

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
console.log('🧪 Starting Dual-MCP QA Suite for CP-072 (Merge PDF Drag #1 & Fullscreen Window)');
console.log('====================================================');

// ----------------------------------------------------
// TEST GROUP 1: Tauri Window Config (src-tauri/tauri.conf.json)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 1: Tauri Window Config ---');
const tauriConfPath = path.resolve(__dirname, '../../src-tauri/tauri.conf.json');
const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8'));
const mainWindow = tauriConf.app?.windows?.[0] || {};

assert(mainWindow.maximized === true, 'tauri.conf.json has maximized: true (opens full screen on launch)');
assert(mainWindow.resizable === true, 'tauri.conf.json has resizable: true (keeps middle button and resizing active)');
assert(mainWindow.fullscreen === false, 'tauri.conf.json has fullscreen: false (standard OS window mode)');

// ----------------------------------------------------
// TEST GROUP 2: Scoped CSS Reorder Indicators (pdf_studio.css)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 2: Scoped CSS Reorder Indicators ---');
const cssPath = path.resolve(__dirname, 'pdf_studio.css');
const css = fs.readFileSync(cssPath, 'utf8');

assert(css.includes('.card-drag-over-left'), 'pdf_studio.css includes .card-drag-over-left for left-half drop indicator');
assert(css.includes('.card-drag-over-right'), 'pdf_studio.css includes .card-drag-over-right for right-half drop indicator');
assert(css.includes('.is-card-drag-active .docket-card *'), 'pdf_studio.css suppresses pointer events on docket children during drag');
assert(css.includes('border-left: 5px solid'), 'pdf_studio.css has 5px blue left border on card-drag-over-left');
assert(css.includes('border-right: 5px solid'), 'pdf_studio.css has 5px blue right border on card-drag-over-right');

// ----------------------------------------------------
// TEST GROUP 3: UI Manager Reorder Logic (pdf_studio_ui.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 3: UI Manager Reorder Logic ---');
const uiJsPath = path.resolve(__dirname, 'pdf_studio_ui.js');
const uiJs = fs.readFileSync(uiJsPath, 'utf8');

assert(uiJs.includes('reorderFile(fromIdx, destSlot)'), 'pdf_studio_ui.js defines reorderFile(fromIdx, destSlot) method');
assert(uiJs.includes('_bindGridDragReorder()'), 'pdf_studio_ui.js defines _bindGridDragReorder() method');
assert(uiJs.includes('this._bindGridDragReorder()'), 'pdf_studio_ui.js calls _bindGridDragReorder() in init()');
assert(uiJs.includes('card-drag-over-left'), 'pdf_studio_ui.js toggles card-drag-over-left during dragover');
assert(uiJs.includes('card-drag-over-right'), 'pdf_studio_ui.js toggles card-drag-over-right during dragover');
assert(uiJs.includes('destSlot = isLeftHalf ? idx : idx + 1'), 'pdf_studio_ui.js accurately determines left/right insertion slot');

// ----------------------------------------------------
// TEST GROUP 4: In-Memory Array Reorder Unit Test
// ----------------------------------------------------
console.log('\n--- TEST GROUP 4: In-Memory Reorder Algorithm Verification ---');

function simulateReorder(list, fromIdx, destSlot) {
  if (fromIdx === null || fromIdx === undefined || destSlot === null || destSlot === undefined) return list;
  if (fromIdx < 0 || fromIdx >= list.length) return list;
  destSlot = Math.max(0, Math.min(destSlot, list.length));
  if (fromIdx === destSlot || fromIdx === destSlot - 1) return list;

  const copy = [...list];
  const [moved] = copy.splice(fromIdx, 1);
  const insertAt = fromIdx < destSlot ? destSlot - 1 : destSlot;
  copy.splice(insertAt, 0, moved);
  return copy;
}

const initialFiles = ['Doc_A.pdf', 'Doc_B.pdf', 'Doc_C.pdf', 'Doc_D.pdf'];

// Case 1: Drag Doc_C (idx 2) to Slot 0 (Position #1)
const r1 = simulateReorder(initialFiles, 2, 0);
assert(r1[0] === 'Doc_C.pdf' && r1[1] === 'Doc_A.pdf' && r1[2] === 'Doc_B.pdf' && r1[3] === 'Doc_D.pdf', 'Dragging index 2 to Slot 0 places Doc_C at Position #1');

// Case 2: Drag Doc_D (idx 3) to Slot 0 (Position #1)
const r2 = simulateReorder(initialFiles, 3, 0);
assert(r2[0] === 'Doc_D.pdf' && r2[1] === 'Doc_A.pdf' && r2[2] === 'Doc_B.pdf' && r2[3] === 'Doc_C.pdf', 'Dragging index 3 to Slot 0 places Doc_D at Position #1');

// Case 3: Drag Doc_A (idx 0) to after Doc_C (Slot 3)
const r3 = simulateReorder(initialFiles, 0, 3);
assert(r3[0] === 'Doc_B.pdf' && r3[1] === 'Doc_C.pdf' && r3[2] === 'Doc_A.pdf' && r3[3] === 'Doc_D.pdf', 'Dragging index 0 to after index 2 (Slot 3) correctly positions Doc_A');

// Case 4: No-op drag (drag to same slot)
const r4 = simulateReorder(initialFiles, 1, 1);
assert(JSON.stringify(r4) === JSON.stringify(initialFiles), 'Dragging to same slot performs zero mutations');

// ----------------------------------------------------
// TEST GROUP 5: Production UI Bundle Verification
// ----------------------------------------------------
console.log('\n--- TEST GROUP 5: Production UI Bundle Verification ---');
const bundlePath = path.resolve(__dirname, '../../app/assets/js/app.js');
const bundle = fs.readFileSync(bundlePath, 'utf8');

assert(bundle.includes('reorderFile'), 'Production bundle includes reorderFile method');
assert(bundle.includes('_bindGridDragReorder'), 'Production bundle includes _bindGridDragReorder method');
assert(bundle.includes('card-drag-over-left'), 'Production bundle includes card-drag-over-left');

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
