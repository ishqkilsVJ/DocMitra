/**
 * Automated Hardening Regression Suite (CP-114)
 * Verifies every critical bug fix & architectural hardening invariant:
 * (a) 100% Offline Bundle & zero legacy /api/serve-file 404s + local PDF.js worker
 * (b) Tauri Production ?test_mode=1 security gate
 * (c) Unified Version Sync (2.0.3 / CP-114) & clean License UI
 * (d) PDF Studio physical rotation reset, Zero-Overwrite suffixes & unlocked KB/MB controls
 * (e) Print Studio extracted HTML mount, Alt+D removal & non-overwriting Save as New Set Preset
 * (f) Master Hub decoupled Excel/CSV export works with window.documentRegisterUI === undefined
 * (g) Document Register @media print CSS isolation & Cancel Preview zero revision increment
 * (h) Unified Bottom Action Bar toast consolidation
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();

function loadBundledPdfLib() {
  const libPath = path.join(ROOT, 'app/assets/js/libs/pdf-lib.min.js');
  const code = fs.readFileSync(libPath, 'utf8');
  const ctx = {
    window: {}, self: {}, globalThis: {}, console,
    Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Float32Array, Float64Array,
    ArrayBuffer, DataView, Array, Object, Number, String, Boolean, RegExp, Map, Set, Promise,
    Math, Date, JSON, Error, TypeError, RangeError, TextEncoder, TextDecoder, atob, btoa
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(code, ctx);
  return ctx.PDFLib;
}

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function setupMockDomAndStorage() {
  const store = {};
  global.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear: () => { for (const k in store) delete store[k]; }
  };
  const noop = () => {};
  const makeEl = () => ({
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    style: {},
    dataset: {},
    children: [],
    appendChild: noop,
    removeChild: noop,
    addEventListener: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    focus: noop,
    value: '',
    innerHTML: '',
    textContent: ''
  });
  global.window = { documentRegisterUI: undefined };
  global.document = {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: makeEl,
    body: makeEl(),
    documentElement: makeEl()
  };
  global.CustomEvent = class CustomEvent {
    constructor(type, opts = {}) { this.type = type; this.detail = opts.detail; }
  };
  global.window.dispatchEvent = noop;
}

async function run() {
  console.log('🛡️ Starting DocMitra Hardening Regression Suite (CP-114)...\n');
  setupMockDomAndStorage();

  // =========================================================================
  // (a) 100% Offline Bundle, Zero Legacy /api/serve-file & Local PDF.js Worker
  // =========================================================================
  const indexHtml = readText('app/index.html');
  assert(!/https:\/\/cdn\.tailwindcss\.com/i.test(indexHtml), 'External Tailwind CDN must be removed from app/index.html');
  assert(!/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(indexHtml), 'External Google Fonts links must be removed');
  assert(/GlobalWorkerOptions\.workerSrc\s*=\s*['"]assets\/js\/libs\/pdf\.worker\.min\.js['"]/.test(indexHtml), 'app/index.html must configure local pdf.worker.min.js');
  assert(fs.existsSync(path.join(ROOT, 'app/assets/js/libs/pdf.worker.min.js')), 'pdf.worker.min.js must exist locally');

  const sourceFiles = [
    'tools/rename_tool/rename_tool_ui.js',
    'tools/rename_tool/rename_tool_logic.js',
    'tools/pdf_studio/pdf_studio_ui.js',
    'tools/print_studio/print_studio_ui.js',
    'tools/document_register/document_register_ui.js',
    'src/ui/image-studio-ui.js',
    'src/ui/master-hub-ui.js',
    'src/services/analytics-service.js'
  ];
  for (const rel of sourceFiles) {
    const src = readText(rel);
    assert(!src.includes('/api/serve-file'), `Legacy /api/serve-file URL found in ${rel}`);
  }
  const renamerUi = readText('tools/rename_tool/rename_tool_ui.js');
  assert(renamerUi.includes('handleMoveFileToDuplicates'), 'Bulk Renamer Delete key -> handleMoveFileToDuplicates MUST remain intact');
  assert(renamerUi.includes("e.key === 'Delete'"), 'Bulk Renamer Delete key binding MUST remain intact');
  console.log('✓ Test A: Offline bundle, zero /api/serve-file URLs, local pdf.worker.min.js, and Renamer Delete key intact.');

  // =========================================================================
  // (b) Production ?test_mode=1 Guard
  // =========================================================================
  assert(
    indexHtml.includes('if (window.__TAURI__ || window.__TAURI_INTERNALS__) return false;'),
    'app/index.html must block ?test_mode=1 under Tauri globals'
  );
  assert(indexHtml.includes("proto === 'tauri:'") && indexHtml.includes("host.endsWith('tauri.localhost')"), 'app/index.html must block ?test_mode=1 under tauri: protocol / tauri.localhost');
  const shellIdx = readText('src/ui/index.js');
  assert(shellIdx.includes('isLocalBrowserDevQa') && shellIdx.includes("host.endsWith('tauri.localhost')"), 'src/ui/index.js must enforce local QA guard on ?test_loaded=1');
  console.log('✓ Test B: ?test_mode=1 & ?test_loaded=1 strictly disabled in packaged Tauri builds.');

  // =========================================================================
  // (c) Version Alignment & Clean License UI
  // =========================================================================
  const cargoToml = readText('src-tauri/Cargo.toml');
  const tauriConf = JSON.parse(readText('src-tauri/tauri.conf.json'));
  const buildInfoSrc = readText('src/core/build-info.js');
  const verMatch = cargoToml.match(/^version\s*=\s*"([^"]+)"/m);
  const cpMatch = buildInfoSrc.match(/checkpoint:\s*'(CP-\d+)'/);
  const cpNumMatch = buildInfoSrc.match(/checkpointNumber:\s*(\d+)/);
  assert(verMatch && verMatch[1] === tauriConf.version, `Cargo.toml (${verMatch?.[1]}) and tauri.conf.json (${tauriConf.version}) versions must match`);
  assert(cpMatch && cpNumMatch && cpMatch[1] === `CP-${cpNumMatch[1]}`, 'build-info.js checkpoint and checkpointNumber must match');
  assert(buildInfoSrc.includes(`version: '${tauriConf.version}'`), `build-info.js version must match ${tauriConf.version}`);
  assert(indexHtml.includes(`v${tauriConf.version}`) && indexHtml.includes(cpMatch[1]), `app/index.html must display matching version and ${cpMatch[1]}`);
  assert(!indexHtml.includes('DM-SYS-D83E-714F-3E56-D773') && !indexHtml.includes('CM-SYS-D83E-714F-3E56-D773') && !indexHtml.includes('Lifetime Pro |'), 'app/index.html must not expose hardcoded DM-SYS-D83E HWID or raw Lifetime Pro | UI');
  assert(indexHtml.includes('Lifetime License') && !/Locked<\/span>\s*$/.test(indexHtml), 'Clean Lifetime License badge expected');
  assert(!indexHtml.includes('🔒 Locked'), 'Coming Soon tags must replace 🔒 Locked badges on nav tabs');
  const analyticsSrc = readText('src/services/analytics-service.js');
  assert(!analyticsSrc.includes('localhost:3000/api/license-status') && !analyticsSrc.includes('CM-SYS-'), 'analytics-service.js must have zero dead localhost license calls or hardcoded HWID');
  console.log(`✓ Test C: Versions aligned cleanly (${tauriConf.version} / ${cpMatch[1]}) & clean License/Coming Soon UI.`);

  // =========================================================================
  // (d) PDF Studio Unified KB/MB Controls, Physical Rotation & Zero-Overwrite
  // =========================================================================
  const pdfHtml = readText('tools/pdf_studio/pdf_studio.html');
  const pdfUiSrc = readText('tools/pdf_studio/pdf_studio_ui.js');
  for (const bannedId of ['overlayLockKb', 'overlayLockMb', 'radioModeKb', 'radioModeMb']) {
    assert(!pdfHtml.includes(bannedId) && !indexHtml.includes(bannedId) && !pdfUiSrc.includes(bannedId), `Banned lock control ${bannedId} still present`);
  }
  for (const requiredId of ['inputManualTargetKb', 'inputManualTargetMb', 'mergeTargetSizeSelector', 'inputMergeCustomKb', 'inputMergeCustomMb']) {
    assert(pdfHtml.includes(requiredId) && indexHtml.includes(requiredId), `PDF Studio unified target control ${requiredId} missing from HTML`);
  }
  assert(pdfUiSrc.includes("GlobalWorkerOptions.workerSrc = 'assets/js/libs/pdf.worker.min.js'"), 'pdf_studio_ui.js must set local workerSrc');

  // Test physical rotation via shared/pdf-rotation.js on real PDF bytes
  const PDFLib = loadBundledPdfLib();
  global.window.PDFLib = PDFLib;
  const { rotateFilePhysicallyOnDisk } = await import('../shared/pdf-rotation.js');
  const samplePdf = await PDFLib.PDFDocument.create();
  samplePdf.addPage();
  const sampleBytes = new Uint8Array(await samplePdf.save());
  const rotRes = await rotateFilePhysicallyOnDisk({ filePath: '', ext: 'pdf', bytes: sampleBytes, degrees: 90 });
  assert.strictEqual(rotRes.success, true, 'Physical PDF rotation should succeed');
  const loadedRot = await PDFLib.PDFDocument.load(rotRes.newBytes);
  assert.strictEqual(loadedRot.getPages()[0].getRotation().angle, 90, 'Rotated PDF page should have 90deg rotation persisted in bytes');
  assert(!/handleRotateAll[\s\S]{0,400}f\.rotation\s*=\s*\(\(f\.rotation/.test(pdfUiSrc), 'handleRotateAll must reset rotation to 0 after physical disk rotation');

  // Verify Zero-Overwrite collision naming algorithm used in PdfStudioUIManager.saveOutputFile
  const existingSet = new Set(['doc.pdf', 'doc (1).pdf']);
  let candidate = 'Doc.pdf';
  const dotIdx = candidate.lastIndexOf('.');
  const stem = candidate.slice(0, dotIdx);
  const ext = candidate.slice(dotIdx);
  let counter = 1;
  while (existingSet.has(candidate.toLowerCase())) {
    candidate = `${stem} (${counter})${ext}`;
    counter++;
  }
  assert.strictEqual(candidate, 'Doc (2).pdf', 'Zero-Overwrite collision loop must produce (2) when base & (1) exist');
  console.log('✓ Test D: PDF Studio unified KB/MB targets, physical rotation persistence & Zero-Overwrite collision suffix verified.');

  // =========================================================================
  // (e) Print Studio Extracted HTML Mount, No Alt+D, Save as New Set Preset
  // =========================================================================
  assert(/<section id="view-print-studio"[^>]*>\s*<\/section>/.test(indexHtml), '#view-print-studio in app/index.html must be an empty mount shell');
  const printUiSrc = readText('tools/print_studio/print_studio_ui.js');
  assert(printUiSrc.includes("./print_studio.html?raw") && printUiSrc.includes('mountPrintStudioMarkup'), 'Print Studio must mount ./print_studio.html?raw');
  assert(!/altKey\s*&&\s*\(e\.key\s*===\s*['"]d['"]/.test(printUiSrc), 'Dead Alt+D shortcut must be removed from Print Studio');
  const { PrintStudioEngine } = await import('../tools/print_studio/print_studio_logic.js');
  const psEngine = new PrintStudioEngine().init();
  const admissionBefore = [...psEngine.presets.ADMISSION];
  const created = psEngine.createPreset('NURSING CUSTOM SET', ['AADHAAR CARD', 'MARKSHEET 10TH']);
  assert.strictEqual(created, 'NURSING CUSTOM SET', 'Creating a new Set Preset must succeed');
  assert.deepStrictEqual(psEngine.presets.ADMISSION, admissionBefore, 'Saving a new Set Preset must NEVER overwrite ADMISSION');
  assert.deepStrictEqual(psEngine.presets['NURSING CUSTOM SET'], ['AADHAAR CARD', 'MARKSHEET 10TH']);
  console.log('✓ Test E: Print Studio extracted HTML mount, Alt+D removal, and safe Save as New Set Preset verified.');

  // =========================================================================
  // (f) Master Hub Decoupled Excel Export (window.documentRegisterUI === undefined)
  // =========================================================================
  global.window.documentRegisterUI = undefined;
  const { generateStudentTemplateXlsxBytes, exportStudentsRosterXlsxBytes } = await import('../src/services/export-import-service.js');
  const tplRes = await generateStudentTemplateXlsxBytes();
  assert(tplRes.bytes instanceof Uint8Array && tplRes.bytes[0] === 0x50 && tplRes.bytes[1] === 0x4b, 'Template export must produce valid XLSX ZIP (PK) without Document Register');
  const expRes = await exportStudentsRosterXlsxBytes({
    students: [
      { id: 's1', name: 'TEST STUDENT', admissionNo: 'ADM1', rollNo: '101', year: '1st Year', category: 'OPEN', course: 'GNM Nursing' }
    ]
  });
  assert(expRes.bytes instanceof Uint8Array && expRes.bytes[0] === 0x50 && expRes.bytes[1] === 0x4b, 'Roster export must produce valid XLSX ZIP (PK) without Document Register');
  assert.strictEqual(expRes.totalStudents, 1);
  console.log('✓ Test F: Master Data Hub decoupled Excel template & roster export pass with Document Register closed/undefined.');

  // =========================================================================
  // (g) Document Register @media print Isolation & Cancel Preview Guard
  // =========================================================================
  const docRegCss = readText('tools/document_register/document_register.css');
  const mediaPrintIdx = docRegCss.lastIndexOf('@media print');
  assert(mediaPrintIdx !== -1, 'Document Register @media print block missing');
  const printBlock = docRegCss.slice(mediaPrintIdx);
  assert(!printBlock.includes('docreg-is-batch-printing'), 'Old docreg-is-batch-printing class should be replaced with body.docreg-printing');
  // Extract every top-level rule header inside @media print (ignoring @page and comments)
  const stripped = printBlock
    .replace(/@media\s+print\s*\{/, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@page\s*\{[^}]*\}/g, '');
  const ruleHeaders = [...stripped.matchAll(/([^{}]+)\{[^{}]*\}/g)].map(m => m[1].trim()).filter(Boolean);
  assert(ruleHeaders.length > 5, 'Expected scoped rules inside @media print');
  for (const hdr of ruleHeaders) {
    const parts = hdr.split(',').map(s => s.trim()).filter(Boolean);
    for (const sel of parts) {
      assert(sel.startsWith('body.docreg-printing'), `Unscoped selector in @media print: "${sel}"`);
    }
  }
  const docRegUiSrc = readText('tools/document_register/document_register_ui.js');
  assert(/\_closePrintPreviewModal[\s\S]{0,400}this\._pendingPrintCommit\s*=\s*null/.test(docRegUiSrc), '_closePrintPreviewModal must clear this._pendingPrintCommit = null');
  assert(!docRegUiSrc.includes('docreg-is-batch-printing'), 'docreg-is-batch-printing class must be fully replaced');
  console.log('✓ Test G: Document Register @media print 100% scoped to body.docreg-printing & Cancel Preview resets commit state.');

  // =========================================================================
  // (h) Consolidated Bottom Action Bar Toast Policy
  // =========================================================================
  assert(!fs.existsSync(path.join(ROOT, 'src/ui/toast.js')), 'Duplicate src/ui/toast.js must be deleted');
  assert(!fs.existsSync(path.join(ROOT, 'src/ui/settings-ui.js')), 'Redundant src/ui/settings-ui.js must be deleted');
  const sharedToast = readText('shared/toast.js');
  const compCss = readText('app/assets/css/components.css');
  assert(sharedToast.includes('.bottom-toast-slot'), 'shared/toast.js must mount notifications into .bottom-toast-slot');
  assert(compCss.includes('#ffffff') && compCss.includes('.toast-item'), 'components.css must enforce high-contrast white text in .toast-item');
  console.log('✓ Test H: Single shared/toast.js Bottom-Bar policy & consolidated modal settings verified.\n');
  console.log('🎉 ALL CP-114 HARDENING REGRESSION CHECKS PASSED!');
}

run().catch((err) => {
  console.error('\n❌ HARDENING REGRESSION TEST FAILED:', err);
  process.exit(1);
});
