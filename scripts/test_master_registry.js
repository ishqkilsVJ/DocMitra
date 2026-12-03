/**
 * Unit Tests for DocMitra Unified Single-Source Master Registry
 * Verifies legacy migration, 2-way doc/code rename cascading across Print Studio & Document Register,
 * shared Preset isolation from Print Set rules, Unified Linking, Cascade Delete & Student matching.
 */

import assert from 'assert';
import { DocMitraMasterRegistry, DEFAULT_MASTER_PRESET_NAME } from '../src/core/master-registry.js';
import { PrintStudioEngine } from '../src/modules/print-studio.js';
import { DocumentRegisterEngine } from '../tools/document_register/document_register_logic.js';

const mockStorage = {};
global.localStorage = {
  getItem: (k) => (k in mockStorage ? mockStorage[k] : null),
  setItem: (k, v) => { mockStorage[k] = String(v); },
  removeItem: (k) => { delete mockStorage[k]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};

function runTests() {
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

  // Verify v1.7.0 -> v1.8.0 clean upgrade prunes old clutter into exact 32 docs + 2 presets + 3 links
  localStorage.setItem('docmitra_master_version', 'v1.7.0');
  const upgraded = new DocMitraMasterRegistry().init(true);
  assert.strictEqual(upgraded.getDocuments().length, 32, 'Upgrade must leave exact 32 final docs');
  assert.deepStrictEqual(Object.keys(upgraded.getPresetsMap()), ['ADMISSION', 'EXTRA']);
  assert.strictEqual(upgraded.getLinkedRules().length, 3);
  console.log('  ✓ Unified Linking, Cascade Delete, v1.8.0 Migration & Bi-Directional satisfaction verified.');

  console.log('\n🎉 ALL 4 MASTER REGISTRY INTEGRATION TESTS PASSED 100%!\n');
}

runTests();
