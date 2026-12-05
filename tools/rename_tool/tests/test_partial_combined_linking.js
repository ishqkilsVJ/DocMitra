import { strict as assert } from 'assert';
import { masterRegistry } from '../../../src/core/master-registry.js';
import { RenamerUIManager } from '../rename_tool_ui.js';

console.log('===============================================================');
console.log('🧪 RUNNING: Partial & Unfulfilled Combined Linking Tests');
console.log('===============================================================');

const mockStorage = {};
global.localStorage = {
  getItem: (key) => (key in mockStorage ? mockStorage[key] : null),
  setItem: (key, val) => { mockStorage[key] = String(val); },
  removeItem: (key) => { delete mockStorage[key]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};
global.document = { getElementById: () => null };

localStorage.clear();
masterRegistry.init(true);

const ui = new RenamerUIManager();
ui.state = {
  files: [],
  documentPresets: {
    CUSTOM_12TH_CUM: [
      { name: 'AADHAAR CARD', code: 'ADR' },
      { name: '12TH MARKSHEET CUM CERTIFICATE', code: '12MP' }
    ]
  },
  activePreset: 'CUSTOM_12TH_CUM',
  linkedRules: masterRegistry.getLinkedRules(),
  customShortcuts: []
};

const combinedPreset = ui.state.documentPresets.CUSTOM_12TH_CUM;

// 1. Only Part 1 (12TH MARKSHEET CERTIFICATE) present -> Only Part 2 (12TH PASSING CERTIFICATE) missing
const satPart1 = masterRegistry.resolveSatisfiedDocInfo('12TH MARKSHEET CUM CERTIFICATE', ['12TH MARKSHEET CERTIFICATE']);
assert.equal(satPart1.satisfied, false);
assert.equal(satPart1.partial, true);
assert.equal(satPart1.matchType, 'partial-combined');
assert.deepEqual(satPart1.contributingDocs, ['12TH MARKSHEET CERTIFICATE']);
assert.deepEqual(satPart1.missingDocs, ['12TH PASSING CERTIFICATE']);

const statusPart1 = ui.resolveActiveChecklistStatus(combinedPreset, new Set(['AADHAAR CARD', '12TH MARKSHEET CERTIFICATE']));
assert.deepEqual(statusPart1.missingRules.map(r => (r.name || r).toUpperCase()), ['12TH PASSING CERTIFICATE']);
assert.equal(statusPart1.completedCount, 2);
assert.equal(statusPart1.missingCount, 1);
assert.equal(statusPart1.totalRequiredCount, 3);
console.log('✓ Test 1 Passed: Part 1 present -> Part 2 (12TH PASSING CERTIFICATE) shown missing');

// 2. Only Part 2 (12TH PASSING CERTIFICATE) present -> Only Part 1 (12TH MARKSHEET CERTIFICATE) missing
const statusPart2 = ui.resolveActiveChecklistStatus(combinedPreset, new Set(['AADHAAR CARD', '12TH PASSING CERTIFICATE']));
assert.deepEqual(statusPart2.missingRules.map(r => (r.name || r).toUpperCase()), ['12TH MARKSHEET CERTIFICATE']);
assert.equal(statusPart2.completedCount, 2);
assert.equal(statusPart2.missingCount, 1);
assert.equal(statusPart2.totalRequiredCount, 3);
console.log('✓ Test 2 Passed: Part 2 present -> Part 1 (12TH MARKSHEET CERTIFICATE) shown missing');

// 3. Neither part present -> BOTH single parts shown separately as missing
const statusNone = ui.resolveActiveChecklistStatus(combinedPreset, new Set(['AADHAAR CARD']));
assert.deepEqual(
  statusNone.missingRules.map(r => (r.name || r).toUpperCase()),
  ['12TH MARKSHEET CERTIFICATE', '12TH PASSING CERTIFICATE']
);
assert.equal(statusNone.completedCount, 1);
assert.equal(statusNone.missingCount, 2);
assert.equal(statusNone.totalRequiredCount, 3);
console.log('✓ Test 3 Passed: Neither part present -> Both 12TH MARKSHEET & 12TH PASSING shown missing');

// 4. Combined doc present -> 0 missing
const statusCombined = ui.resolveActiveChecklistStatus(combinedPreset, new Set(['AADHAAR CARD', '12TH MARKSHEET CUM CERTIFICATE']));
assert.equal(statusCombined.missingRules.length, 0);
assert.equal(statusCombined.completedCount, 2);
assert.equal(statusCombined.totalRequiredCount, 2);
console.log('✓ Test 4 Passed: Combined doc satisfies preset with 0 missing');

// 5. Both single parts present -> 0 missing
const statusBothParts = ui.resolveActiveChecklistStatus(
  combinedPreset,
  new Set(['AADHAAR CARD', '12TH MARKSHEET CERTIFICATE', '12TH PASSING CERTIFICATE'])
);
assert.equal(statusBothParts.missingRules.length, 0);
assert.equal(statusBothParts.completedCount, 2);
assert.equal(statusBothParts.totalRequiredCount, 2);
console.log('✓ Test 5 Passed: Both single parts satisfy combined preset with 0 missing');

// 6. Default ADMISSION preset with NATIONALITY AND DOMICILE CERTIFICATE when only DOMICILE CERTIFICATE is submitted
const admissionPreset = masterRegistry.getPresetsMap().ADMISSION;
const admEval = masterRegistry.evaluatePresetChecklist(admissionPreset, ['AADHAAR CARD', 'DOMICILE CERTIFICATE']);
assert.ok(
  admEval.missingDocs.some(m => m.ruleName === 'NATIONALITY CERTIFICATE'),
  'ADMISSION preset with DOMICILE CERTIFICATE must show NATIONALITY CERTIFICATE missing'
);
assert.ok(
  !admEval.missingDocs.some(m => m.ruleName === 'NATIONALITY AND DOMICILE CERTIFICATE'),
  'ADMISSION preset with DOMICILE CERTIFICATE must NOT show NATIONALITY AND DOMICILE CERTIFICATE missing'
);
console.log('✓ Test 6 Passed: ADMISSION preset resolves NATIONALITY AND DOMICILE partial to NATIONALITY CERTIFICATE');

// 7. Deduplication when preset contains both a single part and combined doc
const dupPreset = ['12TH MARKSHEET CERTIFICATE', '12TH MARKSHEET CUM CERTIFICATE'];
const dupEvalPartial = masterRegistry.evaluatePresetChecklist(dupPreset, ['12TH MARKSHEET CERTIFICATE']);
assert.deepEqual(dupEvalPartial.missingDocs.map(m => m.ruleName), ['12TH PASSING CERTIFICATE']);
assert.equal(dupEvalPartial.completedCount, 1);
const dupEvalEmpty = masterRegistry.evaluatePresetChecklist(dupPreset, []);
assert.deepEqual(dupEvalEmpty.missingDocs.map(m => m.ruleName), ['12TH MARKSHEET CERTIFICATE', '12TH PASSING CERTIFICATE']);
console.log('✓ Test 7 Passed: Deduplication prevents duplicate missing items and double-counting');

console.log('\n🎉 ALL PARTIAL & UNFULFILLED COMBINED LINKING TESTS PASSED!');
