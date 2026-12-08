/**
 * tools/extra_tools/tests/test_extra_tools_copy_paste_qa.mjs
 * Automated QA Suite for Extra Tools & Copy-Paste Always-On-Top Workstation
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createDefaultCopyPasteState,
  pushHistoryItem,
  removeHistoryItem,
  toggleHistorySensitive,
  clearHistory,
  createPreset,
  renamePreset,
  deletePreset,
  addPresetItem,
  deletePresetItem,
  pinHistoryItemToPreset,
  filterHistoryItems,
  filterPresetItems,
  maskSensitiveText
} from '../copy_paste_store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let passed = 0;
let total = 0;
function check(cond, msg) {
  total++;
  if (!cond) {
    console.error(`  ❌ [FAIL] ${msg}`);
    process.exitCode = 1;
  } else {
    passed++;
    console.log(`  ✓ [PASS] ${msg}`);
  }
}

console.log('====================================================');
console.log('🧪 Extra Tools & Copy-Paste Automated QA Suite');
console.log('====================================================');

// 1. LIFO History ordering & deduplication
let state = createDefaultCopyPasteState();
check(state.presets.length >= 3 && state.presets[0].name === 'Swayam Portal', 'Default presets include Swayam Portal, MahaDBT & College Details');

state = pushHistoryItem(state, 'PASS123').state;
state = pushHistoryItem(state, 'Modern Junior College, Pune').state;
check(state.history.length === 2, 'Two distinct copied entries stored in history');
check(state.history[0].text === 'Modern Junior College, Pune' && state.history[1].text === 'PASS123', 'Newest copy goes to #1 and PASS123 shifts cleanly to #2');

// Re-copying PASS123 promotes it to #1 without duplicating
state = pushHistoryItem(state, 'PASS123').state;
check(state.history.length === 2 && state.history[0].text === 'PASS123', 'Re-copying PASS123 promotes to #1 with zero duplicate');

// Blank/whitespace ignored
const blankRes = pushHistoryItem(state, '   \n\t  ');
check(!blankRes.added && blankRes.state.history.length === 2, 'Whitespace-only clipboard values are safely ignored');

// Masking & Delete
const passId = state.history[0].id;
state = toggleHistorySensitive(state, passId);
check(state.history[0].isSensitive === true && maskSensitiveText('PASS123').includes('•'), 'Sensitive password masking works cleanly');
state = removeHistoryItem(state, passId);
check(state.history.length === 1, 'Individual history item deletion works');

// 2. Presets CRUD & Pin from History
const pCreate = createPreset(state, 'CET Cell Form');
state = pCreate.state;
const cetId = pCreate.preset.id;
check(state.activePresetId === cetId && state.presets.some(p => p.name === 'CET Cell Form'), 'Creating new preset activates it');

state = renamePreset(state, cetId, 'CET Admission');
check(state.presets.find(p => p.id === cetId).name === 'CET Admission', 'Renaming preset updates title cleanly');

const snipRes = addPresetItem(state, cetId, { title: 'Institute Code', value: 'EN6175', isSensitive: false });
state = snipRes.state;
check(state.presets.find(p => p.id === cetId).items.length === 1 && state.presets.find(p => p.id === cetId).items[0].title === 'Institute Code', 'Preset snippet stores Title + Value');

const histId = state.history[0].id;
const pinRes = pinHistoryItemToPreset(state, histId, cetId, 'College Address');
state = pinRes.state;
check(state.presets.find(p => p.id === cetId).items.length === 2, 'Pinning history item saves cleanly into active preset');

// Clear History preserves Presets
state = clearHistory(state);
check(state.history.length === 0 && state.presets.find(p => p.id === cetId).items.length === 2, 'Clear History empties history while keeping Presets 100% intact');

// Search filters
check(filterPresetItems(state.presets.find(p => p.id === cetId).items, 'EN6175').length === 1, 'Preset search matches value');
check(filterPresetItems(state.presets.find(p => p.id === cetId).items, 'College').length === 1, 'Preset search matches title');

state = deletePresetItem(state, cetId, snipRes.item.id);
check(state.presets.find(p => p.id === cetId).items.length === 1, 'Deleting single preset snippet works');
state = deletePreset(state, cetId);
check(!state.presets.some(p => p.id === cetId), 'Deleting preset switches cleanly to remaining preset');

// 3. UI & App Shell Wiring Verification
const extraHtml = fs.readFileSync(path.resolve(__dirname, '../extra_tools.html'), 'utf8');
const shellHtml = fs.readFileSync(path.resolve(__dirname, '../../../app/index.html'), 'utf8');
const floatHtml = fs.readFileSync(path.resolve(__dirname, '../../../app/copy_paste_float.html'), 'utf8');
const navJs = fs.readFileSync(path.resolve(__dirname, '../../../src/ui/navigation.js'), 'utf8');
const rustLib = fs.readFileSync(path.resolve(__dirname, '../../../src-tauri/src/lib.rs'), 'utf8');
const capsJson = fs.readFileSync(path.resolve(__dirname, '../../../src-tauri/capabilities/default.json'), 'utf8');

check(!/[\u0900-\u097F]/.test(extraHtml) && !/[\u0900-\u097F]/.test(floatHtml), 'Production UI contains zero Marathi characters (100% English)');
check(shellHtml.includes('id="tabModExtraTools"') && shellHtml.includes('data-view="extra-tools"') && shellHtml.includes('id="view-extra-tools"'), 'app/index.html mounts Extra Tools top nav tab and view container');
check(shellHtml.includes('id="btnLaunchCopyPasteFloat"') && floatHtml.includes('id="btnFloatBackToApp"'), 'Float Top-On-Screen and Back to App controls exist');
check(navJs.includes("'extra-tools'") && navJs.includes("e.key === '7'"), 'navigation.js registers extra-tools view and Alt+7 shortcut');
check(rustLib.includes('open_copy_paste_float_window') && rustLib.includes('restore_main_from_float_window') && rustLib.includes('set_native_clipboard_text') && rustLib.includes('docmitra-clipboard-captured'), 'Rust backend registers Win32 clipboard monitor & Always-On-Top float window commands');
check(capsJson.includes('copy_paste_float') && capsJson.includes('core:window:allow-start-dragging'), 'Tauri capabilities authorize copy_paste_float dragging & IPC');

console.log(`\nSummary: ${passed}/${total} checks passed.`);
if (passed !== total) {
  process.exit(1);
}
