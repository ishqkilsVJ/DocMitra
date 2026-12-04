/**
 * DocMitra System Rules & Settings Modal Controller
 * Handles modal open/close, internal sub-navigation, and safe rule additions.
 * STRICT RULE: No innerHTML for dynamic content, never override window.alert.
 */

import { toast } from './toast.js';

export class SettingsModalManager {
  constructor() {
    this.overlay = document.getElementById('settings-modal-overlay');
    this.modal = document.getElementById('settingsModal');
    this.openBtn = document.getElementById('openSettingsBtn');
    this.closeBtn = document.getElementById('closeSettingsBtn');
    this.subnavBtns = document.querySelectorAll('.settings-subnav-btn');
    this.sections = document.querySelectorAll('.settings-section');
    this.isOpen = false;
  }

  init() {
    this._bindOpenClose();
    this._bindSubnav();
  }

  open() {
    if (!this.overlay) return;
    this.overlay.classList.remove('hidden');
    this.isOpen = true;
    document.body.style.overflow = 'hidden';
  }

  close() {
    if (!this.overlay) return;
    this.overlay.classList.add('hidden');
    this.isOpen = false;
    document.body.style.overflow = '';
  }

  _bindOpenClose() {
    if (this.openBtn) {
      this.openBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.open();
      });
    }

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.close();
      });
    }

    // Close when clicking on backdrop scrim outside modal card
    if (this.overlay) {
      this.overlay.addEventListener('click', (e) => {
        if (e.target === this.overlay) {
          this.close();
        }
      });
    }

    // Keyboard shortcuts: Esc to close, Ctrl+, to open
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        e.preventDefault();
        this.close();
      } else if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        if (this.isOpen) {
          this.close();
        } else {
          this.open();
        }
      }
    });
  }

  _bindSubnav() {
    const ACTIVE_SUB_CLASSES = ['bg-surface-container-lowest', 'text-primary', 'font-semibold', 'shadow-xs', 'border-l-[3px]', 'border-primary'];
    const INACTIVE_SUB_CLASSES = ['text-on-surface-variant', 'hover:bg-surface-container', 'hover:text-on-surface'];

    this.subnavBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetSectionId = btn.getAttribute('data-target-section');

        // Update button styles
        this.subnavBtns.forEach(b => {
          b.classList.remove(...ACTIVE_SUB_CLASSES);
          b.classList.add(...INACTIVE_SUB_CLASSES);
        });
        btn.classList.remove(...INACTIVE_SUB_CLASSES);
        btn.classList.add(...ACTIVE_SUB_CLASSES);

        // Switch visible section
        this.sections.forEach(sec => {
          if (sec.id === targetSectionId) {
            sec.classList.remove('hidden');
          } else {
            sec.classList.add('hidden');
          }
        });
      });
    });
  }

}
