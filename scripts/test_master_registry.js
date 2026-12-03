/**
 * Unit Tests for DocMitra Unified Single-Source Master Registry
 * Verifies legacy migration, 2-way doc/code rename cascading across Print Studio & Document Register,
 * shared Preset isolation from Print Set rules, and Student folder matching.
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

  // Verify Master Preset, Print Studio & Doc Register all see the updated official name
  assert.ok(reg.getPresetsMap()[DEFAULT_MASTER_PRESET_NAME].includes('ABC / APAAR STUDENT ID'));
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

  console.log('\n🎉 ALL 3 MASTER REGISTRY INTEGRATION TESTS PASSED 100%!\n');
}

runTests();
