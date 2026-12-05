/**
 * Unit Test Suite for DocMitra Print Studio V2 Engine
 * Tests Preset CRUD (New, Copy, Rename, Delete, Reorder), Document Pool Keywords,
 * Smart Folder Filtering (PDF/JPG/PNG only, skip non-preset files, exact preset sequence),
 * Standard Guard (10th vs 12th), Spelling Tolerance, and External Renamer/DocReg Sync.
 */

import assert from 'assert';
import {
  PrintStudioEngine,
  isPrintableFile,
  normalizeFilenameForMatch,
  isPresetRuleMatch
} from '../tools/print_studio/print_studio_logic.js';

const mockStorage = {};
global.localStorage = {
  getItem: (k) => (k in mockStorage ? mockStorage[k] : null),
  setItem: (k, v) => { mockStorage[k] = String(v); },
  removeItem: (k) => { delete mockStorage[k]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};

function runTests() {
  console.log('🧪 Starting DocMitra Print Studio Unit Tests...\n');

  // Test 1: Printable File Filter & Normalization
  console.log('Test 1: Printable Extensions & Filename Normalization');
  assert.strictEqual(isPrintableFile('aadhaar_rohan.pdf'), true);
  assert.strictEqual(isPrintableFile('PHOTO.JPG'), true);
  assert.strictEqual(isPrintableFile('LC_Scan.png'), true);
  assert.strictEqual(isPrintableFile('students.xlsx'), false);
  assert.strictEqual(isPrintableFile('notes.docx'), false);
  assert.strictEqual(normalizeFilenameForMatch('10th_marskheet-Amisha.pdf'), '10th marksheet amisha');
  console.log('  ✓ Printable filters & spelling normalizer verified.');

  // Test 2: Engine Init, Unified Master Pool (32 Docs) & 2 Presets (ADMISSION + EXTRA)
  console.log('\nTest 2: PrintStudioEngine Initialization, Unified Master Preset & Pool');
  localStorage.clear();
  const engine = new PrintStudioEngine().init();
  assert.deepStrictEqual(engine.getPresetNames(), ['ADMISSION', 'EXTRA']);
  assert.strictEqual(engine.activePreset, 'ADMISSION');
  assert.strictEqual(engine.getPresetDocs('ADMISSION').length, 13);
  assert.strictEqual(engine.getPresetDocs('EXTRA').length, 19);
  assert.strictEqual(engine.getPresetDocs('ADMISSION')[1], '10TH MARKSHEET CERTIFICATE');
  assert.strictEqual(engine.getPresetDocs('ADMISSION')[3], '12TH MARKSHEET CERTIFICATE');
  assert.strictEqual(engine.getPresetDocs('ADMISSION')[4], '12TH PASSING CERTIFICATE');
  assert.strictEqual(engine.getPresetDocs('ADMISSION')[7], 'VALIDITY CERTIFICATE');
  assert.strictEqual(engine.getPresetDocs('ADMISSION')[8], 'NATIONALITY AND DOMICILE CERTIFICATE');
  assert.strictEqual(engine.getPresetDocs('ADMISSION')[12], 'CET ALLOTMENT LETTER');
  assert.strictEqual(engine.docPool.length, 32, 'Unified Master document pool has exact 32 docs');
  assert.ok(engine.docPool.some(d => d.outputName === '12TH PASSING CERTIFICATE' && d.shortcut === '12P'));
  console.log(`  ✓ Initialized ${engine.getPresetNames().length} Unified Presets (ADMISSION 13 + EXTRA 19) & Unified Master Pool (${engine.docPool.length} docs).`);

  // Test 3: Smart Preset Folder Filtering & Strict Sequence Ordering
  console.log('\nTest 3: Smart Preset Folder Match, Non-Preset Skip & Exact Sequence');
  engine.setActivePreset('ADMISSION');
  const messyFolder = [
    { name: 'notes_readme.txt', path: 'C:/docs/notes_readme.txt' },
    { name: 'bank_passbook_amisha.pdf', path: 'C:/docs/bank_passbook_amisha.pdf' }, // In EXTRA, NOT in ADMISSION
    { name: 'cet_allotment_letter_amisha.pdf', path: 'C:/docs/cet_allotment_letter_amisha.pdf' }, // #13
    { name: '12th_pasing_amisha.jpg', path: 'C:/docs/12th_pasing_amisha.jpg' }, // #5 (12TH PASSING CERTIFICATE)
    { name: '10th_marskheet_amisha.pdf', path: 'C:/docs/10th_marskheet_amisha.pdf' }, // #2
    { name: 'ADR_Amisha_Kashiram.jpg', path: 'C:/docs/ADR_Amisha_Kashiram.jpg' }, // #1
    { name: 'Pankaj_Profile.pdf', path: 'C:/docs/Pankaj_Profile.pdf' }, // Must NOT match anything
    { name: 'caste_validity_amisha.pdf', path: 'C:/docs/caste_validity_amisha.pdf' }, // #8 (VALIDITY CERTIFICATE)
    { name: '12th_lc_amisha.jpg', path: 'C:/docs/12th_lc_amisha.jpg' }, // #6 (12TH LEAVING CERTIFICATE)
    { name: 'roster_sheet.xlsx', path: 'C:/docs/roster_sheet.xlsx' }
  ];

  const filtered = engine.filterAndSequenceFiles(messyFolder, 'ADMISSION');
  assert.strictEqual(filtered.totalScanned, 8, 'Only 8 PDF/JPG/PNG files should be scanned');
  assert.strictEqual(filtered.matchedEntries.length, 6, 'Only 6 files belong to ADMISSION preset');
  assert.strictEqual(filtered.skippedFiles.length, 2, 'BANK PASSBOOK & Pankaj_Profile must be skipped cleanly');
  assert.deepStrictEqual(
    filtered.matchedEntries.map(e => e.presetLabel),
    [
      'AADHAAR CARD',
      '10TH MARKSHEET CERTIFICATE',
      '12TH PASSING CERTIFICATE',
      '12TH LEAVING CERTIFICATE',
      'VALIDITY CERTIFICATE',
      'CET ALLOTMENT LETTER'
    ],
    'Matched PDF/JPG/PNG files must be ordered strictly in ADMISSION preset sequence!'
  );
  console.log('  ✓ Messy 10-file folder filtered to exact 6 preset docs in strict ADMISSION #1..#13 order.');

  // Test 4: 10th vs 12th Standard Guard & Synonym Equivalence
  console.log('\nTest 4: Standard Guard (10th vs 12th) & Synonyms');
  const m10 = engine.resolveDocumentMatch('10m_Gavit.pdf');
  const m12 = engine.resolveDocumentMatch('12m_Gavit.pdf');
  assert.strictEqual(m10.matchedDocType, '10TH MARKSHEET CERTIFICATE');
  assert.strictEqual(m12.matchedDocType, '12TH MARKSHEET CERTIFICATE');
  assert.strictEqual(isPresetRuleMatch('PASSBOOK BANK', 'BANK PASSBOOK'), true);
  assert.strictEqual(isPresetRuleMatch('CASTE VALIDITY CERTIFICATE', 'VALIDITY CERTIFICATE'), true);
  assert.strictEqual(isPresetRuleMatch('10TH MARKSHEET CERTIFICATE', '12TH MARKSHEET CERTIFICATE'), false);
  console.log('  ✓ 10th vs 12th isolation and Indian admin synonyms verified.');

  // Test 5: Preset CRUD (Create, Copy, Rename, Add/Remove/Reorder Docs, Delete)
  console.log('\nTest 5: Preset CRUD & Reorder Operations');
  assert.strictEqual(engine.createPreset('SCHOLARSHIP 2026', ['PHOTO', 'AADHAAR CARD']), 'SCHOLARSHIP 2026');
  assert.strictEqual(engine.addDocToPreset('SCHOLARSHIP 2026', 'INCOME CERTIFICATE'), true);
  assert.strictEqual(engine.addDocToPreset('SCHOLARSHIP 2026', 'INCOME CERTIFICATE'), false, 'Duplicate doc blocked');
  engine.reorderPresetDocs('SCHOLARSHIP 2026', 2, 0);
  assert.deepStrictEqual(engine.getPresetDocs('SCHOLARSHIP 2026'), ['INCOME CERTIFICATE', 'PHOTO', 'AADHAAR CARD']);

  const copiedName = engine.duplicatePreset('SCHOLARSHIP 2026', 'SCHOLARSHIP COPY');
  assert.strictEqual(copiedName, 'SCHOLARSHIP COPY');
  assert.strictEqual(engine.renamePreset('SCHOLARSHIP COPY', 'EBC SCHOLARSHIP'), true);
  assert.ok(engine.getPresetNames().includes('EBC SCHOLARSHIP'));
  assert.strictEqual(engine.deletePreset('EBC SCHOLARSHIP'), true);
  assert.ok(!engine.getPresetNames().includes('EBC SCHOLARSHIP'));
  console.log('  ✓ Preset Create, Copy, Rename, Reorder & Delete verified.');

  // Test 6: Document Pool CRUD & Renamer/DocRegister Read-Only Sync
  console.log('\nTest 6: Document Pool CRUD & External Preset Sync');
  const customType = engine.addDocumentType({ outputName: 'SPORTS QUOTA FORM', shortcut: 'SPQ', keywords: ['sports form', 'spq'] });
  assert.ok(customType && customType.shortcut === 'SPQ');
  assert.strictEqual(engine.resolveDocumentMatch('SPQ_Gavit_Amisha.jpg').matchedDocType, 'SPORTS QUOTA FORM');

  engine.updateDocumentType(customType.id, { outputName: 'NSS / SPORTS CERTIFICATE', shortcut: 'NSS', keywords: ['nss', 'sports'] });
  assert.strictEqual(engine.resolveDocumentMatch('NSS_Gavit.pdf').matchedDocType, 'NSS / SPORTS CERTIFICATE');
  assert.strictEqual(engine.deleteDocumentType(customType.id), true);

  localStorage.setItem('docmitra_rename_presets', JSON.stringify({
    'CUSTOM RENAMER CHECKLIST': [{ name: 'AADHAAR CARD' }, { name: '10TH MARKSHEET' }]
  }));
  const synced = engine.syncExternalPresets();
  assert.strictEqual(synced, 1);
  assert.ok(engine.getPresetNames().includes('CUSTOM RENAMER CHECKLIST'));
  console.log('  ✓ Document Pool CRUD & External Preset Read-Only Sync verified.');

  // Test 7: Session-Only Multi-Set Matrix (1-10 Sets), Exclusions & Bottom-Corner Dot Separator
  console.log('\nTest 7: Session-Only Multi-Set Matrix (1-10 Sets), Per-Set Skip & Dot Separator');
  const setDocs = [
    { docType: 'AADHAAR CARD', name: 'aadhaar.pdf', copies: 1 },
    { docType: '10TH MARKSHEET', name: '10th.pdf', copies: 1 },
    { docType: 'INCOME CERTIFICATE', name: 'income.pdf', copies: 1 },
    { docType: 'CET APPLICATION FORM', name: 'cet_app.pdf', copies: 1 }
  ];

  // Presets always initialize clean at Sets: 1 (no permanent Multi-Set persistence in Presets)
  assert.strictEqual(engine.getPresetSetConfig('ADMISSION').setCount, 1);

  const sessionCfg = engine.normalizeSetConfig({
    setCount: 2,
    insertSeparator: true,
    sets: [
      { label: 'Original Set', excludedDocs: ['INCOME CERTIFICATE', 'CET APPLICATION FORM'] },
      { label: 'Xerox Full Set', excludedDocs: [] }
    ]
  });
  const seq2 = engine.resolveSetPrintSequence(setDocs, sessionCfg);
  assert.strictEqual(seq2.summary.activeSetsCount, 2);
  assert.strictEqual(seq2.summary.totalDocItems, 6, '2 docs in Set 1 + 4 docs in Set 2 = 6 docs');
  assert.strictEqual(seq2.summary.separatorPagesCount, 1, '1 separator sheet between Set 1 and Set 2');
  assert.strictEqual(seq2.items[2].isSeparator, true);
  assert.strictEqual(seq2.items[2].cornerText, '.', 'Separator sheet must render single bottom-corner dot (.)');

  // 10-Set Matrix with different exclusions and Separator OFF
  const sets10 = Array.from({ length: 10 }, (_, idx) => ({
    label: `Set ${idx + 1}`,
    excludedDocs: idx === 0 ? ['AADHAAR CARD'] : (idx === 9 ? ['INCOME CERTIFICATE'] : [])
  }));
  const seq10 = engine.resolveSetPrintSequence(setDocs, { setCount: 10, insertSeparator: false, sets: sets10 });
  assert.strictEqual(seq10.summary.configuredSets, 10);
  assert.strictEqual(seq10.summary.activeSetsCount, 10);
  assert.strictEqual(seq10.summary.separatorPagesCount, 0, 'Separator OFF inserts 0 separators');
  assert.strictEqual(seq10.summary.totalDocItems, 38, '8 sets * 4 + 2 sets * 3 = 38 items');
  console.log('  ✓ Session-Only 2-Set & 10-Set Matrix, Exclusions & Bottom Dot Separator verified.');

  // Test 8: Per-Row Copies (1-5) Expansion & Strict Preset Slot Deduplication
  console.log('\nTest 8: Per-Row Copy Multiplier (1-5) & Preset Slot Deduplication');
  const copyDocs = [
    { docType: 'AADHAAR CARD', name: 'aadhaar.pdf', copies: 1 },
    { docType: '12TH PASSING CUM CERTIFICATE', name: 'passing.pdf', copies: 2 },
    { docType: 'INCOME CERTIFICATE', name: 'income.pdf', copies: 3 }
  ];
  const copyPlan = engine.resolveSetPrintSequence(copyDocs, { setCount: 1, insertSeparator: false });
  assert.strictEqual(copyPlan.summary.totalDocItems, 6, '1 + 2 + 3 copies = 6 print sheets');
  assert.deepStrictEqual(
    copyPlan.items.map(it => it.doc.docType),
    [
      'AADHAAR CARD',
      '12TH PASSING CUM CERTIFICATE',
      '12TH PASSING CUM CERTIFICATE',
      'INCOME CERTIFICATE',
      'INCOME CERTIFICATE',
      'INCOME CERTIFICATE'
    ]
  );

  const dupFolder = [
    { name: 'aadhaar_front.pdf', path: 'C:/docs/aadhaar_front.pdf' },
    { name: 'ADR_copy_2.jpg', path: 'C:/docs/ADR_copy_2.jpg' },
    { name: '10th_marksheet.pdf', path: 'C:/docs/10th_marksheet.pdf' }
  ];
  const dedupRes = engine.filterAndSequenceFiles(dupFolder, 'ADMISSION');
  assert.strictEqual(dedupRes.matchedEntries.length, 2, 'Duplicate Aadhaar file skipped cleanly');
  assert.strictEqual(dedupRes.skippedFiles.length, 1);
  console.log('  ✓ Per-row Copy Expansion (1-5) & Duplicate Document Filtering verified.');

  // Test 9: Missing Docs Inline Sequence + Green/Red Borders + Direct Update + Auto-Numbered Set Preset
  console.log('\nTest 9: Missing Docs Analyzer, Direct Update & Auto-Numbered Multi-Set Preset (2, 3...)');
  engine.createPreset('SAMPLE 5', ['AADHAAR CARD', '10TH MARKSHEET CERTIFICATE', '12TH MARKSHEET CERTIFICATE', 'CASTE CERTIFICATE', 'INCOME CERTIFICATE']);
  const partialQueue = [
    { docType: 'AADHAAR CARD', name: 'aadhaar.pdf' },
    { docType: '12TH MARKSHEET CERTIFICATE', name: '12th.pdf' },
    { docType: 'BANK PASSBOOK', name: 'bank.pdf' } // Extra manual doc NOT in SAMPLE 5
  ];
  const analysis = engine.analyzeQueueAgainstPreset(partialQueue, 'SAMPLE 5');
  assert.strictEqual(analysis.matchedCount, 2);
  assert.strictEqual(analysis.extraCount, 1);
  assert.deepStrictEqual(analysis.loadedStates.map(s => s.inPreset), [true, true, false]);
  assert.deepStrictEqual(analysis.missingRules.map(m => m.ruleName), ['10TH MARKSHEET CERTIFICATE', 'CASTE CERTIFICATE', 'INCOME CERTIFICATE']);
  assert.strictEqual(analysis.displaySlots[1].isMissingDummy, true);
  assert.strictEqual(analysis.displaySlots[1].docType, '10TH MARKSHEET CERTIFICATE');

  // Direct Save into Existing Preset updates docs without adding Sets
  engine.updatePresetDocs('SAMPLE 5', ['AADHAAR CARD', '12TH MARKSHEET CERTIFICATE', 'BANK PASSBOOK']);
  const afterDirectSave = engine.analyzeQueueAgainstPreset(partialQueue, 'SAMPLE 5');
  assert.strictEqual(afterDirectSave.extraCount, 0);
  assert.strictEqual(afterDirectSave.missingRules.length, 0);
  assert.strictEqual(engine.getPresetSetConfig('SAMPLE 5').setCount, 1);

  // Save This Preset from Multi-Set Modal creates auto-numbered <BASE> 2, 3 with persisted Sets
  const set2Cfg = {
    setCount: 2,
    insertSeparator: true,
    sets: [
      { label: 'Set 1', excludedDocs: [] },
      { label: 'Set 2', excludedDocs: ['BANK PASSBOOK'] }
    ]
  };
  const autoP2 = engine.createAutoNumberedSetPreset('SAMPLE 5', ['AADHAAR CARD', '12TH MARKSHEET', 'BANK PASSBOOK'], set2Cfg);
  const autoP3 = engine.createAutoNumberedSetPreset(autoP2, ['AADHAAR CARD', '12TH MARKSHEET'], set2Cfg);
  assert.strictEqual(autoP2, 'SAMPLE 5 2');
  assert.strictEqual(autoP3, 'SAMPLE 5 3');

  const reloaded = new PrintStudioEngine().init();
  assert.strictEqual(reloaded.getPresetSetConfig('SAMPLE 5').setCount, 1);
  assert.strictEqual(reloaded.getPresetSetConfig('SAMPLE 5 2').setCount, 2);
  assert.deepStrictEqual(reloaded.getPresetSetConfig('SAMPLE 5 2').sets[1].excludedDocs, ['BANK PASSBOOK']);
  console.log('  ✓ Inline Missing Placeholders, Green/Red Border States, Direct Preset Update & Auto-Numbered Multi-Set Presets verified.');

  // Test 10: Unified Document Linking Suppresses False Missing Slots (Non-Printable LINKED OK)
  console.log('\nTest 10: Print Studio Linked Document Fulfillment (Combined Clears Part1 & Part2)');
  engine.createPreset('LINKED ADMISSION', [
    'AADHAAR CARD',
    '10TH MARKSHEET CERTIFICATE',
    '10TH PASSING CERTIFICATE',
    'DOMICILE CERTIFICATE',
    'NATIONALITY CERTIFICATE'
  ]);
  const linkedFolderQueue = [
    { docType: 'AADHAAR CARD', name: 'aadhaar.pdf' },
    { docType: '10TH MARKSHEET CUM CERTIFICATE', name: '10th_combined.pdf' },
    { docType: 'NATIONALITY AND DOMICILE CERTIFICATE', name: 'domnat.pdf' }
  ];
  const linkedAnalysis = engine.analyzeQueueAgainstPreset(linkedFolderQueue, 'LINKED ADMISSION');
  assert.strictEqual(linkedAnalysis.missingRules.length, 0, 'Combined docs must clear Part 1 & Part 2 from Missing Alerts');
  assert.strictEqual(linkedAnalysis.extraCount, 0, 'Combined docs fulfilling preset links must NOT show red EXTRA');
  assert.strictEqual(linkedAnalysis.linkedCount, 4, 'All 4 separate parts should resolve as LINKED OK');
  const linkedOkSlots = linkedAnalysis.displaySlots.filter(s => s.isLinkedOk);
  assert.strictEqual(linkedOkSlots.length, 4);
  assert.strictEqual(linkedAnalysis.displaySlots.filter(s => s.isMissingDummy).length, 0);
  console.log('  ✓ Print Studio LINKED OK suppression verified with zero duplicate printable rows.');

  // Test 11: Folder Auto-Scan Includes Linked Combined File (12th Marksheet Cum Certificate)
  console.log('\nTest 11: Folder Scan Auto-Includes Linked Combined Document & Marks Parts LINKED OK');
  engine.createPreset('ADMISSION PARTS ONLY', [
    'AADHAAR CARD',
    '12TH MARKSHEET CERTIFICATE',
    '12TH PASSING CERTIFICATE'
  ]);
  const scanFiles = [
    { name: 'AADHAAR CARD STUDENT.pdf' },
    { name: '12TH MARKSHEET CUM CERTIFICATE STUDENT.pdf' }
  ];
  const scanRes = engine.filterAndSequenceFiles(scanFiles, 'ADMISSION PARTS ONLY');
  assert.strictEqual(scanRes.matchedEntries.length, 2, 'Linked 12TH MARKSHEET CUM CERTIFICATE must enter Print Queue');
  assert.ok(scanRes.matchedEntries.some(e => e.matchedDocType === '12TH MARKSHEET CUM CERTIFICATE' && e.viaLinked), 'Entry must preserve linked combined docType');
  const postScanAnalysis = engine.analyzeQueueAgainstPreset(
    scanRes.matchedEntries.map(e => ({ docType: e.presetLabel || e.matchedDocType, name: e.file.name })),
    'ADMISSION PARTS ONLY'
  );
  assert.strictEqual(postScanAnalysis.missingRules.length, 0, 'Both 12th Marksheet and 12th Passing must clear as LINKED OK');
  assert.strictEqual(postScanAnalysis.linkedCount, 2, '2 linked parts satisfied');
  console.log('  ✓ Folder scan auto-inclusion of linked documents verified.');

  // Test 12: Save Existing Preset Merges Queue Without Dropping Unloaded Docs
  console.log('\nTest 12: Merge Queue Into Preset Preserves Full Checklist (Never Shrinks to 4-5 Docs)');
  const full13Docs = engine.getPresetDocs('ADMISSION');
  assert.ok(full13Docs.length >= 10, 'ADMISSION preset baseline must have >= 10 docs');
  const merged = engine.mergeQueueIntoPresetDocs('ADMISSION', ['DOMICILE CERTIFICATE', 'AADHAAR CARD', 'CUSTOM EXTRA DOC']);
  assert.ok(merged.length >= full13Docs.length + 1, 'Merged preset must preserve all unloaded docs plus new custom doc');
  assert.ok(merged.indexOf('DOMICILE CERTIFICATE') < merged.indexOf('AADHAAR CARD'), 'Reordered queue docs must preserve new relative order');
  console.log('  ✓ Save Existing Preset merge guard verified.');

  // Test 13: Preset OFF Manual Quick Print — Order Preservation & Safe New Preset Creation
  console.log('\nTest 13: Preset OFF Manual Quick Print (Order Fidelity & ADMISSION Guard)');
  const admissionBefore = [...engine.getPresetDocs('ADMISSION')];
  const manualDocs = [
    { id: 'm1', docType: 'SCAN_03', name: 'scan_03.pdf', copies: 1 },
    { id: 'm2', docType: 'RANDOM_FORM', name: 'random_form.jpg', copies: 2 },
    { id: 'm3', docType: 'AADHAAR CARD', name: 'aadhaar.pdf', copies: 1 }
  ];
  const manualSeq = engine.resolveSetPrintSequence(manualDocs, { setCount: 1, insertSeparator: true, sets: [{ label: 'Set 1', excludedDocs: [] }] });
  assert.deepStrictEqual(
    manualSeq.items.map(item => item.doc.name),
    ['scan_03.pdf', 'random_form.jpg', 'random_form.jpg', 'aadhaar.pdf'],
    'Manual queue order & copy counts must stay intact regardless of ADMISSION rules'
  );
  const manualCreated = engine.createPreset('QUICK WALKIN SET', manualDocs.map(d => d.docType));
  assert.strictEqual(manualCreated, 'QUICK WALKIN SET');
  assert.strictEqual(engine.getPresetDocs('QUICK WALKIN SET').length, 3, 'New manual preset must contain only the 3 manual docs');
  assert.deepStrictEqual(engine.getPresetDocs('ADMISSION'), admissionBefore, 'ADMISSION preset must remain untouched');
  console.log('  ✓ Manual Quick Print sequence preservation & safe New Preset creation verified.');

  console.log('\n🎉 ALL 13 PRINT STUDIO UNIT TEST SUITES PASSED 100%!\n');
}

runTests();
