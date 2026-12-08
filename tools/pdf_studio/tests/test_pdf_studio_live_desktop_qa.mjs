/**
 * tools/pdf_studio/tests/test_pdf_studio_live_desktop_qa.mjs
 * Live Desktop App (C:\Users\USER\AppData\Local\DocMitra\app.exe) E2E & Chrome DevTools Protocol QA
 * Connects to running WebView2 instance on 127.0.0.1:9222 and exercises:
 * - PDF to JPG (PDF-only intake, no DPI dropdown, real PDF->JPG output, auto-clear & completion summary)
 * - JPG to PDF (JPG/PNG intake, 1:1 individual PDF conversion including PNG->PDF, auto-clear & completion summary)
 * - Rotate PDF (PDF/JPG/PNG intake, non-destructive card rotation preview, Rotated_PDF output, auto-clear)
 * - 0 Console Errors, 0 Uncaught Exceptions, 0 Layout Overlaps
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const QA_SANDBOX_DIR = 'E:/DocMitra/tools/pdf_studio/tests/_qa_tmp';

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function sendCdp(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 1000000);
    const timer = setTimeout(() => {
      ws.removeEventListener('message', handler);
      reject(new Error(`CDP timeout for ${method}`));
    }, 20000);

    const handler = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else resolve(msg.result);
        }
      } catch (_) {}
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalInPage(ws, expression) {
  const res = await sendCdp(ws, 'Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (res.exceptionDetails) {
    throw new Error(`Page Exception: ${JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result?.value;
}

function check(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
  console.log(`  ✓ [PASS] ${msg}`);
}

async function main() {
  console.log('================================================================');
  console.log('🧪 LIVE DESKTOP DUAL-QA: C:\\Users\\USER\\AppData\\Local\\DocMitra\\app.exe');
  console.log('================================================================\n');

  fs.mkdirSync(QA_SANDBOX_DIR, { recursive: true });

  const targets = await fetchJson('http://127.0.0.1:9222/json');
  const pageTarget = targets.find(t => t.type === 'page' && (t.url.includes('tauri.localhost') || t.title.includes('DocMitra')));
  if (!pageTarget?.webSocketDebuggerUrl) {
    throw new Error(`No inspectable DocMitra page on port 9222: ${JSON.stringify(targets)}`);
  }

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  await sendCdp(ws, 'Runtime.enable');
  await sendCdp(ws, 'Console.enable');

  const consoleErrors = [];
  const uncaughtExceptions = [];

  ws.addEventListener('message', (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        const text = (msg.params.args || []).map(a => a.value || a.description || '').join(' ');
        if (!text.includes('favicon')) {
          consoleErrors.push(text);
        }
      } else if (msg.method === 'Runtime.exceptionThrown') {
        uncaughtExceptions.push(JSON.stringify(msg.params?.exceptionDetails || {}));
      }
    } catch (_) {}
  });

  // 1. Navigate to PDF Studio view
  console.log('--- Layer 1: Navigate to PDF Studio & Verify Clean UI ---');
  const navRes = await evalInPage(ws, `
    (() => {
      const tab = document.querySelector('[data-view="pdf-studio"]') || document.getElementById('tabModPdf');
      if (tab) tab.click();
      return {
        clicked: !!tab,
        hasUI: !!window.pdfStudioUI,
        dpiSelectExists: !!document.getElementById('pdfJpgDpiSelect'),
        dpiWrapperExists: !!document.getElementById('bentoJpgDpiWrapper'),
        hasFmtBadges: !!(document.getElementById('fmtBadgePdf') && document.getElementById('fmtBadgeJpg') && document.getElementById('fmtBadgePng'))
      };
    })()
  `);
  await new Promise(r => setTimeout(r, 400));
  check(navRes.clicked && navRes.hasUI, 'PDF Studio view activated and window.pdfStudioUI initialized');
  check(!navRes.dpiSelectExists && !navRes.dpiWrapperExists, 'Manual DPI dropdown is completely absent from DOM');
  check(navRes.hasFmtBadges, 'Dynamic format badges exist in header');

  // 2. Verify Dynamic Format Badges & Intake Filtering across the 3 Tools
  console.log('\n--- Layer 2: Format Badges & Intake Spec Isolation ---');
  const intakeAudit = await evalInPage(ws, `
    (() => {
      const ui = window.pdfStudioUI;
      const isVisible = (id) => !document.getElementById(id)?.classList.contains('hidden');

      ui.setTool('pdf_to_jpg');
      const p2j = {
        pdf: isVisible('fmtBadgePdf'), jpg: isVisible('fmtBadgeJpg'), png: isVisible('fmtBadgePng'),
        acceptsPdf: ui._getToolIntakeSpec().filterRegex.test('doc.pdf'),
        acceptsJpg: ui._getToolIntakeSpec().filterRegex.test('img.jpg'),
        cta: document.getElementById('startCompressBtnText')?.textContent?.trim()
      };

      ui.setTool('jpg_to_pdf');
      const j2p = {
        pdf: isVisible('fmtBadgePdf'), jpg: isVisible('fmtBadgeJpg'), png: isVisible('fmtBadgePng'),
        acceptsPdf: ui._getToolIntakeSpec().filterRegex.test('doc.pdf'),
        acceptsJpg: ui._getToolIntakeSpec().filterRegex.test('img.jpg'),
        acceptsPng: ui._getToolIntakeSpec().filterRegex.test('scan.png'),
        cta: document.getElementById('startCompressBtnText')?.textContent?.trim()
      };

      ui.setTool('rotate_pdf');
      const rot = {
        pdf: isVisible('fmtBadgePdf'), jpg: isVisible('fmtBadgeJpg'), png: isVisible('fmtBadgePng'),
        acceptsPdf: ui._getToolIntakeSpec().filterRegex.test('doc.pdf'),
        acceptsJpg: ui._getToolIntakeSpec().filterRegex.test('img.jpg'),
        acceptsPng: ui._getToolIntakeSpec().filterRegex.test('scan.png'),
        cta: document.getElementById('startCompressBtnText')?.textContent?.trim()
      };

      return { p2j, j2p, rot };
    })()
  `);
  check(intakeAudit.p2j.pdf && !intakeAudit.p2j.jpg && !intakeAudit.p2j.png && intakeAudit.p2j.acceptsPdf && !intakeAudit.p2j.acceptsJpg, 'PDF to JPG accepts ONLY PDF and displays ONLY PDF badge');
  check(!intakeAudit.j2p.pdf && intakeAudit.j2p.jpg && intakeAudit.j2p.png && !intakeAudit.j2p.acceptsPdf && intakeAudit.j2p.acceptsJpg && intakeAudit.j2p.acceptsPng, 'JPG to PDF accepts ONLY JPG & PNG and displays JPG & PNG badges');
  check(intakeAudit.rot.pdf && intakeAudit.rot.jpg && intakeAudit.rot.png && intakeAudit.rot.acceptsPdf && intakeAudit.rot.acceptsJpg && intakeAudit.rot.acceptsPng, 'Rotate PDF accepts PDF, JPG, and PNG and displays all 3 badges');

  // 3. Real End-to-End Execution: JPG to PDF (1:1 PNG + JPG -> 2 valid PDFs + Auto-Clear)
  console.log('\n--- Layer 3: Real E2E Execution — JPG to PDF (1:1 JPG + PNG) ---');
  const jpgToPdfRes = await evalInPage(ws, `
    (async () => {
      const ui = window.pdfStudioUI;
      ui.handleClearQueue();
      ui.setTool('jpg_to_pdf');
      ui.activeFolderPath = '${QA_SANDBOX_DIR}';

      // Generate real PNG and JPG buffers via canvas
      const mkImgBytes = async (mime, color) => {
        const c = document.createElement('canvas');
        c.width = 400; c.height = 560;
        const ctx = c.getContext('2d');
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 400, 560);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText('DOCMITRA QA TEST', 40, 100);
        const blob = await new Promise(r => c.toBlob(r, mime, 0.92));
        return new Uint8Array(await blob.arrayBuffer());
      };

      const pngBytes = await mkImgBytes('image/png', '#ffffff');
      const jpgBytes = await mkImgBytes('image/jpeg', '#f8fafc');

      await ui._appendQueueItemFromBytes({ name: 'TestScan.png', path: 'TestScan.png', dir: ui.activeFolderPath, size: pngBytes.length, bytes: pngBytes });
      await ui._appendQueueItemFromBytes({ name: 'TestPhoto.jpg', path: 'TestPhoto.jpg', dir: ui.activeFolderPath, size: jpgBytes.length, bytes: jpgBytes });
      ui.updateStats();
      ui.renderQueue();

      const cardsBefore = document.querySelectorAll('#pdfCardsGrid .docket-card').length;
      await ui.handleStartProcess();

      return {
        cardsBefore,
        filesAfter: ui.files.length,
        summaryTool: ui.completionSummary?.tool,
        summaryTotal: ui.completionSummary?.totalFiles,
        summaryOutFolder: ui.completionSummary?.outFolderPath,
        hasSummaryCard: !!document.getElementById('btnCenterOpenFolder')
      };
    })()
  `);
  check(jpgToPdfRes.cardsBefore === 2, 'Queued 2 images (1 PNG + 1 JPG) in JPG to PDF');
  check(jpgToPdfRes.filesAfter === 0, 'Queue auto-cleared after JPG to PDF completion');
  check(jpgToPdfRes.summaryTool === 'jpg_to_pdf' && jpgToPdfRes.summaryTotal === 2 && jpgToPdfRes.hasSummaryCard, 'Completion summary card rendered for 2 individual 1:1 PDFs');

  const outPdf1 = path.join(QA_SANDBOX_DIR, 'Converted_PDF', 'TestScan.pdf');
  const outPdf2 = path.join(QA_SANDBOX_DIR, 'Converted_PDF', 'TestPhoto.pdf');
  check(fs.existsSync(outPdf1) && fs.existsSync(outPdf2), 'Both TestScan.pdf (from PNG) and TestPhoto.pdf (from JPG) saved to Converted_PDF/');
  const pdf1Head = fs.readFileSync(outPdf1).subarray(0, 64).toString('latin1');
  const pdf1Full = fs.readFileSync(outPdf1).toString('latin1');
  check(pdf1Head.startsWith('%PDF-1.4') && pdf1Full.includes('/DCTDecode'), 'PNG-converted PDF is valid %PDF-1.4 with proper /DCTDecode JPEG stream');

  // 4. Real End-to-End Execution: PDF to JPG (using TestScan.pdf -> TestScan.jpg + Auto-Clear)
  console.log('\n--- Layer 4: Real E2E Execution — PDF to JPG ---');
  const pdfBytesForJpg = new Uint8Array(fs.readFileSync(outPdf1));
  const pdfBase64 = Buffer.from(pdfBytesForJpg).toString('base64');
  const pdfToJpgRes = await evalInPage(ws, `
    (async () => {
      const ui = window.pdfStudioUI;
      ui.handleClearQueue();
      ui.setTool('pdf_to_jpg');
      ui.activeFolderPath = '${QA_SANDBOX_DIR}';

      const bin = atob('${pdfBase64}');
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

      await ui._appendQueueItemFromBytes({ name: 'TestScan.pdf', path: 'TestScan.pdf', dir: ui.activeFolderPath, size: bytes.length, bytes });
      ui.updateStats();
      ui.renderQueue();
      await ui.handleStartProcess();

      return {
        filesAfter: ui.files.length,
        summaryTool: ui.completionSummary?.tool,
        savedCount: ui.completionSummary?.savedCount,
        hasSummaryCard: !!document.getElementById('btnCenterOpenFolder')
      };
    })()
  `);
  check(pdfToJpgRes.filesAfter === 0, 'Queue auto-cleared after PDF to JPG completion');
  check(pdfToJpgRes.summaryTool === 'pdf_to_jpg' && pdfToJpgRes.savedCount === 1 && pdfToJpgRes.hasSummaryCard, 'PDF to JPG completion summary card rendered');
  const outJpg = path.join(QA_SANDBOX_DIR, 'Converted_JPG', 'TestScan.jpg');
  check(fs.existsSync(outJpg) && fs.statSync(outJpg).size > 1000, 'Converted_JPG/TestScan.jpg exists and is valid non-empty JPG');

  // 5. Real End-to-End Execution: Rotate PDF (Mixed PDF + JPG + PNG, non-destructive preview + Rotated_PDF)
  console.log('\n--- Layer 5: Real E2E Execution — Rotate PDF (PDF + JPG + PNG) ---');
  const rotateRes = await evalInPage(ws, `
    (async () => {
      const ui = window.pdfStudioUI;
      ui.handleClearQueue();
      ui.setTool('rotate_pdf');
      ui.activeFolderPath = '${QA_SANDBOX_DIR}';

      const bin = atob('${pdfBase64}');
      const pdfBytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) pdfBytes[i] = bin.charCodeAt(i);

      const mkImg = async (mime) => {
        const c = document.createElement('canvas');
        c.width = 300; c.height = 200;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#2563eb'; ctx.fillRect(0, 0, 300, 200);
        const b = await new Promise(r => c.toBlob(r, mime, 0.9));
        return new Uint8Array(await b.arrayBuffer());
      };
      const jpgBytes = await mkImg('image/jpeg');
      const pngBytes = await mkImg('image/png');

      await ui._appendQueueItemFromBytes({ name: 'RotDoc.pdf', path: 'RotDoc.pdf', dir: ui.activeFolderPath, size: pdfBytes.length, bytes: pdfBytes });
      await ui._appendQueueItemFromBytes({ name: 'RotPic.jpg', path: 'RotPic.jpg', dir: ui.activeFolderPath, size: jpgBytes.length, bytes: jpgBytes });
      await ui._appendQueueItemFromBytes({ name: 'RotStamp.png', path: 'RotStamp.png', dir: ui.activeFolderPath, size: pngBytes.length, bytes: pngBytes });
      ui.updateStats();
      ui.renderQueue();

      // Rotate card 0 and card 2 non-destructively
      await ui.rotateSingleFile(0);
      await ui.rotateSingleFile(2);
      const rotBadgeText = document.querySelectorAll('#pdfCardsGrid .card-rotation-badge')[0]?.textContent;
      const rot0 = ui.files[0].rotation;
      const rot2 = ui.files[2].rotation;

      await ui.handleStartProcess();

      return {
        rot0, rot2, rotBadgeText,
        filesAfter: ui.files.length,
        summaryTool: ui.completionSummary?.tool,
        summaryTotal: ui.completionSummary?.totalFiles
      };
    })()
  `);
  check(rotateRes.rot0 === 90 && rotateRes.rot2 === 90 && rotateRes.rotBadgeText?.includes('90°'), 'Non-destructive card rotation preview updated rotation angle & badge');
  check(rotateRes.filesAfter === 0 && rotateRes.summaryTool === 'rotate_pdf' && rotateRes.summaryTotal === 3, 'Rotate PDF processed all 3 files (PDF, JPG, PNG) and auto-cleared queue');
  check(
    fs.existsSync(path.join(QA_SANDBOX_DIR, 'Rotated_PDF', 'RotDoc.pdf')) &&
    fs.existsSync(path.join(QA_SANDBOX_DIR, 'Rotated_PDF', 'RotPic.jpg')) &&
    fs.existsSync(path.join(QA_SANDBOX_DIR, 'Rotated_PDF', 'RotStamp.png')),
    'Rotated_PDF/ contains RotDoc.pdf, RotPic.jpg, and RotStamp.png preserving exact formats'
  );

  // 5b. Real End-to-End Execution: Clean & Enhance + Split Each Page + Big PNG Size Optimization
  console.log('\n--- Layer 5b: Clean, Split Each Page & High-Res Image Size Optimization ---');
  const extraRes = await evalInPage(ws, `
    (async () => {
      const ui = window.pdfStudioUI;
      const bin = atob('${pdfBase64}');
      const pdfBytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) pdfBytes[i] = bin.charCodeAt(i);

      ui.handleClearQueue();
      ui.setTool('clean_pdf');
      ui.activeFolderPath = '${QA_SANDBOX_DIR}';
      await ui._appendQueueItemFromBytes({ name: 'CleanMe.pdf', path: 'CleanMe.pdf', dir: ui.activeFolderPath, size: pdfBytes.length, bytes: pdfBytes });
      await ui.handleStartProcess();
      const cleanSummary = { filesAfter: ui.files.length, tool: ui.completionSummary?.tool };

      ui.handleClearQueue();
      ui.setTool('split_pdf');
      ui.activeFolderPath = '${QA_SANDBOX_DIR}';
      await ui._appendQueueItemFromBytes({ name: 'SplitMe.pdf', path: 'SplitMe.pdf', dir: ui.activeFolderPath, size: pdfBytes.length, bytes: pdfBytes });
      await ui.handleStartProcess();
      const splitSummary = { filesAfter: ui.files.length, tool: ui.completionSummary?.tool };

      // High-res 2400x3400 colorful PNG -> A4 PDF smart optimization check
      ui.handleClearQueue();
      ui.setTool('jpg_to_pdf');
      ui.activeFolderPath = '${QA_SANDBOX_DIR}';
      const cv = document.createElement('canvas');
      cv.width = 2400; cv.height = 3400;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 2400, 3400);
      for (let i = 0; i < 200; i++) {
        ctx.fillStyle = '#' + ((i * 65537 + 12345) % 0xffffff).toString(16).padStart(6, '0');
        ctx.fillRect((i * 73) % 2200, (i * 97) % 3200, 140, 50);
      }
      const bigBlob = await new Promise(res => cv.toBlob(res, 'image/png'));
      const bigPng = new Uint8Array(await bigBlob.arrayBuffer());
      await ui._appendQueueItemFromBytes({ name: 'BigScan.png', path: 'BigScan.png', dir: ui.activeFolderPath, size: bigPng.length, bytes: bigPng });
      await ui.handleStartProcess();
      const bigOut = ui.completionSummary?.outTotalBytes || 0;

      return { cleanSummary, splitSummary, bigInputBytes: bigPng.length, bigOutBytes: bigOut };
    })()
  `);
  check(extraRes.cleanSummary.filesAfter === 0 && extraRes.cleanSummary.tool === 'clean_pdf', 'Clean & Enhance auto-cleared queue and rendered completion summary');
  check(extraRes.splitSummary.filesAfter === 0 && extraRes.splitSummary.tool === 'split_pdf', 'Split Each Page auto-cleared queue and rendered completion summary');
  check(extraRes.bigOutBytes > 10000 && extraRes.bigOutBytes <= 800 * 1024, `High-res 2400x3400 image (${Math.round(extraRes.bigInputBytes / 1024)} KB) optimized cleanly to ${Math.round(extraRes.bigOutBytes / 1024)} KB A4 PDF`);

  // 6. Layout & Pixel Overlap Check
  console.log('\n--- Layer 6: Layout & Overlap Audit ---');
  const layoutAudit = await evalInPage(ws, `
    (() => {
      const header = document.getElementById('pdfStudioHeaderStack')?.getBoundingClientRect();
      const grid = document.getElementById('pdfCardsGridContainer')?.getBoundingClientRect();
      const btn = document.getElementById('startCompressBtn')?.getBoundingClientRect();
      return {
        headerWidth: header?.width || 0,
        gridWidth: grid?.width || 0,
        btnWidth: btn?.width || 0,
        headerAboveGrid: header && grid ? (header.bottom <= grid.top + 2) : false,
        gridAboveFooterBtn: grid && btn ? (grid.bottom <= btn.top + 2) : false
      };
    })()
  `);
  check(layoutAudit.headerWidth > 400 && layoutAudit.gridWidth > 400 && layoutAudit.btnWidth > 50, 'Header, Grid, and Footer CTA have valid non-collapsed dimensions');
  check(layoutAudit.headerAboveGrid && layoutAudit.gridAboveFooterBtn, 'Zero vertical overlap between header, scroll grid, and footer dock');

  // Reset UI back to clean Compress PDF empty state
  await evalInPage(ws, `(() => { window.pdfStudioUI.handleClearQueue(); window.pdfStudioUI.setTool('compress_pdf'); })()`);

  await new Promise(r => setTimeout(r, 500));

  console.log('\n--- Console & Exception Health ---');
  console.log(`Console Errors: ${consoleErrors.length}`);
  console.log(`Uncaught Exceptions: ${uncaughtExceptions.length}`);
  check(consoleErrors.length === 0, '0 Console Errors on live desktop app');
  check(uncaughtExceptions.length === 0, '0 Uncaught Exceptions on live desktop app');

  ws.close();
  console.log('\n✅ LIVE DESKTOP DUAL-QA PASSED 100%!');
}

main().catch(err => {
  console.error('\n❌ LIVE DESKTOP QA FAILED:', err);
  process.exit(1);
});
