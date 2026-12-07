/**
 * Unit Tests for DocMitra Unified Single-Source Master Registry
 * Verifies legacy migration, 2-way doc/code rename cascading across Print Studio & Document Register,
 * shared Preset isolation from Print Set rules, Unified Linking, Cascade Delete & Student matching.
 */

import assert from 'assert';
import { DocMitraMasterRegistry, DEFAULT_MASTER_PRESET_NAME } from '../src/core/master-registry.js';
import { generateStudentTemplateXlsxBytes, exportStudentsRosterXlsxBytes, parseStudentsXlsxBuffer } from '../src/services/export-import-service.js';
import { PrintStudioEngine } from '../tools/print_studio/print_studio_logic.js';
import { DocumentRegisterEngine } from '../tools/document_register/document_register_logic.js';

const mockStorage = {};
global.localStorage = {
  getItem: (k) => (k in mockStorage ? mockStorage[k] : null),
  setItem: (k, v) => { mockStorage[k] = String(v); },
  removeItem: (k) => { delete mockStorage[k]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};

async function runTests() {
  console.log('🧪 Starting DocMitra Unified Master Registry Unit Tests...\n');

  // Test 1: Legacy Migration (Zero Data Loss)
  console.log('Test 1: Legacy Storage Migration & Canonical Normalization');
  localStorage.clear();
  localStorage.setItem('docmitra_docreg_students', JSON.stringify([
    { id: 'stu_1', name: 'SNEHA SURESH DESHMUKH', admissionNo: 'ADM-2026-0002', rollNo: '102', year: '1st Year', customFields: { custom_cet_app: '262113252' } }
  ]));
  localStorage.setItem('docmitra_docreg_presets', JSON.stringify({
    'CUSTOM COLLEGE LIST': ['AADHAAR CARD', '10TH MARKSHEET', 'BONAFIDE CERTIFICATE']
  }));
  localStorage.setItem('docmitra_custom_shortcuts', JSON.stringify([
    { code: 'NSP', canonical: 'NATIONAL SCHOLARSHIP FORM', keywords: ['nsp', 'national scholarship'] }
  ]));

  const reg = new DocMitraMasterRegistry().init(true);
  assert.strictEqual(reg.getStudents().length, 1);
  assert.strictEqual(reg.getStudents()[0].customFields.custom_cet_app, '262113252');
  assert.ok(reg.getPresetsMap()[DEFAULT_MASTER_PRESET_NAME]);
  assert.deepStrictEqual(reg.getPresetsMap()['CUSTOM COLLEGE LIST'], ['AADHAAR CARD', '10TH MARKSHEET CERTIFICATE', 'BONAFIDE CERTIFICATE']);
  assert.ok(reg.getDocuments().some(d => d.officialName === 'NATIONAL SCHOLARSHIP FORM' && d.shortCode === 'NSP'));
  console.log('  ✓ Legacy students, presets, shortcuts & official doc names migrated with zero data loss.');

  // Test 2: Single Doc Edit Cascades Across Presets, Print Studio Sets & DocRegister Badges
  console.log('\nTest 2: 2-Way Document Rename Cascading Across Print Studio & Document Register');
  const printEng = new PrintStudioEngine().init();
  printEng.savePresetSetConfig(DEFAULT_MASTER_PRESET_NAME, {
    setCount: 2,
    insertSeparator: true,
    sets: [
      { label: 'Original', excludedDocs: ['APAAR ID'] },
      { label: 'Full', excludedDocs: [] }
    ]
  });

  reg.upsertDocument({
    oldName: 'APAAR ID',
    officialName: 'ABC / APAAR STUDENT ID',
    shortCode: 'ABCID',
    badge: 'optional'
  });

  // Verify Master Preset, Print Studio Sets & Doc Register all see the updated official name
  assert.ok(reg.getPresetsMap()[DEFAULT_MASTER_PRESET_NAME].includes('ABC / APAAR STUDENT ID'));
  const resolvedSets = reg.getPresetResolvedSets(DEFAULT_MASTER_PRESET_NAME);
  assert.strictEqual(resolvedSets.length, 2);
  assert.ok(!resolvedSets[0].docs.includes('ABC / APAAR STUDENT ID'));
  assert.ok(resolvedSets[1].docs.includes('ABC / APAAR STUDENT ID'));

  const printAfter = new PrintStudioEngine().init();
  assert.ok(printAfter.getPresetDocs(DEFAULT_MASTER_PRESET_NAME).includes('ABC / APAAR STUDENT ID'));
  assert.strictEqual(printAfter.getPresetSetConfig(DEFAULT_MASTER_PRESET_NAME).sets[0].excludedDocs[0], 'ABC / APAAR STUDENT ID');

  const docRegAfter = new DocumentRegisterEngine();
  docRegAfter.init();
  assert.ok(docRegAfter.presets[DEFAULT_MASTER_PRESET_NAME].includes('ABC / APAAR STUDENT ID'));
  assert.strictEqual(docRegAfter.getDocumentBadge('ABC / APAAR STUDENT ID'), 'optional');
  assert.strictEqual(reg.resolveCanonicalDocName('APAAR ID'), 'ABC / APAAR STUDENT ID', 'Old alias still resolves to updated Official Name');
  assert.strictEqual(reg.resolveCanonicalDocName('ABCID'), 'ABC / APAAR STUDENT ID', 'Short code resolves to Official Name');
  console.log('  ✓ Document rename & short code cascaded across Master Presets, Print Sets & Document Register cleanly.');

  // Test 3: Student Folder Matching
  console.log('\nTest 3: Student Folder Name Fuzzy Token Matching');
  const match1 = reg.findStudentByFolderName('102_Deshmukh_Sneha');
  assert.ok(match1 && match1.id === 'stu_1');
  const match2 = reg.findStudentByFolderName('Scan_ADM-2026-0002');
  assert.ok(match2 && match2.id === 'stu_1');
  assert.strictEqual(reg.findStudentByFolderName('Unknown_Folder_XYZ'), null);
  console.log('  ✓ Folder name -> Master Student matching verified.');

  // Test 4: Unified Document Linking Rules, Cascade Delete & Bi-Directional Satisfaction
  console.log('\nTest 4: Unified Document Linking Rules, Cascade Delete & Bi-Directional Satisfaction');
  assert.strictEqual(reg.getDocuments().length, 33, '32 canonical docs + 1 migrated NSP custom shortcut');
  const linkedDefaults = reg.getLinkedRules();
  assert.strictEqual(linkedDefaults.length, 3, 'Exact 3 default linking rules should seed automatically');

  // Case A: Combined document fulfills Part 1 & Part 2
  const part1Sat = reg.resolveSatisfiedDocInfo('10TH MARKSHEET CERTIFICATE', ['10TH MARKSHEET CUM CERTIFICATE']);
  assert.strictEqual(part1Sat.satisfied, true);
  assert.strictEqual(part1Sat.viaLinked, true);
  assert.strictEqual(part1Sat.matchType, 'combined-covers-part');

  // Case B: Both Part 1 + Part 2 fulfill Combined document (single part alone does NOT)
  const combPartial = reg.resolveSatisfiedDocInfo('NATIONALITY AND DOMICILE CERTIFICATE', ['DOMICILE CERTIFICATE']);
  assert.strictEqual(combPartial.satisfied, false);
  const combBoth = reg.resolveSatisfiedDocInfo('NATIONALITY AND DOMICILE CERTIFICATE', ['DOMICILE CERTIFICATE', 'NATIONALITY CERTIFICATE']);
  assert.strictEqual(combBoth.satisfied, true);
  assert.strictEqual(combBoth.viaLinked, true);
  assert.strictEqual(combBoth.matchType, 'parts-cover-combined');

  // Add custom link rule & verify checklist propagation
  reg.upsertLinkedRule({
    id: 'custom_college_clearance',
    part1: 'BANK PASSBOOK',
    part2: 'BONAFIDE CERTIFICATE',
    combined: 'COLLEGE CLEARANCE SET',
    type: 'combined'
  });
  const ckUpdates = reg.computeLinkedChecklistUpdates(
    'COLLEGE CLEARANCE SET',
    true,
    ['BANK PASSBOOK', 'BONAFIDE CERTIFICATE', 'COLLEGE CLEARANCE SET']
  );
  assert.strictEqual(ckUpdates.targets.length, 2);
  assert.ok(ckUpdates.targets.some(t => t.docName === 'BANK PASSBOOK' && t.reason.startsWith('VIA ')));
  assert.ok(ckUpdates.targets.some(t => t.docName === 'BONAFIDE CERTIFICATE' && t.reason.startsWith('VIA ')));

  // Cascade delete test: deleting DOMICILE CERTIFICATE removes from EXTRA & unlinks DOM+NAT rule
  const delRes = reg.deleteDocument('DOMICILE CERTIFICATE');
  assert.strictEqual(delRes.deleted, true);
  assert.ok(delRes.removedFromPresets.includes('EXTRA'), 'Deleted doc must cascade out of EXTRA preset');
  assert.strictEqual(delRes.unlinkedRules.length, 1, 'Deleted linked doc must auto-unlink broken rule');
  assert.strictEqual(reg.deleteLinkedRule('custom_college_clearance'), true);

  // Verify v1.7.0 -> v2.0.0 clean upgrade prunes old clutter into exact 32 docs + 2 presets + 3 links
  localStorage.setItem('docmitra_master_version', 'v1.7.0');
  const upgraded = new DocMitraMasterRegistry().init(true);
  assert.strictEqual(upgraded.getDocuments().length, 32, 'Upgrade must leave exact 32 final docs');
  assert.deepStrictEqual(Object.keys(upgraded.getPresetsMap()), ['ADMISSION', 'EXTRA']);
  assert.strictEqual(upgraded.getLinkedRules().length, 3);
  console.log('  ✓ Unified Linking, Cascade Delete, v2.0.0 Migration & Bi-Directional satisfaction verified.');

  // Test 5: v1.8.x Missing ShortCode Healing & Alias Dedup (33 -> 32 + 10P/12M/12P/12L restored)
  console.log('\nTest 5: v1.8.x Missing ShortCode Healing & Alias Dedup');
  localStorage.clear();
  localStorage.setItem('docmitra_master_version', 'v1.8.2');
  const brokenV18Docs = upgraded.getDocuments().map(d => {
    if (['10TH PASSING CERTIFICATE', '12TH MARKSHEET CERTIFICATE', '12TH PASSING CERTIFICATE', '12TH LEAVING CERTIFICATE'].includes(d.officialName)) {
      return { ...d, shortCode: '' };
    }
    return d;
  });
  // Inject a 33rd phantom duplicate alias entry ('AADHAR CARD' without code alongside 'AADHAAR CARD')
  brokenV18Docs.push({ id: 'phantom-aadhar', officialName: 'AADHAR CARD', shortCode: '', keywords: ['uidai'], aliases: [] });
  localStorage.setItem('docmitra_master_docs', JSON.stringify(brokenV18Docs));
  localStorage.setItem('docmitra_master_presets', JSON.stringify({ ADMISSION: ['AADHAAR CARD', '10TH PASSING CERTIFICATE', '12TH MARKSHEET CERTIFICATE', '12TH PASSING CERTIFICATE', '12TH LEAVING CERTIFICATE'], EXTRA: [] }));

  const healed = new DocMitraMasterRegistry().init(true);
  assert.strictEqual(healed.getDocuments().length, 32, 'Phantom 33rd alias doc must merge into 32 canonical docs');
  assert.strictEqual(healed.getDocuments().every(d => Boolean(d.shortCode)), true, 'All 32 canonical docs must have shortCode populated');
  assert.strictEqual(healed.getDocuments().find(d => d.officialName === '10TH PASSING CERTIFICATE')?.shortCode, '10P');
  assert.strictEqual(healed.getDocuments().find(d => d.officialName === '12TH MARKSHEET CERTIFICATE')?.shortCode, '12M');
  assert.strictEqual(healed.getDocuments().find(d => d.officialName === '12TH PASSING CERTIFICATE')?.shortCode, '12P');
  assert.strictEqual(healed.getDocuments().find(d => d.officialName === '12TH LEAVING CERTIFICATE')?.shortCode, '12L');
  const renamePresetsMirror = JSON.parse(localStorage.getItem('docmitra_rename_presets'));
  assert.strictEqual(renamePresetsMirror.ADMISSION.find(x => x.name === '10TH PASSING CERTIFICATE')?.code, '10P', 'Renamer preset mirror must also receive healed 10P code');
  console.log('  ✓ Healed all missing shortCodes (10P, 12M, 12P, 12L) & deduplicated phantom 33rd alias doc cleanly.');

  // Test 6: Student Bulk Update, Quick Paste, Custom Columns, Recycle Bin & Free-Style Linking Edit
  console.log('\nTest 6: Student Bulk Update, Quick Paste, Custom Columns, Recycle Bin & Free-Style Link Edit');
  const qp = healed.parseQuickPasteLines('1. DESHMUKH SNEHA SURESH\n2. YADAV VIJAY PUNVASI', { batchYear: '2025-26', year: '1st Year', course: 'GNM Nursing', category: 'OBC' });
  assert.strictEqual(qp.addedCount, 2);
  const stuIds = healed.getStudents().map(s => s.id);
  const bulkRes = healed.bulkUpdateStudents(stuIds, { batchYear: '2026-27', year: '2nd Year', category: 'OPEN' });
  assert.strictEqual(bulkRes.updatedCount, 2);
  assert.ok(healed.getStudents().every(s => s.batchYear === '2026-27' && s.year === '2nd Year' && s.category === 'OPEN'));

  const newCol = healed.addCustomColumn('BLOOD GROUP');
  assert.ok(newCol && healed.getCustomColumns().some(c => c.label === 'BLOOD GROUP'));
  assert.strictEqual(healed.deleteCustomColumn(newCol.key), true);

  const victimId = stuIds[0];
  assert.strictEqual(healed.moveStudentToRecycleBin(victimId), true);
  assert.strictEqual(healed.getStudents().length, 1);
  const binItems = healed.getDeletedStudents().students;
  assert.strictEqual(binItems.length, 1);
  assert.strictEqual(healed.restoreDeletedStudent(binItems[0].binId), true);
  assert.strictEqual(healed.getStudents().length, 2);

  // Free-Style Link Rule Update (including custom un-registered doc name)
  const editedRule = healed.updateLinkedRule('10th-marksheet-passing-link', {
    part1: '10TH MARKSHEET CERTIFICATE',
    part2: '10TH PASSING CERTIFICATE',
    combined: '10TH BOARD COMBINED CERTIFICATE',
    type: 'combined'
  });
  assert.ok(editedRule && editedRule.combined === '10TH BOARD COMBINED CERTIFICATE');
  assert.ok(healed.getDocuments().some(d => d.officialName === '10TH BOARD COMBINED CERTIFICATE'), 'Free-style custom doc auto-registered in Master Docs Pool');
  // Verify schema v2.0.0 reload preserves data cleanly
  const reloadedV2 = new DocMitraMasterRegistry().init(true);
  assert.strictEqual(reloadedV2.getStudents().length, 2);
  console.log('  ✓ Bulk Student Update, Quick Paste, Recycle Bin Restore & Free-Style Link Edit verified.');

  // Test 7: Spelling-Tolerant Fuzzy Folder -> Master Student Matcher
  console.log('\nTest 7: Fuzzy Spelling-Tolerant Student Folder Matching');
  reloadedV2.setStudents([
    { id: 'stu_fuzzy_1', name: 'BAHIRAM KANHAIYALAL SHIVDAS', admissionNo: 'ADM-2026-0001', rollNo: '101' },
    { id: 'stu_fuzzy_2', name: 'DESHMUKH SNEHA SURESH', admissionNo: 'ADM-2026-0002', rollNo: '102' }
  ], false);
  const typo1 = reloadedV2.findStudentByFolderName('Bahram Kanhiyalal Shi');
  assert.ok(typo1 && typo1.id === 'stu_fuzzy_1', 'Must match typo + truncated middle/last token');
  const typo2 = reloadedV2.findStudentByFolderName('102_Deshmuk_Senha_Batch_2026');
  assert.ok(typo2 && typo2.id === 'stu_fuzzy_2', 'Must match misspelled surname/first name with noise tokens');
  const typo3 = reloadedV2.findStudentByFolderName('snehadeshmukh');
  assert.ok(typo3 && typo3.id === 'stu_fuzzy_2', 'Must match single-token joined folder name');
  assert.strictEqual(reloadedV2.findStudentByFolderName('New Folder Scan 2026'), null, 'Pure noise folder must not false-match');
  console.log('  ✓ Spelling mistakes, truncated folder names, spaceless names & noise guard verified.');

  // Test 8: Linked Siblings Expansion & Preset Rule Index Lookup (12th Cum Certificate)
  console.log('\nTest 8: Linked Siblings Expansion & Preset Rule Index Lookup');
  reloadedV2.upsertLinkedRule({
    part1: '12TH MARKSHEET CERTIFICATE',
    part2: '12TH PASSING CERTIFICATE',
    combined: '12TH MARKSHEET CUM CERTIFICATE',
    type: 'combined'
  });
  const activePartsPreset = ['AADHAAR CARD', '12TH MARKSHEET CERTIFICATE', '12TH PASSING CERTIFICATE'];
  const siblings = reloadedV2.getLinkedSiblingsForPreset(activePartsPreset);
  assert.ok(siblings.some(s => s.officialName === '12TH MARKSHEET CUM CERTIFICATE'), 'Linked combined sibling must expand into preset matchers');
  const linkedHit = reloadedV2.findLinkedPresetRuleIndex('12TH MARKSHEET CUM CERTIFICATE', activePartsPreset);
  assert.strictEqual(linkedHit.ruleIndex, 1, '12TH MARKSHEET CUM CERTIFICATE must map to 12TH MARKSHEET slot #1');
  console.log('  ✓ Linked siblings & preset rule index resolution verified.');

  // Test 9: Unified Student Column Add (Type), Rename, Delete, Restore & Excel Sync
  console.log('\nTest 9: Student Column Management & 4-Way Excel Sync');
  const colReg = reloadedV2;
  const admDateCol = colReg.addCustomColumn('ADMISSION DATE', 'date');
  assert.ok(admDateCol && admDateCol.type === 'date', 'Added column must preserve Date Picker type');
  assert.strictEqual(colReg.renameStudentColumn('rollNo', 'REGISTER NO'), true, 'Built-in rollNo must rename cleanly');
  assert.strictEqual(colReg.renameStudentColumn(admDateCol.key, 'JOINING DATE', 'date'), true, 'Custom column must rename cleanly');
  assert.strictEqual(colReg.deleteStudentColumn('name'), false, 'Name column must stay delete-protected');
  const delCat = colReg.deleteStudentColumn('category');
  assert.ok(delCat && delCat.kind === 'builtin', 'Built-in Category column must delete cleanly');

  const colSchema = colReg.getStudentColumnsSchema();
  assert.ok(colSchema.allActive.some(c => c.key === 'rollNo' && c.label === 'REGISTER NO'), 'Renamed built-in column must reflect in schema');
  assert.ok(colSchema.allActive.some(c => c.key === admDateCol.key && c.label === 'JOINING DATE' && c.type === 'date'), 'Renamed custom date column must reflect in schema');
  assert.ok(!colSchema.allActive.some(c => c.key === 'category'), 'Deleted built-in column must be omitted from active schema');
  assert.ok(colSchema.deletedBuiltIn.some(c => c.key === 'category'), 'Deleted built-in column must appear in restore tray');

  // Verify Excel Template + Export + Import preserve renamed headers, batchYear, custom date column & deleted omissions
  const tplRes = await generateStudentTemplateXlsxBytes({
    customColumns: colSchema.activeCustom,
    deletedBuiltInFields: colSchema.deletedBuiltInFields,
    fieldColumnLabels: colSchema.fieldColumnLabels
  });
  assert.ok(tplRes.headers.includes('REGISTER NO'), 'Default Template (.xlsx) must export renamed header REGISTER NO');
  assert.ok(tplRes.headers.includes('BATCH'), 'Default Template (.xlsx) must include BATCH');
  assert.ok(tplRes.headers.includes('JOINING DATE'), 'Default Template (.xlsx) must include custom column JOINING DATE');
  assert.ok(!tplRes.headers.includes('CAT') && !tplRes.headers.includes('Category'), 'Default Template (.xlsx) must omit deleted Category');

  const expRes = await exportStudentsRosterXlsxBytes({
    students: [{
      id: 'stu_col_1',
      name: 'PRIYA PATIL',
      batchYear: '2026-27',
      year: '1st Year',
      admissionNo: 'ADM-01',
      rollNo: 'REG-77',
      course: 'GNM Nursing',
      customFields: { [admDateCol.key]: '2026-07-01' }
    }],
    customColumns: colSchema.activeCustom,
    deletedBuiltInFields: colSchema.deletedBuiltInFields,
    fieldColumnLabels: colSchema.fieldColumnLabels
  });
  assert.ok(expRes.headers.includes('REGISTER NO'), 'Export Excel (.xlsx) must reflect renamed REGISTER NO header');
  assert.ok(expRes.headers.includes('JOINING DATE'), 'Export Excel (.xlsx) must reflect custom column header');
  const reimported = await parseStudentsXlsxBuffer(expRes.bytes.buffer, {
    customColumns: colSchema.activeCustom,
    deletedBuiltInFields: colSchema.deletedBuiltInFields,
    fieldColumnLabels: colSchema.fieldColumnLabels
  });
  assert.strictEqual(reimported.students.length, 1);
  assert.strictEqual(reimported.students[0].rollNo, 'REG-77', 'Re-importing renamed REGISTER NO header must map back to rollNo');
  assert.strictEqual(reimported.students[0].customFields[admDateCol.key], '2026-07-01', 'Re-importing custom Date column must map back cleanly');

  assert.strictEqual(colReg.restoreBuiltInStudentColumn('category'), true, 'Deleted Category column must restore cleanly');
  assert.ok(colReg.getStudentColumnsSchema().allActive.some(c => c.key === 'category'));
  console.log('  ✓ Student Column Add/Type/Rename/Delete/Restore & 4-Way Excel Sync verified.');

  // Test 10: Zero Keyword Overlaps, Duplicate Name/Code/Keyword Guards & Legacy Healing
  console.log('\nTest 10: Zero Keyword Overlaps & Duplicate Name/Code/Keyword Guards');
  const guardReg = new DocMitraMasterRegistry().init(true);
  const allDocs = guardReg.getDocuments();
  const seenKws = new Map();
  for (const d of allDocs) {
    for (const kw of d.keywords) {
      assert.ok(!seenKws.has(kw), `Overlapping keyword "${kw}" found in both ${seenKws.get(kw)} and ${d.officialName}`);
      seenKws.set(kw, d.officialName);
    }
  }

  // Attempting to add duplicate AADHAAR CARD with a different shortCode must be rejected without overwriting
  const aadhaarBefore = guardReg.getDocuments().find(d => d.officialName === 'AADHAAR CARD');
  const dupNameRes = guardReg.upsertDocument({
    officialName: 'AADHAAR CARD',
    shortCode: 'XYZ',
    keywords: ['xyz aadhaar'],
    mode: 'add',
    rejectDuplicate: true
  });
  assert.strictEqual(dupNameRes?.error, 'validation-failed');
  assert.ok(dupNameRes.validation?.nameConflict, 'Must report nameConflict on duplicate AADHAAR CARD add');
  const aadhaarAfter = guardReg.getDocuments().find(d => d.officialName === 'AADHAAR CARD');
  assert.strictEqual(aadhaarAfter.shortCode, aadhaarBefore.shortCode, 'Existing AADHAAR CARD must NEVER be overwritten on duplicate add');

  // Attempting to add with another document's shortCode or keyword must fail validation
  const dupKwVal = guardReg.validateDocumentInput({
    officialName: '10TH MARKSHEET CERTIFICATE FAIL',
    shortCode: '10MF',
    keywords: ['10th marksheet', '10th marksheet fail'],
    mode: 'add'
  });
  assert.strictEqual(dupKwVal.valid, false);
  assert.strictEqual(dupKwVal.keywordConflicts.length, 1);
  assert.strictEqual(dupKwVal.keywordConflicts[0].keyword, '10th marksheet');
  assert.strictEqual(dupKwVal.keywordConflicts[0].docName, '10TH MARKSHEET CERTIFICATE');

  const dupCodeVal = guardReg.validateDocumentInput({
    officialName: 'NEW UNIQUE DOC',
    shortCode: 'ADR',
    keywords: ['new unique doc'],
    mode: 'add'
  });
  assert.strictEqual(dupCodeVal.valid, false);
  assert.strictEqual(dupCodeVal.codeConflict?.docName, 'AADHAAR CARD');

  // Conflict-free smart keyword auto-generation
  const smartKws = guardReg.generateUniqueKeywordsForDoc('10TH MARKSHEET CERTIFICATE FAIL', '10MF');
  assert.ok(smartKws.includes('10th marksheet certificate fail'));
  assert.ok(smartKws.includes('10mf'));
  assert.ok(!smartKws.includes('10th marksheet'), 'Auto-generated keywords must never overlap existing doc keywords');
  console.log('  ✓ Zero keyword overlaps, duplicate name/code/keyword guards & smart unique keywords verified.');

  // Test 11: Required #1 Name & #2 Photo Lock + Photo Upload Input Type + Safe Excel Export
  console.log('\nTest 11: Required #1 Name & #2 Photo Lock + Photo Upload Input Type');
  const schema11 = guardReg.getStudentColumnsSchema();
  assert.strictEqual(schema11.allActive[0].key, 'name', 'Column #1 must be Name of Student');
  assert.strictEqual(schema11.allActive[0].deleteLocked, true, 'Column #1 Name must be deleteLocked');
  assert.strictEqual(schema11.allActive[1].key, 'photo', 'Column #2 must be Photo');
  assert.strictEqual(schema11.allActive[1].deleteLocked, true, 'Column #2 Photo must be deleteLocked');
  assert.strictEqual(guardReg.deleteStudentColumn('name'), false, 'Name column must be delete-protected');
  assert.strictEqual(guardReg.deleteStudentColumn('photo'), false, 'Photo column must be delete-protected');
  assert.strictEqual(guardReg.renameStudentColumn('photo', 'CANDIDATE PHOTO'), true, 'Photo column must still allow renaming');

  const pPhotoCol = guardReg.addCustomColumn('PARENTS PHOTO', 'photo');
  assert.ok(pPhotoCol && pPhotoCol.type === 'photo', 'Custom Photo Upload column must persist type=photo');
  const schemaAfterPhoto = guardReg.getStudentColumnsSchema();
  const expPhotoRes = await exportStudentsRosterXlsxBytes({
    students: [{
      id: 'stu_photo_1',
      name: 'PRIYA PATIL',
      batchYear: '2026-27',
      year: '1st Year',
      customFields: { [pPhotoCol.key]: 'data:image/jpeg;base64,ABC123' }
    }],
    customColumns: schemaAfterPhoto.activeCustom,
    deletedBuiltInFields: schemaAfterPhoto.deletedBuiltInFields,
    fieldColumnLabels: schemaAfterPhoto.fieldColumnLabels
  });
  const parsedPhotoExp = await parseStudentsXlsxBuffer(expPhotoRes.bytes.buffer, {
    customColumns: schemaAfterPhoto.activeCustom,
    deletedBuiltInFields: schemaAfterPhoto.deletedBuiltInFields,
    fieldColumnLabels: schemaAfterPhoto.fieldColumnLabels
  });
  assert.strictEqual(
    parsedPhotoExp.students[0].customFields[pPhotoCol.key],
    undefined,
    'Excel export placeholder "✓ Photo" must not overwrite photo data URL on re-import'
  );
  console.log('  ✓ Required #1 Name, #2 Photo lock, Photo Upload column type & safe Excel export verified.');

  // Test 12: Deleting Last Custom Column Must Never Resurrect Default Custom Columns
  console.log('\nTest 12: Custom Column Delete Permanence & Stale DocReg Cleanup');
  const existingCustomKeys = guardReg.getCustomColumns().map(c => c.key);
  assert.ok(existingCustomKeys.includes('custom_cet_app') && existingCustomKeys.includes('custom_air_no'));
  existingCustomKeys.forEach(k => assert.ok(guardReg.deleteStudentColumn(k)));
  assert.strictEqual(guardReg.getCustomColumns().length, 0, 'Deleting all custom columns must leave 0 custom columns');
  guardReg.init(true); // Simulate docmitra:master-changed force reload + restart
  assert.strictEqual(guardReg.getCustomColumns().length, 0, 'Force init(true) must NOT resurrect AIR NO. or CET APP.');
  assert.ok(guardReg.deleteStudentColumn('category'));
  assert.ok(guardReg.deleteStudentColumn('aadhaarNo'));
  guardReg.init(true);
  assert.strictEqual(guardReg.getCustomColumns().length, 0, 'Deleting built-in cols afterward must still keep 0 custom columns');
  const mirroredDocReg = JSON.parse(global.localStorage.getItem('docmitra_docreg_settings') || '{}');
  assert.deepStrictEqual(mirroredDocReg.customColumns || [], []);
  assert.ok(!('custom_air_no' in (mirroredDocReg.visibleReceiptFields || {})));
  assert.ok(!('custom_cet_app' in (mirroredDocReg.visibleReceiptFields || {})));
  console.log('  ✓ Last custom column delete permanence & DocReg stale key cleanup verified.');

  // Test 13: Column Recycle Bin (Built-in & Custom) + Full 2-Way Label/Canvas Mirroring
  console.log('\nTest 13: Column Recycle Bin & Label/Delete 2-Way DocReg Sync');
  const colCounts = guardReg.getMasterRecycleBinCounts();
  assert.ok(colCounts.column >= 4, 'Deleted custom & built-in columns must appear in Master Recycle Bin');
  const colBinItems = guardReg.getMasterRecycleBinItems({ type: 'column' });
  const cetBin = colBinItems.find(b => b.columnKey === 'custom_cet_app');
  const aadhaarBin = colBinItems.find(b => b.columnKey === 'aadhaarNo');
  assert.ok(cetBin && aadhaarBin, 'Both deleted custom and built-in columns must be searchable in Recycle Bin');

  // Restore built-in via Recycle Bin -> must remove from deletedBuiltInFields & remove bin item
  assert.strictEqual(guardReg.restoreMasterRecycleItem(aadhaarBin.binId).restored, true);
  assert.ok(!guardReg.getStudentColumnsSchema().deletedBuiltInFields.includes('aadhaarNo'));
  assert.ok(!guardReg.getMasterRecycleBinItems({ type: 'column' }).some(b => b.columnKey === 'aadhaarNo'));

  // Purge custom column permanently -> must NOT come back on init(true)
  assert.strictEqual(guardReg.purgeMasterRecycleItem(cetBin.binId).purged, true);
  guardReg.init(true);
  assert.ok(!guardReg.getCustomColumns().some(c => c.key === 'custom_cet_app'), 'Purged custom column must never resurrect');

  // Rename Name (#1) & Admission No -> verify DocReg labels, fieldColumnLabels & canvas element labels sync
  assert.strictEqual(guardReg.renameStudentColumn('name', 'NAME OF STUDENT 2'), true);
  assert.strictEqual(guardReg.renameStudentColumn('admissionNo', 'ADMISSION NO VIJAY'), true);
  const syncedDr = JSON.parse(global.localStorage.getItem('docmitra_docreg_settings') || '{}');
  assert.strictEqual(syncedDr.labels?.name, 'NAME OF STUDENT 2');
  assert.strictEqual(syncedDr.labels?.studentName, 'NAME OF STUDENT 2');
  assert.strictEqual(syncedDr.labels?.admissionNo, 'ADMISSION NO VIJAY');
  assert.strictEqual(syncedDr.fieldColumnLabels?.name, 'NAME OF STUDENT 2');
  assert.strictEqual(syncedDr.fieldColumnLabels?.admissionNo, 'ADMISSION NO VIJAY');
  console.log('  ✓ Column Recycle Bin (restore/purge) & 2-way DocReg label/delete sync verified.');

  // Test 14: Polluted Preset & Master Doc Self-Heal + Clean Upsert Guard
  console.log('\nTest 14: Polluted Preset, Master Doc Self-Heal & Student-Free Upsert');
  guardReg.setStudents([
    { id: 'stu_priti', name: 'KOKANI PRITI JALAMSING', admissionNo: 'ADM-901' }
  ], false);

  // Inject polluted legacy data directly into localStorage (simulating older buggy save)
  const pollutedDocs = [
    ...guardReg.getDocuments(),
    { id: 'bogus-adhar', officialName: 'ADHAR PRITI JALAMSING KOKANI', shortCode: '', keywords: ['adhar priti jalamsing kokani'], aliases: [] },
    { id: 'bogus-11th', officialName: '11TH MARKSHEET PRITI JALAMSING KOKANI', shortCode: '', keywords: ['11th marksheet priti jalamsing kokani'], aliases: [] },
    { id: 'bogus-cast', officialName: 'CAST KOKANI PRITI JALAMSING', shortCode: '', keywords: ['cast kokani priti jalamsing'], aliases: [] }
  ];
  global.localStorage.setItem('docmitra_master_docs', JSON.stringify(pollutedDocs));

  const storedPresetsNow = JSON.parse(global.localStorage.getItem('docmitra_master_presets') || '{}');
  storedPresetsNow['SWAYAM ONLINE'] = [
    'ADHAR PRITI JALAMSING KOKANI',
    '10TH MARKSHEET PRITI JALAMSING KOKANI',
    '11TH MARKSHEET PRITI JALAMSING KOKANI',
    '12TH MARKSHEET PRITI JALAMSING KOKANI',
    '12TH LC PRITI JALAMSING KOKANI',
    'CAST KOKANI PRITI JALAMSING',
    'VALIDITY KOKANI PRITI JALAMSING'
  ];
  global.localStorage.setItem('docmitra_master_presets', JSON.stringify(storedPresetsNow));

  global.localStorage.setItem('docmitra_print_set_configs', JSON.stringify({
    'SWAYAM ONLINE': {
      setCount: 2,
      insertSeparator: true,
      sets: [
        { label: 'Set 1', excludedDocs: [] },
        { label: 'Set 2', excludedDocs: ['ADHAR PRITI JALAMSING KOKANI', '11TH MARKSHEET PRITI JALAMSING KOKANI'] }
      ]
    }
  }));

  const healedReg = new DocMitraMasterRegistry().init(true);
  const healedSwayam = healedReg.getPresetsMap()['SWAYAM ONLINE'];
  assert.deepStrictEqual(healedSwayam, [
    'AADHAAR CARD',
    '10TH MARKSHEET CERTIFICATE',
    '11TH MARKSHEET',
    '12TH MARKSHEET CERTIFICATE',
    '12TH LEAVING CERTIFICATE',
    'CASTE CERTIFICATE',
    'VALIDITY CERTIFICATE'
  ], 'Polluted SWAYAM ONLINE preset must auto-heal to clean canonical/stripped doc titles');

  const healedDocNames = healedReg.getDocuments().map(d => d.officialName);
  assert.ok(!healedDocNames.some(n => /PRITI|JALAMSING|KOKANI/.test(n)), 'Zero student names may remain in Master Document List');
  assert.ok(healedDocNames.includes('11TH MARKSHEET'), 'Clean stripped custom doc 11TH MARKSHEET must replace polluted entry');

  const healedSetCfg = JSON.parse(global.localStorage.getItem('docmitra_print_set_configs') || '{}');
  assert.deepStrictEqual(
    healedSetCfg['SWAYAM ONLINE'].sets[1].excludedDocs,
    ['AADHAAR CARD', '11TH MARKSHEET'],
    'Print Set excludedDocs must also auto-heal cleanly'
  );

  // Also test fresh upsertPreset with unknown student (cross-file frequency stripping)
  assert.strictEqual(healedReg.upsertPreset('NEW SCHOLARSHIP', [
    '01_ADHAR_SNEHA_RAMESH_PATIL.pdf',
    '02_11TH_MARKSHEET_SNEHA_RAMESH_PATIL.pdf',
    '03_INCOME_SNEHA_RAMESH_PATIL.pdf'
  ], false), true);
  assert.deepStrictEqual(healedReg.getPresetsMap()['NEW SCHOLARSHIP'], [
    'AADHAAR CARD',
    '11TH MARKSHEET',
    'INCOME CERTIFICATE'
  ], 'Fresh upsertPreset must strip repeating cross-file student names even for unknown students');
  assert.ok(!healedReg.getDocuments().some(d => /SNEHA|RAMESH|PATIL/.test(d.officialName)), 'Master Document List must never absorb student tokens');
  console.log('  ✓ Polluted Preset, Master Docs, Print Sets self-heal & clean upsert verified.');

  console.log('\n🎉 ALL 14 MASTER REGISTRY INTEGRATION TESTS PASSED 100%!\n');
}

runTests().catch(err => { console.error(err); process.exit(1); });
