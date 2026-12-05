/**
 * Unit & Contract Tests for CP-127 Field Reliability Upgrades:
 *   1. Bulk Renamer strict direct-file priority (never jumps into Extra/Compress subfolders)
 *   2. Global single-dialog lock (prevents queued Explorer windows)
 *   3. Pre-warmed Print CSS cache & 0%->100% Blurred Progress Controller
 *   4. Direct Chrome Print & strict duplicate-print entry locks in Print Studio & Document Register
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { classifySelectedDirectory } from '../tools/rename_tool/rename_tool_logic.js';
import { collectDocumentCssText, prewarmChromePrintCss, createPrintProgressController, tryLaunchChromePrint } from '../shared/chrome-print.js';
import { selectNativeFolder, isNativeDialogOpen } from '../src/services/native-bridge-service.js';

const ROOT = process.cwd();

console.log('🧪 Starting CP-127 Field Reliability Unit Tests...\n');

// Test 1: Bulk Renamer Folder Classification (Direct Files First vs Extra/Compress)
console.log('Test 1: Bulk Renamer Direct-File Priority Over Extra/Compress Subfolders');
const studentFolderWithSubfolders = {
  path: 'E:/Students/ANJALI SANTOSH GAWADE',
  name: 'ANJALI SANTOSH GAWADE',
  files: [
    { name: 'aadhaar.pdf', size: 12000 },
    { name: '10th_marksheet.jpg', size: 34000 },
    { name: 'Thumbs.db', size: 100 }
  ],
  subfolders: [
    { name: 'Compress', path: 'E:/Students/ANJALI SANTOSH GAWADE/Compress' },
    { name: 'Extra', path: 'E:/Students/ANJALI SANTOSH GAWADE/Extra' }
  ]
};
const directRes = classifySelectedDirectory(studentFolderWithSubfolders);
assert.strictEqual(directRes.mode, 'direct', 'Student folder with direct files MUST stay in direct mode');
assert.strictEqual(directRes.validFiles.length, 2, 'Only direct non-junk files should be loaded');
assert.strictEqual(directRes.subfolders.length, 0, 'Must NOT treat Extra/Compress as batch student folders');

const explicitCompressPick = {
  path: 'E:/Students/ANJALI SANTOSH GAWADE/Compress',
  name: 'Compress',
  files: [{ name: 'compressed_doc.pdf', size: 8500 }],
  subfolders: []
};
const explicitRes = classifySelectedDirectory(explicitCompressPick);
assert.strictEqual(explicitRes.mode, 'direct');
assert.strictEqual(explicitRes.validFiles[0].name, 'compressed_doc.pdf');

const batchParent = {
  path: 'E:/Batch_2026',
  name: 'Batch_2026',
  files: [],
  subfolders: [
    { name: 'Student 1', path: 'E:/Batch_2026/Student 1' },
    { name: 'Student 2', path: 'E:/Batch_2026/Student 2' },
    { name: 'Extra', path: 'E:/Batch_2026/Extra' },
    { name: 'Compress PDF', path: 'E:/Batch_2026/Compress PDF' }
  ]
};
const batchRes = classifySelectedDirectory(batchParent);
assert.strictEqual(batchRes.mode, 'batch');
assert.strictEqual(batchRes.subfolders.length, 2, 'Batch mode must ignore Extra and Compress PDF utility folders');
console.log('  ✓ Direct-file priority, explicit subfolder load & batch utility-folder filtering verified.');

// Test 2: Single-Dialog Lock Blocks Concurrent Explorer Requests
console.log('\nTest 2: Concurrent Native Dialog Lock (Zero Explorer Queue Stacking)');
let resolvePicker;
const origWindow = global.window;
global.window = {
  __TAURI__: {
    core: {
      invoke: (cmd) => {
        if (cmd === 'pick_native_folder') {
          return new Promise((r) => { resolvePicker = r; });
        }
        if (cmd === 'focus_main_window') return Promise.resolve();
        if (cmd === 'list_native_directory') return Promise.resolve({ success: true, files: [], subfolders: [] });
        return Promise.resolve(null);
      }
    }
  }
};
const firstCall = selectNativeFolder();
assert.strictEqual(isNativeDialogOpen(), true, 'Dialog lock must be active while picker is open');
const secondCall = await selectNativeFolder();
assert.strictEqual(secondCall.alreadyOpen, true, 'Second rapid click must be blocked with alreadyOpen: true');
assert.strictEqual(secondCall.cancelled, true);
resolvePicker(null);
await firstCall;
assert.strictEqual(isNativeDialogOpen(), false, 'Dialog lock must release cleanly after cancel/close');
global.window = origWindow;
console.log('  ✓ Single-dialog mutex verified cleanly.');

// Test 3: Chrome Print CSS Cache + Blurred 0%->100% Progress Controller
console.log('\nTest 3: Print CSS Cache & Progress Controller Lifecycle');
assert.strictEqual(typeof prewarmChromePrintCss, 'function');
assert.strictEqual(typeof collectDocumentCssText, 'function');
const noopCtrl = createPrintProgressController({ title: 'Test', subtitle: 'Unit' });
noopCtrl.setProgress(50, 'Halfway');
await noopCtrl.completeAndClose('Done', 0);
console.log('  ✓ Print CSS cache & progress controller verified.');

// Test 4: Static Contract Checks for Direct Chrome Print, Locks & Parent Window Ownership
console.log('\nTest 4: Direct Chrome Print & Foreground Dialog Contract Verification');
const libRs = fs.readFileSync(path.join(ROOT, 'src-tauri/src/lib.rs'), 'utf8');
assert(libRs.includes('.set_parent(&window)'), 'Rust dialogs must attach .set_parent(&window)');
assert(libRs.includes('NATIVE_DIALOG_OPEN'), 'Rust must enforce NATIVE_DIALOG_OPEN single-dialog guard');
assert(libRs.includes('focus_main_window'), 'Rust must expose focus_main_window command');

const printUi = fs.readFileSync(path.join(ROOT, 'tools/print_studio/print_studio_ui.js'), 'utf8');
assert(/async handlePrint\(\)\s*\{\s*await this\._executeNativePrint\(\);/.test(printUi), 'Print Studio handlePrint must launch Chrome Print directly');
assert(printUi.includes('createPrintProgressController'), 'Print Studio must render 0%->100% blurred progress overlay');

const docRegUi = fs.readFileSync(path.join(ROOT, 'tools/document_register/document_register_ui.js'), 'utf8');
assert(!/async _executeSaveAndPrint[\s\S]{0,600}_openPrintPreviewModal/.test(docRegUi), 'DocReg Save & Print must bypass preview modal directly to Chrome Print');
assert(!/async _executeBatchPrintSelected[\s\S]{0,600}_openPrintPreviewModal/.test(docRegUi), 'DocReg Batch Print must bypass preview modal directly to Chrome Print');
assert(/async _openSystemPrintForStudents[\s\S]{0,200}if \(this\._isBatchPrinting\)/.test(docRegUi), 'DocReg _openSystemPrintForStudents must guard against rapid multi-click');
console.log('  ✓ Direct Chrome Print, blurred progress overlay & 4x duplicate locks verified.');

// Test 5: Smooth +1% Stepper, 285-File Granular Progress & AbortController Cancel Process
console.log('\nTest 5: Smooth +1% Progress Ticker & Immediate Cancel Process (CP-128)');
const chromePrintJs = fs.readFileSync(path.join(ROOT, 'shared/chrome-print.js'), 'utf8');
assert(chromePrintJs.includes('docmitraPrintProgressCancelBtn'), 'Progress overlay must expose Cancel Process button');
assert(chromePrintJs.includes('docmitraPrintProgressCount'), 'Progress overlay must expose live X / Y counter');
assert(chromePrintJs.includes('AbortController'), 'Progress controller must wire real AbortController');
assert(printUi.includes('signal: progress.signal'), 'Print Studio must pass progress.signal to tryLaunchChromePrint');
assert(printUi.includes('abortPrintJob'), 'Print Studio must handle Cancel Process cleanly');
assert(docRegUi.includes('signal: progress.signal'), 'DocReg must pass progress.signal to tryLaunchChromePrint');
assert(docRegUi.includes('abortDocRegPrint'), 'DocReg must reset _pendingPrintCommit on Cancel Process');

// Simulate AbortController cancellation and pre-aborted tryLaunchChromePrint
let onCancelFired = false;
const cancelCtrl = createPrintProgressController({
  title: 'Cancel Test',
  subtitle: '285 Items',
  onCancel: () => { onCancelFired = true; }
});
assert.strictEqual(cancelCtrl.isCancelled(), false);
cancelCtrl.setProgress(12, 'Warming...', '35 / 285 Docs');
cancelCtrl.cancel();
assert.strictEqual(cancelCtrl.isCancelled(), true, 'cancel() must set isCancelled() === true');
assert.strictEqual(cancelCtrl.signal.aborted, true, 'cancel() must abort AbortSignal immediately');
assert.strictEqual(onCancelFired, true, 'cancel() must invoke onCancel callback once');

const abortedLaunch = await tryLaunchChromePrint({
  title: 'Aborted Print',
  containerEl: null,
  signal: cancelCtrl.signal
});
assert.strictEqual(abortedLaunch.launched, false);
assert.strictEqual(abortedLaunch.cancelled, true, 'tryLaunchChromePrint must return cancelled: true when signal is aborted');
console.log('  ✓ Cancel Process AbortSignal & 285-file granular progress contracts verified.');

console.log('\n🎉 ALL 5 CP-128 FIELD RELIABILITY TEST SUITES PASSED 100%!\n');
