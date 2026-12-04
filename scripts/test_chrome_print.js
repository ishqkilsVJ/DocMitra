/**
 * Unit & Contract Test Suite for Google Chrome Native Print Preview Integration
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function makeMockElement(tagName = 'div', attrs = {}, classListArr = []) {
  const styles = { cssText: '' };
  const classes = new Set(classListArr);
  const children = [];
  const el = {
    tagName: tagName.toUpperCase(),
    id: attrs.id || '',
    src: attrs.src || '',
    alt: attrs.alt || '',
    className: classListArr.join(' '),
    style: styles,
    attributes: { ...attrs },
    children,
    classList: {
      add: (c) => { classes.add(c); el.className = Array.from(classes).join(' '); },
      contains: (c) => classes.has(c)
    },
    getAttribute: (k) => (k === 'src' ? el.src : (el.attributes[k] ?? null)),
    setAttribute: (k, v) => { el.attributes[k] = v; if (k === 'src') el.src = v; },
    removeAttribute: (k) => { delete el.attributes[k]; if (k === 'src') el.src = ''; },
    appendChild: (c) => { children.push(c); return c; },
    querySelectorAll: (sel) => {
      const targets = String(sel).split(',').map(s => s.trim().replace(/\[.*$/, '').toUpperCase());
      const hits = [];
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (targets.includes(ch.tagName)) hits.push(ch);
          walk(ch);
        }
      };
      walk(el);
      return hits;
    },
    cloneNode: () => {
      const c = makeMockElement(el.tagName, { ...el.attributes, id: el.id, src: el.src, alt: el.alt }, Array.from(classes));
      c.style.cssText = el.style.cssText;
      for (const ch of el.children) c.appendChild(ch.cloneNode(true));
      return c;
    },
    replaceWith: (replacement) => {
      el._replacedBy = replacement;
    },
    get outerHTML() {
      if (el._replacedBy) return el._replacedBy.outerHTML;
      const clsAttr = el.className ? ` class="${el.className}"` : '';
      const idAttr = el.id ? ` id="${el.id}"` : '';
      const srcAttr = el.src ? ` src="${el.src}"` : '';
      const styleAttr = el.style.cssText ? ` style="${el.style.cssText}"` : '';
      if (el.tagName === 'IMG') {
        const dpSrc = el.attributes['data-print-src'] ? ` data-print-src="${el.attributes['data-print-src']}"` : '';
        return `<img${idAttr}${clsAttr}${srcAttr}${dpSrc}${styleAttr} alt="${el.alt || ''}">`;
      }
      const inner = el.children.map(ch => ch.outerHTML).join('');
      return `<${el.tagName.toLowerCase()}${idAttr}${clsAttr}${styleAttr}>${inner}</${el.tagName.toLowerCase()}>`;
    }
  };
  return el;
}

async function run() {
  console.log('🧪 Starting Google Chrome Print Integration Tests...\n');

  global.window = {};
  global.document = {
    styleSheets: [
      { cssRules: [{ cssText: '.print-studio-a4-page { width: 210mm; }' }] }
    ],
    documentElement: { classList: { contains: () => false } },
    createElement: (tag) => makeMockElement(tag)
  };

  const {
    buildStandalonePrintHtml,
    detectChromeBrowser,
    tryLaunchChromePrint
  } = await import('../shared/chrome-print.js');

  // 1. Standalone HTML generation + <canvas> serialization + CSS injection
  const container = makeMockElement('div', { id: 'printStudioBatchContainer' });
  const sheet = makeMockElement('div', {}, ['print-studio-a4-page']);
  const canvas = makeMockElement('canvas', {}, ['sheet-canvas']);
  canvas.style.cssText = 'width:100%;';
  canvas.toDataURL = (mime) => (mime === 'image/jpeg' ? 'data:image/jpeg;base64,FAKEJPEGDATA' : 'data:image/png;base64,FAKEPNGDATA');
  sheet.appendChild(canvas);
  container.appendChild(sheet);

  // Add filterable CSS rules into styleSheets mock
  global.document.styleSheets = [
    {
      cssRules: [
        { cssText: '@font-face { src: url("../fonts/font-20.woff2"); }' },
        { cssText: '.rename-tool-scope .btn { color: red; }' },
        { cssText: '.print-studio-a4-page { width: 210mm; }' }
      ]
    }
  ];

  const html = buildStandalonePrintHtml({
    title: 'ADMISSION Set 1 <Preview>',
    containerEl: container,
    scopeClass: 'print-studio-scope',
    bodyClass: 'print-studio-is-printing'
  });

  assert(html.includes('<title>ADMISSION Set 1 &lt;Preview&gt;</title>'), 'Job title must be safely escaped');
  assert(html.includes('<body class="print-studio-is-printing">'), 'Body print class must be preserved');
  assert(html.includes('print-studio-scope'), 'Scope class must be preserved on container');
  assert(html.includes('src="data:image/jpeg;base64,FAKEJPEGDATA"'), 'Canvas pixels must serialize to lightweight JPEG');
  assert(!html.includes('../fonts/font-20.woff2'), 'Dead relative @font-face rule must be filtered out');
  assert(!html.includes('.rename-tool-scope'), 'Unrelated tool scopes must be filtered out');
  assert(html.includes('.print-studio-a4-page { width: 210mm; }'), 'Document stylesheets must be inlined');
  assert(html.includes('window.print()') && html.includes('afterprint'), 'Auto-print and afterprint close script must be embedded');
  console.log('✓ Test 1: Standalone Chrome HTML builder serializes canvas sheets to JPEG & filters CSS.');

  // 2. Non-Tauri silent fallback
  global.window = {};
  const noTauriDetect = await detectChromeBrowser();
  assert.strictEqual(noTauriDetect.installed, false);
  const noTauriLaunch = await tryLaunchChromePrint({ title: 'Test', containerEl: container });
  assert.strictEqual(noTauriLaunch.launched, false);
  console.log('✓ Test 2: Browser / Non-Tauri environment cleanly triggers silent fallback.');

  // 3. Tauri Chrome Available -> launches Chrome
  let capturedArgs = null;
  global.window = {
    __TAURI__: {
      core: {
        invoke: async (cmd, args) => {
          if (cmd === 'detect_chrome_browser') return { installed: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' };
          if (cmd === 'launch_chrome_print_job') {
            capturedArgs = args;
            return { launched: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' };
          }
          return null;
        }
      }
    }
  };
  const yesDetect = await detectChromeBrowser();
  assert.strictEqual(yesDetect.installed, true);
  const yesLaunch = await tryLaunchChromePrint({
    title: 'Receipt_101',
    containerEl: container,
    scopeClass: 'document-register-scope',
    bodyClass: 'docreg-printing'
  });
  assert.strictEqual(yesLaunch.launched, true);
  assert.strictEqual(capturedArgs.jobTitle, 'Receipt_101');
  assert(capturedArgs.htmlContent.includes('docreg-printing'), 'Document Register body class passed to Rust launcher');
  console.log('✓ Test 3: Tauri IPC invokes detect_chrome_browser & launch_chrome_print_job cleanly.');

  // 4. Tauri Chrome Not Installed -> returns launched: false silently
  global.window.__TAURI__.core.invoke = async (cmd) => {
    if (cmd === 'launch_chrome_print_job') return { launched: false, reason: 'Google Chrome not installed' };
    return { installed: false };
  };
  const missingRes = await tryLaunchChromePrint({ title: 'MissingChrome', containerEl: container });
  assert.strictEqual(missingRes.launched, false);
  console.log('✓ Test 4: Missing Chrome returns { launched: false } cleanly for silent fallback.');

  // 5. Static wiring check across Rust, Print Studio & Document Register
  const libRs = fs.readFileSync(path.join(ROOT, 'src-tauri/src/lib.rs'), 'utf8');
  const printUi = fs.readFileSync(path.join(ROOT, 'tools/print_studio/print_studio_ui.js'), 'utf8');
  const docRegUi = fs.readFileSync(path.join(ROOT, 'tools/document_register/document_register_ui.js'), 'utf8');

  assert(libRs.includes('fn detect_chrome_browser') && libRs.includes('fn launch_chrome_print_job'), 'Rust backend must define both Chrome commands');
  assert(libRs.includes('fn prepare_chrome_print_workspace') && libRs.includes('fn launch_staged_chrome_print'), 'Rust backend must define staged external-asset workspace commands');
  assert(libRs.includes('--app=') && libRs.includes('--user-data-dir='), 'Rust launcher must open dedicated Chrome --app window');
  assert(printUi.includes('tryLaunchChromePrint') && printUi.includes('window.print()'), 'Print Studio must try Chrome first with window.print() silent fallback');
  assert(printUi.includes('_preRenderQueueInBackground') && printUi.includes('_printCache'), 'Print Studio must cache & pre-render in background');
  assert(docRegUi.includes('tryLaunchChromePrint') && docRegUi.includes('window.print()'), 'Document Register must try Chrome first with window.print() silent fallback');
  console.log('✓ Test 5: Rust + Print Studio + Document Register Chrome print wiring verified.');

  // 6. Staged external assets + deduplication across multi-copy sets
  const stagedCalls = [];
  let stagedHtml = '';
  const stagedContainer = makeMockElement('div', { id: 'printStudioBatchContainer' });
  const img1 = makeMockElement('img', { src: 'blob:1', 'data-asset-key': 'doc1:p1:r0' });
  img1.dataset = { assetKey: 'doc1:p1:r0', diskSrc: '' };
  const img1Copy = makeMockElement('img', { src: 'blob:1', 'data-asset-key': 'doc1:p1:r0' });
  img1Copy.dataset = { assetKey: 'doc1:p1:r0', diskSrc: '' };
  const imgDisk = makeMockElement('img', { src: 'blob:2', 'data-asset-key': 'img2:r0', 'data-disk-src': 'C:\\Scans\\aadhaar.jpg' });
  imgDisk.dataset = { assetKey: 'img2:r0', diskSrc: 'C:\\Scans\\aadhaar.jpg' };
  stagedContainer.appendChild(img1);
  stagedContainer.appendChild(img1Copy);
  stagedContainer.appendChild(imgDisk);

  const assetBytesMap = new Map([['doc1:p1:r0', new Uint8Array([1, 2, 3, 4])]]);
  global.window = {
    __TAURI__: {
      core: {
        invoke: async (cmd, args) => {
          if (cmd === 'prepare_chrome_print_workspace') {
            return { available: true, jobDir: 'C:\\Temp\\job_1', assetsDir: 'C:\\Temp\\job_1\\assets' };
          }
          if (cmd === 'stage_print_asset_bytes' || cmd === 'stage_print_asset_copy') {
            stagedCalls.push({ cmd, fileName: args.fileName });
            return `assets/${args.fileName}`;
          }
          if (cmd === 'launch_staged_chrome_print') {
            stagedHtml = args.htmlContent;
            return { launched: true };
          }
          return null;
        }
      }
    }
  };
  const stagedRes = await tryLaunchChromePrint({
    title: 'FastBatch20',
    containerEl: stagedContainer,
    scopeClass: 'print-studio-scope',
    bodyClass: 'print-studio-is-printing',
    assetBytesMap
  });
  assert.strictEqual(stagedRes.launched, true);
  // img1 and img1Copy share dedupeKey so only 2 staged disk writes occur instead of 3!
  assert.strictEqual(stagedCalls.length, 2, 'Duplicate assetKey copies must deduplicate staged asset writes');
  assert(stagedCalls.some(c => c.cmd === 'stage_print_asset_copy'), 'Unrotated disk image must use zero-copy stage_print_asset_copy');
  assert(!stagedHtml.includes('data:image'), 'Staged HTML must NOT embed giant Base64 data URLs');
  assert(stagedHtml.includes('assets/sheet_'), 'Staged HTML must reference relative assets/sheet_* files');
  console.log('✓ Test 6: External asset staging, copy optimization & duplicate-set deduplication verified.\n');
  console.log('🎉 ALL CHROME PRINT INTEGRATION TESTS PASSED!');
}

run().catch((err) => {
  console.error('\n❌ CHROME PRINT TEST FAILED:', err);
  process.exit(1);
});
