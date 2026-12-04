/**
 * DocMitra Global Custom Dropdown Component (shared/dm_dropdown.js)
 * Enforces unified Administrative Bento Workstation dropdown UX across all modules:
 * - Crisp Bento trigger + portal-mounted menu (z-index: 99999)
 * - Smart viewport flip (auto opens upward when constrained below)
 * - Auto sticky search when options > 8
 * - Full keyboard navigation (ArrowUp/ArrowDown/Enter/Escape/Home/End)
 * - Zero-regression auto-enhancer keeping native <select> value & change events 100% intact
 */

const CHECK_SVG = `<svg class="dm-dd-check" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.704 5.29a1 1 0 01.006 1.414l-7.25 7.3a1 1 0 01-1.42 0l-3.75-3.775a1 1 0 111.418-1.41l3.04 3.06 6.54-6.584a1 1 0 011.416-.005z" clip-rule="evenodd"/></svg>`;
const CHEVRON_SVG = `<svg class="dm-dd-chevron" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd"/></svg>`;
const SEARCH_SVG = `<svg class="dm-dd-search-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clip-rule="evenodd"/></svg>`;

const LAYOUT_CLASS_RE = /^(w-|min-w-|max-w-|col-span-|flex-|shrink|grow|self-)/;
const instances = new WeakMap();
let activeInstance = null;
let globalObserver = null;
let globalListenersAttached = false;
let idCounter = 1;

function shouldSkipSelect(selectEl) {
  if (!selectEl || selectEl.tagName !== 'SELECT') return true;
  if (selectEl.dataset.dmDropdown === 'off') return true;
  if (selectEl.multiple || (Number(selectEl.size) > 1)) return true;
  if (selectEl.classList.contains('hidden') && !selectEl.classList.contains('dm-native-select')) return true;
  return false;
}

function parseOptionMeta(opt) {
  const rawText = (opt.textContent || '').trim();
  const explicitBadge = opt.dataset?.dmBadge || opt.dataset?.badge || '';
  const explicitTone = opt.dataset?.dmBadgeTone || opt.dataset?.badgeTone || '';
  if (explicitBadge) {
    return { text: rawText, badge: explicitBadge, tone: explicitTone || 'blue' };
  }
  const customSuffix = ' [Custom Column]';
  if (rawText.endsWith(customSuffix)) {
    return { text: rawText.slice(0, -customSuffix.length), badge: 'Custom', tone: 'blue' };
  }
  return { text: rawText, badge: '', tone: '' };
}

function hideStaticSiblingChevron(selectEl) {
  const next = selectEl.nextElementSibling;
  if (next && next.tagName === 'SPAN' && next.classList.contains('pointer-events-none')) {
    const iconTxt = (next.textContent || '').trim();
    if (iconTxt === 'expand_more' || iconTxt === 'keyboard_arrow_down' || iconTxt === 'arrow_drop_down') {
      next.style.display = 'none';
      next.dataset.dmHiddenChevron = '1';
    }
  }
}

export class DocMitraDropdown {
  constructor(selectEl, options = {}) {
    this.select = selectEl;
    this.options = {
      searchThreshold: options.searchThreshold ?? 8,
      searchPlaceholder: options.searchPlaceholder || 'Search options...'
    };
    this.id = `dm-dd-${idCounter++}`;
    this.isOpen = false;
    this.highlightedIdx = -1;
    this.searchQuery = '';
    this.typeAheadBuf = '';
    this.typeAheadTimer = null;

    this._mount();
    this._hookSelectBindings();
    this.syncFromSelect();
  }

  _mount() {
    const sel = this.select;
    hideStaticSiblingChevron(sel);

    this.wrap = document.createElement('div');
    this.wrap.className = 'dm-dd-wrap';

    // Carry responsive flex / grid width classes cleanly onto wrapper
    const clsList = Array.from(sel.classList);
    clsList.forEach(cls => {
      if (LAYOUT_CLASS_RE.test(cls)) {
        this.wrap.classList.add(cls);
      }
    });
    if (clsList.includes('w-full') || clsList.includes('flex-1')) {
      this.wrap.classList.add('is-full');
    }
    if (sel.closest('.doc-table')) {
      this.wrap.classList.add('is-compact', 'is-table-cell');
    } else if (clsList.includes('bg-transparent') && sel.id === 'renamerMasterStudentSelect') {
      this.wrap.classList.add('is-compact', 'is-pill-inline');
    } else if (
      clsList.includes('docreg-studio-select') ||
      clsList.includes('sel-global-doc-badge') ||
      sel.closest('.h-8') ||
      sel.id === 'sequencePresetSelect'
    ) {
      this.wrap.classList.add('is-compact');
    }

    this.trigger = document.createElement('button');
    this.trigger.type = 'button';
    this.trigger.className = 'dm-dd-trigger';
    this.trigger.setAttribute('role', 'combobox');
    this.trigger.setAttribute('aria-haspopup', 'listbox');
    this.trigger.setAttribute('aria-expanded', 'false');
    this.trigger.setAttribute('aria-controls', `${this.id}-listbox`);
    if (sel.id) this.trigger.dataset.forSelect = sel.id;
    if (sel.title) this.trigger.title = sel.title;

    this.labelRow = document.createElement('span');
    this.labelRow.className = 'dm-dd-label-row';

    this.valueSpan = document.createElement('span');
    this.valueSpan.className = 'dm-dd-value';

    this.triggerBadge = document.createElement('span');
    this.triggerBadge.className = 'dm-dd-badge hidden';

    this.labelRow.appendChild(this.valueSpan);
    this.labelRow.appendChild(this.triggerBadge);

    this.chevronWrap = document.createElement('span');
    this.chevronWrap.className = 'inline-flex items-center shrink-0';
    this.chevronWrap.innerHTML = CHEVRON_SVG;

    this.trigger.appendChild(this.labelRow);
    this.trigger.appendChild(this.chevronWrap);

    const parent = sel.parentNode;
    parent.insertBefore(this.wrap, sel);
    this.wrap.appendChild(this.trigger);
    this.wrap.appendChild(sel);

    sel.classList.add('dm-native-select');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');

    this.trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.select.disabled) return;
      if (this.isOpen) this.close();
      else this.open();
    });

    this.trigger.addEventListener('keydown', (e) => this._handleTriggerKeydown(e));
  }

  _hookSelectBindings() {
    const sel = this.select;
    const protoDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    const idxDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');

    if (protoDesc && !sel._dmValueHooked) {
      sel._dmValueHooked = true;
      const self = this;
      Object.defineProperty(sel, 'value', {
        configurable: true,
        get() {
          return protoDesc.get.call(this);
        },
        set(val) {
          protoDesc.set.call(this, val);
          self.syncFromSelect();
        }
      });
      if (idxDesc) {
        Object.defineProperty(sel, 'selectedIndex', {
          configurable: true,
          get() {
            return idxDesc.get.call(this);
          },
          set(val) {
            idxDesc.set.call(this, val);
            self.syncFromSelect();
          }
        });
      }
    }

    sel.addEventListener('change', () => this.syncFromSelect());

    this._syncScheduled = false;
    this._observer = new MutationObserver(() => {
      if (this._syncScheduled) return;
      this._syncScheduled = true;
      queueMicrotask(() => {
        this._syncScheduled = false;
        this.syncFromSelect();
        if (this.isOpen) {
          this._renderOptions();
          this._positionMenu();
        }
      });
    });
    this._observer.observe(sel, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'title']
    });
  }

  syncFromSelect() {
    const sel = this.select;
    this.trigger.disabled = Boolean(sel.disabled);
    if (sel.title) this.trigger.title = sel.title;

    const opts = Array.from(sel.options || []);
    const selectedOpt = sel.selectedIndex >= 0 ? opts[sel.selectedIndex] : opts.find(o => o.selected) || opts[0];
    if (selectedOpt) {
      const meta = parseOptionMeta(selectedOpt);
      this.valueSpan.textContent = meta.text || 'Select...';
      const isPlaceholder = selectedOpt.value === '' && selectedOpt.disabled;
      this.valueSpan.classList.toggle('is-placeholder', isPlaceholder);
      if (meta.badge) {
        this.triggerBadge.textContent = meta.badge;
        this.triggerBadge.className = `dm-dd-badge ${meta.tone ? `is-${meta.tone}` : ''}`;
      } else {
        this.triggerBadge.className = 'dm-dd-badge hidden';
      }
    } else {
      this.valueSpan.textContent = 'Select...';
      this.valueSpan.classList.add('is-placeholder');
      this.triggerBadge.className = 'dm-dd-badge hidden';
    }
  }

  _buildMenu() {
    if (this.menu) this.menu.remove();
    const menu = document.createElement('div');
    menu.id = `${this.id}-listbox`;
    menu.className = 'dm-dd-menu';
    menu.setAttribute('role', 'listbox');

    const totalCount = this.select.options ? this.select.options.length : 0;
    if (totalCount > this.options.searchThreshold) {
      const searchWrap = document.createElement('div');
      searchWrap.className = 'dm-dd-search-wrap';
      searchWrap.innerHTML = SEARCH_SVG;

      const searchInput = document.createElement('input');
      searchInput.type = 'text';
      searchInput.className = 'dm-dd-search-input';
      searchInput.placeholder = this.options.searchPlaceholder;
      searchInput.value = this.searchQuery;
      searchInput.autocomplete = 'off';
      searchInput.addEventListener('click', (e) => e.stopPropagation());
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        this.highlightedIdx = -1;
        this._renderOptions();
        this._positionMenu();
      });
      searchInput.addEventListener('keydown', (e) => this._handleMenuKeydown(e));

      searchWrap.appendChild(searchInput);
      menu.appendChild(searchWrap);
      this.searchInput = searchInput;
    } else {
      this.searchInput = null;
    }

    this.listEl = document.createElement('div');
    this.listEl.className = 'dm-dd-list';
    menu.appendChild(this.listEl);

    menu.addEventListener('click', (e) => e.stopPropagation());
    this.menu = menu;
    document.body.appendChild(menu);
    this._renderOptions();
  }

  _getVisibleItems() {
    const q = this.searchQuery.trim().toLowerCase();
    const sel = this.select;
    const rows = [];
    Array.from(sel.children || []).forEach(child => {
      if (child.tagName === 'OPTGROUP') {
        const groupOpts = Array.from(child.children || []).filter(o => {
          if (o.tagName !== 'OPTION') return false;
          if (!q) return true;
          return (o.textContent || '').toLowerCase().includes(q);
        });
        if (groupOpts.length > 0) {
          rows.push({ kind: 'group', label: child.label || '' });
          groupOpts.forEach(o => rows.push({ kind: 'option', opt: o, disabled: Boolean(o.disabled || child.disabled) }));
        }
      } else if (child.tagName === 'OPTION') {
        if (!q || (child.textContent || '').toLowerCase().includes(q)) {
          rows.push({ kind: 'option', opt: child, disabled: Boolean(child.disabled) });
        }
      }
    });
    return rows;
  }

  _renderOptions() {
    if (!this.listEl) return;
    this.listEl.innerHTML = '';
    this.optionButtons = [];

    const rows = this._getVisibleItems();
    const selIdx = this.select.selectedIndex;
    const optionRows = rows.filter(r => r.kind === 'option');

    if (optionRows.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'dm-dd-empty';
      empty.textContent = 'No matching options';
      this.listEl.appendChild(empty);
      return;
    }

    if (this.highlightedIdx < 0 || this.highlightedIdx >= optionRows.length) {
      const activePos = optionRows.findIndex(r => r.opt.index === selIdx && !r.disabled);
      this.highlightedIdx = activePos >= 0 ? activePos : optionRows.findIndex(r => !r.disabled);
    }

    let optCounter = 0;
    rows.forEach(row => {
      if (row.kind === 'group') {
        const grp = document.createElement('div');
        grp.className = 'dm-dd-group-label';
        grp.textContent = row.label;
        this.listEl.appendChild(grp);
        return;
      }

      const idx = optCounter++;
      const opt = row.opt;
      const isSelected = opt.index === selIdx;
      const meta = parseOptionMeta(opt);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dm-dd-option';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      if (row.disabled) btn.classList.add('is-disabled');
      if (isSelected) btn.classList.add('is-selected');
      if (idx === this.highlightedIdx && !row.disabled) btn.classList.add('is-highlighted');

      const mainSpan = document.createElement('span');
      mainSpan.className = 'dm-dd-opt-main';

      const textSpan = document.createElement('span');
      textSpan.className = 'dm-dd-opt-text';
      textSpan.textContent = meta.text;
      mainSpan.appendChild(textSpan);

      if (meta.badge) {
        const badgeSpan = document.createElement('span');
        badgeSpan.className = `dm-dd-badge ${meta.tone ? `is-${meta.tone}` : ''}`;
        badgeSpan.textContent = meta.badge;
        mainSpan.appendChild(badgeSpan);
      }

      btn.appendChild(mainSpan);
      if (isSelected) {
        const checkWrap = document.createElement('span');
        checkWrap.className = 'inline-flex items-center shrink-0';
        checkWrap.innerHTML = CHECK_SVG;
        btn.appendChild(checkWrap);
      }

      if (!row.disabled) {
        btn.addEventListener('mouseenter', () => {
          this._setHighlight(idx);
        });
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this._selectOption(opt);
        });
      }

      this.listEl.appendChild(btn);
      this.optionButtons.push({ btn, opt, disabled: row.disabled });
    });

    this._scrollHighlightedIntoView();
  }

  _setHighlight(idx) {
    this.highlightedIdx = idx;
    (this.optionButtons || []).forEach((item, i) => {
      item.btn.classList.toggle('is-highlighted', i === idx && !item.disabled);
    });
  }

  _scrollHighlightedIntoView() {
    const entry = this.optionButtons?.[this.highlightedIdx];
    if (entry?.btn && typeof entry.btn.scrollIntoView === 'function') {
      entry.btn.scrollIntoView({ block: 'nearest' });
    }
  }

  _selectOption(opt) {
    if (!opt || opt.disabled) return;
    const prevIdx = this.select.selectedIndex;
    this.select.selectedIndex = opt.index;
    this.syncFromSelect();
    this.close();
    this.trigger.focus({ preventScroll: true });
    if (prevIdx !== opt.index) {
      this.select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  _positionMenu() {
    if (!this.menu || !this.trigger) return;
    const rect = this.trigger.getBoundingClientRect();
    const minW = Math.max(rect.width, 160);
    this.menu.style.minWidth = `${minW}px`;
    this.menu.style.maxHeight = '';
    if (this.listEl) this.listEl.style.maxHeight = '260px';

    const spaceBelow = window.innerHeight - rect.bottom - 10;
    const spaceAbove = rect.top - 10;

    // Measure natural menu height
    this.menu.style.visibility = 'hidden';
    this.menu.style.top = '0px';
    this.menu.style.left = '0px';
    const menuRect = this.menu.getBoundingClientRect();
    const searchH = this.searchInput ? 44 : 0;
    const naturalH = menuRect.height;

    let flipUp = false;
    let maxListH = 260;
    if (spaceBelow < Math.min(naturalH, 210) && spaceAbove > spaceBelow) {
      flipUp = true;
      maxListH = Math.max(110, Math.min(260, spaceAbove - searchH - 12));
    } else {
      maxListH = Math.max(110, Math.min(260, spaceBelow - searchH - 12));
    }
    if (this.listEl) this.listEl.style.maxHeight = `${maxListH}px`;

    let finalRect = this.menu.getBoundingClientRect();
    let topPos = flipUp
      ? (rect.top - finalRect.height - 5)
      : (rect.bottom + 5);
    topPos = Math.max(8, Math.min(window.innerHeight - finalRect.height - 8, topPos));

    let leftPos = rect.left;
    if (leftPos + finalRect.width > window.innerWidth - 8) {
      leftPos = Math.max(8, window.innerWidth - finalRect.width - 8);
    }
    leftPos = Math.max(8, leftPos);

    this.menu.classList.toggle('is-flipped', flipUp);
    this.menu.style.top = `${Math.round(topPos)}px`;
    this.menu.style.left = `${Math.round(leftPos)}px`;
    this.menu.style.visibility = 'visible';
  }

  open() {
    if (this.select.disabled) return;
    if (typeof this.trigger.scrollIntoView === 'function') {
      this.trigger.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const rect = this.trigger.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    if (activeInstance && activeInstance !== this) {
      activeInstance.close();
    }
    this.isOpen = true;
    this.searchQuery = '';
    this.highlightedIdx = -1;
    activeInstance = this;
    this.trigger.setAttribute('aria-expanded', 'true');
    this._buildMenu();
    this._positionMenu();

    requestAnimationFrame(() => {
      if (this.searchInput) {
        this.searchInput.focus({ preventScroll: true });
      }
      this._scrollHighlightedIntoView();
    });
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.trigger.setAttribute('aria-expanded', 'false');
    if (this.menu) {
      this.menu.remove();
      this.menu = null;
      this.listEl = null;
      this.searchInput = null;
      this.optionButtons = [];
    }
    if (activeInstance === this) {
      activeInstance = null;
    }
  }

  _moveHighlight(delta) {
    const items = this.optionButtons || [];
    if (items.length === 0) return;
    let next = this.highlightedIdx;
    for (let step = 0; step < items.length; step++) {
      next = (next + delta + items.length) % items.length;
      if (!items[next].disabled) {
        this._setHighlight(next);
        this._scrollHighlightedIntoView();
        return;
      }
    }
  }

  _handleTriggerKeydown(e) {
    if (this.select.disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!this.isOpen) {
        this.open();
      } else {
        this._handleMenuKeydown(e);
      }
      return;
    }
    if (e.key === 'Escape' && this.isOpen) {
      e.preventDefault();
      this.close();
    }
  }

  _handleMenuKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.close();
      this.trigger.focus({ preventScroll: true });
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this._moveHighlight(1);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      this._moveHighlight(-1);
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      const first = (this.optionButtons || []).findIndex(i => !i.disabled);
      if (first >= 0) {
        this._setHighlight(first);
        this._scrollHighlightedIntoView();
      }
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      const items = this.optionButtons || [];
      for (let i = items.length - 1; i >= 0; i--) {
        if (!items[i].disabled) {
          this._setHighlight(i);
          this._scrollHighlightedIntoView();
          break;
        }
      }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const entry = this.optionButtons?.[this.highlightedIdx];
      if (entry && !entry.disabled) {
        this._selectOption(entry.opt);
      }
      return;
    }
    if (!this.searchInput && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      this.typeAheadBuf += e.key.toLowerCase();
      clearTimeout(this.typeAheadTimer);
      this.typeAheadTimer = setTimeout(() => { this.typeAheadBuf = ''; }, 650);
      const matchIdx = (this.optionButtons || []).findIndex(
        item => !item.disabled && (item.opt.textContent || '').trim().toLowerCase().startsWith(this.typeAheadBuf)
      );
      if (matchIdx >= 0) {
        this._setHighlight(matchIdx);
        this._scrollHighlightedIntoView();
      }
    }
  }

  destroy() {
    this.close();
    this._observer?.disconnect();
  }

  static closeAll() {
    if (activeInstance) activeInstance.close();
  }

  static enhance(selectEl, options = {}) {
    if (shouldSkipSelect(selectEl)) return null;
    if (instances.has(selectEl)) {
      const existing = instances.get(selectEl);
      existing.syncFromSelect();
      return existing;
    }
    const inst = new DocMitraDropdown(selectEl, options);
    instances.set(selectEl, inst);
    DocMitraDropdown._ensureGlobalListeners();
    return inst;
  }

  static enhanceAll(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return [];
    const results = [];
    if (root.tagName === 'SELECT') {
      const inst = DocMitraDropdown.enhance(root);
      if (inst) results.push(inst);
      return results;
    }
    root.querySelectorAll('select').forEach(sel => {
      const inst = DocMitraDropdown.enhance(sel);
      if (inst) results.push(inst);
    });
    return results;
  }

  static observe(root = document.body) {
    DocMitraDropdown._ensureGlobalListeners();
    DocMitraDropdown.enhanceAll(root);
    if (globalObserver || !root || typeof MutationObserver === 'undefined') return;
    globalObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1) {
            DocMitraDropdown.enhanceAll(node);
          }
        }
      }
    });
    globalObserver.observe(root, { childList: true, subtree: true });
  }

  static _ensureGlobalListeners() {
    if (globalListenersAttached || typeof window === 'undefined') return;
    globalListenersAttached = true;

    document.addEventListener('click', (e) => {
      if (!activeInstance) return;
      if (activeInstance.wrap?.contains(e.target) || activeInstance.menu?.contains(e.target)) return;
      activeInstance.close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activeInstance?.isOpen) {
        activeInstance.close();
      }
    });

    window.addEventListener('resize', () => {
      if (activeInstance?.isOpen) activeInstance._positionMenu();
    });

    window.addEventListener('scroll', (e) => {
      if (!activeInstance?.isOpen) return;
      if (activeInstance.menu?.contains(e.target)) return;
      if (!document.body.contains(activeInstance.trigger)) {
        activeInstance.close();
        return;
      }
      activeInstance._positionMenu();
    }, true);
  }
}

if (typeof window !== 'undefined') {
  window.DocMitraDropdown = DocMitraDropdown;
}
