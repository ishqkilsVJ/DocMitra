/**
 * tools/extra_tools/copy_paste_float_ui.js
 * Always-On-Top Floating Slim Dock Controller (History & Vault Tabs, 1-9 Quick Paste, Ghost Mode, Alt+-/Alt+= Hotkeys)
 */

import '../../shared/dm_dropdown.js';
import {
  loadCopyPasteState,
  saveCopyPasteState,
  pushHistoryItem,
  filterHistoryItems,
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
    this.activeTab = this.state.floatTab === 'vault' ? 'vault' : 'history';
    this.searchQuery = '';
    this.copiedFlashId = null;
    this.revealedIds = new Set();
    this.vaultSnapshot = null;
    this.vaultPortalFilter = 'all';
    this.vaultBatchFilter = 'all';
    this.activeVaultEntryId = null;
    this.activeStepsList = [];
    this.pasteStatus = null;
    this.ghostMode = false;
  }

  async init() {
    this._bindControls();
    await this._setupSync();
    await this._refreshVaultSnapshot();
    window.DocMitraDropdown?.observe?.(document.body);
    this.render();
  }

  _bindControls() {
    document.getElementById('btnFloatBackToApp')?.addEventListener('click', async () => {
      const invoke = getTauriInvokeFn();
      if (invoke) await invoke('restore_main_from_float_window').catch(() => {});
    });

    document.getElementById('btnFloatMinimize')?.addEventListener('click', async () => {
      const invoke = getTauriInvokeFn();
      if (invoke) await invoke('minimize_copy_paste_float_window').catch(() => {});
    });

    const ghostBtn = document.getElementById('btnFloatGhostToggle');
    ghostBtn?.addEventListener('click', async () => {
      this.ghostMode = !this.ghostMode;
      const invoke = getTauriInvokeFn();
      if (invoke) {
        await invoke('set_copy_paste_float_ghost_mode', { ghost: this.ghostMode }).catch(() => {});
      }
      document.body.classList.toggle('opacity-50', !invoke && this.ghostMode);
      const icon = ghostBtn.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = this.ghostMode ? 'visibility_off' : 'visibility';
      ghostBtn.className = this.ghostMode
        ? 'w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center cursor-pointer transition-colors'
        : 'w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer transition-colors';
    });

    const switchTab = (tab) => {
      this.activeTab = tab === 'vault' ? 'vault' : 'history';
      this.state = { ...this.state, floatTab: this.activeTab };
      saveCopyPasteState(this.state);
      this.render();
    };

    document.getElementById('btnFloatTabHistory')?.addEventListener('click', () => switchTab('history'));
    document.getElementById('btnFloatTabVault')?.addEventListener('click', async () => {
      await this._refreshVaultSnapshot();
      switchTab('vault');
    });

    document.getElementById('floatVaultPortalSelect')?.addEventListener('change', (e) => {
      this.vaultPortalFilter = e.target.value || 'all';
      this.renderList();
    });

    document.getElementById('floatVaultBatchSelect')?.addEventListener('change', (e) => {
      this.vaultBatchFilter = e.target.value || 'all';
      this.renderList();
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
      this.activeVaultEntryId = null;
      this._renderSmartBanner();
      this.renderList();
    });

    // Global Keys 1-9 Quick Copy / Smart Paste inside Floating Dock
    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (!e.ctrlKey && !e.altKey && /^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (this.activeTab === 'vault') {
          const items = this._getVaultVisibleItems();
          if (items[idx]) {
            e.preventDefault();
            this._startVaultSmartPaste(items[idx].record, items[idx].portalEntry);
          }
        } else {
          const rows = this._getHistoryVisibleEntries();
          if (rows[idx]) {
            e.preventDefault();
            this._copyEntry(rows[idx].copyText, rows[idx].id);
          }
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
        this.activeTab = this.state.floatTab === 'vault' ? 'vault' : 'history';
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
          if (this.pasteStatus?.completed) {
            const stEl = document.getElementById('floatCopyStatus');
            if (stEl) stEl.textContent = `✓ Finished ${this.pasteStatus.recordLabel}!`;
          }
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
          if (statusEl) statusEl.textContent = 'Click row or press 1–9';
          this.renderList();
        }
      }, 950);
    }
  }

  async _startVaultSmartPaste(record, portalEntry) {
    const steps = buildPasteSequenceSteps(portalEntry, this.vaultSnapshot);
    if (!steps.length) return;
    this.activeVaultEntryId = portalEntry.id;
    this.activeStepsList = steps;

    const invoke = getTauriInvokeFn();
    const label = `${record.name} (${portalEntry.portal})`;
    if (invoke) {
      try {
        this.pasteStatus = await invoke('start_smart_paste_sequence', { steps, recordLabel: label });
        this._renderSmartBanner();
        this.renderList();
        const statusEl = document.getElementById('floatCopyStatus');
        if (statusEl) statusEl.textContent = `✓ ${steps[0].label} ready — Press Ctrl+V!`;
        return;
      } catch (_) {}
    }
    this.pasteStatus = {
      active: true,
      completed: false,
      index: 0,
      total: steps.length,
      currentLabel: steps[0].label,
      nextLabel: steps[1]?.label || null,
      recordLabel: label
    };
    this._renderSmartBanner();
    await this._copyEntry(steps[0].value, portalEntry.id, `${steps[0].label} ready (Ctrl+V)`);
  }

  _getHistoryVisibleEntries() {
    return filterHistoryItems(this.state.history, this.searchQuery).map((h, i) => ({
      id: h.id,
      title: `${i + 1}`,
      copyText: h.text,
      isSensitive: h.isSensitive,
      isHistory: true
    }));
  }

  _getVaultVisibleItems() {
    if (!this.vaultSnapshot) return [];
    return flattenAndFilterVaultRecords(this.vaultSnapshot, {
      portal: this.vaultPortalFilter,
      batchYear: this.vaultBatchFilter,
      query: this.searchQuery
    }).slice(0, 80);
  }

  _renderSmartBanner() {
    const banner = document.getElementById('floatSmartPasteBanner');
    const recEl = document.getElementById('floatSmartPasteRecord');
    const pillsEl = document.getElementById('floatSmartPastePills');
    const stepEl = document.getElementById('floatSmartPasteStepInfo');
    if (!banner) return;

    if (!this.pasteStatus || !this.pasteStatus.active) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    if (recEl) recEl.textContent = this.pasteStatus.recordLabel;

    if (pillsEl) {
      pillsEl.innerHTML = '';
      const total = this.pasteStatus.total || this.activeStepsList.length || 1;
      for (let i = 0; i < total; i++) {
        const lbl = this.activeStepsList[i]?.label || (i === this.pasteStatus.index ? this.pasteStatus.currentLabel : `Field ${i + 1}`);
        const isDone = i < this.pasteStatus.index;
        const isCurr = i === this.pasteStatus.index;
        const badge = document.createElement('span');
        badge.className = isCurr
          ? 'px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-extrabold shadow-xs animate-pulse'
          : (isDone
              ? 'px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 text-[9.5px] font-bold line-through'
              : 'px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[9.5px] font-semibold');
        badge.textContent = `${i + 1}: ${lbl}${isDone ? ' ✓' : ''}`;
        pillsEl.appendChild(badge);
      }
    }

    if (stepEl) {
      const nxt = this.pasteStatus.nextLabel ? ` ➔ Next: ${this.pasteStatus.nextLabel}` : ' (Last Field)';
      stepEl.textContent = `Paste ${this.pasteStatus.currentLabel} (Ctrl+V)${nxt}`;
    }
  }

  _populateSelect(sel, values, current, allLabel) {
    if (!sel) return;
    sel.innerHTML = '';
    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = allLabel;
    sel.appendChild(allOpt);
    (values || []).forEach(v => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = v;
      sel.appendChild(o);
    });
    const match = Array.from(sel.options).find(o => o.value.toLowerCase() === String(current || 'all').toLowerCase());
    sel.value = match ? match.value : 'all';
    window.DocMitraDropdown?.enhance?.(sel);
  }

  render() {
    const tabHist = document.getElementById('btnFloatTabHistory');
    const tabVault = document.getElementById('btnFloatTabVault');
    const vaultBar = document.getElementById('floatVaultFiltersBar');

    const activeCls = 'flex-1 py-1.5 rounded-lg bg-blue-600 text-white text-[11.5px] font-bold cursor-pointer shadow-2xs';
    const idleCls = 'flex-1 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-[11.5px] font-semibold cursor-pointer';
    if (tabHist) tabHist.className = this.activeTab === 'history' ? activeCls : idleCls;
    if (tabVault) tabVault.className = this.activeTab === 'vault' ? activeCls : idleCls;

    if (vaultBar) {
      vaultBar.classList.toggle('hidden', this.activeTab !== 'vault' || !this.vaultSnapshot);
      if (this.activeTab === 'vault' && this.vaultSnapshot) {
        this._populateSelect(
          document.getElementById('floatVaultPortalSelect'),
          this.vaultSnapshot.portals || [],
          this.vaultPortalFilter,
          'All Portals'
        );
        this._populateSelect(
          document.getElementById('floatVaultBatchSelect'),
          this.vaultSnapshot.batches || [],
          this.vaultBatchFilter,
          'All Years'
        );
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
          <div class="text-[10.5px] text-amber-800">Click "Back" and unlock Vault with Password + 2FA OTP.</div>
        `;
        listEl.appendChild(lockedCard);
        return;
      }

      const items = this._getVaultVisibleItems();
      if (items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'p-4 text-center rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500';
        empty.textContent = 'No matching profiles found.';
        listEl.appendChild(empty);
        return;
      }

      items.forEach(({ record, portalEntry }, idx) => {
        const isActive = this.activeVaultEntryId === portalEntry.id && this.pasteStatus?.active;
        const row = document.createElement('div');
        row.className = `cp-float-row rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-all ${
          isActive
            ? 'border-blue-600 bg-blue-50/90 ring-1 ring-blue-500/40'
            : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30'
        }`;

        const left = document.createElement('div');
        left.className = 'flex items-center gap-2 min-w-0 flex-1';

        const numBadge = document.createElement('span');
        numBadge.className = `w-5 h-5 rounded-md text-[10px] font-mono font-extrabold flex items-center justify-center shrink-0 ${
          isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
        }`;
        numBadge.textContent = idx < 9 ? String(idx + 1) : '•';

        const nameEl = document.createElement('span');
        nameEl.className = 'text-[12px] font-extrabold text-slate-900 truncate';
        nameEl.textContent = record.name;

        left.appendChild(numBadge);
        left.appendChild(nameEl);

        const rightTag = document.createElement('span');
        rightTag.className = 'px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9.5px] font-bold shrink-0';
        rightTag.textContent = this.vaultPortalFilter === 'all' ? portalEntry.portal : record.batchYear;

        row.appendChild(left);
        row.appendChild(rightTag);
        row.addEventListener('click', () => this._startVaultSmartPaste(record, portalEntry));
        listEl.appendChild(row);
      });
      return;
    }

    const entries = this._getHistoryVisibleEntries();
    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'p-4 text-center rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500';
      empty.textContent = 'No clipboard history yet. Copy (Ctrl+C) anywhere to capture.';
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
      left.className = 'min-w-0 flex-1 flex items-center gap-1.5';
      const badge = document.createElement('span');
      badge.className = `w-5 h-5 rounded-md text-[10px] font-mono font-extrabold flex items-center justify-center shrink-0 ${
        idx === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
      }`;
      badge.textContent = idx < 9 ? entry.title : '•';

      const valSpan = document.createElement('span');
      valSpan.className = 'text-[11.5px] font-medium text-slate-800 truncate';
      valSpan.textContent = shownValue;

      left.appendChild(badge);
      left.appendChild(valSpan);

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
