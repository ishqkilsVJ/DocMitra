/**
 * DocMitra Document Print Studio UI Controller
 * 100% Offline Local Workstation:
 * - Preset-Filtered Batch Loading (Browse Folder / Select All -> Auto-Match & Order)
 * - Manual Append (PDF, JPG, PNG)
 * - Real PDF.js High-DPI Canvas & Image A4 Sheet Preview + Zoom + Rotation
 * - Synchronized Pointer Drag-and-Drop on BOTH Queue List & Bottom Horizontal Sheets Strip
 * - Print Studio Settings Modal (Create / Copy / Rename / Delete Presets + Document Keywords)
 * - 1-to-1 Native Chrome/Windows A4 Print Dispatch (window.print())
 *
 * STRICT RULES: Zero dynamic innerHTML (safe DOM creation only); zero dummy data.
 */

import { toast } from '../../shared/toast.js';
import {
  tryLaunchChromePrint,
  prewarmChromePrintCss,
  createPrintProgressController
} from '../../shared/chrome-print.js';
import { masterRegistry } from '../../src/core/master-registry.js';
import {
  selectNativeFiles,
  readBinaryFile
} from '../../shared/native-bridge.js';
import printStudioMarkup from './print_studio.html?raw';
import {
  PrintStudioEngine,
  isPrintableFile,
  canonicalizeDocKey,
  isPresetRuleMatch
} from './print_studio_logic.js';

function createEl(tag, className = '', text = null) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== null && text !== undefined) el.textContent = text;
  return el;
}

function restoreScrollPosition(el, savedTop) {
  if (!el) return;
  const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
  el.scrollTop = Math.min(Math.max(0, savedTop || 0), maxScroll);
}

export class PrintStudioUIManager {
  constructor() {
    this.engine = new PrintStudioEngine();
    this.documents = []; // [{ id, name, path, ext, docType, studentName, url, fileObj, bytes, pdfDoc, thumbUrl, pageNumber, totalPages, rotation }]
    this.lastLoadedRawFiles = [];
    this.activeDocIndex = 0;
    this.activePdfInnerPage = 1;
    this.zoomLevel = 100;
    this.isPrinting = false;
    this.settingsEditPresetName = '';
    this.editingPoolDocId = null;
    this.setsEnabled = false;
    this.activeNamedSetId = '';
    this.matrixEditContext = null;
    this.activeSetConfig = null;
    this.draftSetConfig = null;
    this._mediaLoadSeq = 0;
    this.presetModeEnabled = true;
  }

  init() {
    this.engine.init();
    this.settingsEditPresetName = this.engine.activePreset;
    this.setsEnabled = false;
    this.activeNamedSetId = '';
    this.activeSetConfig = this.engine.normalizeSetConfig({ setCount: 1, insertSeparator: false, sets: [{ label: 'Set 1', excludedDocs: [] }] });
    this.previewZoomScale = 0.72;
    this._bindControls();
    this._bindMultiSetModal();
    this._bindPrintPreviewModal();
    this._bindKeyboardShortcuts();
    this.renderPresetSelector();
    this._syncPresetModeUi();
    this._updateMultiSetButtonBadge();
    this.renderDocumentList();
    this.renderActivePreview();
    this.renderThumbnails();
    setTimeout(() => prewarmChromePrintCss('print-studio-scope'), 120);

    window.addEventListener('docmitra:master-changed', () => {
      this.engine.loadDocPool();
      this.engine.loadPresets();
      this.engine.loadSetConfigs();
      if (this.activeNamedSetId) {
        const latestNamed = masterRegistry.getNamedPrintSetById(this.activeNamedSetId);
        if (latestNamed) {
          this.activeSetConfig = this.engine.normalizeSetConfig(latestNamed);
        } else {
          this.activeNamedSetId = '';
          this.setsEnabled = false;
          this.activeSetConfig = this.engine.normalizeSetConfig({ setCount: 1, insertSeparator: false, sets: [{ label: 'Set 1', excludedDocs: [] }] });
        }
      }
      this.renderPresetSelector();
      this._updateMultiSetButtonBadge();
      this.renderDocumentList();
    });
    console.info('[DocMitra Print Studio] Print Studio V3.4 Master-Synced Workstation initialized.');
  }

  /* ========================================================================
     1. Toolbar, Controls & Keyboard Bindings
     ======================================================================== */

  _bindControls() {
    const presetSelect = document.getElementById('sequencePresetSelect');
    if (presetSelect) {
      presetSelect.addEventListener('change', (e) => {
        const chosen = e.target.value;
        this.engine.setActivePreset(chosen);
        this.settingsEditPresetName = chosen;
        this.setsEnabled = false;
        this.activeNamedSetId = '';
        this.activeSetConfig = this.engine.normalizeSetConfig({ setCount: 1, insertSeparator: false, sets: [{ label: 'Set 1', excludedDocs: [] }] });
        this._updateMultiSetButtonBadge();

        if (this.lastLoadedRawFiles.length > 0) {
          this.loadFilesUsingActivePreset(this.lastLoadedRawFiles, true);
        } else if (this.documents.length > 0) {
          this.resequenceCurrentQueueByPreset();
        } else {
          this.renderDocumentList();
          toast.show('Preset Selected', chosen, 'info');
        }
      });
    }

    document.getElementById('printPresetModeToggleBtn')?.addEventListener('click', () => this.togglePresetMode());
    document.getElementById('addAutoSeqBtn')?.addEventListener('click', () => {
      if (this.presetModeEnabled) this.handleSmartPresetLoad();
    });
    document.getElementById('addAsIsBtn')?.addEventListener('click', () => this.handleManualAddFiles());
    document.getElementById('printMissingRescanBtn')?.addEventListener('click', () => {
      if (this.presetModeEnabled) this.handleSmartPresetLoad();
    });
    document.getElementById('btnSavePreset')?.addEventListener('click', () => this.handleSaveExistingPreset());
    document.getElementById('btnSaveNewPreset')?.addEventListener('click', () => this.handleSaveCurrentQueueAsPreset());

    document.getElementById('clearQueueBtn')?.addEventListener('click', () => this.handleClearQueue());

    document.getElementById('zoomInBtn')?.addEventListener('click', () => {
      this.zoomLevel = Math.min(200, this.zoomLevel + 10);
      this._applyZoomTransform();
    });
    document.getElementById('zoomOutBtn')?.addEventListener('click', () => {
      this.zoomLevel = Math.max(50, this.zoomLevel - 10);
      this._applyZoomTransform();
    });
    document.getElementById('fitScreenBtn')?.addEventListener('click', () => {
      this.zoomLevel = 100;
      this._applyZoomTransform();
    });

    document.getElementById('rotateSheetBtn')?.addEventListener('click', async () => {
      const current = this.documents[this.activeDocIndex];
      if (!current) return;
      current.rotation = (current.rotation + 90) % 360;
      current.thumbUrl = '';
      this._invalidateDocRenderCache(current);
      await this._hydrateDocMedia(current);
      this.renderThumbnails();
      await this.renderActivePreview();
    });

    document.getElementById('prevPageBtn')?.addEventListener('click', () => {
      if (this.activeDocIndex > 0) {
        this.activeDocIndex--;
        this.activePdfInnerPage = 1;
        this.renderDocumentList();
        this.renderActivePreview();
        this.renderThumbnails();
      }
    });
    document.getElementById('nextPageBtn')?.addEventListener('click', () => {
      if (this.activeDocIndex < this.documents.length - 1) {
        this.activeDocIndex++;
        this.activePdfInnerPage = 1;
        this.renderDocumentList();
        this.renderActivePreview();
        this.renderThumbnails();
      }
    });

    document.getElementById('printPdfSubPrevBtn')?.addEventListener('click', () => {
      if (this.activePdfInnerPage > 1) {
        this.activePdfInnerPage--;
        this.renderActivePreview();
      }
    });
    document.getElementById('printPdfSubNextBtn')?.addEventListener('click', () => {
      const cur = this.documents[this.activeDocIndex];
      const maxP = cur?.totalPages || 1;
      if (this.activePdfInnerPage < maxP) {
        this.activePdfInnerPage++;
        this.renderActivePreview();
      }
    });

    document.getElementById('primaryPrintBtn')?.addEventListener('click', () => this.handlePrint());
    document.getElementById('printMultiSetBtn')?.addEventListener('click', () => this.openMultiSetModal());
    document.getElementById('printMultiSetToggleOffBtn')?.addEventListener('click', () => {
      this.setsEnabled = false;
      this.activeNamedSetId = '';
      this.activeSetConfig = this.engine.normalizeSetConfig({ setCount: 1, insertSeparator: false, sets: [{ label: 'Set 1', excludedDocs: [] }] });
      this._updateMultiSetButtonBadge();
      toast.show('Sets OFF', 'Multi-Set printing turned OFF (standard 1x queue).', 'info');
    });
  }

  renderStudentSelector() {
    // Student selector intentionally removed from Print Studio (Document-Only Tool)
  }

  _bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      const promptModal = document.getElementById('printCustomPromptModal');
      if (promptModal && !promptModal.classList.contains('hidden')) {
        return;
      }
      const multiSetModal = document.getElementById('printMultiSetModal');
      if (multiSetModal && !multiSetModal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeMultiSetModal();
        }
        return;
      }

      const printView = document.getElementById('view-print-studio');
      if (!printView || printView.classList.contains('hidden')) return;

      const previewModal = document.getElementById('printStudioPreviewModal');
      if (previewModal && !previewModal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closePrintPreviewModal();
        } else if ((e.ctrlKey && (e.key === 'p' || e.key === 'P')) || e.key === 'F8') {
          e.preventDefault();
          this._executeNativePrint();
        }
        return;
      }

      if ((e.ctrlKey && (e.key === 'p' || e.key === 'P')) || e.key === 'F8') {
        e.preventDefault();
        this.handlePrint();
      }
    });
  }

  /* ========================================================================
     2. Preset Selection, Smart Preset Match Loading & Manual File Append
     ======================================================================== */

  renderPresetSelector() {
    const select = document.getElementById('sequencePresetSelect');
    if (select) {
      const frag = document.createDocumentFragment();
      this.engine.getPresetNames().forEach(key => {
        const count = (this.engine.presets[key] || []).length;
        const opt = createEl('option', '', `${key} (${count} Docs)`);
        opt.value = key;
        if (key === this.engine.activePreset) opt.selected = true;
        frag.appendChild(opt);
      });
      while (select.firstChild) select.removeChild(select.firstChild);
      select.appendChild(frag);
    }
  }

  async handleSmartPresetLoad() {
    try {
      const res = await selectNativeFiles(
        'Printable Documents (*.pdf;*.jpg;*.jpeg;*.png)|*.pdf;*.jpg;*.jpeg;*.png',
        `Smart Preset Load — Select All Files to Filter by ${this.engine.activePreset}`
      );
      if (!res?.success) {
        if (!res?.cancelled && !res?.alreadyOpen) toast.show('File Selection Error', res?.error || 'Failed to pick files.', 'error');
        return;
      }
      const files = (res.files || []).filter(f => isPrintableFile(f.name || f.path));
      if (files.length === 0) {
        toast.show('Unsupported Files', 'Select PDF, JPG, or PNG files only.', 'warning');
        return;
      }
      this.lastLoadedRawFiles = files;
      await this.loadFilesUsingActivePreset(files, false);
    } catch (err) {
      toast.show('Load Error', err.message, 'error');
    }
  }

  async loadFilesUsingActivePreset(rawFiles, fromPresetSwitch = false) {
    const result = this.engine.filterAndSequenceFiles(rawFiles, this.engine.activePreset);
    if (result.matchedEntries.length === 0) {
      this._invalidateAllDocCaches();
      this.documents = [];
      this.activeDocIndex = 0;
      this.activePdfInnerPage = 1;
      this.renderDocumentList();
      this.renderActivePreview();
      this.renderThumbnails();
      toast.show(
        'No Preset Matches',
        `0 of ${result.totalScanned} files matched "${result.presetName}". Use "Manual Add Files" or check Settings keywords.`,
        'warning'
      );
      return;
    }

    this._invalidateAllDocCaches();
    this.documents = result.matchedEntries.map((entry, idx) => this._buildDocEntry(entry.file, idx, {
      docType: entry.presetLabel || entry.matchedDocType,
      studentName: entry.studentName
    }));

    this.activeDocIndex = 0;
    this.activePdfInnerPage = 1;
    await this._hydrateAllQueueMedia();

    const skippedCount = result.skippedFiles.length;
    const prefix = fromPresetSwitch ? `Switched to ${result.presetName}` : `Smart Preset Load (${result.presetName})`;
    toast.show(
      prefix,
      `Loaded ${this.documents.length} matching docs in exact order${skippedCount > 0 ? ` (skipped ${skippedCount} non-preset files)` : ''}.`,
      'success'
    );
  }

  _sortDocumentsByActivePreset(preserveActiveId = true) {
    if (this.documents.length === 0) return;
    const rules = this.engine.getPresetDocs(this.engine.activePreset);
    const activeId = preserveActiveId ? this.documents[this.activeDocIndex]?.id : '';
    const resolveIdx = (docType) => {
      const direct = rules.findIndex(r => isPresetRuleMatch(r, docType) || canonicalizeDocKey(r) === canonicalizeDocKey(docType));
      if (direct !== -1) return direct;
      const linked = masterRegistry.findLinkedPresetRuleIndex(docType, rules);
      return linked.ruleIndex !== -1 ? linked.ruleIndex : 9999;
    };
    this.documents.sort((a, b) => resolveIdx(a.docType) - resolveIdx(b.docType));
    if (preserveActiveId && activeId) {
      const nextIdx = this.documents.findIndex(d => d.id === activeId);
      this.activeDocIndex = nextIdx !== -1 ? nextIdx : 0;
    } else {
      this.activeDocIndex = 0;
    }
    this.activePdfInnerPage = 1;
  }

  resequenceCurrentQueueByPreset() {
    if (this.documents.length === 0) return;
    this._sortDocumentsByActivePreset(false);
    this.renderDocumentList();
    this.renderActivePreview();
    this.renderThumbnails();
    setTimeout(() => prewarmChromePrintCss('print-studio-scope'), 120);
    toast.show('Sequence Updated', `Reordered queue by "${this.engine.activePreset}".`, 'success');
  }

  async handleManualAddFiles() {
    try {
      const res = await selectNativeFiles(
        'Printable Documents (*.pdf;*.jpg;*.jpeg;*.png)|*.pdf;*.jpg;*.jpeg;*.png',
        'Manual Add Files — Pick PDF, JPG, or PNG'
      );
      if (!res?.success) {
        if (!res?.cancelled && !res?.alreadyOpen) toast.show('Selection Error', res?.error || 'Could not select files.', 'error');
        return;
      }
      const files = (res.files || []).filter(f => isPrintableFile(f.name || f.path));
      if (files.length === 0) {
        toast.show('Invalid File Type', 'Only PDF, JPG, and PNG files are supported in Print Studio.', 'warning');
        return;
      }

      const startLen = this.documents.length;
      const seenFileSig = new Set(
        this.documents.map(d => String(d.path || d.name || '').toLowerCase().trim()).filter(Boolean)
      );
      const seenCanonDoc = new Set(
        this.documents
          .filter(d => Boolean(d.matchedType || d.docType))
          .map(d => canonicalizeDocKey(d.docType))
          .filter(Boolean)
      );

      const appended = [];
      let skippedDuplicates = 0;

      const sanitizedBatch = this.engine.sanitizeDocsForPreset([...this.documents, ...files]);
      const existingOffset = this.documents.length;

      files.forEach((file, i) => {
        const fileSig = String(file.path || file.name || '').toLowerCase().trim();
        const match = this.engine.resolveDocumentMatch(file.name);
        const resolvedDocType = match.matchedDocType || sanitizedBatch[existingOffset + i] || '';
        const canonType = resolvedDocType ? canonicalizeDocKey(resolvedDocType) : '';

        if ((fileSig && seenFileSig.has(fileSig)) || (this.presetModeEnabled && canonType && seenCanonDoc.has(canonType))) {
          skippedDuplicates++;
          return;
        }

        if (fileSig) seenFileSig.add(fileSig);
        if (this.presetModeEnabled && canonType) seenCanonDoc.add(canonType);

        appended.push(this._buildDocEntry(file, startLen + appended.length + i, {
          docType: canonicalizeDocKey(resolvedDocType) || sanitizedBatch[existingOffset + i] || file.name.replace(/\.[^/.]+$/, '').toUpperCase(),
          studentName: match.studentName || '',
          matchedType: this.presetModeEnabled ? Boolean(match.matchedDocType) : false
        }));
      });

      if (appended.length === 0) {
        if (skippedDuplicates > 0) {
          toast.show('Duplicate Skipped', 'Already in Queue. Use [-] 1 [+] on the row or Sets for extra copies.', 'warning');
        }
        return;
      }

      this.documents.push(...appended);
      if (this.presetModeEnabled) {
        this._sortDocumentsByActivePreset(startLen > 0);
      } else if (startLen === 0) {
        this.activeDocIndex = 0;
        this.activePdfInnerPage = 1;
      }
      await this._hydrateAllQueueMedia();
      toast.show(
        'Files Added',
        this.presetModeEnabled
          ? `Added & auto-sequenced ${appended.length} file(s) by "${this.engine.activePreset}"${skippedDuplicates > 0 ? ` (skipped ${skippedDuplicates} duplicate)` : ''}.`
          : `Added ${appended.length} file(s)${skippedDuplicates > 0 ? ` (skipped ${skippedDuplicates} duplicate)` : ''}.`,
        'success'
      );
    } catch (err) {
      toast.show('Add Error', err.message, 'error');
    }
  }

  _buildDocEntry(file, idx, meta = {}) {
    const ext = (file.ext || ('.' + String(file.name || '').split('.').pop())).toLowerCase();
    return {
      id: `print_doc_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: file.name || 'Document',
      path: file.path || file.name || '',
      ext,
      isPdf: ext === '.pdf',
      docType: meta.docType || String(file.name || 'Document').replace(/\.[^/.]+$/, '').toUpperCase(),
      studentName: meta.studentName || '',
      matchedType: meta.matchedType !== undefined ? Boolean(meta.matchedType) : true,
      url: file.url || '',
      fileObj: file.fileObj || null,
      bytes: null,
      pdfDoc: null,
      thumbUrl: '',
      totalPages: 1,
      rotation: 0,
      copies: Math.max(1, Math.min(5, parseInt(meta.copies, 10) || 1))
    };
  }

  handleClearQueue() {
    this._mediaLoadSeq++;
    this._invalidateAllDocCaches();
    this.documents = [];
    this.lastLoadedRawFiles = [];
    this.activeDocIndex = 0;
    this.activePdfInnerPage = 1;
    this.setsEnabled = false;
    this.activeNamedSetId = '';
    this.activeSetConfig = this.engine.normalizeSetConfig({ setCount: 1, insertSeparator: false, sets: [{ label: 'Set 1', excludedDocs: [] }] });
    this.draftSetConfig = null;
    this._updateMultiSetButtonBadge();
    this.renderDocumentList();
    this.renderActivePreview();
    this.renderThumbnails();
    setTimeout(() => prewarmChromePrintCss('print-studio-scope'), 120);
    toast.show('Queue Cleared', 'Files cleared. Ready for next student.', 'info');
  }

  togglePresetMode() {
    this.presetModeEnabled = !this.presetModeEnabled;
    this._syncPresetModeUi();

    if (this.presetModeEnabled) {
      if (this.documents.length > 0) {
        this.documents.forEach((doc) => {
          const match = this.engine.resolveDocumentMatch(doc.name || doc.docType);
          if (match?.matchedDocType) {
            doc.docType = match.matchedDocType;
            doc.matchedType = true;
          }
        });
        this.resequenceCurrentQueueByPreset();
      } else {
        this.renderDocumentList();
      }
      toast.show('Preset Mode ON', `Matching & auto-sequencing enabled for "${this.engine.activePreset}".`, 'success');
    } else {
      this.renderDocumentList();
      toast.show('Preset Mode OFF', 'Manual Quick Print active — existing queue kept in current order.', 'info');
    }
  }

  _syncPresetModeUi() {
    const isOn = Boolean(this.presetModeEnabled);
    const toggleBtn = document.getElementById('printPresetModeToggleBtn');
    const iconEl = document.getElementById('printPresetModeIcon');
    const labelEl = document.getElementById('printPresetModeLabel');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      toggleBtn.className = isOn
        ? 'px-2 py-1 rounded-lg text-[10.5px] uppercase tracking-wider font-extrabold flex items-center gap-1 shrink-0 border transition-all cursor-pointer bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
        : 'px-2 py-1 rounded-lg text-[10.5px] uppercase tracking-wider font-extrabold flex items-center gap-1 shrink-0 border transition-all cursor-pointer bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200';
    }
    if (iconEl) iconEl.textContent = isOn ? 'toggle_on' : 'toggle_off';
    if (labelEl) labelEl.textContent = isOn ? 'Preset: ON' : 'Preset: OFF';

    const mutedClasses = ['opacity-45', 'blur-[0.4px]', 'pointer-events-none', 'select-none'];
    const setMutedDisabled = (el, disabled, controlEl = null) => {
      if (el) {
        mutedClasses.forEach(cls => el.classList.toggle(cls, disabled));
        if ('disabled' in el) el.disabled = disabled;
      }
      if (controlEl && 'disabled' in controlEl) {
        controlEl.disabled = disabled;
      }
    };

    setMutedDisabled(document.getElementById('printPresetDropdownWrap'), !isOn, document.getElementById('sequencePresetSelect'));
    setMutedDisabled(document.getElementById('addAutoSeqBtn'), !isOn);
    setMutedDisabled(document.getElementById('printRightMissingCard'), !isOn);
    setMutedDisabled(document.getElementById('printRightMissingWatchPod'), !isOn);
    setMutedDisabled(null, !isOn, document.getElementById('printMissingRescanBtn'));

    this._updateSavePresetLockState();
  }

  _updateSavePresetLockState() {
    const btnExisting = document.getElementById('btnSavePreset');
    const btnNew = document.getElementById('btnSaveNewPreset');
    const hasMultiCopy = this.documents.some(d => (d.copies || 1) > 1);
    const presetOff = !this.presetModeEnabled;
    const applyState = (btn, disabled, disabledTitle, activeCls, activeTitle) => {
      if (!btn) return;
      btn.disabled = disabled;
      if (disabled) {
        btn.className = 'flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-slate-100 text-slate-400 text-[10.5px] font-bold border-2 border-slate-200 opacity-45 blur-[0.4px] cursor-not-allowed pointer-events-none select-none whitespace-nowrap';
        btn.title = disabledTitle;
      } else {
        btn.className = activeCls;
        btn.title = activeTitle;
      }
    };
    applyState(
      btnExisting,
      hasMultiCopy || presetOff,
      presetOff
        ? 'Disabled while Preset Mode is OFF — use "Save New Preset" to save this manual queue as a new Preset'
        : 'Disabled while any document copy count is 2+ — reset all rows to 1x to Save Preset',
      'flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10.5px] font-bold border-2 border-emerald-300 shadow-2xs transition-colors cursor-pointer whitespace-nowrap',
      'Save updated sequence and queued docs into the currently selected Preset'
    );
    applyState(
      btnNew,
      hasMultiCopy,
      'Disabled while any document copy count is 2+ — reset all rows to 1x to Save Preset',
      'flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10.5px] font-bold border-2 border-indigo-300 shadow-2xs transition-colors cursor-pointer whitespace-nowrap',
      presetOff
        ? 'Save this manual quick queue as a brand-new Preset'
        : 'Save a full copy as a brand-new Preset'
    );
  }

  handleSaveExistingPreset() {
    if (!this.presetModeEnabled) {
      toast.show('Preset Mode OFF', 'Use "Save New Preset" to save this manual queue without modifying an existing Preset.', 'info');
      return;
    }
    if (this.documents.length === 0) {
      toast.show('Queue Empty', 'Load or reorder documents first before saving the active Preset.', 'warning');
      return;
    }
    if (this.documents.some(d => (d.copies || 1) > 1)) {
      toast.show('Multi-Copy Active', 'Set all document copies back to 1 before saving a Preset.', 'warning');
      return;
    }
    const activeName = String(this.engine.activePreset || 'ADMISSION').trim();
    const queueDocs = Array.from(new Set(this.engine.sanitizeDocsForPreset(this.documents)));
    if (queueDocs.length === 0) {
      toast.show('No Mapped Docs', 'At least one mapped document is required to save a Preset.', 'warning');
      return;
    }

    const mergedDocs = this.engine.mergeQueueIntoPresetDocs(activeName, queueDocs);
    const saved = this.engine.updatePresetDocs(activeName, mergedDocs);
    if (!saved) {
      toast.show('Save Failed', `Could not update "${activeName}".`, 'error');
      return;
    }
    this.renderPresetSelector();
    this.renderDocumentList();
    toast.show('Existing Preset Saved', `Updated "${activeName}" (${mergedDocs.length} Docs) safely.`, 'success');
  }

  async handleSaveCurrentQueueAsPreset() {
    if (this.documents.length === 0) {
      toast.show('Queue Empty', 'Load documents first before saving a new Preset.', 'warning');
      return;
    }
    if (this.documents.some(d => (d.copies || 1) > 1)) {
      toast.show('Multi-Copy Active', 'Set all document copies back to 1 before saving a Preset.', 'warning');
      return;
    }
    const queueDocs = Array.from(new Set(this.engine.sanitizeDocsForPreset(this.documents)));
    if (queueDocs.length === 0) {
      toast.show('No Mapped Docs', 'At least one mapped document is required to save a Preset.', 'warning');
      return;
    }

    const isPresetOn = Boolean(this.presetModeEnabled);
    const activeName = String(this.engine.activePreset || 'ADMISSION').trim();
    const docsToSave = isPresetOn
      ? this.engine.mergeQueueIntoPresetDocs(activeName, queueDocs)
      : queueDocs;
    const suggested = !isPresetOn || activeName === 'ADMISSION' || activeName === 'EXTRA'
      ? `CUSTOM SET ${Object.keys(this.engine.presets || {}).length + 1}`
      : `${activeName} COPY`;

    const rawName = await this._openInAppPrompt({
      title: 'Save New Preset',
      label: isPresetOn
        ? `Copy all ${docsToSave.length} preset docs + sequence into a new Preset`
        : `Create a brand-new Preset from these ${docsToSave.length} manual queued document(s)`,
      placeholder: 'e.g. NURSING ADMISSION SET',
      defaultValue: suggested,
      confirmText: 'Save New Preset'
    });
    if (!rawName) return;

    const cleanName = String(rawName).toUpperCase().trim();
    if (!cleanName) return;

    if (this.engine.presets && this.engine.presets[cleanName]) {
      toast.show('Preset Already Exists', `"${cleanName}" already exists. Use "Save Preset" to update it or pick a new name.`, 'warning');
      return;
    }

    const created = this.engine.createPreset(cleanName, docsToSave);
    if (!created) {
      toast.show('Save Failed', 'Could not create new Set Preset.', 'error');
      return;
    }
    this.presetModeEnabled = true;
    this.settingsEditPresetName = cleanName;
    this._syncPresetModeUi();
    this.renderPresetSelector();
    this.renderDocumentList();
    toast.show('New Preset Saved', `Created "${cleanName}" with ${docsToSave.length} document(s).`, 'success');
  }

  _openInAppPrompt({ title = 'Input Required', label = 'Value', placeholder = '', defaultValue = '', confirmText = 'Confirm' } = {}) {
    return new Promise((resolve) => {
      const modal = document.getElementById('printCustomPromptModal');
      const titleEl = document.getElementById('printCustomPromptTitle');
      const labelEl = document.getElementById('printCustomPromptLabel');
      const inputEl = document.getElementById('printCustomPromptInput');
      const confirmBtn = document.getElementById('printCustomPromptConfirm');
      const cancelBtn = document.getElementById('printCustomPromptCancel');
      const closeBtn = document.getElementById('printCustomPromptClose');

      if (!modal || !inputEl || !confirmBtn) {
        resolve(null);
        return;
      }

      if (modal.parentElement !== document.body) {
        modal.classList.add('print-studio-scope');
        document.body.appendChild(modal);
      }

      if (titleEl) titleEl.textContent = title;
      if (labelEl) labelEl.textContent = label;
      inputEl.placeholder = placeholder || '';
      inputEl.value = defaultValue || '';
      confirmBtn.textContent = confirmText || 'Confirm';

      const cleanup = () => {
        modal.classList.add('hidden');
        confirmBtn.removeEventListener('click', onConfirm);
        cancelBtn?.removeEventListener('click', onCancel);
        closeBtn?.removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        inputEl.removeEventListener('keydown', onKeyDown);
      };

      const onConfirm = () => {
        const val = inputEl.value.trim();
        cleanup();
        resolve(val || null);
      };

      const onCancel = () => {
        cleanup();
        resolve(null);
      };

      const onBackdrop = (e) => {
        if (e.target === modal) onCancel();
      };

      const onKeyDown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onConfirm();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        }
      };

      confirmBtn.addEventListener('click', onConfirm);
      cancelBtn?.addEventListener('click', onCancel);
      closeBtn?.addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
      inputEl.addEventListener('keydown', onKeyDown);

      modal.classList.remove('hidden');
      setTimeout(() => {
        inputEl.focus();
        inputEl.select();
      }, 30);
    });
  }

  /* ========================================================================
     3. Binary File Reading + Real PDF.js & Image Thumbnail Hydration
     ======================================================================== */

  async _ensureDocBytes(doc) {
    if (doc.bytes) return doc.bytes;
    if (doc.fileObj) {
      const buf = await doc.fileObj.arrayBuffer();
      doc.bytes = new Uint8Array(buf);
      return doc.bytes;
    }
    if (doc.path) {
      try {
        const nativeBytes = await readBinaryFile(doc.path);
        if (nativeBytes && nativeBytes.length > 0) {
          doc.bytes = nativeBytes;
          return doc.bytes;
        }
      } catch {
        // Ignore and try URL fallback
      }
    }
    if (doc.url) {
      const resp = await fetch(doc.url);
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        doc.bytes = new Uint8Array(buf);
        return doc.bytes;
      }
    }
    return null;
  }

  async _hydrateDocMedia(doc) {
    try {
      if (doc.isPdf) {
        if (!doc.pdfDoc && window.pdfjsLib) {
          const bytes = await this._ensureDocBytes(doc);
          if (bytes) {
            const pdfDoc = await window.pdfjsLib.getDocument({ data: bytes.slice() }).promise;
            doc.pdfDoc = pdfDoc;
            doc.totalPages = pdfDoc.numPages || 1;
          }
        }
        if (doc.pdfDoc && !doc.thumbUrl) {
          const page = await doc.pdfDoc.getPage(1);
          const vp = page.getViewport({ scale: 0.28, rotation: doc.rotation || 0 });
          const c = document.createElement('canvas');
          c.width = Math.max(40, Math.round(vp.width));
          c.height = Math.max(56, Math.round(vp.height));
          await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
          doc.thumbUrl = c.toDataURL('image/jpeg', 0.78);
        }
      } else {
        if (!doc.url) {
          if (doc.fileObj) {
            doc.url = URL.createObjectURL(doc.fileObj);
          } else {
            const bytes = await this._ensureDocBytes(doc);
            if (bytes) {
              const mime = doc.ext === '.png' ? 'image/png' : 'image/jpeg';
              doc.url = URL.createObjectURL(new Blob([bytes], { type: mime }));
            }
          }
        }
        if (doc.url && !doc.thumbUrl) {
          doc.thumbUrl = doc.url;
        }
      }
    } catch (err) {
      console.warn('[PrintStudio] Media hydration warning for', doc.name, err);
    }
  }

  async _hydrateAllQueueMedia() {
    const seq = ++this._mediaLoadSeq;
    this.renderDocumentList();
    this.renderThumbnails();
    await this.renderActivePreview();

    await Promise.all(this.documents.map(doc => this._hydrateDocMedia(doc)));
    if (seq !== this._mediaLoadSeq) return;

    this.renderDocumentList();
    this.renderThumbnails();
    await this.renderActivePreview();
    this._preRenderQueueInBackground(seq);
  }

  _invalidateDocRenderCache(doc) {
    if (!doc) return;
    doc._printRenderPromise = null;
    if (doc._printCache?.pages) {
      for (const pg of doc._printCache.pages) {
        if (pg?.kind === 'jpeg-blob' && pg.url && pg.url.startsWith('blob:')) {
          try { URL.revokeObjectURL(pg.url); } catch (_) { }
        }
      }
    }
    doc._printCache = null;
  }

  _invalidateAllDocCaches() {
    for (const doc of this.documents || []) {
      this._invalidateDocRenderCache(doc);
    }
  }

  _preRenderQueueInBackground(seq) {
    if (typeof window === 'undefined' || !this.documents.length) return;
    prewarmChromePrintCss('print-studio-scope');
    const docsSnapshot = [...this.documents];
    let idx = 0;
    const scheduleNext = (cb) => setTimeout(cb, 8);
    const step = async () => {
      if (seq !== this._mediaLoadSeq || idx >= docsSnapshot.length) return;
      const batch = [];
      while (batch.length < 2 && idx < docsSnapshot.length) {
        const d = docsSnapshot[idx++];
        if (d) batch.push(this._renderDocRenderedImages(d));
      }
      await Promise.all(batch).catch(() => { });
      if (seq === this._mediaLoadSeq && idx < docsSnapshot.length) {
        scheduleNext(step);
      }
    };
    scheduleNext(step);
  }

  /* ========================================================================
     4. Reorder Logic & Shared Pointer Drag Engine (PDF Studio Merge Standard)
     ======================================================================== */

  reorderDocument(fromIdx, toIdx) {
    if (fromIdx === null || toIdx === null || fromIdx < 0 || fromIdx >= this.documents.length) return;
    const boundedTarget = Math.max(0, Math.min(toIdx, this.documents.length - 1));
    if (fromIdx === boundedTarget) return;

    const activeId = this.documents[this.activeDocIndex]?.id;
    const [moved] = this.documents.splice(fromIdx, 1);
    this.documents.splice(boundedTarget, 0, moved);

    if (activeId) {
      const nextActive = this.documents.findIndex(d => d.id === activeId);
      if (nextActive !== -1) this.activeDocIndex = nextActive;
    }

    this.renderDocumentList();
    this.renderThumbnails();
    this.renderActivePreview();
  }

  _attachPointerDrag({ element, idx, container, selector, orientation = 'horizontal', ghostLabel }) {
    let ptrStartX = 0;
    let ptrStartY = 0;
    let dragging = false;
    let targetSlot = null;
    let ghostEl = null;

    const clearDropIndicators = () => {
      container.querySelectorAll(selector).forEach(el => {
        el.classList.remove('card-drag-over-left', 'card-drag-over-right', 'row-drag-over-top', 'row-drag-over-bottom');
      });
    };

    const onMove = (e) => {
      const dx = Math.abs(e.clientX - ptrStartX);
      const dy = Math.abs(e.clientY - ptrStartY);
      if (!dragging && Math.max(dx, dy) < 6) return;

      if (!dragging) {
        dragging = true;
        element.classList.add(orientation === 'horizontal' ? 'card-dragging' : 'row-dragging');
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';

        ghostEl = createEl('div', 'print-drag-ghost px-3 py-1.5 text-[11px] font-bold text-slate-900', ghostLabel);
        document.body.appendChild(ghostEl);
      }

      if (ghostEl) {
        ghostEl.style.left = `${e.clientX + 12}px`;
        ghostEl.style.top = `${e.clientY + 12}px`;
      }

      // Edge auto-scroll inside scrollable host
      const scrollHost = orientation === 'horizontal' ? (container.parentElement || container) : container;
      const sRect = scrollHost.getBoundingClientRect();
      if (orientation === 'horizontal') {
        if (e.clientX < sRect.left + 44) scrollHost.scrollLeft -= 14;
        else if (e.clientX > sRect.right - 44) scrollHost.scrollLeft += 14;
      } else {
        if (e.clientY < sRect.top + 44) scrollHost.scrollTop -= 14;
        else if (e.clientY > sRect.bottom - 44) scrollHost.scrollTop += 14;
      }

      clearDropIndicators();
      targetSlot = null;

      const items = Array.from(container.querySelectorAll(selector));
      let closest = null;
      let minDist = Infinity;
      items.forEach(item => {
        if (item === element) return;
        const r = item.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dist = orientation === 'horizontal' ? Math.abs(e.clientX - cx) : Math.abs(e.clientY - cy);
        if (dist < minDist) {
          minDist = dist;
          closest = item;
        }
      });

      if (closest) {
        const cIdx = parseInt(closest.dataset.idx, 10);
        const r = closest.getBoundingClientRect();
        const beforeHalf = orientation === 'horizontal'
          ? (e.clientX < r.left + r.width / 2)
          : (e.clientY < r.top + r.height / 2);

        const slot = beforeHalf ? cIdx : cIdx + 1;
        if (slot !== idx && slot !== idx + 1) {
          targetSlot = slot;
          if (orientation === 'horizontal') {
            closest.classList.add(beforeHalf ? 'card-drag-over-left' : 'card-drag-over-right');
          } else {
            closest.classList.add(beforeHalf ? 'row-drag-over-top' : 'row-drag-over-bottom');
          }
        }
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      element.classList.remove('card-dragging', 'row-dragging');
      clearDropIndicators();
      if (ghostEl?.parentNode) ghostEl.parentNode.removeChild(ghostEl);
      ghostEl = null;
    };

    const onUp = () => {
      cleanup();
      if (dragging && targetSlot !== null) {
        const finalIdx = idx < targetSlot ? targetSlot - 1 : targetSlot;
        this.reorderDocument(idx, finalIdx);
      }
      dragging = false;
      targetSlot = null;
    };

    const onCancel = () => {
      dragging = false;
      targetSlot = null;
      cleanup();
    };

    element.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('button, input, select, .print-thumb-seq-btn')) return;
      ptrStartX = e.clientX;
      ptrStartY = e.clientY;
      dragging = false;
      targetSlot = null;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    });
  }

  /* ========================================================================
     5. Queue List, Preview Stage & Horizontal Sheets Strip Renderers
     ======================================================================== */

  renderDocumentList() {
    const list = document.getElementById('documentList');
    const counter = document.getElementById('queueCounterBadge');

    if (counter) counter.textContent = String(this.documents.length);
    const analysis = this.presetModeEnabled
      ? this.engine.analyzeQueueAgainstPreset(this.documents, this.engine.activePreset)
      : null;
    this.renderMissingDocsPanel(analysis);

    if (!list) return;
    const prevScrollTop = list.scrollTop;
    while (list.firstChild) list.removeChild(list.firstChild);

    if (this.documents.length === 0) {
      const emptyBox = createEl('div', 'py-8 px-3 text-center text-secondary text-[11.5px] flex flex-col items-center gap-1.5');
      emptyBox.appendChild(createEl('span', 'material-symbols-outlined text-[28px] text-outline-variant', 'folder_open'));
      emptyBox.appendChild(createEl('span', 'font-semibold text-on-surface', 'Queue Empty'));
      emptyBox.appendChild(createEl(
        'span',
        'text-[10.5px] text-secondary leading-snug',
        this.presetModeEnabled
          ? 'Click "Auto Add Files" to match & sort by Preset, or "Manual Add Files".'
          : 'Preset Mode is OFF — click "Manual Add Files" for Quick Manual Print, or switch Preset ON.'
      ));
      list.appendChild(emptyBox);
      this._updateSavePresetLockState();
      return;
    }

    if (!this.presetModeEnabled) {
      this.documents.forEach((doc, idx) => {
        const isSelected = idx === this.activeDocIndex;
        const borderStyleCls = isSelected
          ? 'border-2 border-primary bg-primary/5 ring-2 ring-primary/30 shadow-xs'
          : 'border border-outline-variant/60 bg-surface-container-lowest hover:border-primary/50 hover:bg-surface-container-low/50';
        this._buildQueueRowCard(list, idx, doc, {
          borderStyleCls,
          cardTitle: `${doc.docType} — Manual Quick Print Queue`,
          showExtraBadge: false
        });
      });
      restoreScrollPosition(list, prevScrollTop);
      this._updateSavePresetLockState();
      return;
    }

    analysis.displaySlots.forEach((slot) => {
      if (slot.isLinkedOk) {
        const linkedRow = createEl(
          'div',
          'print-queue-linked-ok flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border border-dashed border-emerald-400 bg-emerald-50/70 select-none'
        );
        linkedRow.title = `${slot.docType} satisfied via linked document (${slot.viaDoc}) — not printed redundantly`;

        const lLeft = createEl('div', 'flex items-center gap-1.5 min-w-0 flex-1');
        lLeft.appendChild(createEl('span', 'w-5 h-5 rounded bg-emerald-100 text-emerald-700 font-mono-code text-[10px] font-bold flex items-center justify-center shrink-0', '✓'));
        lLeft.appendChild(createEl('span', 'px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono-code text-[8.5px] font-extrabold shrink-0', 'LINKED OK'));
        const lText = createEl('div', 'min-w-0 flex-1');
        lText.appendChild(createEl('div', 'text-[11px] font-bold text-emerald-950 truncate', slot.docType));
        lText.appendChild(createEl('div', 'text-[9.5px] font-medium text-emerald-700 truncate', slot.reason || `Via ${slot.viaDoc}`));
        lLeft.appendChild(lText);
        linkedRow.appendChild(lLeft);

        list.appendChild(linkedRow);
        return;
      }

      if (slot.isMissingDummy) {
        const dummyRow = createEl(
          'div',
          'print-queue-missing-dummy flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border-2 border-dashed border-rose-300 bg-rose-50/45 select-none'
        );
        dummyRow.title = `${slot.docType} is missing from Queue (will NOT be printed)`;

        const dummyLeft = createEl('div', 'flex items-center gap-1.5 min-w-0 flex-1 blur-[0.3px] opacity-80');
        dummyLeft.appendChild(createEl('span', 'w-5 h-5 rounded bg-rose-100 text-rose-700 font-mono-code text-[9.5px] font-bold flex items-center justify-center shrink-0', '—'));
        dummyLeft.appendChild(createEl('span', 'px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono-code text-[8.5px] font-extrabold shrink-0 animate-pulse', 'MISSING'));
        dummyLeft.appendChild(createEl('span', 'text-[11px] font-bold text-rose-900 truncate', slot.docType));
        dummyRow.appendChild(dummyLeft);

        list.appendChild(dummyRow);
        return;
      }

      const idx = slot.docIdx;
      const doc = slot.doc;
      const isSelected = idx === this.activeDocIndex;
      const inPreset = Boolean(slot.inPreset);

      const borderStyleCls = inPreset
        ? (isSelected ? 'border-2 border-emerald-500 bg-emerald-50/55 ring-2 ring-primary/35 shadow-xs' : 'border-2 border-emerald-400 bg-emerald-50/15 hover:bg-emerald-50/35')
        : (isSelected ? 'border-2 border-rose-500 bg-rose-50/65 ring-2 ring-primary/35 shadow-xs' : 'border-2 border-rose-400 bg-rose-50/30 hover:bg-rose-50/50');

      this._buildQueueRowCard(list, idx, doc, {
        borderStyleCls,
        cardTitle: inPreset ? `${doc.docType} (In Active Preset)` : `${doc.docType} (Not in Active Preset — Click Save Preset to include)`,
        showExtraBadge: !inPreset
      });
    });

    restoreScrollPosition(list, prevScrollTop);
    this._updateSavePresetLockState();
  }

  _buildQueueRowCard(list, idx, doc, { borderStyleCls, cardTitle, showExtraBadge = false }) {
    const isSelected = idx === this.activeDocIndex;
    const card = createEl(
      'div',
      `print-queue-row group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl cursor-grab active:cursor-grabbing ${borderStyleCls}`
    );
    card.dataset.idx = String(idx);
    card.title = cardTitle || doc.docType;

    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      this.activeDocIndex = idx;
      this.activePdfInnerPage = 1;
      this.renderDocumentList();
      this.renderActivePreview();
      this.renderThumbnails();
    });

    const left = createEl('div', 'flex items-center gap-2 min-w-0 flex-1');

    const numBadge = createEl(
      'span',
      isSelected
        ? 'print-queue-serial-badge min-w-[24px] h-6 px-1.5 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-xs ring-1 ring-blue-500/40 font-mono-code text-[11px] font-extrabold tabular-nums flex items-center justify-center shrink-0'
        : 'print-queue-serial-badge min-w-[24px] h-6 px-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/90 font-mono-code text-[11px] font-extrabold tabular-nums flex items-center justify-center shrink-0',
      String(idx + 1)
    );
    left.appendChild(numBadge);

    const extLabel = doc.ext.replace('.', '').toUpperCase() || 'FILE';
    const extCls = doc.isPdf
      ? 'bg-rose-600 text-white'
      : (extLabel === 'PNG' ? 'bg-indigo-600 text-white' : 'bg-amber-600 text-white');
    left.appendChild(createEl('span', `px-1.5 py-0.5 rounded-md text-[8.5px] font-mono-code font-bold shrink-0 ${extCls}`, extLabel));

    const col = createEl('div', 'flex flex-col min-w-0 flex-1');
    const titleRow = createEl('div', 'flex items-center gap-1 min-w-0');
    titleRow.appendChild(createEl('span', 'text-[11.5px] font-bold text-on-surface truncate leading-tight', doc.docType));
    if (showExtraBadge) {
      titleRow.appendChild(createEl('span', 'px-1 rounded bg-rose-100 text-rose-700 border border-rose-300 font-mono-code text-[8px] font-extrabold shrink-0', 'EXTRA'));
    }
    if ((doc.totalPages || 1) > 1) {
      titleRow.appendChild(createEl('span', 'px-1 rounded bg-primary/15 text-primary font-mono-code text-[9px] font-bold shrink-0', `${doc.totalPages}p`));
    }
    col.appendChild(titleRow);
    col.appendChild(createEl('span', 'text-[9.5px] font-mono-code text-secondary truncate leading-tight', doc.name));
    left.appendChild(col);
    card.appendChild(left);

    const actions = createEl('div', 'flex items-center gap-1 shrink-0');

    const copiesVal = Math.max(1, Math.min(5, parseInt(doc.copies, 10) || 1));
    const stepper = createEl(
      'div',
      `print-copy-stepper inline-flex items-center h-6 rounded-lg border shadow-2xs overflow-hidden mr-0.5 ${copiesVal > 1
        ? 'bg-blue-50 border-blue-400 text-blue-900 ring-1 ring-blue-200/70'
        : 'bg-white border-slate-200 text-slate-700'
      }`
    );
    stepper.title = 'Copies for this document (1 to 5)';

    const decBtn = createEl(
      'button',
      `w-5 h-full flex items-center justify-center text-[12px] font-extrabold transition-colors ${copiesVal <= 1
        ? 'text-slate-300 pointer-events-none'
        : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer'
      }`,
      '−'
    );
    decBtn.type = 'button';
    decBtn.title = 'Decrease copies';
    decBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if ((doc.copies || 1) > 1) {
        doc.copies = (doc.copies || 1) - 1;
        this.renderDocumentList();
      }
    });

    const countLbl = createEl(
      'span',
      `min-w-[20px] h-full flex items-center justify-center px-1 font-mono-code text-[11px] font-extrabold leading-none select-none border-x ${copiesVal > 1
        ? 'border-blue-300 bg-blue-100/70 text-blue-800'
        : 'border-slate-200/80 text-slate-800'
      }`,
      String(copiesVal)
    );

    const incBtn = createEl(
      'button',
      `w-5 h-full flex items-center justify-center text-[12px] font-extrabold transition-colors ${copiesVal >= 5
        ? 'text-slate-300 pointer-events-none'
        : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer'
      }`,
      '+'
    );
    incBtn.type = 'button';
    incBtn.title = 'Increase copies (disables Save Preset)';
    incBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if ((doc.copies || 1) < 5) {
        doc.copies = (doc.copies || 1) + 1;
        this.renderDocumentList();
      }
    });

    stepper.appendChild(decBtn);
    stepper.appendChild(countLbl);
    stepper.appendChild(incBtn);
    actions.appendChild(stepper);

    const mkBtn = (icon, title, cls, onClick) => {
      const b = createEl('button', `w-6 h-6 rounded-lg border flex items-center justify-center transition-all shadow-2xs ${cls}`);
      b.type = 'button';
      b.title = title;
      b.appendChild(createEl('span', 'material-symbols-outlined text-[15px] leading-none', icon));
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        onClick();
      });
      return b;
    };

    actions.appendChild(mkBtn(
      'arrow_upward',
      'Move Up',
      idx === 0
        ? 'bg-slate-50 border-slate-200/60 text-slate-300 pointer-events-none'
        : 'bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 cursor-pointer',
      () => this.reorderDocument(idx, idx - 1)
    ));
    actions.appendChild(mkBtn(
      'arrow_downward',
      'Move Down',
      idx === this.documents.length - 1
        ? 'bg-slate-50 border-slate-200/60 text-slate-300 pointer-events-none'
        : 'bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 cursor-pointer',
      () => this.reorderDocument(idx, idx + 1)
    ));
    actions.appendChild(mkBtn(
      'close',
      'Remove from Queue',
      'bg-rose-50/90 border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white hover:border-rose-600 cursor-pointer ml-0.5',
      () => {
        this._invalidateDocRenderCache(doc);
        this.documents.splice(idx, 1);
        if (idx < this.activeDocIndex) {
          this.activeDocIndex = Math.max(0, this.activeDocIndex - 1);
        } else if (this.activeDocIndex >= this.documents.length) {
          this.activeDocIndex = Math.max(0, this.documents.length - 1);
        }
        this.activePdfInnerPage = 1;
        this.renderDocumentList();
        this.renderThumbnails();
        this.renderActivePreview();
      }
    ));

    card.appendChild(actions);
    list.appendChild(card);

    this._attachPointerDrag({
      element: card,
      idx,
      container: list,
      selector: '.print-queue-row',
      orientation: 'vertical',
      ghostLabel: `${idx + 1}. ${doc.docType}`
    });
  }

  renderMissingDocsPanel(analysis = null) {
    const loadedEl = document.getElementById('printLoadedCountText');
    const missingEl = document.getElementById('printMissingCountText');
    const pulseDot = document.getElementById('printMissingPulseDot');
    const host = document.getElementById('printMissingDocsList');

    const loadedCount = this.documents.length;
    if (!this.presetModeEnabled) {
      if (loadedEl) loadedEl.textContent = `${loadedCount} Docs`;
      if (missingEl) missingEl.textContent = 'OFF';
      if (pulseDot) pulseDot.classList.add('hidden');
      if (!host) return;
      while (host.firstChild) host.removeChild(host.firstChild);
      const standby = createEl('div', 'py-8 px-3 text-center text-secondary flex flex-col items-center gap-1.5');
      standby.appendChild(createEl('span', 'material-symbols-outlined text-[26px] text-slate-400', 'toggle_off'));
      standby.appendChild(createEl('span', 'text-[11.5px] font-bold text-on-surface', 'Preset Mode OFF'));
      standby.appendChild(createEl('span', 'text-[10.5px] leading-snug', 'Manual Quick Print active — preset matching & missing checks paused.'));
      host.appendChild(standby);
      return;
    }

    const info = analysis || this.engine.analyzeQueueAgainstPreset(this.documents, this.engine.activePreset);
    const missingCount = info.missingRules.length;

    if (loadedEl) loadedEl.textContent = `${loadedCount} Docs`;
    if (missingEl) missingEl.textContent = `${missingCount} Docs`;
    if (pulseDot) pulseDot.classList.toggle('hidden', missingCount === 0);
    if (!host) return;

    const prevMissingScroll = host.scrollTop;
    while (host.firstChild) host.removeChild(host.firstChild);

    if (loadedCount === 0) {
      const standby = createEl('div', 'py-8 px-3 text-center text-secondary flex flex-col items-center gap-1.5');
      standby.appendChild(createEl('span', 'material-symbols-outlined text-[26px] text-outline-variant', 'fact_check'));
      standby.appendChild(createEl('span', 'text-[11.5px] font-bold text-on-surface', 'Missing Docs Watch'));
      standby.appendChild(createEl('span', 'text-[10.5px] leading-snug', `Add student files to compare against ${info.presetRules.length} docs in "${info.presetName}".`));
      host.appendChild(standby);
      return;
    }

    if (missingCount === 0) {
      const doneCard = createEl('div', 'p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 flex items-center gap-2');
      doneCard.appendChild(createEl('span', 'material-symbols-outlined text-[20px] text-emerald-600 shrink-0', 'check_circle'));
      const col = createEl('div', 'min-w-0');
      col.appendChild(createEl('div', 'text-[11.5px] font-extrabold', 'All Preset Docs Loaded'));
      col.appendChild(createEl('div', 'text-[10px] text-emerald-700', `Every required doc from "${info.presetName}" is present.`));
      doneCard.appendChild(col);
      host.appendChild(doneCard);
    }

    (info.linkedSatisfiedRules || []).forEach((lk) => {
      const lCard = createEl(
        'div',
        'print-linked-ok-card flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50/70'
      );
      const lLeft = createEl('div', 'flex items-center gap-1.5 min-w-0 flex-1');
      lLeft.appendChild(createEl('span', 'material-symbols-outlined text-[16px] text-emerald-600 shrink-0', 'link'));
      const lCol = createEl('div', 'min-w-0 flex-1');
      lCol.appendChild(createEl('div', 'text-[10.5px] font-extrabold text-emerald-950 truncate', lk.ruleName));
      lCol.appendChild(createEl('div', 'text-[9px] font-mono-code font-bold text-emerald-700 truncate', `LINKED OK • ${lk.reason || `Via ${lk.viaDoc}`}`));
      lLeft.appendChild(lCol);
      lCard.appendChild(lLeft);
      host.appendChild(lCard);
    });

    if (missingCount === 0) {
      return;
    }

    info.missingRules.forEach((m) => {
      const item = createEl(
        'div',
        'print-missing-alert-card flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-rose-300 bg-rose-50/75 shadow-2xs'
      );

      const left = createEl('div', 'flex items-center gap-1.5 min-w-0 flex-1');
      const dotWrap = createEl('span', 'relative flex h-2 w-2 shrink-0');
      dotWrap.appendChild(createEl('span', 'animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-80'));
      dotWrap.appendChild(createEl('span', 'relative inline-flex rounded-full h-2 w-2 bg-rose-600'));
      left.appendChild(dotWrap);

      const col = createEl('div', 'min-w-0 flex-1');
      col.appendChild(createEl('div', 'text-[10.5px] font-extrabold text-rose-900 truncate', m.ruleName));
      col.appendChild(createEl('div', 'text-[9px] font-mono-code font-bold text-rose-700', `Preset Slot #${m.presetIndex + 1} • Missing`));
      left.appendChild(col);
      item.appendChild(left);

      host.appendChild(item);
    });

    restoreScrollPosition(host, prevMissingScroll);
  }

  _applyZoomTransform() {
    const display = document.getElementById('zoomLevelDisplay');
    if (display) display.textContent = `${this.zoomLevel}%`;
    const host = document.getElementById('printSheetRenderHost');
    const mediaEl = host?.firstElementChild;
    const current = this.documents[this.activeDocIndex];
    const isZoomed = this.zoomLevel > 100;
    if (host) {
      host.classList.toggle('overflow-auto', isZoomed);
      host.classList.toggle('overflow-hidden', !isZoomed);
      host.classList.toggle('items-center', !isZoomed);
      host.classList.toggle('justify-center', !isZoomed);
      host.classList.toggle('items-start', isZoomed);
      host.classList.toggle('justify-start', isZoomed);
    }
    if (mediaEl) {
      const rot = (!current?.isPdf && current?.rotation) ? `rotate(${current.rotation}deg) ` : '';
      if (isZoomed) {
        mediaEl.style.transform = rot.trim();
        mediaEl.style.maxWidth = 'none';
        mediaEl.style.maxHeight = 'none';
        mediaEl.style.width = `${this.zoomLevel}%`;
        mediaEl.style.height = 'auto';
        mediaEl.style.margin = 'auto';
      } else {
        mediaEl.style.maxWidth = '100%';
        mediaEl.style.maxHeight = '100%';
        mediaEl.style.width = '';
        mediaEl.style.height = '';
        mediaEl.style.margin = '';
        mediaEl.style.transform = `${rot}scale(${this.zoomLevel / 100})`;
        mediaEl.style.transformOrigin = 'center center';
      }
    }
  }

  async renderActivePreview() {
    const current = this.documents[this.activeDocIndex];
    const total = this.documents.length;

    const stepLabel = document.getElementById('pageStepLabel');
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');
    const emptyEl = document.getElementById('printSheetEmpty');
    const contentEl = document.getElementById('printSheetContent');

    if (total === 0 || !current) {
      if (stepLabel) stepLabel.textContent = '0 / 0';
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      emptyEl?.classList.remove('hidden');
      contentEl?.classList.add('hidden');
      return;
    }

    if (stepLabel) stepLabel.textContent = `${this.activeDocIndex + 1} / ${total}`;
    if (prevBtn) prevBtn.disabled = this.activeDocIndex <= 0;
    if (nextBtn) nextBtn.disabled = this.activeDocIndex >= total - 1;
    emptyEl?.classList.add('hidden');
    contentEl?.classList.remove('hidden');

    const mainTitle = document.getElementById('sheetMainTitle');
    const subTitle = document.getElementById('sheetSubTitle');
    const codeBadge = document.getElementById('docCodeDisplay');
    const innerPager = document.getElementById('printPdfInnerPager');
    const innerPageTxt = document.getElementById('printPdfSubPageText');
    const renderHost = document.getElementById('printSheetRenderHost');

    if (mainTitle) mainTitle.textContent = `#${this.activeDocIndex + 1} • ${current.docType}`;
    if (subTitle) subTitle.textContent = current.name;
    if (codeBadge) codeBadge.textContent = current.ext.replace('.', '').toUpperCase();

    if (innerPager && innerPageTxt) {
      if (current.isPdf && (current.totalPages || 1) > 1) {
        innerPager.classList.remove('hidden');
        this.activePdfInnerPage = Math.max(1, Math.min(this.activePdfInnerPage, current.totalPages));
        innerPageTxt.textContent = `p.${this.activePdfInnerPage}/${current.totalPages}`;
      } else {
        innerPager.classList.add('hidden');
      }
    }

    if (!renderHost) return;
    while (renderHost.firstChild) renderHost.removeChild(renderHost.firstChild);

    if (current.isPdf && current.pdfDoc) {
      const pageNum = Math.max(1, Math.min(this.activePdfInnerPage, current.totalPages || 1));
      const page = await current.pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.5, rotation: current.rotation || 0 });
      const canvas = createEl('canvas', 'max-w-full max-h-full shadow-xs border border-slate-200 bg-white');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      canvas.style.objectFit = 'contain';
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      renderHost.appendChild(canvas);
    } else if (!current.isPdf && current.url) {
      const img = createEl('img', 'max-w-full max-h-full object-contain bg-white');
      img.src = current.url;
      img.alt = current.name;
      if (current.rotation) img.style.transform = `rotate(${current.rotation}deg) scale(${this.zoomLevel / 100})`;
      renderHost.appendChild(img);
    } else {
      const box = createEl('div', 'p-6 text-center text-secondary text-[12px] flex flex-col items-center gap-2');
      box.appendChild(createEl('span', 'material-symbols-outlined text-[36px] text-primary/60', 'description'));
      box.appendChild(createEl('span', 'font-bold text-on-surface', current.docType));
      box.appendChild(createEl('span', 'text-[11px] font-mono-code', current.name));
      renderHost.appendChild(box);
    }

    this._applyZoomTransform();
  }

  renderThumbnails() { }

  openSettingsModal() {
    window.masterHubUI?.open('presets');
  }
  /* ========================================================================
     7. In-App 1:1 Multi-Page Print Preview Modal & Native Print Dispatch (F8)
     ======================================================================== */

  _bindPrintPreviewModal() {
    document.getElementById('printBtnBackFromPreview')?.addEventListener('click', () => this.closePrintPreviewModal());
    document.getElementById('printBtnClosePreview')?.addEventListener('click', () => this.closePrintPreviewModal());
    document.getElementById('printBtnTriggerSystemPrint')?.addEventListener('click', () => this._executeNativePrint());

    document.querySelectorAll('.print-preview-zoom-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const z = parseFloat(btn.dataset.zoom || '0.72');
        this.previewZoomScale = z;
        document.querySelectorAll('.print-preview-zoom-btn').forEach(b => {
          const active = b === btn;
          b.className = active
            ? 'print-preview-zoom-btn px-2.5 py-1 rounded-lg bg-primary text-white cursor-pointer'
            : 'print-preview-zoom-btn px-2.5 py-1 rounded-lg text-slate-300 hover:text-white cursor-pointer';
        });
        this._applyPreviewZoom();
      });
    });

    const listen = window.__TAURI__?.event?.listen;
    if (typeof listen === 'function') {
      listen('docreg-close-print-preview', () => {
        const modal = document.getElementById('printStudioPreviewModal');
        if (modal && !modal.classList.contains('hidden')) {
          this.closePrintPreviewModal();
        }
      }).catch(() => { });
    }
  }

  _applyPreviewZoom() {
    const host = document.getElementById('printPreviewSheetsHost');
    if (!host) return;
    host.style.zoom = String(this.previewZoomScale || 0.72);
  }

  /* ========================================================================
     6B. Multi-Set Matrix Modal (1–10 Sets + Doc Exclusions + Separator Sheet)
     ======================================================================== */

  _updateMultiSetButtonBadge() {
    const wrap = document.getElementById('printSetsControlWrap');
    const offBtn = document.getElementById('printMultiSetToggleOffBtn');
    const btn = document.getElementById('printMultiSetBtn');
    const lbl = document.getElementById('printMultiSetBtnLabel');
    const icon = btn?.querySelector('.material-symbols-outlined');
    const cfg = this.activeSetConfig || this.engine.normalizeSetConfig({ setCount: 1 });
    const named = this.activeNamedSetId ? masterRegistry.getNamedPrintSetById(this.activeNamedSetId) : null;

    if (!this.setsEnabled) {
      offBtn?.classList.add('hidden');
      if (lbl) lbl.textContent = 'Sets: OFF';
      if (wrap) {
        wrap.className = 'inline-flex items-center rounded-lg border border-slate-600 bg-slate-800 overflow-hidden shrink-0';
      }
      if (btn) {
        btn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[12px] font-bold transition-all cursor-pointer shrink-0';
        btn.title = 'Sets are OFF (Standard 1x Print). Click to turn Sets ON & configure Set 1 / Set 2';
      }
      if (icon) {
        icon.className = 'material-symbols-outlined text-[16px] text-slate-400';
      }
      return;
    }

    offBtn?.classList.remove('hidden');
    if (lbl) {
      const sepTag = cfg.insertSeparator && cfg.setCount > 1 ? ' • Sep' : '';
      lbl.textContent = named
        ? `Sets: ON • ${named.name} (${cfg.setCount})`
        : `Sets: ON • ${cfg.setCount}${sepTag}`;
    }
    if (wrap) {
      wrap.className = 'inline-flex items-center rounded-lg border border-amber-400/70 bg-amber-500/20 overflow-hidden shrink-0';
    }
    if (btn) {
      btn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 bg-transparent hover:bg-amber-500/25 text-amber-200 text-[12px] font-bold transition-all cursor-pointer shrink-0';
      btn.title = 'Multi-Set Printing is ON. Click to edit Sets or click OFF to disable';
    }
    if (icon) {
      icon.className = 'material-symbols-outlined text-[16px] text-amber-300';
    }
  }

  _bindMultiSetModal() {
    document.getElementById('printBtnMultiSetCloseTop')?.addEventListener('click', () => this.closeMultiSetModal());
    document.getElementById('printBtnMultiSetCancel')?.addEventListener('click', () => this.closeMultiSetModal());

    document.getElementById('printMatrixBasePresetSelect')?.addEventListener('change', (e) => {
      if (!this.matrixEditContext) return;
      const nextBase = e.target.value;
      this.matrixEditContext.basePreset = nextBase;
      const docTitles = this._getMultiSetTargetDocTitles();
      this.draftSetConfig = this.engine.normalizeSetConfig({
        setCount: 2,
        insertSeparator: false,
        sets: [
          { label: 'Set 1', excludedDocs: [] },
          { label: 'Set 2', excludedDocs: [...docTitles] }
        ]
      });
      this._renderMultiSetModal();
    });

    document.getElementById('printMatrixSavedSetSelect')?.addEventListener('change', (e) => {
      const chosenId = e.target.value;
      if (!chosenId) {
        const docTitles = this._getMultiSetTargetDocTitles();
        this.draftNamedSetId = '';
        this.draftSetConfig = this.engine.normalizeSetConfig({
          setCount: 2,
          insertSeparator: false,
          sets: [
            { label: 'Set 1', excludedDocs: [] },
            { label: 'Set 2', excludedDocs: [...docTitles] }
          ]
        });
        this._renderMultiSetModal();
        return;
      }
      const ns = masterRegistry.getNamedPrintSetById(chosenId);
      if (!ns) return;
      this.draftNamedSetId = ns.id;
      this.draftSetConfig = this.engine.normalizeSetConfig(ns);
      this._renderMultiSetModal();
    });

    document.getElementById('chkPrintSeparatorPage')?.addEventListener('change', (e) => {
      if (!this.draftSetConfig) return;
      this.draftSetConfig.insertSeparator = Boolean(e.target.checked);
      this._renderMultiSetSummary();
    });

    document.getElementById('printBtnApplyMultiSetTemp')?.addEventListener('click', () => {
      this.setsEnabled = true;
      this.activeNamedSetId = this.draftNamedSetId || '';
      this.activeSetConfig = this.engine.normalizeSetConfig(this.draftSetConfig);
      this._updateMultiSetButtonBadge();
      this.closeMultiSetModal();
      toast.show('Sets ON (This Print)', `${this.activeSetConfig.setCount} Set(s) active for current files until Clear/OFF.`, 'info');
    });

    document.getElementById('printBtnSaveMultiSetPreset')?.addEventListener('click', async () => {
      if (!this.draftSetConfig) return;
      const ctx = this.matrixEditContext;
      const basePreset = ctx?.basePreset || this.engine.activePreset || 'ADMISSION';
      const normalized = this.engine.normalizeSetConfig(this.draftSetConfig);

      // Direct update when editing an existing Named Print Set from Master Hub Tab 4
      if (ctx?.mode === 'masterhub-edit' && ctx.namedSetId) {
        const existing = masterRegistry.getNamedPrintSetById(ctx.namedSetId);
        if (existing) {
          const updated = masterRegistry.upsertNamedPrintSet({
            id: existing.id,
            name: existing.name,
            basePreset: existing.basePreset,
            setCount: normalized.setCount,
            insertSeparator: normalized.insertSeparator,
            sets: normalized.sets
          });
          if (this.activeNamedSetId === existing.id) {
            this.activeSetConfig = this.engine.normalizeSetConfig(updated);
            this._updateMultiSetButtonBadge();
          }
          const cb = ctx.onSaved;
          this.closeMultiSetModal();
          if (typeof cb === 'function') cb(updated);
          toast.show('Print Set Updated', `Saved changes to "${existing.name}" (${normalized.setCount} Sets).`, 'success');
          return;
        }
      }

      const defaultName = `${basePreset} ${normalized.setCount} SETS`;
      const rawName = await this._openInAppPrompt({
        title: 'Save Print Set',
        label: `Enter Print Set Name (Linked to "${basePreset}" • Master Preset stays unchanged)`,
        placeholder: `e.g. ${defaultName}`,
        defaultValue: defaultName,
        confirmText: 'Save Print Set'
      });
      if (!rawName) return;

      const cleanName = String(rawName).toUpperCase().trim();
      if (!cleanName) return;

      const saved = masterRegistry.upsertNamedPrintSet({
        name: cleanName,
        basePreset,
        setCount: normalized.setCount,
        insertSeparator: normalized.insertSeparator,
        sets: normalized.sets
      });

      if (!saved) {
        toast.show('Save Failed', 'Could not save Print Set.', 'error');
        return;
      }

      if (ctx) {
        const cb = ctx.onSaved;
        this.closeMultiSetModal();
        if (typeof cb === 'function') cb(saved);
      } else {
        this.setsEnabled = true;
        this.activeNamedSetId = saved.id;
        this.activeSetConfig = this.engine.normalizeSetConfig(saved);
        this.engine.savePresetSetConfig(basePreset, normalized);
        this._updateMultiSetButtonBadge();
        this.renderDocumentList();
        this.closeMultiSetModal();
      }
      toast.show('Print Set Saved', `Saved "${saved.name}" (${saved.setCount} Sets).`, 'success');
    });
  }

  openMultiSetModal(options = null) {
    const modal = document.getElementById('printMultiSetModal');
    if (modal && modal.parentElement !== document.body) {
      modal.classList.add('print-studio-scope');
      document.body.appendChild(modal);
    }

    this.matrixEditContext = options && typeof options === 'object' ? { ...options } : null;
    const isMasterCtx = Boolean(this.matrixEditContext);
    const applyBtn = document.getElementById('printBtnApplyMultiSetTemp');
    const baseWrap = document.getElementById('printMatrixBasePresetWrap');
    const savedWrap = document.getElementById('printMatrixSavedSetWrap');
    const titleEl = document.getElementById('printMultiSetModalTitle');
    const subEl = document.getElementById('printMultiSetModalSubtitle');

    if (applyBtn) applyBtn.classList.toggle('hidden', isMasterCtx);

    if (this.matrixEditContext?.mode === 'masterhub-edit' && this.matrixEditContext.namedSetId) {
      const existing = masterRegistry.getNamedPrintSetById(this.matrixEditContext.namedSetId);
      if (existing) {
        this.matrixEditContext.basePreset = existing.basePreset;
        this.draftNamedSetId = existing.id;
        this.draftSetConfig = this.engine.normalizeSetConfig(existing);
        baseWrap?.classList.add('hidden');
        savedWrap?.classList.add('hidden');
        if (titleEl) titleEl.textContent = `Edit Print Set — ${existing.name}`;
        if (subEl) subEl.textContent = `Base Preset: ${existing.basePreset} • Tick or untick documents per Set and click Save Print Set.`;
      }
    } else if (this.matrixEditContext?.mode === 'masterhub-new') {
      const basePreset = this.matrixEditContext.basePreset || this.engine.activePreset || 'ADMISSION';
      this.matrixEditContext.basePreset = basePreset;
      this.draftNamedSetId = '';
      const docTitles = this._getMultiSetTargetDocTitles();
      this.draftSetConfig = this.engine.normalizeSetConfig({
        setCount: 2,
        insertSeparator: false,
        sets: [
          { label: 'Set 1', excludedDocs: [] },
          { label: 'Set 2', excludedDocs: [...docTitles] }
        ]
      });
      baseWrap?.classList.remove('hidden');
      savedWrap?.classList.add('hidden');
      if (titleEl) titleEl.textContent = 'Create New Print Set (1–10 Sets)';
      if (subEl) subEl.textContent = 'Set 1 includes all Preset docs by default. Tick documents for Set 2..10 and Save with a name.';
    } else {
      baseWrap?.classList.add('hidden');
      savedWrap?.classList.remove('hidden');
      if (titleEl) titleEl.textContent = 'Multi-Set Print Matrix (1–10 Sets)';
      if (subEl) subEl.textContent = 'Set 1 defaults to all Queue docs checked. Tick documents for Set 2..10, then Apply or Save Print Set.';

      const docTitles = this._getMultiSetTargetDocTitles();
      if (!this.setsEnabled || !this.activeSetConfig || (this.activeSetConfig.setCount || 1) <= 1) {
        this.draftNamedSetId = '';
        this.draftSetConfig = this.engine.normalizeSetConfig({
          setCount: 2,
          insertSeparator: false,
          sets: [
            { label: 'Set 1', excludedDocs: [] },
            { label: 'Set 2', excludedDocs: [...docTitles] }
          ]
        });
      } else {
        this.draftNamedSetId = this.activeNamedSetId || '';
        this.draftSetConfig = this.engine.normalizeSetConfig(this.activeSetConfig);
      }
    }

    modal?.classList.remove('hidden');
    this._renderMultiSetModal();
  }

  closeMultiSetModal() {
    this.draftSetConfig = null;
    this.draftNamedSetId = '';
    this.matrixEditContext = null;
    document.getElementById('printMultiSetModal')?.classList.add('hidden');
  }

  _getMultiSetTargetDocTitles() {
    if (this.matrixEditContext?.basePreset) {
      return this.engine.getPresetDocs(this.matrixEditContext.basePreset);
    }
    if (this.documents.length > 0) {
      return Array.from(new Set(this.engine.sanitizeDocsForPreset(this.documents)));
    }
    return this.engine.getPresetDocs(this.engine.activePreset);
  }

  _renderMultiSetModal() {
    const cfg = this.draftSetConfig;
    if (!cfg) return;
    const docTitles = this._getMultiSetTargetDocTitles();

    // Populate Base Preset picker (Master Hub New Print Set mode)
    const baseSel = document.getElementById('printMatrixBasePresetSelect');
    if (baseSel && this.matrixEditContext?.mode === 'masterhub-new') {
      const frag = document.createDocumentFragment();
      this.engine.getPresetNames().forEach(pName => {
        const opt = createEl('option', '', `${pName} (${(this.engine.presets[pName] || []).length} Docs)`);
        opt.value = pName;
        if (pName === this.matrixEditContext.basePreset) opt.selected = true;
        frag.appendChild(opt);
      });
      baseSel.textContent = '';
      baseSel.appendChild(frag);
    }

    // Populate Saved Print Set picker (Print Studio mode)
    const savedSel = document.getElementById('printMatrixSavedSetSelect');
    if (savedSel && !this.matrixEditContext) {
      const allSaved = masterRegistry.getNamedPrintSets();
      const frag = document.createDocumentFragment();
      const customOpt = createEl('option', '', '-- Custom / New (Set 1 + Set 2) --');
      customOpt.value = '';
      if (!this.draftNamedSetId) customOpt.selected = true;
      frag.appendChild(customOpt);

      allSaved.forEach(ns => {
        const opt = createEl('option', '', `${ns.name} (${ns.setCount} Sets • ${ns.basePreset})`);
        opt.value = ns.id;
        if (ns.id === this.draftNamedSetId) opt.selected = true;
        frag.appendChild(opt);
      });
      savedSel.textContent = '';
      savedSel.appendChild(frag);
    }

    const pillsHost = document.getElementById('printMultiSetPillsHost');
    if (pillsHost) {
      while (pillsHost.firstChild) pillsHost.removeChild(pillsHost.firstChild);
      for (let n = 1; n <= 10; n++) {
        const isAct = cfg.setCount === n;
        const pill = createEl(
          'button',
          `w-7 h-7 rounded-lg font-mono-code text-[11.5px] font-bold border transition-all cursor-pointer ${isAct
            ? 'bg-primary text-on-primary border-primary shadow-xs'
            : 'bg-surface hover:bg-surface-container text-on-surface border-outline-variant/50'
          }`,
          String(n)
        );
        pill.type = 'button';
        pill.dataset.setCount = String(n);
        pill.addEventListener('click', () => {
          const prevCount = cfg.sets.length;
          const nextSets = [];
          for (let i = 0; i < n; i++) {
            if (i < prevCount) {
              nextSets.push({ label: `Set ${i + 1}`, excludedDocs: [...(cfg.sets[i].excludedDocs || [])] });
            } else {
              // Newly added higher sets start unchecked so user ticks only needed docs
              nextSets.push({ label: `Set ${i + 1}`, excludedDocs: [...docTitles] });
            }
          }
          this.draftSetConfig = this.engine.normalizeSetConfig({ ...cfg, setCount: n, sets: nextSets });
          this._renderMultiSetModal();
        });
        pillsHost.appendChild(pill);
      }
    }

    const chkSep = document.getElementById('chkPrintSeparatorPage');
    if (chkSep) chkSep.checked = Boolean(cfg.insertSeparator);

    const thead = document.getElementById('printMultiSetMatrixHead');
    const tbody = document.getElementById('printMultiSetMatrixBody');

    if (thead) {
      while (thead.firstChild) thead.removeChild(thead.firstChild);
      const tr = createEl('tr');
      tr.appendChild(createEl('th', 'py-2 px-3 w-10 text-center border-r border-outline-variant/30 sticky left-0 bg-surface-container z-20', '#'));
      tr.appendChild(createEl('th', 'py-2 px-3 min-w-[200px] border-r border-outline-variant/30 sticky left-10 bg-surface-container z-20', 'Document Name'));

      for (let s = 0; s < cfg.setCount; s++) {
        const setObj = cfg.sets[s];
        const isSet2Focus = s === 1 && cfg.setCount >= 2;
        const th = createEl(
          'th',
          `py-2 px-2 text-center min-w-[106px] border-r border-outline-variant/25 ${isSet2Focus ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : ''}`
        );
        const colWrap = createEl('div', 'flex flex-col items-center gap-1');

        const setBadge = createEl(
          'span',
          `px-2.5 py-0.5 rounded-md font-extrabold text-[11px] normal-case ${s === 0
            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
            : (isSet2Focus
              ? 'bg-indigo-600 text-white shadow-2xs'
              : 'bg-slate-200 text-slate-800')
          }`,
          `Set ${s + 1}`
        );
        colWrap.appendChild(setBadge);

        const quickRow = createEl('div', 'flex items-center gap-1 text-[9.5px] font-bold');
        const btnAll = createEl('button', 'px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer', 'All ✓');
        btnAll.type = 'button';
        btnAll.addEventListener('click', () => {
          setObj.excludedDocs = [];
          this._renderMultiSetModal();
        });
        const btnNone = createEl('button', 'px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer', 'None ✗');
        btnNone.type = 'button';
        btnNone.addEventListener('click', () => {
          setObj.excludedDocs = [...docTitles];
          this._renderMultiSetModal();
        });
        quickRow.appendChild(btnAll);
        quickRow.appendChild(btnNone);
        colWrap.appendChild(quickRow);

        th.appendChild(colWrap);
        tr.appendChild(th);
      }
      thead.appendChild(tr);
    }

    if (tbody) {
      while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
      if (docTitles.length === 0) {
        const emptyTr = createEl('tr');
        const emptyTd = createEl('td', 'py-8 text-center text-secondary text-[12px]', 'No documents available in Queue or active Preset.');
        emptyTd.colSpan = 2 + cfg.setCount;
        emptyTr.appendChild(emptyTd);
        tbody.appendChild(emptyTr);
      } else {
        docTitles.forEach((docTitle, rIdx) => {
          const tr = createEl('tr', 'hover:bg-surface-container-low/70');
          tr.appendChild(createEl('td', 'py-2 px-3 text-center font-mono-code text-[11px] text-secondary border-r border-outline-variant/25 sticky left-0 bg-surface z-10', String(rIdx + 1)));
          tr.appendChild(createEl('td', 'py-2 px-3 font-bold text-on-surface text-[11.5px] border-r border-outline-variant/25 sticky left-10 bg-surface z-10', docTitle));

          for (let s = 0; s < cfg.setCount; s++) {
            const setObj = cfg.sets[s];
            const isSet2Focus = s === 1 && cfg.setCount >= 2;
            const isExcluded = (setObj.excludedDocs || []).some(ex => canonicalizeDocKey(ex) === canonicalizeDocKey(docTitle));
            const td = createEl('td', `py-2 px-2 text-center border-r border-outline-variant/20 ${isSet2Focus ? 'bg-indigo-50/30 dark:bg-indigo-950/15' : ''}`);
            const chk = createEl('input', 'w-4 h-4 rounded accent-primary cursor-pointer');
            chk.type = 'checkbox';
            chk.checked = !isExcluded;
            chk.dataset.setIdx = String(s);
            chk.dataset.docTitle = docTitle;
            chk.addEventListener('change', (e) => {
              const exList = setObj.excludedDocs || [];
              if (e.target.checked) {
                setObj.excludedDocs = exList.filter(ex => canonicalizeDocKey(ex) !== canonicalizeDocKey(docTitle));
              } else if (!exList.some(ex => canonicalizeDocKey(ex) === canonicalizeDocKey(docTitle))) {
                setObj.excludedDocs = [...exList, docTitle];
              }
              this._renderMultiSetSummary();
            });
            td.appendChild(chk);
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        });
      }
    }

    this._renderMultiSetSummary();
  }

  _renderMultiSetSummary() {
    const summaryEl = document.getElementById('printMultiSetSummaryText');
    if (!summaryEl || !this.draftSetConfig) return;
    const sampleDocs = (!this.matrixEditContext && this.documents.length > 0)
      ? this.documents
      : this._getMultiSetTargetDocTitles().map(t => ({ docType: t, name: t, copies: 1 }));
    const res = this.engine.resolveSetPrintSequence(sampleDocs, this.draftSetConfig);
    const { activeSetsCount, totalDocItems, separatorPagesCount } = res.summary;
    const totalSheets = totalDocItems + separatorPagesCount;
    summaryEl.textContent = `${activeSetsCount} Active Set(s) • ${totalDocItems} Docs + ${separatorPagesCount} Separator(s) = ${totalSheets} Print Sheets`;
  }

  async _renderDocRenderedImages(doc, scale = 1.75) {
    const rot = doc.rotation || 0;
    const cacheKey = `${rot}:${scale}:jpeg90`;
    if (doc._printCache?.key === cacheKey && Array.isArray(doc._printCache.pages)) {
      return doc._printCache.pages;
    }
    if (doc._printRenderPromise && doc._printRenderPromiseKey === cacheKey) {
      return doc._printRenderPromise;
    }

    const workPromise = (async () => {
      await this._hydrateDocMedia(doc);
      let pages = [];
      if (doc.isPdf && doc.pdfDoc) {
        const numPages = doc.totalPages || doc.pdfDoc.numPages || 1;
        for (let p = 1; p <= numPages; p++) {
          const page = await doc.pdfDoc.getPage(p);
          const viewport = page.getViewport({ scale, rotation: rot });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;

          const assetKey = `${doc.id}:p${p}:r${rot}`;
          let blob = null;
          if (typeof canvas.toBlob === 'function') {
            blob = await new Promise((resolve) => {
              try {
                canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.90);
              } catch (_) {
                resolve(null);
              }
            });
          }
          if (blob) {
            const bytes = new Uint8Array(await blob.arrayBuffer());
            const url = URL.createObjectURL(blob);
            pages.push({ kind: 'jpeg-blob', assetKey, url, bytes, width: canvas.width, height: canvas.height });
          } else {
            let dataUrl;
            try {
              dataUrl = canvas.toDataURL('image/jpeg', 0.90);
            } catch (_) {
              dataUrl = canvas.toDataURL('image/png');
            }
            pages.push({ kind: 'canvas', assetKey, dataUrl, width: canvas.width, height: canvas.height });
          }
        }
      } else if (doc.url) {
        pages = [{
          kind: 'img',
          assetKey: `img:${doc.id}:r${rot}`,
          src: doc.url,
          diskSrc: rot === 0 ? (doc.path || '') : '',
          alt: doc.name,
          rotation: rot
        }];
      }

      this._invalidateDocRenderCache(doc);
      doc._printCache = { key: cacheKey, pages };
      return pages;
    })().finally(() => {
      if (doc._printRenderPromise === workPromise) {
        doc._printRenderPromise = null;
        doc._printRenderPromiseKey = '';
      }
    });

    doc._printRenderPromise = workPromise;
    doc._printRenderPromiseKey = cacheKey;
    return workPromise;
  }

  async _prewarmPlanDocs(plan, concurrency = 4) {
    const uniqueDocs = [];
    const seenIds = new Set();
    for (const item of plan.items || []) {
      if (!item.isSeparator && item.doc && !seenIds.has(item.doc.id)) {
        seenIds.add(item.doc.id);
        uniqueDocs.push(item.doc);
      }
    }
    let idx = 0;
    const worker = async () => {
      while (idx < uniqueDocs.length) {
        const d = uniqueDocs[idx++];
        await this._renderDocRenderedImages(d);
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, uniqueDocs.length) }, worker));
  }

  _createRenderedSheetNode(renderedPage, isPreviewModal = true) {
    const cls = isPreviewModal ? 'print-preview-a4-sheet' : 'print-studio-a4-page';
    const card = createEl('div', cls);
    const img = createEl('img', '');
    img.src = renderedPage.kind === 'jpeg-blob'
      ? renderedPage.url
      : (renderedPage.kind === 'canvas' ? renderedPage.dataUrl : renderedPage.src);
    img.alt = renderedPage.alt || 'Document Sheet';
    if (renderedPage.assetKey) img.dataset.assetKey = renderedPage.assetKey;
    if (renderedPage.diskSrc && !renderedPage.rotation) img.dataset.diskSrc = renderedPage.diskSrc;
    if (renderedPage.kind === 'img' && renderedPage.rotation) {
      img.style.transform = `rotate(${renderedPage.rotation}deg)`;
    }
    card.appendChild(img);
    return card;
  }

  _createSeparatorSheetNode(cornerText, isPreviewModal = true) {
    const cls = isPreviewModal ? 'print-preview-separator-sheet' : 'print-studio-separator-page';
    const card = createEl('div', cls);
    card.appendChild(createEl('div', 'print-separator-corner-tag', cornerText || '.'));
    return card;
  }

  async handlePrint() {
    await this._executeNativePrint();
  }

  async openPrintPreviewModal() {
    if (this.isPrinting || this._isBuildingPreview) return;
    if (this.documents.length === 0) {
      toast.show('Queue Empty', 'Load documents first via Auto Add Files or Manual Add Files.', 'warning');
      return;
    }

    const modal = document.getElementById('printStudioPreviewModal');
    const host = document.getElementById('printPreviewSheetsHost');
    const badge = document.getElementById('printPreviewSheetBadge');
    if (!modal || !host) {
      return this._executeNativePrint();
    }

    const effectiveSetCfg = this.setsEnabled
      ? this.activeSetConfig
      : { setCount: 1, insertSeparator: false, sets: [{ label: 'Set 1', excludedDocs: [] }] };
    const plan = this.engine.resolveSetPrintSequence(this.documents, effectiveSetCfg);
    if (plan.items.length === 0) {
      toast.show('All Docs Excluded', 'Every loaded document is unchecked in the current Multi-Set Matrix.', 'warning');
      return;
    }

    this._isBuildingPreview = true;
    try {
      await this._prewarmPlanDocs(plan, 4);

      while (host.firstChild) host.removeChild(host.firstChild);
      let sheetCount = 0;

      for (const item of plan.items) {
        if (item.isSeparator) {
          sheetCount++;
          host.appendChild(this._createSeparatorSheetNode(item.cornerText, true));
          continue;
        }

        const renderedPages = await this._renderDocRenderedImages(item.doc);
        renderedPages.forEach(rp => {
          sheetCount++;
          host.appendChild(this._createRenderedSheetNode(rp, true));
        });
      }

      if (badge) {
        const setNote = plan.summary.activeSetsCount > 1 ? ` (${plan.summary.activeSetsCount} Sets)` : '';
        badge.textContent = `Total: ${sheetCount} ${sheetCount === 1 ? 'Sheet' : 'Sheets'}${setNote}`;
      }

      this._applyPreviewZoom();
      modal.classList.remove('hidden');

      const invoke = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
      if (typeof invoke === 'function') {
        invoke('set_print_preview_active', { active: true }).catch(() => { });
      }
    } finally {
      this._isBuildingPreview = false;
    }
  }

  closePrintPreviewModal() {
    const modal = document.getElementById('printStudioPreviewModal');
    const host = document.getElementById('printPreviewSheetsHost');
    modal?.classList.add('hidden');
    if (host) {
      while (host.firstChild) host.removeChild(host.firstChild);
    }
    const invoke = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
    if (typeof invoke === 'function') {
      invoke('set_print_preview_active', { active: false }).catch(() => { });
    }
  }

  async _executeNativePrint() {
    if (this.documents.length === 0) {
      toast.show('Print Queue Empty', 'Load documents first via Auto Add Files or Manual Add Files.', 'warning');
      return;
    }
    if (this.isPrinting) return;

    const effectiveSetCfg = this.setsEnabled
      ? this.activeSetConfig
      : { setCount: 1, insertSeparator: false, sets: [{ label: 'Set 1', excludedDocs: [] }] };
    const plan = this.engine.resolveSetPrintSequence(this.documents, effectiveSetCfg);
    if (plan.items.length === 0) {
      toast.show('All Docs Excluded', 'Every loaded document is unchecked in the current Multi-Set Matrix.', 'warning');
      return;
    }

    const container = document.getElementById('printStudioBatchContainer');
    if (!container) return;

    this.isPrinting = true;
    const printBtn = document.getElementById('primaryPrintBtn');
    if (printBtn) printBtn.disabled = true;

    const origParent = container.parentNode;
    if (origParent !== document.body) {
      document.body.appendChild(container);
    }

    while (container.firstChild) container.removeChild(container.firstChild);

    const uniqueDocs = [];
    const seenDocIds = new Set();
    for (const item of plan.items || []) {
      if (!item.isSeparator && item.doc && !seenDocIds.has(item.doc.id)) {
        seenDocIds.add(item.doc.id);
        uniqueDocs.push(item.doc);
      }
    }
    const totalDocs = uniqueDocs.length;
    const totalItems = plan.items.length;

    const progress = createPrintProgressController({
      title: 'Preparing Google Chrome Print',
      subtitle: `${this.engine.activePreset || 'Print Studio'} — ${totalItems} Queue Item(s)`
    });

    const abortPrintJob = () => {
      while (container.firstChild) container.removeChild(container.firstChild);
      if (origParent && origParent !== document.body) origParent.appendChild(container);
      document.body.classList.remove('print-studio-is-printing');
      progress.close();
      this.isPrinting = false;
      if (printBtn) printBtn.disabled = false;
      toast.show('Print Cancelled', 'Print preparation was cancelled cleanly.', 'info');
    };

    try {
      progress.setProgress(2, 'Warming print stylesheets & fonts...', `0 / ${Math.max(1, totalDocs)} Docs`);
      prewarmChromePrintCss('print-studio-scope');
      await new Promise(r => setTimeout(r, 0));
      if (progress.isCancelled()) {
        abortPrintJob();
        return;
      }

      if (totalDocs > 0) {
        let docIdx = 0;
        let doneDocs = 0;
        const workerCount = Math.min(3, totalDocs);
        const renderWorker = async () => {
          while (docIdx < totalDocs) {
            if (progress.isCancelled()) return;
            const d = uniqueDocs[docIdx++];
            const wasCached = Boolean(d?._printCache);
            await this._renderDocRenderedImages(d);
            if (progress.isCancelled()) return;
            doneDocs += 1;
            const docPct = 2 + Math.round((doneDocs / totalDocs) * 56);
            progress.setProgress(
              docPct,
              wasCached
                ? `Loaded cached ${d.docType || d.name}`
                : `Rendering ${d.docType || d.name}`,
              `${doneDocs} / ${totalDocs} Docs`
            );
            if (!wasCached || doneDocs % 2 === 0) {
              await new Promise(r => setTimeout(r, 0));
            }
          }
        };
        await Promise.all(Array.from({ length: workerCount }, renderWorker));
      }

      if (progress.isCancelled()) {
        abortPrintJob();
        return;
      }

      const assetBytesMap = new Map();
      for (let i = 0; i < totalItems; i++) {
        if (progress.isCancelled()) {
          abortPrintJob();
          return;
        }
        const item = plan.items[i];
        const loopPct = 58 + Math.round(((i + 1) / Math.max(1, totalItems)) * 8);
        if (item.isSeparator) {
          progress.setProgress(loopPct, `Adding Set Separator...`, `${i + 1} / ${totalItems} Sheets`);
          container.appendChild(this._createSeparatorSheetNode(item.cornerText, false));
          continue;
        }
        const renderedPages = await this._renderDocRenderedImages(item.doc);
        if (progress.isCancelled()) {
          abortPrintJob();
          return;
        }
        renderedPages.forEach(rp => {
          if (rp.assetKey && rp.bytes) {
            assetBytesMap.set(rp.assetKey, rp.bytes);
          }
          container.appendChild(this._createRenderedSheetNode(rp, false));
        });
        progress.setProgress(loopPct, `Assembling print sheets...`, `${i + 1} / ${totalItems} Sheets`);
        if (i % 10 === 9) {
          await new Promise(r => setTimeout(r, 0));
        }
      }

      if (progress.isCancelled()) {
        abortPrintJob();
        return;
      }

      const chromeRes = await tryLaunchChromePrint({
        title: `${this.engine.activePreset || 'DocMitra'} - Print Job`,
        containerEl: container,
        scopeClass: 'print-studio-scope',
        bodyClass: 'print-studio-is-printing',
        assetBytesMap,
        signal: progress.signal,
        onProgress: (pct, msg, countText) => {
          progress.setProgress(pct, msg, countText);
          if (pct >= 94) progress.setCrawlLimit(99);
        }
      });
      if (chromeRes?.cancelled || progress.isCancelled()) {
        abortPrintJob();
        return;
      }
      if (chromeRes.launched) {
        while (container.firstChild) container.removeChild(container.firstChild);
        if (origParent && origParent !== document.body) origParent.appendChild(container);
        await progress.completeAndClose('Google Chrome Print Ready!', 220);
        this.isPrinting = false;
        if (printBtn) printBtn.disabled = false;
        toast.show('Chrome Print Ready', 'Opened built-in Print Preview in Google Chrome.', 'success');
        return;
      }

      await progress.completeAndClose('Launching System Print Preview...', 140);
      document.body.classList.add('print-studio-is-printing');
      const invoke = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
      if (typeof invoke === 'function') {
        invoke('set_print_preview_active', { active: true }).catch(() => { });
      }

      const cleanup = () => {
        document.body.classList.remove('print-studio-is-printing');
        while (container.firstChild) container.removeChild(container.firstChild);
        if (origParent && origParent !== document.body) origParent.appendChild(container);
        const previewModal = document.getElementById('printStudioPreviewModal');
        const stillPreviewOpen = previewModal && !previewModal.classList.contains('hidden');
        if (!stillPreviewOpen && typeof invoke === 'function') {
          invoke('set_print_preview_active', { active: false }).catch(() => { });
        }
        this.isPrinting = false;
        if (printBtn) printBtn.disabled = false;
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup, { once: true });

      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      window.print();

      setTimeout(() => {
        if (this.isPrinting) cleanup();
      }, 2500);
    } catch (err) {
      progress.close();
      document.body.classList.remove('print-studio-is-printing');
      this.isPrinting = false;
      if (printBtn) printBtn.disabled = false;
      toast.show('Print Error', err.message, 'error');
    }
  }
}

export function mountPrintStudioMarkup() {
  if (typeof document === 'undefined') return null;
  const host = document.getElementById('view-print-studio');
  if (!host) return null;
  if (!host.querySelector('#sequencePresetSelect')) {
    const innerHtml = String(printStudioMarkup || '')
      .replace(/^[\s\S]*?<section\b[^>]*>/i, '')
      .replace(/<\/section>\s*$/i, '');
    host.innerHTML = innerHtml;
  }
  return host;
}

export function initPrintStudioUI() {
  mountPrintStudioMarkup();
  const manager = new PrintStudioUIManager();
  manager.init();
  if (typeof window !== 'undefined') {
    window.printStudioUI = manager;
  }
  return manager;
}
