/**
 * tools/extra_tools/extra_tools_ui.js
 * DocMitra Extra Tools UI Manager (Copy-Paste History, Presets & Always-On-Top Floating Dock)
 */

import { toast } from '../../shared/toast.js';
import { CredentialVaultController } from './vault_ui.js';
import {
  loadCopyPasteState,
  saveCopyPasteState,
  pushHistoryItem,
  removeHistoryItem,
  toggleHistorySensitive,
  clearHistory,
  createPreset,
  renamePreset,
  deletePreset,
  addPresetItem,
  deletePresetItem,
  togglePresetItemSensitive,
  pinHistoryItemToPreset,
  filterHistoryItems,
  filterPresetItems,
  maskSensitiveText,
  formatRelativeTime,
  getTauriInvokeFn,
  copyTextToSystemClipboard,
  readSystemClipboardText
} from './copy_paste_store.js';

export class ExtraToolsUIManager {
  constructor() {
    this.activeTool = 'copy_paste';
    this.state = loadCopyPasteState();
    this.searchQuery = '';
    this.revealedIds = new Set();
    this.copiedFlashId = null;
    this.presetPromptMode = null; // 'create' | 'rename' | null
    this.unlistenClipboard = null;
    this.vault = new CredentialVaultController();
  }

  init() {
    const view = document.getElementById('view-extra-tools');
    if (!view) return;

    this._bindSidebarTools();
    this._bindControls();
    this._bindHotkeys();
    this._setupClipboardListeners();
    this.vault.init();
    this.setTool('copy_paste');
    this.render();
    console.info('[DocMitra Extra Tools] Copy-Paste & Vault UI Manager initialized.');
  }

  setTool(tool) {
    this.activeTool = tool === 'credential_vault' ? 'credential_vault' : 'copy_paste';
    document.getElementById('extraToolPaneCopyPaste')?.classList.toggle('hidden', this.activeTool !== 'copy_paste');
    document.getElementById('extraToolPaneVault')?.classList.toggle('hidden', this.activeTool !== 'credential_vault');

    const modeBadge = document.getElementById('extraToolsFooterModeBadge');
    const hintEl = document.getElementById('extraToolsFooterHint');
    if (modeBadge && hintEl) {
      if (this.activeTool === 'credential_vault') {
        modeBadge.textContent = 'AES-256 + 2FA';
        hintEl.textContent = 'Smart Paste: Click Smart Paste then press Ctrl+V sequentially per field';
      } else {
        modeBadge.textContent = '1-Click Copy';
        hintEl.textContent = 'Click any card to copy • Ctrl+F Search • Keys 1–7 Quick Copy';
      }
    }

    const btns = document.querySelectorAll('#view-extra-tools .tool-ribbon-btn');
    btns.forEach(b => {
      const isMatch = b.getAttribute('data-extra-tool') === this.activeTool;
      b.classList.remove('active-tool-card', 'bg-blue-600', 'text-white', 'font-semibold', 'shadow-md', 'ring-2', 'ring-blue-500/45', 'text-on-surface-variant', 'hover:bg-surface-container-low', 'hover:text-on-surface');
      b.querySelector('.active-tool-badge')?.remove();
      if (isMatch) {
        b.classList.add('active-tool-card', 'bg-blue-600', 'text-white', 'font-semibold', 'shadow-md', 'ring-2', 'ring-blue-500/45');
        const badge = document.createElement('span');
        badge.className = 'active-tool-badge bg-emerald-500 text-white border border-emerald-300/80 text-[10px] font-mono-code px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wider shadow-sm inline-flex items-center gap-1.5 shrink-0';
        badge.innerHTML = `
          <span class="relative flex h-2 w-2">
            <span class="animate-beacon-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-90"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
          </span>
          <span>ACTIVE</span>
        `;
        b.appendChild(badge);
      } else {
        b.classList.add('text-on-surface-variant', 'hover:bg-surface-container-low', 'hover:text-on-surface');
      }
    });

    if (this.activeTool === 'credential_vault') {
      this.vault.render();
    }
  }

  _persistAndRender() {
    saveCopyPasteState(this.state);
    this.render();
  }

  _bindSidebarTools() {
    const btns = document.querySelectorAll('#view-extra-tools .tool-ribbon-btn');
    btns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const tool = btn.getAttribute('data-extra-tool') || 'copy_paste';
        this.setTool(tool);
      });
    });
  }

  _bindControls() {
    const btnAutoCap = document.getElementById('btnToggleAutoCapture');
    if (btnAutoCap) {
      btnAutoCap.addEventListener('click', () => {
        this.state = { ...this.state, autoCapture: !this.state.autoCapture };
        this._persistAndRender();
        toast.show(
          this.state.autoCapture ? 'Auto-Capture Enabled' : 'Auto-Capture Paused',
          this.state.autoCapture ? 'Copied items will automatically appear in History.' : 'Background clipboard capture paused.',
          'info'
        );
      });
    }

    const inputSearch = document.getElementById('inputCpSearch');
    const btnClearSearch = document.getElementById('btnClearCpSearch');
    if (inputSearch) {
      inputSearch.addEventListener('input', (e) => {
        this.searchQuery = e.target.value || '';
        if (btnClearSearch) btnClearSearch.classList.toggle('hidden', !this.searchQuery);
        this.renderLists();
      });
    }
    if (btnClearSearch) {
      btnClearSearch.addEventListener('click', () => {
        this.searchQuery = '';
        if (inputSearch) inputSearch.value = '';
        btnClearSearch.classList.add('hidden');
        this.renderLists();
      });
    }

    const btnClearHist = document.getElementById('btnClearCpHistory');
    if (btnClearHist) {
      btnClearHist.addEventListener('click', () => {
        if (this.state.history.length === 0) {
          toast.show('History Empty', 'No captured items to clear.', 'info');
          return;
        }
        const count = this.state.history.length;
        this.state = clearHistory(this.state);
        this._persistAndRender();
        toast.show('History Cleared', `Cleared ${count} item(s). Saved presets kept intact.`, 'info');
      });
    }

    const btnSyncNow = document.getElementById('btnCaptureClipboardNow');
    if (btnSyncNow) {
      btnSyncNow.addEventListener('click', async () => {
        const text = await readSystemClipboardText();
        if (text && text.trim()) {
          const res = pushHistoryItem(this.state, text);
          if (res.added) {
            this.state = res.state;
            this._persistAndRender();
            toast.show('Clipboard Synced', 'Current clipboard text added to Position #1.', 'success');
          }
        } else {
          toast.show('Clipboard Empty', 'No text found in Windows clipboard.', 'warning');
        }
      });
    }

    const formQuickAdd = document.getElementById('formQuickAddHistory');
    const inputQuickAdd = document.getElementById('inputQuickAddHistory');
    if (formQuickAdd && inputQuickAdd) {
      formQuickAdd.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = inputQuickAdd.value;
        if (!val || !val.trim()) return;
        const res = pushHistoryItem(this.state, val.trim());
        if (res.added) {
          this.state = res.state;
          inputQuickAdd.value = '';
          this._persistAndRender();
          toast.show('Added to History', 'Item queued at Position #1.', 'success');
        }
      });
    }

    // Preset Prompt (Create / Rename)
    const btnNewPreset = document.getElementById('btnAddNewPreset');
    const btnRenamePreset = document.getElementById('btnRenameActivePreset');
    const btnDeletePreset = document.getElementById('btnDeleteActivePreset');
    const formPrompt = document.getElementById('formPresetNamePrompt');
    const inputPrompt = document.getElementById('inputPresetNamePrompt');
    const btnCancelPrompt = document.getElementById('btnCancelPresetPrompt');

    const openPresetPrompt = (mode, initialVal = '') => {
      this.presetPromptMode = mode;
      if (formPrompt) formPrompt.classList.remove('hidden');
      if (inputPrompt) {
        inputPrompt.value = initialVal;
        inputPrompt.focus();
        inputPrompt.select();
      }
    };

    const closePresetPrompt = () => {
      this.presetPromptMode = null;
      if (formPrompt) formPrompt.classList.add('hidden');
      if (inputPrompt) inputPrompt.value = '';
    };

    if (btnNewPreset) btnNewPreset.addEventListener('click', () => openPresetPrompt('create', ''));
    if (btnRenamePreset) {
      btnRenamePreset.addEventListener('click', () => {
        const active = this.getActivePreset();
        if (active) openPresetPrompt('rename', active.name);
      });
    }
    if (btnCancelPrompt) btnCancelPrompt.addEventListener('click', closePresetPrompt);
    if (formPrompt && inputPrompt) {
      formPrompt.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = inputPrompt.value.trim();
        if (!name) return;
        if (this.presetPromptMode === 'create') {
          const res = createPreset(this.state, name);
          this.state = res.state;
          toast.show(res.existed ? 'Preset Selected' : 'Preset Created', `"${name}" is active.`, 'success');
        } else if (this.presetPromptMode === 'rename') {
          this.state = renamePreset(this.state, this.state.activePresetId, name);
          toast.show('Preset Renamed', `Renamed to "${name}".`, 'success');
        }
        closePresetPrompt();
        this._persistAndRender();
      });
    }

    if (btnDeletePreset) {
      btnDeletePreset.addEventListener('click', () => {
        const active = this.getActivePreset();
        if (!active) return;
        this.state = deletePreset(this.state, active.id);
        this._persistAndRender();
        toast.show('Preset Updated', `Removed "${active.name}".`, 'info');
      });
    }

    // Add Snippet Form
    const formAddSnippet = document.getElementById('formAddPresetSnippet');
    const inputSnipTitle = document.getElementById('inputSnippetTitle');
    const inputSnipVal = document.getElementById('inputSnippetValue');
    const chkSnipSens = document.getElementById('chkSnippetSensitive');
    if (formAddSnippet && inputSnipVal) {
      formAddSnippet.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = inputSnipVal.value;
        if (!val || !val.trim()) {
          toast.show('Copy Text Required', 'Enter text to save in this preset.', 'warning');
          inputSnipVal.focus();
          return;
        }
        const res = addPresetItem(this.state, this.state.activePresetId, {
          title: inputSnipTitle?.value || '',
          value: val,
          isSensitive: Boolean(chkSnipSens?.checked)
        });
        if (res.item) {
          this.state = res.state;
          if (inputSnipTitle) inputSnipTitle.value = '';
          inputSnipVal.value = '';
          if (chkSnipSens) chkSnipSens.checked = false;
          this._persistAndRender();
          toast.show('Snippet Saved', `Added "${res.item.title}" to preset.`, 'success');
        }
      });
    }

    // Float Top-On-Screen buttons (Top header + Bottom footer)
    document.getElementById('btnLaunchCopyPasteFloat')?.addEventListener('click', () => this.openFloatingDock('history'));
    document.getElementById('btnFooterFloatDock')?.addEventListener('click', () => {
      this.openFloatingDock(this.activeTool === 'credential_vault' ? 'vault' : 'history');
    });
  }

  _bindHotkeys() {
    window.addEventListener('keydown', (e) => {
      const view = document.getElementById('view-extra-tools');
      if (!view || view.classList.contains('hidden')) return;

      const tag = (document.activeElement?.tagName || '').toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea';

      if (e.ctrlKey && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        const s = document.getElementById(this.activeTool === 'credential_vault' ? 'inputVaultSearch' : 'inputCpSearch');
        if (s) { s.focus(); s.select(); }
        return;
      }

      if (this.activeTool === 'copy_paste' && !isTyping && !e.ctrlKey && !e.altKey && !e.metaKey && /^[1-7]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        const visibleHist = filterHistoryItems(this.state.history, this.searchQuery);
        if (visibleHist[idx]) {
          e.preventDefault();
          this.handleCopyItem(visibleHist[idx].text, visibleHist[idx].id);
        }
      }
    });
  }

  async _setupClipboardListeners() {
    // Sync across main window and floating dock via storage event
    window.addEventListener('storage', (e) => {
      if (e.key === 'docmitra_copy_paste_state_v1') {
        this.state = loadCopyPasteState();
        this.render();
      }
    });

    // Listen to native Rust background Windows clipboard capture events
    const listen = window.__TAURI__?.event?.listen;
    if (typeof listen === 'function') {
      try {
        this.unlistenClipboard = await listen('docmitra-clipboard-captured', (event) => {
          if (!this.state.autoCapture) return;
          const text = event?.payload;
          if (!text || !String(text).trim()) return;
          const res = pushHistoryItem(this.state, String(text));
          if (res.added) {
            this.state = res.state;
            this._persistAndRender();
          }
        });
      } catch (err) {
        console.warn('[ExtraTools] Tauri event listen unavailable:', err);
      }
    }
  }

  async openFloatingDock(preferredTab = null) {
    const nextState = preferredTab ? { ...this.state, floatTab: preferredTab } : this.state;
    this.state = nextState;
    saveCopyPasteState(this.state);
    await this.vault._syncSessionSnapshotToRust();
    const invoke = getTauriInvokeFn();
    if (invoke) {
      try {
        await invoke('open_copy_paste_float_window');
        toast.show('Floating Dock Active', 'DocMitra minimized while Copy-Paste stays on top.', 'info');
        return;
      } catch (err) {
        console.warn('[ExtraTools] Floating window open error:', err);
        toast.show('Floating Dock Error', String(err), 'error');
        return;
      }
    }
    toast.show('Desktop Feature', 'Always-on-top Floating Dock runs inside the DocMitra desktop app.', 'info');
  }

  async handleCopyItem(text, itemId) {
    const ok = await copyTextToSystemClipboard(text);
    if (ok) {
      this.copiedFlashId = itemId;
      this.renderLists();
      setTimeout(() => {
        if (this.copiedFlashId === itemId) {
          this.copiedFlashId = null;
          this.renderLists();
        }
      }, 900);
      toast.show('Copied to Clipboard!', 'Ready to paste (Ctrl+V).', 'success');
    } else {
      toast.show('Copy Failed', 'Could not write to clipboard.', 'error');
    }
  }

  getActivePreset() {
    return this.state.presets.find(p => p.id === this.state.activePresetId) || this.state.presets[0] || null;
  }

  render() {
    const activePreset = this.getActivePreset();
    const totalPresetItems = this.state.presets.reduce((acc, p) => acc + p.items.length, 0);

    const histCountEl = document.getElementById('cpHistoryCount');
    if (histCountEl) histCountEl.textContent = String(this.state.history.length);

    const presetCountEl = document.getElementById('cpPresetItemsCount');
    if (presetCountEl) presetCountEl.textContent = String(totalPresetItems);

    const btnAuto = document.getElementById('btnToggleAutoCapture');
    const dotAuto = document.getElementById('dotAutoCapture');
    const labelAuto = document.getElementById('labelAutoCapture');
    if (btnAuto && dotAuto && labelAuto) {
      if (this.state.autoCapture) {
        btnAuto.className = 'flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-300/80 text-emerald-800 text-[11px] font-bold cursor-pointer transition-all hover:bg-emerald-100/70';
        dotAuto.className = 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse';
        labelAuto.textContent = 'Auto-Capture: ON';
      } else {
        btnAuto.className = 'flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-300 text-slate-600 text-[11px] font-bold cursor-pointer transition-all hover:bg-slate-200/70';
        dotAuto.className = 'w-2 h-2 rounded-full bg-slate-400';
        labelAuto.textContent = 'Auto-Capture: PAUSED';
      }
    }

    // Render Preset Tabs
    const tabsStrip = document.getElementById('cpPresetTabsStrip');
    if (tabsStrip) {
      tabsStrip.innerHTML = '';
      this.state.presets.forEach((preset) => {
        const isActive = activePreset && preset.id === activePreset.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isActive
          ? 'px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-all'
          : 'px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition-all';
        btn.innerHTML = `<span></span><span class="px-1.5 py-0.2 rounded text-[10px] font-mono ${isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-600'}">${preset.items.length}</span>`;
        btn.firstElementChild.textContent = preset.name;
        btn.addEventListener('click', () => {
          this.state = { ...this.state, activePresetId: preset.id };
          this._persistAndRender();
        });
        tabsStrip.appendChild(btn);
      });
    }

    this.renderLists();
  }

  renderLists() {
    this._renderHistoryList();
    this._renderPresetSnippetsList();
  }

  _renderHistoryList() {
    const container = document.getElementById('cpHistoryList');
    if (!container) return;
    container.innerHTML = '';

    const items = filterHistoryItems(this.state.history, this.searchQuery);
    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'p-6 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 flex flex-col items-center gap-1.5';
      empty.innerHTML = `
        <span class="material-symbols-outlined text-[32px] text-slate-400">content_paste</span>
        <div class="text-xs font-bold text-slate-700">${this.searchQuery ? 'No matching history items' : 'Clipboard History is Empty'}</div>
        <div class="text-[11px] text-slate-500">Copy anything (Ctrl+C) in Chrome, PDFs, or Excel and it will appear here automatically.</div>
      `;
      container.appendChild(empty);
      return;
    }

    const activePreset = this.getActivePreset();

    items.forEach((item, idx) => {
      const isCopied = this.copiedFlashId === item.id;
      const isRevealed = this.revealedIds.has(item.id);
      const displayVal = (item.isSensitive && !isRevealed) ? maskSensitiveText(item.text) : item.text;

      const row = document.createElement('div');
      row.className = `cp-item-card group rounded-xl border border-slate-200 bg-white p-2.5 flex items-start justify-between gap-2 cursor-pointer ${isCopied ? 'cp-item-copied' : ''}`;
      row.setAttribute('data-history-id', item.id);

      const left = document.createElement('div');
      left.className = 'min-w-0 flex-1';

      const meta = document.createElement('div');
      meta.className = 'flex items-center gap-1.5 mb-1';
      meta.innerHTML = `
        <span class="px-1.5 py-0.2 rounded text-[10px] font-mono font-extrabold ${idx === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}">#${idx + 1}</span>
        <span class="text-[10px] font-mono text-slate-400">${formatRelativeTime(item.copiedAt)}</span>
        ${isCopied ? '<span class="px-1.5 py-0.2 rounded bg-emerald-600 text-white text-[9.5px] font-bold">✓ Copied!</span>' : ''}
      `;

      const txt = document.createElement('div');
      txt.className = 'text-xs font-medium text-slate-800 break-words line-clamp-2 font-sans';
      txt.textContent = displayVal;

      left.appendChild(meta);
      left.appendChild(txt);

      const actions = document.createElement('div');
      actions.className = 'flex items-center gap-1 shrink-0';

      // Pin to Active Preset
      const btnPin = document.createElement('button');
      btnPin.type = 'button';
      btnPin.className = 'w-7 h-7 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 flex items-center justify-center cursor-pointer transition-colors';
      btnPin.title = activePreset ? `Pin to "${activePreset.name}"` : 'Pin to Preset';
      btnPin.innerHTML = '<span class="material-symbols-outlined text-[15px]">push_pin</span>';
      btnPin.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePreset) return;
        const res = pinHistoryItemToPreset(this.state, item.id, activePreset.id);
        if (res.item) {
          this.state = res.state;
          this._persistAndRender();
          toast.show('Pinned to Preset', `Saved to "${activePreset.name}".`, 'success');
        }
      });

      // Sensitive Eye Toggle
      const btnMask = document.createElement('button');
      btnMask.type = 'button';
      btnMask.className = 'w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors';
      btnMask.title = item.isSensitive ? (isRevealed ? 'Hide value' : 'Reveal value') : 'Mask as password';
      btnMask.innerHTML = `<span class="material-symbols-outlined text-[15px]">${item.isSensitive && !isRevealed ? 'visibility' : 'visibility_off'}</span>`;
      btnMask.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!item.isSensitive) {
          this.state = toggleHistorySensitive(this.state, item.id);
          this.revealedIds.delete(item.id);
        } else if (isRevealed) {
          this.revealedIds.delete(item.id);
        } else {
          this.revealedIds.add(item.id);
        }
        this._persistAndRender();
      });

      // Delete Item
      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors';
      btnDel.title = 'Delete from history';
      btnDel.innerHTML = '<span class="material-symbols-outlined text-[15px]">close</span>';
      btnDel.addEventListener('click', (e) => {
        e.stopPropagation();
        this.state = removeHistoryItem(this.state, item.id);
        this._persistAndRender();
      });

      actions.appendChild(btnPin);
      actions.appendChild(btnMask);
      actions.appendChild(btnDel);

      row.appendChild(left);
      row.appendChild(actions);
      row.addEventListener('click', () => this.handleCopyItem(item.text, item.id));
      container.appendChild(row);
    });
  }

  _renderPresetSnippetsList() {
    const container = document.getElementById('cpPresetSnippetsList');
    if (!container) return;
    container.innerHTML = '';

    const activePreset = this.getActivePreset();
    if (!activePreset) return;

    const items = filterPresetItems(activePreset.items, this.searchQuery);
    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'p-6 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 flex flex-col items-center gap-1.5';
      empty.innerHTML = `
        <span class="material-symbols-outlined text-[32px] text-indigo-400">bookmarks</span>
        <div class="text-xs font-bold text-slate-700">${this.searchQuery ? 'No matching snippets' : `No Snippets in "${activePreset.name}"`}</div>
        <div class="text-[11px] text-slate-500">Add Title + Copy Text above, or click Pin (📌) on any Clipboard History item.</div>
      `;
      container.appendChild(empty);
      return;
    }

    items.forEach((snip) => {
      const isCopied = this.copiedFlashId === snip.id;
      const isRevealed = this.revealedIds.has(snip.id);
      const displayVal = (snip.isSensitive && !isRevealed) ? maskSensitiveText(snip.value) : snip.value;

      const card = document.createElement('div');
      card.className = `cp-item-card group rounded-xl border border-slate-200 bg-white p-2.5 flex items-center justify-between gap-2.5 cursor-pointer ${isCopied ? 'cp-item-copied' : ''}`;
      card.setAttribute('data-snippet-id', snip.id);

      const left = document.createElement('div');
      left.className = 'min-w-0 flex-1';

      const titleRow = document.createElement('div');
      titleRow.className = 'flex items-center gap-1.5 mb-0.5';
      const titleEl = document.createElement('span');
      titleEl.className = 'text-xs font-extrabold text-slate-900 truncate';
      titleEl.textContent = snip.title;
      titleRow.appendChild(titleEl);

      if (snip.isSensitive) {
        const lockPill = document.createElement('span');
        lockPill.className = 'px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[9.5px] font-bold font-mono';
        lockPill.textContent = 'MASKED';
        titleRow.appendChild(lockPill);
      }

      if (isCopied) {
        const badge = document.createElement('span');
        badge.className = 'px-1.5 py-0.2 rounded bg-emerald-600 text-white text-[9.5px] font-bold';
        badge.textContent = '✓ Copied!';
        titleRow.appendChild(badge);
      }

      const valEl = document.createElement('div');
      valEl.className = 'text-[11.5px] font-mono text-slate-600 truncate';
      valEl.textContent = displayVal;

      left.appendChild(titleRow);
      left.appendChild(valEl);

      const actions = document.createElement('div');
      actions.className = 'flex items-center gap-1 shrink-0';

      const btnEye = document.createElement('button');
      btnEye.type = 'button';
      btnEye.className = 'w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors';
      btnEye.title = snip.isSensitive ? (isRevealed ? 'Hide value' : 'Reveal value') : 'Toggle password mask';
      btnEye.innerHTML = `<span class="material-symbols-outlined text-[15px]">${snip.isSensitive && !isRevealed ? 'visibility' : 'visibility_off'}</span>`;
      btnEye.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!snip.isSensitive) {
          this.state = togglePresetItemSensitive(this.state, activePreset.id, snip.id);
          this.revealedIds.delete(snip.id);
        } else if (isRevealed) {
          this.revealedIds.delete(snip.id);
        } else {
          this.revealedIds.add(snip.id);
        }
        this._persistAndRender();
      });

      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors';
      btnDel.title = 'Delete snippet';
      btnDel.innerHTML = '<span class="material-symbols-outlined text-[15px]">delete</span>';
      btnDel.addEventListener('click', (e) => {
        e.stopPropagation();
        this.state = deletePresetItem(this.state, activePreset.id, snip.id);
        this._persistAndRender();
      });

      actions.appendChild(btnEye);
      actions.appendChild(btnDel);

      card.appendChild(left);
      card.appendChild(actions);
      card.addEventListener('click', () => this.handleCopyItem(snip.value, snip.id));
      container.appendChild(card);
    });
  }
}

export function initExtraToolsUI() {
  const manager = new ExtraToolsUIManager();
  manager.init();
  if (typeof window !== 'undefined') {
    window.extraToolsUI = manager;
  }
  return manager;
}
