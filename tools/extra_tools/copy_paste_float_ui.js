/**
 * tools/extra_tools/copy_paste_float_ui.js
 * Lightweight Always-On-Top Floating Slim Dock Controller (5-7 visible items, live sync, Back to App)
 */

import {
  loadCopyPasteState,
  saveCopyPasteState,
  pushHistoryItem,
  filterHistoryItems,
  filterPresetItems,
  maskSensitiveText,
  getTauriInvokeFn,
  copyTextToSystemClipboard
} from './copy_paste_store.js';

class CopyPasteFloatController {
  constructor() {
    this.state = loadCopyPasteState();
    this.activeTab = this.state.floatTab || 'history';
    this.searchQuery = '';
    this.copiedFlashId = null;
    this.revealedIds = new Set();
  }

  init() {
    this._bindControls();
    this._setupSync();
    this.render();
  }

  _bindControls() {
    const btnBack = document.getElementById('btnFloatBackToApp');
    if (btnBack) {
      btnBack.addEventListener('click', async () => {
        const invoke = getTauriInvokeFn();
        if (invoke) {
          await invoke('restore_main_from_float_window').catch(() => {});
        }
      });
    }

    const tabHist = document.getElementById('btnFloatTabHistory');
    const tabPreset = document.getElementById('btnFloatTabPresets');
    if (tabHist) {
      tabHist.addEventListener('click', () => {
        this.activeTab = 'history';
        this.state = { ...this.state, floatTab: 'history' };
        saveCopyPasteState(this.state);
        this.render();
      });
    }
    if (tabPreset) {
      tabPreset.addEventListener('click', () => {
        this.activeTab = 'presets';
        this.state = { ...this.state, floatTab: 'presets' };
        saveCopyPasteState(this.state);
        this.render();
      });
    }

    const inputSearch = document.getElementById('inputFloatSearch');
    if (inputSearch) {
      inputSearch.addEventListener('input', (e) => {
        this.searchQuery = e.target.value || '';
        this.renderList();
      });
    }

    // Keyboard 1-7 quick copy when search is not focused
    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (!e.ctrlKey && !e.altKey && /^[1-7]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        const rows = this._getVisibleEntries();
        if (rows[idx]) {
          e.preventDefault();
          this._copyEntry(rows[idx].copyText, rows[idx].id);
        }
      }
    });
  }

  async _setupSync() {
    window.addEventListener('storage', (e) => {
      if (e.key === 'docmitra_copy_paste_state_v1') {
        this.state = loadCopyPasteState();
        this.render();
      }
    });

    const listen = window.__TAURI__?.event?.listen;
    if (typeof listen === 'function') {
      try {
        await listen('docmitra-clipboard-captured', (event) => {
          if (!this.state.autoCapture) return;
          const txt = event?.payload;
          if (!txt || !String(txt).trim()) return;
          const res = pushHistoryItem(this.state, String(txt));
          if (res.added) {
            this.state = res.state;
            saveCopyPasteState(this.state);
            this.render();
          }
        });
      } catch (_) {}
    }
  }

  async _copyEntry(text, id) {
    const ok = await copyTextToSystemClipboard(text);
    if (ok) {
      this.copiedFlashId = id;
      const statusEl = document.getElementById('floatCopyStatus');
      if (statusEl) statusEl.textContent = '✓ Copied! Paste anywhere (Ctrl+V)';
      this.renderList();
      setTimeout(() => {
        if (this.copiedFlashId === id) {
          this.copiedFlashId = null;
          if (statusEl) statusEl.textContent = 'Click any item to copy • Always on Top';
          this.renderList();
        }
      }, 950);
    }
  }

  _getVisibleEntries() {
    if (this.activeTab === 'presets') {
      const preset = this.state.presets.find(p => p.id === this.state.activePresetId) || this.state.presets[0];
      if (!preset) return [];
      return filterPresetItems(preset.items, this.searchQuery).map(it => ({
        id: it.id,
        title: it.title,
        copyText: it.value,
        isSensitive: it.isSensitive
      }));
    }
    return filterHistoryItems(this.state.history, this.searchQuery).map((h, i) => ({
      id: h.id,
      title: `#${i + 1}`,
      copyText: h.text,
      isSensitive: h.isSensitive,
      isHistory: true
    }));
  }

  render() {
    const tabHist = document.getElementById('btnFloatTabHistory');
    const tabPreset = document.getElementById('btnFloatTabPresets');
    const presetBar = document.getElementById('floatPresetPillsBar');

    if (tabHist && tabPreset) {
      const activeCls = 'flex-1 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer shadow-2xs';
      const idleCls = 'flex-1 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer';
      tabHist.className = this.activeTab === 'history' ? activeCls : idleCls;
      tabPreset.className = this.activeTab === 'presets' ? activeCls : idleCls;
    }

    if (presetBar) {
      presetBar.classList.toggle('hidden', this.activeTab !== 'presets');
      presetBar.innerHTML = '';
      if (this.activeTab === 'presets') {
        this.state.presets.forEach((p) => {
          const isSel = p.id === this.state.activePresetId;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = isSel
            ? 'px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10.5px] font-bold shrink-0 cursor-pointer'
            : 'px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold shrink-0 cursor-pointer';
          b.textContent = p.name;
          b.addEventListener('click', () => {
            this.state = { ...this.state, activePresetId: p.id };
            saveCopyPasteState(this.state);
            this.render();
          });
          presetBar.appendChild(b);
        });
      }
    }

    this.renderList();
  }

  renderList() {
    const listEl = document.getElementById('floatItemsList');
    if (!listEl) return;
    listEl.innerHTML = '';

    const entries = this._getVisibleEntries();
    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'p-4 text-center rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500';
      empty.textContent = this.activeTab === 'history'
        ? 'No clipboard history yet. Copy (Ctrl+C) anywhere to capture.'
        : 'No snippets in this preset yet.';
      listEl.appendChild(empty);
      return;
    }

    entries.forEach((entry, idx) => {
      const isCopied = this.copiedFlashId === entry.id;
      const isRevealed = this.revealedIds.has(entry.id);
      const shownValue = (entry.isSensitive && !isRevealed) ? maskSensitiveText(entry.copyText) : entry.copyText;

      const row = document.createElement('div');
      row.className = `cp-float-row rounded-xl border border-slate-200 bg-white px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer ${isCopied ? 'cp-item-copied' : ''}`;

      const left = document.createElement('div');
      left.className = 'min-w-0 flex-1';

      if (entry.isHistory) {
        left.innerHTML = `
          <div class="flex items-center gap-1.5">
            <span class="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold ${idx === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}">${entry.title}</span>
            <span class="text-[11.5px] font-medium text-slate-800 truncate"></span>
          </div>
        `;
        left.querySelector('span:last-child').textContent = shownValue;
      } else {
        const titleEl = document.createElement('div');
        titleEl.className = 'text-[11px] font-extrabold text-slate-900 truncate';
        titleEl.textContent = entry.title;
        const valEl = document.createElement('div');
        valEl.className = 'text-[11px] font-mono text-slate-600 truncate';
        valEl.textContent = shownValue;
        left.appendChild(titleEl);
        left.appendChild(valEl);
      }

      const right = document.createElement('div');
      right.className = 'flex items-center gap-1 shrink-0';

      if (entry.isSensitive) {
        const eyeBtn = document.createElement('button');
        eyeBtn.type = 'button';
        eyeBtn.className = 'w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer';
        eyeBtn.innerHTML = `<span class="material-symbols-outlined text-[13px]">${isRevealed ? 'visibility_off' : 'visibility'}</span>`;
        eyeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (isRevealed) this.revealedIds.delete(entry.id);
          else this.revealedIds.add(entry.id);
          this.renderList();
        });
        right.appendChild(eyeBtn);
      }

      const copyPill = document.createElement('span');
      copyPill.className = isCopied
        ? 'px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9.5px] font-bold'
        : 'px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9.5px] font-bold';
      copyPill.textContent = isCopied ? '✓' : 'Copy';
      right.appendChild(copyPill);

      row.appendChild(left);
      row.appendChild(right);
      row.addEventListener('click', () => this._copyEntry(entry.copyText, entry.id));
      listEl.appendChild(row);
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const ctrl = new CopyPasteFloatController();
  ctrl.init();
  window.copyPasteFloatUI = ctrl;
});
