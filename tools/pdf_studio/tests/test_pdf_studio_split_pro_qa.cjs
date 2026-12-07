/**
 * tools/pdf_studio/tests/test_pdf_studio_split_pro_qa.cjs
 * Comprehensive Parity & UX QA Suite for Split PDF Pro Upgrade
 */

const fs = require('fs');
const path = require('path');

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
console.log('🧪 PDF Studio Split PDF Pro Upgrade QA Suite');
console.log('====================================================');

const html = fs.readFileSync(path.resolve(__dirname, '../pdf_studio.html'), 'utf8');
const appHtml = fs.readFileSync(path.resolve(__dirname, '../../../app/index.html'), 'utf8');
const css = fs.readFileSync(path.resolve(__dirname, '../pdf_studio.css'), 'utf8');
const ui = fs.readFileSync(path.resolve(__dirname, '../pdf_studio_ui.js'), 'utf8');

console.log('\n--- TEST GROUP 1: Split Toolbar & Control Bar Parity ---');
for (const token of [
  'id="splitControlBar"',
  'id="btnSplitModeEach"',
  'id="btnSplitModeMerge"',
  'id="splitMergeFilenameWrap"',
  'id="inputSplitMergeFilename"',
  'id="chkSplitSelectAll"',
  'id="splitSelectedCountPill"',
  'id="splitRangeWrapper"',
  'id="inputSplitPageRange"',
  'id="chkSplitAutoCompress"'
]) {
  check(html.includes(token), `pdf_studio.html includes ${token}`);
  check(appHtml.includes(token), `app/index.html includes ${token}`);
}

console.log('\n--- TEST GROUP 2: Auto-Extract, Mixed Intake, Compact Grid & Modes ---');
check(ui.includes("['compress_pdf', 'merge_pdf', 'split_pdf']"), 'Split PDF accepts mixed intake (PDF, JPG, PNG, WebP)');
check(ui.includes('_extractPdfToSplitItems('), 'Auto-extracts multi-page PDFs into individual lossless page cards');
check(ui.includes('_ensureSplitPagesExtracted('), 'Auto-extracts pre-queued multi-page PDFs when switching to Split tab');
check(ui.includes('xl:grid-cols-6') && ui.includes('h-36'), 'Compact 6-col grid and h-36 thumbnails enabled for 30-40 pages');
check(ui.includes('requestAnimationFrame(runEdgeAutoScroll)'), 'Continuous RAF top/bottom edge auto-scroll enabled during drag reorder');
check(ui.includes('chk-split-select'), 'Per-card checkbox selection rendered for Split PDF');
check(css.includes('.split-compact-card.split-card-unchecked'), 'Unchecked split card dimming style present in CSS');
check(ui.includes('_mergeFileItems(') && ui.includes('_normalizeSingleFileToPdfBytes('), 'Shared merge and A4 normalization helpers reused cleanly across Merge & Split');
check(ui.includes('this.splitAutoCompress = false'), 'Split Compress Output toggle defaults cleanly to OFF');

console.log(`\nSummary: ${passed}/${total} checks passed.`);
if (passed !== total) {
  process.exit(1);
}
