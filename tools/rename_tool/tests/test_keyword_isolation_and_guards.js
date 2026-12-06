import { strict as assert } from 'assert';
import { masterRegistry } from '../../../src/core/master-registry.js';
import { matchFilenameSmart } from '../rename_tool_logic.js';
import { PrintStudioEngine } from '../../print_studio/print_studio_logic.js';

console.log('===============================================================');
console.log('🧪 RUNNING: Keyword Isolation & Longest-Specificity Matching');
console.log('===============================================================');

const mockStorage = {};
global.localStorage = {
  getItem: (key) => (key in mockStorage ? mockStorage[key] : null),
  setItem: (key, val) => { mockStorage[key] = String(val); },
  removeItem: (key) => { delete mockStorage[key]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};

localStorage.clear();
masterRegistry.init(true);

// Add custom variant "10TH MARKSHEET CERTIFICATE FAIL" with unique smart keywords
const autoKws = masterRegistry.generateUniqueKeywordsForDoc('10TH MARKSHEET CERTIFICATE FAIL', '10MF');
const addRes = masterRegistry.upsertDocument({
  officialName: '10TH MARKSHEET CERTIFICATE FAIL',
  shortCode: '10MF',
  keywords: autoKws,
  mode: 'add',
  rejectDuplicate: true
});
assert.ok(addRes && !addRes.error, '10TH MARKSHEET CERTIFICATE FAIL must save cleanly');

const allPool = masterRegistry.getDocuments().map(d => ({
  name: d.officialName,
  code: d.shortCode,
  keywords: d.keywords
}));

// 1. Both 10TH MARKSHEET CERTIFICATE and 10TH MARKSHEET CERTIFICATE FAIL match distinctly
const mPass = matchFilenameSmart('10TH MARKSHEET CERTIFICATE SAYALI.pdf', 'SAYALI', null, allPool);
const mFail = matchFilenameSmart('10TH MARKSHEET CERTIFICATE FAIL SAYALI.pdf', 'SAYALI', null, allPool);
const mFailShort = matchFilenameSmart('10th marksheet fail SAYALI.pdf', 'SAYALI', null, allPool);
assert.strictEqual(mPass.docType, '10TH MARKSHEET CERTIFICATE');
assert.strictEqual(mFail.docType, '10TH MARKSHEET CERTIFICATE FAIL');
assert.strictEqual(mFailShort.docType, '10TH MARKSHEET CERTIFICATE FAIL');
console.log('✓ Test 1 Passed: 10TH MARKSHEET CERTIFICATE vs FAIL isolate 100% in Renamer');

// 2. Even if custom fail doc has a shorter official name ("FAIL 10TH"), longest keyword wins
const shortTitlePool = [
  { name: '10TH MARKSHEET CERTIFICATE', code: '10M', keywords: ['10th marksheet', '10th marksheet certificate'] },
  { name: 'FAIL 10TH', code: '10MF', keywords: ['10th marksheet fail', '10th marksheet certificate fail'] }
];
const mShortTitleFail = matchFilenameSmart('10th marksheet fail SAYALI.pdf', 'SAYALI', null, shortTitlePool);
assert.strictEqual(mShortTitleFail.docType, 'FAIL 10TH', 'Longest keyword match must win regardless of title length');
console.log('✓ Test 2 Passed: Longest keyword beats shorter keyword regardless of title length');

// 3. 12TH MARKSHEET CERTIFICATE vs 12TH MARKSHEET CUM CERTIFICATE remain 100% distinct
const m12Mark = matchFilenameSmart('12TH MARKSHEET CERTIFICATE SAYALI.pdf', 'SAYALI', null, allPool);
const m12MarkShort = matchFilenameSmart('12TH MARKSHEET SAYALI.pdf', 'SAYALI', null, allPool);
const m12Cum = matchFilenameSmart('12TH MARKSHEET CUM CERTIFICATE SAYALI.pdf', 'SAYALI', null, allPool);
const m12Pass = matchFilenameSmart('12TH PASSING CERTIFICATE SAYALI.pdf', 'SAYALI', null, allPool);
assert.strictEqual(m12Mark.docType, '12TH MARKSHEET CERTIFICATE');
assert.strictEqual(m12MarkShort.docType, '12TH MARKSHEET CERTIFICATE');
assert.strictEqual(m12Cum.docType, '12TH MARKSHEET CUM CERTIFICATE');
assert.strictEqual(m12Pass.docType, '12TH PASSING CERTIFICATE');
console.log('✓ Test 3 Passed: 12TH MARKSHEET, 12TH PASSING, and 12TH MARKSHEET CUM isolate 100%');

// 4. Print Studio resolves 10TH MARKSHEET CERTIFICATE FAIL & 12TH MARKSHEET & 12TH MARKSHEET CUM distinctly
const pEngine = new PrintStudioEngine().init();
assert.strictEqual(pEngine.resolveDocumentMatch('10TH MARKSHEET CERTIFICATE SAYALI.pdf').matchedDocType, '10TH MARKSHEET CERTIFICATE');
assert.strictEqual(pEngine.resolveDocumentMatch('10TH MARKSHEET CERTIFICATE FAIL SAYALI.pdf').matchedDocType, '10TH MARKSHEET CERTIFICATE FAIL');
assert.strictEqual(pEngine.resolveDocumentMatch('10th_marksheet_fail_sayali.pdf').matchedDocType, '10TH MARKSHEET CERTIFICATE FAIL');
assert.strictEqual(pEngine.resolveDocumentMatch('12TH MARKSHEET CERTIFICATE SAYALI.pdf').matchedDocType, '12TH MARKSHEET CERTIFICATE');
assert.strictEqual(pEngine.resolveDocumentMatch('12TH MARKSHEET CUM CERTIFICATE SAYALI.pdf').matchedDocType, '12TH MARKSHEET CUM CERTIFICATE');
assert.strictEqual(pEngine.resolveDocumentMatch('10TH PASS SAYALI.pdf').matchedDocType, '10TH PASSING CERTIFICATE');
console.log('✓ Test 4 Passed: Print Studio resolves all variants distinctly');

console.log('\n🎉 ALL KEYWORD ISOLATION & LONGEST-MATCH TESTS PASSED!');
