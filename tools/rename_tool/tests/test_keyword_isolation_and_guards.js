import { strict as assert } from 'assert';
import { masterRegistry } from '../../../src/core/master-registry.js';
import { matchFilenameSmart, stripLeadingSerialAndSymbols, buildName, formatPatternName } from '../rename_tool_logic.js';
import { generateDocumentReportText } from '../missing_documents_modal.js';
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

// 5. Underscore, symbol & leading serial prefix stripping (preserving 10th/12th standards)
assert.strictEqual(stripLeadingSerialAndSymbols('01_Aadhaar_Card.pdf'), 'Aadhaar Card');
assert.strictEqual(stripLeadingSerialAndSymbols('03_10th_Marksheet.pdf'), '10th Marksheet');
assert.strictEqual(stripLeadingSerialAndSymbols('04_10th_Passing_Certificate.pdf'), '10th Passing Certificate');
assert.strictEqual(stripLeadingSerialAndSymbols('09-Age-Domicile__Certificate!!.jpg'), 'Age Domicile Certificate');
assert.strictEqual(stripLeadingSerialAndSymbols('10_Marksheet.pdf'), '10 Marksheet');
assert.strictEqual(stripLeadingSerialAndSymbols('12th_Passing.pdf'), '12th Passing');

assert.strictEqual(buildName('01_Aadhaar_Card', 'Pratibha Bhaskar Padvi', null, 'upper'), 'AADHAAR CARD PRATIBHA BHASKAR PADVI');
assert.strictEqual(buildName('03_10th_Marksheet', 'Pratibha Bhaskar Padvi', null, 'upper'), '10TH MARKSHEET PRATIBHA BHASKAR PADVI');
assert.strictEqual(buildName('01_Unmatched__Custom_File!!', 'Pratibha Bhaskar Padvi', null, 'upper'), 'UNMATCHED CUSTOM FILE PRATIBHA BHASKAR PADVI');
assert.strictEqual(formatPatternName('01_AADHAAR_CARD', 'Pratibha Bhaskar Padvi', { order: 'doc_student', includeStudent: true, casing: 'upper' }), 'AADHAAR CARD PRATIBHA BHASKAR PADVI');

const screenshotFiles = [
  ['01_Aadhaar_Card.pdf', 'AADHAAR CARD'],
  ['02_College_TC.pdf', '12TH LEAVING CERTIFICATE'],
  ['03_10th_Marksheet.pdf', '10TH MARKSHEET CERTIFICATE'],
  ['04_10th_Passing_Certificate.pdf', '10TH PASSING CERTIFICATE'],
  ['05_12th_Marksheet.pdf', '12TH MARKSHEET CERTIFICATE'],
  ['06_12th_Passing_Certificate.pdf', '12TH PASSING CERTIFICATE'],
  ['07_Medical_Fitness_Certificate.pdf', 'MEDICAL FITNESS CERTIFICATE'],
  ['08_Caste_Certificate.pdf', 'CASTE CERTIFICATE'],
  ['09_Age_Domicile_Certificate.pdf', 'DOMICILE CERTIFICATE']
];
for (const [fname, expectedDoc] of screenshotFiles) {
  const m = matchFilenameSmart(fname, 'Pratibha Bhaskar Padvi', null, allPool);
  assert.strictEqual(m.docType, expectedDoc, `${fname} should match ${expectedDoc}`);
  assert.ok(!String(m.docType).includes('_'), `${fname} docType must not contain underscore`);
}
console.log('✓ Test 5 Passed: Underscores, symbols & leading serial prefixes stripped cleanly with 9/9 screenshot matches');

// 6. Clean WhatsApp & TXT Document Report Formatting
const waReport = generateDocumentReportText({
  studentName: 'Pratibha Bhaskar Padvi',
  folderPath: 'E:\\Admissions\\Pratibha Bhaskar Padvi',
  activePreset: 'ADMISSION',
  presentCount: 9,
  totalCount: 14,
  percent: 64,
  missingRules: ['GAP CERTIFICATE', 'INCOME CERTIFICATE'],
  presentDocs: [
    { docType: 'AADHAAR CARD PRATIBHA BHASKAR PADVI', size: 145000, ext: 'PDF' },
    { name: 'NATIONALITY_AND_DOMICILE_CERTIFICATE_PRATIBHA BHASKAR PADVI.pdf', size: 240000, ext: 'PDF' }
  ],
  followupMap: { 'GAP CERTIFICATE': '2026-12-10' }
});
assert.ok(waReport.includes('👤 *Student Name:*\n*PRATIBHA BHASKAR PADVI*\n'));
assert.ok(!waReport.includes('FOLDER NAME') && !waReport.includes('Folder Path') && !waReport.includes('Active Scheme/Preset'));
assert.ok(waReport.includes('📅 *Report Date & Time:*'));
assert.ok(waReport.includes('📊 *Application Status:* 9 of 14 Documents (64% Verified)'));
assert.ok(!waReport.includes('='.repeat(30)) && waReport.includes('────────────────────────'));
assert.ok(waReport.includes('❌ *MISSING DOCUMENTS (2 Required):*\n1. GAP CERTIFICATE (Follow-up: 2026-12-10)\n2. INCOME CERTIFICATE\n'));
assert.ok(waReport.includes('✅ *PRESENT DOCUMENTS (2 Verified):*\n1. AADHAAR CARD\n2. NATIONALITY AND DOMICILE CERTIFICATE\n'));
assert.ok(!waReport.includes('KB') && waReport.includes('Generated by DocMitra Suite'));
console.log('✓ Test 6 Passed: WhatsApp & TXT Document Report format verified clean & unsplit');

console.log('\n🎉 ALL KEYWORD ISOLATION & LONGEST-MATCH TESTS PASSED!');
