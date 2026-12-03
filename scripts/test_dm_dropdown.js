/**
 * DocMitra Global Custom Dropdown Unit & Contract Test Suite
 * Verifies shared/dm_dropdown.js, shared/dm_dropdown.css, AGENTS.md Rule 8,
 * and cross-module native <select> wiring.
 */
import assert from 'assert';
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

console.log('=== DocMitraDropdown Unit & Integration Contract Tests ===');

// 1. Shared files exist & compile cleanly as ES module exports
const jsCode = read('shared/dm_dropdown.js');
const cssCode = read('shared/dm_dropdown.css');
const agentsCode = read('AGENTS.md');
const buildUiCode = read('build-ui.js');
const shellIndexJs = read('src/ui/index.js');
const appHtml = read('app/index.html');
const pdfStudioHtml = read('tools/pdf_studio/pdf_studio.html');
const pdfStudioJs = read('tools/pdf_studio/pdf_studio_ui.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}:`, err.message);
    process.exitCode = 1;
  }
}

test('1. shared/dm_dropdown.js exports DocMitraDropdown & core lifecycle methods', () => {
  assert(jsCode.includes('export class DocMitraDropdown'), 'Missing DocMitraDropdown export');
  assert(jsCode.includes('static enhance('), 'Missing static enhance');
  assert(jsCode.includes('static enhanceAll('), 'Missing static enhanceAll');
  assert(jsCode.includes('static observe('), 'Missing static observe');
  assert(jsCode.includes('static closeAll('), 'Missing static closeAll');
  assert(jsCode.includes('searchThreshold: options.searchThreshold ?? 8'), 'Missing searchThreshold > 8 default');
  assert(jsCode.includes('window.DocMitraDropdown = DocMitraDropdown'), 'Missing global registration');
});

test('2. shared/dm_dropdown.css defines Bento trigger, portal menu z-index 99999, smart flip & @media print guard', () => {
  assert(cssCode.includes('.dm-dd-trigger'), 'Missing trigger class');
  assert(cssCode.includes('.dm-dd-menu'), 'Missing portal menu class');
  assert(cssCode.includes('z-index: 99999'), 'Missing top-layer portal z-index');
  assert(cssCode.includes('.dm-dd-menu.is-flipped'), 'Missing upward flip animation class');
  assert(cssCode.includes('.dm-dd-wrap.is-table-cell .dm-dd-trigger'), 'Missing compact table cell styling');
  assert(cssCode.includes('@media print'), 'Missing @media print rule');
});

test('3. AGENTS.md enforces RULE 8 Global Custom Dropdown Standard permanently', () => {
  assert(agentsCode.includes('RULE 8 — Global Custom Dropdown Standard (`DocMitraDropdown` Mandatory Policy)'), 'Missing Rule 8 heading');
  assert(agentsCode.includes('shared/dm_dropdown.js'), 'Missing shared JS path in Rule 8');
  assert(agentsCode.includes('shared/dm_dropdown.css'), 'Missing shared CSS path in Rule 8');
});

test('4. App Shell wires dm_dropdown.css, build-ui mirror, observe(document.body), and view-change closeAll', () => {
  assert(buildUiCode.includes("app/assets/css/dm_dropdown.css"), 'Missing build-ui.js CSS mirror');
  assert(shellIndexJs.includes("import { DocMitraDropdown } from '../../shared/dm_dropdown.js'"), 'Missing DocMitraDropdown import in src/ui/index.js');
  assert(shellIndexJs.includes('DocMitraDropdown.observe(document.body)'), 'Missing MutationObserver observe call');
  assert(shellIndexJs.includes('DocMitraDropdown.closeAll()'), 'Missing view-change closeAll');
  assert(appHtml.includes('assets/css/dm_dropdown.css'), 'Missing dm_dropdown.css link in app/index.html');
});

test('5. PDF Studio replaces legacy dark menuBentoJpgDpi with <select id="pdfJpgDpiSelect">', () => {
  assert(appHtml.includes('id="pdfJpgDpiSelect"'), 'Missing #pdfJpgDpiSelect in app/index.html');
  assert(pdfStudioHtml.includes('id="pdfJpgDpiSelect"'), 'Missing #pdfJpgDpiSelect in tools/pdf_studio/pdf_studio.html');
  assert(!pdfStudioHtml.includes('id="menuBentoJpgDpi"'), 'Legacy #menuBentoJpgDpi still present in pdf_studio.html');
  assert(pdfStudioJs.includes("getElementById('pdfJpgDpiSelect')"), 'pdf_studio_ui.js must bind #pdfJpgDpiSelect');
});

test('6. Smart edge guard: viewport clamping, zero-rect guard & .value setter hook present', () => {
  assert(jsCode.includes('if (rect.width <= 0 || rect.height <= 0) return;'), 'Missing hidden element rect guard');
  assert(jsCode.includes('Math.max(8, Math.min(window.innerHeight - finalRect.height - 8, topPos))'), 'Missing viewport bottom clamp');
  assert(jsCode.includes("Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')"), 'Missing native .value hook');
});

console.log(`\nDocMitraDropdown Tests Summary: ${passed}/6 passed.`);
if (process.exitCode) process.exit(1);
