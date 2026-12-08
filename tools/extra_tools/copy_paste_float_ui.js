/**
 * tools/extra_tools/copy_paste_float_ui.js
 * Always-On-Top Floating Slim Dock Controller (History, Presets, Unlocked Vault & Smart Ctrl+V Stepper)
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
import {
  flattenAndFilterVaultRecords,
  buildPasteSequenceSteps
} from './vault_store.js';

class CopyPasteFloatController {
  constructor() {
    this.state = loadCopyPasteState();
    this.activeTab = this.state.floatTab || 'history';
    this.searchQuery = '';
    this.copiedFlashId = null;
    this.revealedIds = new Set();
    this.vaultSnapshot = null;
    this.vaultPortalFilter = 'all';
    this.pasteStatus = null;
  }

  async init() {
    this._bindControls();
    await this._setupSync();
    await this._refreshVaultSnapshot();
    this.render();
  }

  _bindControls() {
    document.getElementById('btnFloatBackToApp')?.addEventListener('click', async () => {
      const invoke = getTauriInvokeFn();
      if (invoke) await invoke('restore_main_from_float_window').catch(() => {});
    });

    const switchTab = (tab) => {
      this.activeTab = tab;
      this.state = { ...this.state, floatTab: tab };
      saveCopyPasteState(this.state);
      this.render();
    };

    document.getElementById('btnFloatTabHistory')?.addEventListener('click', () => switchTab('history'));
    document.getElementById('btnFloatTabPresets')?.addEventListener('click', () => switchTab('presets'));
    document.getElementById('btnFloatTabVault')?.addEventListener('click', async () => {
      await this._refreshVaultSnapshot();
      switchTab('vault');
    });

    document.getElementById('inputFloatSearch')?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value || '';
      this.renderList();
    });

    document.getElementById('btnFloatSmartNext')?.addEventListener('click', async () => {
      const invoke = getTauriInvokeFn();
      if (invoke) await invoke('advance_smart_paste_sequence').catch(() => {});
    });

    document.getElementById('btnFloatSmartCancel')?.addEventListener('click', async () => {
      const invoke = getTauriInvokeFn();
      if (invoke) await invoke('cancel_smart_paste_sequence').catch(() => {});
      this.pasteStatus = null;
      this._renderSmartBanner();
    });

    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (this.activeTab !== 'vault' && !e.ctrlKey && !e.altKey && /^[1-7]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        const rows = this._getVisibleEntries();
        if (rows[idx]) {
          e.preventDefault();
          this._copyEntry(rows[idx].copyText, rows[idx].id);
        }
      }
    });
  }

  async _refreshVaultSnapshot() {
    const invoke = getTauriInvokeFn();
    if (!invoke) return;
    try {
      const raw = await invoke('get_session_vault_snapshot');
      this.vaultSnapshot = raw ? JSON.parse(raw) : null;
      const st = await invoke('get_smart_paste_status').catch(() => null);
      this.pasteStatus = st;
    } catch (_) {
      this.vaultSnapshot = null;
    }
  }

  async _setupSync() {
    window.addEventListener('storage', (e) => {
      if (e.key === 'docmitra_copy_paste_state_v1') {
        this.state = loadCopyPasteState();
        this.activeTab = this.state.floatTab || this.activeTab;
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
        await listen('docmitra-vault-sync', async () => {
          await this._refreshVaultSnapshot();
          this.render();
        });
        await listen('docmitra-paste-step-changed', (event) => {
          this.pasteStatus = event?.payload || null;
          this._renderSmartBanner();
        });
      } catch (_) {}
    }
  }

  async _copyEntry(text, id, labelText = '') {
    const ok = await copyTextToSystemClipboard(text);
    if (ok) {
      this.copiedFlashId = id;
      const statusEl = document.getElementById('floatCopyStatus');
      if (statusEl) statusEl.textContent = labelText ? `✓ ${labelText} copied!` : '✓ Copied! Paste anywhere (Ctrl+V)';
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

  async _startVaultSmartPaste(record, portalEntry) {
    const steps = buildPasteSequenceSteps(portalEntry);
    if (!steps.length) return;
    const invoke = getTauriInvokeFn();
    const label = `${record.name} (${portalEntry.portal})`;
    if (invoke) {
      try {
        this.pasteStatus = await invoke('start_smart_paste_sequence', { steps, recordLabel: label });
        this._renderSmartBanner();
        const statusEl = document.getElementById('floatCopyStatus');
        if (statusEl) statusEl.textContent = `✓ ${steps[0].label} ready — Press Ctrl+V!`;
        return;
      } catch (_) {}
    }
    await this._copyEntry(steps[0].value, portalEntry.id, steps[0].label);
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

  _renderSmartBanner() {
    const banner = document.getElementById('floatSmartPasteBanner');
    const recEl = document.getElementById('floatSmartPasteRecord');
    const stepEl = document.getElementById('floatSmartPasteStepInfo');
    if (!banner) return;

    if (!this.pasteStatus || !this.pasteStatus.active) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    if (recEl) recEl.textContent = this.pasteStatus.recordLabel;
    if (stepEl) {
      const nxt = this.pasteStatus.nextLabel ? ` ➔ ${this.pasteStatus.nextLabel}` : '';
      stepEl.textContent = `Step ${this.pasteStatus.index + 1}/${this.pasteStatus.total}: ${this.pasteStatus.currentLabel} (Ctrl+V)${nxt}`;
    }
  }

  render() {
    const tabHist = document.getElementById('btnFloatTabHistory');
    const tabPreset = document.getElementById('btnFloatTabPresets');
    const tabVault = document.getElementById('btnFloatTabVault');
    const presetBar = document.getElementById('floatPresetPillsBar');
    const vaultBar = document.getElementById('floatVaultFiltersBar');

    const activeCls = 'flex-1 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer shadow-2xs';
    const idleCls = 'flex-1 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer';
    if (tabHist) tabHist.className = this.activeTab === 'history' ? activeCls : idleCls;
    if (tabPreset) tabPreset.className = this.activeTab === 'presets' ? activeCls : idleCls;
    if (tabVault) tabVault.className = this.activeTab === 'vault' ? activeCls : idleCls;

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

    if (vaultBar) {
      vaultBar.classList.toggle('hidden', this.activeTab !== 'vault' || !this.vaultSnapshot);
      vaultBar.innerHTML = '';
      if (this.activeTab === 'vault' && this.vaultSnapshot) {
        const portals = ['all', ...(this.vaultSnapshot.portals || [])];
        portals.forEach((p) => {
          const isSel = this.vaultPortalFilter.toLowerCase() === p.toLowerCase();
          const b = document.createElement('button');
          b.type = 'button';
          b.className = isSel
            ? 'px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-bold shrink-0 cursor-pointer'
            : 'px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold shrink-0 cursor-pointer';
          b.textContent = p === 'all' ? 'All Portals' : p;
          b.addEventListener('click', () => {
            this.vaultPortalFilter = p;
            this.render();
          });
          vaultBar.appendChild(b);
        });
      }
    }

    this._renderSmartBanner();
    this.renderList();
  }

  renderList() {
    const listEl = document.getElementById('floatItemsList');
    if (!listEl) return;
    listEl.innerHTML = '';

    if (this.activeTab === 'vault') {
      if (!this.vaultSnapshot) {
        const lockedCard = document.createElement('div');
        lockedCard.className = 'p-4 text-center rounded-xl border border-amber-200 bg-amber-50 text-amber-900 space-y-1';
        lockedCard.innerHTML = `
          <span class="material-symbols-outlined text-[24px] text-amber-600">lock</span>
          <div class="text-xs font-extrabold">Vault is Locked</div>
          <div class="text-[10.5px] text-amber-800">Click "Back to App" and unlock Credential Vault with Password + 2FA OTP.</div>
        `;
        listEl.appendChild(lockedCard);
        return;
      }

      const items = flattenAndFilterVaultRecords(this.vaultSnapshot, {
        portal: this.vaultPortalFilter,
        query: this.searchQuery
      }).slice(0, 60);

      if (items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'p-4 text-center rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500';
        empty.textContent = 'No matching credentials found.';
        listEl.appendChild(empty);
        return;
      }

      items.forEach(({ record, portalEntry }) => {
        const row = document.createElement('div');
        row.className = 'cp-float-row rounded-xl border border-slate-200 bg-white px-2.5 py-2 space-y-1.5';

        const top = document.createElement('div');
        top.className = 'flex items-center justify-between gap-1.5';
        const title = document.createElement('div');
        title.className = 'text-[11.5px] font-extrabold text-slate-900 truncate';
        title.textContent = record.name;
        const pBadge = document.createElement('span');
        pBadge.className = 'px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 text-[9.5px] font-bold shrink-0';
        pBadge.textContent = `${portalEntry.portal} • ${record.batchYear}`;
        top.appendChild(title);
        top.appendChild(pBadge);

        const btns = document.createElement('div');
        btns.className = 'flex items-center flex-wrap gap-1';

        const btnSmart = document.createElement('button');
        btnSmart.type = 'button';
        btnSmart.className = 'px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-0.5 cursor-pointer';
        btnSmart.innerHTML = '<span class="material-symbols-outlined text-[12px]">bolt</span><span>Smart Paste</span>';
        btnSmart.addEventListener('click', () => this._startVaultSmartPaste(record, portalEntry));
        btns.appendChild(btnSmart);

        const addPill = (lbl, val) => {
          if (!val) return;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-slate-700 border border-slate-200 text-[10px] font-mono font-bold cursor-pointer';
          b.textContent = lbl;
          b.addEventListener('click', () => this._copyEntry(val, `${portalEntry.id}_${lbl}`, lbl));
          btns.appendChild(b);
        };
        addPill('UID', portalEntry.uid);
        addPill('User', portalEntry.username);
        addPill('Pass', portalEntry.password);

        row.appendChild(top);
        row.appendChild(btns);
        listEl.appendChild(row);
      });
      return;
    }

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
