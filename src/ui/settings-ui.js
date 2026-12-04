/**
 * DocMitra System Rules & Settings UI Binding
 * Wires canonical rules, 21 shortcuts, Maharashtra checklists, and validated JSON backup.
 * STRICT RULES:
 * 1. Zero dynamic innerHTML (safe DOM creation methods only).
 * 2. Never suppress or override window.alert.
 * 3. Strict schema validation on Settings Import.
 * 4. LocalStorage + IndexedDB persistence via storage-service.
 */

import { toast } from './toast.js';
import { loadSettings, saveSettings, loadDocumentPresets } from '../services/storage-service.js';
import { exportSettingsToFile, importSettingsFromFile } from '../services/export-import-service.js';

export class SettingsUIManager {
  constructor() {
    this.state = null;
    this.initialState = null;
    this.activeChecklist = 'MAHA DBT FORM';
  }

  async init() {
    await this.loadState();
    this._bindButtons();
    console.info('[DocMitra Settings] Settings UI manager initialized.');
  }

  async loadState() {
    this.state = loadSettings();
    try {
      const presets = await loadDocumentPresets();
      if (presets && presets.forms && Object.keys(presets.forms).length > 0) {
        this.state.checklists = presets.forms;
      }
    } catch (e) {
      console.warn('[SettingsUI] Could not load presets from server:', e);
    }
    this.initialState = JSON.parse(JSON.stringify(this.state));
  }

  _bindButtons() {
    // Export Settings JSON button
    const btnExport = document.getElementById('btnExportSettingsJSON');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        try {
          exportSettingsToFile(this.state);
          toast.show('Settings Exported', 'Configuration JSON file downloaded.', 'success');
        } catch (err) {
          toast.show('Export Error', err.message, 'error');
        }
      });
    }

    // Import Settings JSON trigger
    const btnImport = document.getElementById('btnTriggerImportJSON');
    const inputImport = document.getElementById('inputImportSettingsJSON');
    if (btnImport && inputImport) {
      btnImport.addEventListener('click', () => inputImport.click());
      inputImport.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
          await importSettingsFromFile(file, this.state);
          saveSettings(this.state);
          this.initialState = JSON.parse(JSON.stringify(this.state));
          toast.show('Import Successful', 'System configuration restored and verified.', 'success');
        } catch (err) {
          toast.show('Import Failed', err.message || 'Invalid settings JSON format.', 'error');
        } finally {
          inputImport.value = '';
        }
      });
    }
  }

}

export function initSettingsUI() {
  const manager = new SettingsUIManager();
  manager.init();
  return manager;
}
