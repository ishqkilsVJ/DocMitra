/**
 * DocMitra Suite — Unified Suite-Wide Toast Notification System
 * Top-Right Safe Placement (AGENTS.md Rule 4.7 + components.css #toast-container)
 *
 * Rules:
 * 1. Top-Right Placement: Mounts inside `#toast-container` (`top: 4.75rem; right: 1.5rem; z-index: 99999`) so footer bars are never overlapped.
 * 2. Anti-Stacking (max 1 visible): New notifications replace the active toast cleanly.
 * 3. Smart Counter & In-Place Update: Rapid repetitive actions merge with '×N' badge.
 * 4. Snappy Auto-Dismiss: 2.2s for info/success, 3.2s for warning/error. Actionable Undo persists.
 */

class UnifiedToastManager {
  constructor() {
    this.activeToast = null;
    this.maxVisible = 1;
  }

  _getActiveSlot() {
    if (typeof document === 'undefined') return null;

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

  /**
   * Display a clean, non-blocking toast in the safe top-right container
   */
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

    if (this.activeToast && this.activeToast.key === key && !action && !this.activeToast.action) {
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
    toastEl.className = `toast-item ${typeClass} select-none`;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'material-symbols-outlined text-[18px] shrink-0';
    if (type === 'success') {
      iconSpan.textContent = 'check_circle';
      iconSpan.className += ' text-emerald-400';
    } else if (type === 'warning') {
      iconSpan.textContent = 'warning';
      iconSpan.className += ' text-amber-400';
    } else if (type === 'error') {
      iconSpan.textContent = 'error';
      iconSpan.className += ' text-rose-400';
    } else {
      iconSpan.textContent = 'info';
      iconSpan.className += ' text-blue-400';
    }
    toastEl.appendChild(iconSpan);

    const textCol = document.createElement('div');
    textCol.className = 'flex-1 min-w-0 flex flex-col gap-0.5';

    const titleRow = document.createElement('div');
    titleRow.className = 'flex items-center gap-1 min-w-0';

    const titleEl = document.createElement('span');
    titleEl.className = 'font-bold text-white text-[12px] truncate';
    titleEl.textContent = title;
    titleRow.appendChild(titleEl);

    const counterEl = document.createElement('span');
    counterEl.className = 'toast-counter-badge hidden shrink-0';
    counterEl.textContent = '×1';
    titleRow.appendChild(counterEl);

    textCol.appendChild(titleRow);

    let subtitleEl = null;
    if (subtitle) {
      subtitleEl = document.createElement('span');
      subtitleEl.className = 'text-slate-300 text-[11px] truncate font-mono-code';
      subtitleEl.textContent = subtitle;
      textCol.appendChild(subtitleEl);
    }

    toastEl.appendChild(textCol);

    if (action && typeof action.onClick === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'ml-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10.5px] flex items-center gap-0.5 cursor-pointer active:scale-95 shadow-xs transition-all shrink-0';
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
    dismissBtn.className = 'text-slate-400 hover:text-white ml-1 p-0.5 leading-none rounded hover:bg-slate-700/60 cursor-pointer flex items-center justify-center shrink-0';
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
