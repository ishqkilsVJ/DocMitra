/**
 * Print Studio 100-Preset & 10-Set Stress + Regression Test Suite
 */
import assert from 'assert';
import { PrintStudioEngine } from './print_studio_logic.js';
import { masterRegistry } from '../../src/core/master-registry.js';

const mockStorage = {};
global.localStorage = {
  getItem: (k) => (k in mockStorage ? mockStorage[k] : null),
  setItem: (k, v) => { mockStorage[k] = String(v); },
  removeItem: (k) => { delete mockStorage[k]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};

function runStressTests() {
  console.log('🧪 Starting Print Studio 100-Preset & 10-Set Stress Tests...\n');
  localStorage.clear();
  const engine = new PrintStudioEngine().init();
  const masterDocs = masterRegistry.getDocuments().map(d => d.officialName);
  assert.ok(masterDocs.length >= 25, 'Master pool should have >= 25 docs');

  // 1. Create 100 Presets with 12-15 different docs each
  const t0 = Date.now();
  const batchPresets = {};
  for (let p = 1; p <= 100; p++) {
    const docCount = 12 + (p % 4); // 12..15 docs
    const rotated = [];
    for (let i = 0; i < docCount; i++) {
      rotated.push(masterDocs[(p + i) % masterDocs.length]);
    }
    batchPresets[`STRESS PRESET ${String(p).padStart(3, '0')}`] = rotated;
  }
  masterRegistry.batchUpsertPresets(batchPresets, 'STRESS PRESET 001');
  engine.loadPresets();
  const elapsedMs = Date.now() - t0;
  assert.ok(Object.keys(engine.presets).length >= 102, 'Must hold 100+ presets cleanly');
  console.log(`  ✓ Created & loaded ${Object.keys(engine.presets).length} presets (12–15 docs each) in ${elapsedMs}ms.`);

  // 2. Test SAYALI mixed file types (.pdf, .jpg, .jpeg, .png) & Auto Add sequencing
  engine.setActivePreset('ADMISSION');
  const sayaliFiles = [
    { name: 'SAYALI AADHAAR CARD.jpg', path: 'C:/Docs/Sayali/SAYALI AADHAAR CARD.jpg' },
    { name: '10TH MARKSHEET SAYALI.pdf', path: 'C:/Docs/Sayali/10TH MARKSHEET SAYALI.pdf' },
    { name: 'SAYALI 12TH LC.png', path: 'C:/Docs/Sayali/SAYALI 12TH LC.png' },
    { name: 'SAYALI INCOME CERTIFICATE.jpeg', path: 'C:/Docs/Sayali/SAYALI INCOME CERTIFICATE.jpeg' },
    { name: 'SAYALI PHOTO.JPG', path: 'C:/Docs/Sayali/SAYALI PHOTO.JPG' },
    { name: 'SAYALI NOTES.docx', path: 'C:/Docs/Sayali/SAYALI NOTES.docx' } // non-printable skipped
  ];
  const autoRes = engine.filterAndSequenceFiles(sayaliFiles, 'ADMISSION');
  assert.strictEqual(autoRes.totalScanned, 5, 'Should scan 5 printable files (.pdf/.jpg/.jpeg/.png)');
  assert.ok(autoRes.matchedEntries.length >= 4, 'Should match Sayali files in ADMISSION preset');
  for (let i = 1; i < autoRes.matchedEntries.length; i++) {
    assert.ok(autoRes.matchedEntries[i].ruleIdx >= autoRes.matchedEntries[i - 1].ruleIdx, 'Auto Add must follow exact preset order');
  }
  console.log(`  ✓ SAYALI mixed (.pdf/.jpg/.jpeg/.png) Auto Add matched ${autoRes.matchedEntries.length} files in strict sequence.`);

  // 3. Test mergeQueueIntoPresetDocs sequence preservation when partial queue + new extra doc inserted early
  engine.createPreset('SEQ TEST PRESET', ['AADHAAR CARD', 'PAN CARD', 'BANK PASSBOOK', 'PHOTO']);
  const merged = engine.mergeQueueIntoPresetDocs('SEQ TEST PRESET', ['DOMICILE CERTIFICATE', 'AADHAAR CARD', 'BANK PASSBOOK']);
  assert.deepStrictEqual(
    merged,
    ['DOMICILE CERTIFICATE', 'AADHAAR CARD', 'PAN CARD', 'BANK PASSBOOK', 'PHOTO'],
    'Inserted doc at start must NOT displace BANK PASSBOOK behind PHOTO'
  );
  console.log('  ✓ mergeQueueIntoPresetDocs preserved exact sequence without displacing adjacent docs.');

  // 4. Test 10 Print Sets on a preset, excluding 1 doc per set, Rename Set, Delete Set #2, Reset, & Preset Delete cleanup
  const pName = 'STRESS PRESET 050';
  const pDocs = engine.getPresetDocs(pName);
  const tenSets = Array.from({ length: 10 }, (_, idx) => ({
    label: `Set ${idx + 1} Custom`,
    excludedDocs: [pDocs[idx % pDocs.length]]
  }));
  engine.savePresetSetConfig(pName, { setCount: 10, insertSeparator: true, sets: tenSets });
  let resolved = masterRegistry.getPresetResolvedSets(pName);
  assert.strictEqual(resolved.length, 10, 'Must resolve all 10 Print Sets');
  assert.strictEqual(resolved[0].docs.length, pDocs.length - 1, 'Set 1 must exclude 1 doc');
  assert.strictEqual(resolved[9].docs.length, pDocs.length - 1, 'Set 10 must exclude 1 doc');

  // Rename Set 3
  assert.strictEqual(masterRegistry.renamePrintSetInPreset(pName, 2, 'College File Copy'), true);
  resolved = masterRegistry.getPresetResolvedSets(pName);
  assert.strictEqual(resolved[2].label, 'College File Copy');

  // Delete Set 2 specifically (index 1) -> remaining 9 sets, Set 3 shifts to index 1
  assert.strictEqual(masterRegistry.deletePrintSetFromPreset(pName, 1), true);
  resolved = masterRegistry.getPresetResolvedSets(pName);
  assert.strictEqual(resolved.length, 9, 'Deleting Set 2 from 10 sets must leave 9 sets');
  assert.strictEqual(resolved[1].label, 'College File Copy', 'Set 3 must shift cleanly to position 2');

  // Print sequence across 9 sets with separator dots
  const dummyQueue = pDocs.map((d, i) => ({ id: `q_${i}`, docType: d, name: `${d}.pdf`, copies: 1 }));
  const seqPlan = engine.resolveSetPrintSequence(dummyQueue, engine.getPresetSetConfig(pName));
  assert.strictEqual(seqPlan.summary.activeSetsCount, 9);
  assert.strictEqual(seqPlan.summary.separatorPagesCount, 8, '9 active sets must have 8 separator pages');

  // Deleting preset cleans up docmitra_print_set_configs
  masterRegistry.deletePreset(pName);
  const rawSetCfg = JSON.parse(localStorage.getItem('docmitra_print_set_configs') || '{}');
  assert.strictEqual(rawSetCfg[pName], undefined, 'Deleted preset must clean up orphaned Print Set config');
  console.log('  ✓ 10-Set Matrix, per-set exclusions, Rename Set, Delete Set #2, Separator count & Preset delete cleanup verified.');

  // 4B. Test Named Print Sets CRUD (Create with name, Fixed Set 1..N labels, Rename, Delete, Preset cascade)
  const namedSaved = masterRegistry.upsertNamedPrintSet({
    name: 'ADMISSION 3 SETS',
    basePreset: 'ADMISSION',
    setCount: 3,
    insertSeparator: true,
    sets: [
      { label: 'Custom Ignored', excludedDocs: [] },
      { label: 'Ignored 2', excludedDocs: ['10TH MARKSHEET CERTIFICATE'] },
      { label: 'Ignored 3', excludedDocs: ['INCOME CERTIFICATE'] }
    ]
  });
  assert.ok(namedSaved && namedSaved.name === 'ADMISSION 3 SETS');
  assert.deepStrictEqual(namedSaved.sets.map(s => s.label), ['Set 1', 'Set 2', 'Set 3'], 'Set labels must always be fixed Set 1..N');
  assert.strictEqual(masterRegistry.renameNamedPrintSet(namedSaved.id, 'GNM 3 SETS'), true);
  const resolvedNamed = masterRegistry.getResolvedSetsForNamedPrintSet(namedSaved.id);
  assert.strictEqual(resolvedNamed.name, 'GNM 3 SETS');
  assert.strictEqual(resolvedNamed.resolvedSets[0].docs.length, 13);
  assert.strictEqual(resolvedNamed.resolvedSets[1].docs.length, 12);
  assert.strictEqual(masterRegistry.deleteNamedPrintSet(namedSaved.id), true);
  assert.strictEqual(masterRegistry.getNamedPrintSetById(namedSaved.id), null);
  console.log('  ✓ Named Print Sets Create, Fixed Set 1..N Labels, Rename & Delete verified.');

  // 5. Test Linked Document fulfillment & Manual Add canonicalization
  const fallbackMatch = engine.resolveDocumentMatch('10th_marksheet_sayali.pdf');
  assert.strictEqual(fallbackMatch.matchedDocType, '10TH MARKSHEET CERTIFICATE');
  const linkedAnalysis = engine.analyzeQueueAgainstPreset(
    [{ id: 'c1', docType: '10TH MARKSHEET CUM CERTIFICATE', name: '10th_cum_sayali.pdf', copies: 1 }],
    'ADMISSION'
  );
  assert.ok(linkedAnalysis.linkedCount >= 1, 'Combined doc must satisfy linked preset docs as LINKED OK');

  // 6. Test Partial & Unfulfilled Combined Preset Rule in Print Studio
  engine.createPreset('TEST_COMBINED_12TH', ['AADHAAR CARD', '12TH MARKSHEET CUM CERTIFICATE']);
  const partialQueueAnalysis = engine.analyzeQueueAgainstPreset(
    [
      { id: 'd1', docType: 'AADHAAR CARD', name: 'aadhaar.pdf', copies: 1 },
      { id: 'd2', docType: '12TH MARKSHEET CERTIFICATE', name: '12th_marksheet.pdf', copies: 1 }
    ],
    'TEST_COMBINED_12TH'
  );
  assert.strictEqual(partialQueueAnalysis.extraCount, 0, '12TH MARKSHEET CERTIFICATE must NOT be marked red EXTRA when preset asks for 12TH MARKSHEET CUM CERTIFICATE');
  assert.strictEqual(partialQueueAnalysis.loadedStates[1].inPreset, true, '12TH MARKSHEET CERTIFICATE must be marked inPreset=true');
  assert.deepStrictEqual(
    partialQueueAnalysis.missingRules.map(m => m.ruleName),
    ['12TH PASSING CERTIFICATE'],
    'Print Studio missingRules must show 12TH PASSING CERTIFICATE instead of 12TH MARKSHEET CUM CERTIFICATE'
  );
  const dummyMissingSlots = partialQueueAnalysis.displaySlots.filter(s => s.isMissingDummy).map(s => s.docType);
  assert.deepStrictEqual(dummyMissingSlots, ['12TH PASSING CERTIFICATE'], 'Print Queue dummy slot must show 12TH PASSING CERTIFICATE');

  const emptyPartsAnalysis = engine.analyzeQueueAgainstPreset(
    [{ id: 'd1', docType: 'AADHAAR CARD', name: 'aadhaar.pdf', copies: 1 }],
    'TEST_COMBINED_12TH'
  );
  assert.deepStrictEqual(
    emptyPartsAnalysis.missingRules.map(m => m.ruleName),
    ['12TH MARKSHEET CERTIFICATE', '12TH PASSING CERTIFICATE'],
    'When neither 12th part is loaded, Print Studio must list both single parts as missing'
  );
  engine.deletePreset('TEST_COMBINED_12TH');
  console.log('  ✓ Linked Document fulfillment, partial combined green-marking & missing part resolution verified.');

  // 7. Test Clean Preset Creation from Student Queue (Preset Mode OFF simulation) & Cross-Student 2-Set Matching
  const sanitizedDocs = engine.sanitizeDocsForPreset([
    { name: '01_ADHAR_PRITI_JALAMSING_KOKANI.pdf', docType: 'ADHAR PRITI JALAMSING KOKANI' },
    { name: '02_10TH_MARKSHEET_PRITI_JALAMSING_KOKANI.pdf', docType: '10TH MARKSHEET PRITI JALAMSING KOKANI' },
    { name: '03_11TH_MARKSHEET_PRITI_JALAMSING_KOKANI.pdf', docType: '11TH MARKSHEET PRITI JALAMSING KOKANI' },
    { name: '04_CAST_KOKANI_PRITI_JALAMSING.pdf', docType: 'CAST KOKANI PRITI JALAMSING' },
    { name: '05_VALIDITY_KOKANI_PRITI_JALAMSING.pdf', docType: 'VALIDITY KOKANI PRITI JALAMSING' }
  ]);
  assert.deepStrictEqual(sanitizedDocs, [
    'AADHAAR CARD',
    '10TH MARKSHEET CERTIFICATE',
    '11TH MARKSHEET',
    'CASTE CERTIFICATE',
    'VALIDITY CERTIFICATE'
  ], 'sanitizeDocsForPreset must strip student names and resolve canonical doc titles cleanly');

  const savedPresetName = engine.createPreset('SWAYAM ONLINE QA', sanitizedDocs);
  assert.strictEqual(savedPresetName, 'SWAYAM ONLINE QA');
  assert.deepStrictEqual(engine.getPresetDocs('SWAYAM ONLINE QA'), [
    'AADHAAR CARD',
    '10TH MARKSHEET CERTIFICATE',
    '11TH MARKSHEET',
    'CASTE CERTIFICATE',
    'VALIDITY CERTIFICATE'
  ]);

  const savedSwayamSets = engine.savePresetSetConfig('SWAYAM ONLINE QA', {
    setCount: 2,
    insertSeparator: true,
    sets: [
      { label: 'Set 1', excludedDocs: [] },
      { label: 'Set 2', excludedDocs: ['03_11TH_MARKSHEET_PRITI_JALAMSING_KOKANI.pdf', 'CAST KOKANI PRITI JALAMSING'] }
    ]
  });
  assert.deepStrictEqual(savedSwayamSets.sets[1].excludedDocs, ['11TH MARKSHEET', 'CASTE CERTIFICATE']);

  // Now simulate loading Student #2's folder files against SWAYAM ONLINE QA
  const student2Files = [
    { name: 'Aadhar_Valvi_Rohan_Suresh.pdf', path: 'C:/Docs/Valvi/Aadhar_Valvi_Rohan_Suresh.pdf' },
    { name: '10th_Marksheet_Rohan_Valvi.pdf', path: 'C:/Docs/Valvi/10th_Marksheet_Rohan_Valvi.pdf' },
    { name: '11th_Marksheet_Rohan_Valvi.pdf', path: 'C:/Docs/Valvi/11th_Marksheet_Rohan_Valvi.pdf' },
    { name: 'Caste_Rohan_Valvi.pdf', path: 'C:/Docs/Valvi/Caste_Rohan_Valvi.pdf' },
    { name: 'Validity_Rohan_Valvi.pdf', path: 'C:/Docs/Valvi/Validity_Rohan_Valvi.pdf' }
  ];
  const student2Filtered = engine.filterAndSequenceFiles(student2Files, 'SWAYAM ONLINE QA');
  assert.strictEqual(student2Filtered.matchedEntries.length, 5, '100% of Student #2 files (including 11TH MARKSHEET) must match SWAYAM ONLINE QA');
  assert.strictEqual(student2Filtered.skippedFiles.length, 0, 'Zero files may be skipped for Student #2');
  engine.deletePreset('SWAYAM ONLINE QA');
  console.log('  ✓ Student-free Preset saving, 2-Set exclusion sanitization & Cross-Student 100% matching verified.');

  console.log('\n🎉 ALL PRINT STUDIO 100-PRESET & 10-SET STRESS TESTS PASSED!');
}

runStressTests();
