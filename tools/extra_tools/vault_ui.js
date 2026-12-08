/**
 * tools/extra_tools/vault_ui.js
 * DocMitra Credential Vault UI Controller (Setup 2FA QR, Unlock, Excel Import, 500+ Records Filter & Smart Ctrl+V)
 */

import { toast } from '../../shared/toast.js';
import {
  getTauriInvokeFn,
  copyTextToSystemClipboard,
  loadCopyPasteState,
  saveCopyPasteState,
  formatRelativeTime
} from './copy_paste_store.js';
import {
  buildOtpAuthUri,
  formatTotpSecretReadable,
  generateRecoveryCode,
  verifyTotpCode
} from './vault_crypto.js';
import { generateQrSvg } from './qr_svg.js';
import {
  isVaultConfigured,
  loadVaultAuditLog,
  setupNewEncryptedVault,
  unlockEncryptedVault,
  saveEncryptedVaultPayload,
  upsertPortalCredential,
  deletePortalCredential,
  getAllPortalNames,
  getAllBatchYears,
  flattenAndFilterVaultRecords,
  buildPasteSequenceSteps,
  parseXlsxFileToRows,
  importRowsIntoVault,
  buildVaultTemplateXlsxBlob,
  generateTotpSecret
} from './vault_store.js';

export class CredentialVaultController {
  constructor() {
    this.unlockedPayload = null;
    this.sessionPassword = null;
    this.setupSecret = '';
    this.setupRecovery = '';
    this.recoveryMode = false;
    this.filters = { category: 'all', batchYear: 'all', portal: 'all', query: '' };
    this.page = 0;
    this.pageSize = 50;
    this.revealedPassIds = new Set();
    this.editingTarget = null;
    this.pasteStatus = null;
  }

  init() {
    this._bindSetupAndUnlock();
    this._bindWorkstationControls();
    this._bindModals();
    this._bindSmartPasteEvents();
    this.render();
  }

  async _syncSessionSnapshotToRust() {
    const invoke = getTauriInvokeFn();
    if (!invoke) return;
    try {
      const snapshot = this.unlockedPayload
        ? JSON.stringify({
            records: this.unlockedPayload.records || [],
            portals: getAllPortalNames(this.unlockedPayload),
            batches: getAllBatchYears(this.unlockedPayload)
          })
        : null;
      await invoke('set_session_vault_snapshot', { payload: snapshot });
    } catch (err) {
      console.warn('[VaultUI] Snapshot sync warning:', err);
    }
  }

  async _persistPayload(nextPayload) {
    this.unlockedPayload = nextPayload;
    if (this.sessionPassword) {
      await saveEncryptedVaultPayload({
        payload: nextPayload,
        masterPassword: this.sessionPassword
      });
    }
    await this._syncSessionSnapshotToRust();
    this.render();
  }

  _bindSetupAndUnlock() {
    const formSetup = document.getElementById('formVaultSetup');
    if (formSetup) {
      formSetup.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pass = document.getElementById('inputVaultSetupPass')?.value || '';
        const pass2 = document.getElementById('inputVaultSetupPassConfirm')?.value || '';
        const otp = document.getElementById('inputVaultSetupOtp')?.value || '';
        if (pass.length < 6) {
          toast.show('Weak Password', 'Master Password must be at least 6 characters.', 'warning');
          return;
        }
        if (pass !== pass2) {
          toast.show('Password Mismatch', 'Master Passwords do not match.', 'error');
          return;
        }
        try {
          const { payload } = await setupNewEncryptedVault({
            masterPassword: pass,
            totpSecret: this.setupSecret,
            otpCode: otp,
            recoveryCode: this.setupRecovery
          });
          this.unlockedPayload = payload;
          this.sessionPassword = pass;
          document.getElementById('inputVaultSetupPass').value = '';
          document.getElementById('inputVaultSetupPassConfirm').value = '';
          document.getElementById('inputVaultSetupOtp').value = '';
          await this._syncSessionSnapshotToRust();
          this.render();
          toast.show('Vault Activated!', 'AES-256 + 2FA Authenticator enabled & unlocked.', 'success');
        } catch (err) {
          toast.show('Setup Failed', err.message, 'error');
        }
      });
    }

    document.getElementById('btnCopySetupRecovery')?.addEventListener('click', async () => {
      if (this.setupRecovery) {
        await copyTextToSystemClipboard(this.setupRecovery);
        toast.show('Recovery Code Copied', 'Save it safely offline.', 'success');
      }
    });

    document.getElementById('btnCopySetupSecret')?.addEventListener('click', async () => {
      if (this.setupSecret) {
        await copyTextToSystemClipboard(this.setupSecret);
        toast.show('Manual Key Copied', 'Paste into Authenticator app (Time-based).', 'success');
      }
    });

    document.getElementById('inputVaultSetupOtp')?.addEventListener('input', async (e) => {
      const fb = document.getElementById('vaultSetupOtpFeedback');
      if (!fb) return;
      const digits = String(e.target.value || '').replace(/\D/g, '');
      if (digits.length < 6) {
        fb.textContent = 'Select Time-Based (TOTP) if typing Manual Key';
        fb.className = 'text-[10px] font-bold text-slate-400 min-h-[14px]';
        return;
      }
      const ok = this.setupSecret ? await verifyTotpCode(this.setupSecret, digits) : false;
      if (ok) {
        fb.textContent = 'Authenticator OTP Verified ✓';
        fb.className = 'text-[10px] font-extrabold text-emerald-600 min-h-[14px]';
      } else {
        fb.textContent = 'Code mismatch — check phone time sync or key';
        fb.className = 'text-[10px] font-extrabold text-rose-600 min-h-[14px]';
      }
    });

    const btnToggleRec = document.getElementById('btnToggleRecoveryMode');
    if (btnToggleRec) {
      btnToggleRec.addEventListener('click', () => {
        this.recoveryMode = !this.recoveryMode;
        document.getElementById('vaultUnlockStandardFields')?.classList.toggle('hidden', this.recoveryMode);
        document.getElementById('vaultUnlockRecoveryFields')?.classList.toggle('hidden', !this.recoveryMode);
        btnToggleRec.textContent = this.recoveryMode ? 'Back to Password + OTP' : 'Lost Phone? Use Recovery Code';
        document.getElementById('vaultUnlockError')?.classList.add('hidden');
      });
    }

    const formUnlock = document.getElementById('formVaultUnlock');
    if (formUnlock) {
      formUnlock.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('vaultUnlockError');
        if (errBox) errBox.classList.add('hidden');
        try {
          const pass = document.getElementById('inputVaultUnlockPass')?.value || '';
          const otp = document.getElementById('inputVaultUnlockOtp')?.value || '';
          const rec = document.getElementById('inputVaultRecoveryCode')?.value || '';
          const payload = await unlockEncryptedVault({
            masterPassword: pass,
            otpCode: otp,
            recoveryCode: this.recoveryMode ? rec : ''
          });
          this.unlockedPayload = payload;
          this.sessionPassword = this.recoveryMode ? rec.trim().toUpperCase() : pass;
          if (document.getElementById('inputVaultUnlockPass')) document.getElementById('inputVaultUnlockPass').value = '';
          if (document.getElementById('inputVaultUnlockOtp')) document.getElementById('inputVaultUnlockOtp').value = '';
          if (document.getElementById('inputVaultRecoveryCode')) document.getElementById('inputVaultRecoveryCode').value = '';
          await this._syncSessionSnapshotToRust();
          this.render();
          toast.show('Vault Unlocked', 'Session active until locked or closed.', 'success');
        } catch (err) {
          if (errBox) {
            errBox.textContent = err.message;
            errBox.classList.remove('hidden');
          }
          this._renderAuditList('vaultLockAuditPreview', 5);
        }
      });
    }
  }

  _bindWorkstationControls() {
    document.getElementById('btnVaultLockNow')?.addEventListener('click', async () => {
      await this.lockVault();
      toast.show('Vault Locked', 'All decrypted credentials cleared from memory.', 'info');
    });

    document.getElementById('btnVaultFloatDock')?.addEventListener('click', () => this.launchFloatVaultDock());

    document.querySelectorAll('#vaultCategoryPills .vault-cat-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.filters.category = btn.getAttribute('data-vcat') || 'all';
        this.page = 0;
        this.renderUnlockedList();
      });
    });

    document.getElementById('vaultFilterBatch')?.addEventListener('change', (e) => {
      this.filters.batchYear = e.target.value || 'all';
      this.page = 0;
      this.renderUnlockedList();
    });

    document.getElementById('vaultFilterPortal')?.addEventListener('change', (e) => {
      this.filters.portal = e.target.value || 'all';
      this.page = 0;
      this.renderUnlockedList();
    });

    document.getElementById('inputVaultSearch')?.addEventListener('input', (e) => {
      this.filters.query = e.target.value || '';
      this.page = 0;
      this.renderUnlockedList();
    });

    document.getElementById('btnVaultPagePrev')?.addEventListener('click', () => {
      if (this.page > 0) {
        this.page--;
        this.renderUnlockedList();
      }
    });

    document.getElementById('btnVaultPageNext')?.addEventListener('click', () => {
      this.page++;
      this.renderUnlockedList();
    });

    document.getElementById('btnVaultDownloadTemplate')?.addEventListener('click', async () => {
      try {
        const blob = await buildVaultTemplateXlsxBlob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'DocMitra_Credential_Vault_Template.xlsx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.show('Template Ready', 'Excel template downloaded.', 'success');
      } catch (err) {
        toast.show('Template Error', err.message, 'error');
      }
    });

    document.getElementById('btnVaultSmartPasteNext')?.addEventListener('click', async () => {
      const invoke = getTauriInvokeFn();
      if (invoke) {
        await invoke('advance_smart_paste_sequence').catch(() => {});
      }
    });

    document.getElementById('btnVaultSmartPasteCancel')?.addEventListener('click', async () => {
      const invoke = getTauriInvokeFn();
      if (invoke) {
        await invoke('cancel_smart_paste_sequence').catch(() => {});
      }
      this.pasteStatus = null;
      this._renderSmartPasteBanner();
    });
  }

  _bindModals() {
    const credModal = document.getElementById('vaultCredentialModal');
    const closeCredModal = () => {
      this.editingTarget = null;
      credModal?.classList.add('hidden');
    };

    document.getElementById('btnVaultAddCredential')?.addEventListener('click', () => {
      this.editingTarget = null;
      document.getElementById('vaultModalTitle').textContent = 'Add Credential';
      document.getElementById('inputVaultCredCategory').value = this.filters.category !== 'all' ? this.filters.category : 'student';
      document.getElementById('inputVaultCredBatch').value = this.filters.batchYear !== 'all' ? this.filters.batchYear : '2025-26';
      document.getElementById('inputVaultCredName').value = '';
      document.getElementById('inputVaultCredPortal').value = this.filters.portal !== 'all' ? this.filters.portal : 'Swayam';
      document.getElementById('inputVaultCredUid').value = '';
      document.getElementById('inputVaultCredUsername').value = '';
      document.getElementById('inputVaultCredPassword').value = '';
      document.getElementById('inputVaultCredNote').value = '';
      credModal?.classList.remove('hidden');
      document.getElementById('inputVaultCredName')?.focus();
    });

    document.getElementById('btnCloseVaultModal')?.addEventListener('click', closeCredModal);
    document.getElementById('btnCancelVaultModal')?.addEventListener('click', closeCredModal);

    document.getElementById('formVaultCredential')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.unlockedPayload) return;
      try {
        const res = upsertPortalCredential(this.unlockedPayload, {
          recordId: this.editingTarget?.recordId,
          portalEntryId: this.editingTarget?.portalEntryId,
          category: document.getElementById('inputVaultCredCategory')?.value,
          batchYear: document.getElementById('inputVaultCredBatch')?.value,
          name: document.getElementById('inputVaultCredName')?.value,
          portal: document.getElementById('inputVaultCredPortal')?.value,
          uid: document.getElementById('inputVaultCredUid')?.value,
          username: document.getElementById('inputVaultCredUsername')?.value,
          password: document.getElementById('inputVaultCredPassword')?.value,
          note: document.getElementById('inputVaultCredNote')?.value
        });
        await this._persistPayload(res.payload);
        closeCredModal();
        toast.show('Credential Saved', 'Encrypted & saved to Vault.', 'success');
      } catch (err) {
        toast.show('Save Error', err.message, 'warning');
      }
    });

    // Excel Import Modal
    const impModal = document.getElementById('vaultImportModal');
    const closeImpModal = () => {
      impModal?.classList.add('hidden');
      const fIn = document.getElementById('inputVaultExcelFile');
      if (fIn) fIn.value = '';
    };
    document.getElementById('btnVaultImportExcel')?.addEventListener('click', () => {
      impModal?.classList.remove('hidden');
    });
    document.getElementById('btnCloseVaultImport')?.addEventListener('click', closeImpModal);
    document.getElementById('btnCancelVaultImport')?.addEventListener('click', closeImpModal);

    document.getElementById('formVaultImport')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.unlockedPayload) return;
      const fileInput = document.getElementById('inputVaultExcelFile');
      const file = fileInput?.files?.[0];
      if (!file) {
        toast.show('Select Excel File', 'Please choose an .xlsx file.', 'warning');
        return;
      }
      try {
        const rows = await parseXlsxFileToRows(file);
        const res = importRowsIntoVault(this.unlockedPayload, rows, {
          category: document.getElementById('importDefCategory')?.value || 'student',
          batchYear: document.getElementById('importDefBatch')?.value || '2025-26',
          portal: document.getElementById('importDefPortal')?.value || 'Swayam'
        });
        await this._persistPayload(res.payload);
        closeImpModal();
        toast.show('Excel Imported!', `Added ${res.added}, Updated ${res.updated} encrypted logins.`, 'success');
      } catch (err) {
        toast.show('Import Failed', err.message, 'error');
      }
    });

    // Audit Log Modal
    const audModal = document.getElementById('vaultAuditModal');
    document.getElementById('btnVaultViewAudit')?.addEventListener('click', () => {
      this._renderAuditList('vaultAuditModalList', 60);
      audModal?.classList.remove('hidden');
    });
    document.getElementById('btnCloseVaultAudit')?.addEventListener('click', () => audModal?.classList.add('hidden'));
  }

  async _bindSmartPasteEvents() {
    const listen = window.__TAURI__?.event?.listen;
    if (typeof listen === 'function') {
      try {
        await listen('docmitra-paste-step-changed', (ev) => {
          this.pasteStatus = ev?.payload || null;
          this._renderSmartPasteBanner();
          if (this.pasteStatus?.completed) {
            toast.show('All Fields Pasted!', `Completed ${this.pasteStatus.recordLabel}`, 'success');
          }
        });
      } catch (_) {}
    }
  }

  async lockVault() {
    this.unlockedPayload = null;
    this.sessionPassword = null;
    this.revealedPassIds.clear();
    this.pasteStatus = null;
    const invoke = getTauriInvokeFn();
    if (invoke) {
      await invoke('cancel_smart_paste_sequence').catch(() => {});
    }
    await this._syncSessionSnapshotToRust();
    this.render();
  }

  async launchFloatVaultDock() {
    const cpState = loadCopyPasteState();
    saveCopyPasteState({ ...cpState, floatTab: 'vault' });
    await this._syncSessionSnapshotToRust();
    const invoke = getTauriInvokeFn();
    if (invoke) {
      await invoke('open_copy_paste_float_window').catch((err) => {
        toast.show('Floating Dock Error', String(err), 'error');
      });
    }
  }

  async startSmartPaste(record, portalEntry) {
    const steps = buildPasteSequenceSteps(portalEntry);
    if (!steps.length) {
      toast.show('No Fields', 'This login has no UID, Username, or Password.', 'warning');
      return;
    }
    const label = `${record.name} (${portalEntry.portal})`;
    const invoke = getTauriInvokeFn();
    if (invoke) {
      try {
        this.pasteStatus = await invoke('start_smart_paste_sequence', { steps, recordLabel: label });
        this._renderSmartPasteBanner();
        toast.show('Smart Paste Ready!', `${steps[0].label} copied. Press Ctrl+V to auto-load next field!`, 'success');
        return;
      } catch (err) {
        console.warn('[VaultUI] Native smart paste fallback:', err);
      }
    }
    await copyTextToSystemClipboard(steps[0].value);
    toast.show(`${steps[0].label} Copied`, 'Ready to paste (Ctrl+V).', 'success');
  }

  _renderSmartPasteBanner() {
    const banner = document.getElementById('vaultSmartPasteBanner');
    const titleEl = document.getElementById('vaultSmartPasteTitle');
    const stepsEl = document.getElementById('vaultSmartPasteStepsText');
    if (!banner) return;

    if (!this.pasteStatus || !this.pasteStatus.active) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    if (titleEl) titleEl.textContent = `${this.pasteStatus.recordLabel}:`;
    if (stepsEl) {
      const nextPart = this.pasteStatus.nextLabel ? ` ➔ Next: ${this.pasteStatus.nextLabel}` : ' (Last Field)';
      stepsEl.textContent = `Step ${this.pasteStatus.index + 1}/${this.pasteStatus.total} [${this.pasteStatus.currentLabel}] in Clipboard — Press Ctrl+V${nextPart}`;
    }
  }

  _renderAuditList(targetId, limit = 20) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const logs = loadVaultAuditLog().slice(0, limit);
    el.innerHTML = '';
    if (!logs.length) {
      el.innerHTML = '<div class="text-slate-400 italic">No access attempts recorded yet.</div>';
      return;
    }
    logs.forEach(item => {
      const isFail = item.event.includes('FAILED');
      const row = document.createElement('div');
      row.className = `px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${isFail ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-slate-50 border-slate-200 text-slate-700'}`;
      row.innerHTML = `
        <div class="min-w-0 truncate">
          <span class="font-bold">${item.event}</span>
          <span class="text-[10.5px] opacity-80 ml-1"></span>
        </div>
        <span class="text-[10px] font-mono shrink-0">${formatRelativeTime(item.at)}</span>
      `;
      row.querySelector('span:nth-child(2)').textContent = item.detail;
      el.appendChild(row);
    });
  }

  render() {
    const setupView = document.getElementById('vaultSetupView');
    const unlockView = document.getElementById('vaultUnlockView');
    const unlockedView = document.getElementById('vaultUnlockedView');
    if (!setupView || !unlockView || !unlockedView) return;

    const configured = isVaultConfigured();
    setupView.classList.toggle('hidden', configured);
    unlockView.classList.toggle('hidden', !configured || Boolean(this.unlockedPayload));
    unlockedView.classList.toggle('hidden', !configured || !this.unlockedPayload);

    if (!configured) {
      if (!this.setupSecret) {
        this.setupSecret = generateTotpSecret(16);
        this.setupRecovery = generateRecoveryCode();
      }
      const qrBox = document.getElementById('vaultSetupQrBox');
      if (qrBox) {
        qrBox.innerHTML = generateQrSvg(buildOtpAuthUri(this.setupSecret, 'Vault'), 200);
      }
      const secEl = document.getElementById('vaultSetupSecretKey');
      if (secEl) secEl.textContent = formatTotpSecretReadable(this.setupSecret);
      const recEl = document.getElementById('vaultSetupRecoveryCode');
      if (recEl) recEl.textContent = this.setupRecovery;
      return;
    }

    if (!this.unlockedPayload) {
      this._renderAuditList('vaultLockAuditPreview', 5);
      return;
    }

    this._syncFilterDropdowns();
    this.renderUnlockedList();
  }

  _syncFilterDropdowns() {
    const batchSel = document.getElementById('vaultFilterBatch');
    if (batchSel) {
      const years = getAllBatchYears(this.unlockedPayload);
      batchSel.innerHTML = '<option value="all">All Years</option>';
      years.forEach(y => {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        batchSel.appendChild(opt);
      });
      batchSel.value = years.includes(this.filters.batchYear) ? this.filters.batchYear : 'all';
    }

    const portalSel = document.getElementById('vaultFilterPortal');
    if (portalSel) {
      const portals = getAllPortalNames(this.unlockedPayload);
      portalSel.innerHTML = '<option value="all">All Portals</option>';
      portals.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p;
        opt.textContent = p;
        portalSel.appendChild(opt);
      });
      portalSel.value = portals.includes(this.filters.portal) ? this.filters.portal : 'all';
    }
  }

  renderUnlockedList() {
    if (!this.unlockedPayload) return;

    document.querySelectorAll('#vaultCategoryPills .vault-cat-btn').forEach(btn => {
      const active = btn.getAttribute('data-vcat') === this.filters.category;
      btn.className = active
        ? 'vault-cat-btn px-2.5 py-1 rounded-md bg-blue-600 text-white text-[11px] font-bold cursor-pointer'
        : 'vault-cat-btn px-2.5 py-1 rounded-md text-slate-700 hover:text-slate-900 text-[11px] font-bold cursor-pointer';
    });

    const records = this.unlockedPayload.records || [];
    const totalLogins = records.reduce((acc, r) => acc + (r.portals?.length || 0), 0);
    const profEl = document.getElementById('vaultProfilesCount');
    const logEl = document.getElementById('vaultLoginsCount');
    if (profEl) profEl.textContent = String(records.length);
    if (logEl) logEl.textContent = String(totalLogins);

    const flat = flattenAndFilterVaultRecords(this.unlockedPayload, this.filters);
    const totalPages = Math.max(1, Math.ceil(flat.length / this.pageSize));
    if (this.page >= totalPages) this.page = totalPages - 1;

    const listEl = document.getElementById('vaultRecordsList');
    const pagBar = document.getElementById('vaultPaginationBar');
    if (!listEl) return;
    listEl.innerHTML = '';

    if (flat.length === 0) {
      if (pagBar) pagBar.classList.add('hidden');
      const empty = document.createElement('div');
      empty.className = 'p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200 flex flex-col items-center gap-2';
      empty.innerHTML = `
        <span class="material-symbols-outlined text-[38px] text-blue-400">vpn_key</span>
        <div class="text-sm font-bold text-slate-800">${records.length === 0 ? 'Vault is Empty' : 'No Matching Credentials'}</div>
        <div class="text-xs text-slate-500">Click "Import Excel" for 400-500 student sheets or "Add Credential" for individual logins.</div>
      `;
      listEl.appendChild(empty);
      return;
    }

    const startIdx = this.page * this.pageSize;
    const slice = flat.slice(startIdx, startIdx + this.pageSize);

    slice.forEach(({ record, portalEntry }) => {
      const isPassShown = this.revealedPassIds.has(portalEntry.id);
      const maskedPass = portalEntry.password ? '•'.repeat(Math.min(12, Math.max(6, portalEntry.password.length))) : '—';
      const catColor = record.category === 'college'
        ? 'bg-purple-100 text-purple-800'
        : (record.category === 'staff' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800');

      const row = document.createElement('div');
      row.className = 'bg-white rounded-xl border border-slate-200/90 hover:border-blue-400 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs transition-all';

      const info = document.createElement('div');
      info.className = 'min-w-0 flex-1 space-y-1';
      info.innerHTML = `
        <div class="flex items-center flex-wrap gap-1.5">
          <span class="text-xs font-extrabold text-slate-900"></span>
          <span class="px-1.5 py-0.2 rounded text-[9.5px] font-bold uppercase ${catColor}">${record.category}</span>
          <span class="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 text-[10px] font-mono font-bold"></span>
          <span class="px-2 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-extrabold"></span>
        </div>
        <div class="flex items-center flex-wrap gap-3 text-[11px] font-mono text-slate-600">
          ${portalEntry.uid ? `<span><strong class="text-slate-400">UID:</strong> <span class="text-slate-800 font-bold"></span></span>` : ''}
          ${portalEntry.username ? `<span><strong class="text-slate-400">USER:</strong> <span class="text-slate-800 font-bold"></span></span>` : ''}
          <span><strong class="text-slate-400">PASS:</strong> <span class="text-slate-800 font-bold"></span></span>
        </div>
      `;
      const topSpans = info.querySelectorAll('div:first-child > span');
      topSpans[0].textContent = record.name;
      topSpans[2].textContent = record.batchYear;
      topSpans[3].textContent = portalEntry.portal;

      const botVals = info.querySelectorAll('div:nth-child(2) > span > span');
      let vIdx = 0;
      if (portalEntry.uid) botVals[vIdx++].textContent = portalEntry.uid;
      if (portalEntry.username) botVals[vIdx++].textContent = portalEntry.username;
      botVals[vIdx].textContent = isPassShown ? (portalEntry.password || '—') : maskedPass;

      const actions = document.createElement('div');
      actions.className = 'flex items-center flex-wrap gap-1.5 shrink-0';

      const btnSmart = document.createElement('button');
      btnSmart.type = 'button';
      btnSmart.className = 'px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs cursor-pointer';
      btnSmart.title = 'Copy 1st field & auto-advance next fields on Ctrl+V';
      btnSmart.innerHTML = '<span class="material-symbols-outlined text-[14px]">bolt</span><span>Smart Paste</span>';
      btnSmart.addEventListener('click', () => this.startSmartPaste(record, portalEntry));
      actions.appendChild(btnSmart);

      const mkFieldBtn = (label, value) => {
        if (!value) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-[10.5px] font-mono font-bold cursor-pointer';
        b.textContent = label;
        b.addEventListener('click', async () => {
          await copyTextToSystemClipboard(value);
          toast.show(`${label} Copied`, `${record.name} (${portalEntry.portal})`, 'success');
        });
        actions.appendChild(b);
      };
      mkFieldBtn('UID', portalEntry.uid);
      mkFieldBtn('User', portalEntry.username);
      mkFieldBtn('Pass', portalEntry.password);

      const btnEye = document.createElement('button');
      btnEye.type = 'button';
      btnEye.className = 'w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer';
      btnEye.innerHTML = `<span class="material-symbols-outlined text-[14px]">${isPassShown ? 'visibility_off' : 'visibility'}</span>`;
      btnEye.addEventListener('click', () => {
        if (isPassShown) this.revealedPassIds.delete(portalEntry.id);
        else this.revealedPassIds.add(portalEntry.id);
        this.renderUnlockedList();
      });
      actions.appendChild(btnEye);

      const btnEdit = document.createElement('button');
      btnEdit.type = 'button';
      btnEdit.className = 'w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer';
      btnEdit.innerHTML = '<span class="material-symbols-outlined text-[14px]">edit</span>';
      btnEdit.addEventListener('click', () => {
        this.editingTarget = { recordId: record.id, portalEntryId: portalEntry.id };
        document.getElementById('vaultModalTitle').textContent = 'Edit Credential';
        document.getElementById('inputVaultCredCategory').value = record.category;
        document.getElementById('inputVaultCredBatch').value = record.batchYear;
        document.getElementById('inputVaultCredName').value = record.name;
        document.getElementById('inputVaultCredPortal').value = portalEntry.portal;
        document.getElementById('inputVaultCredUid').value = portalEntry.uid || '';
        document.getElementById('inputVaultCredUsername').value = portalEntry.username || '';
        document.getElementById('inputVaultCredPassword').value = portalEntry.password || '';
        document.getElementById('inputVaultCredNote').value = portalEntry.note || '';
        document.getElementById('vaultCredentialModal')?.classList.remove('hidden');
      });
      actions.appendChild(btnEdit);

      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer';
      btnDel.innerHTML = '<span class="material-symbols-outlined text-[14px]">delete</span>';
      btnDel.addEventListener('click', async () => {
        const nextPayload = deletePortalCredential(this.unlockedPayload, record.id, portalEntry.id);
        await this._persistPayload(nextPayload);
        toast.show('Removed', `Deleted ${portalEntry.portal} entry for ${record.name}.`, 'info');
      });
      actions.appendChild(btnDel);

      row.appendChild(info);
      row.appendChild(actions);
      listEl.appendChild(row);
    });

    if (pagBar) {
      pagBar.classList.toggle('hidden', flat.length <= this.pageSize);
      const infoEl = document.getElementById('vaultPaginationInfo');
      if (infoEl) infoEl.textContent = `Showing ${startIdx + 1}–${Math.min(startIdx + slice.length, flat.length)} of ${flat.length} logins`;
      const prevBtn = document.getElementById('btnVaultPagePrev');
      const nextBtn = document.getElementById('btnVaultPageNext');
      if (prevBtn) prevBtn.disabled = this.page <= 0;
      if (nextBtn) nextBtn.disabled = this.page >= totalPages - 1;
    }
  }
}
