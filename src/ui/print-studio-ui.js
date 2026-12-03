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

import { toast } from './toast.js';
import { masterRegistry } from '../core/master-registry.js';
import {
  selectNativeFolder,
  selectNativeFiles,
  readBinaryFile
} from '../services/native-bridge-service.js';
import {
  PrintStudioEngine,
  isPrintableFile,
  canonicalizeDocKey
} from '../modules/print-studio.js';

function createEl(tag, className = '', text = null) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== null && text !== undefined) el.textContent = text;
  return el;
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
    this.activeSetConfig = null;
    this.draftSetConfig = null;
    this._mediaLoadSeq = 0;
  }

  init() {
    this.engine.init();
    this.settingsEditPresetName = this.engine.activePreset;
    this.activeSetConfig = this.engine.getPresetSetConfig(this.engine.activePreset);
    this.previewZoomScale = 0.72;
    this._bindControls();
    this._bindSettingsModal();
    this._bindMultiSetModal();
    this._bindPrintPreviewModal();
    this._bindKeyboardShortcuts();
    this.renderPresetSelector();
    this.renderStudentSelector();
    this._updateMultiSetButtonBadge();
    this.renderDocumentList();
    this.renderActivePreview();
    this.renderThumbnails();

    window.addEventListener('docmitra:master-changed', () => {
      this.engine.loadDocPool();
      this.engine.loadPresets();
      this.engine.loadSetConfigs();
      this.activeSetConfig = this.engine.getPresetSetConfig(this.engine.activePreset);
      this.renderPresetSelector();
      this.renderStudentSelector();
      this._updateMultiSetButtonBadge();
      this.renderDocumentList();
      const sModal = document.getElementById('printStudioSettingsModal');
      if (sModal && !sModal.classList.contains('hidden')) {
        this._renderSettingsModal();
      }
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
        this.activeSetConfig = this.engine.getPresetSetConfig(chosen);
        this._updateActivePresetLabels();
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

    document.getElementById('browseBtn')?.addEventListener('click', () => this.handleBrowseFolder());
    document.getElementById('addAutoSeqBtn')?.addEventListener('click', () => this.handleSmartPresetLoad());
    document.getElementById('addAsIsBtn')?.addEventListener('click', () => this.handleManualAddFiles());
    document.getElementById('printMissingRescanBtn')?.addEventListener('click', () => this.handleSmartPresetLoad());
    document.getElementById('printMissingAddBtn')?.addEventListener('click', () => this.handleManualAddFiles());
    document.getElementById('btnSavePreset')?.addEventListener('click', () => this.handleSaveCurrentQueueAsPreset());

    const clearBtn = document.getElementById('clearQueueBtn');
    const dockClearBtn = document.getElementById('dockClearBtn');
    [clearBtn, dockClearBtn].forEach(b => {
      if (b) b.addEventListener('click', () => this.handleClearQueue());
    });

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
    document.getElementById('printSettingsBtn')?.addEventListener('click', () => this.openSettingsModal());
    document.getElementById('printActiveStudentSelect')?.addEventListener('change', (e) => {
      masterRegistry.setActiveStudentId(e.target.value || '', true);
    });
  }

  renderStudentSelector() {
    const sel = document.getElementById('printActiveStudentSelect');
    if (!sel) return;
    while (sel.firstChild) sel.removeChild(sel.firstChild);
    const placeholder = createEl('option', '', '— Pick Master Student (Optional) —');
    placeholder.value = '';
    sel.appendChild(placeholder);

    const activeId = masterRegistry.getActiveStudentId();
    masterRegistry.getStudents().forEach(s => {
      const opt = createEl('option', '', `${s.name}${s.rollNo ? ` • Roll ${s.rollNo}` : ''}`);
      opt.value = s.id;
      if (s.id === activeId) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  _bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      const printView = document.getElementById('view-print-studio');
      if (!printView || printView.classList.contains('hidden')) return;

      const multiSetModal = document.getElementById('printMultiSetModal');
      if (multiSetModal && !multiSetModal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeMultiSetModal();
        }
        return;
      }

      const docEditorModal = document.getElementById('printDocEditorModal');
      if (docEditorModal && !docEditorModal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeDocEditorModal();
        }
        return;
      }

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

      const modal = document.getElementById('printStudioSettingsModal');
      if (modal && !modal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeSettingsModal();
        }
        return;
      }

      if ((e.ctrlKey && (e.key === 'p' || e.key === 'P')) || e.key === 'F8') {
        e.preventDefault();
        this.handlePrint();
      } else if (e.altKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        this.handleBrowseFolder();
      }
    });
  }

  /* ========================================================================
     2. Preset Selection, Smart Preset Match Loading & Manual File Append
     ======================================================================== */

  renderPresetSelector() {
    const select = document.getElementById('sequencePresetSelect');
    if (select) {
      while (select.firstChild) select.removeChild(select.firstChild);
      this.engine.getPresetNames().forEach(key => {
        const count = (this.engine.presets[key] || []).length;
        const opt = createEl('option', '', `${key} (${count} Docs)`);
        opt.value = key;
        if (key === this.engine.activePreset) opt.selected = true;
        select.appendChild(opt);
      });
    }
    this._updateActivePresetLabels();
  }

  _updateActivePresetLabels() {
    const label = document.getElementById('activeSeqLabel');
    if (label) {
      const count = (this.engine.presets[this.engine.activePreset] || []).length;
      label.textContent = `${this.engine.activePreset} (${count} Docs)`;
    }
  }

  async handleBrowseFolder() {
    toast.show('Select Folder', 'Scanning folder for Preset matching files...', 'info');
    try {
      const res = await selectNativeFolder();
      if (!res?.success) {
        if (!res?.cancelled) toast.show('Folder Error', res?.error || 'Could not open folder.', 'error');
        return;
      }
      const files = (res.files || []).filter(f => isPrintableFile(f.name || f.path));
      if (files.length === 0) {
        toast.show('No Printable Files', 'Selected folder has no PDF, JPG, or PNG files.', 'warning');
        return;
      }
      this.lastLoadedRawFiles = files;
      await this.loadFilesUsingActivePreset(files, false);
    } catch (err) {
      toast.show('Folder Error', err.message, 'error');
    }
  }

  async handleSmartPresetLoad() {
    try {
      const res = await selectNativeFiles(
        'Printable Documents (*.pdf;*.jpg;*.jpeg;*.png)|*.pdf;*.jpg;*.jpeg;*.png',
        `Smart Preset Load — Select All Files to Filter by ${this.engine.activePreset}`
      );
      if (!res?.success) {
        if (!res?.cancelled) toast.show('File Selection Error', res?.error || 'Failed to pick files.', 'error');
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

  resequenceCurrentQueueByPreset() {
    if (this.documents.length === 0) return;
    const rules = this.engine.getPresetDocs(this.engine.activePreset);
    this.documents.sort((a, b) => {
      const idxA = rules.findIndex(r => canonicalizeDocKey(r) === canonicalizeDocKey(a.docType));
      const idxB = rules.findIndex(r => canonicalizeDocKey(r) === canonicalizeDocKey(b.docType));
      const posA = idxA === -1 ? 9999 : idxA;
      const posB = idxB === -1 ? 9999 : idxB;
      return posA - posB;
    });
    this.activeDocIndex = 0;
    this.activePdfInnerPage = 1;
    this.renderDocumentList();
    this.renderActivePreview();
    this.renderThumbnails();
    toast.show('Sequence Updated', `Reordered queue by "${this.engine.activePreset}".`, 'success');
  }

  async handleManualAddFiles() {
    try {
      const res = await selectNativeFiles(
        'Printable Documents (*.pdf;*.jpg;*.jpeg;*.png)|*.pdf;*.jpg;*.jpeg;*.png',
        'Manual Add Files — Pick PDF, JPG, or PNG'
      );
      if (!res?.success) {
        if (!res?.cancelled) toast.show('Selection Error', res?.error || 'Could not select files.', 'error');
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

      files.forEach((file, i) => {
        const fileSig = String(file.path || file.name || '').toLowerCase().trim();
        const match = this.engine.resolveDocumentMatch(file.name);
        const resolvedDocType = match.matchedDocType || '';
        const canonType = resolvedDocType ? canonicalizeDocKey(resolvedDocType) : '';

        if ((fileSig && seenFileSig.has(fileSig)) || (canonType && seenCanonDoc.has(canonType))) {
          skippedDuplicates++;
          return;
        }

        if (fileSig) seenFileSig.add(fileSig);
        if (canonType) seenCanonDoc.add(canonType);

        appended.push(this._buildDocEntry(file, startLen + appended.length + i, {
          docType: resolvedDocType || file.name.replace(/\.[^/.]+$/, '').toUpperCase(),
          studentName: match.studentName || '',
          matchedType: Boolean(resolvedDocType)
        }));
      });

      if (appended.length === 0) {
        if (skippedDuplicates > 0) {
          toast.show('Duplicate Skipped', 'Already in Queue. Use [-] 1 [+] on the row or Sets for extra copies.', 'warning');
        }
        return;
      }

      this.documents.push(...appended);
      if (startLen === 0) {
        this.activeDocIndex = 0;
        this.activePdfInnerPage = 1;
      }
      await this._hydrateAllQueueMedia();
      toast.show(
        'Files Added',
        `Added ${appended.length} file(s)${skippedDuplicates > 0 ? ` (skipped ${skippedDuplicates} duplicate)` : ''}.`,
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
    this.documents = [];
    this.lastLoadedRawFiles = [];
    this.activeDocIndex = 0;
    this.activePdfInnerPage = 1;
    this.activeSetConfig = this.engine.getPresetSetConfig(this.engine.activePreset);
    this.draftSetConfig = null;
    this._updateMultiSetButtonBadge();
    this.renderDocumentList();
    this.renderActivePreview();
    this.renderThumbnails();
    toast.show('Queue Cleared', 'Files cleared. Ready for next student.', 'info');
  }

  _updateSavePresetLockState() {
    const btn = document.getElementById('btnSavePreset');
    if (!btn) return;
    const hasMultiCopy = this.documents.some(d => (d.copies || 1) > 1);
    btn.disabled = hasMultiCopy;
    if (hasMultiCopy) {
      btn.className = 'flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-400 text-[11px] font-bold border-2 border-slate-200 opacity-45 blur-[0.4px] cursor-not-allowed pointer-events-none select-none whitespace-nowrap';
      btn.title = 'Disabled while any document copy count is 2+ — reset all rows to 1x to Save Preset';
    } else {
      btn.className = 'flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold border-2 border-indigo-300 shadow-2xs transition-colors cursor-pointer whitespace-nowrap';
      btn.title = 'Save current queue documents directly into the active Preset (does not save Sets)';
    }
  }

  handleSaveCurrentQueueAsPreset() {
    if (this.documents.length === 0) {
      toast.show('Queue Empty', 'Load documents first before saving into Preset.', 'warning');
      return;
    }
    if (this.documents.some(d => (d.copies || 1) > 1)) {
      toast.show('Multi-Copy Active', 'Set all document copies back to 1 before saving into Preset.', 'warning');
      return;
    }
    const docs = Array.from(new Set(this.documents.map(d => d.docType).filter(Boolean)));
    const targetPreset = this.engine.activePreset;
    this.engine.updatePresetDocs(targetPreset, docs);
    this.renderPresetSelector();
    this.renderDocumentList();
    toast.show('Preset Updated', `Saved ${docs.length} doc(s) directly to "${targetPreset}".`, 'success');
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
    const summaryText = document.getElementById('queueSummaryText');
    const dockSummary = document.getElementById('dockQueueSummaryText');
    const seqStatus = document.getElementById('seqStatusBadge');

    const totalPages = this.documents.reduce((acc, d) => acc + (d.totalPages || 1), 0);
    if (counter) counter.textContent = String(this.documents.length);
    if (summaryText) {
      summaryText.textContent = this.documents.length > 0
        ? `${this.documents.length} Documents Loaded • ${totalPages} Printable Pages`
        : '0 Documents Loaded • Ready to Import';
    }
    if (dockSummary) {
      dockSummary.textContent = `${this.documents.length} Documents (${totalPages} Pages Loaded)`;
    }
    if (seqStatus) {
      seqStatus.textContent = this.documents.length > 0 ? 'READY IN ORDER' : 'QUEUE EMPTY';
    }
    const analysis = this.engine.analyzeQueueAgainstPreset(this.documents, this.engine.activePreset);
    this.renderMissingDocsPanel(analysis);

    if (!list) return;
    while (list.firstChild) list.removeChild(list.firstChild);

    if (this.documents.length === 0) {
      const emptyBox = createEl('div', 'py-8 px-3 text-center text-secondary text-[11.5px] flex flex-col items-center gap-1.5');
      emptyBox.appendChild(createEl('span', 'material-symbols-outlined text-[28px] text-outline-variant', 'folder_open'));
      emptyBox.appendChild(createEl('span', 'font-semibold text-on-surface', 'Queue Empty'));
      emptyBox.appendChild(createEl('span', 'text-[10.5px] text-secondary leading-snug', 'Click "Auto Add Files" to match & sort by Preset, or "Manual Add Files".'));
      list.appendChild(emptyBox);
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

        const addMissingBtn = createEl(
          'button',
          'px-2 py-0.5 rounded bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-[10px] shrink-0 cursor-pointer transition-colors',
          '+ Add'
        );
        addMissingBtn.type = 'button';
        addMissingBtn.title = `Select missing file for ${slot.docType}`;
        addMissingBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handleManualAddFiles();
        });
        dummyRow.appendChild(addMissingBtn);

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

      const card = createEl(
        'div',
        `print-queue-row group flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg cursor-grab active:cursor-grabbing ${borderStyleCls}`
      );
      card.dataset.idx = String(idx);
      card.title = inPreset ? `${doc.docType} (In Active Preset)` : `${doc.docType} (Not in Active Preset — Click Save Preset to include)`;

      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        this.activeDocIndex = idx;
        this.activePdfInnerPage = 1;
        this.renderDocumentList();
        this.renderActivePreview();
        this.renderThumbnails();
      });

      const left = createEl('div', 'flex items-center gap-1.5 min-w-0 flex-1');
      left.appendChild(createEl('span', 'material-symbols-outlined text-[15px] text-slate-400 group-hover:text-primary shrink-0', 'drag_indicator'));

      const numBadge = createEl(
        'span',
        isSelected
          ? 'w-6 h-5 rounded bg-primary text-on-primary font-mono-code text-[10px] font-bold flex items-center justify-center shrink-0'
          : 'w-6 h-5 rounded bg-surface-container text-secondary font-mono-code text-[10px] font-bold flex items-center justify-center shrink-0',
        `#${idx + 1}`
      );
      left.appendChild(numBadge);

      const extLabel = doc.ext.replace('.', '').toUpperCase() || 'FILE';
      const extCls = doc.isPdf
        ? 'bg-rose-600 text-white'
        : (extLabel === 'PNG' ? 'bg-indigo-600 text-white' : 'bg-amber-600 text-white');
      left.appendChild(createEl('span', `px-1 py-0.5 rounded text-[8.5px] font-mono-code font-bold shrink-0 ${extCls}`, extLabel));

      const col = createEl('div', 'flex flex-col min-w-0 flex-1');
      const titleRow = createEl('div', 'flex items-center gap-1 min-w-0');
      titleRow.appendChild(createEl('span', 'text-[11px] font-bold text-on-surface truncate leading-tight', doc.docType));
      if (!inPreset) {
        titleRow.appendChild(createEl('span', 'px-1 rounded bg-rose-100 text-rose-700 border border-rose-300 font-mono-code text-[8px] font-extrabold shrink-0', 'EXTRA'));
      }
      if ((doc.totalPages || 1) > 1) {
        titleRow.appendChild(createEl('span', 'px-1 rounded bg-primary/15 text-primary font-mono-code text-[9px] font-bold shrink-0', `${doc.totalPages}p`));
      }
      col.appendChild(titleRow);
      col.appendChild(createEl('span', 'text-[9.5px] font-mono-code text-secondary truncate leading-tight', doc.name));
      left.appendChild(col);
      card.appendChild(left);

      const actions = createEl('div', 'flex items-center gap-0.5 shrink-0');

      const copiesVal = Math.max(1, Math.min(5, parseInt(doc.copies, 10) || 1));
      const stepper = createEl(
        'div',
        `print-copy-stepper inline-flex items-center rounded-md border mr-1 ${
          copiesVal > 1 ? 'bg-amber-50 border-amber-400 text-amber-800' : 'bg-surface border-outline-variant/50 text-secondary'
        }`
      );
      stepper.title = 'Copies for this document (1 to 5)';

      const decBtn = createEl(
        'button',
        `w-4 h-5 flex items-center justify-center text-[11px] font-extrabold rounded-l ${
          copiesVal <= 1 ? 'opacity-30 pointer-events-none' : 'hover:bg-slate-200/70 cursor-pointer'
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
        `px-1 font-mono-code text-[10px] font-extrabold leading-none select-none ${copiesVal > 1 ? 'text-amber-800' : 'text-on-surface'}`,
        String(copiesVal)
      );

      const incBtn = createEl(
        'button',
        `w-4 h-5 flex items-center justify-center text-[11px] font-extrabold rounded-r ${
          copiesVal >= 5 ? 'opacity-30 pointer-events-none' : 'hover:bg-slate-200/70 cursor-pointer'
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
        const b = createEl('button', `p-0.5 rounded transition-colors cursor-pointer ${cls}`);
        b.type = 'button';
        b.title = title;
        b.appendChild(createEl('span', 'material-symbols-outlined text-[14px]', icon));
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          onClick();
        });
        return b;
      };

      actions.appendChild(mkBtn('arrow_upward', 'Move Up', idx === 0 ? 'text-slate-300 pointer-events-none' : 'text-secondary hover:text-primary hover:bg-surface-container', () => this.reorderDocument(idx, idx - 1)));
      actions.appendChild(mkBtn('arrow_downward', 'Move Down', idx === this.documents.length - 1 ? 'text-slate-300 pointer-events-none' : 'text-secondary hover:text-primary hover:bg-surface-container', () => this.reorderDocument(idx, idx + 1)));
      actions.appendChild(mkBtn('rotate_right', 'Rotate 90°', 'text-secondary hover:text-primary hover:bg-surface-container', async () => {
        doc.rotation = (doc.rotation + 90) % 360;
        doc.thumbUrl = '';
        await this._hydrateDocMedia(doc);
        this.renderThumbnails();
        await this.renderActivePreview();
      }));
      actions.appendChild(mkBtn('close', 'Remove from Queue', 'text-secondary hover:text-error hover:bg-error-container/40', () => {
        this.documents.splice(idx, 1);
        if (this.activeDocIndex >= this.documents.length) {
          this.activeDocIndex = Math.max(0, this.documents.length - 1);
        }
        this.activePdfInnerPage = 1;
        this.renderDocumentList();
        this.renderThumbnails();
        this.renderActivePreview();
      }));

      card.appendChild(actions);
      list.appendChild(card);

      this._attachPointerDrag({
        element: card,
        idx,
        container: list,
        selector: '.print-queue-row',
        orientation: 'vertical',
        ghostLabel: `#${idx + 1} ${doc.docType}`
      });
    });

    this._updateSavePresetLockState();
  }

  renderMissingDocsPanel(analysis = null) {
    const info = analysis || this.engine.analyzeQueueAgainstPreset(this.documents, this.engine.activePreset);
    const loadedEl = document.getElementById('printLoadedCountText');
    const missingEl = document.getElementById('printMissingCountText');
    const pulseDot = document.getElementById('printMissingPulseDot');
    const host = document.getElementById('printMissingDocsList');

    const loadedCount = this.documents.length;
    const missingCount = info.missingRules.length;

    if (loadedEl) loadedEl.textContent = `${loadedCount} Docs`;
    if (missingEl) missingEl.textContent = `${missingCount} Docs`;
    if (pulseDot) pulseDot.classList.toggle('hidden', missingCount === 0);
    if (!host) return;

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

      const addBtn = createEl(
        'button',
        'px-2 py-0.5 rounded bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 text-[10px] font-bold shrink-0 cursor-pointer',
        '+ Add'
      );
      addBtn.type = 'button';
      addBtn.title = `Add missing ${m.ruleName}`;
      addBtn.addEventListener('click', () => this.handleManualAddFiles());
      item.appendChild(addBtn);

      host.appendChild(item);
    });
  }

  _applyZoomTransform() {
    const display = document.getElementById('zoomLevelDisplay');
    if (display) display.textContent = `${this.zoomLevel}%`;
    const host = document.getElementById('printSheetRenderHost');
    const mediaEl = host?.firstElementChild;
    const current = this.documents[this.activeDocIndex];
    if (host) {
      host.classList.toggle('overflow-auto', this.zoomLevel > 100);
      host.classList.toggle('overflow-hidden', this.zoomLevel <= 100);
    }
    if (mediaEl) {
      const rot = (!current?.isPdf && current?.rotation) ? `rotate(${current.rotation}deg) ` : '';
      mediaEl.style.transform = `${rot}scale(${this.zoomLevel / 100})`;
      mediaEl.style.transformOrigin = 'center center';
    }
  }

  async renderActivePreview() {
    const current = this.documents[this.activeDocIndex];
    const total = this.documents.length;

    const stepLabel = document.getElementById('pageStepLabel');
    const indicator = document.getElementById('previewPageIndicator');
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');
    const emptyEl = document.getElementById('printSheetEmpty');
    const contentEl = document.getElementById('printSheetContent');

    if (total === 0 || !current) {
      if (stepLabel) stepLabel.textContent = '0 / 0';
      if (indicator) indicator.textContent = 'Page 0 of 0';
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      emptyEl?.classList.remove('hidden');
      contentEl?.classList.add('hidden');
      return;
    }

    if (stepLabel) stepLabel.textContent = `${this.activeDocIndex + 1} / ${total}`;
    if (indicator) indicator.textContent = `Sheet ${this.activeDocIndex + 1} of ${total}`;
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

  renderThumbnails() {
    const strip = document.getElementById('thumbStrip');
    const countBadge = document.getElementById('thumbCountBadge');
    if (countBadge) countBadge.textContent = String(this.documents.length);
    if (!strip) return;

    while (strip.firstChild) strip.removeChild(strip.firstChild);

    if (this.documents.length === 0) {
      strip.appendChild(createEl('span', 'text-[10.5px] text-secondary italic text-center py-6 px-2', 'No sheets yet'));
      return;
    }

    this.documents.forEach((doc, idx) => {
      const isSelected = idx === this.activeDocIndex;
      const card = createEl(
        'div',
        `print-thumb-card w-full flex flex-col items-center gap-1 p-1.5 rounded-lg border cursor-grab active:cursor-grabbing shrink-0 ${
          isSelected
            ? 'bg-primary-container/15 border-primary ring-2 ring-primary/40 shadow-xs'
            : 'bg-surface-container-low hover:bg-surface-container border-outline-variant/40'
        }`
      );
      card.dataset.idx = String(idx);
      card.title = `${doc.docType} (${doc.name}) — Drag up/down to reorder or click #${idx + 1} to move first`;

      card.addEventListener('click', (e) => {
        if (e.target.closest('.print-thumb-seq-btn')) return;
        this.activeDocIndex = idx;
        this.activePdfInnerPage = 1;
        this.renderDocumentList();
        this.renderActivePreview();
        this.renderThumbnails();
      });

      const topBar = createEl('div', 'w-full flex items-center justify-between gap-1');
      const seqBtn = createEl(
        'button',
        'print-thumb-seq-btn px-1.5 py-0.2 rounded bg-primary text-on-primary font-mono-code text-[9px] font-extrabold cursor-pointer hover:opacity-90',
        `#${idx + 1}`
      );
      seqBtn.type = 'button';
      seqBtn.title = idx === 0 ? 'Sheet #1 (Prints First)' : 'Click to move straight to Sheet #1';
      seqBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (idx !== 0) {
          this.reorderDocument(idx, 0);
          toast.show('Moved to #1', `"${doc.docType}" moved to Sheet #1.`, 'success');
        }
      });
      topBar.appendChild(seqBtn);

      if ((doc.totalPages || 1) > 1) {
        topBar.appendChild(createEl('span', 'text-[9px] font-mono-code font-bold text-primary', `${doc.totalPages}p`));
      }
      card.appendChild(topBar);

      const previewBox = createEl('div', 'w-full aspect-[210/297] max-w-[82px] bg-white rounded border border-outline-variant/40 flex items-center justify-center overflow-hidden');
      if (doc.thumbUrl) {
        const img = createEl('img', 'w-full h-full object-contain');
        img.src = doc.thumbUrl;
        img.alt = doc.name;
        if (!doc.isPdf && doc.rotation) img.style.transform = `rotate(${doc.rotation}deg)`;
        previewBox.appendChild(img);
      } else {
        previewBox.appendChild(createEl('span', 'material-symbols-outlined text-[18px] text-primary', 'description'));
      }
      card.appendChild(previewBox);

      card.appendChild(createEl('span', 'w-full text-center font-label-sm text-[9px] font-bold text-on-surface truncate', doc.docType));
      strip.appendChild(card);

      this._attachPointerDrag({
        element: card,
        idx,
        container: strip,
        selector: '.print-thumb-card',
        orientation: 'vertical',
        ghostLabel: `Sheet #${idx + 1}: ${doc.docType}`
      });
    });
  }

  /* ========================================================================
     6. Print Studio Settings Modal (Presets & Matching Document Keywords)
     ======================================================================== */

  _bindSettingsModal() {
    document.getElementById('printBtnCloseSettingsTop')?.addEventListener('click', () => this.closeSettingsModal());
    document.getElementById('printBtnCloseSettingsFooter')?.addEventListener('click', () => this.closeSettingsModal());

    document.getElementById('printSetTabBtnPresets')?.addEventListener('click', () => this._switchSettingsTab('presets'));
    document.getElementById('printSetTabBtnPool')?.addEventListener('click', () => this._switchSettingsTab('pool'));

    document.getElementById('printSettingsPresetSelect')?.addEventListener('change', (e) => {
      this.settingsEditPresetName = e.target.value;
      this._renderSettingsPresetDocs();
    });

    document.getElementById('printBtnNewPreset')?.addEventListener('click', async () => {
      const name = await this._openInAppPrompt({
        title: 'Create New Print Preset',
        label: 'Preset Name',
        placeholder: 'e.g. CET CELL 2026',
        confirmText: 'Create Preset'
      });
      if (!name || !name.trim()) return;
      const created = this.engine.createPreset(name.trim(), []);
      if (!created) {
        toast.show('Duplicate Name', 'Preset name already exists.', 'warning');
        return;
      }
      this.settingsEditPresetName = created;
      this.renderPresetSelector();
      this._renderSettingsModal();
      toast.show('Preset Created', `Created "${created}". Add documents below.`, 'success');
    });

    document.getElementById('printBtnCopyPreset')?.addEventListener('click', async () => {
      const src = this.settingsEditPresetName || this.engine.activePreset;
      const name = await this._openInAppPrompt({
        title: 'Duplicate Preset',
        label: `Copy "${src}" as`,
        defaultValue: `${src} COPY`,
        confirmText: 'Copy Preset'
      });
      if (!name || !name.trim()) return;
      const copied = this.engine.duplicatePreset(src, name.trim());
      if (copied) {
        this.settingsEditPresetName = copied;
        this.renderPresetSelector();
        this._renderSettingsModal();
        toast.show('Preset Copied', `Copied "${src}" -> "${copied}".`, 'success');
      }
    });

    document.getElementById('printBtnRenamePreset')?.addEventListener('click', async () => {
      const oldName = this.settingsEditPresetName || this.engine.activePreset;
      const nextName = await this._openInAppPrompt({
        title: 'Rename Preset',
        label: `Rename "${oldName}" to`,
        defaultValue: oldName,
        confirmText: 'Rename'
      });
      if (!nextName || !nextName.trim()) return;
      if (this.engine.renamePreset(oldName, nextName.trim())) {
        this.settingsEditPresetName = nextName.trim().toUpperCase();
        this.renderPresetSelector();
        this._renderSettingsModal();
        toast.show('Preset Renamed', `Renamed to "${this.settingsEditPresetName}".`, 'success');
      } else {
        toast.show('Rename Failed', 'Preset name already exists or is invalid.', 'warning');
      }
    });

    document.getElementById('printBtnDeletePreset')?.addEventListener('click', () => {
      const target = this.settingsEditPresetName || this.engine.activePreset;
      if (this.engine.getPresetNames().length <= 1) {
        toast.show('Cannot Delete', 'At least one Print Preset must remain.', 'warning');
        return;
      }
      if (this.engine.deletePreset(target)) {
        this.settingsEditPresetName = this.engine.activePreset;
        this.renderPresetSelector();
        this._renderSettingsModal();
        toast.show('Preset Deleted', `Removed "${target}".`, 'info');
      }
    });

    document.getElementById('printBtnOpenAddDocModal')?.addEventListener('click', () => {
      this.openDocEditorModal(null);
    });
    document.getElementById('printDocEditorCloseBtn')?.addEventListener('click', () => this.closeDocEditorModal());
    document.getElementById('printDocEditorCancelBtn')?.addEventListener('click', () => this.closeDocEditorModal());
    document.getElementById('printDocEditorSaveBtn')?.addEventListener('click', () => this._saveDocEditorModal());
    document.getElementById('printDocEditorModal')?.addEventListener('click', (e) => {
      if (e.target?.id === 'printDocEditorModal') this.closeDocEditorModal();
    });
    document.getElementById('printPoolDocNameInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._saveDocEditorModal();
      }
    });
  }

  openDocEditorModal(item = null) {
    this.editingPoolDocId = item?.id || null;
    const modal = document.getElementById('printDocEditorModal');
    const titleEl = document.getElementById('printDocEditorTitle');
    const nameEl = document.getElementById('printPoolDocNameInput');
    const kwEl = document.getElementById('printPoolDocKeywordsInput');
    if (titleEl) titleEl.textContent = item ? 'Edit Document' : 'Add New Document';
    if (nameEl) nameEl.value = item?.outputName || '';
    if (kwEl) kwEl.value = Array.isArray(item?.keywords) ? item.keywords.join(', ') : '';
    modal?.classList.remove('hidden');
    setTimeout(() => {
      nameEl?.focus();
      if (item && nameEl) nameEl.select();
    }, 30);
  }

  closeDocEditorModal() {
    this.editingPoolDocId = null;
    document.getElementById('printDocEditorModal')?.classList.add('hidden');
  }

  _saveDocEditorModal() {
    const nameEl = document.getElementById('printPoolDocNameInput');
    const kwEl = document.getElementById('printPoolDocKeywordsInput');
    const name = (nameEl?.value || '').trim();
    if (!name) {
      toast.show('Enter Document Name', 'Document Name is required.', 'warning');
      nameEl?.focus();
      return;
    }
    const rawKeywords = (kwEl?.value || '').trim();
    const cleanTargetPreset = this.settingsEditPresetName || this.engine.activePreset;

    if (this.editingPoolDocId) {
      this.engine.updateDocumentType(this.editingPoolDocId, {
        outputName: name,
        shortcut: '',
        keywords: rawKeywords || name.toLowerCase()
      });
      toast.show('Document Updated', `Updated "${name.toUpperCase()}".`, 'success');
    } else {
      const added = this.engine.addDocumentType({
        outputName: name,
        shortcut: '',
        keywords: rawKeywords || name.toLowerCase()
      });
      if (added && cleanTargetPreset) {
        this.engine.addDocToPreset(cleanTargetPreset, added.outputName);
      }
      toast.show('Document Saved', `Added "${name.toUpperCase()}" cleanly.`, 'success');
    }

    this.closeDocEditorModal();
    this.renderPresetSelector();
    this._renderSettingsModal();
  }

  openSettingsModal() {
    if (window.masterHubUI) {
      window.masterHubUI.selectedPreset = this.engine.activePreset;
      window.masterHubUI.open('presets');
      return;
    }
    this.settingsEditPresetName = this.engine.activePreset;
    document.getElementById('printStudioSettingsModal')?.classList.remove('hidden');
    this._renderSettingsModal();
  }

  closeSettingsModal() {
    this.editingPoolDocId = null;
    document.getElementById('printStudioSettingsModal')?.classList.add('hidden');
    this.renderPresetSelector();
  }

  _switchSettingsTab(tabKey) {
    const pPresets = document.getElementById('printSetPanelPresets');
    const pPool = document.getElementById('printSetPanelPool');
    const bPresets = document.getElementById('printSetTabBtnPresets');
    const bPool = document.getElementById('printSetTabBtnPool');
    const isPresets = tabKey === 'presets';

    pPresets?.classList.toggle('hidden', !isPresets);
    pPool?.classList.toggle('hidden', isPresets);
    if (bPresets) {
      bPresets.className = isPresets
        ? 'print-set-tab active px-4 py-2 text-[12px] font-bold border-b-2 border-primary text-primary flex items-center gap-1.5 cursor-pointer'
        : 'print-set-tab px-4 py-2 text-[12px] font-semibold border-b-2 border-transparent text-secondary hover:text-on-surface flex items-center gap-1.5 cursor-pointer';
    }
    if (bPool) {
      bPool.className = !isPresets
        ? 'print-set-tab active px-4 py-2 text-[12px] font-bold border-b-2 border-primary text-primary flex items-center gap-1.5 cursor-pointer'
        : 'print-set-tab px-4 py-2 text-[12px] font-semibold border-b-2 border-transparent text-secondary hover:text-on-surface flex items-center gap-1.5 cursor-pointer';
    }
  }

  _renderSettingsModal() {
    const presetSel = document.getElementById('printSettingsPresetSelect');
    if (presetSel) {
      while (presetSel.firstChild) presetSel.removeChild(presetSel.firstChild);
      this.engine.getPresetNames().forEach(name => {
        const opt = createEl('option', '', `${name} (${(this.engine.presets[name] || []).length} Docs)`);
        opt.value = name;
        if (name === this.settingsEditPresetName) opt.selected = true;
        presetSel.appendChild(opt);
      });
    }

    const poolSel = document.getElementById('printAddPoolDocSelect');
    if (poolSel) {
      while (poolSel.firstChild) poolSel.removeChild(poolSel.firstChild);
      this.engine.docPool.forEach(d => {
        const opt = createEl('option', '', `${d.outputName}${d.shortcut ? ` [${d.shortcut}]` : ''}`);
        opt.value = d.outputName;
        poolSel.appendChild(opt);
      });
    }

    this._renderSettingsPresetDocs();
    this._renderSettingsDocPool();
  }

  _renderSettingsPresetDocs() {
    const tbody = document.getElementById('printSettingsPresetDocsBody');
    if (!tbody) return;
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    const target = this.settingsEditPresetName || this.engine.activePreset;
    const docs = this.engine.getPresetDocs(target);

    if (docs.length === 0) {
      const tr = createEl('tr');
      const td = createEl('td', 'py-8 text-center text-secondary text-[12px]', `No documents in "${target}" yet. Add documents above.`);
      td.colSpan = 4;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    docs.forEach((docName, idx) => {
      const tr = createEl('tr', 'print-preset-doc-row hover:bg-surface-container-low cursor-grab active:cursor-grabbing');
      tr.dataset.idx = String(idx);

      const srTd = createEl('td', 'py-2 px-3 text-center font-mono-code text-[11px] text-secondary');
      const srWrap = createEl('div', 'flex items-center justify-center gap-1.5');
      srWrap.appendChild(createEl('span', 'material-symbols-outlined text-[15px] text-slate-400 hover:text-primary', 'drag_indicator'));
      srWrap.appendChild(createEl('span', '', String(idx + 1)));
      srTd.appendChild(srWrap);
      tr.appendChild(srTd);

      tr.appendChild(createEl('td', 'py-2 px-3 font-bold text-on-surface', docName));

      const orderTd = createEl('td', 'py-2 px-3 text-center');
      const orderWrap = createEl('div', 'flex items-center justify-center gap-1');

      const upBtn = createEl('button', `px-1.5 py-0.5 rounded bg-surface-container text-[11px] ${idx === 0 ? 'opacity-30 pointer-events-none' : 'hover:text-primary cursor-pointer'}`, '▲');
      upBtn.type = 'button';
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.engine.reorderPresetDocs(target, idx, idx - 1);
        this._renderSettingsPresetDocs();
      });

      const downBtn = createEl('button', `px-1.5 py-0.5 rounded bg-surface-container text-[11px] ${idx === docs.length - 1 ? 'opacity-30 pointer-events-none' : 'hover:text-primary cursor-pointer'}`, '▼');
      downBtn.type = 'button';
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.engine.reorderPresetDocs(target, idx, idx + 1);
        this._renderSettingsPresetDocs();
      });

      orderWrap.appendChild(upBtn);
      orderWrap.appendChild(downBtn);
      orderTd.appendChild(orderWrap);
      tr.appendChild(orderTd);

      const delTd = createEl('td', 'py-2 px-3 text-center');
      const delBtn = createEl('button', 'p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer');
      delBtn.type = 'button';
      delBtn.title = 'Remove from Preset';
      delBtn.appendChild(createEl('span', 'material-symbols-outlined text-[16px]', 'delete'));
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.engine.removeDocFromPreset(target, idx);
        this.renderPresetSelector();
        this._renderSettingsPresetDocs();
      });
      delTd.appendChild(delBtn);
      tr.appendChild(delTd);

      tbody.appendChild(tr);

      this._attachPresetDocRowDrag(tr, idx, tbody, target, docName);
    });
  }

  _attachPresetDocRowDrag(row, idx, tbody, presetName, docName) {
    let startY = 0;
    let dragging = false;
    let targetSlot = null;
    let ghostEl = null;
    let autoScrollRaf = null;
    let latestClientY = 0;

    const scrollHost = document.getElementById('printSettingsScrollHost');

    const clearMarks = () => {
      tbody.querySelectorAll('.print-preset-doc-row').forEach(r => {
        r.classList.remove('row-drag-over-top', 'row-drag-over-bottom');
      });
    };

    const runAutoScroll = () => {
      if (!dragging || !scrollHost) return;
      const rect = scrollHost.getBoundingClientRect();
      if (latestClientY < rect.top + 52) {
        scrollHost.scrollTop -= 10;
      } else if (latestClientY > rect.bottom - 52) {
        scrollHost.scrollTop += 10;
      }
      autoScrollRaf = requestAnimationFrame(runAutoScroll);
    };

    const onMove = (e) => {
      latestClientY = e.clientY;
      if (!dragging && Math.abs(e.clientY - startY) < 6) return;
      if (!dragging) {
        dragging = true;
        row.classList.add('row-dragging');
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';
        ghostEl = createEl('div', 'print-drag-ghost px-3 py-1.5 text-[11px] font-bold text-slate-900', `#${idx + 1} ${docName}`);
        document.body.appendChild(ghostEl);
        autoScrollRaf = requestAnimationFrame(runAutoScroll);
      }

      if (ghostEl) {
        ghostEl.style.left = `${e.clientX + 12}px`;
        ghostEl.style.top = `${e.clientY + 12}px`;
      }

      clearMarks();
      targetSlot = null;
      const rows = Array.from(tbody.querySelectorAll('.print-preset-doc-row'));
      let closest = null;
      let minDist = Infinity;
      rows.forEach(item => {
        if (item === row) return;
        const r = item.getBoundingClientRect();
        const dist = Math.abs(e.clientY - (r.top + r.height / 2));
        if (dist < minDist) {
          minDist = dist;
          closest = item;
        }
      });

      if (closest) {
        const cIdx = parseInt(closest.dataset.idx, 10);
        const r = closest.getBoundingClientRect();
        const beforeHalf = e.clientY < r.top + r.height / 2;
        const slot = beforeHalf ? cIdx : cIdx + 1;
        if (slot !== idx && slot !== idx + 1) {
          targetSlot = slot;
          closest.classList.add(beforeHalf ? 'row-drag-over-top' : 'row-drag-over-bottom');
        }
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      if (autoScrollRaf) cancelAnimationFrame(autoScrollRaf);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      row.classList.remove('row-dragging');
      clearMarks();
      if (ghostEl?.parentNode) ghostEl.parentNode.removeChild(ghostEl);
      ghostEl = null;
    };

    const onUp = () => {
      cleanup();
      if (dragging && targetSlot !== null) {
        const finalIdx = idx < targetSlot ? targetSlot - 1 : targetSlot;
        this.engine.reorderPresetDocs(presetName, idx, finalIdx);
        this.renderPresetSelector();
        this._renderSettingsPresetDocs();
        if (this.documents.length > 0 && this.engine.activePreset === presetName) {
          this.resequenceCurrentQueueByPreset();
        }
      }
      dragging = false;
      targetSlot = null;
    };

    const onCancel = () => {
      dragging = false;
      targetSlot = null;
      cleanup();
    };

    row.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('button, input, select')) return;
      startY = e.clientY;
      latestClientY = e.clientY;
      dragging = false;
      targetSlot = null;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    });
  }

  _renderSettingsDocPool() {
    const tbody = document.getElementById('printSettingsDocPoolBody');
    if (!tbody) return;
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    this.engine.docPool.forEach((item, idx) => {
      const tr = createEl('tr', 'h-[42px] hover:bg-surface-container-low');
      tr.appendChild(createEl('td', 'px-3 text-center font-mono-code text-[11px] text-secondary', String(idx + 1)));
      tr.appendChild(createEl('td', 'px-3 font-bold text-on-surface text-[11.5px]', item.outputName));
      tr.appendChild(createEl('td', 'px-3 text-[11px] text-secondary truncate max-w-[320px]', (item.keywords || []).slice(0, 6).join(', ')));

      const actTd = createEl('td', 'px-3 text-center');
      const actWrap = createEl('div', 'flex items-center justify-center gap-1');

      const editBtn = createEl('button', 'p-1 text-amber-600 hover:bg-amber-50 rounded cursor-pointer');
      editBtn.type = 'button';
      editBtn.title = 'Edit Document & Keywords';
      editBtn.appendChild(createEl('span', 'material-symbols-outlined text-[15px]', 'edit'));
      editBtn.addEventListener('click', () => this.openDocEditorModal(item));

      const delBtn = createEl('button', 'p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer');
      delBtn.type = 'button';
      delBtn.title = 'Delete Document Type';
      delBtn.appendChild(createEl('span', 'material-symbols-outlined text-[15px]', 'delete'));
      delBtn.addEventListener('click', () => {
        this.engine.deleteDocumentType(item.id);
        this._renderSettingsModal();
      });

      actWrap.appendChild(editBtn);
      actWrap.appendChild(delBtn);
      actTd.appendChild(actWrap);
      tr.appendChild(actTd);
      tbody.appendChild(tr);
    });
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
      }).catch(() => {});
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
    const btn = document.getElementById('printMultiSetBtn');
    const lbl = document.getElementById('printMultiSetBtnLabel');
    const cfg = this.activeSetConfig || this.engine.getPresetSetConfig();
    const hasCustomSkip = (cfg.sets || []).some(s => (s.excludedDocs || []).length > 0);
    const isMulti = (cfg.setCount || 1) > 1 || hasCustomSkip;

    if (lbl) {
      lbl.textContent = isMulti
        ? `Sets: ${cfg.setCount}${cfg.insertSeparator && cfg.setCount > 1 ? ' • Sep' : ''}`
        : 'Sets: 1';
    }
    if (btn) {
      btn.className = isMulti
        ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/60 text-[12px] font-bold transition-all cursor-pointer shrink-0'
        : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 text-[12px] font-bold transition-all cursor-pointer shrink-0';
    }
  }

  _bindMultiSetModal() {
    document.getElementById('printBtnMultiSetCloseTop')?.addEventListener('click', () => this.closeMultiSetModal());
    document.getElementById('printBtnMultiSetCancel')?.addEventListener('click', () => this.closeMultiSetModal());

    document.getElementById('printBtnQuick2Set')?.addEventListener('click', () => {
      if (!this.draftSetConfig) return;
      const curSet1 = this.draftSetConfig.sets?.[0] || { label: 'Set 1 (Original)', excludedDocs: [] };
      this.draftSetConfig = this.engine.normalizeSetConfig({
        setCount: 2,
        insertSeparator: true,
        sets: [
          { label: curSet1.label === 'Set 1' ? 'Set 1 (Original)' : curSet1.label, excludedDocs: [...(curSet1.excludedDocs || [])] },
          { label: 'Set 2 (Full)', excludedDocs: [] }
        ]
      });
      this._renderMultiSetModal();
    });

    document.getElementById('chkPrintSeparatorPage')?.addEventListener('change', (e) => {
      if (!this.draftSetConfig) return;
      this.draftSetConfig.insertSeparator = Boolean(e.target.checked);
      this._renderMultiSetSummary();
    });

    document.getElementById('printBtnApplyMultiSetTemp')?.addEventListener('click', () => {
      this.activeSetConfig = this.engine.normalizeSetConfig(this.draftSetConfig);
      this._updateMultiSetButtonBadge();
      this.closeMultiSetModal();
      toast.show('Sets Applied', `${this.activeSetConfig.setCount} set(s) ready for this print session only.`, 'info');
    });

    document.getElementById('printBtnSaveMultiSetPreset')?.addEventListener('click', () => {
      this.activeSetConfig = this.engine.savePresetSetConfig(
        this.engine.activePreset,
        this.draftSetConfig
      );
      this._updateMultiSetButtonBadge();
      this.renderDocumentList();
      this.closeMultiSetModal();
      toast.show(
        'Saved Print Sets',
        `Saved ${this.activeSetConfig.setCount} Set(s) as sub-rule under "${this.engine.activePreset}" (Master Preset untouched).`,
        'success'
      );
    });
  }

  openMultiSetModal() {
    this.draftSetConfig = this.engine.normalizeSetConfig(this.activeSetConfig || this.engine.getPresetSetConfig());
    document.getElementById('printMultiSetModal')?.classList.remove('hidden');
    this._renderMultiSetModal();
  }

  closeMultiSetModal() {
    this.draftSetConfig = null;
    document.getElementById('printMultiSetModal')?.classList.add('hidden');
  }

  _getMultiSetTargetDocTitles() {
    if (this.documents.length > 0) {
      return Array.from(new Set(this.documents.map(d => String(d.docType || d.name || '').toUpperCase().trim()).filter(Boolean)));
    }
    return this.engine.getPresetDocs(this.engine.activePreset);
  }

  _renderMultiSetModal() {
    const cfg = this.draftSetConfig;
    if (!cfg) return;

    const pillsHost = document.getElementById('printMultiSetPillsHost');
    if (pillsHost) {
      while (pillsHost.firstChild) pillsHost.removeChild(pillsHost.firstChild);
      for (let n = 1; n <= 10; n++) {
        const isAct = cfg.setCount === n;
        const pill = createEl(
          'button',
          `w-7 h-7 rounded-lg font-mono-code text-[11.5px] font-bold border transition-all cursor-pointer ${
            isAct
              ? 'bg-primary text-on-primary border-primary shadow-xs'
              : 'bg-surface hover:bg-surface-container text-on-surface border-outline-variant/50'
          }`,
          String(n)
        );
        pill.type = 'button';
        pill.dataset.setCount = String(n);
        pill.addEventListener('click', () => {
          this.draftSetConfig = this.engine.normalizeSetConfig({ ...cfg, setCount: n });
          this._renderMultiSetModal();
        });
        pillsHost.appendChild(pill);
      }
    }

    const chkSep = document.getElementById('chkPrintSeparatorPage');
    if (chkSep) chkSep.checked = cfg.insertSeparator !== false;

    const thead = document.getElementById('printMultiSetMatrixHead');
    const tbody = document.getElementById('printMultiSetMatrixBody');
    const docTitles = this._getMultiSetTargetDocTitles();

    if (thead) {
      while (thead.firstChild) thead.removeChild(thead.firstChild);
      const tr = createEl('tr');
      tr.appendChild(createEl('th', 'py-2 px-3 w-10 text-center border-r border-outline-variant/30', '#'));
      tr.appendChild(createEl('th', 'py-2 px-3 min-w-[200px] border-r border-outline-variant/30', 'Document Name'));

      for (let s = 0; s < cfg.setCount; s++) {
        const setObj = cfg.sets[s];
        const th = createEl('th', 'py-2 px-2 text-center min-w-[105px] border-r border-outline-variant/25');
        const colWrap = createEl('div', 'flex flex-col items-center gap-1');

        const lblInput = createEl('input', 'w-24 px-1.5 py-0.5 rounded bg-surface border border-outline-variant/50 text-center font-bold text-[10.5px] text-on-surface normal-case');
        lblInput.type = 'text';
        lblInput.value = setObj.label;
        lblInput.addEventListener('input', (e) => {
          setObj.label = e.target.value;
          this._renderMultiSetSummary();
        });
        colWrap.appendChild(lblInput);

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
          tr.appendChild(createEl('td', 'py-2 px-3 text-center font-mono-code text-[11px] text-secondary border-r border-outline-variant/25', String(rIdx + 1)));
          tr.appendChild(createEl('td', 'py-2 px-3 font-bold text-on-surface text-[11.5px] border-r border-outline-variant/25', docTitle));

          for (let s = 0; s < cfg.setCount; s++) {
            const setObj = cfg.sets[s];
            const isExcluded = (setObj.excludedDocs || []).some(ex => canonicalizeDocKey(ex) === canonicalizeDocKey(docTitle));
            const td = createEl('td', 'py-2 px-2 text-center border-r border-outline-variant/20');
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
    const sampleDocs = this.documents.length > 0
      ? this.documents
      : this._getMultiSetTargetDocTitles().map(t => ({ docType: t, name: t, copies: 1 }));
    const res = this.engine.resolveSetPrintSequence(sampleDocs, this.draftSetConfig);
    const { activeSetsCount, totalDocItems, separatorPagesCount } = res.summary;
    const totalSheets = totalDocItems + separatorPagesCount;
    summaryEl.textContent = `${activeSetsCount} Active Set(s) • ${totalDocItems} Docs + ${separatorPagesCount} Separator(s) = ${totalSheets} Print Sheets`;
  }

  async _renderDocRenderedImages(doc, scale = 1.6) {
    await this._hydrateDocMedia(doc);
    if (doc.isPdf && doc.pdfDoc) {
      const numPages = doc.totalPages || doc.pdfDoc.numPages || 1;
      const pageUrls = [];
      for (let p = 1; p <= numPages; p++) {
        const page = await doc.pdfDoc.getPage(p);
        const viewport = page.getViewport({ scale, rotation: doc.rotation || 0 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        pageUrls.push({ kind: 'canvas', dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height });
      }
      return pageUrls;
    }
    if (doc.url) {
      return [{ kind: 'img', src: doc.url, alt: doc.name, rotation: doc.rotation || 0 }];
    }
    return [];
  }

  _createRenderedSheetNode(renderedPage, isPreviewModal = true) {
    const cls = isPreviewModal ? 'print-preview-a4-sheet' : 'print-studio-a4-page';
    const card = createEl('div', cls);
    const img = createEl('img', '');
    img.src = renderedPage.kind === 'canvas' ? renderedPage.dataUrl : renderedPage.src;
    img.alt = renderedPage.alt || 'Document Sheet';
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
    await this.openPrintPreviewModal();
  }

  async openPrintPreviewModal() {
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

    const plan = this.engine.resolveSetPrintSequence(this.documents, this.activeSetConfig);
    if (plan.items.length === 0) {
      toast.show('All Docs Excluded', 'Every loaded document is unchecked in the current Multi-Set Matrix.', 'warning');
      return;
    }

    while (host.firstChild) host.removeChild(host.firstChild);
    const cache = new Map();
    let sheetCount = 0;

    for (const item of plan.items) {
      if (item.isSeparator) {
        sheetCount++;
        host.appendChild(this._createSeparatorSheetNode(item.cornerText, true));
        continue;
      }

      const doc = item.doc;
      if (!cache.has(doc.id)) {
        cache.set(doc.id, await this._renderDocRenderedImages(doc, 1.6));
      }
      const renderedPages = cache.get(doc.id) || [];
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
      invoke('set_print_preview_active', { active: true }).catch(() => {});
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
      invoke('set_print_preview_active', { active: false }).catch(() => {});
    }
  }

  async _executeNativePrint() {
    if (this.documents.length === 0) {
      toast.show('Print Queue Empty', 'Load documents first via Auto Add Files or Manual Add Files.', 'warning');
      return;
    }
    if (this.isPrinting) return;

    const plan = this.engine.resolveSetPrintSequence(this.documents, this.activeSetConfig);
    if (plan.items.length === 0) {
      toast.show('All Docs Excluded', 'Every loaded document is unchecked in the current Multi-Set Matrix.', 'warning');
      return;
    }

    const container = document.getElementById('printStudioBatchContainer');
    if (!container) return;

    this.isPrinting = true;
    const origParent = container.parentNode;
    if (origParent !== document.body) {
      document.body.appendChild(container);
    }

    while (container.firstChild) container.removeChild(container.firstChild);
    toast.show('Preparing Print Window', `Rendering ${plan.summary.activeSetsCount} Set(s) for A4 Print...`, 'info');

    try {
      const cache = new Map();
      for (const item of plan.items) {
        if (item.isSeparator) {
          container.appendChild(this._createSeparatorSheetNode(item.cornerText, false));
          continue;
        }
        const doc = item.doc;
        if (!cache.has(doc.id)) {
          cache.set(doc.id, await this._renderDocRenderedImages(doc, 2.0));
        }
        const renderedPages = cache.get(doc.id) || [];
        renderedPages.forEach(rp => {
          container.appendChild(this._createRenderedSheetNode(rp, false));
        });
      }

      document.body.classList.add('print-studio-is-printing');
      const invoke = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
      if (typeof invoke === 'function') {
        invoke('set_print_preview_active', { active: true }).catch(() => {});
      }

      const cleanup = () => {
        document.body.classList.remove('print-studio-is-printing');
        while (container.firstChild) container.removeChild(container.firstChild);
        if (origParent && origParent !== document.body) origParent.appendChild(container);
        const previewModal = document.getElementById('printStudioPreviewModal');
        const stillPreviewOpen = previewModal && !previewModal.classList.contains('hidden');
        if (!stillPreviewOpen && typeof invoke === 'function') {
          invoke('set_print_preview_active', { active: false }).catch(() => {});
        }
        this.isPrinting = false;
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup, { once: true });

      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      window.print();

      setTimeout(() => {
        if (this.isPrinting) cleanup();
      }, 2500);
    } catch (err) {
      document.body.classList.remove('print-studio-is-printing');
      this.isPrinting = false;
      toast.show('Print Error', err.message, 'error');
    }
  }
}

export function initPrintStudioUI() {
  const manager = new PrintStudioUIManager();
  manager.init();
  if (typeof window !== 'undefined') {
    window.printStudioUI = manager;
  }
  return manager;
}
