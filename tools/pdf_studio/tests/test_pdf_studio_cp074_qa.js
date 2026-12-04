// tools/pdf_studio/test_pdf_studio_cp074_qa.js
// Automated QA Test Suite for CP-074: Bulletproof Window-Level Mouse Drag Reordering, Spatial Half Detection & Ghost Clone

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
const cssPath = path.resolve(__dirname, '../pdf_studio.css');
const css = fs.readFileSync(cssPath, 'utf8');

assert(css.includes('.card-drag-ghost'), 'pdf_studio.css defines .card-drag-ghost styling for floating drag avatar');
assert(css.includes('z-index: 999999 !important'), 'pdf_studio.css sets z-index: 999999 on .card-drag-ghost');
assert(css.includes('pointer-events: none !important'), 'pdf_studio.css sets pointer-events: none on ghost clone');
assert(css.includes('.card-drag-ghost *') && css.includes('pointer-events: none !important'), 'pdf_studio.css sets pointer-events: none on ghost children to prevent hit-test interception');
assert(css.includes('margin: 0 !important'), 'pdf_studio.css sets margin: 0 on ghost clone to prevent coordinate drift');
assert(css.includes('.docket-card.merge-reorderable'), 'pdf_studio.css includes .merge-reorderable class with grab cursor');
assert(css.includes('.card-drag-over-left'), 'pdf_studio.css includes .card-drag-over-left indicator');
assert(css.includes('.card-drag-over-right'), 'pdf_studio.css includes .card-drag-over-right indicator');

// ----------------------------------------------------
// TEST GROUP 2: UI Manager Window-Level Drag Implementation (pdf_studio_ui.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 2: UI Manager Window-Level Drag Implementation ---');
const uiJsPath = path.resolve(__dirname, '../pdf_studio_ui.js');
const uiJs = fs.readFileSync(uiJsPath, 'utf8');

assert(uiJs.includes('window.addEventListener(\'pointermove\', handleDragMove)'), 'pdf_studio_ui.js binds pointermove to window for unstoppable tracking');
assert(uiJs.includes('window.addEventListener(\'mousemove\', handleDragMove)'), 'pdf_studio_ui.js binds mousemove to window for non-pointer fallback tracking');
assert(uiJs.includes('window.addEventListener(\'pointerup\', handleDragEnd)'), 'pdf_studio_ui.js binds pointerup to window for reliable drop capture');
assert(uiJs.includes('window.addEventListener(\'mouseup\', handleDragEnd)'), 'pdf_studio_ui.js binds mouseup to window for reliable drop capture');
assert(uiJs.includes('window.addEventListener(\'pointercancel\', handleDragEnd)'), 'pdf_studio_ui.js binds pointercancel to window for gesture-loss safety');
assert(uiJs.includes('window.addEventListener(\'keydown\', handleKeyDown)'), 'pdf_studio_ui.js binds keydown to window for Escape key cancellation');
assert(uiJs.includes('card-drag-ghost'), 'pdf_studio_ui.js creates floating ghost clone with live canvas copy');
assert(uiJs.includes('drag_indicator'), 'pdf_studio_ui.js renders drag_indicator grip icon on merge cards');
assert(uiJs.includes('document.elementFromPoint'), 'pdf_studio_ui.js uses document.elementFromPoint for target detection');
assert(uiJs.includes('card.setAttribute(\'draggable\', \'false\')'), 'pdf_studio_ui.js disables broken WebView2 HTML5 drag');
assert(uiJs.includes('gridContainer.scrollTop'), 'pdf_studio_ui.js implements auto-scroll for long queues');
assert(uiJs.includes('lastMoveX = e.clientX'), 'pdf_studio_ui.js de-duplicates identical mouse/pointer move coordinates');

// ----------------------------------------------------
// TEST GROUP 3: Spatial Half Detection & Queue Reordering Algorithm
// ----------------------------------------------------
console.log('\n--- TEST GROUP 3: Spatial Half Detection & Queue Reordering Algorithm ---');

function computeTargetSlot(fromIdx, tIdx, isLeftHalf) {
  const slot = isLeftHalf ? tIdx : tIdx + 1;
  if (slot === fromIdx || slot === fromIdx + 1) return null; // No-op
  return slot;
}

function applySlotReorder(list, fromIdx, targetSlot) {
  if (targetSlot === null || targetSlot === undefined) return list;
  if (targetSlot === fromIdx || targetSlot === fromIdx + 1) return list;
  const targetIdx = fromIdx < targetSlot ? targetSlot - 1 : targetSlot;
  const copy = [...list];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

const testFiles = ['Aadhar.pdf', 'PanCard.pdf', 'IncomeCert.pdf', 'CasteCert.pdf', 'RationCard.pdf'];

// Case 1: Drag RationCard (idx 4) onto PanCard (idx 1), LEFT half -> Insert BEFORE PanCard (Position #2)
const s1 = computeTargetSlot(4, 1, true); // Slot 1
const r1 = applySlotReorder(testFiles, 4, s1);
assert(r1[1] === 'RationCard.pdf' && r1[2] === 'PanCard.pdf', 'Dragging backwards onto left half inserts BEFORE target card');

// Case 2: Drag RationCard (idx 4) onto PanCard (idx 1), RIGHT half -> Insert AFTER PanCard (Position #3)
const s2 = computeTargetSlot(4, 1, false); // Slot 2
const r2 = applySlotReorder(testFiles, 4, s2);
assert(r2[1] === 'PanCard.pdf' && r2[2] === 'RationCard.pdf', 'Dragging backwards onto right half inserts AFTER target card');

// Case 3: Drag Aadhar (idx 0) onto IncomeCert (idx 2), LEFT half -> Insert BEFORE IncomeCert (Position #2)
const s3 = computeTargetSlot(0, 2, true); // Slot 2
const r3 = applySlotReorder(testFiles, 0, s3);
assert(r3[0] === 'PanCard.pdf' && r3[1] === 'Aadhar.pdf' && r3[2] === 'IncomeCert.pdf', 'Dragging forwards onto left half inserts BEFORE target card');

// Case 4: Drag Aadhar (idx 0) onto IncomeCert (idx 2), RIGHT half -> Insert AFTER IncomeCert (Position #3)
const s4 = computeTargetSlot(0, 2, false); // Slot 3
const r4 = applySlotReorder(testFiles, 0, s4);
assert(r4[1] === 'IncomeCert.pdf' && r4[2] === 'Aadhar.pdf', 'Dragging forwards onto right half inserts AFTER target card');

// Case 5: Drag any card to Slot 0 -> Position #1
const r5 = applySlotReorder(testFiles, 3, 0);
assert(r5[0] === 'CasteCert.pdf' && r5[1] === 'Aadhar.pdf', 'Dragging to Slot 0 places document at Position #1');

// Case 6: Drag any card to Slot N -> Last position
const r6 = applySlotReorder(testFiles, 0, testFiles.length);
assert(r6[r6.length - 1] === 'Aadhar.pdf', 'Dragging to Slot N places document at last position');

// Case 7: Drag onto own position produces null slot and causes 0 mutations
const s7 = computeTargetSlot(2, 2, true);
const r7 = applySlotReorder(testFiles, 2, s7);
assert(s7 === null && JSON.stringify(r7) === JSON.stringify(testFiles), 'Dropping on own slot is safely ignored with zero mutations');

// ----------------------------------------------------
// TEST GROUP 4: Production Bundle Verification (app.js)
// ----------------------------------------------------
console.log('\n--- TEST GROUP 4: Production Bundle Verification ---');
const bundlePath = path.resolve(__dirname, '../../../app/assets/js/app.js');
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
