/**
 * tools/pdf_studio/tests/test_pdf_studio_sidebar_clean_qa.cjs
 * QA Suite: Sidebar Active Blinking Card & Shortcut Cleanup (Only Add Files [F2] retained)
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
console.log('🧪 PDF Studio Clean Sidebar & Blinking Active Card QA');
console.log('====================================================');

const htmlPath = path.resolve(__dirname, '../pdf_studio.html');
const appHtmlPath = path.resolve(__dirname, '../../../app/index.html');
const cssPath = path.resolve(__dirname, '../pdf_studio.css');
const uiPath = path.resolve(__dirname, '../pdf_studio_ui.js');

const html = fs.readFileSync(htmlPath, 'utf8');
const appHtml = fs.readFileSync(appHtmlPath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');
const ui = fs.readFileSync(uiPath, 'utf8');

// Extract PDF Studio aside section cleanly for strict checks
const extractPdfAside = (doc) => {
  const start = doc.indexOf('<!-- Left Sidebar: PDF Tools Ribbon -->');
  const end = doc.indexOf('</aside>', start);
  return start >= 0 && end > start ? doc.slice(start, end) : '';
};

const pdfAside = extractPdfAside(html);
const appAside = extractPdfAside(appHtml);

console.log('\n--- TEST GROUP 1: Shortcut Badges & PRO/AI Removal ---');
check(pdfAside.length > 100 && appAside.length > 100, 'Located PDF Tools sidebar markup in both HTML files');

for (const banned of ['Alt+M', 'Alt+S', 'Alt+J', 'Alt+P', 'Alt+R', '>PRO<', '>AI<']) {
  check(!pdfAside.includes(banned), `pdf_studio.html sidebar removes "${banned}"`);
  check(!appAside.includes(banned), `app/index.html sidebar removes "${banned}"`);
}

// Check #startCompressBtn has zero F8 kbd
const startBtnHtml = html.slice(html.indexOf('id="startCompressBtn"') - 200, html.indexOf('id="startCompressBtn"') + 300);
const startBtnApp = appHtml.slice(appHtml.indexOf('id="startCompressBtn"') - 200, appHtml.indexOf('id="startCompressBtn"') + 300);
check(!startBtnHtml.includes('F8'), 'pdf_studio.html #startCompressBtn removes F8 shortcut pill');
check(!startBtnApp.includes('F8'), 'app/index.html #startCompressBtn removes F8 shortcut pill');

// Check Add Files F2 remains intact
check(html.includes('id="btnAddPdfFiles"') && html.includes('>F2</kbd>'), 'pdf_studio.html #btnAddPdfFiles retains F2');
check(appHtml.includes('id="btnAddPdfFiles"') && appHtml.includes('>F2</kbd>'), 'app/index.html #btnAddPdfFiles retains F2');

console.log('\n--- TEST GROUP 2: Green Blinking ACTIVE Card Styling & Hotkey Disablement ---');
check(css.includes('.tool-ribbon-btn.active-tool-card'), 'pdf_studio.css defines .tool-ribbon-btn.active-tool-card');
check(css.includes('.active-tool-badge'), 'pdf_studio.css defines .active-tool-badge glowing pill');
check(ui.includes('active-tool-card') && ui.includes('animate-beacon-ping') && ui.includes('bg-emerald-500'), 'setTool() applies active-tool-card & blinking green ACTIVE pill');
check(!ui.includes("e.key === 'F8'") && !ui.includes('e.altKey'), '_bindHotkeys() removes F8 and Alt+M..R hotkeys');
check(ui.includes("e.key === 'F2'"), '_bindHotkeys() keeps Add Files F2 hotkey');

console.log(`\nSummary: ${passed}/${total} checks passed.`);
if (passed !== total) {
  process.exit(1);
}
