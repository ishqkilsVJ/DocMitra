// shared/dm_dropdown.js
var e = /^(w-|min-w-|max-w-|col-span-|flex-|shrink|grow|self-)/, t = /* @__PURE__ */ new WeakMap(), n = null, r = null, i = !1, a = 1;
function o(e) {
	return !!(!e || e.tagName !== "SELECT" || e.dataset.dmDropdown === "off" || e.multiple || Number(e.size) > 1 || e.classList.contains("hidden") && !e.classList.contains("dm-native-select"));
}
function s(e) {
	let t = (e.textContent || "").trim(), n = e.dataset?.dmBadge || e.dataset?.badge || "", r = e.dataset?.dmBadgeTone || e.dataset?.badgeTone || "";
	return n ? {
		text: t,
		badge: n,
		tone: r || "blue"
	} : t.endsWith(" [Custom Column]") ? {
		text: t.slice(0, -16),
		badge: "Custom",
		tone: "blue"
	} : {
		text: t,
		badge: "",
		tone: ""
	};
}
function c(e) {
	let t = e.nextElementSibling;
	if (t && t.tagName === "SPAN" && t.classList.contains("pointer-events-none")) {
		let e = (t.textContent || "").trim();
		(e === "expand_more" || e === "keyboard_arrow_down" || e === "arrow_drop_down") && (t.style.display = "none", t.dataset.dmHiddenChevron = "1");
	}
}
typeof window < "u" && (window.DocMitraDropdown = class l {
	constructor(e, t = {}) {
		this.select = e, this.options = {
			searchThreshold: t.searchThreshold ?? 8,
			searchPlaceholder: t.searchPlaceholder || "Search options..."
		}, this.id = `dm-dd-${a++}`, this.isOpen = !1, this.highlightedIdx = -1, this.searchQuery = "", this.typeAheadBuf = "", this.typeAheadTimer = null, this._mount(), this._hookSelectBindings(), this.syncFromSelect();
	}
	_mount() {
		let t = this.select;
		c(t), this.wrap = document.createElement("div"), this.wrap.className = "dm-dd-wrap";
		let n = Array.from(t.classList);
		n.forEach((t) => {
			e.test(t) && this.wrap.classList.add(t);
		}), (n.includes("w-full") || n.includes("flex-1")) && this.wrap.classList.add("is-full"), t.closest(".doc-table") ? this.wrap.classList.add("is-compact", "is-table-cell") : n.includes("bg-transparent") && t.id === "renamerMasterStudentSelect" ? this.wrap.classList.add("is-compact", "is-pill-inline") : (n.includes("docreg-studio-select") || n.includes("sel-global-doc-badge") || t.closest(".h-8") || t.id === "sequencePresetSelect") && this.wrap.classList.add("is-compact"), this.trigger = document.createElement("button"), this.trigger.type = "button", this.trigger.className = "dm-dd-trigger", this.trigger.setAttribute("role", "combobox"), this.trigger.setAttribute("aria-haspopup", "listbox"), this.trigger.setAttribute("aria-expanded", "false"), this.trigger.setAttribute("aria-controls", `${this.id}-listbox`), t.id && (this.trigger.dataset.forSelect = t.id), t.title && (this.trigger.title = t.title), this.labelRow = document.createElement("span"), this.labelRow.className = "dm-dd-label-row", this.valueSpan = document.createElement("span"), this.valueSpan.className = "dm-dd-value", this.triggerBadge = document.createElement("span"), this.triggerBadge.className = "dm-dd-badge hidden", this.labelRow.appendChild(this.valueSpan), this.labelRow.appendChild(this.triggerBadge), this.chevronWrap = document.createElement("span"), this.chevronWrap.className = "inline-flex items-center shrink-0", this.chevronWrap.innerHTML = "<svg class=\"dm-dd-chevron\" viewBox=\"0 0 20 20\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z\" clip-rule=\"evenodd\"/></svg>", this.trigger.appendChild(this.labelRow), this.trigger.appendChild(this.chevronWrap), t.parentNode.insertBefore(this.wrap, t), this.wrap.appendChild(this.trigger), this.wrap.appendChild(t), t.classList.add("dm-native-select"), t.tabIndex = -1, t.setAttribute("aria-hidden", "true"), this.trigger.addEventListener("click", (e) => {
			e.preventDefault(), e.stopPropagation(), this.select.disabled || (this.isOpen ? this.close() : this.open());
		}), this.trigger.addEventListener("keydown", (e) => this._handleTriggerKeydown(e));
	}
	_hookSelectBindings() {
		let e = this.select, t = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value"), n = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");
		if (t && !e._dmValueHooked) {
			e._dmValueHooked = !0;
			let r = this;
			Object.defineProperty(e, "value", {
				configurable: !0,
				get() {
					return t.get.call(this);
				},
				set(e) {
					t.set.call(this, e), r.syncFromSelect();
				}
			}), n && Object.defineProperty(e, "selectedIndex", {
				configurable: !0,
				get() {
					return n.get.call(this);
				},
				set(e) {
					n.set.call(this, e), r.syncFromSelect();
				}
			});
		}
		e.addEventListener("change", () => this.syncFromSelect()), this._syncScheduled = !1, this._observer = new MutationObserver(() => {
			this._syncScheduled || (this._syncScheduled = !0, queueMicrotask(() => {
				this._syncScheduled = !1, this.syncFromSelect(), this.isOpen && (this._renderOptions(), this._positionMenu());
			}));
		}), this._observer.observe(e, {
			childList: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: ["disabled", "title"]
		});
	}
	syncFromSelect() {
		let e = this.select;
		this.trigger.disabled = !!e.disabled, e.title && (this.trigger.title = e.title);
		let t = Array.from(e.options || []), n = e.selectedIndex >= 0 ? t[e.selectedIndex] : t.find((e) => e.selected) || t[0];
		if (n) {
			let e = s(n);
			this.valueSpan.textContent = e.text || "Select...";
			let t = n.value === "" && n.disabled;
			this.valueSpan.classList.toggle("is-placeholder", t), e.badge ? (this.triggerBadge.textContent = e.badge, this.triggerBadge.className = `dm-dd-badge ${e.tone ? `is-${e.tone}` : ""}`) : this.triggerBadge.className = "dm-dd-badge hidden";
		} else this.valueSpan.textContent = "Select...", this.valueSpan.classList.add("is-placeholder"), this.triggerBadge.className = "dm-dd-badge hidden";
	}
	_buildMenu() {
		this.menu && this.menu.remove();
		let e = document.createElement("div");
		if (e.id = `${this.id}-listbox`, e.className = "dm-dd-menu", e.setAttribute("role", "listbox"), (this.select.options ? this.select.options.length : 0) > this.options.searchThreshold) {
			let t = document.createElement("div");
			t.className = "dm-dd-search-wrap", t.innerHTML = "<svg class=\"dm-dd-search-icon\" viewBox=\"0 0 20 20\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z\" clip-rule=\"evenodd\"/></svg>";
			let n = document.createElement("input");
			n.type = "text", n.className = "dm-dd-search-input", n.placeholder = this.options.searchPlaceholder, n.value = this.searchQuery, n.autocomplete = "off", n.addEventListener("click", (e) => e.stopPropagation()), n.addEventListener("input", (e) => {
				this.searchQuery = e.target.value, this.highlightedIdx = -1, this._renderOptions(), this._positionMenu();
			}), n.addEventListener("keydown", (e) => this._handleMenuKeydown(e)), t.appendChild(n), e.appendChild(t), this.searchInput = n;
		} else this.searchInput = null;
		this.listEl = document.createElement("div"), this.listEl.className = "dm-dd-list", e.appendChild(this.listEl), e.addEventListener("click", (e) => e.stopPropagation()), this.menu = e, document.body.appendChild(e), this._renderOptions();
	}
	_getVisibleItems() {
		let e = this.searchQuery.trim().toLowerCase(), t = this.select, n = [];
		return Array.from(t.children || []).forEach((t) => {
			if (t.tagName === "OPTGROUP") {
				let r = Array.from(t.children || []).filter((t) => t.tagName === "OPTION" ? !e || (t.textContent || "").toLowerCase().includes(e) : !1);
				r.length > 0 && (n.push({
					kind: "group",
					label: t.label || ""
				}), r.forEach((e) => n.push({
					kind: "option",
					opt: e,
					disabled: !!(e.disabled || t.disabled)
				})));
			} else t.tagName === "OPTION" && (!e || (t.textContent || "").toLowerCase().includes(e)) && n.push({
				kind: "option",
				opt: t,
				disabled: !!t.disabled
			});
		}), n;
	}
	_renderOptions() {
		if (!this.listEl) return;
		this.listEl.innerHTML = "", this.optionButtons = [];
		let e = this._getVisibleItems(), t = this.select.selectedIndex, n = e.filter((e) => e.kind === "option");
		if (n.length === 0) {
			let e = document.createElement("div");
			e.className = "dm-dd-empty", e.textContent = "No matching options", this.listEl.appendChild(e);
			return;
		}
		if (this.highlightedIdx < 0 || this.highlightedIdx >= n.length) {
			let e = n.findIndex((e) => e.opt.index === t && !e.disabled);
			this.highlightedIdx = e >= 0 ? e : n.findIndex((e) => !e.disabled);
		}
		let r = 0;
		e.forEach((e) => {
			if (e.kind === "group") {
				let t = document.createElement("div");
				t.className = "dm-dd-group-label", t.textContent = e.label, this.listEl.appendChild(t);
				return;
			}
			let n = r++, i = e.opt, a = i.index === t, o = s(i), c = document.createElement("button");
			c.type = "button", c.className = "dm-dd-option", c.setAttribute("role", "option"), c.setAttribute("aria-selected", a ? "true" : "false"), e.disabled && c.classList.add("is-disabled"), a && c.classList.add("is-selected"), n === this.highlightedIdx && !e.disabled && c.classList.add("is-highlighted");
			let l = document.createElement("span");
			l.className = "dm-dd-opt-main";
			let u = document.createElement("span");
			if (u.className = "dm-dd-opt-text", u.textContent = o.text, l.appendChild(u), o.badge) {
				let e = document.createElement("span");
				e.className = `dm-dd-badge ${o.tone ? `is-${o.tone}` : ""}`, e.textContent = o.badge, l.appendChild(e);
			}
			if (c.appendChild(l), a) {
				let e = document.createElement("span");
				e.className = "inline-flex items-center shrink-0", e.innerHTML = "<svg class=\"dm-dd-check\" viewBox=\"0 0 20 20\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M16.704 5.29a1 1 0 01.006 1.414l-7.25 7.3a1 1 0 01-1.42 0l-3.75-3.775a1 1 0 111.418-1.41l3.04 3.06 6.54-6.584a1 1 0 011.416-.005z\" clip-rule=\"evenodd\"/></svg>", c.appendChild(e);
			}
			e.disabled || (c.addEventListener("mouseenter", () => {
				this._setHighlight(n);
			}), c.addEventListener("click", (e) => {
				e.preventDefault(), e.stopPropagation(), this._selectOption(i);
			})), this.listEl.appendChild(c), this.optionButtons.push({
				btn: c,
				opt: i,
				disabled: e.disabled
			});
		}), this._scrollHighlightedIntoView();
	}
	_setHighlight(e) {
		this.highlightedIdx = e, (this.optionButtons || []).forEach((t, n) => {
			t.btn.classList.toggle("is-highlighted", n === e && !t.disabled);
		});
	}
	_scrollHighlightedIntoView() {
		let e = this.optionButtons?.[this.highlightedIdx];
		e?.btn && typeof e.btn.scrollIntoView == "function" && e.btn.scrollIntoView({ block: "nearest" });
	}
	_selectOption(e) {
		if (!e || e.disabled) return;
		let t = this.select.selectedIndex;
		this.select.selectedIndex = e.index, this.syncFromSelect(), this.close(), this.trigger.focus({ preventScroll: !0 }), t !== e.index && this.select.dispatchEvent(new Event("change", { bubbles: !0 }));
	}
	_positionMenu() {
		if (!this.menu || !this.trigger) return;
		let e = this.trigger.getBoundingClientRect(), t = Math.max(e.width, 160);
		this.menu.style.minWidth = `${t}px`, this.menu.style.maxHeight = "", this.listEl && (this.listEl.style.maxHeight = "260px");
		let n = window.innerHeight - e.bottom - 10, r = e.top - 10;
		this.menu.style.visibility = "hidden", this.menu.style.top = "0px", this.menu.style.left = "0px";
		let i = this.menu.getBoundingClientRect(), a = this.searchInput ? 44 : 0, o = i.height, s = !1, c = 260;
		n < Math.min(o, 210) && r > n ? (s = !0, c = Math.max(110, Math.min(260, r - a - 12))) : c = Math.max(110, Math.min(260, n - a - 12)), this.listEl && (this.listEl.style.maxHeight = `${c}px`);
		let l = this.menu.getBoundingClientRect(), u = s ? e.top - l.height - 5 : e.bottom + 5;
		u = Math.max(8, Math.min(window.innerHeight - l.height - 8, u));
		let d = e.left;
		d + l.width > window.innerWidth - 8 && (d = Math.max(8, window.innerWidth - l.width - 8)), d = Math.max(8, d), this.menu.classList.toggle("is-flipped", s), this.menu.style.top = `${Math.round(u)}px`, this.menu.style.left = `${Math.round(d)}px`, this.menu.style.visibility = "visible";
	}
	open() {
		if (this.select.disabled) return;
		typeof this.trigger.scrollIntoView == "function" && this.trigger.scrollIntoView({
			block: "nearest",
			inline: "nearest"
		});
		let e = this.trigger.getBoundingClientRect();
		e.width <= 0 || e.height <= 0 || (n && n !== this && n.close(), this.isOpen = !0, this.searchQuery = "", this.highlightedIdx = -1, n = this, this.trigger.setAttribute("aria-expanded", "true"), this._buildMenu(), this._positionMenu(), requestAnimationFrame(() => {
			this.searchInput && this.searchInput.focus({ preventScroll: !0 }), this._scrollHighlightedIntoView();
		}));
	}
	close() {
		this.isOpen && (this.isOpen = !1, this.trigger.setAttribute("aria-expanded", "false"), this.menu && (this.menu.remove(), this.menu = null, this.listEl = null, this.searchInput = null, this.optionButtons = []), n === this && (n = null));
	}
	_moveHighlight(e) {
		let t = this.optionButtons || [];
		if (t.length === 0) return;
		let n = this.highlightedIdx;
		for (let r = 0; r < t.length; r++) if (n = (n + e + t.length) % t.length, !t[n].disabled) {
			this._setHighlight(n), this._scrollHighlightedIntoView();
			return;
		}
	}
	_handleTriggerKeydown(e) {
		this.select.disabled || (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " " ? (e.preventDefault(), this.isOpen ? this._handleMenuKeydown(e) : this.open()) : e.key === "Escape" && this.isOpen && (e.preventDefault(), this.close()));
	}
	_handleMenuKeydown(e) {
		if (e.key === "Escape") e.preventDefault(), e.stopPropagation(), this.close(), this.trigger.focus({ preventScroll: !0 });
		else if (e.key === "ArrowDown") e.preventDefault(), this._moveHighlight(1);
		else if (e.key === "ArrowUp") e.preventDefault(), this._moveHighlight(-1);
		else if (e.key === "Home") {
			e.preventDefault();
			let t = (this.optionButtons || []).findIndex((e) => !e.disabled);
			t >= 0 && (this._setHighlight(t), this._scrollHighlightedIntoView());
		} else if (e.key === "End") {
			e.preventDefault();
			let t = this.optionButtons || [];
			for (let e = t.length - 1; e >= 0; e--) if (!t[e].disabled) {
				this._setHighlight(e), this._scrollHighlightedIntoView();
				break;
			}
		} else if (e.key === "Enter") {
			e.preventDefault();
			let t = this.optionButtons?.[this.highlightedIdx];
			t && !t.disabled && this._selectOption(t.opt);
		} else if (!this.searchInput && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
			this.typeAheadBuf += e.key.toLowerCase(), clearTimeout(this.typeAheadTimer), this.typeAheadTimer = setTimeout(() => {
				this.typeAheadBuf = "";
			}, 650);
			let t = (this.optionButtons || []).findIndex((e) => !e.disabled && (e.opt.textContent || "").trim().toLowerCase().startsWith(this.typeAheadBuf));
			t >= 0 && (this._setHighlight(t), this._scrollHighlightedIntoView());
		}
	}
	destroy() {
		this.close(), this._observer?.disconnect();
	}
	static closeAll() {
		n && n.close();
	}
	static enhance(e, n = {}) {
		if (o(e)) return null;
		if (t.has(e)) {
			let n = t.get(e);
			return n.syncFromSelect(), n;
		}
		let r = new l(e, n);
		return t.set(e, r), l._ensureGlobalListeners(), r;
	}
	static enhanceAll(e = document) {
		if (!e || typeof e.querySelectorAll != "function") return [];
		let t = [];
		if (e.tagName === "SELECT") {
			let n = l.enhance(e);
			return n && t.push(n), t;
		}
		return e.querySelectorAll("select").forEach((e) => {
			let n = l.enhance(e);
			n && t.push(n);
		}), t;
	}
	static observe(e = document.body) {
		l._ensureGlobalListeners(), l.enhanceAll(e), !r && e && typeof MutationObserver < "u" && (r = new MutationObserver((e) => {
			for (let t of e) for (let e of t.addedNodes) e.nodeType === 1 && l.enhanceAll(e);
		}), r.observe(e, {
			childList: !0,
			subtree: !0
		}));
	}
	static _ensureGlobalListeners() {
		i || typeof window > "u" || (i = !0, document.addEventListener("click", (e) => {
			n && (n.wrap?.contains(e.target) || n.menu?.contains(e.target) || n.close());
		}), document.addEventListener("keydown", (e) => {
			e.key === "Escape" && n?.isOpen && n.close();
		}), window.addEventListener("resize", () => {
			n?.isOpen && n._positionMenu();
		}), window.addEventListener("scroll", (e) => {
			n?.isOpen && (n.menu?.contains(e.target) || (document.body.contains(n.trigger) ? n._positionMenu() : n.close()));
		}, !0));
	}
});
// tools/extra_tools/copy_paste_store.js
var l = "docmitra_copy_paste_state_v1";
function u(e = "cp") {
	return `${e}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
function d() {
	return {
		version: 1,
		autoCapture: !0,
		activePresetId: "preset_swayam",
		floatTab: "history",
		history: [],
		presets: [
			{
				id: "preset_swayam",
				name: "Swayam Portal",
				items: []
			},
			{
				id: "preset_mahadbt",
				name: "MahaDBT",
				items: []
			},
			{
				id: "preset_college",
				name: "College Details",
				items: []
			}
		]
	};
}
function f(e = typeof localStorage < "u" ? localStorage : null) {
	let t = d();
	if (!e) return t;
	try {
		let n = e.getItem(l);
		if (!n) return t;
		let r = JSON.parse(n);
		if (!r || typeof r != "object") return t;
		let i = Array.isArray(r.presets) && r.presets.length > 0 ? r.presets.map((e) => ({
			id: String(e.id || u("preset")),
			name: String(e.name || "Untitled Preset"),
			items: Array.isArray(e.items) ? e.items.map((e) => ({
				id: String(e.id || u("snip")),
				title: String(e.title || ""),
				value: String(e.value ?? ""),
				isSensitive: !!e.isSensitive,
				createdAt: Number(e.createdAt || Date.now())
			})).filter((e) => e.value.length > 0) : []
		})) : t.presets, a = i.some((e) => e.id === r.activePresetId) ? r.activePresetId : i[0].id, o = Array.isArray(r.history) ? r.history.map((e) => ({
			id: String(e.id || u("hist")),
			text: String(e.text ?? ""),
			copiedAt: Number(e.copiedAt || Date.now()),
			isSensitive: !!e.isSensitive
		})).filter((e) => e.text.trim().length > 0).slice(0, 100) : [];
		return {
			version: 1,
			autoCapture: r.autoCapture !== !1,
			activePresetId: a,
			floatTab: r.floatTab === "presets" ? "presets" : "history",
			history: o,
			presets: i
		};
	} catch (e) {
		return console.warn("[CopyPasteStore] Failed to parse state, using default:", e), t;
	}
}
function p(e, t = typeof localStorage < "u" ? localStorage : null) {
	if (t && e) try {
		t.setItem(l, JSON.stringify(e));
	} catch (e) {
		console.warn("[CopyPasteStore] Failed to save state:", e);
	}
}
function m(e, t, n = 100) {
	let r = String(t ?? "");
	if (!r.trim()) return {
		state: e,
		added: !1
	};
	let i = e.history.findIndex((e) => e.text === r), a = i !== -1 && !!e.history[i].isSensitive, o = i === -1 ? e.history : e.history.filter((e, t) => t !== i), s = {
		id: i === -1 ? u("hist") : e.history[i].id,
		text: r,
		copiedAt: Date.now(),
		isSensitive: a
	}, c = [s, ...o].slice(0, n);
	return {
		state: {
			...e,
			history: c
		},
		added: !0,
		entry: s
	};
}
function h(e) {
	let t = Math.min(12, Math.max(6, String(e || "").length));
	return "•".repeat(t);
}
function g(e, t = "") {
	let n = String(t || "").trim().toLowerCase();
	return n ? e.filter((e) => e.text.toLowerCase().includes(n)) : e;
}
function _() {
	return typeof window > "u" ? null : window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke || null;
}
async function v(e) {
	let t = String(e ?? "");
	if (!t) return !1;
	let n = _();
	if (n) try {
		if (await n("set_native_clipboard_text", { text: t })) return !0;
	} catch (e) {
		console.warn("[CopyPasteStore] Native clipboard write fallback:", e);
	}
	return typeof navigator < "u" && navigator.clipboard?.writeText ? (await navigator.clipboard.writeText(t), !0) : !1;
}
// tools/extra_tools/vault_store.js
var y = [
	"student",
	"staff",
	"college"
], b = [
	"2025-26",
	"2024-25",
	"2023-24"
], x = [
	{
		key: "uid",
		defaultLabel: "UID / Reg ID"
	},
	{
		key: "username",
		defaultLabel: "Username"
	},
	{
		key: "password",
		defaultLabel: "Password"
	},
	{
		key: "extra",
		defaultLabel: "Security PIN / 4th Field"
	}
], S = [
	{
		name: "Swayam",
		fields: [
			{
				key: "uid",
				label: "UID",
				enabled: !1
			},
			{
				key: "username",
				label: "Username",
				enabled: !0
			},
			{
				key: "password",
				label: "Password",
				enabled: !0
			},
			{
				key: "extra",
				label: "4th Field",
				enabled: !1
			}
		]
	},
	{
		name: "MSBNPE",
		fields: [
			{
				key: "uid",
				label: "UID",
				enabled: !0
			},
			{
				key: "username",
				label: "Username",
				enabled: !0
			},
			{
				key: "password",
				label: "Password",
				enabled: !0
			},
			{
				key: "extra",
				label: "4th Field",
				enabled: !1
			}
		]
	},
	{
		name: "MahaDBT",
		fields: [
			{
				key: "uid",
				label: "UID",
				enabled: !1
			},
			{
				key: "username",
				label: "Username",
				enabled: !0
			},
			{
				key: "password",
				label: "Password",
				enabled: !0
			},
			{
				key: "extra",
				label: "4th Field",
				enabled: !1
			}
		]
	},
	{
		name: "CET Cell",
		fields: [
			{
				key: "uid",
				label: "UID",
				enabled: !1
			},
			{
				key: "username",
				label: "Username",
				enabled: !0
			},
			{
				key: "password",
				label: "Password",
				enabled: !0
			},
			{
				key: "extra",
				label: "4th Field",
				enabled: !1
			}
		]
	},
	{
		name: "College Portal",
		fields: [
			{
				key: "uid",
				label: "UID",
				enabled: !0
			},
			{
				key: "username",
				label: "Username",
				enabled: !0
			},
			{
				key: "password",
				label: "Password",
				enabled: !0
			},
			{
				key: "extra",
				label: "4th Field",
				enabled: !1
			}
		]
	}
];
function C(e) {
	let t = /* @__PURE__ */ new Map();
	return (e || []).forEach((e) => {
		e?.key && t.set(e.key, {
			key: e.key,
			label: String(e.label || "").trim() || x.find((t) => t.key === e.key)?.defaultLabel || e.key,
			enabled: !!e.enabled
		});
	}), x.map((e) => t.has(e.key) ? t.get(e.key) : {
		key: e.key,
		label: e.defaultLabel,
		enabled: e.key === "username" || e.key === "password"
	});
}
function w(e) {
	let t = e || {}, n = t.settings || {}, r = Array.isArray(n.categories) && n.categories.length ? [...n.categories] : [...y], i = new Set(r.map((e) => String(e || "").trim()).filter(Boolean));
	(t.records || []).forEach((e) => {
		e?.category && i.add(String(e.category).trim());
	});
	let a = Array.isArray(n.batches) && n.batches.length ? [...n.batches] : [...b], o = new Set(a.map((e) => String(e || "").trim()).filter(Boolean));
	(t.records || []).forEach((e) => {
		e?.batchYear && o.add(String(e.batchYear).trim());
	});
	let s = Array.isArray(n.portalConfigs) && n.portalConfigs.length ? n.portalConfigs.map((e) => ({
		name: String(e?.name || "").trim(),
		fields: C(e?.fields)
	})).filter((e) => e.name) : S.map((e) => ({
		name: e.name,
		fields: C(e.fields)
	})), c = (e) => s.some((t) => t.name.toLowerCase() === e.toLowerCase());
	return (t.customPortals || []).forEach((e) => {
		let t = String(e || "").trim();
		t && !c(t) && s.push({
			name: t,
			fields: C(S[0].fields)
		});
	}), (t.records || []).forEach((e) => {
		(e.portals || []).forEach((e) => {
			let t = String(e?.portal || "").trim();
			if (t && !c(t)) {
				let n = !!(e.uid && String(e.uid).trim()), r = !!(e.extra && String(e.extra).trim());
				s.push({
					name: t,
					fields: [
						{
							key: "uid",
							label: "UID",
							enabled: n
						},
						{
							key: "username",
							label: "Username",
							enabled: !0
						},
						{
							key: "password",
							label: "Password",
							enabled: !0
						},
						{
							key: "extra",
							label: "4th Field",
							enabled: r
						}
					]
				});
			}
		});
	}), {
		categories: Array.from(i),
		batches: Array.from(o),
		portalConfigs: s
	};
}
function T(e) {
	return w(e).portalConfigs;
}
function E(e, t) {
	let n = T(e), r = String(t || "").trim().toLowerCase();
	return n.find((e) => e.name.toLowerCase() === r) || {
		name: String(t || "Portal").trim() || "Portal",
		fields: C(S[1].fields)
	};
}
function D(e, { category: t = "all", batchYear: n = "all", portal: r = "all", query: i = "" } = {}) {
	let a = String(i || "").trim().toLowerCase(), o = [];
	for (let i of e?.records || []) if ((t === "all" || String(i.category || "").toLowerCase() === t.toLowerCase()) && (n === "all" || String(i.batchYear || "").toLowerCase() === n.toLowerCase())) for (let e of i.portals || []) r !== "all" && e.portal.toLowerCase() !== r.toLowerCase() || a && !`${i.name} ${i.batchYear} ${i.category} ${e.portal} ${e.uid} ${e.username} ${e.extra || ""}`.toLowerCase().includes(a) || o.push({
		record: i,
		portalEntry: e
	});
	return o;
}
function O(e, t = null) {
	if (!e) return [];
	let n = t ? E(t, e.portal) : null, r = n?.fields?.length ? n.fields : [
		{
			key: "uid",
			label: "UID",
			enabled: !0
		},
		{
			key: "username",
			label: "Username",
			enabled: !0
		},
		{
			key: "password",
			label: "Password",
			enabled: !0
		},
		{
			key: "extra",
			label: "4th Field",
			enabled: !0
		}
	], i = [];
	for (let t of r) {
		if (!t.enabled && n) continue;
		let r = e[t.key];
		if (r == null) continue;
		let a = t.key === "password" ? String(r) : String(r).trim();
		a.length > 0 && i.push({
			label: t.label || t.key.toUpperCase(),
			value: a
		});
	}
	return i.length === 0 && (e.uid && i.push({
		label: "UID",
		value: String(e.uid).trim()
	}), e.username && i.push({
		label: "Username",
		value: String(e.username).trim()
	}), e.password && i.push({
		label: "Password",
		value: String(e.password)
	}), e.extra && i.push({
		label: "4th Field",
		value: String(e.extra).trim()
	})), i;
}
// tools/extra_tools/copy_paste_float_ui.js
var k = class {
	constructor() {
		this.state = f(), this.activeTab = this.state.floatTab === "vault" ? "vault" : "history", this.searchQuery = "", this.copiedFlashId = null, this.revealedIds = /* @__PURE__ */ new Set(), this.vaultSnapshot = null, this.vaultPortalFilter = "all", this.vaultBatchFilter = "all", this.activeVaultEntryId = null, this.activeStepsList = [], this.pasteStatus = null, this.ghostMode = !1;
	}
	async init() {
		this._bindControls(), await this._setupSync(), await this._refreshVaultSnapshot(), window.DocMitraDropdown?.observe?.(document.body), this.render();
	}
	_bindControls() {
		document.getElementById("btnFloatBackToApp")?.addEventListener("click", async () => {
			let e = _();
			e && await e("restore_main_from_float_window").catch(() => {});
		}), document.getElementById("btnFloatMinimize")?.addEventListener("click", async () => {
			let e = _();
			e && await e("minimize_copy_paste_float_window").catch(() => {});
		});
		let e = document.getElementById("btnFloatGhostToggle");
		e?.addEventListener("click", async () => {
			this.ghostMode = !this.ghostMode;
			let t = _();
			t && await t("set_copy_paste_float_ghost_mode", { ghost: this.ghostMode }).catch(() => {}), document.body.classList.toggle("opacity-50", !t && this.ghostMode);
			let n = e.querySelector(".material-symbols-outlined");
			n && (n.textContent = this.ghostMode ? "visibility_off" : "visibility"), e.className = this.ghostMode ? "w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center cursor-pointer transition-colors" : "w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer transition-colors";
		});
		let t = (e) => {
			this.activeTab = e === "vault" ? "vault" : "history", this.state = {
				...this.state,
				floatTab: this.activeTab
			}, p(this.state), this.render();
		};
		document.getElementById("btnFloatTabHistory")?.addEventListener("click", () => t("history")), document.getElementById("btnFloatTabVault")?.addEventListener("click", async () => {
			await this._refreshVaultSnapshot(), t("vault");
		}), document.getElementById("floatVaultPortalSelect")?.addEventListener("change", (e) => {
			this.vaultPortalFilter = e.target.value || "all", this.renderList();
		}), document.getElementById("floatVaultBatchSelect")?.addEventListener("change", (e) => {
			this.vaultBatchFilter = e.target.value || "all", this.renderList();
		}), document.getElementById("inputFloatSearch")?.addEventListener("input", (e) => {
			this.searchQuery = e.target.value || "", this.renderList();
		}), document.getElementById("btnFloatSmartNext")?.addEventListener("click", async () => {
			let e = _();
			e && await e("advance_smart_paste_sequence").catch(() => {});
		}), document.getElementById("btnFloatSmartCancel")?.addEventListener("click", async () => {
			let e = _();
			e && await e("cancel_smart_paste_sequence").catch(() => {}), this.pasteStatus = null, this.activeVaultEntryId = null, this._renderSmartBanner(), this.renderList();
		}), window.addEventListener("keydown", (e) => {
			if (document.activeElement?.tagName !== "INPUT" && !e.ctrlKey && !e.altKey && /^[1-9]$/.test(e.key)) {
				let t = parseInt(e.key, 10) - 1;
				if (this.activeTab === "vault") {
					let n = this._getVaultVisibleItems();
					n[t] && (e.preventDefault(), this._startVaultSmartPaste(n[t].record, n[t].portalEntry));
				} else {
					let n = this._getHistoryVisibleEntries();
					n[t] && (e.preventDefault(), this._copyEntry(n[t].copyText, n[t].id));
				}
			}
		});
	}
	async _refreshVaultSnapshot() {
		let e = _();
		if (e) try {
			let t = await e("get_session_vault_snapshot");
			this.vaultSnapshot = t ? JSON.parse(t) : null;
			let n = await e("get_smart_paste_status").catch(() => null);
			this.pasteStatus = n;
		} catch {
			this.vaultSnapshot = null;
		}
	}
	async _setupSync() {
		window.addEventListener("storage", (e) => {
			e.key === "docmitra_copy_paste_state_v1" && (this.state = f(), this.activeTab = this.state.floatTab === "vault" ? "vault" : "history", this.render());
		});
		let e = window.__TAURI__?.event?.listen;
		if (typeof e == "function") try {
			await e("docmitra-clipboard-captured", (e) => {
				if (!this.state.autoCapture) return;
				let t = e?.payload;
				if (!t || !String(t).trim()) return;
				let n = m(this.state, String(t));
				n.added && (this.state = n.state, p(this.state), this.render());
			}), await e("docmitra-vault-sync", async () => {
				await this._refreshVaultSnapshot(), this.render();
			}), await e("docmitra-paste-step-changed", (e) => {
				if (this.pasteStatus = e?.payload || null, this._renderSmartBanner(), this.pasteStatus?.completed) {
					let e = document.getElementById("floatCopyStatus");
					e && (e.textContent = `✓ Finished ${this.pasteStatus.recordLabel}!`);
				}
			});
		} catch {}
	}
	async _copyEntry(e, t, n = "") {
		if (await v(e)) {
			this.copiedFlashId = t;
			let e = document.getElementById("floatCopyStatus");
			e && (e.textContent = n ? `✓ ${n} copied!` : "✓ Copied! Paste anywhere (Ctrl+V)"), this.renderList(), setTimeout(() => {
				this.copiedFlashId === t && (this.copiedFlashId = null, e && (e.textContent = "Click row or press 1–9"), this.renderList());
			}, 950);
		}
	}
	async _startVaultSmartPaste(e, t) {
		let n = O(t, this.vaultSnapshot);
		if (!n.length) return;
		this.activeVaultEntryId = t.id, this.activeStepsList = n;
		let r = _(), i = `${e.name} (${t.portal})`;
		if (r) try {
			this.pasteStatus = await r("start_smart_paste_sequence", {
				steps: n,
				recordLabel: i
			}), this._renderSmartBanner(), this.renderList();
			let e = document.getElementById("floatCopyStatus");
			e && (e.textContent = `✓ ${n[0].label} ready — Press Ctrl+V!`);
			return;
		} catch {}
		this.pasteStatus = {
			active: !0,
			completed: !1,
			index: 0,
			total: n.length,
			currentLabel: n[0].label,
			nextLabel: n[1]?.label || null,
			recordLabel: i
		}, this._renderSmartBanner(), await this._copyEntry(n[0].value, t.id, `${n[0].label} ready (Ctrl+V)`);
	}
	_getHistoryVisibleEntries() {
		return g(this.state.history, this.searchQuery).map((e, t) => ({
			id: e.id,
			title: `${t + 1}`,
			copyText: e.text,
			isSensitive: e.isSensitive,
			isHistory: !0
		}));
	}
	_getVaultVisibleItems() {
		return this.vaultSnapshot ? D(this.vaultSnapshot, {
			portal: this.vaultPortalFilter,
			batchYear: this.vaultBatchFilter,
			query: this.searchQuery
		}).slice(0, 80) : [];
	}
	_renderSmartBanner() {
		let e = document.getElementById("floatSmartPasteBanner"), t = document.getElementById("floatSmartPasteRecord"), n = document.getElementById("floatSmartPastePills"), r = document.getElementById("floatSmartPasteStepInfo");
		if (e) {
			if (!this.pasteStatus || !this.pasteStatus.active) e.classList.add("hidden");
			else {
				if (e.classList.remove("hidden"), t && (t.textContent = this.pasteStatus.recordLabel), n) {
					n.innerHTML = "";
					let e = this.pasteStatus.total || this.activeStepsList.length || 1;
					for (let t = 0; t < e; t++) {
						let e = this.activeStepsList[t]?.label || (t === this.pasteStatus.index ? this.pasteStatus.currentLabel : `Field ${t + 1}`), r = t < this.pasteStatus.index, i = t === this.pasteStatus.index, a = document.createElement("span");
						a.className = i ? "px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-extrabold shadow-xs animate-pulse" : r ? "px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 text-[9.5px] font-bold line-through" : "px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[9.5px] font-semibold", a.textContent = `${t + 1}: ${e}${r ? " ✓" : ""}`, n.appendChild(a);
					}
				}
				if (r) {
					let e = this.pasteStatus.nextLabel ? ` ➔ Next: ${this.pasteStatus.nextLabel}` : " (Last Field)";
					r.textContent = `Paste ${this.pasteStatus.currentLabel} (Ctrl+V)${e}`;
				}
			}
		}
	}
	_populateSelect(e, t, n, r) {
		if (!e) return;
		e.innerHTML = "";
		let i = document.createElement("option");
		i.value = "all", i.textContent = r, e.appendChild(i), (t || []).forEach((t) => {
			let n = document.createElement("option");
			n.value = t, n.textContent = t, e.appendChild(n);
		});
		let a = Array.from(e.options).find((e) => e.value.toLowerCase() === String(n || "all").toLowerCase());
		e.value = a ? a.value : "all", window.DocMitraDropdown?.enhance?.(e);
	}
	render() {
		let e = document.getElementById("btnFloatTabHistory"), t = document.getElementById("btnFloatTabVault"), n = document.getElementById("floatVaultFiltersBar"), r = "flex-1 py-1.5 rounded-lg bg-blue-600 text-white text-[11.5px] font-bold cursor-pointer shadow-2xs", i = "flex-1 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-[11.5px] font-semibold cursor-pointer";
		e && (e.className = this.activeTab === "history" ? r : i), t && (t.className = this.activeTab === "vault" ? r : i), n && (n.classList.toggle("hidden", this.activeTab !== "vault" || !this.vaultSnapshot), this.activeTab === "vault" && this.vaultSnapshot && (this._populateSelect(document.getElementById("floatVaultPortalSelect"), this.vaultSnapshot.portals || [], this.vaultPortalFilter, "All Portals"), this._populateSelect(document.getElementById("floatVaultBatchSelect"), this.vaultSnapshot.batches || [], this.vaultBatchFilter, "All Years"))), this._renderSmartBanner(), this.renderList();
	}
	renderList() {
		let e = document.getElementById("floatItemsList");
		if (!e) return;
		if (e.innerHTML = "", this.activeTab === "vault") {
			if (!this.vaultSnapshot) {
				let t = document.createElement("div");
				t.className = "p-4 text-center rounded-xl border border-amber-200 bg-amber-50 text-amber-900 space-y-1", t.innerHTML = "\n          <span class=\"material-symbols-outlined text-[24px] text-amber-600\">lock</span>\n          <div class=\"text-xs font-extrabold\">Vault is Locked</div>\n          <div class=\"text-[10.5px] text-amber-800\">Click \"Back\" and unlock Vault with Password + 2FA OTP.</div>\n        ", e.appendChild(t);
				return;
			}
			let t = this._getVaultVisibleItems();
			if (t.length === 0) {
				let t = document.createElement("div");
				t.className = "p-4 text-center rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500", t.textContent = "No matching profiles found.", e.appendChild(t);
				return;
			}
			t.forEach(({ record: t, portalEntry: n }, r) => {
				let i = this.activeVaultEntryId === n.id && this.pasteStatus?.active, a = document.createElement("div");
				a.className = `cp-float-row rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-all ${i ? "border-blue-600 bg-blue-50/90 ring-1 ring-blue-500/40" : "border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30"}`;
				let o = document.createElement("div");
				o.className = "flex items-center gap-2 min-w-0 flex-1";
				let s = document.createElement("span");
				s.className = `w-5 h-5 rounded-md text-[10px] font-mono font-extrabold flex items-center justify-center shrink-0 ${i ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`, s.textContent = r < 9 ? String(r + 1) : "•";
				let c = document.createElement("span");
				c.className = "text-[12px] font-extrabold text-slate-900 truncate", c.textContent = t.name, o.appendChild(s), o.appendChild(c);
				let l = document.createElement("span");
				l.className = "px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9.5px] font-bold shrink-0", l.textContent = this.vaultPortalFilter === "all" ? n.portal : t.batchYear, a.appendChild(o), a.appendChild(l), a.addEventListener("click", () => this._startVaultSmartPaste(t, n)), e.appendChild(a);
			});
			return;
		}
		let t = this._getHistoryVisibleEntries();
		if (t.length === 0) {
			let t = document.createElement("div");
			t.className = "p-4 text-center rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500", t.textContent = "No clipboard history yet. Copy (Ctrl+C) anywhere to capture.", e.appendChild(t);
		} else t.forEach((t, n) => {
			let r = this.copiedFlashId === t.id, i = this.revealedIds.has(t.id), a = t.isSensitive && !i ? h(t.copyText) : t.copyText, o = document.createElement("div");
			o.className = `cp-float-row rounded-xl border border-slate-200 bg-white px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer ${r ? "cp-item-copied" : ""}`;
			let s = document.createElement("div");
			s.className = "min-w-0 flex-1 flex items-center gap-1.5";
			let c = document.createElement("span");
			c.className = `w-5 h-5 rounded-md text-[10px] font-mono font-extrabold flex items-center justify-center shrink-0 ${n === 0 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`, c.textContent = n < 9 ? t.title : "•";
			let l = document.createElement("span");
			l.className = "text-[11.5px] font-medium text-slate-800 truncate", l.textContent = a, s.appendChild(c), s.appendChild(l);
			let u = document.createElement("div");
			if (u.className = "flex items-center gap-1 shrink-0", t.isSensitive) {
				let e = document.createElement("button");
				e.type = "button", e.className = "w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer", e.innerHTML = `<span class="material-symbols-outlined text-[13px]">${i ? "visibility_off" : "visibility"}</span>`, e.addEventListener("click", (e) => {
					e.stopPropagation(), i ? this.revealedIds.delete(t.id) : this.revealedIds.add(t.id), this.renderList();
				}), u.appendChild(e);
			}
			let d = document.createElement("span");
			d.className = r ? "px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9.5px] font-bold" : "px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9.5px] font-bold", d.textContent = r ? "✓" : "Copy", u.appendChild(d), o.appendChild(s), o.appendChild(u), o.addEventListener("click", () => this._copyEntry(t.copyText, t.id)), e.appendChild(o);
		});
	}
};
window.addEventListener("DOMContentLoaded", () => {
	let e = new k();
	e.init(), window.copyPasteFloatUI = e;
});
