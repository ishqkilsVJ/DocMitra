/**
 * DocMitra Shared Google Chrome Native Print Dispatcher
 * Builds a 100% self-contained A4 HTML snapshot (with serialized canvases, inline CSS,
 * and PNG data URLs for blob assets) and launches Chrome's native Print Preview in a
 * clean standalone --app window via Tauri IPC. Falls back silently to window.print()
 * when Chrome is not installed or running in standard browser QA.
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

function blobImageToDataUrl(imgEl) {
  if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(imgEl, 0, 0);
    return canvas.toDataURL('image/png');
  } catch (_) {
    return null;
  }
}

/**
 * Collects all accessible stylesheet rules from document.styleSheets so standalone
 * file:// Chrome print jobs preserve 1:1 Tailwind & scoped tool styling offline.
 * @returns {string}
 */
export function collectDocumentCssText() {
  if (typeof document === 'undefined' || !document.styleSheets) return '';
  const chunks = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules || sheet.rules;
      if (!rules) continue;
      const ruleTexts = [];
      for (const rule of Array.from(rules)) {
        ruleTexts.push(rule.cssText);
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
 * Clones a print container element and serializes all live <canvas> nodes and blob:
 * image URLs into standalone <img> data URLs.
 * @param {HTMLElement} containerEl
 * @returns {HTMLElement}
 */
export function serializeContainerForStandalonePrint(containerEl) {
  const clone = containerEl.cloneNode(true);

  const origCanvases = Array.from(containerEl.querySelectorAll('canvas'));
  const clonedCanvases = Array.from(clone.querySelectorAll('canvas'));
  for (let i = 0; i < origCanvases.length && i < clonedCanvases.length; i++) {
    const origCanvas = origCanvases[i];
    const clonedCanvas = clonedCanvases[i];
    try {
      const dataUrl = origCanvas.toDataURL('image/png');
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
      const converted = blobImageToDataUrl(origImgs[i]);
      if (converted) {
        clonedImgs[i].setAttribute('src', converted);
      }
    }
  }

  return clone;
}

/**
 * Builds complete self-contained HTML for Chrome's built-in Print Preview window.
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
  const inlineCss = `${collectDocumentCssText()}\n${extraCss || ''}`;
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
${serializedNode.outerHTML}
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
          setTimeout(triggerChromePrint, 180);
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
 * Checks whether Google Chrome is installed on this Windows workstation.
 * Returns { installed: false } cleanly outside Tauri desktop.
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
 * Dispatches rendered A4 container HTML straight into Chrome's native Print Preview window.
 * Returns { launched: true } on success or { launched: false, reason } so callers can
 * silently fall back to window.print().
 */
export async function tryLaunchChromePrint({
  title = 'DocMitra Print Job',
  containerEl,
  scopeClass = '',
  bodyClass = '',
  extraCss = ''
}) {
  const invoke = getTauriInvoke();
  if (!invoke || !containerEl) {
    return { launched: false, reason: 'Tauri runtime unavailable' };
  }

  try {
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
      reason: res?.reason || null
    };
  } catch (err) {
    return {
      launched: false,
      reason: err?.message || String(err)
    };
  }
}
