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
    appendChild: (c) => { children.push(c); return c; },
    querySelectorAll: (sel) => {
      const target = sel.toUpperCase();
      const hits = [];
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (ch.tagName === target) hits.push(ch);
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
        return `<img${idAttr}${clsAttr}${srcAttr}${styleAttr} alt="${el.alt || ''}">`;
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
  canvas.toDataURL = () => 'data:image/png;base64,FAKEPNGDATA';
  sheet.appendChild(canvas);
  container.appendChild(sheet);

  const html = buildStandalonePrintHtml({
    title: 'ADMISSION Set 1 <Preview>',
    containerEl: container,
    scopeClass: 'print-studio-scope',
    bodyClass: 'print-studio-is-printing'
  });

  assert(html.includes('<title>ADMISSION Set 1 &lt;Preview&gt;</title>'), 'Job title must be safely escaped');
  assert(html.includes('<body class="print-studio-is-printing">'), 'Body print class must be preserved');
  assert(html.includes('print-studio-scope'), 'Scope class must be preserved on container');
  assert(html.includes('src="data:image/png;base64,FAKEPNGDATA"'), 'Canvas pixels must serialize to PNG data URL');
  assert(html.includes('.print-studio-a4-page { width: 210mm; }'), 'Document stylesheets must be inlined');
  assert(html.includes('window.print()') && html.includes('afterprint'), 'Auto-print and afterprint close script must be embedded');
  console.log('✓ Test 1: Standalone Chrome HTML builder serializes canvas sheets & inline CSS.');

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
  assert(libRs.includes('--app=') && libRs.includes('--user-data-dir='), 'Rust launcher must open dedicated Chrome --app window');
  assert(printUi.includes('tryLaunchChromePrint') && printUi.includes('window.print()'), 'Print Studio must try Chrome first with window.print() silent fallback');
  assert(docRegUi.includes('tryLaunchChromePrint') && docRegUi.includes('window.print()'), 'Document Register must try Chrome first with window.print() silent fallback');
  console.log('✓ Test 5: Rust + Print Studio + Document Register Chrome print wiring verified.\n');
  console.log('🎉 ALL CHROME PRINT INTEGRATION TESTS PASSED!');
}

run().catch((err) => {
  console.error('\n❌ CHROME PRINT TEST FAILED:', err);
  process.exit(1);
});
