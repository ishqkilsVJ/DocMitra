/**
 * DocMitra Shell Command Dashboard Controller
 * Displays live workstation stats (Students, Docs, Presets, Named Print Sets),
 * estimated Time Saved telemetry, quick tool launch cards, and GitHub update alerts.
 */

import { masterRegistry } from '../core/master-registry.js';
import { DOCMITRA_BUILD_INFO } from '../core/build-info.js';
import { loadUserStats, updateDashboardDisplay } from '../services/analytics-service.js';

export function buildDashboardMetricsSnapshot(registry = masterRegistry, stats = null) {
  const s = stats || loadUserStats();
  const students = typeof registry?.getStudents === 'function' ? registry.getStudents() : [];
  const docs = typeof registry?.getDocuments === 'function' ? registry.getDocuments() : [];
  const presetsMap = typeof registry?.getPresetsMap === 'function' ? registry.getPresetsMap() : {};
  const presetsCount = presetsMap && typeof presetsMap === 'object' ? Object.keys(presetsMap).length : 0;
  const printSets = typeof registry?.getNamedPrintSets === 'function' ? registry.getNamedPrintSets() : [];
  const linkedRules = typeof registry?.getLinkedRules === 'function' ? registry.getLinkedRules() : [];
  const recycleBinCount = typeof registry?.getMasterRecycleBinCounts === 'function'
    ? registry.getMasterRecycleBinCounts().total
    : (Array.isArray(registry?.getDeletedStudents?.()?.students) ? registry.getDeletedStudents().students.length : 0);

  const completedStudents = students.filter(st => {
    const status = String(st?.docStatus || '').toLowerCase();
    return status === 'complete' || status === 'completed';
  }).length;

  return {
    studentsCount: students.length,
    completedStudents,
    docsCount: docs.length,
    presetsCount,
    printSetsCount: printSets.length,
    linkedRulesCount: linkedRules.length,
    recycleBinCount,
    renamedCount: Number(s?.renamedCount || 0),
    pdfProcessedCount: Number(s?.pdfProcessedCount || 0),
    imagesProcessedCount: Number(s?.imagesProcessedCount || 0),
    batchPrintSetsCount: Number(s?.printSetsCount || 0)
  };
}

export class DashboardUIManager {
  constructor(navManager, settingsModalManager, updaterService) {
    this.nav = navManager;
    this.settingsModal = settingsModalManager;
    this.updater = updaterService;
  }

  init() {
    this.rootEl = document.getElementById('view-dashboard');
    if (!this.rootEl) return;

    this._bindActions();
    this.refresh();

    if (typeof window !== 'undefined') {
      window.addEventListener('docmitra:update-status', (e) => this._renderUpdateBanner(e.detail));
      window.addEventListener('storage', () => this.refresh());
    }
  }

  _bindActions() {
    this.rootEl.querySelectorAll('[data-dash-launch]').forEach(card => {
      card.addEventListener('click', () => {
        const view = card.getAttribute('data-dash-launch');
        if (view && this.nav) {
          this.nav.switchView(view);
        }
      });
    });

    const btnMasterHub = document.getElementById('dashBtnMasterHub');
    if (btnMasterHub) {
      btnMasterHub.addEventListener('click', () => {
        if (typeof window !== 'undefined') window.masterHubUI?.open('students');
      });
    }

    const btnSettings = document.getElementById('dashBtnSettings');
    if (btnSettings) {
      btnSettings.addEventListener('click', () => {
        if (this.settingsModal) this.settingsModal.open();
      });
    }

    const btnInstallNow = document.getElementById('dashBtnOpenUpdates');
    if (btnInstallNow) {
      btnInstallNow.addEventListener('click', () => {
        if (this.settingsModal) {
          this.settingsModal.open();
          const aboutBtn = document.querySelector('.settings-subnav-btn[data-target-section="settings-section-about"]');
          if (aboutBtn) aboutBtn.click();
        }
      });
    }
  }

  refresh() {
    updateDashboardDisplay();
    const metrics = buildDashboardMetricsSnapshot(masterRegistry);

    const setTxt = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(value);
    };

    setTxt('dashBuildBadge', `${DOCMITRA_BUILD_INFO.checkpoint} • v${DOCMITRA_BUILD_INFO.version}`);
    setTxt('dashStudentsCount', metrics.studentsCount);
    setTxt('dashStudentsCompletedSub', `${metrics.completedStudents} Completed Records`);
    setTxt('dashDocsCount', metrics.docsCount);
    setTxt('dashPresetsCount', `${metrics.presetsCount} Presets • ${metrics.linkedRulesCount} Links`);
    setTxt('dashPrintSetsCount', metrics.printSetsCount);
    setTxt('dashPrintSetsSub', 'Saved Matrix Print Sets');
    setTxt('dashRegSummary', `${metrics.studentsCount} Students • ${metrics.recycleBinCount} Bin`);

    if (this.updater) {
      this._renderUpdateBanner({
        updateAvailable: this.updater.updateAvailable,
        latestTag: String(this.updater.latestRelease?.tag_name || '').trim(),
        currentCheckpoint: DOCMITRA_BUILD_INFO.checkpoint
      });
    }
  }

  _renderUpdateBanner(detail) {
    const banner = document.getElementById('dashUpdateAlertBanner');
    const titleEl = document.getElementById('dashUpdateAlertTitle');
    const subEl = document.getElementById('dashUpdateAlertSub');
    if (!banner) return;

    if (detail?.updateAvailable) {
      banner.classList.remove('hidden');
      if (titleEl) titleEl.textContent = `New Update Available: ${detail.latestTag || 'Latest Release'}`;
      if (subEl) subEl.textContent = '1-Click GitHub Self-Update ready in Settings -> About Us (zero data loss).';
    } else {
      banner.classList.add('hidden');
    }
  }
}
