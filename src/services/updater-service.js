/**
 * DocMitra Self-Update Service (GitHub Releases + Checkpoint Sync)
 * Checks github.com/ishqkilsVJ/DocMitra/releases/latest, compares CP-XXX numbers
 * (so skipping 15+ checkpoints still jumps straight to the latest build),
 * and performs atomic self-replacing app.exe installation via Rust Tauri commands.
 */

import { DOCMITRA_BUILD_INFO } from '../core/build-info.js';
import { toast } from '../../shared/toast.js';

export const CURRENT_VERSION = DOCMITRA_BUILD_INFO.version;
export const CURRENT_CHECKPOINT = DOCMITRA_BUILD_INFO.checkpoint;
export const GITHUB_REPO = DOCMITRA_BUILD_INFO.repo;
const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=1`;

export function parseCheckpointNumber(tagOrName) {
  const m = String(tagOrName || '').match(/CP-(\d+)/i);
  if (m) return parseInt(m[1], 10);
  return 0;
}

export function isNewerCheckpointOrVersion(currentCp, currentVer, remoteTag, remoteName = '') {
  const curCpNum = parseCheckpointNumber(currentCp);
  const remCpNum = Math.max(parseCheckpointNumber(remoteTag), parseCheckpointNumber(remoteName));
  if (remCpNum > 0 && curCpNum > 0) {
    return remCpNum > curCpNum;
  }

  const cleanRemote = String(remoteTag || '').replace(/^v/i, '').trim();
  const cParts = String(currentVer || '0.0.0').split('.').map(n => parseInt(n, 10) || 0);
  const rParts = cleanRemote.split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(cParts.length, rParts.length); i++) {
    const c = cParts[i] || 0;
    const r = rParts[i] || 0;
    if (r > c) return true;
    if (r < c) return false;
  }
  return false;
}

export function normalizeGitHubReleasePayload(raw) {
  if (!raw) return { _notFound: true };
  if (Array.isArray(raw)) {
    return raw.length > 0 ? raw[0] : { _notFound: true };
  }
  if (raw._notFound || String(raw.message || '').toLowerCase() === 'not found') {
    return { _notFound: true };
  }
  return raw;
}

class UpdaterService {
  constructor() {
    this.latestRelease = null;
    this.updateAvailable = false;
    this.downloadUrl = '';
    this.isChecking = false;
    this.isInstalling = false;
    this.lastStatus = 'idle';
  }

  init() {
    this.aboutBadgeEl = document.getElementById('settingsAboutUpdateDot');
    this.headerDotEl = document.getElementById('headerSettingsUpdateDot');
    this.settingsBtnEl = document.getElementById('openSettingsBtn');
    this.checkBtn = document.getElementById('checkUpdatesSettingsBtn');
    this.applyBtn = document.getElementById('applyUpdateBtn');
    this.statusBox = document.getElementById('updateStatusContainer');
    this.statusText = document.getElementById('updateStatusText');
    this.changelogSection = document.getElementById('updateChangelogSection');
    this.changelogText = document.getElementById('updateChangelogText');
    this.currentVerEl = document.getElementById('updateCurrentVersionText');
    this.headerVersionPill = document.getElementById('appHeaderVersionPill');
    this.aboutVersionPill = document.getElementById('aboutInstalledVersionBadge');
    this.splashVersionPill = document.getElementById('splashVersionBadge');

    this._syncInstalledLabels();
    this._setUpdateBadge(false);

    if (this.checkBtn) {
      this.checkBtn.addEventListener('click', () => this.checkForUpdates(true));
    }
    if (this.applyBtn) {
      this.applyBtn.addEventListener('click', () => this.applyInAppUpdate());
    }

    // Re-check gently when user opens Settings -> About Us
    document.querySelectorAll('.settings-subnav-btn[data-target-section="settings-section-about"]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this.latestRelease && !this.isChecking) {
          this.checkForUpdates(false);
        }
      });
    });

    // Non-intrusive background startup check after 3 seconds (skipped in ?test_mode=1)
    const isTestMode = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('test_mode') === '1';
    if (!isTestMode) {
      setTimeout(() => {
        this.checkForUpdates(false);
      }, 3000);
    }
  }

  _syncInstalledLabels() {
    const label = `${CURRENT_CHECKPOINT} (v${CURRENT_VERSION})`;
    if (this.currentVerEl) {
      this.currentVerEl.textContent = `Installed: ${label}`;
    }
    if (this.headerVersionPill) {
      this.headerVersionPill.textContent = `v${CURRENT_VERSION}`;
      this.headerVersionPill.title = `Installed Build: ${label}`;
    }
    if (this.aboutVersionPill) {
      this.aboutVersionPill.textContent = `Desktop ${label}`;
    }
    if (this.splashVersionPill) {
      this.splashVersionPill.textContent = `v${CURRENT_VERSION}`;
    }
  }

  _emitStatus() {
    if (typeof window === 'undefined') return;
    try {
      window.dispatchEvent(new CustomEvent('docmitra:update-status', {
        detail: {
          updateAvailable: this.updateAvailable,
          latestTag: String(this.latestRelease?.tag_name || this.latestRelease?.name || '').trim(),
          downloadUrl: this.downloadUrl,
          lastStatus: this.lastStatus,
          currentCheckpoint: CURRENT_CHECKPOINT,
          currentVersion: CURRENT_VERSION
        }
      }));
    } catch (_) {}
  }

  _setUpdateBadge(visible) {
    const show = Boolean(visible);
    if (this.aboutBadgeEl) {
      this.aboutBadgeEl.classList.toggle('hidden', !show);
    }
    if (this.headerDotEl) {
      this.headerDotEl.classList.toggle('hidden', !show);
    }
    if (this.settingsBtnEl) {
      this.settingsBtnEl.classList.toggle('ring-2', show);
      this.settingsBtnEl.classList.toggle('ring-rose-500/50', show);
    }
    this._emitStatus();
  }

  async _fetchLatestReleaseMetadata() {
    const invoke = typeof window !== 'undefined'
      ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
      : null;

    if (typeof invoke === 'function') {
      try {
        const rawJson = await invoke('fetch_latest_github_release', { repo: GITHUB_REPO });
        return normalizeGitHubReleasePayload(JSON.parse(rawJson));
      } catch (nativeErr) {
        console.warn('[DocMitra Updater] Native release fetch fallback to browser fetch:', nativeErr);
      }
    }

    const resp = await fetch(GITHUB_RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store'
    });
    if (resp.status === 404) {
      return { _notFound: true };
    }
    if (!resp.ok) {
      throw new Error(`GitHub API HTTP ${resp.status}`);
    }
    return normalizeGitHubReleasePayload(await resp.json());
  }

  async checkForUpdates(isUserInitiated = false) {
    if (this.isInstalling) return;
    if (this.isChecking) {
      if (isUserInitiated) {
        this._promoteUserFeedback = true;
        if (this.statusText) {
          this.statusText.innerHTML = 'Checking GitHub Releases for latest DocMitra checkpoint...';
        }
      }
      return;
    }
    this.isChecking = true;
    this._promoteUserFeedback = Boolean(isUserInitiated);
    this._syncInstalledLabels();

    if (isUserInitiated && this.statusText) {
      this.statusText.innerHTML = 'Checking GitHub Releases for latest DocMitra checkpoint...';
      if (this.changelogSection) this.changelogSection.classList.add('hidden');
      if (this.applyBtn) this.applyBtn.classList.add('hidden');
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.isChecking = false;
      this.lastStatus = 'offline';
      this._emitStatus();
      if (this.statusText) {
        this.statusText.innerHTML = '<strong>You are currently offline.</strong> Connect to the internet and try again.';
      }
      return;
    }

    try {
      const data = await this._fetchLatestReleaseMetadata();
      if (data && data._notFound) {
        this.updateAvailable = false;
        this.lastStatus = 'up-to-date';
        this._setUpdateBadge(false);
        if (this.statusText) {
          this.statusText.innerHTML = `<strong>Up to date (${CURRENT_CHECKPOINT} • v${CURRENT_VERSION}).</strong> No newer release published yet.`;
        }
        return;
      }

      this.latestRelease = data;
      const remoteTag = String(data.tag_name || data.name || '').trim();
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const exeAsset = assets.find(a => a.name && a.name.toLowerCase().endsWith('.exe'));
      this.downloadUrl = exeAsset ? exeAsset.browser_download_url : '';

      const hasNewer = isNewerCheckpointOrVersion(CURRENT_CHECKPOINT, CURRENT_VERSION, remoteTag, data.name);

      if (hasNewer && this.downloadUrl) {
        this.updateAvailable = true;
        this.lastStatus = 'update-available';
        this._setUpdateBadge(true);

        if (this.statusText) {
          this.statusText.innerHTML = `<strong>New Update Ready: ${this._escape(remoteTag)}</strong> — Full desktop build ready (includes all missed checkpoints & UI updates).`;
        }
        if (this.changelogSection && this.changelogText) {
          this.changelogText.textContent = data.body || `Includes latest DocMitra updates up to ${remoteTag}.`;
          this.changelogSection.classList.remove('hidden');
        }
        if (this.applyBtn) {
          this.applyBtn.classList.remove('hidden');
          this.applyBtn.disabled = false;
          this.applyBtn.textContent = `Download & Install ${remoteTag}`;
        }
        if (!this._promoteUserFeedback) {
          toast.show('Update Available', `New DocMitra ${remoteTag} ready in Settings -> About Us`, 'info');
        }
      } else {
        this.updateAvailable = false;
        this.lastStatus = 'up-to-date';
        this._setUpdateBadge(false);
        if (this.applyBtn) this.applyBtn.classList.add('hidden');
        if (this.statusText) {
          const latestLabel = remoteTag || CURRENT_CHECKPOINT;
          this.statusText.innerHTML = `<strong>You are up to date (${CURRENT_CHECKPOINT} • v${CURRENT_VERSION}).</strong> Latest GitHub release is ${this._escape(latestLabel)}.`;
        }
      }
    } catch (err) {
      console.warn('[DocMitra Updater] Check failed:', err);
      this.lastStatus = 'error';
      this._emitStatus();
      if (this._promoteUserFeedback && this.statusText) {
        this.statusText.innerHTML = `<strong>Update check failed:</strong> ${this._escape(err.message || 'Check internet connection')}`;
      }
    } finally {
      this.isChecking = false;
      this._promoteUserFeedback = false;
    }
  }

  async applyInAppUpdate() {
    if (this.isInstalling || !this.downloadUrl) return;

    const invoke = typeof window !== 'undefined'
      ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
      : null;

    if (typeof invoke !== 'function') {
      window.open(this.downloadUrl, '_blank', 'noopener');
      toast.show('Browser Mode', 'Opened latest DocMitra-app.exe download link.', 'info');
      return;
    }

    const remoteTag = String(this.latestRelease?.tag_name || 'Latest').trim();
    this.isInstalling = true;
    if (this.applyBtn) {
      this.applyBtn.disabled = true;
      this.applyBtn.textContent = `Downloading & Installing ${remoteTag}...`;
    }
    if (this.checkBtn) this.checkBtn.disabled = true;
    if (this.statusText) {
      this.statusText.innerHTML = `<strong>Downloading ${this._escape(remoteTag)}...</strong> Please wait — DocMitra will restart automatically in a moment (all saved data stays safe).`;
    }

    try {
      await invoke('download_and_install_app_update', { downloadUrl: this.downloadUrl });
      toast.show('Update Ready', `Applying ${remoteTag} and restarting DocMitra...`, 'success');
    } catch (err) {
      console.error('[DocMitra Updater] Install failed:', err);
      this.isInstalling = false;
      if (this.checkBtn) this.checkBtn.disabled = false;
      if (this.applyBtn) {
        this.applyBtn.disabled = false;
        this.applyBtn.textContent = `Retry Install ${remoteTag}`;
      }
      if (this.statusText) {
        this.statusText.innerHTML = `<strong>Update failed:</strong> ${this._escape(err.message || String(err))}`;
      }
      toast.show('Update Failed', err.message || 'Could not install update', 'error');
    }
  }

  _escape(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

export const updaterService = new UpdaterService();
