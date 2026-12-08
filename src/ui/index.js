/**
 * DocMitra UI Shell Main Entrypoint
 * Coordinates view navigation, settings modal, toast notifications, and placeholder actions.
 * STRICT RULE: UI rendering & navigation only. No business logic.
 */

import { NavigationManager } from './navigation.js';
import { SettingsModalManager } from './modal.js';
import { DashboardUIManager } from './dashboard-ui.js';
import { wirePlaceholderActions } from './placeholders.js';
import { toast } from '../../shared/toast.js';
import { masterRegistry } from '../core/master-registry.js';
import { initMasterHubUI } from './master-hub-ui.js';
import { initRenamerUI } from '../../tools/rename_tool/rename_tool_ui.js';
import { initPdfStudioUI } from '../../tools/pdf_studio/pdf_studio_ui.js';
import { initImageStudioUI } from './image-studio-ui.js';
import { initPrintStudioUI } from '../../tools/print_studio/print_studio_ui.js';
import { initFollowUpUI } from './followup-ui.js';
import { initDocumentRegisterUI } from '../../tools/document_register/document_register_ui.js';
import { initExtraToolsUI } from '../../tools/extra_tools/extra_tools_ui.js';
import { updaterService } from '../services/updater-service.js';
import { DocMitraDropdown } from '../../shared/dm_dropdown.js';

function isLocalBrowserDevQa() {
  if (typeof window === 'undefined') return false;
  if (window.__TAURI__ || window.__TAURI_INTERNALS__) return false;
  const proto = String(window.location?.protocol || '');
  const host = String(window.location?.hostname || '');
  if (proto === 'tauri:' || host.endsWith('tauri.localhost')) return false;
  return host === 'localhost' || host === '127.0.0.1';
}

export function initAppShell() {
  // Initialize Single-Source Master Registry FIRST before any module loads
  masterRegistry.init();
  if (typeof window !== 'undefined') {
    window.masterRegistry = masterRegistry;
  }

  // Initialize View Navigation
  const nav = new NavigationManager();
  nav.init();

  // Initialize Settings Modal & UI
  const modal = new SettingsModalManager();
  modal.init();
  const masterHubUI = initMasterHubUI();
  const dashboardUI = new DashboardUIManager(nav, modal, updaterService);
  dashboardUI.init();
  if (typeof window !== 'undefined') {
    window.dashboardUI = dashboardUI;
  }

  // Initialize Bulk Renamer UI
  const renamerUI = initRenamerUI();
  if (typeof window !== 'undefined') {
    window.renamerUI = renamerUI;
    if (isLocalBrowserDevQa() && window.location.search.includes('test_loaded=1')) {
      setTimeout(() => {
        renamerUI.state.folder = { name: 'Vijay_Ramesh_Yadav', path: 'E:/Students/Vijay_Ramesh_Yadav' };
        renamerUI.state.studentName = 'Vijay Ramesh Yadav';
        renamerUI.state.files = [
          { name: '10th_marksheet.pdf', size: 184320, ext: '.pdf', status: 'pending', targetName: '10TH MARKSHEET VIJAY RAMESH YADAV.pdf', isRenamed: false, matchConfidence: 95 },
          { name: 'adhar_card.pdf', size: 215040, ext: '.pdf', status: 'pending', targetName: 'AADHAAR CARD VIJAY RAMESH YADAV.pdf', isRenamed: false, matchConfidence: 90 },
          { name: 'photo_scan.jpg', size: 95400, ext: '.jpg', status: 'pending', targetName: 'PHOTO VIJAY RAMESH YADAV.jpg', isRenamed: false, matchConfidence: 95 }
        ];
        renamerUI.state.currentIndex = 0;
        renamerUI.renderQueue();
      }, 200);
    }
  }

  // Close any open portal dropdowns on view switch (keep Bulk Renamer queue intact)
  nav.onViewChange = (viewName) => {
    DocMitraDropdown.closeAll();
    if (viewName === 'dashboard') {
      dashboardUI.refresh();
    }
  };

  // Initialize PDF Studio UI
  const pdfStudioUI = initPdfStudioUI();

  // Initialize Image Studio UI
  const imageStudioUI = initImageStudioUI();

  // Initialize Print Studio UI
  const printStudioUI = initPrintStudioUI();

  // Initialize Follow-up Desk UI
  const followUpUI = initFollowUpUI();

  // Initialize Document Register UI
  const documentRegisterUI = initDocumentRegisterUI();
  if (typeof window !== 'undefined') {
    window.documentRegisterUI = documentRegisterUI;
  }

  // Initialize Extra Tools UI (Copy-Paste Manager & Always-On-Top Floating Dock)
  const extraToolsUI = initExtraToolsUI();
  if (typeof window !== 'undefined') {
    window.extraToolsUI = extraToolsUI;
  }

  // Wire Placeholder Action Buttons to Toast
  wirePlaceholderActions();

  // Initialize GitHub Checkpoint Self-Updater (Settings -> About Us)
  updaterService.init();
  if (typeof window !== 'undefined') {
    window.updaterService = updaterService;
  }

  // Theme Toggle Button (with persistent light/dark preference)
  const themeBtn = document.getElementById('themeToggleBtn');
  try {
    if (localStorage.getItem('docmitra_theme') === 'dark') {
      document.documentElement.classList.add('dark');
    }
  } catch (_) {}
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      document.documentElement.classList.toggle('dark');
      const isDark = document.documentElement.classList.contains('dark');
      try { localStorage.setItem('docmitra_theme', isDark ? 'dark' : 'light'); } catch (_) {}
      toast.show(isDark ? 'Dark Theme Enabled' : 'Light Theme Enabled', 'UI Preference Updated', 'info');
    });
  }

  // Initialize Global Custom Dropdown Standard across all views, modals & dynamic selects
  DocMitraDropdown.observe(document.body);

  console.info('[DocMitra] UI Shell & Modules initialized successfully.');
}

// Auto-run if DOM is ready, or wait for DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAppShell);
} else {
  initAppShell();
}
