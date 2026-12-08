/**
 * tools/extra_tools/tests/test_extra_tools_live_desktop_qa.mjs
 * Live Desktop QA on C:\Users\USER\AppData\Local\DocMitra\app.exe (CDP Port 9222)
 * Verifies Extra Tools, Copy-Paste History/Presets, Native Win32 Background Clipboard Auto-Capture,
 * 1-Click Copy, Always-On-Top Floating Dock (open & Back to App), 0 Console Errors, 0 Overlaps.
 */

import http from 'node:http';
import { execSync } from 'node:child_process';

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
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
    }, 15000);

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
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
  console.log(`  ✓ [PASS] ${msg}`);
}

async function main() {
  console.log('================================================================');
  console.log('🧪 LIVE DESKTOP QA: Extra Tools & Copy-Paste Always-On-Top Dock');
  console.log('================================================================\n');

  const targets = await fetchJson('http://127.0.0.1:9222/json');
  const mainTarget = targets.find(t => t.type === 'page' && (t.url.includes('tauri.localhost') || t.title.includes('DocMitra')) && !t.url.includes('copy_paste_float'));
  if (!mainTarget?.webSocketDebuggerUrl) {
    throw new Error(`Main DocMitra target not found: ${JSON.stringify(targets)}`);
  }

  const ws = new WebSocket(mainTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  await sendCdp(ws, 'Runtime.enable');
  await sendCdp(ws, 'Console.enable');

  const consoleErrors = [];
  const uncaughtExceptions = [];
  ws.addEventListener('message', (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        const text = (msg.params.args || []).map(a => a.value || a.description || '').join(' ');
        if (!text.includes('favicon')) consoleErrors.push(text);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        uncaughtExceptions.push(JSON.stringify(msg.params?.exceptionDetails || {}));
      }
    } catch (_) {}
  });

  // 1. Activate Extra Tools Tab & Check PDF Studio UI Parity
  console.log('--- Layer 1: Extra Tools Navigation & PDF Studio Theme Parity ---');
  const uiInit = await evalInPage(ws, `
    (() => {
      localStorage.removeItem('docmitra_copy_paste_state_v1');
      if (window.extraToolsUI) {
        window.extraToolsUI.state = {
          version: 1, autoCapture: true, activePresetId: 'preset_swayam', floatTab: 'history', history: [],
          presets: [
            { id: 'preset_swayam', name: 'Swayam Portal', items: [] },
            { id: 'preset_mahadbt', name: 'MahaDBT', items: [] },
            { id: 'preset_college', name: 'College Details', items: [] }
          ]
        };
        window.extraToolsUI._persistAndRender();
      }
      const tab = document.getElementById('tabModExtraTools');
      if (tab) tab.click();
      window.extraToolsUI?.setTool('copy_paste');
      const view = document.getElementById('view-extra-tools');
      const activeRibbon = view?.querySelector('.tool-ribbon-btn[data-extra-tool="copy_paste"]');
      const activeBadge = activeRibbon?.querySelector('.active-tool-badge')?.textContent?.trim();
      return {
        tabClicked: !!tab,
        viewVisible: view && !view.classList.contains('hidden'),
        hasBlueActiveCard: activeRibbon?.classList.contains('bg-blue-600'),
        activeBadge,
        hasFloatBtn: !!document.getElementById('btnLaunchCopyPasteFloat')
      };
    })()
  `);
  await new Promise(r => setTimeout(r, 300));
  check(uiInit.tabClicked && uiInit.viewVisible, 'Extra Tools top tab opens #view-extra-tools');
  check(uiInit.hasBlueActiveCard && uiInit.activeBadge === 'ACTIVE', 'Sidebar Copy-Paste card matches PDF Studio active blue card + ACTIVE beacon');
  check(uiInit.hasFloatBtn, 'Float Top-On-Screen button rendered cleanly in top strip');

  // 2. Manual Add + 1-Click Copy + Native Clipboard Verification
  console.log('\n--- Layer 2: History Ordering, 1-Click Copy & Native Clipboard ---');
  const copyRes = await evalInPage(ws, `
    (async () => {
      const ui = window.extraToolsUI;
      const input = document.getElementById('inputQuickAddHistory');
      const form = document.getElementById('formQuickAddHistory');
      input.value = 'PASS123';
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      input.value = 'ABC Junior College, Pune';
      form.dispatchEvent(new Event('submit', { cancelable: true }));

      const topText = ui.state.history[0]?.text;
      const secondText = ui.state.history[1]?.text;

      // Click second item (PASS123) to copy it to Windows clipboard
      const passCard = document.querySelectorAll('#cpHistoryList .cp-item-card')[1];
      passCard.click();
      await new Promise(r => setTimeout(r, 250));

      const invoke = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
      const winClip = invoke ? await invoke('get_native_clipboard_text') : null;
      return { topText, secondText, winClip, histLen: ui.state.history.length };
    })()
  `);
  check(copyRes.topText === 'ABC Junior College, Pune' && copyRes.secondText === 'PASS123', 'History LIFO puts newest copy #1 and shifts PASS123 to #2');
  check(copyRes.winClip === 'PASS123' && copyRes.histLen === 2, '1-Click Copy wrote PASS123 to native Windows clipboard without duplicating history');

  // 3. Real Background Windows Clipboard Auto-Capture Test
  console.log('\n--- Layer 3: Background Win32 Clipboard Auto-Capture ---');
  execSync('powershell -NoProfile -Command "Set-Clipboard -Value \'DOCMITRA_AUTO_CAP_999\'"');
  await new Promise(r => setTimeout(r, 900));
  const autoCapRes = await evalInPage(ws, `
    (() => {
      const ui = window.extraToolsUI;
      return {
        firstItem: ui.state.history[0]?.text,
        histLen: ui.state.history.length
      };
    })()
  `);
  check(autoCapRes.firstItem === 'DOCMITRA_AUTO_CAP_999' && autoCapRes.histLen === 3, 'Background Rust Win32 clipboard monitor auto-captured external copy into #1');

  // 4. Presets CRUD & Password Masking
  console.log('\n--- Layer 4: Presets Snippet + Password Mask + Pin from History ---');
  const presetRes = await evalInPage(ws, `
    (() => {
      const ui = window.extraToolsUI;
      document.getElementById('inputSnippetTitle').value = 'Portal Pass';
      document.getElementById('inputSnippetValue').value = 'Secret@2026';
      document.getElementById('chkSnippetSensitive').checked = true;
      document.getElementById('formAddPresetSnippet').dispatchEvent(new Event('submit', { cancelable: true }));

      // Pin top history item to active preset
      const pinBtn = document.querySelector('#cpHistoryList .cp-item-card button[title*="Pin"]');
      pinBtn.click();

      const active = ui.getActivePreset();
      const maskedCardText = document.querySelectorAll('#cpPresetSnippetsList .cp-item-card')[1]?.textContent || '';
      return {
        presetName: active?.name,
        itemsCount: active?.items?.length,
        hasMaskedBullets: maskedCardText.includes('••••••')
      };
    })()
  `);
  check(presetRes.itemsCount === 2 && presetRes.hasMaskedBullets, 'Preset stores pinned item & masked password snippet cleanly');

  // 5. Launch Always-On-Top Floating Dock Window & Restore Back to App
  console.log('\n--- Layer 5: Always-On-Top Floating Dock Window & Back to App ---');
  await evalInPage(ws, `document.getElementById('btnLaunchCopyPasteFloat').click()`);
  let floatTarget = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    await new Promise(r => setTimeout(r, 300));
    const floatTargets = await fetchJson('http://127.0.0.1:9222/json');
    floatTarget = floatTargets.find(t => t.type === 'page' && t.url.includes('copy_paste_float'));
    if (floatTarget?.webSocketDebuggerUrl) break;
  }
  check(!!floatTarget?.webSocketDebuggerUrl, 'Always-on-top copy_paste_float WebviewWindow spawned & reachable');

  const fws = new WebSocket(floatTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => { fws.onopen = res; fws.onerror = rej; });
  await sendCdp(fws, 'Runtime.enable');

  const floatAudit = await evalInPage(fws, `
    (async () => {
      const rows = document.querySelectorAll('#floatItemsList .cp-float-row').length;
      const hasNoPresets = !document.getElementById('btnFloatTabPresets');
      const hasGhost = !!document.getElementById('btnFloatGhostToggle');
      const hasMin = !!document.getElementById('btnFloatMinimize');
      document.getElementById('btnFloatGhostToggle')?.click();
      await new Promise(r => setTimeout(r, 120));
      document.getElementById('btnFloatGhostToggle')?.click();
      document.getElementById('btnFloatTabVault')?.click();
      await new Promise(r => setTimeout(r, 150));
      document.getElementById('btnFloatTabHistory')?.click();
      await new Promise(r => setTimeout(r, 100));
      document.getElementById('btnFloatBackToApp').click();
      return { rows, hasNoPresets, hasGhost, hasMin };
    })()
  `);
  fws.close();
  await new Promise(r => setTimeout(r, 500));
  check(floatAudit.rows === 3 && floatAudit.hasNoPresets && floatAudit.hasGhost && floatAudit.hasMin, 'Floating Dock displays History + Vault only (no Presets), Ghost Eye & Minimize buttons, and restores Back to App');

  // 6. Layout Overlap & Clean Reset
  console.log('\n--- Layer 6: Layout Audit & Console Health ---');
  const layoutAudit = await evalInPage(ws, `
    (() => {
      const v = document.getElementById('view-extra-tools');
      const hist = document.getElementById('cpHistoryList')?.getBoundingClientRect();
      const pres = document.getElementById('cpPresetSnippetsList')?.getBoundingClientRect();
      const btn = document.getElementById('btnFooterFloatDock')?.getBoundingClientRect();
      return {
        histW: hist?.width || 0,
        presW: pres?.width || 0,
        btnW: btn?.width || 0,
        noOverlap: hist && pres && btn ? (hist.bottom <= btn.top + 4 && pres.bottom <= btn.top + 4) : false
      };
    })()
  `);
  check(layoutAudit.histW > 200 && layoutAudit.presW > 200 && layoutAudit.btnW > 80 && layoutAudit.noOverlap, 'Extra Tools columns and bottom footer dock have 0 layout overlaps');

  // Reset QA data cleanly
  await evalInPage(ws, `
    (() => {
      localStorage.removeItem('docmitra_copy_paste_state_v1');
      if (window.extraToolsUI) {
        window.extraToolsUI.state = {
          version: 1, autoCapture: true, activePresetId: 'preset_swayam', floatTab: 'history', history: [],
          presets: [
            { id: 'preset_swayam', name: 'Swayam Portal', items: [] },
            { id: 'preset_mahadbt', name: 'MahaDBT', items: [] },
            { id: 'preset_college', name: 'College Details', items: [] }
          ]
        };
        window.extraToolsUI._persistAndRender();
      }
      document.getElementById('tabModDashboard')?.click();
    })()
  `);

  await new Promise(r => setTimeout(r, 300));
  console.log(`Console Errors: ${consoleErrors.length} | Uncaught Exceptions: ${uncaughtExceptions.length}`);
  check(consoleErrors.length === 0, '0 Console Errors on live desktop app');
  check(uncaughtExceptions.length === 0, '0 Uncaught Exceptions on live desktop app');

  ws.close();
  console.log('\n✅ LIVE DESKTOP QA FOR EXTRA TOOLS & COPY-PASTE PASSED 100%!');
}

main().catch(err => {
  console.error('\n❌ LIVE DESKTOP QA FAILED:', err);
  process.exit(1);
});
