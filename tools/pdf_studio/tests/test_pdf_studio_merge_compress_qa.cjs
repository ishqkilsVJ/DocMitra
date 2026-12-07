/**
 * tools/pdf_studio/tests/test_pdf_studio_merge_compress_qa.cjs
 * Static + Functional Parity QA Suite for PDF Studio Merge Compress Output
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

let passed = 0;
let total = 0;

function check(cond, label) {
  total++;
  if (!cond) {
    console.error(`  ❌ [FAIL] ${label}`);
    process.exitCode = 1;
  } else {
    passed++;
    console.log(`  ✓ [PASS] ${label}`);
  }
}

console.log('====================================================');
console.log('🧪 PDF Studio Merge Compress Output Parity QA Suite');
console.log('====================================================');

const htmlPath = path.resolve(__dirname, '../pdf_studio.html');
const appHtmlPath = path.resolve(__dirname, '../../../app/index.html');
const uiPath = path.resolve(__dirname, '../pdf_studio_ui.js');

const html = fs.readFileSync(htmlPath, 'utf8');
const appHtml = fs.readFileSync(appHtmlPath, 'utf8');
const ui = fs.readFileSync(uiPath, 'utf8');

// 1. Markup & Layout Parity (Row 1 vs Row 2)
console.log('\n--- TEST GROUP 1: Markup & Parity Elements ---');
for (const token of [
  'id="mergeControlBar"',
  'id="chkMergeAutoCompress"',
  'id="mergeCompressControlBar"',
  'id="mergeTargetSizeSelector"',
  'id="mergeTargetRadioGroup"',
  'id="sliderMergeTargetKb"',
  'id="inputMergeCustomKb"',
  'id="inputMergeCustomMb"',
  'id="mergeDossierCompressStatus"',
  'data-kb="100"',
  'data-kb="200"',
  'data-kb="300"',
  'data-kb="500"',
  'data-kb="1024"',
  'data-kb="2048"'
]) {
  check(html.includes(token), `pdf_studio.html contains ${token}`);
  check(appHtml.includes(token), `app/index.html contains ${token}`);
}

// 2. Shared Helper & Zero-Duplication Logic in pdf_studio_ui.js
console.log('\n--- TEST GROUP 2: Shared Logic & Behavior Parity ---');
check(ui.includes('_bindTargetControlGroup('), 'Shared target control binder _bindTargetControlGroup exists');
check(ui.includes('_computeBlurVisibility('), 'Shared readability estimator _computeBlurVisibility exists');
check(ui.includes('_applyCardCompressionVisuals('), 'Shared card blur/limit helper _applyCardCompressionVisuals exists');
check(ui.includes("this.activeTool === 'merge_pdf' && this.mergeAutoCompress"), 'Merge Compress Output state gates cards, bar & chip');
check(ui.includes('compressSingleDocumentPro('), 'Merge post-compression reuses compressSingleDocumentPro engine');

// 3. Direct Mathematical Check matching _computeBlurVisibility rules
console.log('\n--- TEST GROUP 3: Combined Dossier Metrics Simulation ---');
const fnMatch = ui.match(/_computeBlurVisibility\(origBytes, targetKb, pageCount = 1\)\s*\{[\s\S]*?\n  \}/);
check(Boolean(fnMatch), 'Extracted _computeBlurVisibility method cleanly');

if (fnMatch) {
  const fnBody = fnMatch[0].replace('_computeBlurVisibility(origBytes, targetKb, pageCount = 1)', 'function compute(origBytes, targetKb, pageCount = 1)') + '\nreturn compute;';
  const compute = new Function(fnBody)();

  // Combined 300 KB across 3 pages with target 500 KB -> Already in Limit
  const resInLimit = compute(300 * 1024, 500, 3);
  check(resInLimit.inLimit === true && resInLimit.shouldBlur === false, 'Combined 300 KB <= 500 KB => Already in Limit, 0 blur');

  // Combined 1.5 MB (1536 KB) across 6 pages with target 100 KB -> High reduction -> Blur + ~% Visible
  const resBlur = compute(1536 * 1024, 100, 6);
  check(resBlur.inLimit === false && resBlur.shouldBlur === true && resBlur.visPct <= 20, `Combined 1.5 MB -> 100 KB (6p) triggers severe Blur (~${resBlur.visPct}% Visible)`);

  // Combined 800 KB across 2 pages with target 500 KB -> Moderate reduction -> Sharp
  const resSharp = compute(800 * 1024, 500, 2);
  check(resSharp.inLimit === false && resSharp.shouldBlur === false && resSharp.redPct === 38, `Combined 800 KB -> 500 KB stays Sharp (-${resSharp.redPct}%)`);
}

console.log(`\nSummary: ${passed}/${total} checks passed.`);
if (passed !== total) {
  process.exit(1);
}
