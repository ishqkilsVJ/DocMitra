/**
 * DocMitra Shared Google Chrome Native Print Dispatcher (CP-116 Ultra-Fast Architecture)
 * Eliminates Base64 PNG bloat by:
 * 1. Reusing pre-rendered JPEG 0.90 Uint8Array buffers and copying unrotated disk images directly.
 * 2. Staging compact image assets as external files in %LOCALAPPDATA%\DocMitra\temp_print\job_*\assets\.
 * 3. Sending only a tiny (~6-35 KB) HTML shell with filtered CSS straight to Chrome --app mode.
 * 4. Falling back silently to window.print() if Chrome is missing or in browser QA mode.
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTauriInvoke() {
  if (typeof window === 'undefined') return null;
  const invoke = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
  return typeof invoke === 'function' ? invoke : null;
}

function canvasToJpegDataUrl(canvas, quality = 0.90) {
  try {
    return canvas.toDataURL('image/jpeg', quality);
  } catch (_) {
    return canvas.toDataURL('image/png');
  }
}

async function canvasToJpegBytes(canvas, quality = 0.90) {
  if (!canvas) return null;
  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise((resolve) => {
      try {
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality);
      } catch (_) {
        resolve(null);
      }
    });
    if (blob) {
      return new Uint8Array(await blob.arrayBuffer());
    }
  }
  const dataUrl = canvasToJpegDataUrl(canvas, quality);
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const bin = atob(dataUrl.slice(commaIdx + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function blobImageToJpegBytes(imgEl, quality = 0.90) {
  if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(imgEl, 0, 0);
    return await canvasToJpegBytes(canvas, quality);
  } catch (_) {
    return null;
  }
}

function blobImageToJpegDataUrl(imgEl, quality = 0.90) {
  if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(imgEl, 0, 0);
    return canvasToJpegDataUrl(canvas, quality);
  } catch (_) {
    return null;
  }
}

function shouldIncludeCssRule(cssText, scopeClass) {
  if (!cssText) return false;
  // Skip relative ../fonts/*.woff2 @font-face declarations that cannot resolve from temp_print/
  if (cssText.startsWith('@font-face') && cssText.includes('../fonts/')) {
    return false;
  }
  if (scopeClass === 'print-studio-scope') {
    if (cssText.includes('.rename-tool-scope') || cssText.includes('.pdf-studio-scope') || cssText.includes('.document-register-scope')) {
      return false;
    }
  } else if (scopeClass === 'document-register-scope') {
    if (cssText.includes('.rename-tool-scope') || cssText.includes('.pdf-studio-scope') || cssText.includes('.print-studio-scope')) {
      return false;
    }
  }
  return true;
}

/**
 * Collects accessible stylesheet rules from document.styleSheets, filtering out
 * broken relative font declarations and unrelated module scopes.
 */
export function collectDocumentCssText(scopeClass = '') {
  if (typeof document === 'undefined' || !document.styleSheets) return '';
  const chunks = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules || sheet.rules;
      if (!rules) continue;
      const ruleTexts = [];
      for (const rule of Array.from(rules)) {
        const text = rule.cssText || '';
        if (shouldIncludeCssRule(text, scopeClass)) {
          ruleTexts.push(text);
        }
      }
      if (ruleTexts.length > 0) {
        chunks.push(ruleTexts.join('\n'));
      }
    } catch (_) {
      // Ignore cross-origin sheets if any exist
    }
  }
  return chunks.join('\n\n');
}

/**
 * Fallback inline serializer (used when launching via single-file HTML mode or in tests).
 * Converts <canvas> & blob: <img> elements to compact JPEG 0.90 data URLs instead of bloated PNGs.
 */
export function serializeContainerForStandalonePrint(containerEl) {
  const clone = containerEl.cloneNode(true);

  const origCanvases = Array.from(containerEl.querySelectorAll('canvas'));
  const clonedCanvases = Array.from(clone.querySelectorAll('canvas'));
  for (let i = 0; i < origCanvases.length && i < clonedCanvases.length; i++) {
    const origCanvas = origCanvases[i];
    const clonedCanvas = clonedCanvases[i];
    try {
      const dataUrl = canvasToJpegDataUrl(origCanvas, 0.90);
      const img = document.createElement('img');
      img.src = dataUrl;
      img.alt = 'Printable Sheet';
      if (origCanvas.className) img.className = origCanvas.className;
      if (origCanvas.style?.cssText) img.style.cssText = origCanvas.style.cssText;
      clonedCanvas.replaceWith(img);
    } catch (_) {
      // Leave canvas untouched if tainted
    }
  }

  const origImgs = Array.from(containerEl.querySelectorAll('img'));
  const clonedImgs = Array.from(clone.querySelectorAll('img'));
  for (let i = 0; i < origImgs.length && i < clonedImgs.length; i++) {
    const src = String(clonedImgs[i].getAttribute('src') || '');
    if (src.startsWith('blob:')) {
      const converted = blobImageToJpegDataUrl(origImgs[i], 0.90);
      if (converted) {
        clonedImgs[i].setAttribute('src', converted);
      }
    }
  }

  return clone;
}

function wrapHtmlShell({ title, bodyHtml, scopeClass, bodyClass, extraCss = '' }) {
  const inlineCss = `${collectDocumentCssText(scopeClass)}\n${extraCss || ''}`;
  const isDark = typeof document !== 'undefined' && document.documentElement?.classList?.contains('dark');
  const safeBodyClass = escapeHtml(bodyClass);
  const safeTitle = escapeHtml(title || 'DocMitra Print Job');

  return `<!DOCTYPE html>
<html lang="en"${isDark ? ' class="dark"' : ''}>
<head>
  <meta charset="UTF-8">
  <title>${safeTitle}</title>
  <style>
${inlineCss}

    @page {
      size: A4 portrait;
      margin: 0;
    }

    @media screen {
      html, body {
        margin: 0;
        padding: 0;
        min-height: 100vh;
        background: #e2e8f0;
      }
      #printStudioBatchContainer,
      #docregBatchPrintContainer {
        display: flex !important;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        padding: 20px 0 40px 0;
        width: 100% !important;
      }
    }
  </style>
</head>
<body class="${safeBodyClass}">
${bodyHtml}
  <script>
    (function () {
      var printed = false;
      function triggerChromePrint() {
        if (printed) return;
        printed = true;
        try { window.focus(); } catch (_) {}
        try { window.print(); } catch (_) {}
      }
      window.addEventListener('load', function () {
        var imgs = Array.from(document.querySelectorAll('img'));
        Promise.all(imgs.map(function (img) {
          return typeof img.decode === 'function' ? img.decode().catch(function () {}) : Promise.resolve();
        })).finally(function () {
          setTimeout(triggerChromePrint, 120);
        });
      });
      window.addEventListener('afterprint', function () {
        setTimeout(function () {
          try { window.close(); } catch (_) {}
        }, 250);
      });
    })();
  </script>
</body>
</html>`;
}

/**
 * Builds complete self-contained HTML (used by unit tests & single-file vector receipts).
 */
export function buildStandalonePrintHtml({
  title = 'DocMitra Print Job',
  containerEl,
  scopeClass = '',
  bodyClass = '',
  extraCss = ''
}) {
  if (!containerEl) {
    throw new Error('Printable container element is required');
  }
  const serializedNode = serializeContainerForStandalonePrint(containerEl);
  if (scopeClass && serializedNode.classList && !serializedNode.classList.contains(scopeClass)) {
    serializedNode.classList.add(scopeClass);
  }
  return wrapHtmlShell({
    title,
    bodyHtml: serializedNode.outerHTML,
    scopeClass,
    bodyClass,
    extraCss
  });
}

async function runWithConcurrency(tasks, concurrency = 4) {
  let idx = 0;
  const worker = async () => {
    while (idx < tasks.length) {
      const cur = idx++;
      await tasks[cur]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, worker));
}

async function stageContainerAssetsToWorkspace({ containerEl, assetsDir, invoke, assetBytesMap = null }) {
  const clone = containerEl.cloneNode(true);
  const stagedPathByKey = new Map();
  const pendingTasks = [];
  let assetCounter = 0;

  // 1. Replace any live <canvas> nodes with staged JPEG assets
  const origCanvases = Array.from(containerEl.querySelectorAll('canvas'));
  const clonedCanvases = Array.from(clone.querySelectorAll('canvas'));
  for (let i = 0; i < origCanvases.length && i < clonedCanvases.length; i++) {
    const origCanvas = origCanvases[i];
    const clonedCanvas = clonedCanvases[i];
    const img = document.createElement('img');
    img.alt = 'Printable Sheet';
    if (origCanvas.className) img.className = origCanvas.className;
    if (origCanvas.style?.cssText) img.style.cssText = origCanvas.style.cssText;
    clonedCanvas.replaceWith(img);

    const fileName = `sheet_${++assetCounter}.jpg`;
    pendingTasks.push(async () => {
      const bytes = await canvasToJpegBytes(origCanvas, 0.90);
      if (bytes) {
        const relPath = await invoke('stage_print_asset_bytes', {
          assetsDir,
          fileName,
          bytes: Array.from(bytes)
        });
        img.removeAttribute('src');
        img.setAttribute('data-print-src', relPath || `assets/${fileName}`);
      }
    });
  }

  // 2. Stage <img> nodes cleanly (deduplicated by data-asset-key / data-disk-src, skipping 10MB PNG re-encodes)
  const origImgs = Array.from(containerEl.querySelectorAll('img'));
  const clonedImgs = Array.from(clone.querySelectorAll('img'));
  for (let i = 0; i < origImgs.length && i < clonedImgs.length; i++) {
    const origImg = origImgs[i];
    const clonedImg = clonedImgs[i];
    const src = String(origImg.getAttribute('src') || '');
    const assetKey = origImg.dataset?.assetKey || '';
    const diskSrc = origImg.dataset?.diskSrc || '';

    // Keep small inline data:image URLs (e.g., student passport photo) untouched
    if (!diskSrc && !src.startsWith('blob:') && !(assetKey && assetBytesMap?.has(assetKey))) {
      continue;
    }

    // Clear blob:/stale src on clone before setting data-print-src so WebView2 never triggers speculative 404s
    clonedImg.removeAttribute('src');

    const dedupeKey = assetKey || (diskSrc ? `disk:${diskSrc}` : `blob:${src}`);
    if (stagedPathByKey.has(dedupeKey)) {
      const cachedPromise = stagedPathByKey.get(dedupeKey);
      pendingTasks.push(async () => {
        const relPath = await cachedPromise;
        if (relPath) clonedImg.setAttribute('data-print-src', relPath);
      });
      continue;
    }

    const extMatch = diskSrc.match(/\.(jpe?g|png|webp)$/i);
    const ext = extMatch ? `.${extMatch[1].toLowerCase()}` : '.jpg';
    const fileName = `sheet_${++assetCounter}${ext}`;

    const stagePromise = (async () => {
      // A: Original unrotated file on disk -> instant Rust file copy (0 ms Canvas CPU!)
      if (diskSrc) {
        try {
          const copied = await invoke('stage_print_asset_copy', {
            assetsDir,
            fileName,
            sourcePath: diskSrc
          });
          if (copied) return copied;
        } catch (_) {
          // Fall through to memory bytes if direct copy failed
        }
      }

      // B: Pre-rendered JPEG Uint8Array from Print Studio shared cache
      let bytes = assetKey && assetBytesMap ? assetBytesMap.get(assetKey) : null;
      // C: Last fallback -> convert blob: image to JPEG 0.90
      if (!bytes && src.startsWith('blob:')) {
        bytes = await blobImageToJpegBytes(origImg, 0.90);
      }
      if (bytes) {
        const outName = fileName.replace(/\.[a-z0-9]+$/i, '.jpg');
        const written = await invoke('stage_print_asset_bytes', {
          assetsDir,
          fileName: outName,
          bytes: Array.from(bytes)
        });
        return written || `assets/${outName}`;
      }
      return null;
    })();

    stagedPathByKey.set(dedupeKey, stagePromise);
    pendingTasks.push(async () => {
      const relPath = await stagePromise;
      if (relPath) clonedImg.setAttribute('data-print-src', relPath);
    });
  }

  if (pendingTasks.length > 0) {
    await runWithConcurrency(pendingTasks, 4);
  }
  return clone;
}

/**
 * Checks whether Google Chrome is installed on this Windows workstation.
 */
export async function detectChromeBrowser() {
  const invoke = getTauriInvoke();
  if (!invoke) return { installed: false, executablePath: null };
  try {
    const res = await invoke('detect_chrome_browser');
    return {
      installed: Boolean(res?.installed),
      executablePath: res?.executablePath || null
    };
  } catch (_) {
    return { installed: false, executablePath: null };
  }
}

/**
 * Dispatches rendered A4 container straight into Chrome's native Print Preview window.
 * Uses staged external JPEG assets + tiny HTML shell when staging commands are available,
 * and falls back silently to window.print() if Chrome is absent.
 */
export async function tryLaunchChromePrint({
  title = 'DocMitra Print Job',
  containerEl,
  scopeClass = '',
  bodyClass = '',
  extraCss = '',
  assetBytesMap = null
}) {
  const invoke = getTauriInvoke();
  if (!invoke || !containerEl) {
    return { launched: false, reason: 'Tauri runtime unavailable' };
  }

  try {
    const hasHeavyRaster = Boolean(
      (assetBytesMap && assetBytesMap.size > 0) ||
      (containerEl.querySelectorAll?.('canvas')?.length > 0) ||
      Array.from(containerEl.querySelectorAll?.('img') || []).some((imgEl) => {
        const src = String(imgEl.getAttribute?.('src') || '');
        return src.startsWith('blob:') || Boolean(imgEl.dataset?.diskSrc) || Boolean(imgEl.dataset?.assetKey);
      })
    );

    if (hasHeavyRaster) {
      const ws = await invoke('prepare_chrome_print_workspace', {
        jobTitle: String(title || 'DocMitra Print Job')
      }).catch(() => null);

      if (ws && ws.available === false) {
        return { launched: false, reason: ws.reason || 'Google Chrome not installed' };
      }

      if (ws && ws.available && ws.jobDir && ws.assetsDir) {
        const stagedNode = await stageContainerAssetsToWorkspace({
          containerEl,
          assetsDir: ws.assetsDir,
          invoke,
          assetBytesMap
        });
        if (scopeClass && stagedNode.classList && !stagedNode.classList.contains(scopeClass)) {
          stagedNode.classList.add(scopeClass);
        }
        const finalBodyHtml = String(stagedNode.outerHTML || '').replace(/\bdata-print-src="/g, 'src="');
        const htmlContent = wrapHtmlShell({
          title,
          bodyHtml: finalBodyHtml,
          scopeClass,
          bodyClass,
          extraCss
        });
        const res = await invoke('launch_staged_chrome_print', {
          jobDir: ws.jobDir,
          htmlContent
        });
        return {
          launched: Boolean(res?.launched),
          executablePath: res?.executablePath || null,
          reason: res?.reason || null,
          stagedHtmlBytes: htmlContent.length
        };
      }
    }

    const htmlContent = buildStandalonePrintHtml({
      title,
      containerEl,
      scopeClass,
      bodyClass,
      extraCss
    });
    const res = await invoke('launch_chrome_print_job', {
      htmlContent,
      jobTitle: String(title || 'DocMitra Print Job')
    });
    return {
      launched: Boolean(res?.launched),
      executablePath: res?.executablePath || null,
      reason: res?.reason || null,
      stagedHtmlBytes: htmlContent.length
    };
  } catch (err) {
    return {
      launched: false,
      reason: err?.message || String(err)
    };
  }
}
