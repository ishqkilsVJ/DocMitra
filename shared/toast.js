/**
 * DocMitra Suite — Unified Bottom Action Bar Toast Notification Controller
 * Single Canonical Implementation (shared/toast.js) per AGENTS.md Rule 4.7
 *
 * Rules:
 * 1. Bottom Action Bar Placement: Renders inside the active `.bottom-toast-slot` (modal footer first,
 *    then active view's dark bottom footer bar), ensuring zero overlap and single-spot consistency.
 * 2. High-Contrast Legibility: Crisp white/light text and bright semantic accents on dark slate surfaces.
 * 3. Anti-Stacking (max 1 visible) + Smart Counter Merging (`×N`).
 * 4. Snappy Auto-Dismiss: 2.2s for info/success, 3.2s for warning/error. Actionable Undo persists.
 */

class UnifiedToastManager {
  constructor() {
    this.activeToast = null;
    this.maxVisible = 1;
  }

  _isVisibleEl(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return false;
    if (el.closest('.hidden')) return false;
    const style = typeof window !== 'undefined' && window.getComputedStyle ? window.getComputedStyle(el) : null;
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 || rect.height > 0;
  }

  _getActiveSlot() {
    if (typeof document === 'undefined') return null;

    // 1. Prefer an open modal's bottom toast slot if visible (child popups first, then Master Data Hub or Settings)
    const modalSelectors = [
      '#masterManageColumnsModal:not(.hidden) .bottom-toast-slot',
      '#masterStudentFormModal:not(.hidden) .bottom-toast-slot',
      '#docmitraMasterHubModal:not(.hidden) .bottom-toast-slot',
      '#settings-modal-overlay:not(.hidden) .bottom-toast-slot'
    ];
    for (const sel of modalSelectors) {
      const slot = document.querySelector(sel);
      if (slot && this._isVisibleEl(slot)) return slot;
    }

    // 2. Prefer currently active visible view's dark Bottom Action Bar slot
    const activeViewSlot = document.querySelector('.view-pane:not(.hidden) .bottom-toast-slot');
    if (activeViewSlot && this._isVisibleEl(activeViewSlot)) {
      return activeViewSlot;
    }

    // 3. Fallback: scan any visible .bottom-toast-slot
    const allSlots = document.querySelectorAll('.bottom-toast-slot');
    for (const s of allSlots) {
      if (this._isVisibleEl(s)) return s;
    }

    // 4. Last-resort bottom-bar container if no footer is currently visible
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    container.style.zIndex = '99999';
    return container;
  }

  success(title, subtitle = '', duration = null) {
    this.show(title, subtitle, 'success', duration);
  }

  error(title, subtitle = '', duration = null) {
    this.show(title, subtitle, 'error', duration);
  }

  warning(title, subtitle = '', duration = null) {
    this.show(title, subtitle, 'warning', duration);
  }

  info(title, subtitle = '', duration = null) {
    this.show(title, subtitle, 'info', duration);
  }

  show(title, subtitle = '', type = 'info', duration = null, action = null) {
    const slot = this._getActiveSlot();
    if (!slot) return;

    const cleanTitle = (title || '').trim();
    const cleanSub = (subtitle || '').trim();
    const key = `${type}:${cleanTitle}`;

    let autoDuration = duration;
    if (autoDuration === null || autoDuration === undefined) {
      if (action && typeof action.onClick === 'function') {
        autoDuration = 0;
      } else if (type === 'warning' || type === 'error') {
        autoDuration = 3200;
      } else {
        autoDuration = 2200;
      }
    }

    if (this.activeToast && this.activeToast.key === key && !action && !this.activeToast.action && this.activeToast.slot === slot) {
      this.activeToast.count += 1;
      this._updateInPlace(this.activeToast, cleanTitle, cleanSub, autoDuration);
      return;
    }

    if (this.activeToast) {
      this._removeToast(this.activeToast, true);
    }

    this._createToastCard(cleanTitle, cleanSub, type, autoDuration, action, key, slot);
  }

  _updateInPlace(toastObj, title, subtitle, duration) {
    if (!toastObj || !toastObj.el) return;

    if (toastObj.counterEl) {
      toastObj.counterEl.textContent = `×${toastObj.count}`;
      toastObj.counterEl.classList.remove('hidden');
    }

    if (toastObj.subtitleEl && subtitle) {
      toastObj.subtitleEl.textContent = subtitle;
    }

    toastObj.el.classList.add('toast-pulse');
    setTimeout(() => {
      if (toastObj.el) toastObj.el.classList.remove('toast-pulse');
    }, 180);

    if (toastObj.timer) {
      clearTimeout(toastObj.timer);
      toastObj.timer = null;
    }
    if (duration > 0) {
      toastObj.timer = setTimeout(() => {
        this._removeToast(toastObj);
      }, duration);
    }
  }

  _createToastCard(title, subtitle, type, duration, action, key, slot) {
    while (slot.firstChild) {
      slot.removeChild(slot.firstChild);
    }

    const typeClass = type === 'success'
      ? 'toast-success'
      : (type === 'warning' ? 'toast-warning' : (type === 'error' ? 'toast-error' : 'toast-info'));

    const toastEl = document.createElement('div');
    toastEl.className = `toast-item ${typeClass} select-none pointer-events-auto`;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'material-symbols-outlined text-[16px] shrink-0';
    if (type === 'success') {
      iconSpan.textContent = 'check_circle';
      iconSpan.style.color = '#34d399';
    } else if (type === 'warning') {
      iconSpan.textContent = 'warning';
      iconSpan.style.color = '#fbbf24';
    } else if (type === 'error') {
      iconSpan.textContent = 'error';
      iconSpan.style.color = '#fb7185';
    } else {
      iconSpan.textContent = 'info';
      iconSpan.style.color = '#60a5fa';
    }
    toastEl.appendChild(iconSpan);

    const textWrap = document.createElement('div');
    textWrap.className = 'flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden';

    const titleEl = document.createElement('span');
    titleEl.className = 'font-bold text-[11.5px] leading-tight truncate';
    titleEl.style.color = '#ffffff';
    titleEl.textContent = title;
    textWrap.appendChild(titleEl);

    const counterEl = document.createElement('span');
    counterEl.className = 'toast-counter-badge hidden shrink-0';
    counterEl.textContent = '×1';
    textWrap.appendChild(counterEl);

    let subtitleEl = null;
    if (subtitle) {
      subtitleEl = document.createElement('span');
      subtitleEl.className = 'text-[11px] leading-tight truncate font-mono-code';
      subtitleEl.style.color = '#e2e8f0';
      subtitleEl.textContent = `— ${subtitle}`;
      textWrap.appendChild(subtitleEl);
    }

    toastEl.appendChild(textWrap);

    if (action && typeof action.onClick === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'ml-1 px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10.5px] flex items-center gap-0.5 cursor-pointer active:scale-95 shadow-xs transition-all shrink-0';
      actionBtn.innerHTML = `
        <span class="material-symbols-outlined text-[12px]">undo</span>
        <span>${action.label || 'Undo'}</span>
      `;
      actionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._removeToast(toastObj, true);
        action.onClick();
      });
      toastEl.appendChild(actionBtn);
    }

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'ml-1 p-0.5 leading-none rounded hover:bg-slate-700/80 cursor-pointer flex items-center justify-center shrink-0';
    dismissBtn.style.color = '#cbd5e1';
    dismissBtn.setAttribute('aria-label', 'Dismiss notification');
    dismissBtn.innerHTML = '<span class="material-symbols-outlined text-[14px]">close</span>';
    dismissBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._removeToast(toastObj);
    });
    toastEl.appendChild(dismissBtn);

    const toastObj = {
      key,
      el: toastEl,
      slot,
      counterEl,
      subtitleEl,
      count: 1,
      timer: null,
      action
    };

    if (duration > 0) {
      toastObj.timer = setTimeout(() => {
        this._removeToast(toastObj);
      }, duration);
    }

    slot.appendChild(toastEl);
    this.activeToast = toastObj;
  }

  _removeToast(toastObj, immediate = false) {
    if (!toastObj || !toastObj.el) return;

    if (toastObj.timer) {
      clearTimeout(toastObj.timer);
      toastObj.timer = null;
    }

    if (this.activeToast === toastObj) {
      this.activeToast = null;
    }

    if (immediate) {
      if (toastObj.el.parentNode) {
        toastObj.el.parentNode.removeChild(toastObj.el);
      }
      return;
    }

    toastObj.el.classList.add('toast-leaving');
    setTimeout(() => {
      if (toastObj.el && toastObj.el.parentNode) {
        toastObj.el.parentNode.removeChild(toastObj.el);
      }
    }, 180);
  }
}

export const toast = new UnifiedToastManager();

export function showToast(title, type = 'info', subtitle = '', duration = null, action = null) {
  toast.show(title, subtitle, type, duration, action);
}

if (typeof window !== 'undefined') {
  window.DocMitraToast = toast;
  window.showToast = showToast;
}
