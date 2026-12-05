/**
 * Unit & Integration Tests for Unified Master Data Hub Recycle Bin (CP-124)
 * Covers:
 *   - All 5 entity soft-deletes (Student, Document, Preset, Print Set, Linking Rule)
 *   - Full Cascade Snapshot Restore (Document -> Presets + Named Print Sets + Linking Rules)
 *   - Preset delete -> Bound Named Print Sets + Set Config Snapshot Restore
 *   - Bulk Restore, Bulk Purge, Empty Recycle Bin & Snapshot Undo Recovery
 *   - Strict isolation of Document Register 'receipt' items inside docmitra_docreg_recycle_bin
 */

import assert from 'assert';
import { masterRegistry, MASTER_STORAGE_KEYS } from '../src/core/master-registry.js';

const mockStorage = {};
global.localStorage = {
  getItem: (k) => (k in mockStorage ? mockStorage[k] : null),
  setItem: (k, v) => { mockStorage[k] = String(v); },
  removeItem: (k) => { delete mockStorage[k]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};

function resetRegistry() {
  localStorage.clear();
  masterRegistry._initialized = false;
  masterRegistry.docs = [];
  masterRegistry.presets = {};
  masterRegistry.students = [];
  masterRegistry.customColumns = [];
  masterRegistry.linkedRules = [];
  masterRegistry.namedPrintSets = [];
  masterRegistry.init();
}

function runTests() {
  console.log('🗑️ Starting Unified Master Data Hub Recycle Bin Tests...\n');
  resetRegistry();

  // 1. Seed rich linked environment
  console.log('Test 1: Soft-Delete Document Captures & Restores Full Cascade Snapshot');
  const admissionBefore = [...masterRegistry.getPresetsMap().ADMISSION];
  const aadhaarIndex = admissionBefore.indexOf('AADHAAR CARD');
  assert.ok(aadhaarIndex >= 0, 'ADMISSION must include AADHAAR CARD');

  // Create a custom Linking Rule & Named Print Set referencing AADHAAR CARD
  const customRule = masterRegistry.upsertLinkedRule({
    id: 'test-aadhaar-link',
    part1: 'AADHAAR CARD',
    part2: 'PAN CARD',
    combined: 'AADHAAR + PAN BUNDLE',
    type: 'combined'
  });
  assert.ok(customRule?.id);

  const customSet = masterRegistry.upsertNamedPrintSet({
    id: 'nps-test-aadhaar',
    name: 'VERIFY SET',
    basePreset: 'ADMISSION',
    setCount: 2,
    insertSeparator: true,
    sets: [
      { label: 'Set 1', excludedDocs: [] },
      { label: 'Set 2', excludedDocs: ['AADHAAR CARD'] }
    ]
  });
  assert.ok(customSet?.id);

  // Soft-delete Document AADHAAR CARD
  const docDel = masterRegistry.deleteDocument('AADHAAR CARD');
  assert.strictEqual(docDel.deleted, true);
  assert.ok(docDel.binId, 'Deleted document must produce binId');
  assert.ok(!masterRegistry.getDocuments().some(d => d.officialName === 'AADHAAR CARD'));
  assert.ok(!masterRegistry.getPresetsMap().ADMISSION.includes('AADHAAR CARD'));
  assert.ok(!masterRegistry.getLinkedRules().some(r => r.id === 'test-aadhaar-link'));

  // Restore via Unified Recycle Bin -> Full Cascade Recovery
  const restoredDoc = masterRegistry.restoreMasterRecycleItem(docDel.binId);
  assert.strictEqual(restoredDoc.restored, true);
  assert.strictEqual(restoredDoc.type, 'document');
  assert.ok(masterRegistry.getDocuments().some(d => d.officialName === 'AADHAAR CARD'));
  const admissionAfter = masterRegistry.getPresetsMap().ADMISSION;
  assert.strictEqual(admissionAfter.indexOf('AADHAAR CARD'), aadhaarIndex, 'AADHAAR CARD must return to exact original Preset slot');
  assert.ok(masterRegistry.getLinkedRules().some(r => r.id === 'test-aadhaar-link'), 'Cascade linking rule must be restored');
  const nsRestored = masterRegistry.getNamedPrintSetById('nps-test-aadhaar');
  assert.ok(nsRestored.sets[1].excludedDocs.includes('AADHAAR CARD'), 'Named Print Set exclusion must be restored');
  console.log('  ✓ Document delete + exact-index Preset, Print Set & Linking Rule cascade restore verified.');

  // 2. Preset Soft-Delete + Cascade Restore
  console.log('\nTest 2: Soft-Delete Preset & Restore Bound Named Print Set');
  masterRegistry.upsertPreset('SCHOLARSHIP', ['AADHAAR CARD', 'INCOME CERTIFICATE'], false);
  const schSet = masterRegistry.upsertNamedPrintSet({
    id: 'nps-scholarship',
    name: 'SCHOLARSHIP BUNDLE',
    basePreset: 'SCHOLARSHIP',
    setCount: 2,
    sets: [{ label: 'Set 1', excludedDocs: [] }, { label: 'Set 2', excludedDocs: [] }]
  });
  assert.ok(schSet?.id);
  const presetOk = masterRegistry.deletePreset('SCHOLARSHIP');
  const presetBinId = masterRegistry._lastDeletedBinId;
  assert.strictEqual(presetOk, true);
  assert.ok(!masterRegistry.getPresetsMap().SCHOLARSHIP);
  assert.ok(!masterRegistry.getNamedPrintSetById('nps-scholarship'));

  const presetRestore = masterRegistry.restoreMasterRecycleItem(presetBinId);
  assert.strictEqual(presetRestore.restored, true);
  assert.deepStrictEqual(masterRegistry.getPresetsMap().SCHOLARSHIP, ['AADHAAR CARD', 'INCOME CERTIFICATE']);
  assert.ok(masterRegistry.getNamedPrintSetById('nps-scholarship'), 'Bound Named Print Set must restore along with Preset');
  console.log('  ✓ Preset delete + bound Named Print Set cascade restore verified.');

  // 3. Print Set, Linking Rule & Bulk Students Delete -> Unified Bin Filtering & Bulk Restore
  console.log('\nTest 3: All 5 Types Unified Listing, Bulk Student Delete & Bulk Restore');
  masterRegistry.parseQuickPasteLines('AARAV SHARMA\nPRIYA PATIL', { year: '1st Year', course: 'GNM' }, false);
  const studentsBefore = masterRegistry.getStudents();
  const sIds = studentsBefore.slice(0, 2).map(s => s.id);
  const bulkStu = masterRegistry.moveStudentsToRecycleBin(sIds, true);
  assert.strictEqual(bulkStu.movedCount, 2);

  masterRegistry.deleteNamedPrintSet('nps-test-aadhaar', true);
  const psBinId = masterRegistry._lastDeletedBinId;
  masterRegistry.deleteLinkedRule('test-aadhaar-link');
  const linkBinId = masterRegistry._lastDeletedBinId;

  const counts = masterRegistry.getMasterRecycleBinCounts();
  assert.strictEqual(counts.student, 2);
  assert.strictEqual(counts.printset, 1);
  assert.strictEqual(counts.link, 1);
  assert.strictEqual(counts.total, 4);

  const linkFiltered = masterRegistry.getMasterRecycleBinItems({ type: 'link', query: 'PAN' });
  assert.strictEqual(linkFiltered.length, 1);

  const bulkRestoreRes = masterRegistry.bulkRestoreMasterRecycleItems([bulkStu.binIds[0], psBinId, linkBinId]);
  assert.strictEqual(bulkRestoreRes.restoredCount, 3);
  assert.strictEqual(masterRegistry.getMasterRecycleBinCounts().total, 1);
  assert.ok(masterRegistry.getNamedPrintSetById('nps-test-aadhaar'));
  assert.ok(masterRegistry.getLinkedRules().some(r => r.id === 'test-aadhaar-link'));
  console.log('  ✓ Unified filtering, search & bulk restore verified across entity types.');

  // 4. Empty Recycle Bin Preserves DocReg Receipt Entries & Allows Snapshot Undo Recovery
  console.log('\nTest 4: Empty Recycle Bin Preserves DocReg Receipts + Purge Snapshot Undo Recovery');
  const existingDocregBin = JSON.parse(localStorage.getItem(MASTER_STORAGE_KEYS.RECYCLE_BIN) || '[]');
  existingDocregBin.push({ binId: 'docreg-receipt-keep', type: 'receipt', studentName: 'Receipt Test', deletedAt: new Date().toISOString() });
  localStorage.setItem(MASTER_STORAGE_KEYS.RECYCLE_BIN, JSON.stringify(existingDocregBin));

  masterRegistry.deleteDocument('INCOME CERTIFICATE');
  assert.strictEqual(masterRegistry.getMasterRecycleBinCounts().total, 2); // 1 student + 1 doc

  const emptyRes = masterRegistry.emptyMasterRecycleBin('all', true);
  assert.strictEqual(emptyRes.clearedCount, 2);
  assert.strictEqual(masterRegistry.getMasterRecycleBinCounts().total, 0);

  // Confirm DocReg receipt entry was NEVER touched
  const afterEmptyDocregBin = JSON.parse(localStorage.getItem(MASTER_STORAGE_KEYS.RECYCLE_BIN) || '[]');
  assert.strictEqual(afterEmptyDocregBin.length, 1);
  assert.strictEqual(afterEmptyDocregBin[0].binId, 'docreg-receipt-keep');

  // Undo Empty Recycle Bin via Snapshot Restore
  const undoCount = masterRegistry.restorePurgedBinSnapshots(emptyRes, true);
  assert.strictEqual(undoCount, 2);
  assert.strictEqual(masterRegistry.getMasterRecycleBinCounts().total, 2);
  console.log('  ✓ DocReg receipt isolation & Empty Bin snapshot Undo verified.');

  console.log('\n🎉 ALL 4 UNIFIED MASTER RECYCLE BIN TEST SUITES PASSED 100%!\n');
}

runTests();
