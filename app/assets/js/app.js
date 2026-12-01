// src/ui/navigation.js
var e = [
	"bg-primary-container",
	"text-on-primary",
	"font-bold",
	"shadow-sm"
], t = [
	"text-on-surface-variant",
	"hover:bg-surface-container-high",
	"hover:text-on-surface"
], n = class {
	constructor() {
		this.currentView = "bulk-renamer", this.views = {
			"bulk-renamer": document.getElementById("view-bulk-renamer"),
			"pdf-studio": document.getElementById("view-pdf-studio"),
			"image-studio": document.getElementById("view-image-studio"),
			"print-studio": document.getElementById("view-print-studio"),
			"follow-up": document.getElementById("view-follow-up"),
			"document-register": document.getElementById("view-document-register")
		}, this.navTabs = document.querySelectorAll(".nav-tab[data-view]");
	}
	init() {
		this._bindTabs(), this._bindKeyboardShortcuts(), this.switchView("bulk-renamer");
	}
	_bindTabs() {
		this.navTabs.forEach((e) => {
			e.addEventListener("click", (t) => {
				t.preventDefault();
				let n = e.getAttribute("data-view");
				n && this.switchView(n);
			});
		});
	}
	_bindKeyboardShortcuts() {
		window.addEventListener("keydown", (e) => {
			e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === "0" || e.key === "1" ? (e.preventDefault(), this.switchView("bulk-renamer")) : e.key === "2" ? (e.preventDefault(), this.switchView("pdf-studio")) : e.key === "3" ? (e.preventDefault(), this.switchView("image-studio")) : e.key === "4" ? (e.preventDefault(), this.switchView("print-studio")) : e.key === "5" ? (e.preventDefault(), this.switchView("follow-up")) : e.key === "6" && (e.preventDefault(), this.switchView("document-register")));
		});
	}
	switchView(n) {
		if (!this.views[n]) {
			console.warn(`[Navigation] View "${n}" not found.`);
			return;
		}
		let r = this.currentView;
		this.currentView = n, Object.keys(this.views).forEach((e) => {
			let t = this.views[e];
			t && (e === n ? t.classList.remove("hidden") : t.classList.add("hidden"));
		}), this.navTabs.forEach((r) => {
			r.getAttribute("data-view") === n ? (r.classList.remove(...t), r.classList.add(...e)) : (r.classList.remove(...e), r.classList.add(...t));
		}), typeof this.onViewChange == "function" && this.onViewChange(n, r);
	}
}, r = new class {
	constructor() {
		this.activeToast = null, this.maxVisible = 1;
	}
	_getActiveSlot() {
		if (typeof document > "u") return null;
		let e = document.querySelector(".view-pane:not(.hidden)");
		if (e) {
			let t = e.querySelector(".bottom-toast-slot");
			if (t) return t;
		}
		let t = document.querySelector(".bottom-toast-slot");
		if (t) return t;
		let n = document.getElementById("toast-fallback-container");
		return n || (n = document.createElement("div"), n.id = "toast-fallback-container", n.className = "fixed bottom-3 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none select-none flex items-center justify-center", document.body.appendChild(n)), n;
	}
	success(e, t = "", n = null) {
		this.show(e, t, "success", n);
	}
	error(e, t = "", n = null) {
		this.show(e, t, "error", n);
	}
	warning(e, t = "", n = null) {
		this.show(e, t, "warning", n);
	}
	info(e, t = "", n = null) {
		this.show(e, t, "info", n);
	}
	show(e, t = "", n = "info", r = null, i = null) {
		let a = this._getActiveSlot();
		if (!a) return;
		let o = (e || "").trim(), s = (t || "").trim(), c = `${n}:${o}`, l = r;
		l ??= i && typeof i.onClick == "function" ? 0 : n === "warning" || n === "error" ? 3200 : 2200, this.activeToast && this.activeToast.key === c && !i && !this.activeToast.action ? (this.activeToast.count += 1, this._updateInPlace(this.activeToast, o, s, l)) : (this.activeToast && this._removeToast(this.activeToast, !0), this._createToastCard(o, s, n, l, i, c, a));
	}
	_updateInPlace(e, t, n, r) {
		e && e.el && (e.counterEl && (e.counterEl.textContent = `×${e.count}`, e.counterEl.classList.remove("hidden")), e.subtitleEl && n && (e.subtitleEl.textContent = n), e.el.classList.add("scale-105"), setTimeout(() => {
			e.el && e.el.classList.remove("scale-105");
		}, 150), e.timer &&= (clearTimeout(e.timer), null), r > 0 && (e.timer = setTimeout(() => {
			this._removeToast(e);
		}, r)));
	}
	_createToastCard(e, t, n, r, i, a, o) {
		for (; o.firstChild;) o.removeChild(o.firstChild);
		let s = document.createElement("div");
		s.className = "flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/95 border border-slate-700/80 text-[11px] text-slate-200 shadow-sm max-w-full truncate pointer-events-auto transition-all duration-200 select-none";
		let c = document.createElement("span");
		c.className = "material-symbols-outlined text-[15px] shrink-0", n === "success" ? (c.textContent = "check_circle", c.className += " text-emerald-400") : n === "warning" ? (c.textContent = "warning", c.className += " text-amber-400") : n === "error" ? (c.textContent = "error", c.className += " text-rose-400") : (c.textContent = "info", c.className += " text-blue-400"), s.appendChild(c);
		let l = document.createElement("span");
		l.className = "font-bold text-white text-[11px] shrink-0", l.textContent = e, s.appendChild(l);
		let u = document.createElement("span");
		u.className = "px-1 py-0.2 bg-blue-500/30 text-blue-300 font-mono text-[9px] rounded font-bold hidden shrink-0", u.textContent = "×1", s.appendChild(u);
		let d = null;
		if (t && (d = document.createElement("span"), d.className = "text-slate-300 text-[10px] truncate max-w-[220px] font-mono shrink-1", d.textContent = t, s.appendChild(d)), i && typeof i.onClick == "function") {
			let e = document.createElement("button");
			e.type = "button", e.className = "ml-1.5 px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] flex items-center gap-0.5 cursor-pointer active:scale-95 shadow-xs transition-all shrink-0", e.innerHTML = `
        <span class="material-symbols-outlined text-[12px]">undo</span>
        <span>${i.label || "Undo"}</span>
      `, e.addEventListener("click", (e) => {
				e.stopPropagation(), this._removeToast(p, !0), i.onClick();
			}), s.appendChild(e);
		}
		let f = document.createElement("button");
		f.type = "button", f.className = "text-slate-400 hover:text-white ml-1 p-0.5 leading-none rounded hover:bg-slate-700/60 cursor-pointer flex items-center justify-center shrink-0", f.setAttribute("aria-label", "Dismiss notification"), f.innerHTML = "<span class=\"material-symbols-outlined text-[13px]\">close</span>", f.addEventListener("click", (e) => {
			e.stopPropagation(), this._removeToast(p);
		}), s.appendChild(f);
		let p = {
			key: a,
			el: s,
			slot: o,
			counterEl: u,
			subtitleEl: d,
			count: 1,
			timer: null,
			action: i
		};
		r > 0 && (p.timer = setTimeout(() => {
			this._removeToast(p);
		}, r)), o.appendChild(s), this.activeToast = p;
	}
	_removeToast(e, t = !1) {
		e && e.el && (e.timer &&= (clearTimeout(e.timer), null), this.activeToast === e && (this.activeToast = null), t ? e.el.parentNode && e.el.parentNode.removeChild(e.el) : (e.el.style.opacity = "0", e.el.style.transform = "scale(0.95)", setTimeout(() => {
			e.el && e.el.parentNode && e.el.parentNode.removeChild(e.el);
		}, 150)));
	}
}();
function i(e, t = "info", n = "", i = null, a = null) {
	r.show(e, n, t, i, a);
}
typeof window < "u" && (window.DocMitraToast = r, window.showToast = i);
// src/ui/modal.js
var a = class {
	constructor() {
		this.overlay = document.getElementById("settings-modal-overlay"), this.modal = document.getElementById("settingsModal"), this.openBtn = document.getElementById("openSettingsBtn"), this.closeBtn = document.getElementById("closeSettingsBtn"), this.subnavBtns = document.querySelectorAll(".settings-subnav-btn"), this.sections = document.querySelectorAll(".settings-section"), this.isOpen = !1;
	}
	init() {
		this._bindOpenClose(), this._bindSubnav(), this._bindModalActions();
	}
	open() {
		this.overlay && (this.overlay.classList.remove("hidden"), this.isOpen = !0, document.body.style.overflow = "hidden");
	}
	close() {
		this.overlay && (this.overlay.classList.add("hidden"), this.isOpen = !1, document.body.style.overflow = "");
	}
	_bindOpenClose() {
		this.openBtn && this.openBtn.addEventListener("click", (e) => {
			e.preventDefault(), this.open();
		}), this.closeBtn && this.closeBtn.addEventListener("click", (e) => {
			e.preventDefault(), this.close();
		}), this.overlay && this.overlay.addEventListener("click", (e) => {
			e.target === this.overlay && this.close();
		}), window.addEventListener("keydown", (e) => {
			e.key === "Escape" && this.isOpen ? (e.preventDefault(), this.close()) : (e.ctrlKey || e.metaKey) && e.key === "," && (e.preventDefault(), this.isOpen ? this.close() : this.open());
		});
	}
	_bindSubnav() {
		let e = [
			"bg-surface-container-lowest",
			"text-primary",
			"font-semibold",
			"shadow-xs",
			"border-l-[3px]",
			"border-primary"
		], t = [
			"text-on-surface-variant",
			"hover:bg-surface-container",
			"hover:text-on-surface"
		];
		this.subnavBtns.forEach((n) => {
			n.addEventListener("click", () => {
				let r = n.getAttribute("data-target-section");
				this.subnavBtns.forEach((n) => {
					n.classList.remove(...e), n.classList.add(...t);
				}), n.classList.remove(...t), n.classList.add(...e), this.sections.forEach((e) => {
					e.id === r ? e.classList.remove("hidden") : e.classList.add("hidden");
				});
			});
		});
	}
	_bindModalActions() {
		let e = document.getElementById("addNewRuleBtn");
		e && e.addEventListener("click", () => {
			this._showAddRulePrompt();
		});
		let t = document.getElementById("saveRulesBtn");
		t && t.addEventListener("click", () => {
			r.show("Settings & Rules Saved", "Configuration saved to local schema store", "success");
		});
		let n = document.getElementById("resetRulesBtn");
		n && n.addEventListener("click", () => {
			r.show("Factory Reset Default", "Ready to connect rule restoration engine", "warning");
		});
		let i = document.getElementById("exportConfigBtn");
		i && i.addEventListener("click", () => {
			r.show("Export Configuration", "Ready to connect JSON export routine", "info");
		});
	}
	_showAddRulePrompt() {
		let e = window.prompt("Enter Canonical Document Label (e.g., GAP CERTIFICATE):", "GAP AFFIDAVIT");
		if (!e || !e.trim()) return;
		let t = (window.prompt("Enter 2-4 letter Shortcut (e.g., GAP):", "GAP") || "DOC").trim(), n = document.getElementById("canonicalRuleRows");
		if (!n) return;
		let i = document.createElement("div");
		i.className = "grid grid-cols-12 items-center px-space-md py-space-sm bg-surface-container-high/40 hover:bg-surface-container-low transition-colors group animate-pulse";
		let a = document.createElement("div");
		a.className = "col-span-1";
		let o = document.createElement("span");
		o.className = "px-2 py-0.5 rounded bg-primary text-on-primary font-mono-code text-[11px] font-bold", o.textContent = "P7", a.appendChild(o), i.appendChild(a);
		let s = document.createElement("div");
		s.className = "col-span-4 flex flex-col pr-space-sm";
		let c = document.createElement("span");
		c.className = "font-label-lg text-label-lg font-bold text-on-surface", c.textContent = e.toUpperCase();
		let l = document.createElement("span");
		l.className = "font-mono-code text-[10px] text-tertiary font-bold", l.textContent = "CUSTOM_RULE_SAVED", s.appendChild(c), s.appendChild(l), i.appendChild(s);
		let u = document.createElement("div");
		u.className = "col-span-2";
		let d = document.createElement("span");
		d.className = "px-2 py-1 bg-surface-container-highest rounded text-on-surface font-mono-code text-[12px] font-bold shadow-2xs", d.textContent = t.toUpperCase(), u.appendChild(d), i.appendChild(u);
		let f = document.createElement("div");
		f.className = "col-span-4 pr-space-sm";
		let p = document.createElement("div");
		p.className = "flex flex-wrap gap-1";
		let m = document.createElement("span");
		m.className = "px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant font-mono-code text-[11px]", m.textContent = t.toLowerCase(), p.appendChild(m);
		let h = document.createElement("span");
		h.className = "px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant font-mono-code text-[11px]", h.textContent = "custom_rule", p.appendChild(h), f.appendChild(p), i.appendChild(f);
		let g = document.createElement("div");
		g.className = "col-span-1 flex items-center justify-end";
		let _ = document.createElement("span");
		_.className = "px-2 py-0.5 rounded-full bg-tertiary-container/15 text-tertiary font-label-sm text-[10px] font-bold", _.textContent = "NEW", g.appendChild(_), i.appendChild(g), n.appendChild(i), setTimeout(() => i.classList.remove("animate-pulse"), 1200), r.show(`Rule Added: ${e.toUpperCase()}`, `Shortcut: ${t.toUpperCase()}`, "success");
	}
};
// src/ui/placeholders.js
function o() {
	["[data-action=\"placeholder\"]"].forEach((e) => {
		document.querySelectorAll(e).forEach((e) => {
			e.addEventListener("click", (t) => {
				e.tagName === "A" && e.getAttribute("href") === "#" && t.preventDefault();
				let n = e.getAttribute("data-action-label") || e.getAttribute("title") || e.innerText.trim().split("\n")[0] || "Action";
				r.show(n, "Ready to connect", "info");
			});
		});
	}), document.querySelectorAll(".tool-ribbon-btn").forEach((e) => {
		e.addEventListener("click", (t) => {
			t.preventDefault();
			let n = e.querySelector(".font-label-md")?.textContent?.trim() || "Tool Selected";
			r.show(n, "Ready to connect", "info");
		});
	});
	let e = document.getElementById("zoomDisplay"), t = document.getElementById("pageDisplay"), n = 100, i = 1, a = document.getElementById("btnZoomIn");
	a && a.addEventListener("click", () => {
		if (n < 200) {
			n += 10, e && (e.textContent = `${n}%`);
			let t = document.getElementById("printPreviewStage");
			t && (t.style.transform = `scale(${n / 100})`);
		}
	});
	let o = document.getElementById("btnZoomOut");
	o && o.addEventListener("click", () => {
		if (n > 50) {
			n -= 10, e && (e.textContent = `${n}%`);
			let t = document.getElementById("printPreviewStage");
			t && (t.style.transform = `scale(${n / 100})`);
		}
	});
	let s = document.getElementById("btnZoomReset");
	s && s.addEventListener("click", () => {
		n = 100, e && (e.textContent = "100%");
		let t = document.getElementById("printPreviewStage");
		t && (t.style.transform = "scale(1)");
	});
	let c = document.getElementById("btnPrevPage");
	c && c.addEventListener("click", () => {
		i > 1 && (i--, t && (t.textContent = `Page ${i} of 11`));
	});
	let l = document.getElementById("btnNextPage");
	l && l.addEventListener("click", () => {
		i < 11 && (i++, t && (t.textContent = `Page ${i} of 11`));
	});
	let u = document.getElementById("selectAllCheckbox");
	u && u.addEventListener("change", () => {
		document.querySelectorAll(".student-checkbox").forEach((e) => {
			e.checked = u.checked;
		}), r.show(u.checked ? "Selected All Candidates" : "Deselected Candidates", "Ready to connect batch dispatcher", "info");
	}), document.querySelectorAll(".pan-grab-active").forEach((e) => {
		let t = !1, n, r;
		e.addEventListener("mousedown", (i) => {
			i.target.closest("input, button, select, a, textarea") || (t = !0, e.classList.add("is-dragging"), n = i.pageY - e.offsetTop, r = e.scrollTop);
		}), e.addEventListener("mouseleave", () => {
			t = !1, e.classList.remove("is-dragging");
		}), e.addEventListener("mouseup", () => {
			t = !1, e.classList.remove("is-dragging");
		}), e.addEventListener("mousemove", (i) => {
			if (!t) return;
			i.preventDefault();
			let a = (i.pageY - e.offsetTop - n) * 1.5;
			e.scrollTop = r - a;
		});
	});
}
// src/services/native-bridge-service.js
var s = "http://localhost:3000";
function c() {
	if (typeof window < "u") {
		if (window.__TAURI__?.core?.invoke) return window.__TAURI__.core.invoke;
		if (window.__TAURI_INTERNALS__?.invoke) return window.__TAURI_INTERNALS__.invoke;
	}
	return null;
}
function l() {
	return !!c();
}
async function u() {
	if (l()) return !0;
	if (typeof window < "u" && !window.__DOCMITRA_HAS_BACKEND__) return !1;
	try {
		return (await fetch(`${s}/api/license-status`, { signal: AbortSignal.timeout(1e3) })).ok;
	} catch {
		return !1;
	}
}
async function d() {
	let e = c();
	if (e) try {
		let t = await e("pick_native_folder");
		return t ? await e("list_native_directory", { path: t }) : {
			success: !1,
			cancelled: !0
		};
	} catch (e) {
		return console.warn("[NativeBridge] Tauri pick_native_folder failed or cancelled:", e), {
			success: !1,
			cancelled: !0,
			error: e?.message || String(e)
		};
	}
	if (typeof window < "u" && typeof window.showDirectoryPicker == "function") try {
		let e = await window.showDirectoryPicker(), t = [], n = [];
		for await (let [r, i] of e.entries()) if (i.kind === "file") {
			let e = await i.getFile();
			e.handle = i, e.url = URL.createObjectURL(e), t.push({
				name: e.name,
				path: e.name,
				size: e.size,
				ext: ("." + e.name.split(".").pop()).toLowerCase(),
				url: e.url,
				fileObj: e
			});
		} else i.kind === "directory" && n.push({
			name: i.name,
			path: i.name,
			handle: i
		});
		return {
			success: !0,
			path: e.name,
			name: e.name,
			subfolders: n,
			files: t
		};
	} catch (e) {
		if (e.name === "AbortError") return {
			success: !1,
			cancelled: !0
		};
		console.warn("[NativeBridge] showDirectoryPicker error, trying backend:", e);
	}
	try {
		let e = new AbortController(), t = setTimeout(() => e.abort(), 6e4), n = await fetch(`${s}/api/native-select-folder`, { signal: e.signal });
		if (clearTimeout(t), n.ok) {
			let e = await n.json();
			if (e.success || e.cancelled) return e;
		}
	} catch (e) {
		console.warn("[NativeBridge] Backend folder picker failed:", e);
	}
	return new Promise((e) => {
		let t = document.getElementById("hiddenFallbackFolderInput");
		t || (t = document.createElement("input"), t.id = "hiddenFallbackFolderInput", t.type = "file", t.webkitdirectory = !0, t.style.display = "none", document.body.appendChild(t)), t.value = "", t.onchange = (t) => {
			let n = Array.from(t.target.files || []);
			if (n.length === 0) return e({
				success: !1,
				cancelled: !0
			});
			let r = n[0].webkitRelativePath ? n[0].webkitRelativePath.split("/")[0] : "Selected Folder";
			e({
				success: !0,
				name: r,
				path: r,
				files: n.map((e) => ({
					name: e.name,
					path: e.webkitRelativePath || e.name,
					size: e.size,
					ext: ("." + e.name.split(".").pop()).toLowerCase(),
					url: URL.createObjectURL(e),
					fileObj: e
				}))
			});
		}, t.click();
	});
}
async function f(e = "All Files (*.*)|*.*", t = "Select Files") {
	let n = c();
	if (n) try {
		return await n("pick_native_files") || {
			success: !1,
			cancelled: !0,
			files: []
		};
	} catch (e) {
		return console.warn("[NativeBridge] Tauri pick_native_files failed or cancelled:", e), {
			success: !1,
			cancelled: !0,
			files: [],
			error: e?.message || String(e)
		};
	}
	if (typeof window < "u" && typeof window.showOpenFilePicker == "function") try {
		let e = await window.showOpenFilePicker({ multiple: !0 }), t = [];
		for (let n of e) {
			let e = await n.getFile();
			e.handle = n, t.push({
				name: e.name,
				path: e.name,
				size: e.size,
				ext: ("." + e.name.split(".").pop()).toLowerCase(),
				url: URL.createObjectURL(e),
				fileObj: e
			});
		}
		return {
			success: !0,
			files: t
		};
	} catch (e) {
		if (e.name === "AbortError") return {
			success: !1,
			cancelled: !0
		};
		console.warn("[NativeBridge] showOpenFilePicker error, trying backend:", e);
	}
	try {
		let n = await fetch(`${s}/api/native-select-files?filter=${encodeURIComponent(e)}&title=${encodeURIComponent(t)}`);
		if (n.ok) {
			let e = await n.json();
			if (e.success || e.cancelled) return e;
		}
	} catch (e) {
		console.warn("[NativeBridge] Backend file picker failed:", e);
	}
	return new Promise((e) => {
		let t = document.getElementById("hiddenFallbackFilesInput");
		t || (t = document.createElement("input"), t.id = "hiddenFallbackFilesInput", t.type = "file", t.multiple = !0, t.style.display = "none", document.body.appendChild(t)), t.value = "", t.onchange = (t) => {
			let n = Array.from(t.target.files || []);
			if (n.length === 0) return e({
				success: !1,
				cancelled: !0
			});
			e({
				success: !0,
				files: n.map((e) => ({
					name: e.name,
					path: e.name,
					size: e.size,
					ext: ("." + e.name.split(".").pop()).toLowerCase(),
					url: URL.createObjectURL(e),
					fileObj: e
				}))
			});
		}, t.click();
	});
}
async function p(e) {
	let t = c();
	if (t) try {
		return await t("list_native_directory", { path: e });
	} catch (e) {
		console.warn("[NativeBridge] Tauri list_native_directory failed, trying backend:", e);
	}
	if (typeof window < "u" && !window.__TAURI__ && !window.__DOCMITRA_HAS_BACKEND__) return {
		success: !1,
		error: "Native directory access unavailable in browser environment."
	};
	try {
		let t = await fetch(`${s}/api/list-directory?path=${encodeURIComponent(e)}`);
		return t.ok ? await t.json() : {
			success: !1,
			errorCode: "DM-104",
			error: `Server error: ${t.status}`
		};
	} catch (e) {
		return {
			success: !1,
			errorCode: "DM-104",
			error: e.message
		};
	}
}
async function m(e, t, n = "", r = 0) {
	let i = c();
	if (i) try {
		let a = await i("rename_native_file", {
			oldPath: e,
			old_path: e,
			newName: t,
			new_name: t,
			studentName: n,
			student_name: n,
			rotation: r
		});
		if (a) return {
			success: !!a.success,
			oldPath: a.oldPath || a.old_path || e,
			newPath: a.path || a.newPath || a.new_path,
			path: a.path || a.newPath || a.new_path,
			name: a.newName || a.new_name || t,
			error: a.error
		};
	} catch (e) {
		console.warn("[NativeBridge] Tauri rename_native_file failed, trying backend:", e);
	}
	try {
		let i = await (await fetch(`${s}/api/native-rename`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				oldPath: e,
				newName: t,
				studentName: n,
				rotation: r
			})
		})).json();
		return {
			success: !!i.success,
			oldPath: i.oldPath || e,
			newPath: i.path || i.newPath,
			path: i.path || i.newPath,
			name: i.name || t,
			error: i.error
		};
	} catch (e) {
		return {
			success: !1,
			error: e.message
		};
	}
}
async function h(e, t) {
	let n = c();
	if (n) try {
		let r = await n("rename_native_folder", {
			oldPath: e,
			old_path: e,
			newName: t,
			new_name: t
		});
		if (r) return {
			success: !!r.success,
			oldPath: r.oldPath || r.old_path || e,
			newPath: r.path || r.newPath || r.new_path,
			path: r.path || r.newPath || r.new_path,
			name: r.newName || r.new_name || t,
			error: r.error
		};
	} catch (e) {
		console.warn("[NativeBridge] Tauri rename_native_folder failed, trying fallback:", e);
	}
	return m(e, t);
}
async function g(e, t) {
	let n = c();
	if (n) try {
		let r = await n("move_native_file", {
			sourcePath: e,
			source_path: e,
			targetDirPath: t,
			target_dir_path: t
		});
		if (r) return {
			success: !!r.success,
			oldPath: r.oldPath || r.old_path || e,
			newPath: r.path || r.newPath || r.new_path,
			path: r.path || r.newPath || r.new_path,
			name: r.newName || r.new_name,
			error: r.error
		};
	} catch (e) {
		console.warn("[NativeBridge] Tauri move_native_file failed:", e);
	}
	let r = e.split(/[\/\\]/).pop();
	return {
		success: !0,
		oldPath: e,
		newPath: `${t}/${r}`,
		path: `${t}/${r}`,
		name: r,
		error: null
	};
}
async function _(e) {
	let t = c();
	if (t) try {
		let n = await t("read_binary_file", { path: e });
		return new Uint8Array(n);
	} catch (e) {
		throw console.warn("[NativeBridge] read_binary_file failed:", e), e;
	}
	return null;
}
async function v(e, t) {
	let n = c();
	if (n) try {
		return await n("write_binary_file", {
			path: e,
			bytes: t instanceof Uint8Array ? Array.from(t) : t
		}), { success: !0 };
	} catch (e) {
		return console.warn("[NativeBridge] write_binary_file failed:", e), {
			success: !1,
			error: e.message
		};
	}
	return { success: !0 };
}
async function y({ sourcePath: e, targetDir: t, targetName: n = "", studentName: r = "", moveFile: i = !0 }) {
	let a = c();
	if (a) try {
		return await a("import_native_file", {
			sourcePath: e,
			targetDir: t,
			targetName: n,
			moveFile: !!i
		});
	} catch (e) {
		console.warn("[NativeBridge] Tauri import_native_file failed, falling back:", e);
	}
	try {
		return await (await fetch(`${s}/api/native-import-file`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				sourcePath: e,
				targetDir: t,
				targetName: n,
				studentName: r,
				moveFile: !!i
			})
		})).json();
	} catch (e) {
		return {
			success: !1,
			error: e.message
		};
	}
}
async function b(e) {
	let t = c();
	if (t) try {
		return { success: !!await t("open_in_explorer", { path: e }) };
	} catch (e) {
		console.warn("[NativeBridge] Tauri open_in_explorer failed:", e);
	}
	try {
		let t = await fetch(`${s}/api/open-folder?path=${encodeURIComponent(e)}`);
		return t.ok ? await t.json() : {
			success: !1,
			error: `Failed to open Explorer: ${t.status}`
		};
	} catch (e) {
		return {
			success: !1,
			error: e.message
		};
	}
}
// tools/rename_tool/rotation_engine.js
function x(e, t = 90) {
	let n = (t % 360 + 360) % 360;
	if (n === 0) return e;
	try {
		let t = "", r = 65536;
		for (let n = 0; n < e.length; n += r) t += String.fromCharCode.apply(null, e.subarray(n, n + r));
		let i = /(\d+\s+\d+\s+obj\s*<<[\s\S]*?\/Type\s*\/Page(?!\w)[\s\S]*?>>\s*endobj)/g, a = 0, o = t.replace(i, (e) => {
			a++;
			let t = e.match(/\/Rotate\s+(\d+)/);
			if (t) {
				let r = ((parseInt(t[1], 10) || 0) + n) % 360;
				return e.replace(/\/Rotate\s+\d+/, `/Rotate ${r}`);
			}
			return e.replace(/\/Type\s*\/Page(?!\w)/, `/Type /Page /Rotate ${n}`);
		});
		if (a > 0) {
			let e = new Uint8Array(o.length);
			for (let t = 0; t < o.length; t++) e[t] = o.charCodeAt(t) & 255;
			return e;
		}
		let s = /(\d+\s+\d+\s+obj\s*<<[\s\S]*?\/Type\s*\/Pages(?!\w)[\s\S]*?>>\s*endobj)/g, c = 0, l = t.replace(s, (e) => {
			c++;
			let t = e.match(/\/Rotate\s+(\d+)/);
			if (t) {
				let r = ((parseInt(t[1], 10) || 0) + n) % 360;
				return e.replace(/\/Rotate\s+\d+/, `/Rotate ${r}`);
			}
			return e.replace(/\/Type\s*\/Pages(?!\w)/, `/Type /Pages /Rotate ${n}`);
		});
		if (c > 0) {
			let e = new Uint8Array(l.length);
			for (let t = 0; t < l.length; t++) e[t] = l.charCodeAt(t) & 255;
			return e;
		}
		return null;
	} catch (e) {
		return console.warn("[RotationEngine] PDF in-place rotation failed:", e), null;
	}
}
async function S(e, t = "image/jpeg", n = 90) {
	let r = (n % 360 + 360) % 360;
	if (r === 0 || typeof window > "u" || !window.document) return e;
	let i = new Blob([e], { type: t }), a = URL.createObjectURL(i), o = new Image();
	await new Promise((e, t) => {
		o.onload = e, o.onerror = () => t(/* @__PURE__ */ Error("Failed to load image for rotation")), o.src = a;
	}), URL.revokeObjectURL(a);
	let s = document.createElement("canvas"), c = s.getContext("2d");
	r === 90 || r === 270 ? (s.width = o.naturalHeight || o.height, s.height = o.naturalWidth || o.width) : (s.width = o.naturalWidth || o.width, s.height = o.naturalHeight || o.height), c.translate(s.width / 2, s.height / 2), c.rotate(r * Math.PI / 180), c.drawImage(o, -o.width / 2, -o.height / 2);
	let l = t.includes("png") ? "image/png" : "image/jpeg", u = await (await new Promise((e) => {
		s.toBlob((t) => e(t), l, .95);
	})).arrayBuffer();
	return new Uint8Array(u);
}
async function C({ filePath: e, ext: t, bytes: n, degrees: r = 90 }) {
	try {
		let i = n;
		if (!i && e && (i = await _(e)), !i || !i.length) return {
			success: !1,
			error: "File content could not be read"
		};
		let a = (t || e.split(".").pop() || "").toLowerCase().replace(/^\./, ""), o;
		if (a === "pdf") {
			if (o = x(i, r), !o) return {
				success: !1,
				error: "PDF structure does not support in-place byte rotation"
			};
		} else if ([
			"jpg",
			"jpeg",
			"png",
			"webp",
			"bmp"
		].includes(a)) o = await S(i, a === "png" ? "image/png" : "image/jpeg", r);
		else return {
			success: !1,
			error: `Unsupported file type for rotation: .${a}`
		};
		if (e) {
			let t = await v(e, o);
			if (!t.success) return {
				success: !1,
				error: t.error || "Failed to write rotated file to disk"
			};
		}
		return {
			success: !0,
			newBytes: o
		};
	} catch (e) {
		return console.error("[RotationEngine] Error rotating file on disk:", e), {
			success: !1,
			error: e.message
		};
	}
}
// tools/rename_tool/rename_tool_logic.js
var w = {
	PHOTO: "Photo",
	SIGNATURE: "Signature",
	"AADHAAR CARD": "Aadhaar Card",
	"AADHAR CARD": "Aadhaar Card",
	"10TH MARKSHEET": "10th Marksheet",
	"10TH PASSING CERTIFICATE": "10th Passing Certificate",
	"10TH MARKSHEET AND PASSING CERTIFICATE": "10th Marksheet and Passing Certificate",
	"10TH MARKSHEET AND PASSING": "10th Marksheet and Passing Certificate",
	"12TH MARKSHEET": "12th Marksheet",
	"12TH PASSING CERTIFICATE": "12th Passing Certificate",
	"12TH MARKSHEET AND PASSING CERTIFICATE": "12th Marksheet and Passing Certificate",
	"12TH MARKSHEET AND PASSING": "12th Marksheet and Passing Certificate",
	"12TH LC": "12th LC",
	"LEAVING CERTIFICATE": "12th LC",
	"PREVIOUS YEAR MARKSHEET": "Previous Year Marksheet",
	"CASTE CERTIFICATE": "Caste Certificate",
	"CASTE VALIDITY CERTIFICATE": "Validity Certificate",
	"VALIDITY CERTIFICATE": "Validity Certificate",
	"NON CREAMY LAYER CERTIFICATE": "Non Creamy Layer Certificate",
	"INCOME CERTIFICATE": "Income Certificate",
	"DOMICILE CERTIFICATE": "Domicile Certificate",
	"NATIONALITY CERTIFICATE": "Nationality Certificate",
	"DOMICILE AND NATIONALITY CERTIFICATE": "Nationality and Domicile Certificate",
	"NATIONALITY AND DOMICILE CERTIFICATE": "Nationality and Domicile Certificate",
	"RATION CARD": "Ration Card",
	"BANK PASSBOOK": "Bank Passbook",
	"PASSBOOK BANK": "Bank Passbook",
	"CAP ALLOTMENT LETTER": "CAP Allotment Letter",
	"BONAFIDE CERTIFICATE": "Bonafide Certificate",
	"FEE RECEIPT": "Fee Receipt",
	"ADMISSION FEE RECEIPT": "Fee Receipt",
	"ATTENDANCE CERTIFICATE": "Attendance Certificate",
	"HOSTEL CERTIFICATE": "Hostel Certificate",
	"HOSTEL RECEIPT / BONAFIDE": "Hostel Certificate",
	"GAP CERTIFICATE": "Gap Certificate",
	"SELF DECLARATION": "Self Declaration",
	"PARENT DECLARATION": "Parent Declaration",
	"DEATH CERTIFICATE": "Death Certificate",
	"NON HOSTEL DECLARATION": "Non Hostel Declaration",
	"DISABILITY CERTIFICATE": "Disability Certificate",
	"APAAR ID": "APAAR ID",
	"ABC ID": "APAAR ID",
	"CET APPLICATION FORM": "CET Application Form",
	"CET APPLICATION CONFIRMATION": "CET Application Form",
	"CET SCORE CARD": "CET Score Card",
	"CET SCORECARD": "CET Score Card",
	"STATUS RETENTION FORM": "Status Retention Form",
	"EWS CERTIFICATE": "EWS Certificate",
	"MIGRATION CERTIFICATE": "Migration Certificate",
	"MEDICAL FITNESS CERTIFICATE": "Medical Fitness Certificate",
	"BIRTH CERTIFICATE": "Birth Certificate",
	"PAN CARD": "PAN Card",
	"VOTER ID": "Voter ID",
	"DRIVING LICENSE": "Driving License",
	"11TH MARKSHEET": "11th Marksheet",
	"11TH PASSING CERTIFICATE": "11th Passing Certificate",
	"10TH LC": "10th LC",
	"1ST YEAR MARKSHEET": "1st Year Marksheet",
	"2ND YEAR MARKSHEET": "2nd Year Marksheet",
	"3RD YEAR MARKSHEET": "3rd Year Marksheet",
	"4TH YEAR MARKSHEET": "4th Year Marksheet",
	"PASSING CERTIFICATE": "Passing Certificate",
	"DEGREE CERTIFICATE": "Degree Certificate",
	"REGISTRATION CERTIFICATE": "Registration Certificate",
	"INTERNSHIP CERTIFICATE": "Internship Certificate",
	"CHARACTER CERTIFICATE": "Character Certificate",
	"GAZETTE CERTIFICATE": "Gazette Certificate",
	"MINORITY CERTIFICATE": "Minority Certificate",
	"MINORITY DECLARATION": "Minority Certificate",
	"RESIDENTIAL DOCUMENT": "Residential Document",
	"ATTEMPT CERTIFICATE": "Attempt Certificate",
	"12TH PASSING": "12th Passing Certificate",
	"10TH PASSING": "10th Passing Certificate",
	"CET CELL FORM": "CET Application Form",
	"DOMICILE AND NATIONALITY": "Nationality and Domicile Certificate",
	"NATIONALITY AND DOMICILE": "Nationality and Domicile Certificate",
	"NATIONALITY AND DOMOCILE": "Nationality and Domicile Certificate",
	"NATIONALITY DOMICILE": "Nationality and Domicile Certificate",
	"DOMICILE NATIONALITY": "Nationality and Domicile Certificate"
};
function T(e) {
	if (!e || typeof e != "string") return "";
	let t = e.trim().toUpperCase();
	return w[t] ? w[t].toUpperCase() : t;
}
function E(e, t) {
	if (!e) return;
	let n = e.trim().toUpperCase();
	w[n] = t || e;
}
function D(e) {
	if (!e) return;
	let t = e.trim().toUpperCase();
	delete w[t];
}
function O(e) {
	if (e && Array.isArray(e)) for (let t of e) {
		if (!t) continue;
		let e = (typeof t == "string" ? t : t.name || t.canonical || "").trim();
		e && (w[e.toUpperCase()] = e);
	}
}
var k = {
	marskheet: "marksheet",
	markshet: "marksheet",
	markshit: "marksheet",
	pasing: "passing",
	pasingg: "passing",
	aadhhar: "aadhaar",
	adhar: "aadhaar",
	aadhar: "aadhaar",
	bonafied: "bonafide",
	bonafidee: "bonafide",
	bonafaid: "bonafide",
	domocile: "domicile",
	domisail: "domicile",
	pasbook: "passbook",
	pasbok: "passbook",
	incom: "income",
	incme: "income",
	kcast: "caste",
	kast: "caste",
	sartificat: "certificate",
	sartifiket: "certificate",
	sartifakit: "certificate",
	certifcte: "certificate",
	certifcate: "certificate",
	certificte: "certificate",
	certficate: "certificate",
	certifitcate: "certificate",
	atempt: "attempt",
	attmpt: "attempt",
	phot: "photo",
	foto: "photo",
	woter: "voter"
}, A = {
	"MAHA DBT": [
		["PHOTO", [
			"photo",
			"pic",
			"passport photo",
			"photograph"
		]],
		["SIGNATURE", [
			"signature",
			"sign",
			"student sign"
		]],
		["AADHAAR CARD", [
			"aadhaar card",
			"aadhar",
			"adhar",
			"uid"
		]],
		["10TH MARKSHEET", [
			"10th marksheet",
			"ssc marksheet",
			"10 mark sheet",
			"10th mark"
		]],
		["10TH PASSING CERTIFICATE", [
			"10th passing certificate",
			"ssc passing",
			"10 passing",
			"10 pasing"
		]],
		["10TH MARKSHEET AND PASSING CERTIFICATE", [
			"10th marksheet and passing certificate",
			"10th combined",
			"ssc marksheet passing"
		]],
		["12TH MARKSHEET", [
			"12th marksheet",
			"hsc marksheet",
			"12 mark sheet"
		]],
		["12TH PASSING CERTIFICATE", [
			"12th passing certificate",
			"hsc passing",
			"12 passing",
			"12 pasing"
		]],
		["12TH MARKSHEET AND PASSING CERTIFICATE", [
			"12th marksheet and passing certificate",
			"12th combined",
			"hsc marksheet passing"
		]],
		["12TH LC", [
			"12th lc",
			"12 lc",
			"12 l",
			"leaving certificate",
			"school leaving",
			"tc",
			"transfer certificate"
		]],
		["PREVIOUS YEAR MARKSHEET", [
			"previous year marksheet",
			"last exam marksheet",
			"prev marksheet"
		]],
		["CASTE CERTIFICATE", ["caste certificate", "cast"]],
		["CASTE VALIDITY CERTIFICATE", [
			"caste validity certificate",
			"validity",
			"cvc",
			"tribe validity"
		]],
		["NON CREAMY LAYER CERTIFICATE", [
			"non creamy layer",
			"ncl",
			"non-creamy"
		]],
		["INCOME CERTIFICATE", [
			"income certificate",
			"tahsildar income",
			"form 16"
		]],
		["DOMICILE AND NATIONALITY CERTIFICATE", [
			"domicile and nationality certificate",
			"domicile nationality",
			"nationality domicile",
			"domicile and nationality",
			"domnat",
			"natdom",
			"dn"
		]],
		["DOMICILE CERTIFICATE", ["domicile certificate", "maharashtra domicile"]],
		["NATIONALITY CERTIFICATE", ["nationality certificate", "nationality proof"]],
		["RATION CARD", ["ration card"]],
		["BANK PASSBOOK", [
			"bank passbook",
			"passbook",
			"bank account",
			"npci seeded"
		]],
		["CAP ALLOTMENT LETTER", [
			"cap allotment letter",
			"admission confirmation letter",
			"allotment"
		]],
		["BONAFIDE CERTIFICATE", [
			"bonafide certificate",
			"bonafide",
			"college bonafide"
		]],
		["FEE RECEIPT", [
			"fee receipt",
			"admission fee receipt",
			"tuition fee"
		]],
		["ATTENDANCE CERTIFICATE", ["attendance certificate", "college attendance"]],
		["HOSTEL CERTIFICATE", [
			"hostel certificate",
			"rent agreement",
			"private hostel proof"
		]],
		["GAP CERTIFICATE", [
			"gap certificate",
			"educational gap",
			"gap affidavit"
		]],
		["SELF DECLARATION", ["self declaration", "declaration"]],
		["PARENT DECLARATION", ["parent declaration", "father declaration"]],
		["DEATH CERTIFICATE", ["death certificate", "father death certificate"]]
	],
	"SWAYAM DEENDAYAL YOJANA": [
		["PHOTO", [
			"photo",
			"pic",
			"passport photo",
			"photograph"
		]],
		["SIGNATURE", [
			"signature",
			"sign",
			"student sign"
		]],
		["AADHAAR CARD", [
			"aadhaar card",
			"aadhar",
			"adhar",
			"uid"
		]],
		["10TH MARKSHEET", [
			"10th marksheet",
			"ssc marksheet",
			"10 mark sheet",
			"10th mark"
		]],
		["10TH MARKSHEET AND PASSING CERTIFICATE", [
			"10th marksheet and passing certificate",
			"10th combined",
			"ssc marksheet passing"
		]],
		["12TH MARKSHEET", [
			"12th marksheet",
			"hsc marksheet",
			"12 mark sheet"
		]],
		["12TH MARKSHEET AND PASSING CERTIFICATE", [
			"12th marksheet and passing certificate",
			"12th combined",
			"hsc marksheet passing"
		]],
		["12TH LC", [
			"12th lc",
			"12 lc",
			"12 l",
			"leaving certificate",
			"school leaving",
			"tc",
			"transfer certificate"
		]],
		["PREVIOUS YEAR MARKSHEET", [
			"previous year marksheet",
			"last exam marksheet",
			"prev marksheet"
		]],
		["CASTE CERTIFICATE", ["caste certificate", "cast"]],
		["CASTE VALIDITY CERTIFICATE", [
			"caste validity certificate",
			"validity",
			"cvc",
			"tribe validity"
		]],
		["DOMICILE AND NATIONALITY CERTIFICATE", [
			"domicile and nationality certificate",
			"domicile nationality",
			"nationality domicile",
			"domicile and nationality",
			"domnat",
			"natdom",
			"dn"
		]],
		["DOMICILE CERTIFICATE", ["domicile certificate", "maharashtra domicile"]],
		["INCOME CERTIFICATE", [
			"income certificate",
			"tahsildar income",
			"form 16"
		]],
		["BANK PASSBOOK", [
			"bank passbook",
			"passbook",
			"bank account",
			"npci seeded"
		]],
		["BONAFIDE CERTIFICATE", [
			"bonafide certificate",
			"bonafide",
			"college bonafide"
		]],
		["CAP ALLOTMENT LETTER", [
			"cap allotment letter",
			"admission confirmation letter",
			"allotment"
		]],
		["ATTENDANCE CERTIFICATE", ["attendance certificate", "college attendance"]],
		["HOSTEL CERTIFICATE", [
			"hostel certificate",
			"rent agreement",
			"private hostel proof"
		]],
		["NON HOSTEL DECLARATION", [
			"non hostel declaration",
			"government hostel non allotment",
			"warden letter"
		]],
		["SELF DECLARATION", ["self declaration", "declaration"]],
		["PARENT DECLARATION", ["parent declaration", "father declaration"]],
		["DISABILITY CERTIFICATE", [
			"disability certificate",
			"pwd certificate",
			"udid"
		]]
	],
	"CET CELL": [
		["PHOTO", [
			"photo",
			"pic",
			"passport photo",
			"photograph"
		]],
		["SIGNATURE", [
			"signature",
			"sign",
			"student sign"
		]],
		["AADHAAR CARD", [
			"aadhaar card",
			"aadhar",
			"adhar",
			"uid"
		]],
		["APAAR ID", [
			"apaar id",
			"abc id",
			"academic bank of credits"
		]],
		["CET APPLICATION FORM", [
			"cet application form",
			"cet application confirmation",
			"cap registration form"
		]],
		["CET SCORE CARD", [
			"cet score card",
			"cet result",
			"scorecard",
			"neet score card"
		]],
		["CAP ALLOTMENT LETTER", [
			"cap allotment letter",
			"admission confirmation letter",
			"allotment"
		]],
		["STATUS RETENTION FORM", [
			"status retention form",
			"retention form",
			"cet retention"
		]],
		["10TH MARKSHEET", [
			"10th marksheet",
			"ssc marksheet",
			"10 mark sheet",
			"10th mark"
		]],
		["10TH PASSING CERTIFICATE", [
			"10th passing certificate",
			"ssc passing",
			"10 passing",
			"10 pasing"
		]],
		["10TH MARKSHEET AND PASSING CERTIFICATE", [
			"10th marksheet and passing certificate",
			"10th combined",
			"ssc marksheet passing"
		]],
		["12TH MARKSHEET", [
			"12th marksheet",
			"hsc marksheet",
			"12 mark sheet"
		]],
		["12TH PASSING CERTIFICATE", [
			"12th passing certificate",
			"hsc passing",
			"12 passing",
			"12 pasing"
		]],
		["12TH MARKSHEET AND PASSING CERTIFICATE", [
			"12th marksheet and passing certificate",
			"12th combined",
			"hsc marksheet passing"
		]],
		["12TH LC", [
			"12th lc",
			"12 lc",
			"12 l",
			"leaving certificate",
			"school leaving",
			"tc",
			"transfer certificate"
		]],
		["DOMICILE AND NATIONALITY CERTIFICATE", [
			"domicile and nationality certificate",
			"domicile nationality",
			"nationality domicile",
			"domicile and nationality",
			"domnat",
			"natdom",
			"dn"
		]],
		["DOMICILE CERTIFICATE", ["domicile certificate", "maharashtra domicile"]],
		["NATIONALITY CERTIFICATE", ["nationality certificate", "nationality proof"]],
		["CASTE CERTIFICATE", ["caste certificate", "cast"]],
		["CASTE VALIDITY CERTIFICATE", [
			"caste validity certificate",
			"validity",
			"cvc",
			"tribe validity"
		]],
		["NON CREAMY LAYER CERTIFICATE", [
			"non creamy layer",
			"ncl",
			"non-creamy"
		]],
		["EWS CERTIFICATE", ["ews certificate", "economically weaker section"]],
		["INCOME CERTIFICATE", [
			"income certificate",
			"tahsildar income",
			"form 16"
		]],
		["GAP CERTIFICATE", [
			"gap certificate",
			"educational gap",
			"gap affidavit"
		]],
		["MIGRATION CERTIFICATE", ["migration certificate", "migration"]],
		["MEDICAL FITNESS CERTIFICATE", [
			"medical fitness certificate",
			"fitness certificate",
			"health certificate"
		]],
		["BIRTH CERTIFICATE", ["birth certificate", "dob proof"]]
	],
	"EDUCATIONAL DOCUMENTS": [
		["PHOTO", [
			"photo",
			"pic",
			"passport photo",
			"photograph"
		]],
		["SIGNATURE", [
			"signature",
			"sign",
			"student sign"
		]],
		["AADHAAR CARD", [
			"aadhaar card",
			"aadhar",
			"adhar",
			"uid"
		]],
		["10TH MARKSHEET", [
			"10th marksheet",
			"ssc marksheet",
			"10 mark sheet",
			"10th mark"
		]],
		["10TH PASSING CERTIFICATE", [
			"10th passing certificate",
			"ssc passing",
			"10 passing",
			"10 pasing"
		]],
		["10TH MARKSHEET AND PASSING CERTIFICATE", [
			"10th marksheet and passing certificate",
			"10th combined",
			"ssc marksheet passing"
		]],
		["12TH MARKSHEET", [
			"12th marksheet",
			"hsc marksheet",
			"12 mark sheet"
		]],
		["12TH PASSING CERTIFICATE", [
			"12th passing certificate",
			"hsc passing",
			"12 passing",
			"12 pasing"
		]],
		["12TH MARKSHEET AND PASSING CERTIFICATE", [
			"12th marksheet and passing certificate",
			"12th combined",
			"hsc marksheet passing"
		]],
		["12TH LC", [
			"12th lc",
			"12 lc",
			"12 l",
			"leaving certificate",
			"school leaving",
			"tc",
			"transfer certificate"
		]],
		["PREVIOUS YEAR MARKSHEET", [
			"previous year marksheet",
			"last exam marksheet",
			"prev marksheet"
		]],
		["CASTE CERTIFICATE", ["caste certificate", "cast"]],
		["CASTE VALIDITY CERTIFICATE", [
			"caste validity certificate",
			"validity",
			"cvc",
			"tribe validity"
		]],
		["NON CREAMY LAYER CERTIFICATE", [
			"non creamy layer",
			"ncl",
			"non-creamy"
		]],
		["INCOME CERTIFICATE", [
			"income certificate",
			"tahsildar income",
			"form 16"
		]],
		["DOMICILE AND NATIONALITY CERTIFICATE", [
			"domicile and nationality certificate",
			"domicile nationality",
			"nationality domicile",
			"domicile and nationality",
			"domnat",
			"natdom",
			"dn"
		]],
		["DOMICILE CERTIFICATE", ["domicile certificate", "maharashtra domicile"]],
		["NATIONALITY CERTIFICATE", ["nationality certificate", "nationality proof"]],
		["RATION CARD", ["ration card"]],
		["BANK PASSBOOK", [
			"bank passbook",
			"passbook",
			"bank account",
			"npci seeded"
		]],
		["CAP ALLOTMENT LETTER", [
			"cap allotment letter",
			"admission confirmation letter",
			"allotment"
		]],
		["BONAFIDE CERTIFICATE", [
			"bonafide certificate",
			"bonafide",
			"college bonafide"
		]],
		["FEE RECEIPT", [
			"fee receipt",
			"admission fee receipt",
			"tuition fee"
		]],
		["ATTENDANCE CERTIFICATE", ["attendance certificate", "college attendance"]],
		["HOSTEL CERTIFICATE", [
			"hostel certificate",
			"rent agreement",
			"private hostel proof"
		]],
		["GAP CERTIFICATE", [
			"gap certificate",
			"educational gap",
			"gap affidavit"
		]],
		["SELF DECLARATION", ["self declaration", "declaration"]],
		["PARENT DECLARATION", ["parent declaration", "father declaration"]],
		["DEATH CERTIFICATE", ["death certificate", "father death certificate"]],
		["NON HOSTEL DECLARATION", [
			"non hostel declaration",
			"government hostel non allotment",
			"warden letter"
		]],
		["DISABILITY CERTIFICATE", [
			"disability certificate",
			"pwd certificate",
			"udid"
		]],
		["APAAR ID", [
			"apaar id",
			"abc id",
			"academic bank of credits"
		]],
		["CET APPLICATION FORM", [
			"cet application form",
			"cet application confirmation",
			"cap registration form"
		]],
		["CET SCORE CARD", [
			"cet score card",
			"cet result",
			"scorecard",
			"neet score card"
		]],
		["STATUS RETENTION FORM", [
			"status retention form",
			"retention form",
			"cet retention"
		]],
		["EWS CERTIFICATE", ["ews certificate", "economically weaker section"]],
		["MIGRATION CERTIFICATE", ["migration certificate", "migration"]],
		["MEDICAL FITNESS CERTIFICATE", [
			"medical fitness certificate",
			"fitness certificate",
			"health certificate"
		]],
		["BIRTH CERTIFICATE", ["birth certificate", "dob proof"]],
		["PAN CARD", ["pan card", "permanent account number"]],
		["VOTER ID", [
			"voter id",
			"election card",
			"epic"
		]],
		["DRIVING LICENSE", [
			"driving license",
			"dl",
			"licence"
		]],
		["11TH MARKSHEET", ["11th marksheet", "11th mark"]],
		["1ST YEAR MARKSHEET", [
			"1st year marksheet",
			"first year marksheet",
			"fy marksheet",
			"sem 1",
			"sem 2"
		]],
		["2ND YEAR MARKSHEET", [
			"2nd year marksheet",
			"second year marksheet",
			"sy marksheet",
			"sem 3",
			"sem 4"
		]],
		["3RD YEAR MARKSHEET", [
			"3rd year marksheet",
			"third year marksheet",
			"ty marksheet",
			"sem 5",
			"sem 6"
		]],
		["4TH YEAR MARKSHEET", [
			"4th year marksheet",
			"fourth year marksheet",
			"final year marksheet"
		]],
		["PASSING CERTIFICATE", [
			"passing certificate",
			"degree passing",
			"diploma passing",
			"provisional certificate"
		]],
		["DEGREE CERTIFICATE", [
			"degree certificate",
			"convocation certificate",
			"diploma certificate"
		]],
		["REGISTRATION CERTIFICATE", [
			"registration certificate",
			"council registration",
			"mnc registration",
			"nursing registration"
		]],
		["INTERNSHIP CERTIFICATE", [
			"internship certificate",
			"internship completion",
			"clinical experience"
		]],
		["CHARACTER CERTIFICATE", ["character certificate", "conduct certificate"]],
		["GAZETTE CERTIFICATE", [
			"gazette certificate",
			"name change gazette",
			"marriage certificate"
		]],
		["MINORITY CERTIFICATE", [
			"minority certificate",
			"minority declaration",
			"minority proof"
		]]
	],
	MSBNPE: [
		["PHOTO", [
			"photo",
			"pic",
			"passport photo",
			"photograph"
		]],
		["10TH MARKSHEET", [
			"10th marksheet",
			"ssc marksheet",
			"10 mark sheet",
			"10th mark"
		]],
		["10TH PASSING CERTIFICATE", [
			"10th passing certificate",
			"ssc passing",
			"10 passing",
			"10 pasing"
		]],
		["12TH MARKSHEET", [
			"12th marksheet",
			"hsc marksheet",
			"12 mark sheet"
		]],
		["12TH PASSING CERTIFICATE", [
			"12th passing certificate",
			"hsc passing",
			"12 passing",
			"12 pasing"
		]],
		["12TH LC", [
			"12th lc",
			"12 lc",
			"12 l",
			"leaving certificate",
			"school leaving",
			"tc",
			"transfer certificate"
		]],
		["DOMICILE CERTIFICATE", ["domicile certificate", "maharashtra domicile"]],
		["NATIONALITY CERTIFICATE", ["nationality certificate", "nationality proof"]],
		["CASTE CERTIFICATE", ["caste certificate", "cast"]],
		["VALIDITY CERTIFICATE", [
			"validity certificate",
			"caste validity certificate",
			"validity",
			"cvc",
			"vld",
			"tribe validity"
		]],
		["MEDICAL FITNESS CERTIFICATE", [
			"medical fitness certificate",
			"fitness certificate",
			"health certificate"
		]]
	]
};
A["MAHA DBT FORM"] = A["MAHA DBT"], A.SWAYAM = A["SWAYAM DEENDAYAL YOJANA"], A["SWAYAM FORM"] = A["SWAYAM DEENDAYAL YOJANA"], A.EDUCATIONAL = A["EDUCATIONAL DOCUMENTS"];
var j = [
	{
		id: "photo",
		displayName: "PHOTO",
		primaryShortcut: "PIC",
		alternateShortcuts: ["PHO"],
		alternateKeywords: [
			"photo",
			"pic",
			"passport photo",
			"photograph"
		],
		outputName: "PHOTO"
	},
	{
		id: "signature",
		displayName: "Signature",
		primaryShortcut: "SIG",
		alternateShortcuts: ["SIGN"],
		alternateKeywords: [
			"signature",
			"sign",
			"student sign"
		],
		outputName: "SIGNATURE"
	},
	{
		id: "aadhaar-card",
		displayName: "Aadhaar Card",
		primaryShortcut: "ADR",
		alternateShortcuts: ["ADH", "UID"],
		alternateKeywords: [
			"aadhaar card",
			"aadhar",
			"adhar",
			"uid"
		],
		outputName: "AADHAAR CARD"
	},
	{
		id: "10th-marksheet",
		displayName: "10th Marksheet",
		primaryShortcut: "10M",
		alternateKeywords: [
			"10th marksheet",
			"ssc marksheet",
			"10 mark sheet",
			"10th mark"
		],
		outputName: "10TH MARKSHEET"
	},
	{
		id: "10th-passing",
		displayName: "10th Passing Certificate",
		primaryShortcut: "10P",
		alternateKeywords: [
			"10th passing certificate",
			"ssc passing",
			"10 passing",
			"10 pasing"
		],
		outputName: "10TH PASSING CERTIFICATE"
	},
	{
		id: "10th-marksheet-passing",
		displayName: "10th Marksheet & Passing",
		primaryShortcut: "10MP",
		alternateKeywords: [
			"10th marksheet and passing certificate",
			"10th combined",
			"ssc marksheet passing"
		],
		outputName: "10TH MARKSHEET AND PASSING CERTIFICATE"
	},
	{
		id: "12th-marksheet",
		displayName: "12th Marksheet",
		primaryShortcut: "12M",
		alternateKeywords: [
			"12th marksheet",
			"hsc marksheet",
			"12 mark sheet"
		],
		outputName: "12TH MARKSHEET"
	},
	{
		id: "12th-passing",
		displayName: "12th Passing Certificate",
		primaryShortcut: "12P",
		alternateKeywords: [
			"12th passing certificate",
			"hsc passing",
			"12 passing",
			"12 pasing"
		],
		outputName: "12TH PASSING CERTIFICATE"
	},
	{
		id: "12th-marksheet-passing",
		displayName: "12th Marksheet & Passing",
		primaryShortcut: "12MP",
		alternateKeywords: [
			"12th marksheet and passing certificate",
			"12th combined",
			"hsc marksheet passing"
		],
		outputName: "12TH MARKSHEET AND PASSING CERTIFICATE"
	},
	{
		id: "12th-lc",
		displayName: "12th LC",
		primaryShortcut: "12LC",
		alternateKeywords: [
			"12th lc",
			"12 lc",
			"12 l",
			"leaving certificate",
			"school leaving",
			"tc",
			"transfer certificate"
		],
		outputName: "12TH LC"
	},
	{
		id: "previous-year-marksheet",
		displayName: "Previous Year Marksheet",
		primaryShortcut: "PYM",
		alternateKeywords: [
			"previous year marksheet",
			"last exam marksheet",
			"prev marksheet"
		],
		outputName: "PREVIOUS YEAR MARKSHEET"
	},
	{
		id: "caste-certificate",
		displayName: "Caste Certificate",
		primaryShortcut: "CST",
		alternateShortcuts: ["CAST"],
		alternateKeywords: ["caste certificate", "cast"],
		outputName: "CASTE CERTIFICATE"
	},
	{
		id: "caste-validity",
		displayName: "Validity Certificate",
		primaryShortcut: "VAL",
		alternateShortcuts: ["VLD", "CVC"],
		alternateKeywords: [
			"validity certificate",
			"caste validity certificate",
			"validity",
			"cvc",
			"vld",
			"tribe validity"
		],
		outputName: "VALIDITY CERTIFICATE"
	},
	{
		id: "non-creamy-layer",
		displayName: "Non Creamy Layer Certificate",
		primaryShortcut: "NCL",
		alternateKeywords: [
			"non creamy layer",
			"ncl",
			"non-creamy"
		],
		outputName: "NON CREAMY LAYER CERTIFICATE"
	},
	{
		id: "income-certificate",
		displayName: "Income Certificate",
		primaryShortcut: "INC",
		alternateKeywords: [
			"income certificate",
			"tahsildar income",
			"form 16"
		],
		outputName: "INCOME CERTIFICATE"
	},
	{
		id: "domicile-certificate",
		displayName: "Domicile Certificate",
		primaryShortcut: "DOM",
		alternateKeywords: ["domicile certificate", "maharashtra domicile"],
		outputName: "DOMICILE CERTIFICATE"
	},
	{
		id: "nationality-certificate",
		displayName: "Nationality Certificate",
		primaryShortcut: "NAT",
		alternateKeywords: ["nationality certificate", "nationality proof"],
		outputName: "NATIONALITY CERTIFICATE"
	},
	{
		id: "nationality-domicile-certificate",
		displayName: "Nationality & Domicile",
		primaryShortcut: "DM",
		alternateShortcuts: [
			"DOMNAT",
			"DN",
			"NATDOM"
		],
		alternateKeywords: [
			"nationality and domicile certificate",
			"nationality and domicile",
			"nationality domicile",
			"domicile and nationality certificate",
			"domicile and nationality",
			"domicile nationality",
			"dn",
			"natdom",
			"dm"
		],
		outputName: "NATIONALITY AND DOMICILE CERTIFICATE"
	},
	{
		id: "ration-card",
		displayName: "Ration Card",
		primaryShortcut: "RAT",
		alternateKeywords: ["ration card"],
		outputName: "RATION CARD"
	},
	{
		id: "bank-passbook",
		displayName: "Bank Passbook",
		primaryShortcut: "BNK",
		alternateKeywords: [
			"bank passbook",
			"passbook",
			"bank account",
			"npci seeded"
		],
		outputName: "BANK PASSBOOK"
	},
	{
		id: "cap-allotment",
		displayName: "CAP Allotment Letter",
		primaryShortcut: "CAP",
		alternateKeywords: [
			"cap allotment letter",
			"admission confirmation letter",
			"allotment"
		],
		outputName: "CAP ALLOTMENT LETTER"
	},
	{
		id: "bonafide-certificate",
		displayName: "Bonafide Certificate",
		primaryShortcut: "BON",
		alternateKeywords: [
			"bonafide certificate",
			"bonafide",
			"college bonafide"
		],
		outputName: "BONAFIDE CERTIFICATE"
	},
	{
		id: "fee-receipt",
		displayName: "Fee Receipt",
		primaryShortcut: "FEE",
		alternateKeywords: [
			"fee receipt",
			"admission fee receipt",
			"tuition fee"
		],
		outputName: "FEE RECEIPT"
	},
	{
		id: "attendance-certificate",
		displayName: "Attendance Certificate",
		primaryShortcut: "ATM",
		alternateShortcuts: ["ATT"],
		alternateKeywords: ["attendance certificate", "college attendance"],
		outputName: "ATTENDANCE CERTIFICATE"
	},
	{
		id: "hostel-certificate",
		displayName: "Hostel Certificate",
		primaryShortcut: "HST",
		alternateKeywords: [
			"hostel certificate",
			"rent agreement",
			"private hostel proof"
		],
		outputName: "HOSTEL CERTIFICATE"
	},
	{
		id: "gap-certificate",
		displayName: "Gap Certificate",
		primaryShortcut: "GAP",
		alternateKeywords: [
			"gap certificate",
			"educational gap",
			"gap affidavit"
		],
		outputName: "GAP CERTIFICATE"
	},
	{
		id: "self-declaration",
		displayName: "Self Declaration",
		primaryShortcut: "SDC",
		alternateKeywords: ["self declaration", "declaration"],
		outputName: "SELF DECLARATION"
	},
	{
		id: "parent-declaration",
		displayName: "Parent Declaration",
		primaryShortcut: "PDC",
		alternateKeywords: ["parent declaration", "father declaration"],
		outputName: "PARENT DECLARATION"
	},
	{
		id: "death-certificate",
		displayName: "Death Certificate",
		primaryShortcut: "DTH",
		alternateKeywords: ["death certificate", "father death certificate"],
		outputName: "DEATH CERTIFICATE"
	},
	{
		id: "non-hostel-declaration",
		displayName: "Non Hostel Declaration",
		primaryShortcut: "NHC",
		alternateKeywords: [
			"non hostel declaration",
			"government hostel non allotment",
			"warden letter"
		],
		outputName: "NON HOSTEL DECLARATION"
	},
	{
		id: "disability-certificate",
		displayName: "Disability Certificate",
		primaryShortcut: "DIS",
		alternateKeywords: [
			"disability certificate",
			"pwd certificate",
			"udid"
		],
		outputName: "DISABILITY CERTIFICATE"
	},
	{
		id: "apaar-id",
		displayName: "APAAR ID",
		primaryShortcut: "APR",
		alternateKeywords: [
			"apaar id",
			"abc id",
			"academic bank of credits"
		],
		outputName: "APAAR ID"
	},
	{
		id: "cet-application-form",
		displayName: "CET Application Form",
		primaryShortcut: "CETAF",
		alternateKeywords: [
			"cet application form",
			"cet application confirmation",
			"cap registration form"
		],
		outputName: "CET APPLICATION FORM"
	},
	{
		id: "cet-score-card",
		displayName: "CET Score Card",
		primaryShortcut: "CETSC",
		alternateKeywords: [
			"cet score card",
			"cet result",
			"scorecard",
			"neet score card"
		],
		outputName: "CET SCORE CARD"
	},
	{
		id: "status-retention-form",
		displayName: "Status Retention Form",
		primaryShortcut: "SRF",
		alternateKeywords: [
			"status retention form",
			"retention form",
			"cet retention"
		],
		outputName: "STATUS RETENTION FORM"
	},
	{
		id: "ews-certificate",
		displayName: "EWS Certificate",
		primaryShortcut: "EWS",
		alternateKeywords: ["ews certificate", "economically weaker section"],
		outputName: "EWS CERTIFICATE"
	},
	{
		id: "migration-certificate",
		displayName: "Migration Certificate",
		primaryShortcut: "MIG",
		alternateKeywords: ["migration certificate", "migration"],
		outputName: "MIGRATION CERTIFICATE"
	},
	{
		id: "medical-fitness",
		displayName: "Medical Fitness Certificate",
		primaryShortcut: "MED",
		alternateKeywords: [
			"medical fitness certificate",
			"fitness certificate",
			"health certificate"
		],
		outputName: "MEDICAL FITNESS CERTIFICATE"
	},
	{
		id: "birth-certificate",
		displayName: "Birth Certificate",
		primaryShortcut: "BRT",
		alternateKeywords: ["birth certificate", "dob proof"],
		outputName: "BIRTH CERTIFICATE"
	},
	{
		id: "pan-card",
		displayName: "PAN Card",
		primaryShortcut: "PAN",
		alternateKeywords: ["pan card", "permanent account number"],
		outputName: "PAN CARD"
	},
	{
		id: "voter-id",
		displayName: "Voter ID",
		primaryShortcut: "VOT",
		alternateKeywords: [
			"voter id",
			"election card",
			"epic"
		],
		outputName: "VOTER ID"
	},
	{
		id: "driving-license",
		displayName: "Driving License",
		primaryShortcut: "DL",
		alternateKeywords: [
			"driving license",
			"dl",
			"licence"
		],
		outputName: "DRIVING LICENSE"
	},
	{
		id: "11th-marksheet",
		displayName: "11th Marksheet",
		primaryShortcut: "11M",
		alternateKeywords: ["11th marksheet", "11th mark"],
		outputName: "11TH MARKSHEET"
	},
	{
		id: "1st-year-marksheet",
		displayName: "1st Year Marksheet",
		primaryShortcut: "1YM",
		alternateKeywords: [
			"1st year marksheet",
			"first year marksheet",
			"fy marksheet",
			"sem 1",
			"sem 2"
		],
		outputName: "1ST YEAR MARKSHEET"
	},
	{
		id: "2nd-year-marksheet",
		displayName: "2nd Year Marksheet",
		primaryShortcut: "2YM",
		alternateKeywords: [
			"2nd year marksheet",
			"second year marksheet",
			"sy marksheet",
			"sem 3",
			"sem 4"
		],
		outputName: "2ND YEAR MARKSHEET"
	},
	{
		id: "3rd-year-marksheet",
		displayName: "3rd Year Marksheet",
		primaryShortcut: "3YM",
		alternateKeywords: [
			"3rd year marksheet",
			"third year marksheet",
			"ty marksheet",
			"sem 5",
			"sem 6"
		],
		outputName: "3RD YEAR MARKSHEET"
	},
	{
		id: "4th-year-marksheet",
		displayName: "4th Year Marksheet",
		primaryShortcut: "4YM",
		alternateKeywords: [
			"4th year marksheet",
			"fourth year marksheet",
			"final year marksheet"
		],
		outputName: "4TH YEAR MARKSHEET"
	},
	{
		id: "passing-certificate",
		displayName: "Passing Certificate",
		primaryShortcut: "DPC",
		alternateKeywords: [
			"passing certificate",
			"degree passing",
			"diploma passing",
			"provisional certificate"
		],
		outputName: "PASSING CERTIFICATE"
	},
	{
		id: "degree-certificate",
		displayName: "Degree Certificate",
		primaryShortcut: "DEG",
		alternateKeywords: [
			"degree certificate",
			"convocation certificate",
			"diploma certificate"
		],
		outputName: "DEGREE CERTIFICATE"
	},
	{
		id: "registration-certificate",
		displayName: "Registration Certificate",
		primaryShortcut: "REG",
		alternateKeywords: [
			"registration certificate",
			"council registration",
			"mnc registration",
			"nursing registration"
		],
		outputName: "REGISTRATION CERTIFICATE"
	},
	{
		id: "internship-certificate",
		displayName: "Internship Certificate",
		primaryShortcut: "INT",
		alternateKeywords: [
			"internship certificate",
			"internship completion",
			"clinical experience"
		],
		outputName: "INTERNSHIP CERTIFICATE"
	},
	{
		id: "character-certificate",
		displayName: "Character Certificate",
		primaryShortcut: "CHR",
		alternateKeywords: ["character certificate", "conduct certificate"],
		outputName: "CHARACTER CERTIFICATE"
	},
	{
		id: "gazette-certificate",
		displayName: "Gazette Certificate",
		primaryShortcut: "GAZ",
		alternateKeywords: [
			"gazette certificate",
			"name change gazette",
			"marriage certificate"
		],
		outputName: "GAZETTE CERTIFICATE"
	},
	{
		id: "minority-certificate",
		displayName: "Minority Certificate",
		primaryShortcut: "MIN",
		alternateKeywords: [
			"minority certificate",
			"minority declaration",
			"minority proof"
		],
		outputName: "MINORITY CERTIFICATE"
	}
];
function M(e = null) {
	return e ? j.map((t) => {
		let n = e[t.outputName];
		return n && Array.isArray(n) && n.length > 0 ? {
			...t,
			primaryShortcut: n[0].toUpperCase(),
			alternateKeywords: n.slice(1)
		} : t;
	}) : j;
}
var N = {
	"10th": [
		"ssc",
		"10",
		"matric",
		"matriculation",
		"10th class",
		"class 10"
	],
	ssc: [
		"10th",
		"10",
		"matric",
		"matriculation"
	],
	"12th": [
		"hsc",
		"12",
		"inter",
		"intermediate",
		"12th class",
		"class 12"
	],
	hsc: [
		"12th",
		"12",
		"inter",
		"intermediate"
	],
	"11th": ["11", "fyjc"],
	marksheet: [
		"mark sheet",
		"marks",
		"mark",
		"result",
		"score card",
		"grade card"
	],
	passing: [
		"passing certificate",
		"pass cert",
		"passing cert",
		"pass certificate",
		"board cert"
	],
	lc: [
		"leaving certificate",
		"school leaving",
		"tc",
		"transfer certificate",
		"college leaving",
		"leaving"
	],
	tc: [
		"transfer certificate",
		"leaving certificate",
		"lc",
		"school leaving"
	],
	caste: [
		"cast",
		"caste cert",
		"caste category"
	],
	validity: [
		"caste validity",
		"cvc",
		"validity cert",
		"validity certificate"
	],
	"non creamy": [
		"ncl",
		"non creamy layer",
		"non-creamy"
	],
	ncl: ["non creamy layer", "non creamy"],
	income: [
		"income cert",
		"income certificate",
		"tahsildar income",
		"form 16",
		"salary slip"
	],
	domicile: [
		"domicile cert",
		"domicile certificate",
		"residence",
		"residence certificate",
		"maharashtra domicile"
	],
	nationality: [
		"indian nationality",
		"nationality cert",
		"citizenship"
	],
	aadhaar: [
		"aadhar",
		"aadhar card",
		"adhar",
		"adhaar",
		"uid",
		"uidai",
		"adhar card"
	],
	pan: [
		"pan card",
		"pancard",
		"income tax pan"
	],
	voter: [
		"voter card",
		"voting card",
		"epic",
		"election card"
	],
	driving: [
		"driving license",
		"license",
		"dl",
		"vehicle license"
	],
	photo: [
		"photo",
		"photograph",
		"passport photo",
		"pass photo",
		"pic",
		"profile photo"
	],
	signature: [
		"sign",
		"signature",
		"student signature",
		"st sign",
		"sig"
	],
	bonafide: [
		"bonafide certificate",
		"bona fide",
		"college bonafide"
	],
	gap: ["gap certificate", "gap affidavit"],
	"self declaration": [
		"self declaration",
		"self declaration certificate",
		"sdc"
	],
	"parent declaration": [
		"parent declaration",
		"parents declaration",
		"pdc"
	],
	death: ["death certificate", "death cert"],
	disability: [
		"disability certificate",
		"handicapped",
		"pwd certificate",
		"pwd"
	],
	ews: ["economically weaker section", "ews certificate"],
	migration: ["migration certificate", "migration cert"],
	medical: [
		"medical fitness",
		"medical fitness certificate",
		"fitness certificate"
	],
	birth: [
		"birth certificate",
		"birth cert",
		"dob proof"
	],
	ration: [
		"ration card",
		"rationcard",
		"ration book"
	],
	bank: [
		"bank passbook",
		"passbook",
		"account statement",
		"bank statement"
	],
	cetaf: [
		"cet application form",
		"application form",
		"cet form"
	],
	cetsc: [
		"cet score card",
		"cet result",
		"cet marksheet",
		"mht cet score card"
	],
	cap: [
		"cap allotment",
		"allotment letter",
		"cap round allotment"
	],
	srf: [
		"scrutiny form",
		"fc verification",
		"document verification receipt"
	],
	fee: [
		"fee receipt",
		"fees",
		"receipt",
		"admission fee receipt"
	],
	attendance: ["attendance certificate", "attendance report"],
	hostel: ["hostel certificate", "hostel receipt"]
}, P = /* @__PURE__ */ new Set(/* @__PURE__ */ "pramanpatra.dakhla.dakhala.utpanna.utpann.jati.samaj.adivas.adhiwas.rehivasi.rahavasi.rashtriyatva.sanad.patrika.shidha.dahavi.dahawi.baravi.barawi.padtalani.padtalni.hamipatra.swayam.palak.mrutyu.arogya.janma.janam.apang.divyang.alpsankhyank.charitra.vasatigruh.shikshanit.rajpatra.sahi.pratigya.pratigyapatra".split(".")), F = /* @__PURE__ */ new Set([
	"certificate",
	"pramanpatra",
	"dakhla",
	"sanad",
	"patrika",
	"card",
	"kard",
	"doc",
	"document",
	"paper",
	"form",
	"letter",
	"receipt",
	"praman",
	"patra",
	"slip",
	"copy",
	"scan",
	"img",
	"page",
	"file",
	...P
]);
function I(e, t = []) {
	if (!e || typeof e != "string") return "";
	let n = e.toLowerCase().trim().replace(/[^a-z0-9\s_-]/g, " ").split(/[\s_-]+/).filter((e) => e.length > 0);
	if (n.length === 0) return "";
	let r = /* @__PURE__ */ new Set(), i = n.join(" ");
	if (r.add(i), Array.isArray(t)) {
		for (let e of t) if (e && typeof e == "string") {
			let t = e.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
			t.length >= 2 && !F.has(t) && r.add(t);
		}
	}
	for (let [e, t] of Object.entries(N)) {
		let a = RegExp(`\\b${e}\\b`, "i");
		if (a.test(i)) {
			for (let e of t) if (r.add(i.replace(a, e)), n.length <= 4) {
				let t = e.trim().toLowerCase();
				F.has(t) || r.add(e);
			}
		}
	}
	i.includes("10th") ? (r.add(i.replace(/\b10th\b/g, "10")), r.add(i.replace(/\b10th\b/g, "ssc"))) : i.includes("10") && (r.add(i.replace(/\b10\b/g, "10th")), r.add(i.replace(/\b10\b/g, "ssc"))), i.includes("12th") ? (r.add(i.replace(/\b12th\b/g, "12")), r.add(i.replace(/\b12th\b/g, "hsc"))) : i.includes("12") && (r.add(i.replace(/\b12\b/g, "12th")), r.add(i.replace(/\b12\b/g, "hsc"))), i.includes("marksheet") && (r.add(i.replace(/\bmarksheet\b/g, "mark")), r.add(i.replace(/\bmarksheet\b/g, "mark sheet")), n.length >= 2 && r.add(`${n[n.length - 1]} ${n.slice(0, -1).join(" ")}`)), i.includes("passing certificate") && (r.add(i.replace(/\bpassing certificate\b/g, "passing")), r.add(i.replace(/\bpassing certificate\b/g, "pass cert"))), i.includes("caste") && (r.add("kcast"), r.add("kast"), r.add("cst")), i.includes("certificate") && (r.add(i.replace(/\bcertificate\b/g, "sartificat")), r.add(i.replace(/\bcertificate\b/g, "certi"))), i.includes("domicile") && (r.add("domisail"), r.add("domicil")), i.includes("income") && r.add("incom"), i.includes("non creamy") && (r.add("non crimiler"), r.add("non criminal")), i.includes("marksheet") && r.add(i.replace(/\bmarksheet\b/g, "markshit")), i.includes("aadhaar") && (r.add("adhar"), r.add("aadhar"), r.add("adhaar")), i.includes("photo") && r.add("foto"), i.includes("bonafide") && (r.add("bonafaid"), r.add("bonfide"));
	for (let e of n) e.length >= 3 && ![
		"and",
		"for",
		"the",
		"from",
		"with"
	].includes(e) && !F.has(e) && r.add(e);
	let a = Array.from(r).map((e) => e.trim().toLowerCase().replace(/[^a-z0-9\s_-]/g, "").replace(/\s+/g, " ")).filter((e) => e.length >= 2 && !F.has(e));
	return Array.from(new Set(a)).slice(0, 25).join(", ");
}
function L(e, t = null) {
	if (!e || typeof e != "string") return null;
	let n = e.toLowerCase().trim();
	if (!n) return null;
	let r = n.replace(/\s+/g, ""), i = M(t);
	for (let e of i) {
		let t = e.primaryShortcut.toLowerCase();
		if (n === t || r.length >= 2 && r.length <= 6 && r === t) return e.outputName;
	}
	for (let e of i) if (e.alternateKeywords) for (let t of e.alternateKeywords) {
		let i = t.toLowerCase().trim(), a = i.replace(/\s+/g, "");
		if (n === i || r.length >= 2 && r === a) return e.outputName;
	}
	for (let e of i) {
		let t = e.primaryShortcut.toLowerCase(), i = RegExp(`(^|[^a-z0-9])${t}([^a-z0-9]|$)`, "i");
		if (i.test(n) || r.length >= 2 && r.length <= 6 && i.test(r)) return e.outputName;
		if (e.alternateKeywords) for (let t of e.alternateKeywords) {
			let r = t.toLowerCase().trim();
			if (RegExp(`(^|[^a-z0-9])${r}([^a-z0-9]|$)`, "i").test(n)) return e.outputName;
		}
	}
	return null;
}
var R = [
	{
		id: "12th-marksheet-passing-combined",
		outputName: "12TH MARKSHEET AND PASSING CERTIFICATE",
		shortcut: "12MP",
		patterns: [
			/\b12mp\b/i,
			/\b12tmp\b/i,
			/\b12(th)?\s*(mark|marksheet).*(pass|passing)\b/i,
			/\b12(th)?\s*(pass|passing).*(mark|marksheet)\b/i,
			/\b12(th)?\s*combined\b/i
		]
	},
	{
		id: "10th-marksheet-passing-combined",
		outputName: "10TH MARKSHEET AND PASSING CERTIFICATE",
		shortcut: "10MP",
		patterns: [
			/\b10mp\b/i,
			/\b10tmp\b/i,
			/\b10(th)?\s*(mark|marksheet).*(pass|passing)\b/i,
			/\b10(th)?\s*(pass|passing).*(mark|marksheet)\b/i,
			/\b10(th)?\s*combined\b/i
		]
	},
	{
		id: "12th-lc",
		outputName: "12TH LC",
		shortcut: "12LC",
		patterns: [
			/\b12lc\b/i,
			/\b12(th)?\s*lc\b/i,
			/\b12(th)?\s*leaving\b/i,
			/\b12(th)?\s*tc\b/i,
			/\bhsc\s*lc\b/i,
			/\bhsc\s*leaving\b/i
		]
	},
	{
		id: "12th-marksheet",
		outputName: "12TH MARKSHEET",
		shortcut: "12M",
		patterns: [
			/\b12m\b/i,
			/\b12(th)?\s*(mark|marksheet|mark-sheet|marks|scorecard)\b/i,
			/\bhsc\s*(mark|marksheet|mark-sheet)\b/i
		]
	},
	{
		id: "12th-passing",
		outputName: "12TH PASSING CERTIFICATE",
		shortcut: "12P",
		patterns: [
			/\b12p\b/i,
			/\b12(th)?\s*(pass|passing|board)\b/i,
			/\bhsc\s*(pass|passing|board)\b/i
		]
	},
	{
		id: "10th-lc",
		outputName: "10TH LC",
		shortcut: "10LC",
		patterns: [
			/\b10lc\b/i,
			/\b10(th)?\s*lc\b/i,
			/\b10(th)?\s*leaving\b/i,
			/\b10(th)?\s*tc\b/i,
			/\bssc\s*lc\b/i,
			/\bssc\s*leaving\b/i
		]
	},
	{
		id: "10th-marksheet",
		outputName: "10TH MARKSHEET",
		shortcut: "10M",
		patterns: [
			/\b10m\b/i,
			/\b10(th)?\s*(mark|marksheet|mark-sheet|marks|scorecard)\b/i,
			/\bssc\s*(mark|marksheet|mark-sheet)\b/i
		]
	},
	{
		id: "10th-passing",
		outputName: "10TH PASSING CERTIFICATE",
		shortcut: "10P",
		patterns: [
			/\b10p\b/i,
			/\b10(th)?\s*(pass|passing|board)\b/i,
			/\bssc\s*(pass|passing|board)\b/i
		]
	},
	{
		id: "aadhaar-card",
		outputName: "AADHAAR CARD",
		shortcut: "ADR",
		patterns: [
			/\badr\b/i,
			/\baadhar\b/i,
			/\baadhaar\b/i,
			/\badhar\b/i,
			/\buidai\b/i,
			/\be-?aadhaar\b/i
		]
	},
	{
		id: "pan-card",
		outputName: "PAN CARD",
		shortcut: "PAN",
		patterns: [
			/\bpan\b/i,
			/\bpancard\b/i,
			/\bnsdl\b/i,
			/\butiitsl\b/i
		]
	},
	{
		id: "photo",
		outputName: "PHOTO",
		shortcut: "PIC",
		patterns: [
			/\bpic\b/i,
			/\bphoto\b/i,
			/\bphotograph\b/i,
			/\bpassport_?size\b/i,
			/\bimage\b/i
		]
	},
	{
		id: "signature",
		outputName: "SIGNATURE",
		shortcut: "SIG",
		patterns: [
			/\bsig\b/i,
			/\bsign\b/i,
			/\bsignature\b/i,
			/\bstudent\s*sign\b/i,
			/\bsahi\b/i
		]
	},
	{
		id: "caste-validity",
		outputName: "VALIDITY CERTIFICATE",
		shortcut: "VAL",
		patterns: [
			/\bval\b/i,
			/\bvld\b/i,
			/\bvalidity\b/i,
			/\bvaliditi\b/i,
			/\b(caste?|cast|kast)\s*validit/i,
			/\bcvc\b/i,
			/\btribe\s*validity\b/i,
			/\bpadtalni\b/i
		]
	},
	{
		id: "caste-certificate",
		outputName: "CASTE CERTIFICATE",
		shortcut: "CST",
		patterns: [
			/\bcst\b/i,
			/\bcas\b/i,
			/\bcaste\b(?!.*validit)/i,
			/\bcast\b(?!.*validit)/i,
			/\bcategory\b/i
		]
	},
	{
		id: "non-creamy-layer",
		outputName: "NON CREAMY LAYER CERTIFICATE",
		shortcut: "NCL",
		patterns: [
			/\bncl\b/i,
			/\bnon\s*creamy\b/i,
			/\bnon\s*criminal\b/i,
			/\bnon-creamy\b/i,
			/\bcreamy\s*layer\b/i
		]
	},
	{
		id: "income-certificate",
		outputName: "INCOME CERTIFICATE",
		shortcut: "INC",
		patterns: [
			/\binc\b/i,
			/\bincome\b/i,
			/\btahsildar\s*income\b/i,
			/\bform\s*16\b/i,
			/\btahsildar\b/i
		]
	},
	{
		id: "domicile-nationality-certificate",
		outputName: "NATIONALITY AND DOMICILE CERTIFICATE",
		shortcut: "DM",
		patterns: [
			/\bdm\b/i,
			/\bdomnat\b/i,
			/\bnatdom\b/i,
			/\bdomicile\s*(and|&)\s*nationality\b/i,
			/\bnationality\s*(and|&)\s*domicile\b/i,
			/\bage\s*nationality\s*(and|&)\s*domicile\b/i
		]
	},
	{
		id: "domicile-certificate",
		outputName: "DOMICILE CERTIFICATE",
		shortcut: "DOM",
		patterns: [
			/\bdom\b/i,
			/\bdomicile\b/i,
			/\bmaharashtra\s*domicile\b/i
		]
	},
	{
		id: "nationality-certificate",
		outputName: "NATIONALITY CERTIFICATE",
		shortcut: "NAT",
		patterns: [
			/\bnat\b/i,
			/\bnationality\b/i,
			/\bnationality\s*proof\b/i
		]
	},
	{
		id: "ration-card",
		outputName: "RATION CARD",
		shortcut: "RAT",
		patterns: [
			/\brat\b/i,
			/\bration\b/i,
			/\bration\s*card\b/i
		]
	},
	{
		id: "bank-passbook",
		outputName: "BANK PASSBOOK",
		shortcut: "BNK",
		patterns: [
			/\bbnk\b/i,
			/\bpassbook\b/i,
			/\bbank\s*passbook\b/i,
			/\bbank\s*account\b/i,
			/\bnpci\s*seeded\b/i,
			/\bbank\b/i,
			/\bstatement\b/i,
			/\bcheque\b/i
		]
	},
	{
		id: "cap-allotment",
		outputName: "CAP ALLOTMENT LETTER",
		shortcut: "CAP",
		patterns: [
			/\bcap\b/i,
			/\ballotment\b/i,
			/\bcap\s*allotment\b/i,
			/\badmission\s*confirmation\b/i
		]
	},
	{
		id: "bonafide-certificate",
		outputName: "BONAFIDE CERTIFICATE",
		shortcut: "BON",
		patterns: [
			/\bbon\b/i,
			/\bbnf\b/i,
			/\bbonafide\b/i,
			/\bcollege\s*bonafide\b/i,
			/\bbonafied\b/i
		]
	},
	{
		id: "fee-receipt",
		outputName: "FEE RECEIPT",
		shortcut: "FEE",
		patterns: [
			/\bfee\b/i,
			/\bfee\s*receipt\b/i,
			/\badmission\s*fee\b/i,
			/\btuition\s*fee\b/i
		]
	},
	{
		id: "attendance-certificate",
		outputName: "ATTENDANCE CERTIFICATE",
		shortcut: "ATM",
		patterns: [
			/\batm\b/i,
			/\batt\b/i,
			/\battendance\b/i,
			/\bcollege\s*attendance\b/i
		]
	},
	{
		id: "hostel-certificate",
		outputName: "HOSTEL CERTIFICATE",
		shortcut: "HST",
		patterns: [
			/\bhst\b/i,
			/\bhostel\b/i,
			/\bhostel\s*certificate\b/i,
			/\brent\s*agreement\b/i,
			/\bprivate\s*hostel\b/i
		]
	},
	{
		id: "gap-certificate",
		outputName: "GAP CERTIFICATE",
		shortcut: "GAP",
		patterns: [
			/\bgap\b/i,
			/\bgap\s*affidavit\b/i,
			/\beducational\s*gap\b/i,
			/\bgap\s*cert\b/i
		]
	},
	{
		id: "self-declaration",
		outputName: "SELF DECLARATION",
		shortcut: "SDC",
		patterns: [
			/\bsdc\b/i,
			/\bslf\b/i,
			/\bself\s*declaration\b/i,
			/\bdeclaration\b/i
		]
	},
	{
		id: "parent-declaration",
		outputName: "PARENT DECLARATION",
		shortcut: "PDC",
		patterns: [
			/\bpdc\b/i,
			/\bpar\b/i,
			/\bparent\s*(declaration|undertaking|form)\b/i,
			/\bfather\s*declaration\b/i
		]
	},
	{
		id: "death-certificate",
		outputName: "DEATH CERTIFICATE",
		shortcut: "DTH",
		patterns: [
			/\bdth\b/i,
			/\bdeath\b/i,
			/\bdeath\s*certificate\b/i,
			/\bfather\s*death\b/i
		]
	},
	{
		id: "non-hostel-declaration",
		outputName: "NON HOSTEL DECLARATION",
		shortcut: "NHC",
		patterns: [
			/\bnhc\b/i,
			/\bnon\s*hostel\b/i,
			/\bgovernment\s*hostel\s*non\b/i,
			/\bwarden\s*letter\b/i
		]
	},
	{
		id: "disability-certificate",
		outputName: "DISABILITY CERTIFICATE",
		shortcut: "DIS",
		patterns: [
			/\bdis\b/i,
			/\bpwd\b/i,
			/\bdisability\b/i,
			/\bdivyang\b/i,
			/\bpwd\s*certificate\b/i,
			/\budid\b/i
		]
	},
	{
		id: "apaar-id",
		outputName: "APAAR ID",
		shortcut: "APR",
		patterns: [
			/\bapr\b/i,
			/\bapaar\b/i,
			/\bapaar\s*id\b/i,
			/\babc\s*id\b/i,
			/\bacademic\s*bank\b/i
		]
	},
	{
		id: "cet-application-form",
		outputName: "CET APPLICATION FORM",
		shortcut: "CETAF",
		patterns: [
			/\bcetaf\b/i,
			/\bcet\s*application\b/i,
			/\bcet\s*form\b/i,
			/\bcap\s*registration\b/i
		]
	},
	{
		id: "cet-score-card",
		outputName: "CET SCORE CARD",
		shortcut: "CETSC",
		patterns: [
			/\bcetsc\b/i,
			/\bcet\s*score\b/i,
			/\bcet\s*result\b/i,
			/\bneet\s*score\b/i,
			/\bscorecard\b/i
		]
	},
	{
		id: "status-retention-form",
		outputName: "STATUS RETENTION FORM",
		shortcut: "SRF",
		patterns: [
			/\bsrf\b/i,
			/\bstatus\s*retention\b/i,
			/\bretention\s*form\b/i,
			/\bcet\s*retention\b/i
		]
	},
	{
		id: "ews-certificate",
		outputName: "EWS CERTIFICATE",
		shortcut: "EWS",
		patterns: [
			/\bews\b/i,
			/\beconomically\s*weaker\b/i,
			/\bews\s*certificate\b/i
		]
	},
	{
		id: "migration-certificate",
		outputName: "MIGRATION CERTIFICATE",
		shortcut: "MIG",
		patterns: [
			/\bmig\b/i,
			/\bmigration\b/i,
			/\bmigration\s*certificate\b/i
		]
	},
	{
		id: "medical-fitness",
		outputName: "MEDICAL FITNESS CERTIFICATE",
		shortcut: "MED",
		patterns: [
			/\bmed\b/i,
			/\bfitness\b/i,
			/\bmedical\s*fitness\b/i,
			/\bhealth\s*certificate\b/i
		]
	},
	{
		id: "attempt-certificate",
		outputName: "ATTEMPT CERTIFICATE",
		shortcut: "ATM",
		patterns: [
			/\batm\b/i,
			/\battempt\b/i,
			/\bprayatna\b/i
		]
	},
	{
		id: "birth-certificate",
		outputName: "BIRTH CERTIFICATE",
		shortcut: "BRT",
		patterns: [
			/\bbrt\b/i,
			/\bbirth\b/i,
			/\bdob\s*proof\b/i,
			/\bdob\b/i
		]
	},
	{
		id: "voter-id",
		outputName: "VOTER ID",
		shortcut: "VOT",
		patterns: [
			/\bvot\b/i,
			/\bvoter\b/i,
			/\belection\s*card\b/i,
			/\bepic\b/i
		]
	},
	{
		id: "driving-license",
		outputName: "DRIVING LICENSE",
		shortcut: "DL",
		patterns: [
			/\bdl\b/i,
			/\bdriving\s*licen[sc]e\b/i,
			/\blicen[sc]e\b/i
		]
	},
	{
		id: "11th-marksheet",
		outputName: "11TH MARKSHEET",
		shortcut: "11M",
		patterns: [/\b11m\b/i, /\b11(th)?\s*(mark|marksheet|mark-sheet)\b/i]
	},
	{
		id: "1st-year-marksheet",
		outputName: "1ST YEAR MARKSHEET",
		shortcut: "1YM",
		patterns: [
			/\b1ym\b/i,
			/\b1st\s*year\b/i,
			/\bfirst\s*year\s*mark/i,
			/\bfy\s*marksheet\b/i,
			/\bsem\s*1\b/i,
			/\bsem\s*2\b/i
		]
	},
	{
		id: "2nd-year-marksheet",
		outputName: "2ND YEAR MARKSHEET",
		shortcut: "2YM",
		patterns: [
			/\b2ym\b/i,
			/\b2nd\s*year\b/i,
			/\bsecond\s*year\s*mark/i,
			/\bsy\s*marksheet\b/i,
			/\bsem\s*3\b/i,
			/\bsem\s*4\b/i
		]
	},
	{
		id: "3rd-year-marksheet",
		outputName: "3RD YEAR MARKSHEET",
		shortcut: "3YM",
		patterns: [
			/\b3ym\b/i,
			/\b3rd\s*year\b/i,
			/\bthird\s*year\s*mark/i,
			/\bty\s*marksheet\b/i,
			/\bsem\s*5\b/i,
			/\bsem\s*6\b/i
		]
	},
	{
		id: "4th-year-marksheet",
		outputName: "4TH YEAR MARKSHEET",
		shortcut: "4YM",
		patterns: [
			/\b4ym\b/i,
			/\b4th\s*year\b/i,
			/\bfourth\s*year\s*mark/i,
			/\bfinal\s*year\s*marksheet\b/i
		]
	},
	{
		id: "passing-certificate",
		outputName: "PASSING CERTIFICATE",
		shortcut: "DPC",
		patterns: [
			/\bdpc\b/i,
			/\bdegree\s*passing\b/i,
			/\bdiploma\s*passing\b/i,
			/\bprovisional\s*certificate\b/i
		]
	},
	{
		id: "degree-certificate",
		outputName: "DEGREE CERTIFICATE",
		shortcut: "DEG",
		patterns: [
			/\bdeg\b/i,
			/\bdegree\b/i,
			/\bconvocation\b/i,
			/\bdiploma\s*certificate\b/i
		]
	},
	{
		id: "registration-certificate",
		outputName: "REGISTRATION CERTIFICATE",
		shortcut: "REG",
		patterns: [
			/\breg\b/i,
			/\bcouncil\s*registration\b/i,
			/\bmnc\s*registration\b/i,
			/\bnursing\s*registration\b/i
		]
	},
	{
		id: "internship-certificate",
		outputName: "INTERNSHIP CERTIFICATE",
		shortcut: "INT",
		patterns: [
			/\bint\b/i,
			/\binternship\b/i,
			/\bclinical\s*experience\b/i
		]
	},
	{
		id: "character-certificate",
		outputName: "CHARACTER CERTIFICATE",
		shortcut: "CHR",
		patterns: [
			/\bchr\b/i,
			/\bcharacter\b/i,
			/\bconduct\s*certificate\b/i
		]
	},
	{
		id: "gazette-certificate",
		outputName: "GAZETTE CERTIFICATE",
		shortcut: "GAZ",
		patterns: [
			/\bgaz\b/i,
			/\bgazette\b/i,
			/\bname\s*change\s*gazette\b/i,
			/\bmarriage\s*certificate\b/i
		]
	},
	{
		id: "minority-certificate",
		outputName: "MINORITY CERTIFICATE",
		shortcut: "MIN",
		patterns: [
			/\bmin\b/i,
			/\bminority\b/i,
			/\bminority\s*declaration\b/i
		]
	}
];
function z(e, t, n = null) {
	if (!e || !t) return;
	let r = e.toUpperCase().trim(), i = R.find((e) => e.shortcut && e.shortcut.toUpperCase() === r);
	if (i && (i.outputName = t.toUpperCase().trim(), n && Array.isArray(n))) for (let e of n) {
		let t = e.trim().toLowerCase();
		if (t.length >= 2) {
			let e = RegExp(`\\b${t.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i");
			i.patterns.some((t) => t.toString() === e.toString()) || i.patterns.unshift(e);
		}
	}
}
function B(e, t = null) {
	if (!e || typeof e != "string") return {
		docType: null,
		confidence: 0,
		matchedPattern: null
	};
	let n = e.replace(/[_\-\.]+/g, " ").trim().toLowerCase(), r = n.replace(/\s+/g, "");
	if (t) for (let [e, i] of Object.entries(t)) for (let t of i) {
		let i = t.toLowerCase().trim(), a = RegExp(`(^|[^a-z0-9])${i}([^a-z0-9]|$)`, "i");
		if (a.test(n) || r.length >= 2 && r.length <= 6 && (a.test(r) || r === i)) return {
			docType: e,
			confidence: 95,
			matchedPattern: t
		};
	}
	for (let e of R) for (let t of e.patterns) if (t.test(n) || r.length >= 2 && r.length <= 6 && t.test(r)) return {
		docType: e.outputName,
		confidence: 90,
		matchedPattern: t.toString()
	};
	return {
		docType: null,
		confidence: 0,
		matchedPattern: null
	};
}
function V(e) {
	if (!e) return "";
	let t = e.lastIndexOf(".");
	return t > 0 ? e.slice(t) : "";
}
function H(e) {
	return !e || typeof e != "string" ? "" : e.replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim();
}
function ee(e, t) {
	let n = B(e, t);
	return n && n.docType ? n.docType : L(e, t) || null;
}
function U(e, t = "preserve", n = null) {
	let r = e, i = t;
	return n !== null && (r = t, i = n), r ? i === "upper" ? r.toUpperCase() : i === "lower" ? r.toLowerCase() : i === "title" ? r.toLowerCase().replace(/(^|[\s\-_])\S/g, (e) => e.toUpperCase()) : r : "";
}
function W(e, t, n, r = "preserve") {
	let i = "", a = (e || "").trim().toUpperCase();
	if (w[a]) i = w[a];
	else {
		let t = ee(e, n);
		i = t ? w[t.toUpperCase()] || t : H(e);
	}
	let o = i;
	if (t && t.trim()) {
		let e = t.trim().replace(/[_\-]+/g, " ").replace(/\s+/g, " "), n = i.replace(/[_\-]+/g, " ").replace(/\s+/g, " ");
		if (n.toLowerCase() === e.toLowerCase()) o = i;
		else {
			let t = e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
			o = RegExp(`(^|\\s)${t}(\\s|$)`, "i").test(n) ? i : `${i} ${e}`;
		}
	}
	return U(o, r);
}
function G(e) {
	if (!e || !e.trim()) return "File name cannot be empty.";
	let t = e.trim();
	if (e.endsWith(".") || e.endsWith(" ") || t.endsWith(".")) return "File name cannot end with a period or space.";
	if (/[\x00-\x1f\\/:*?"<>|]/.test(e)) return "File name cannot contain \\ / : * ? \" < > | or control characters.";
	if (t === "." || t === "..") return "Invalid file name.";
	let n = t.toUpperCase().split(".")[0].trim();
	return [
		"CON",
		"PRN",
		"AUX",
		"NUL",
		"COM1",
		"COM2",
		"COM3",
		"COM4",
		"COM5",
		"COM6",
		"COM7",
		"COM8",
		"COM9",
		"LPT1",
		"LPT2",
		"LPT3",
		"LPT4",
		"LPT5",
		"LPT6",
		"LPT7",
		"LPT8",
		"LPT9"
	].includes(n) ? "This file name is reserved by Windows OS." : "";
}
function te(e, t, n, r = "") {
	let i = /* @__PURE__ */ new Map();
	if (n) for (let e of n) e && i.set(e.toLowerCase(), e);
	if (!i.has(e.toLowerCase())) return e;
	let a = V(e), o = H(e), s = o, c = 2, l = "", u = (r || "").trim();
	if (u) {
		let e = u.toLowerCase(), t = o.toLowerCase();
		if (t.endsWith(e)) {
			let n = t.lastIndexOf(e), r = o.slice(0, n).trim(), i = o.slice(n).trim();
			r && (s = r, l = ` ${i}`);
		}
	}
	let d = s.match(/^(.*?)\s+(\d+)$/);
	if (d) {
		let e = d[1].trim(), t = parseInt(d[2], 10), n = `${e}${l}${a}`.toLowerCase();
		i.has(n) && (s = e, c = t + 1);
	}
	let f = `${s} ${c}${l}${a}`;
	for (; i.has(f.toLowerCase());) c++, f = `${s} ${c}${l}${a}`;
	return f;
}
var ne = new class {
	constructor(e = 10) {
		this.history = [], this.maxHistory = e;
	}
	pushBatch(e, t) {
		t && t.length && (this.history.push({
			dir: e,
			dirName: e ? e.name : "",
			plan: [...t],
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		}), this.history.length > this.maxHistory && this.history.shift());
	}
	peek() {
		return this.history[this.history.length - 1] || null;
	}
	pop() {
		return this.history.pop() || null;
	}
	canUndo() {
		return this.history.length > 0;
	}
	clear() {
		this.history = [];
	}
}(), re = (e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function ie(e, t) {
	return e === e.toUpperCase() ? t.toUpperCase() : e === e.toLowerCase() ? t.toLowerCase() : e[0] === e[0].toUpperCase() ? t[0].toUpperCase() + t.slice(1).toLowerCase() : t;
}
function ae(e, t) {
	if (!e || typeof e != "string") return e;
	let n = e;
	for (let [e, r] of Object.entries(t || {})) {
		if (!e) continue;
		let t = RegExp(`(^|[^a-zA-Z0-9])(${re(e)})([^a-zA-Z0-9]|$)`, "gi");
		n = n.replace(t, (e, t, n, i) => t + ie(n, r) + i);
	}
	return n;
}
async function oe(e, t, n = null) {
	let r = [], i = [];
	try {
		let a = 0;
		for (let o of t) {
			let s = e && (e.nativePath || e.path) || "", c = o.nativePath || o.file && (o.file.path || o.file.nativePath) || (s ? `${s}/${o.old}` : null);
			if (c) {
				let e = o.studentName || o.file && o.file.studentName || "", s = o.rotation || o.file && o.file.rotation || 0, l = typeof window < "u" && window.location && window.location.search && window.location.search.includes("test_mode=1"), u = null;
				if (l) {
					let e = c.includes("/") ? c.substring(0, c.lastIndexOf("/")) : c.includes("\\") ? c.substring(0, c.lastIndexOf("\\")) : "", t = e ? `${e}/${o.next}` : o.next;
					u = {
						success: !0,
						name: o.next,
						path: t,
						newPath: t
					};
				} else {
					let t = 0;
					for (; t < 3 && (t++, u = await m(c, o.next, e, s), !(u && u.success));) {
						let e = (u?.error || "").toLowerCase();
						if ((e.includes("used by another process") || e.includes("access is denied") || e.includes("sharing violation") || e.includes("ebusy") || e.includes("eperm") || e.includes("os error 32") || e.includes("os error 5")) && t < 3) await new Promise((e) => setTimeout(e, 300));
						else break;
					}
				}
				if (!u || !u.success) {
					i.push({
						file: o,
						error: u?.error || `Failed to rename ${o.old} after retries`
					});
					continue;
				}
				let d = u.name || o.next;
				if (o.next = d, o.file) {
					let e = u.path || u.newPath;
					if (e) {
						o.file.path = e, o.file.nativePath = e;
						let t = typeof window < "u" && window.location?.origin && !window.location.origin.startsWith("file:") && !window.location.origin.includes("tauri") ? window.location.origin : "http://localhost:3000";
						o.file.url = `${t}/api/serve-file?path=${encodeURIComponent(e)}`;
					}
					if (o.file.name = d, o.file.targetName = d, o.file.isRenamed = !0, o.file.status = "renamed", o.file.rotation = 0, o.file._pdfBytes = null, o.file._blobUrl && typeof URL < "u" && URL.revokeObjectURL) {
						try {
							URL.revokeObjectURL(o.file._blobUrl);
						} catch {}
						o.file._blobUrl = null;
					}
				}
				r.push(o), a++, n && n(Math.round(a / t.length * 100), `Renamed ${a} of ${t.length} files...`);
				continue;
			}
			let l = o.old.toLowerCase() === o.next.toLowerCase() && o.old !== o.next;
			if (!l) {
				let t = o.next, n = await e.getFileHandle(t, { create: !1 }).catch(() => null);
				if (n) {
					let r = V(t), i = H(t).replace(/\s+\d+$/, ""), a = 1;
					for (t = `${i} ${a}${r}`, n = await e.getFileHandle(t, { create: !1 }).catch(() => null); n;) a++, t = `${i} ${a}${r}`, n = await e.getFileHandle(t, { create: !1 }).catch(() => null);
					o.next = t;
				}
			}
			let u = o.handle;
			u ||= await e.getFileHandle(o.old, { create: !1 }).catch(() => null);
			let d = !1;
			if (u && typeof u.move == "function") try {
				if (l) {
					let e = `__tmp_${Date.now()}_${o.next}`;
					await u.move(e), await u.move(o.next);
				} else await u.move(o.next);
				d = !0, r.push(o);
			} catch (e) {
				console.warn("sourceHandle.move() not supported on this handle, falling back to stream copy:", e), d = !1;
			}
			if (!d) {
				let t = await o.file.arrayBuffer(), n;
				if (l) {
					let r = `__tmp_${Date.now()}_${o.next}`, i = await (await e.getFileHandle(r, { create: !0 })).createWritable();
					await i.write(t), await i.close(), await e.removeEntry(o.old), n = await e.getFileHandle(o.next, { create: !0 });
					let a = await n.createWritable();
					await a.write(t), await a.close(), await e.removeEntry(r);
				} else {
					n = await e.getFileHandle(o.next, { create: !0 });
					let r = await n.createWritable();
					await r.write(t), await r.close(), await e.removeEntry(o.old);
				}
				r.push(o);
			}
			a++, n && n(Math.round(a / t.length * 100), `${a}/${t.length} files renamed`);
		}
		return r.failures = i, r;
	} catch (e) {
		throw e;
	}
}
async function se(e, t, n = null) {
	let r = [...t].reverse(), i = 0;
	for (let t of r) {
		let a = e && (e.nativePath || e.path) || "", o = t.file && (t.file.path || t.file.nativePath) || (a ? `${a}/${t.next}` : null) || (t.nativePath ? t.nativePath.replace(/[^\\\/]+$/, t.next) : null);
		if (o) {
			let e = typeof window < "u" && window.location && window.location.search && window.location.search.includes("test_mode=1"), s;
			if (e) {
				let e = o.includes("/") ? o.substring(0, o.lastIndexOf("/")) : o.includes("\\") ? o.substring(0, o.lastIndexOf("\\")) : "", n = e ? `${e}/${t.old}` : t.old;
				s = {
					success: !0,
					name: t.old,
					path: n,
					newPath: n
				};
			} else s = await m(o, t.old);
			if (s && s.success) {
				let e = s.path || t.nativePath || (a ? `${a}/${t.old}` : o.replace(/[^\\\/]+$/, t.old));
				if (t.file) {
					t.file.path = e, t.file.nativePath = e, t.file.name = t.old, t.file.targetName = t.old;
					let n = typeof window < "u" && window.location?.origin && !window.location.origin.startsWith("file:") && !window.location.origin.includes("tauri") ? window.location.origin : "http://localhost:3000";
					t.file.url = `${n}/api/serve-file?path=${encodeURIComponent(e)}`, t.file.isRenamed = !1, t.file.status = "pending";
				}
			}
			i++, n && n(Math.round(i / r.length * 100), `Undo: ${i}/${r.length}`);
			continue;
		}
		let s = t.old.toLowerCase() === t.next.toLowerCase() && t.old !== t.next, c = await e.getFileHandle(t.next, { create: !1 }).catch(() => null);
		if (c && typeof c.move == "function") {
			if (s) {
				let e = `__tmp_undo_${Date.now()}_${t.old}`;
				await c.move(e), await c.move(t.old);
			} else await c.move(t.old);
		} else if (c) {
			let n = await (await c.getFile()).arrayBuffer(), r = await (await e.getFileHandle(t.old, { create: !0 })).createWritable();
			await r.write(n), await r.close(), await e.removeEntry(t.next);
		}
		i++, n && n(Math.round(i / r.length * 100), `Undo: ${i}/${r.length}`);
	}
}
var ce = [
	{
		canonical: "AADHAAR CARD",
		code: "ADR",
		patterns: [
			/\bunique identification authority\b/i,
			/\buidai\b/i,
			/\baadhaar\b/i,
			/\badhar\b/i,
			/\bmera aadhaar\b/i,
			/\bidentification authority of india\b/i,
			/\b\d{4}\s\d{4}\s\d{4}\b/,
			/\bvid\s*:\s*\d{4}\b/i
		],
		primaryKeywords: [
			"aadhaar",
			"uidai",
			"unique identification",
			"आधार",
			"enrollment"
		],
		secondaryKeywords: [
			"male",
			"female",
			"dob",
			"year of birth",
			"father",
			"address"
		]
	},
	{
		canonical: "10TH MARKSHEET",
		code: "10M",
		patterns: [
			/\bsecondary school certificate\b/i,
			/\bs\.s\.c\b/i,
			/\bssc examination\b/i,
			/\bboard of secondary\b/i,
			/\b10th marksheet\b/i,
			/\bstd\.?\s*10\b/i,
			/\bstandard x\b/i,
			/\bmatriculation\b/i
		],
		primaryKeywords: [
			"secondary school",
			"s.s.c",
			"ssc",
			"xth",
			"10th",
			"matric"
		],
		secondaryKeywords: [
			"statement of marks",
			"candidate name",
			"seat no",
			"centre no",
			"pass"
		]
	},
	{
		canonical: "12TH MARKSHEET",
		code: "12M",
		patterns: [
			/\bhigher secondary certificate\b/i,
			/\bh\.s\.c\b/i,
			/\bhsc examination\b/i,
			/\bboard of higher secondary\b/i,
			/\b12th marksheet\b/i,
			/\bstd\.?\s*12\b/i,
			/\bstandard xii\b/i,
			/\bintermediate\b/i
		],
		primaryKeywords: [
			"higher secondary",
			"h.s.c",
			"hsc",
			"xiith",
			"12th",
			"science",
			"commerce",
			"arts"
		],
		secondaryKeywords: [
			"statement of marks",
			"candidate name",
			"seat no",
			"centre no",
			"stream",
			"pass"
		]
	},
	{
		canonical: "12TH LEAVING CERTIFICATE",
		code: "12LC",
		patterns: [
			/\bleaving certificate\b/i,
			/\btransfer certificate\b/i,
			/\bcollege leaving\b/i,
			/\bschool leaving\b/i,
			/\bconduct\s*:\s*good\b/i,
			/\bdate of leaving\b/i,
			/\bdate of birth\b/i
		],
		primaryKeywords: [
			"leaving certificate",
			"transfer certificate",
			"tc",
			"school leaving",
			"college leaving"
		],
		secondaryKeywords: [
			"date of birth",
			"conduct",
			"progress",
			"religion",
			"caste",
			"nationality"
		]
	},
	{
		canonical: "CASTE CERTIFICATE",
		code: "CST",
		patterns: [
			/\bcaste certificate\b/i,
			/\bform of caste\b/i,
			/\bbelong to\s+\w+\s+caste\b/i,
			/\bbackward class\b/i,
			/\bscheduled caste\b/i,
			/\bscheduled tribe\b/i,
			/\bother backward class\b/i,
			/\bobc\b/i,
			/\bvjnt\b/i,
			/\bnt-[a-d]\b/i,
			/\bsebc\b/i,
			/\bजात प्रमाणपत्र\b/i
		],
		primaryKeywords: [
			"caste certificate",
			"backward class",
			"sub divisional officer",
			"competent authority",
			"caste"
		],
		secondaryKeywords: [
			"ordinance",
			"constitution",
			"tahasildar",
			"deputy collector"
		]
	},
	{
		canonical: "VALIDITY CERTIFICATE",
		code: "VAL",
		patterns: [
			/\bcaste validity\b/i,
			/\bvalidity certificate\b/i,
			/\bscrutiny committee\b/i,
			/\bverification of caste\b/i,
			/\bvalidity of caste\b/i,
			/\bजात वैधता प्रमाणपत्र\b/i
		],
		primaryKeywords: [
			"validity certificate",
			"caste validity",
			"scrutiny committee",
			"caste certificate scrutiny"
		],
		secondaryKeywords: [
			"district caste",
			"certificate of validity",
			"verified"
		]
	},
	{
		canonical: "INCOME CERTIFICATE",
		code: "INC",
		patterns: [
			/\bincome certificate\b/i,
			/\bannual family income\b/i,
			/\bannual income\b/i,
			/\bउत्पन्नाचा दाखला\b/i,
			/\bउत्पन्न प्रमाणपत्र\b/i,
			/\bfinancial year\b/i
		],
		primaryKeywords: [
			"income certificate",
			"annual income",
			"tahsildar",
			"taluka executive magistrate"
		],
		secondaryKeywords: [
			"rupees",
			"lakhs",
			"financial year",
			"head of family"
		]
	},
	{
		canonical: "NATIONALITY AND DOMICILE CERTIFICATE",
		code: "DM",
		patterns: [
			/\bnationality\s*(and|&)\s*domicile\b/i,
			/\bdomicile\s*(and|&)\s*nationality\b/i,
			/\bage,?\s*nationality\s*(and|&)\s*domicile\b/i,
			/\bअधिवास\s*(आणि|व)\s*राष्ट्रीयत्व\b/i
		],
		primaryKeywords: [
			"nationality and domicile",
			"domicile and nationality",
			"age nationality and domicile",
			"dm",
			"domnat"
		],
		secondaryKeywords: [
			"executive magistrate",
			"tahsildar",
			"state of maharashtra",
			"ordinary resident"
		]
	},
	{
		canonical: "DOMICILE CERTIFICATE",
		code: "DOM",
		patterns: [
			/\bdomicile certificate\b/i,
			/\bage,?\s*nationality\s*(and|&)\s*domicile\b/i,
			/\bage and domicile\b/i,
			/\bresident of\s+state of maharashtra\b/i,
			/\bstate of maharashtra\b/i,
			/\bअधिवास प्रमाणपत्र\b/i
		],
		primaryKeywords: [
			"domicile",
			"age and nationality",
			"state of maharashtra",
			"ordinary resident"
		],
		secondaryKeywords: [
			"executive magistrate",
			"tahsildar",
			"mumbai",
			"pune",
			"nagpur",
			"district"
		]
	},
	{
		canonical: "NON CREAMY LAYER CERTIFICATE",
		code: "NCL",
		patterns: [
			/\bnon[-\s]creamy layer\b/i,
			/\bdoes not belong to the persons\/sections \(creamy layer\)\b/i,
			/\bcreamy layer\b/i
		],
		primaryKeywords: [
			"non creamy layer",
			"creamy layer",
			"other backward classes"
		],
		secondaryKeywords: [
			"annual income",
			"sub divisional officer",
			"valid upto"
		]
	},
	{
		canonical: "RATION CARD",
		code: "RAT",
		patterns: [
			/\bration card\b/i,
			/\bfood (and|&) civil supplies\b/i,
			/\bconsumer affairs\b/i,
			/\bcard no\b/i
		],
		primaryKeywords: [
			"ration card",
			"food civil supplies",
			"fair price"
		],
		secondaryKeywords: [
			"head of family",
			"gas connection",
			"bpl",
			"apl"
		]
	},
	{
		canonical: "BANK PASSBOOK",
		code: "BNK",
		patterns: [
			/\bpassbook\b/i,
			/\baccount (number|no)\b/i,
			/\bifsc\s*code\b/i,
			/\bbranch\b/i,
			/\bstate bank of india\b/i,
			/\bbank of maharashtra\b/i,
			/\bbank of baroda\b/i
		],
		primaryKeywords: [
			"passbook",
			"ifsc",
			"account number",
			"bank"
		],
		secondaryKeywords: [
			"savings",
			"branch",
			"micr",
			"cif"
		]
	},
	{
		canonical: "GAP CERTIFICATE",
		code: "GAP",
		patterns: [
			/\bgap certificate\b/i,
			/\baffidavit for gap\b/i,
			/\bgap in education\b/i,
			/\beducational gap\b/i
		],
		primaryKeywords: [
			"gap certificate",
			"affidavit",
			"educational gap"
		],
		secondaryKeywords: [
			"notary",
			"stamp paper",
			"solemnly affirm"
		]
	}
];
function le({ canonical: e, code: t = "", primaryKeywords: n = [], secondaryKeywords: r = [] }) {
	if (!e || typeof e != "string") return null;
	let i = e.trim().toUpperCase(), a = (t || "").trim().toUpperCase() || i.slice(0, 3);
	w[i] = i;
	let o = (e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), s = [RegExp(`\\b${o(i)}\\b`, "i")];
	a && a.length >= 2 && s.push(RegExp(`\\b${o(a)}\\b`, "i"));
	for (let e of n) e && e.trim().length >= 3 && s.push(RegExp(`\\b${o(e.trim())}\\b`, "i"));
	let c = [i.toLowerCase()];
	for (let e of n) if (e && typeof e == "string" && e.trim().length >= 3) {
		let t = e.trim().toLowerCase();
		c.includes(t) || c.push(t);
	}
	let l = [];
	for (let e of r) if (e && typeof e == "string" && e.trim().length >= 3) {
		let t = e.trim().toLowerCase();
		!c.includes(t) && !l.includes(t) && l.push(t);
	}
	let u = {
		canonical: i,
		code: a,
		patterns: s,
		primaryKeywords: c,
		secondaryKeywords: l
	}, d = ce.findIndex((e) => e.canonical === i);
	return d === -1 ? ce.push(u) : ce[d] = u, u;
}
function ue(e, t) {
	if (e === t) return 0;
	if (!e || !e.length) return (t || "").length;
	if (!t || !t.length) return e.length;
	let n = e.toLowerCase(), r = t.toLowerCase(), i = [];
	for (let e = 0; e <= n.length; e++) i[e] = [e];
	for (let e = 0; e <= r.length; e++) i[0][e] = e;
	for (let e = 1; e <= n.length; e++) for (let t = 1; t <= r.length; t++) {
		let a = n[e - 1] === r[t - 1] ? 0 : 1;
		i[e][t] = Math.min(i[e - 1][t] + 1, i[e][t - 1] + 1, i[e - 1][t - 1] + a);
	}
	return i[n.length][r.length];
}
function de(e, t) {
	if (!e && !t) return 1;
	if (!e || !t) return 0;
	let n = e.toLowerCase().trim(), r = t.toLowerCase().trim();
	if (n === r) return 1;
	let i = Math.max(n.length, r.length);
	if (i === 0) return 1;
	let a = ue(n, r);
	return Math.max(0, 1 - a / i);
}
function fe(e) {
	return !e || typeof e != "string" ? [] : e.replace(/\.[a-zA-Z0-9]+$/i, "").replace(/[^a-zA-Z0-9]+/g, " ").toLowerCase().split(/\s+/).filter((e) => e.length > 0);
}
var pe = [
	{
		id: "10",
		tags: [
			"10",
			"10th",
			"ssc",
			"tenth",
			"x",
			"dahavi",
			"dahawi"
		]
	},
	{
		id: "11",
		tags: [
			"11",
			"11th",
			"xi",
			"eleventh"
		]
	},
	{
		id: "12",
		tags: [
			"12",
			"12th",
			"hsc",
			"twelfth",
			"xii",
			"baravi",
			"barawi"
		]
	},
	{
		id: "1st",
		tags: [
			"1st",
			"first",
			"fy",
			"sem1",
			"sem-1"
		]
	},
	{
		id: "2nd",
		tags: [
			"2nd",
			"second",
			"sy",
			"sem2",
			"sem-2"
		]
	},
	{
		id: "3rd",
		tags: [
			"3rd",
			"third",
			"ty",
			"sem3",
			"sem-3"
		]
	},
	{
		id: "4th",
		tags: [
			"4th",
			"fourth",
			"sem4",
			"sem-4"
		]
	}
];
function me(e) {
	let t = (e || "").toLowerCase();
	for (let e of pe) if (e.tags.includes(t)) return e.id;
	return null;
}
function he(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		let e = me(n);
		e && t.add(e);
	}
	return t;
}
function ge(e, t) {
	if (t && t.size > 0) {
		for (let n of e) if (!t.has(n)) return !0;
	}
	return !1;
}
function _e(e) {
	if (!e || typeof e != "string") return "";
	let t = e.toLowerCase().trim();
	return t = t.replace(/(\.[a-zA-Z0-9]+)+$/i, ""), t = t.replace(/\bkc([aeiou])/gi, "k$1"), t = t.replace(/\bkn([aeiou])/gi, "n$1"), t = t.replace(/\bps([aeiou])/gi, "s$1"), t = t.replace(/w/gi, "v"), t = t.replace(/ph/gi, "f"), t = t.replace(/sh/gi, "s"), t = t.replace(/ee+/gi, "i"), t = t.replace(/oo+/gi, "u"), t = t.replace(/\b(sartificat|sartifiket|sartifakit|sartificet|certi|cert)\b/gi, "certificate"), t = t.replace(/\b(domisail|domicile|domicil)\b/gi, "domicile"), t = t.replace(/\b(incom|incm)\b/gi, "income"), t = t.replace(/\b(bonafaid|bonafied|bonfide|bona\s*fide)\b/gi, "bonafide"), t = t.replace(/\b(non\s*crimiler|non\s*criminal|noncreamy|non\s*creamy|ncl)\b/gi, "non creamy layer"), t = t.replace(/\b(markshit|markshet|marskheet|mark\s*sheet|scorecard|score\s*card)\b/gi, "marksheet"), t = t.replace(/\b(pasing|pass\s*cert)\b/gi, "passing"), t = t.replace(/\b(adhar|aadhar|aadhhar|adhaar|uid|uidai)\b/gi, "aadhaar"), t = t.replace(/\b(rasan|rashan)\b/gi, "ration"), t = t.replace(/\b(skool|clg|college)\b/gi, "school"), t = t.replace(/\b(lc|tc|leaving|transfer)\b/gi, "leaving certificate"), t = t.replace(/\b(foto|pic|image|photograph)\b/gi, "photo"), t = t.replace(/\b(signatur|signature|st\s*sign)\b/gi, "signature"), t = t.replace(/\b(validiti|validty)\b/gi, "validity"), t = t.replace(/\b(ssc|tenth)\b/gi, "10th"), t = t.replace(/\b(hsc|twelfth)\b/gi, "12th"), t.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function ve(e, t) {
	return !e || !t ? 0 : +(e.toLowerCase().trim() === t.toLowerCase().trim());
}
function ye(e, t = "", n = null, r = null) {
	if (!e || typeof e != "string") return {
		docType: null,
		canonical: null,
		code: null,
		confidence: 0,
		isConfident: !1,
		reason: "Empty filename"
	};
	let i = H(e).trim();
	if (!i) return {
		docType: null,
		canonical: null,
		code: null,
		confidence: 0,
		isConfident: !1,
		reason: "Empty basename"
	};
	let a = _e(i), o = ae(i, k), s = o.replace(/[_\-\.\+,\(\)\[\]]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase(), c = fe(o), l = fe(a), u = Array.from(/* @__PURE__ */ new Set([...c, ...l])), d = he(u);
	if (r) {
		let e = Array.isArray(r) ? r : Object.values(r);
		for (let t of e) {
			if (!t) continue;
			let e = (typeof t == "string" ? t : t.name || t.canonical || (Array.isArray(t) ? t[0] : "")).trim().toUpperCase();
			if (!e) continue;
			let n = (t.code || Array.isArray(t) && t[2] || "").trim().toUpperCase(), r = t.keywords || Array.isArray(t) && t[1] || [], c = Array.isArray(r) ? r : typeof r == "string" ? r.split(",").map((e) => e.trim()) : [];
			if (ge(d, he(fe(e)))) continue;
			if (n) {
				let t = RegExp(`(^|[^a-z0-9])${n}([^a-z0-9]|$)`, "i");
				if (t.test(o) || t.test(i) || t.test(a)) return {
					docType: e,
					canonical: w[e] || e,
					code: n,
					confidence: 95,
					isConfident: !0,
					reason: `Preset shortcode match (${n})`
				};
			}
			let l = e.toLowerCase(), u = _e(l);
			if (s === l || a === u || s.startsWith(l + " ") || s.endsWith(" " + l) || s.includes(" " + l + " ") || a.startsWith(u + " ") || a.endsWith(" " + u) || a.includes(" " + u + " ")) return {
				docType: e,
				canonical: w[e] || e,
				code: n || null,
				confidence: 100,
				isConfident: !0,
				reason: "Exact preset document match"
			};
			for (let t of c) {
				let r = t.toLowerCase().trim();
				if (!r) continue;
				let c = _e(r);
				if (!(F.has(r) || F.has(c))) {
					if (r.length <= 3) {
						let t = RegExp(`(^|[^a-z0-9])${r}([^a-z0-9]|$)`, "i");
						if (t.test(o) || t.test(i) || t.test(a)) return {
							docType: e,
							canonical: w[e] || e,
							code: n || null,
							confidence: 95,
							isConfident: !0,
							reason: `Preset keyword match (${r})`
						};
					} else {
						let t = r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), i = RegExp(`(^|[^a-z0-9])${t}([^a-z0-9]|$)`, "i"), o = !1;
						if (i.test(s) || i.test(a)) o = !0;
						else if (c && c.length >= 4 && !F.has(c)) {
							let e = c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
							RegExp(`(^|[^a-z0-9])${e}([^a-z0-9]|$)`, "i").test(a) && (o = !0);
						}
						if (o) return {
							docType: e,
							canonical: w[e] || e,
							code: n || null,
							confidence: 90,
							isConfident: !0,
							reason: `Preset keyword match (${r})`
						};
					}
				}
			}
		}
	}
	let f = B(o, n);
	f.docType || (f = B(a, n)), f.docType || (f = B(i, n));
	let p = L(o, n) || L(a, n) || L(i, n);
	if (f && f.docType) {
		let e = f.docType.toUpperCase(), n = w[e] || e, r = n.toUpperCase(), a = i.toUpperCase().replace(/\s+/g, " ").trim(), o = !1;
		if (t && typeof t == "string" && t.trim()) {
			let n = t.trim().toUpperCase().replace(/\s+/g, " ");
			(a === `${r} ${n}` || a === `${e} ${n}`) && (o = !0);
		}
		return o || a !== r && a !== e || (o = !0), {
			docType: e,
			canonical: n,
			code: null,
			confidence: o ? 100 : 95,
			isConfident: !0,
			reason: o ? "Exact match" : "Pattern match"
		};
	}
	if (p) {
		let e = p.toUpperCase(), n = w[e] || e, r = n.toUpperCase(), a = i.toUpperCase().replace(/\s+/g, " ").trim(), o = !1;
		if (t && typeof t == "string" && t.trim()) {
			let n = t.trim().toUpperCase().replace(/\s+/g, " ");
			(a === `${r} ${n}` || a === `${e} ${n}`) && (o = !0);
		}
		return o || a !== r && a !== e || (o = !0), {
			docType: e,
			canonical: n,
			code: null,
			confidence: o ? 100 : 90,
			isConfident: !0,
			reason: o ? "Exact match" : "Shortcut match"
		};
	}
	let m = [
		{
			type: "12TH LC",
			code: "12LC",
			patterns: [/\b12(th)?\s*(lc|tc|leaving|l)\b/i, /\b12l\b/i],
			tokens: [
				"12th lc",
				"12 lc",
				"12th tc",
				"12 tc",
				"12th leaving",
				"12 leaving",
				"12lc",
				"12l",
				"leaving certificate",
				"school leaving",
				"tc",
				"transfer certificate"
			],
			primary: [
				"lc",
				"tc",
				"leaving",
				"transfer",
				"12l",
				"12lc"
			],
			qualifier: [
				"12",
				"12th",
				"hsc"
			],
			standard: "12"
		},
		{
			type: "12TH MARKSHEET AND PASSING CERTIFICATE",
			code: "12MP",
			tokens: [
				"12mp",
				"12tmp",
				"12th passing marksheet",
				"12 marksheet passing",
				"12th marksheet and passing",
				"12th combined",
				"12th markshit and pasing"
			],
			standard: "12",
			minScore: 90
		},
		{
			type: "10TH MARKSHEET AND PASSING CERTIFICATE",
			code: "10MP",
			tokens: [
				"10mp",
				"10tmp",
				"10th passing marksheet",
				"10 marksheet passing",
				"10th marksheet and passing",
				"10th combined",
				"10th markshit and pasing"
			],
			standard: "10",
			minScore: 90
		},
		{
			type: "12TH MARKSHEET",
			code: "12M",
			patterns: [/\b12(th)?\s*(m|mark|marksheet|hsc)\b/i, /\bhsc\s*mark/i],
			tokens: [
				"12th marksheet",
				"hsc marksheet",
				"12 marksheet",
				"12th mark",
				"12m",
				"hsc",
				"12th markshit"
			],
			primary: [
				"marksheet",
				"markshet",
				"mark",
				"markshit"
			],
			qualifier: [
				"12",
				"12th",
				"hsc"
			],
			standard: "12"
		},
		{
			type: "10TH MARKSHEET",
			code: "10M",
			patterns: [/\b10(th)?\s*(m|mark|marksheet|ssc)\b/i, /\bssc\s*mark/i],
			tokens: [
				"10th marksheet",
				"ssc marksheet",
				"10 marksheet",
				"10th mark",
				"10m",
				"ssc",
				"10th markshit"
			],
			primary: [
				"marksheet",
				"markshet",
				"mark",
				"markshit"
			],
			qualifier: [
				"10",
				"10th",
				"ssc"
			],
			standard: "10"
		},
		{
			type: "12TH PASSING CERTIFICATE",
			code: "12P",
			tokens: [
				"12th passing",
				"hsc passing",
				"12p",
				"12th pass",
				"12th pasing",
				"hsc pasing"
			],
			primary: ["passing", "pasing"],
			qualifier: [
				"12",
				"12th",
				"hsc"
			],
			standard: "12"
		},
		{
			type: "10TH PASSING CERTIFICATE",
			code: "10P",
			tokens: [
				"10th passing",
				"ssc passing",
				"10p",
				"10th pass",
				"10th pasing",
				"ssc pasing"
			],
			primary: ["passing", "pasing"],
			qualifier: [
				"10",
				"10th",
				"ssc"
			],
			standard: "10"
		},
		{
			type: "10TH LC",
			code: "10LC",
			patterns: [/\b10(th)?\s*(lc|tc|leaving|l)\b/i, /\b10l\b/i],
			tokens: [
				"10th lc",
				"10 lc",
				"10th tc",
				"10 tc",
				"10th leaving",
				"10 leaving",
				"10lc",
				"10l"
			],
			primary: [
				"lc",
				"tc",
				"leaving",
				"transfer",
				"10l",
				"10lc"
			],
			qualifier: [
				"10",
				"10th",
				"ssc"
			],
			standard: "10"
		},
		{
			type: "AADHAAR CARD",
			code: "ADR",
			tokens: [
				"aadhaar",
				"adhar",
				"aadhar",
				"adr",
				"uid",
				"uidai",
				"adhaar",
				"adhar card",
				"aadhar card"
			],
			primary: [
				"aadhaar",
				"adhar",
				"aadhar",
				"adr"
			]
		},
		{
			type: "VALIDITY CERTIFICATE",
			code: "VAL",
			tokens: [
				"validity certificate",
				"caste validity",
				"validity",
				"val",
				"vld",
				"cvc",
				"tribe validity",
				"cast validity",
				"kast validity",
				"cast validiti",
				"caste validiti",
				"validiti"
			],
			primary: [
				"validity",
				"validiti",
				"val",
				"cvc"
			]
		},
		{
			type: "CASTE CERTIFICATE",
			code: "CST",
			patterns: [/\b(cst|cas|caste|kcast|kast)\b/i],
			tokens: [
				"caste certificate",
				"caste cert",
				"cst",
				"cas",
				"caste",
				"kcast",
				"kast",
				"sartificat"
			],
			primary: [
				"caste",
				"cst",
				"cas",
				"kcast",
				"kast"
			]
		},
		{
			type: "NATIONALITY AND DOMICILE CERTIFICATE",
			code: "DM",
			tokens: [
				"nationality and domicile",
				"nationality domicile",
				"nationality and domicile certificate",
				"domicile and nationality",
				"domicile nationality",
				"domnat",
				"natdom",
				"dn",
				"dm"
			],
			primary: [
				"nationality and domicile",
				"domicile and nationality",
				"dm",
				"domnat",
				"natdom"
			],
			minScore: 90
		},
		{
			type: "DOMICILE CERTIFICATE",
			code: "DOM",
			tokens: [
				"domicile",
				"dom",
				"residential certificate",
				"residence",
				"domisail",
				"domicil"
			],
			primary: [
				"domicile",
				"dom",
				"domisail"
			]
		},
		{
			type: "NATIONALITY CERTIFICATE",
			code: "NAT",
			tokens: [
				"nationality",
				"nat",
				"nationality proof"
			],
			primary: ["nationality", "nat"]
		},
		{
			type: "INCOME CERTIFICATE",
			code: "INC",
			patterns: [
				/\b(income|inc|incom)\b/i,
				/\bin\s*\(\d+\)/i,
				/\bin\./i,
				/\binc\b/i
			],
			tokens: [
				"income certificate",
				"income cert",
				"inc",
				"in",
				"tahsildar",
				"form 16",
				"incom"
			],
			primary: [
				"income",
				"inc",
				"incom"
			]
		},
		{
			type: "NON CREAMY LAYER CERTIFICATE",
			code: "NCL",
			tokens: [
				"non creamy",
				"creamy layer",
				"ncl",
				"noncreamy",
				"non criminal",
				"non crimiler"
			],
			primary: [
				"ncl",
				"non creamy",
				"creamy",
				"non crimiler"
			]
		},
		{
			type: "RATION CARD",
			code: "RAT",
			tokens: [
				"ration card",
				"ration",
				"rat",
				"rc"
			],
			primary: ["ration", "rat"]
		},
		{
			type: "PHOTO",
			code: "PIC",
			tokens: [
				"passport photo",
				"photo",
				"photograph",
				"pic",
				"image",
				"student photo",
				"foto"
			],
			primary: [
				"photo",
				"pic",
				"photograph",
				"foto"
			]
		},
		{
			type: "SIGNATURE",
			code: "SIG",
			tokens: [
				"signature",
				"sign",
				"signatur",
				"student sign"
			],
			primary: [
				"signature",
				"sign",
				"signatur"
			]
		},
		{
			type: "BANK PASSBOOK",
			code: "BNK",
			tokens: [
				"bank passbook",
				"passbook",
				"bank statement",
				"account",
				"passbook bank",
				"npci seeded",
				"bank pasbuk",
				"pasbuk"
			],
			primary: [
				"passbook",
				"bank",
				"pasbuk"
			]
		},
		{
			type: "PAN CARD",
			code: "PAN",
			tokens: [
				"pan card",
				"pancard",
				"pan",
				"permanent account number",
				"pan kard"
			],
			primary: ["pan", "pancard"]
		},
		{
			type: "GAP CERTIFICATE",
			code: "GAP",
			tokens: [
				"gap certificate",
				"gap affidavit",
				"gap cert",
				"affidavit for gap",
				"educational gap",
				"gap sartifiket"
			],
			primary: ["gap", "affidavit"]
		},
		{
			type: "BONAFIDE CERTIFICATE",
			code: "BON",
			tokens: [
				"bonafide certificate",
				"bonafide cert",
				"bonfide",
				"bnf",
				"bonafied",
				"bon",
				"bonafaid"
			],
			primary: [
				"bonafide",
				"bonfide",
				"bon",
				"bonafaid"
			]
		},
		{
			type: "SELF DECLARATION",
			code: "SDC",
			patterns: [
				/\bself\s*declaration\b/i,
				/\bsdc\b/i,
				/\bslf\b/i,
				/\bself\s*declarashan\b/i
			],
			tokens: [
				"self declaration",
				"undertaking",
				"declaration form",
				"sdc",
				"self declarashan"
			],
			primary: [
				"declaration",
				"undertaking",
				"self",
				"sdc"
			]
		},
		{
			type: "PARENT DECLARATION",
			code: "PDC",
			patterns: [/\bparent\s*(declaration|undertaking|form)\b/i, /\bpdc\b/i],
			tokens: [
				"parent declaration",
				"parent undertaking",
				"pdc"
			],
			primary: ["parent declaration", "pdc"]
		},
		{
			type: "ATTEMPT CERTIFICATE",
			code: "ATC",
			tokens: [
				"attempt certificate",
				"attempt",
				"atc",
				"atempt sartificat"
			],
			primary: [
				"attempt",
				"atc",
				"atempt"
			]
		},
		{
			type: "BIRTH CERTIFICATE",
			code: "BRT",
			tokens: [
				"birth certificate",
				"brt",
				"birth",
				"dob proof"
			],
			primary: ["birth", "brt"]
		},
		{
			type: "CAP ALLOTMENT LETTER",
			code: "CAP",
			tokens: [
				"allotment letter",
				"cap allotment",
				"merit list",
				"cap letter",
				"admission confirmation"
			],
			primary: ["allotment", "cap"]
		},
		{
			type: "FEE RECEIPT",
			code: "FEE",
			patterns: [/\b(fee|fees|tuition)\s*(receipt|reciept|risit|slip|challan|payment)\b/i, /\b(fee|fees)\b/i],
			tokens: [
				"fee receipt",
				"admission fee receipt",
				"tuition fee",
				"fee",
				"fee risit",
				"fees receipt"
			],
			primary: ["fee", "fees"],
			qualifier: [
				"receipt",
				"reciept",
				"risit",
				"slip",
				"payment"
			]
		},
		{
			type: "ATTENDANCE CERTIFICATE",
			code: "ATM",
			patterns: [/\b(atm|att|attendance)\b/i],
			tokens: [
				"attendance certificate",
				"college attendance",
				"attendance",
				"atm",
				"att"
			],
			primary: ["attendance", "atm"]
		},
		{
			type: "HOSTEL CERTIFICATE",
			code: "HST",
			tokens: [
				"hostel certificate",
				"rent agreement",
				"private hostel proof",
				"hostel"
			],
			primary: ["hostel"]
		},
		{
			type: "DEATH CERTIFICATE",
			code: "DTH",
			tokens: [
				"death certificate",
				"father death certificate",
				"death"
			],
			primary: ["death"]
		},
		{
			type: "NON HOSTEL DECLARATION",
			code: "NHC",
			tokens: [
				"non hostel declaration",
				"government hostel non allotment",
				"warden letter",
				"nhc"
			],
			primary: ["non hostel", "nhc"]
		},
		{
			type: "DISABILITY CERTIFICATE",
			code: "DIS",
			tokens: [
				"disability certificate",
				"pwd certificate",
				"udid",
				"dis",
				"pwd"
			],
			primary: [
				"disability",
				"dis",
				"pwd"
			]
		},
		{
			type: "APAAR ID",
			code: "APR",
			tokens: [
				"apaar id",
				"abc id",
				"academic bank of credits",
				"apaar",
				"apr"
			],
			primary: [
				"apaar",
				"apr",
				"abc"
			]
		},
		{
			type: "CET APPLICATION FORM",
			code: "CETAF",
			tokens: [
				"cet application form",
				"cet application confirmation",
				"cap registration form",
				"cetaf",
				"cet aplication form"
			],
			primary: [
				"cetaf",
				"cet application",
				"aplication"
			]
		},
		{
			type: "CET SCORE CARD",
			code: "CETSC",
			tokens: [
				"cet score card",
				"cet result",
				"scorecard",
				"neet score card",
				"cetsc",
				"cet score kard"
			],
			primary: [
				"cetsc",
				"score card",
				"scorecard"
			]
		},
		{
			type: "STATUS RETENTION FORM",
			code: "SRF",
			tokens: [
				"status retention form",
				"retention form",
				"cet retention",
				"srf"
			],
			primary: ["retention", "srf"]
		},
		{
			type: "EWS CERTIFICATE",
			code: "EWS",
			tokens: [
				"ews certificate",
				"economically weaker section",
				"ews"
			],
			primary: ["ews"]
		},
		{
			type: "MIGRATION CERTIFICATE",
			code: "MIG",
			tokens: [
				"migration certificate",
				"migration",
				"mig",
				"migrashan cert"
			],
			primary: [
				"migration",
				"mig",
				"migrashan"
			]
		},
		{
			type: "MEDICAL FITNESS CERTIFICATE",
			code: "MED",
			tokens: [
				"medical fitness certificate",
				"fitness certificate",
				"health certificate",
				"med",
				"medical fitnes"
			],
			primary: [
				"fitness",
				"medical",
				"med"
			]
		},
		{
			type: "VOTER ID",
			code: "VOT",
			tokens: [
				"voter id",
				"election card",
				"epic",
				"vot",
				"woter id",
				"woter"
			],
			primary: [
				"voter",
				"vot",
				"woter"
			]
		},
		{
			type: "DRIVING LICENSE",
			code: "DL",
			tokens: [
				"driving license",
				"dl",
				"licence",
				"license",
				"drivin lisence"
			],
			primary: [
				"driving",
				"license",
				"dl",
				"drivin"
			]
		},
		{
			type: "11TH MARKSHEET",
			code: "11M",
			tokens: [
				"11th marksheet",
				"11th mark",
				"11m"
			],
			primary: ["11th", "11m"]
		},
		{
			type: "1ST YEAR MARKSHEET",
			code: "1YM",
			tokens: [
				"1st year marksheet",
				"first year marksheet",
				"fy marksheet",
				"sem 1",
				"sem 2",
				"1ym",
				"1st year markshit",
				"fy markshit"
			],
			primary: [
				"1st year",
				"fy marksheet",
				"1ym"
			]
		},
		{
			type: "2ND YEAR MARKSHEET",
			code: "2YM",
			tokens: [
				"2nd year marksheet",
				"second year marksheet",
				"sy marksheet",
				"sem 3",
				"sem 4",
				"2ym",
				"2nd year markshit",
				"sy markshit"
			],
			primary: [
				"2nd year",
				"sy marksheet",
				"2ym"
			]
		},
		{
			type: "3RD YEAR MARKSHEET",
			code: "3YM",
			tokens: [
				"3rd year marksheet",
				"third year marksheet",
				"ty marksheet",
				"sem 5",
				"sem 6",
				"3ym",
				"3rd year markshit",
				"ty markshit"
			],
			primary: [
				"3rd year",
				"ty marksheet",
				"3ym"
			]
		},
		{
			type: "4TH YEAR MARKSHEET",
			code: "4YM",
			tokens: [
				"4th year marksheet",
				"fourth year marksheet",
				"final year marksheet",
				"4ym"
			],
			primary: ["4th year", "4ym"]
		},
		{
			type: "PASSING CERTIFICATE",
			code: "DPC",
			tokens: [
				"passing certificate",
				"degree passing",
				"diploma passing",
				"provisional certificate",
				"dpc"
			],
			primary: ["passing", "dpc"]
		},
		{
			type: "DEGREE CERTIFICATE",
			code: "DEG",
			tokens: [
				"degree certificate",
				"convocation certificate",
				"diploma certificate",
				"deg",
				"digree convocation"
			],
			primary: [
				"degree",
				"deg",
				"digree"
			]
		},
		{
			type: "REGISTRATION CERTIFICATE",
			code: "REG",
			tokens: [
				"registration certificate",
				"council registration",
				"mnc registration",
				"nursing registration",
				"reg"
			],
			primary: ["registration", "reg"]
		},
		{
			type: "INTERNSHIP CERTIFICATE",
			code: "INT",
			tokens: [
				"internship certificate",
				"internship completion",
				"clinical experience",
				"int"
			],
			primary: ["internship", "int"]
		},
		{
			type: "CHARACTER CERTIFICATE",
			code: "CHR",
			tokens: [
				"character certificate",
				"conduct certificate",
				"chr"
			],
			primary: ["character", "chr"]
		},
		{
			type: "GAZETTE CERTIFICATE",
			code: "GAZ",
			tokens: [
				"gazette certificate",
				"name change gazette",
				"marriage certificate",
				"gaz"
			],
			primary: ["gazette", "gaz"]
		},
		{
			type: "MINORITY CERTIFICATE",
			code: "MIN",
			tokens: [
				"minority certificate",
				"minority declaration",
				"minority proof",
				"min"
			],
			primary: ["minority", "min"]
		}
	];
	if (r) {
		let e = Array.isArray(r) ? r : Object.values(r);
		for (let t of e) {
			let e = (typeof t == "string" ? t : t.name || (Array.isArray(t) ? t[0] : "")).toUpperCase();
			if (!e) continue;
			let n = (t.code || Array.isArray(t) && t[2] || "").toUpperCase(), r = t.keywords || Array.isArray(t) && t[1] || [], i = (Array.isArray(r) ? r : typeof r == "string" ? r.split(",").map((e) => e.trim()) : []).filter((e) => {
				let t = String(e).toLowerCase().trim();
				return t && !F.has(t) && !P.has(t);
			}), a = m.find((t) => t.type === e || t.code && n && t.code.toUpperCase() === n);
			if (a) a.type = e, a.code = n, a.tokens = [e.toLowerCase(), ...i.map((e) => e.toLowerCase())];
			else {
				let t = fe(e), r = he(t), a = r.size > 0 ? Array.from(r)[0] : null;
				m.push({
					type: e,
					code: n,
					tokens: [e.toLowerCase(), ...i.map((e) => e.toLowerCase())],
					primary: t.filter((e) => ![
						"certificate",
						"card",
						"form",
						"letter",
						"doc"
					].includes(e)),
					standard: a
				});
			}
		}
	}
	let h = null, g = 0;
	for (let e of m) {
		if (ge(d, e.standard ? /* @__PURE__ */ new Set([e.standard]) : he(fe(e.type))) || e.type === "CASTE CERTIFICATE" && (/\b(validity|validiti|cvc|val)\b/i.test(s) || /\b(validity|validiti|cvc|val)\b/i.test(a) || u.some((e) => [
			"validity",
			"validiti",
			"cvc",
			"val"
		].includes(e)))) continue;
		let t = 0;
		if (e.patterns) {
			for (let n of e.patterns) if (n.test(s) || n.test(a)) {
				t = Math.max(t, 90);
				break;
			}
		}
		if (e.tokens) for (let n of e.tokens) {
			let e = n.toLowerCase().trim();
			if (!e) continue;
			let r = _e(e);
			if (e.length <= 3) {
				let n = RegExp(`(^|[^a-z0-9])${e}([^a-z0-9]|$)`, "i");
				if (n.test(s) || n.test(a)) {
					t = Math.max(t, 90);
					break;
				}
			} else if (s.includes(e) || a.includes(e) || a.includes(r)) {
				t = Math.max(t, 90);
				break;
			}
		}
		let n = fe(e.type);
		if (n.length > 0) {
			let e = 0, r = 0;
			for (let t of n) {
				let n = me(t);
				if (n) {
					d.has(n) && (e++, r += 1);
					continue;
				}
				if ([
					"and",
					"for",
					"the",
					"of"
				].includes(t)) {
					e++, r += 1;
					continue;
				}
				let i = 0;
				for (let e of u) {
					if (e === t) {
						i = 1;
						break;
					}
					let n = _e(e), r = _e(t);
					(n === r || e === r || n === t) && (i = Math.max(i, .95));
					let a = ve(e, t);
					a > i && (i = a);
					let o = de(e, t);
					o > i && (i = o);
				}
				i >= .8 && (e++, r += i);
			}
			if (e === n.length && n.length > 0) {
				let e = r / n.length, i = e >= .98 ? 95 : Math.round(e >= .85 ? 85 + (e - .85) * 50 : 80 + (e - .8) * 50);
				t = Math.max(t, i);
			} else e >= 1 && n.length <= 2 && ![
				"card",
				"certificate",
				"receipt",
				"form",
				"letter"
			].includes(n[0]) && u.some((e) => e === n[0] || ve(e, n[0]) >= .85 || _e(e) === n[0]) && (t = Math.max(t, 85));
		}
		if (e.primary && e.qualifier) {
			let n = e.primary.some((e) => u.some((t) => t === e || ve(t, e) >= .85 || _e(t) === e || de(t, e) >= .8)), r = e.qualifier.some((e) => {
				let t = RegExp(`(^|[^a-z0-9])${e}([^a-z0-9]|$)`, "i");
				return t.test(s) || t.test(a);
			});
			n && r ? t = Math.max(t, 90) : n && !r && !e.standard && (t = Math.max(t, 50));
		} else e.primary && e.primary.some((e) => u.some((t) => t === e || ve(t, e) >= .85 || _e(t) === e || de(t, e) >= .8)) && (t = Math.max(t, 85));
		t > g && (g = t, h = e);
	}
	if (t && t.trim() && g > 0 && t.trim().toLowerCase().split(/\s+/).filter((e) => e.length > 2).some((e) => s.includes(e) || a.includes(e)) && (g = Math.min(100, g + 5)), h && g >= 50) {
		let e = h.type.toUpperCase(), n = w[e] || e, r = n.toUpperCase(), a = i.toUpperCase().replace(/\s+/g, " ").trim(), o = !1;
		if (t && typeof t == "string" && t.trim()) {
			let n = t.trim().toUpperCase().replace(/\s+/g, " ");
			(a === `${r} ${n}` || a === `${e} ${n}`) && (o = !0);
		}
		o || a !== r && a !== e || (o = !0);
		let s = o ? 100 : g;
		return {
			docType: h.type,
			canonical: n,
			code: h.code || null,
			confidence: s,
			isConfident: s >= 80,
			reason: o ? "Exact match" : s >= 85 ? `Indian Phonetic match (${s}%)` : `Filename token match (${s}%)`
		};
	}
	return {
		docType: null,
		canonical: null,
		code: null,
		confidence: g,
		isConfident: !1,
		reason: "Below 50% threshold"
	};
}
function K(e) {
	return e ? String(e).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;") : "";
}
function be(e, t, n = "") {
	let r = H(e), i = H(t);
	if (r === i) return {
		oldHtml: K(r),
		newHtml: K(i),
		isIdentical: !0,
		changeType: "identical"
	};
	let a = r.toLowerCase() === i.toLowerCase(), o = (n || "").replace(/\.[a-zA-Z0-9]+$/i, "").trim(), s = r.split(/(\s+|[_\-]+)/), c = i.split(/(\s+|[_\-]+)/), l = new Set(r.toLowerCase().split(/[\s_\-]+/).filter(Boolean)), u = new Set(i.toLowerCase().split(/[\s_\-]+/).filter(Boolean)), d = new Set(o ? o.toLowerCase().split(/[\s_\-]+/).filter(Boolean) : []), f = s.map((e) => {
		if (!e.trim() || /^[_\-]+$/.test(e)) return K(e);
		let t = e.toLowerCase();
		return u.has(t) ? `<span class="text-secondary">${K(e)}</span>` : `<span class="diff-del">${K(e)}</span>`;
	}), p = [], m = o.toLowerCase(), h = i;
	if (o && h.toLowerCase().includes(m)) {
		let e = h.toLowerCase().indexOf(m), t = h.slice(0, e), n = h.slice(e, e + m.length), r = h.slice(e + m.length), i = (e) => e.split(/(\s+|[_\-]+)/).map((e) => {
			if (!e.trim() || /^[_\-]+$/.test(e)) return K(e);
			let t = e.toLowerCase();
			return l.has(t) ? `<span class="text-on-surface font-semibold">${K(e)}</span>` : `<span class="diff-add">${K(e)}</span>`;
		}).join("");
		p.push(i(t)), p.push(`<span class="diff-student">${K(n)}</span>`), p.push(i(r));
	} else p = c.map((e) => {
		if (!e.trim() || /^[_\-]+$/.test(e)) return K(e);
		let t = e.toLowerCase();
		return d.has(t) ? `<span class="diff-student">${K(e)}</span>` : l.has(t) ? `<span class="text-on-surface font-semibold">${K(e)}</span>` : `<span class="diff-add">${K(e)}</span>`;
	});
	let g = "rename";
	return a ? g = "casing" : o && i.toLowerCase().includes(m) && !r.toLowerCase().includes(m) && (g = "student"), {
		oldHtml: f.join(""),
		newHtml: p.join(""),
		isIdentical: !1,
		changeType: g
	};
}
function xe(e, t, n = {}) {
	let { order: r = "doc_student", separator: i = " ", includeStudent: a = !0, casing: o = "upper", prefix: s = "" } = n, c = (e || "").trim(), l = (t || "").trim(), u = "";
	if (!a || !l) u = U(c, o);
	else {
		let e = c.replace(/[_\-]+/g, " ").replace(/\s+/g, " "), t = l.replace(/[_\-]+/g, " ").replace(/\s+/g, " ").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		if (RegExp(`(^|\\s)${t}(\\s|$)`, "i").test(e)) u = U(c, o);
		else {
			let e = [];
			e = r === "student_doc" ? [l, c] : [c, l], u = U(e.filter(Boolean).join(i), o);
		}
	}
	return s && typeof s == "string" && (u.startsWith(s) || (u = `${s}${u}`)), u;
}
function Se(e) {
	if (!e) return "";
	let t = H(e);
	return t = t.replace(/WhatsApp\s*Image\s*\d{4}[-_]\d{2}[-_]\d{2}\s*(at\s*[\d\.]+)?/gi, ""), t = t.replace(/(IMG|VID|DOC)[-_]\d{8}[-_]\d{4,6}/gi, ""), t = t.replace(/\bSCAN\s*\(\d+\)/gi, ""), t = t.replace(/\bSCAN[-_]?\d+/gi, ""), t = t.replace(/\(\s*\)/g, ""), t = t.replace(/[_\-]+/g, " "), t = t.replace(/\s+/g, " ").trim(), t;
}
function Ce(e) {
	if (!e) return "";
	let t = H(e);
	return t = t.replace(/[^a-zA-Z0-9\s\-_]/g, " "), t = t.replace(/\s+/g, " ").trim(), t;
}
function we(e, t, n = "") {
	if (!e || !t) return {
		errorPercent: 0,
		isShortName: !1
	};
	let r = H(e).trim(), i = H(t).trim(), a = (n || "").trim();
	if (a) {
		let e = a.toLowerCase();
		if (!r.toLowerCase().includes(e)) {
			let e = a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
			i = i.replace(RegExp(`\\s*${e}\\s*`, "i"), " ").trim();
		}
	}
	i = i.replace(/^\d{2}[_\-]/, "").trim();
	let o = r.toLowerCase().replace(/(\d+)\s+(th|st|nd|rd)\b/gi, "$1$2").replace(/\bmark\s+sheet\b/gi, "marksheet").replace(/[\s_\-]+/g, " ").trim(), s = i.toLowerCase().replace(/(\d+)\s+(th|st|nd|rd)\b/gi, "$1$2").replace(/\bmark\s+sheet\b/gi, "marksheet").replace(/[\s_\-]+/g, " ").trim();
	if (!o || !s || o === s) return {
		errorPercent: 0,
		isShortName: !1
	};
	let c = o.split(/\s+/).filter(Boolean), l = new Set(s.split(/\s+/).filter(Boolean));
	if (c.length > 0 && c.every((e) => l.has(e))) return {
		errorPercent: 0,
		isShortName: !0
	};
	let u = ue(o, s), d = Math.max(o.length, s.length);
	if (d === 0) return {
		errorPercent: 0,
		isShortName: !1
	};
	let f = Math.round(u / d * 100);
	return {
		errorPercent: Math.min(100, Math.max(0, f)),
		isShortName: !1
	};
}
function Te(e) {
	let t = /* @__PURE__ */ new Map();
	if (!Array.isArray(e) || e.length === 0) return t;
	e.forEach((e) => {
		let n = e.id || e.name;
		t.set(n, {
			status: null,
			isMaster: !1,
			reason: ""
		});
	});
	let n = (e, t) => {
		let n = e.findIndex((e) => {
			let n = t(e);
			return !/[\s_\-]+(\d+|\(\d+\))(?=\s|$)/i.test(n);
		});
		return n >= 0 ? n : 0;
	}, r = /* @__PURE__ */ new Map();
	e.forEach((e) => {
		let t = Number(e.size) || 0, n = (e.ext || V(e.name) || "").toLowerCase();
		if (t > 0 && n) {
			let i = `${t}_${n}`;
			r.has(i) || r.set(i, []), r.get(i).push(e);
		}
	}), r.forEach((e) => {
		if (e.length >= 2) {
			let r = n(e, (e) => H(e.targetName || e.name || ""));
			e.forEach((e, n) => {
				let i = e.id || e.name;
				if (n === r) {
					let e = t.get(i);
					e && (e.isMaster = !0);
				} else {
					let e = t.get(i);
					e && e.status === "confirmed" || t.set(i, {
						status: "probable",
						isMaster: !1,
						reason: "Same file size & extension"
					});
				}
			});
		}
	});
	let i = /* @__PURE__ */ new Map();
	e.forEach((e) => {
		e.sha256 && (i.has(e.sha256) || i.set(e.sha256, []), i.get(e.sha256).push(e));
	}), i.forEach((e) => {
		if (e.length >= 2) {
			let r = n(e, (e) => H(e.targetName || e.name || ""));
			e.forEach((e, n) => {
				let i = e.id || e.name;
				if (n === r) {
					let e = t.get(i);
					e && (e.isMaster = !0, e.status = null);
				} else t.set(i, {
					status: "confirmed",
					isMaster: !1,
					reason: "Identical SHA-256 content hash"
				});
			});
		}
	});
	let a = /* @__PURE__ */ new Map();
	return e.forEach((e) => {
		if (!(e.isMatched === !0 || e.status === "matched" || e.status === "ready" || e.smartConfidence !== void 0 && e.smartConfidence >= 50)) return;
		let t = H(e.targetName || e.name || ""), n = t.toLowerCase().replace(/[\s_\-]+(\d+|\(\d+\))(?=\s|$)/gi, "").replace(/[\s_\-]+/g, " ").trim(), r = `${n}|${(e.ext || V(e.name) || "").toLowerCase()}`;
		n.length >= 1 && (a.has(r) || a.set(r, []), a.get(r).push({
			file: e,
			originalName: t
		}));
	}), a.forEach((e) => {
		if (e.length >= 2) {
			let r = e.some((e) => /[\s_\-]+(\d+|\(\d+\))(?=\s|$)/i.test(e.originalName)), i = e.some((t, n) => e.some((e, r) => n !== r && t.file.size > 0 && t.file.size === e.file.size));
			if (r || i) {
				let r = n(e, (e) => e.originalName);
				e.forEach((e, n) => {
					let i = e.file.id || e.file.name;
					if (n === r) {
						let e = t.get(i);
						e && (e.isMaster = !0, e.status = null);
					} else t.set(i, {
						status: "confirmed",
						isMaster: !1,
						reason: "Canonical base document collision"
					});
				});
			}
		}
	}), t;
}
// src/core/constants.js
var Ee = {
	marskheet: "marksheet",
	markshet: "marksheet",
	markshit: "marksheet",
	pasing: "passing",
	pasingg: "passing",
	aadhhar: "aadhaar",
	adhar: "aadhaar",
	aadhar: "aadhaar",
	bonafied: "bonafide",
	bonafidee: "bonafide",
	domocile: "domicile",
	pasbook: "passbook",
	pasbok: "passbook",
	incom: "income",
	incme: "income",
	certifcte: "certificate",
	certifcate: "certificate",
	certificte: "certificate",
	certficate: "certificate",
	certifitcate: "certificate",
	atempt: "attempt",
	attmpt: "attempt",
	phot: "photo"
}, De = [
	{
		id: "12th-marksheet-passing-link",
		part1: "12TH MARKSHEET",
		part2: "12TH PASSING CERTIFICATE",
		combined: "12TH MARKSHEET AND PASSING",
		type: "combined"
	},
	{
		id: "10th-marksheet-passing-link",
		part1: "10TH MARKSHEET",
		part2: "10TH PASSING CERTIFICATE",
		combined: "10TH MARKSHEET AND PASSING",
		type: "combined"
	},
	{
		id: "domicile-nationality-link",
		part1: "DOMICILE CERTIFICATE",
		part2: "NATIONALITY CERTIFICATE",
		combined: "DOMICILE AND NATIONALITY CERTIFICATE",
		type: "combined"
	},
	{
		id: "lc-tc-alias",
		part1: "12TH LC",
		part2: "12TH TC",
		combined: "12TH LC",
		type: "alias"
	}
], Oe = "2026.11.passing_canonical_v2", ke = {
	"MAHA DBT FORM": [
		["AADHAAR CARD", ["aadhaar card"]],
		["PHOTO", ["photo"]],
		["10TH MARKSHEET", ["10th marksheet"]],
		["10TH PASSING CERTIFICATE", ["10th passing certificate", "10th passing"]],
		["12TH MARKSHEET", ["12th marksheet"]],
		["12TH PASSING CERTIFICATE", ["12th passing certificate", "12th passing"]],
		["12TH LC", ["12th lc"]],
		["CASTE CERTIFICATE", ["caste certificate"]],
		["VALIDITY CERTIFICATE", ["validity certificate"]],
		["INCOME CERTIFICATE", ["income certificate"]],
		["NATIONALITY CERTIFICATE", ["nationality certificate"]],
		["DOMICILE CERTIFICATE", ["domicile certificate"]],
		["PASSBOOK BANK", ["passbook bank", "bank passbook"]]
	],
	"MH CET FORM": [
		["PHOTO", ["photo"]],
		["AADHAAR CARD", ["aadhaar card"]],
		["10TH MARKSHEET", ["10th marksheet"]],
		["10TH PASSING CERTIFICATE", ["10th passing certificate", "10th passing"]],
		["12TH MARKSHEET", ["12th marksheet"]],
		["12TH PASSING CERTIFICATE", ["12th passing certificate", "12th passing"]],
		["12TH LC", ["12th lc"]],
		["CASTE CERTIFICATE", ["caste certificate"]],
		["VALIDITY CERTIFICATE", ["validity certificate"]],
		["DOMICILE CERTIFICATE", ["domicile certificate"]],
		["NATIONALITY CERTIFICATE", ["nationality certificate"]],
		["INCOME CERTIFICATE", ["income certificate"]],
		["ATTEMPT CERTIFICATE", ["attempt certificate"]]
	],
	"SWAYAM FORM": [
		["PHOTO", ["photo"]],
		["AADHAAR CARD", ["aadhaar card"]],
		["10TH MARKSHEET", ["10th marksheet"]],
		["12TH MARKSHEET", ["12th marksheet"]],
		["12TH LC", ["12th lc"]],
		["CASTE CERTIFICATE", ["caste certificate"]],
		["DOMICILE CERTIFICATE", ["domicile certificate"]],
		["SELF DECLARATION", ["self declaration"]],
		["PARENT DECLARATION", ["parent declaration"]],
		["PASSBOOK BANK", ["passbook bank", "bank passbook"]],
		["BONAFIDE CERTIFICATE", ["bonafide certificate"]]
	]
}, Ae = {
	"MAHA DBT FORM": [
		"AADHAAR CARD",
		"PHOTO",
		"10TH MARKSHEET",
		"10TH PASSING CERTIFICATE",
		"12TH MARKSHEET",
		"12TH PASSING CERTIFICATE",
		"12TH LC",
		"CASTE CERTIFICATE",
		"VALIDITY CERTIFICATE",
		"INCOME CERTIFICATE",
		"NATIONALITY CERTIFICATE",
		"DOMICILE CERTIFICATE",
		"PASSBOOK BANK"
	],
	"MH CET FORM": [
		"PHOTO",
		"AADHAAR CARD",
		"10TH MARKSHEET",
		"10TH PASSING CERTIFICATE",
		"12TH MARKSHEET",
		"12TH PASSING CERTIFICATE",
		"12TH LC",
		"CASTE CERTIFICATE",
		"VALIDITY CERTIFICATE",
		"DOMICILE CERTIFICATE",
		"NATIONALITY CERTIFICATE",
		"INCOME CERTIFICATE",
		"ATTEMPT CERTIFICATE"
	],
	"SWAYAM / DEEN DAYAL SCHEME": [
		"PHOTO",
		"AADHAAR CARD",
		"10TH MARKSHEET",
		"11TH MARKSHEET",
		"12TH MARKSHEET",
		"12TH LC",
		"CASTE CERTIFICATE",
		"VALIDITY CERTIFICATE",
		"DOMICILE CERTIFICATE",
		"SELF DECLARATION",
		"PARENT DECLARATION",
		"PASSBOOK BANK",
		"BONAFIDE CERTIFICATE"
	]
}, je = {
	name: "BulkStudentRenamerSettingsDB",
	version: 1,
	store: "settings",
	key: "current"
}, Me = [
	{
		id: "aadhaar-card",
		displayName: "Aadhaar Card",
		primaryShortcut: "ADR",
		alternateKeywords: [],
		outputName: "AADHAAR CARD"
	},
	{
		id: "pan-card",
		displayName: "PAN Card",
		primaryShortcut: "PAN",
		alternateKeywords: [],
		outputName: "PAN CARD"
	},
	{
		id: "photo",
		displayName: "Student Photo",
		primaryShortcut: "PIC",
		alternateKeywords: [],
		outputName: "PHOTO"
	},
	{
		id: "10th-marksheet",
		displayName: "10th Marksheet",
		primaryShortcut: "10M",
		alternateKeywords: [],
		outputName: "10TH MARKSHEET"
	},
	{
		id: "10th-passing",
		displayName: "10th Passing Certificate",
		primaryShortcut: "10P",
		alternateKeywords: [],
		outputName: "10TH PASSING CERTIFICATE"
	},
	{
		id: "11th-marksheet",
		displayName: "11th Marksheet",
		primaryShortcut: "11M",
		alternateKeywords: [],
		outputName: "11TH MARKSHEET"
	},
	{
		id: "11th-passing",
		displayName: "11th Passing Certificate",
		primaryShortcut: "11P",
		alternateKeywords: [],
		outputName: "11TH PASSING CERTIFICATE"
	},
	{
		id: "10th-lc",
		displayName: "10th Leaving Certificate (LC)",
		primaryShortcut: "10LC",
		alternateKeywords: [],
		outputName: "10TH LC"
	},
	{
		id: "10th-marksheet-passing-combined",
		displayName: "10th Marksheet and Passing Combined",
		primaryShortcut: "10MP",
		alternateKeywords: [],
		outputName: "10TH MARKSHEET AND PASSING"
	},
	{
		id: "apaar-id",
		displayName: "APAAR ID / ABC ID",
		primaryShortcut: "APAAR",
		alternateKeywords: [],
		outputName: "APAAR ID"
	},
	{
		id: "degree-certificate",
		displayName: "Degree Certificate",
		primaryShortcut: "DEG",
		alternateKeywords: [],
		outputName: "DEGREE CERTIFICATE"
	},
	{
		id: "registration-certificate",
		displayName: "Registration Certificate (Nursing/Council)",
		primaryShortcut: "REG",
		alternateKeywords: [],
		outputName: "REGISTRATION CERTIFICATE"
	},
	{
		id: "ration-card",
		displayName: "Ration Card",
		primaryShortcut: "RAT",
		alternateKeywords: [],
		outputName: "RATION CARD"
	},
	{
		id: "12th-marksheet",
		displayName: "12th Marksheet",
		primaryShortcut: "12M",
		alternateKeywords: [],
		outputName: "12TH MARKSHEET"
	},
	{
		id: "12th-passing",
		displayName: "12th Passing Certificate",
		primaryShortcut: "12P",
		alternateKeywords: [],
		outputName: "12TH PASSING CERTIFICATE"
	},
	{
		id: "12th-lc",
		displayName: "12th Leaving Certificate (LC)",
		primaryShortcut: "12LC",
		alternateKeywords: [],
		outputName: "12TH LC"
	},
	{
		id: "12th-marksheet-passing-combined",
		displayName: "12th Marksheet & Passing Combined",
		primaryShortcut: "12MP",
		alternateKeywords: [],
		outputName: "12TH MARKSHEET AND PASSING"
	},
	{
		id: "caste-certificate",
		displayName: "Caste Certificate",
		primaryShortcut: "CST",
		alternateKeywords: ["CAST"],
		outputName: "CASTE CERTIFICATE"
	},
	{
		id: "validity-certificate",
		displayName: "Caste Validity Certificate",
		primaryShortcut: "VLD",
		alternateKeywords: [],
		outputName: "VALIDITY CERTIFICATE"
	},
	{
		id: "domicile-certificate",
		displayName: "Domicile Certificate",
		primaryShortcut: "DOM",
		alternateKeywords: ["DOMI"],
		outputName: "DOMICILE CERTIFICATE"
	},
	{
		id: "nationality-certificate",
		displayName: "Nationality Certificate",
		primaryShortcut: "NAT",
		alternateKeywords: ["NATI"],
		outputName: "NATIONALITY CERTIFICATE"
	},
	{
		id: "income-certificate",
		displayName: "Income Certificate",
		primaryShortcut: "INC",
		alternateKeywords: ["INCO"],
		outputName: "INCOME CERTIFICATE"
	},
	{
		id: "bank-passbook",
		displayName: "Bank Passbook",
		primaryShortcut: "BNK",
		alternateKeywords: ["PASS"],
		outputName: "PASSBOOK BANK"
	},
	{
		id: "attempt-certificate",
		displayName: "Attempt Certificate",
		primaryShortcut: "ATM",
		alternateKeywords: [],
		outputName: "ATTEMPT CERTIFICATE"
	},
	{
		id: "birth-certificate",
		displayName: "Birth Certificate",
		primaryShortcut: "BRT",
		alternateKeywords: ["BIR"],
		outputName: "BIRTH CERTIFICATE"
	},
	{
		id: "bonafide-certificate",
		displayName: "Bonafide Certificate",
		primaryShortcut: "BNF",
		alternateKeywords: ["BONA"],
		outputName: "BONAFIDE CERTIFICATE"
	},
	{
		id: "gap-certificate",
		displayName: "Gap Certificate",
		primaryShortcut: "GAP",
		alternateKeywords: [],
		outputName: "GAP CERTIFICATE"
	},
	{
		id: "self-declaration",
		displayName: "Self Declaration",
		primaryShortcut: "SLF",
		alternateKeywords: ["SELF"],
		outputName: "SELF DECLARATION"
	},
	{
		id: "parent-declaration",
		displayName: "Parent Declaration",
		primaryShortcut: "PAR",
		alternateKeywords: ["PART"],
		outputName: "PARENT DECLARATION"
	},
	{
		id: "cap-allotment",
		displayName: "CAP Allotment Letter",
		primaryShortcut: "CAP",
		alternateKeywords: [],
		outputName: "CAP ALLOTMENT LETTER"
	}
];
function Ne(e = Me) {
	let t = {};
	for (let n of e) t[n.outputName] = [n.primaryShortcut.toLowerCase(), ...(n.alternateKeywords || []).map((e) => e.toLowerCase())];
	return t;
}
// src/libraries/checklist-library.js
function Pe(e) {
	return Object.fromEntries(Object.entries(e).map(([e, t]) => [e, t.map((e) => Array.isArray(e) ? {
		name: e[0],
		keywords: e[1],
		short: e[0].replace(/ CERTIFICATE| MARK SHEET| MARKSHEET/g, "").slice(0, 18)
	} : e)]));
}
// src/services/storage-service.js
var Fe = "v3_exact_single", Ie = Ne(), Le = {}, Re = (e, t) => {
	try {
		if (typeof localStorage < "u" && localStorage.getItem) {
			let t = localStorage.getItem(e);
			if (t) return JSON.parse(t);
		}
	} catch {}
	return Le[e] === void 0 ? t : Le[e];
}, ze = (e, t) => {
	try {
		typeof localStorage < "u" && localStorage.setItem && localStorage.setItem(e, JSON.stringify(t));
	} catch {}
	Le[e] = t;
}, Be = (e) => {
	let t = {};
	Object.entries(e || {}).forEach(([e, n]) => {
		let r = /^12\s*LC$/i.test(e) || e === "12TH LEAVING CERTIFICATE" ? "12TH LC" : e;
		t[r] = [...t[r] || [], ...Array.isArray(n) ? n : []].filter((e, t, n) => n.indexOf(e) === t);
	});
	let n = {};
	return Object.entries(t).forEach(([e, r]) => {
		e !== "12TH MARKSHEET AND PASSING" && (n[e] = r, e === "12TH PASSING CERTIFICATE" && t["12TH MARKSHEET AND PASSING"] && (n["12TH MARKSHEET AND PASSING"] = t["12TH MARKSHEET AND PASSING"]));
	}), n;
}, Ve = (e) => {
	let t = e.name === "12TH LEAVING CERTIFICATE" ? "12TH LC" : e.name;
	return {
		...e,
		name: t,
		keywords: [...new Set(e.keywords || [])],
		short: e.short || t.slice(0, 18)
	};
}, He = (e) => {
	let t = e.filter((e) => e.name === "12TH MARKSHEET AND PASSING");
	if (!t.length) return e;
	let n = e.filter((e) => e.name !== "12TH MARKSHEET AND PASSING"), r = n.findIndex((e) => e.name === "12TH PASSING CERTIFICATE");
	return n.splice(r < 0 ? n.length : r + 1, 0, ...t), n;
}, Ue = (e) => {
	let t = Pe(ke), n = e || {}, r = {};
	return Object.keys(t).forEach((e) => {
		let i = Array.isArray(n[e]) ? n[e].map(Ve) : [], a = new Map(i.map((e) => [e.name.toUpperCase(), e]));
		t[e].forEach((e) => {
			let t = Ve(e);
			a.has(t.name.toUpperCase()) || i.push(t);
		}), r[e] = He(i);
	}), Object.entries(n).forEach(([e, t]) => {
		r[e] || (r[e] = He(t.map(Ve)));
	}), r;
};
function We() {
	let e = localStorage.getItem("dictVersion"), t, n;
	e === Fe ? (t = Be(Re("renameSettings", Ie)), n = Re("renameProfiles", { Default: Ie })) : (t = Ie, n = { Default: Ie }, ze("renameSettings", t), ze("renameProfiles", n), localStorage.setItem("dictVersion", Fe));
	let r = localStorage.getItem("checklistVersion"), i;
	r === "2026.11.passing_canonical_v2" ? i = Ue(Re("checklists", null)) : (i = Pe(ke), ze("checklists", i), localStorage.setItem("checklistVersion", Oe));
	let a = {
		...Ee,
		...Re("spellingCorrections", {}) || {}
	}, o = Re("linkedRules", De);
	return {
		groups: t,
		checklists: i,
		spelling: a,
		profiles: n,
		linkedRules: o,
		style: localStorage.getItem("nameStyle") || "preserve",
		active: Object.keys(n)[0] || "Default"
	};
}
function Ge() {
	return new Promise((e, t) => {
		if (!("indexedDB" in window)) return t(/* @__PURE__ */ Error("IndexedDB unavailable"));
		let n = indexedDB.open(je.name, je.version);
		n.onupgradeneeded = () => {
			n.result.objectStoreNames.contains(je.store) || n.result.createObjectStore(je.store);
		}, n.onsuccess = () => e(n.result), n.onerror = () => t(n.error || /* @__PURE__ */ Error("IndexedDB open failed"));
	});
}
function Ke(e) {
	return Ge().then((t) => new Promise((n, r) => {
		let i = t.transaction(je.store, "readwrite");
		i.objectStore(je.store).put(e, je.key), i.oncomplete = () => n(!0), i.onerror = () => r(i.error);
	}));
}
function qe(e) {
	let t = {
		groups: e.groups,
		checklists: e.checklists,
		spelling: e.spelling,
		profiles: e.profiles,
		linkedRules: e.linkedRules,
		style: e.style,
		savedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	ze("renameSettings", t.groups), ze("checklists", t.checklists), ze("spellingCorrections", t.spelling), ze("renameProfiles", t.profiles), ze("linkedRules", t.linkedRules), localStorage.setItem("nameStyle", t.style), Ke(t).catch(() => {});
}
async function Je() {
	if (typeof window < "u" && window.DOCMITRA_ENABLE_REMOTE_BACKEND) try {
		let e = await (await fetch("http://localhost:3000/api/load-document-presets")).json();
		if (e && e.success && e.data && e.data.forms) return e.data;
	} catch (e) {
		console.warn("[StorageService] Failed to load document presets from backend:", e);
	}
	return Re("documentPresets", { forms: ke });
}
async function Ye(e) {
	if (ze("documentPresets", e), typeof window < "u" && window.DOCMITRA_ENABLE_REMOTE_BACKEND) try {
		await fetch("http://localhost:3000/api/save-document-presets", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(e)
		});
	} catch (e) {
		console.warn("[StorageService] Failed to persist document presets to disk:", e);
	}
}
// src/services/followup-service.js
var Xe = "studentDocumentFollowUps", Ze = [];
function Qe() {
	try {
		if (typeof localStorage < "u") {
			let e = localStorage.getItem(Xe);
			return e ? JSON.parse(e) : [];
		}
		return Ze;
	} catch {
		return Ze;
	}
}
function $e(e) {
	try {
		Ze = e, typeof localStorage < "u" && localStorage.setItem(Xe, JSON.stringify(e));
	} catch (e) {
		console.error("Failed to save follow-ups:", e);
	}
}
function et({ folderName: e, studentName: t, documentName: n, promisedDate: r, note: i = "" }) {
	let a = Qe(), o = (e || "").trim(), s = (n || "").trim().toUpperCase(), c = (t || e || "").trim(), l = a.findIndex((e) => e.folderName.toLowerCase() === o.toLowerCase() && e.documentName.toUpperCase() === s && e.status === "pending"), u = Date.now();
	if (l >= 0) return a[l].promisedDate = r, a[l].note = i, a[l].updatedAt = u, $e(a), a[l];
	let d = {
		id: `fu_${u}_${Math.random().toString(36).slice(2, 7)}`,
		folderName: o,
		studentName: c,
		documentName: s,
		promisedDate: r || ot(),
		note: i || "",
		status: "pending",
		createdAt: u,
		resolvedAt: null
	};
	return a.push(d), $e(a), d;
}
function tt(e, t) {
	let n = Qe(), r = (e || "").trim().toLowerCase(), i = (t || "").trim().toUpperCase(), a = !1;
	return n.forEach((e) => {
		e.folderName.trim().toLowerCase() === r && e.documentName.trim().toUpperCase() === i && e.status === "pending" && (e.status = "resolved", e.resolvedAt = Date.now(), a = !0);
	}), a && $e(n), a;
}
function nt(e, t) {
	let n = Qe(), r = (e || "").trim().toLowerCase(), i = (t || "").trim().toUpperCase();
	return n.find((e) => e.folderName.trim().toLowerCase() === r && e.documentName.trim().toUpperCase() === i && e.status === "pending") || null;
}
function rt(e, t = at()) {
	let n = st(e, t);
	return n < 0 ? "overdue" : n === 0 ? "today" : "upcoming";
}
function it(e) {
	if (!e) return "";
	let t = e.split("-");
	return t.length === 3 ? new Date(Number(t[0]), Number(t[1]) - 1, Number(t[2])).toLocaleDateString("en-IN", {
		day: "numeric",
		month: "short",
		year: "numeric"
	}) : e;
}
function at() {
	let e = /* @__PURE__ */ new Date();
	return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`;
}
function ot(e = 1) {
	let t = /* @__PURE__ */ new Date();
	return t.setDate(t.getDate() + e), `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
function st(e, t) {
	return e === t ? 0 : e < t ? -1 : 1;
}
// tools/rename_tool/missing_documents_modal.js
function ct(e, t) {
	let n = String(e || "").trim(), r = String(t || "").trim();
	return n.localeCompare(r, void 0, {
		numeric: !0,
		sensitivity: "base"
	});
}
function lt({ studentName: e = "Student", folderPath: t = "", activePreset: n = "MAHA DBT", presentCount: r = 0, totalCount: i = 0, percent: a = 100, missingRules: o = [], presentDocs: s = [], followupMap: c = {} }) {
	let l = /* @__PURE__ */ new Date(), u = (e) => String(e).padStart(2, "0"), d = `${u(l.getDate())}-${u(l.getMonth() + 1)}-${l.getFullYear()}`, f = l.getHours(), p = f >= 12 ? "PM" : "AM";
	f = f % 12 || 12;
	let m = `${u(f)}:${u(l.getMinutes())} ${p}`, h = "=".repeat(76), g = "-".repeat(76), _ = "";
	return _ += `${h}\n`, _ += `STUDENT / FOLDER NAME : ${e.toUpperCase()}\n`, _ += `${h}\n`, t && (_ += `Folder Path           : ${t}\n`), _ += `Report Date & Time    : ${d}, ${m}\n`, _ += `Active Scheme/Preset  : ${n}\n`, _ += `Application Status    : ${r} of ${i} Documents Staged (${a}% Verified)\n`, _ += "\n", _ += `${g}\n`, _ += `❌ MISSING DOCUMENTS (${o.length} Required):\n`, _ += `${g}\n`, o.length === 0 ? _ += "  🎉 All required documents have been verified and staged in this folder!\n" : o.forEach((e, t) => {
		let n = typeof e == "string" ? e : e.name || "", r = String(t + 1).padStart(2, " "), i = c && c[n] ? ` [Follow-up Promise Date: ${c[n]}]` : "";
		_ += `  ${r}. ${n}${i}\n`;
	}), _ += "\n", _ += `${g}\n`, _ += `✅ PRESENT DOCUMENTS IN FOLDER (${s.length} Verified / Ready):\n`, _ += `${g}\n`, s.length === 0 ? _ += "  (No verified documents found in folder yet)\n" : s.forEach((e, t) => {
		let n = e.docType || e.name || "Document", r = String(t + 1).padStart(2, " "), i = (e.ext || (e.name ? e.name.split(".").pop() : "PDF")).toUpperCase().replace(".", ""), a = ut(e.size), o = e.isCombined ? " (via Combined)" : "";
		_ += `  ${r}. ${n} [${i}, ${a}]${o}\n`;
	}), _ += "\n", _ += `${h}\n`, _ += "Generated by DocMitra Suite — Administrative Bento Workstation\n", _ += `${h}\n`, _;
}
function q(e) {
	return e ? String(e).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;") : "";
}
function ut(e) {
	return !e || e <= 0 ? "0 KB" : `${Math.round(e / 1024)} KB`;
}
function dt(e) {
	if (!e) {
		let e = /* @__PURE__ */ new Date();
		return `${String(e.getDate()).padStart(2, "0")}-${String(e.getMonth() + 1).padStart(2, "0")}-${e.getFullYear()}`;
	}
	let t = new Date(e);
	return isNaN(t.getTime()) ? "25-11-2026" : `${String(t.getDate()).padStart(2, "0")}-${String(t.getMonth() + 1).padStart(2, "0")}-${t.getFullYear()}`;
}
var ft = class {
	constructor(e = {}) {
		this.container = e.container || document.body, this.onImportFile = e.onImportFile || (() => {}), this.onSetFollowup = e.onSetFollowup || (() => {}), this.onPresetChange = e.onPresetChange || (() => {}), this.onRenameFolder = e.onRenameFolder || (() => {}), this.onViewDocument = e.onViewDocument || (() => {}), this.onClose = e.onClose || (() => {}), this.modalEl = null, this.contentEl = null, this.quickPreviewEl = null, this.deskNotepadEl = null, this.isOpen = !1, this.currentProps = null, this._handleKeydown = this._handleKeydown.bind(this);
	}
	mount() {
		if (this.modalEl) return;
		let e = document.createElement("div");
		e.id = "modalMissingDocumentsDesk", e.className = "rename-tool-scope fixed inset-0 z-[1050] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 hidden select-none animate-in fade-in duration-150", e.innerHTML = "\n      <div class=\"relative w-full max-w-[1040px] max-h-[94vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto transition-all duration-300\">\n        <div id=\"missingModalContent\" class=\"flex flex-col h-full overflow-hidden\"></div>\n\n        <!-- In-Modal Quick Preview Overlay (Choice 3-C) -->\n        <div id=\"inModalQuickPreview\" class=\"hidden absolute inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center p-4\">\n          <div class=\"relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-slate-200\">\n            <div class=\"px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between\">\n              <div class=\"flex items-center gap-2 min-w-0\">\n                <span class=\"material-symbols-outlined text-primary text-[20px] shrink-0\">visibility</span>\n                <span id=\"quickPreviewTitle\" class=\"font-heading font-bold text-sm text-slate-900 truncate\">Document Preview</span>\n              </div>\n              <div class=\"flex items-center gap-2 shrink-0\">\n                <button id=\"btnQuickPreviewClose\" type=\"button\" class=\"p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200 transition cursor-pointer\" title=\"Close Preview (Esc)\">\n                  <span class=\"material-symbols-outlined text-[20px]\">close</span>\n                </button>\n              </div>\n            </div>\n            <div id=\"quickPreviewBody\" class=\"flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-100 min-h-[360px]\">\n              <!-- Dynamic image or PDF canvas rendered here -->\n            </div>\n          </div>\n        </div>\n\n        <!-- In-Modal Document Desk Report Notepad Overlay (Choice 1-A) -->\n        <div id=\"inModalDeskNotepad\" class=\"hidden absolute inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center p-3 sm:p-5\">\n          <div class=\"relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] border border-slate-200\">\n            <!-- Notepad Header -->\n            <div class=\"px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3\">\n              <div class=\"flex items-center gap-2.5 min-w-0\">\n                <span class=\"w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-base shrink-0 shadow-2xs\">📝</span>\n                <div class=\"min-w-0\">\n                  <h3 class=\"font-heading font-extrabold text-sm sm:text-base text-slate-900 leading-snug truncate\">\n                    Document Desk Report — <span id=\"notepadStudentHeader\" class=\"text-blue-700 font-extrabold uppercase\"></span>\n                  </h3>\n                </div>\n              </div>\n              <div class=\"flex items-center gap-2 shrink-0\">\n                <button id=\"btnNotepadCopy\" type=\"button\" class=\"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200 transition cursor-pointer active:scale-95 shadow-2xs\" title=\"Copy entire report to clipboard\">\n                  <span class=\"material-symbols-outlined text-[16px]\">content_copy</span>\n                  <span>Copy Report</span>\n                </button>\n                <button id=\"btnNotepadSave\" type=\"button\" class=\"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 transition cursor-pointer active:scale-95 shadow-2xs\" title=\"Save report as .txt file in student folder\">\n                  <span class=\"material-symbols-outlined text-[16px]\">save</span>\n                  <span>Save .txt</span>\n                </button>\n                <button id=\"btnNotepadOpenSystem\" type=\"button\" class=\"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 transition cursor-pointer active:scale-95 shadow-2xs\" title=\"Open in Windows Notepad (notepad.exe)\">\n                  <span class=\"material-symbols-outlined text-[16px]\">open_in_new</span>\n                  <span>Windows Notepad</span>\n                </button>\n                <button id=\"btnNotepadClose\" type=\"button\" class=\"p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition cursor-pointer ml-1\" title=\"Close Notepad (Esc)\">\n                  <svg class=\"w-4 h-4\" fill=\"none\" stroke=\"currentColor\" viewBox=\"0 0 24 24\">\n                    <path d=\"M6 18L18 6M6 6l12 12\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n                  </svg>\n                </button>\n              </div>\n            </div>\n\n            <!-- Notepad Textarea Body -->\n            <div class=\"flex-1 p-4 bg-slate-100 overflow-hidden flex flex-col min-h-[360px]\">\n              <textarea id=\"notepadReportContent\" readonly class=\"w-full flex-1 min-h-[340px] font-mono text-[12px] sm:text-[13px] text-slate-800 bg-white p-4 rounded-xl border border-slate-300 shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none leading-relaxed custom-scroll select-text\" placeholder=\"Generating document checklist report...\"></textarea>\n            </div>\n\n            <!-- Notepad Footer -->\n            <div class=\"px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500\">\n              <span id=\"notepadReportStats\" class=\"font-medium\">Ready</span>\n              <span class=\"font-mono text-[11px] text-slate-400\">DocMitra Administrative Bento Report</span>\n            </div>\n          </div>\n        </div>\n      </div>\n    ", this.container.appendChild(e), this.modalEl = e, this.contentEl = e.querySelector("#missingModalContent"), this.quickPreviewEl = e.querySelector("#inModalQuickPreview"), this.deskNotepadEl = e.querySelector("#inModalDeskNotepad"), this.modalEl.addEventListener("click", (e) => {
			e.target === this.modalEl && (this.deskNotepadEl && !this.deskNotepadEl.classList.contains("hidden") ? this.closeNotepad() : this.quickPreviewEl.classList.contains("hidden") ? this.close() : this.closeQuickPreview());
		});
		let t = e.querySelector("#btnQuickPreviewClose");
		t && (t.onclick = () => this.closeQuickPreview());
		let n = e.querySelector("#btnNotepadClose");
		n && (n.onclick = () => this.closeNotepad());
		let i = e.querySelector("#btnNotepadCopy");
		i && (i.onclick = async () => {
			let t = e.querySelector("#notepadReportContent"), n = t ? t.value : "";
			try {
				await navigator.clipboard.writeText(n), r.show("Report Copied", "Student report copied to clipboard.", "success");
			} catch {
				t && (t.select(), document.execCommand("copy"), r.show("Report Copied", "Student report copied to clipboard.", "success"));
			}
		});
		let a = e.querySelector("#btnNotepadSave");
		a && (a.onclick = async () => {
			let t = e.querySelector("#notepadReportContent"), n = t ? t.value : "", { studentName: i = "Student", folderPath: a = "" } = this.currentProps || {}, o = `${i.replace(/[^a-zA-Z0-9_\-\s]/g, "").trim().replace(/\s+/g, "_") || "STUDENT"}_DOCUMENT_REPORT.txt`, s = !1;
			if (a) {
				let e = `${a.replace(/[\\/]+$/, "")}\\${o}`;
				try {
					let t = new TextEncoder().encode(n);
					await v(e, Array.from(t)) && (s = !0, r.show("Report Saved", `Saved to ${o}`, "success"));
				} catch (e) {
					console.warn("[MissingDesk] Failed to write report file directly:", e);
				}
			}
			if (!s) {
				let e = new Blob([n], { type: "text/plain;charset=utf-8" }), t = URL.createObjectURL(e), i = document.createElement("a");
				i.href = t, i.download = o, document.body.appendChild(i), i.click(), setTimeout(() => {
					document.body.removeChild(i), URL.revokeObjectURL(t);
				}, 100), r.show("Report Downloaded", `Downloaded ${o}`, "success");
			}
		});
		let o = e.querySelector("#btnNotepadOpenSystem");
		o && (o.onclick = async () => {
			let t = e.querySelector("#notepadReportContent"), n = t ? t.value : "", { studentName: i = "Student", folderPath: a = "" } = this.currentProps || {}, o = `${i.replace(/[^a-zA-Z0-9_\-\s]/g, "").trim().replace(/\s+/g, "_") || "STUDENT"}_DOCUMENT_REPORT.txt`, s = "";
			s = a ? `${a.replace(/[\\/]+$/, "")}\\${o}` : `C:\\Windows\\Temp\\${o}`;
			try {
				let e = new TextEncoder().encode(n);
				await v(s, Array.from(e)), await b(s), r.show("Opening Notepad", "Opening report in Windows Notepad...", "info");
			} catch (e) {
				console.warn("[MissingDesk] Failed to launch Notepad via Explorer:", e), r.show("Notice", "Report copied to clipboard. Paste into Notepad.", "info");
			}
		});
	}
	open(e) {
		this.mount(), this.currentProps = e, this.isOpen = !0, this.modalEl.classList.remove("hidden"), document.addEventListener("keydown", this._handleKeydown), this.render();
	}
	close() {
		this.isOpen && (this.isOpen = !1, this.modalEl && (this.modalEl.classList.add("hidden"), this.closeQuickPreview(), this.closeNotepad()), document.removeEventListener("keydown", this._handleKeydown), this.onClose());
	}
	closeNotepad() {
		this.deskNotepadEl && this.deskNotepadEl.classList.add("hidden");
	}
	showNotepadReport() {
		if (!this.deskNotepadEl || !this.currentProps) return;
		let { studentName: e = "Student", folderPath: t = "", activePreset: n = "MAHA DBT", missingRules: r = [], presentDocs: i = [], followupMap: a = {}, totalRequiredCount: o = 0 } = this.currentProps, s = i.length, c = r.length, l = o || s + c, u = l > 0 ? Math.round(s / l * 100) : 100, d = lt({
			studentName: e,
			folderPath: t,
			activePreset: n,
			presentCount: s,
			totalCount: l,
			percent: u,
			missingRules: r,
			presentDocs: i,
			followupMap: a
		}), f = this.deskNotepadEl.querySelector("#notepadStudentHeader");
		f && (f.textContent = e.toUpperCase());
		let p = this.deskNotepadEl.querySelector("#notepadReportContent");
		p && (p.value = d);
		let m = this.deskNotepadEl.querySelector("#notepadReportStats");
		m && (m.textContent = `${s} Present • ${c} Missing • ${u}% Verified`), this.deskNotepadEl.classList.remove("hidden"), p && (p.focus(), p.select());
	}
	closeQuickPreview() {
		if (this.quickPreviewEl) {
			this.quickPreviewEl.classList.add("hidden");
			let e = this.quickPreviewEl.querySelector("#quickPreviewBody");
			e && (e.innerHTML = "");
		}
	}
	async showQuickPreview(e) {
		if (!this.quickPreviewEl) return;
		let t = this.quickPreviewEl.querySelector("#quickPreviewTitle"), n = this.quickPreviewEl.querySelector("#quickPreviewBody"), r = e.docType || e.name || "Document";
		if (t && (t.textContent = `${r} • ${ut(e.size)}`), !n) return;
		n.innerHTML = "\n      <div class=\"flex flex-col items-center justify-center p-8 gap-2 text-slate-500 text-xs font-mono\">\n        <span class=\"material-symbols-outlined text-[28px] animate-spin text-blue-600\">sync</span>\n        <span>Loading document preview...</span>\n      </div>\n    ", this.quickPreviewEl.classList.remove("hidden");
		let i = (e.ext || (e.name ? e.name.split(".").pop() : "pdf")).toLowerCase().replace(".", ""), a = [
			"jpg",
			"jpeg",
			"png",
			"webp",
			"gif",
			"bmp"
		].includes(i), o = i === "pdf", s = e.rotation || 0, c = document.createElement("div");
		c.className = "bg-white rounded-lg shadow-xl border border-slate-200 overflow-hidden flex items-center justify-center relative p-2 transition-transform duration-200", c.style.maxHeight = "65vh", c.style.maxWidth = "100%", s && (c.style.transform = `rotate(${s}deg)`);
		let l = async (t) => {
			if (!window.pdfjsLib) n.innerHTML = "<div class=\"text-xs text-slate-500 font-mono\">Initializing PDF engine...</div>";
			else try {
				let e = document.createElement("canvas");
				e.className = "max-w-full max-h-[60vh] object-contain shadow-sm rounded";
				let r = t instanceof Uint8Array ? t.slice(0) : new Uint8Array(t), i = await (await window.pdfjsLib.getDocument({ data: r }).promise).getPage(1), a = i.getViewport({ scale: 1.5 });
				e.width = a.width, e.height = a.height;
				let o = e.getContext("2d");
				await i.render({
					canvasContext: o,
					viewport: a
				}).promise, n.innerHTML = "", c.appendChild(e), n.appendChild(c);
			} catch (t) {
				console.warn("[QuickPreview] PDF render error:", t), n.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center text-slate-500 gap-2">
            <span class="material-symbols-outlined text-[32px] text-amber-500">picture_as_pdf</span>
            <span class="text-xs font-semibold text-slate-700">Unable to render PDF preview</span>
            <span class="text-[11px] text-slate-400 font-mono">${q(e.name || "")}</span>
          </div>
        `;
			}
		};
		if (a) {
			let t = (e) => {
				let t = document.createElement("img");
				t.src = e, t.alt = r, t.className = "max-w-full max-h-[60vh] object-contain rounded", n.innerHTML = "", c.appendChild(t), n.appendChild(c);
			};
			if (e._blobUrl) t(e._blobUrl);
			else if (e.fileObj) try {
				let n = URL.createObjectURL(e.fileObj);
				e._blobUrl = n, t(n);
			} catch {
				displayFallback();
			}
			else {
				let r = e.path || e.nativePath;
				if (r) try {
					let n = await _(r);
					if (!n || n.length === 0) throw Error("Empty file bytes");
					let a = new Blob([n], { type: i === "png" ? "image/png" : i === "webp" ? "image/webp" : "image/jpeg" }), o = URL.createObjectURL(a);
					e._blobUrl = o, t(o);
				} catch (t) {
					console.warn("[QuickPreview] Image load error:", t), n.innerHTML = `
              <div class="flex flex-col items-center justify-center p-6 text-center text-slate-500 gap-2">
                <span class="material-symbols-outlined text-[32px] text-amber-500">warning</span>
                <span class="text-xs font-semibold text-slate-700">Unable to load image preview</span>
                <span class="text-[11px] text-slate-400 font-mono">${q(e.name || "")}</span>
              </div>
            `;
				}
				else n.innerHTML = "<div class=\"text-xs text-slate-500 font-mono\">No file path available.</div>";
			}
		} else if (o) {
			if (e._pdfBytes) await l(e._pdfBytes);
			else if (e.fileObj) try {
				let t = await e.fileObj.arrayBuffer();
				e._pdfBytes = new Uint8Array(t), await l(e._pdfBytes);
			} catch {
				n.innerHTML = "<div class=\"text-xs text-rose-500 font-mono\">Failed to read PDF file object.</div>";
			}
			else {
				let t = e.path || e.nativePath;
				if (t) try {
					let n = await _(t);
					if (!n || n.length === 0) throw Error("Empty PDF bytes");
					e._pdfBytes = n, await l(n);
				} catch (t) {
					console.warn("[QuickPreview] PDF load error:", t), n.innerHTML = `
              <div class="flex flex-col items-center justify-center p-6 text-center text-slate-500 gap-2">
                <span class="material-symbols-outlined text-[32px] text-amber-500">picture_as_pdf</span>
                <span class="text-xs font-semibold text-slate-700">Unable to load PDF preview</span>
                <span class="text-[11px] text-slate-400 font-mono">${q(e.name || "")}</span>
              </div>
            `;
				}
				else n.innerHTML = "<div class=\"text-xs text-slate-500 font-mono\">No PDF file path available.</div>";
			}
		} else n.innerHTML = `
        <div class="flex flex-col items-center justify-center p-6 text-center text-slate-500 gap-2">
          <span class="material-symbols-outlined text-[32px] text-blue-500">description</span>
          <span class="text-xs font-semibold text-slate-700">${q(r)}</span>
          <span class="text-[11px] text-slate-400 font-mono">${q(e.ext || "DOCUMENT")} • ${ut(e.size)}</span>
        </div>
      `;
	}
	_handleKeydown(e) {
		if (e.key === "Escape") e.preventDefault(), e.stopPropagation(), this.deskNotepadEl && !this.deskNotepadEl.classList.contains("hidden") ? this.closeNotepad() : this.quickPreviewEl && !this.quickPreviewEl.classList.contains("hidden") ? this.closeQuickPreview() : this.close();
		else if (e.key === "Enter") {
			let t = document.activeElement ? document.activeElement.tagName : "";
			t !== "INPUT" && t !== "BUTTON" && t !== "SELECT" && (e.preventDefault(), this.close());
		}
	}
	render(e) {
		if (e && (this.currentProps = e), !this.contentEl || !this.currentProps) return;
		let { studentName: t = "Student", folderPath: n = "", activePreset: r = "MAHA DBT", presetsList: i = [
			"MAHA DBT",
			"CET CELL",
			"SWAYAM DEENDAYAL YOJANA",
			"EDUCATIONAL DOCUMENTS"
		], missingRules: a = [], presentDocs: o = [], followupMap: s = {}, totalRequiredCount: c = 0 } = this.currentProps;
		a.sort((e, t) => ct(typeof e == "string" ? e : e.name || "", typeof t == "string" ? t : t.name || "")), o.sort((e, t) => ct(e.docType || e.name || "", t.docType || t.name || ""));
		let l = a.length, u = o.length, d = c || u + l, f = d > 0 ? Math.round(u / d * 100) : 100, p = 163.3, m = p - p * f / 100;
		this.contentEl.innerHTML = `
      <!-- BEGIN: ModalHeader -->
      <header class="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 bg-white sticky top-0 z-20 shrink-0">
        <div class="flex items-center space-x-3.5">
          <!-- App icon with double-layered bookmark/layer symbol -->
          <div class="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" stroke-linecap="round" stroke-linejoin="round"></path>
            </svg>
          </div>
          <div>
            <h1 class="font-heading text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-snug">
              Document Desk
            </h1>
          </div>
        </div>

        <!-- Bento PRESET Selector Pill with Elevated Floating Menu -->
        <div class="flex items-center">
          <div id="modalPresetCard" class="relative group flex items-center space-x-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide transition shadow-xs cursor-pointer select-none" title="Click to switch active document preset">
            <span class="w-2 h-2 rounded-full bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.4)]"></span>
            <span>PRESET: <strong id="modalPresetActiveName" class="text-slate-900">${q(r)}</strong></span>
            <svg id="modalPresetChevron" class="w-3.5 h-3.5 text-slate-500 ml-1 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M19 9l-7 7-7-7" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
            </svg>

            <!-- Elevated Floating Menu (z-[9999]) with Active Checkmarks -->
            <div id="modalPresetMenu" class="hidden absolute top-[calc(100%+6px)] right-0 w-[240px] bg-white border border-slate-200 rounded-xl shadow-2xl z-[9999] py-1.5 overflow-hidden transition-all duration-150">
              ${i.map((e) => {
			let t = e === r;
			return `
                  <div class="modal-preset-item flex items-center justify-between px-3.5 py-2 text-[12px] font-mono font-semibold cursor-pointer transition-colors rounded-lg mx-1 ${t ? "bg-blue-50 text-blue-700 font-bold" : "text-slate-700 hover:bg-slate-100 hover:text-blue-600"}" data-preset="${q(e)}">
                    <span class="truncate mr-2">${q(e)}</span>
                    ${t ? "<span class=\"material-symbols-outlined text-[16px] text-blue-600 shrink-0\">check</span>" : ""}
                  </div>
                `;
		}).join("")}
            </div>
          </div>
        </div>
      </header>
      <!-- END: ModalHeader -->

      <!-- BEGIN: ModalBodyContent -->
      <main class="flex-1 overflow-y-auto px-6 py-5 space-y-5 custom-scroll">
        <!-- BEGIN: ApplicationReadinessSection -->
        <section class="bg-gradient-to-r from-slate-50 via-slate-50/70 to-blue-50/30 border border-slate-200/90 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs" data-purpose="readiness-banner">
          <div class="flex items-center space-x-4 sm:space-x-5">
            <div class="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg class="w-16 h-16 transform -rotate-90">
                <circle class="text-slate-200" cx="32" cy="32" fill="transparent" r="26" stroke="currentColor" stroke-width="5"></circle>
                <circle class="text-emerald-500 progress-ring__circle transition-all duration-500" cx="32" cy="32" fill="transparent" r="26" stroke="currentColor" stroke-dasharray="163.3" stroke-dashoffset="${m}" stroke-linecap="round" stroke-width="5.5"></circle>
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center leading-none text-center">
                <span class="text-[13px] font-extrabold text-slate-800">${f}%</span>
                <span class="text-[8px] font-bold text-emerald-600 uppercase tracking-tight mt-0.5">VERIFIED</span>
              </div>
            </div>

            <div class="space-y-1">
              <div class="flex items-center space-x-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <span>STUDENT NAME:</span>
                <div id="missingStudentDisplayWrap" class="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-50 to-indigo-50/80 text-blue-900 font-extrabold px-3 py-1 rounded-lg border border-blue-300 shadow-xs text-xs sm:text-sm normal-case tracking-wide">
                  <span class="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse shrink-0 shadow-[0_0_8px_rgba(37,99,235,0.6)]"></span>
                  <span id="missingStudentNameDisplay" class="font-heading font-extrabold text-blue-900">${q(t)}</span>
                  <button id="btnMissingEditFolder" aria-label="Edit student name" class="text-blue-600 hover:text-blue-800 p-0.5 rounded hover:bg-blue-100 transition cursor-pointer ml-1" type="button" title="Edit Student / Folder Name">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                    </svg>
                  </button>
                </div>

                <!-- Inline Edit Form (Hidden by default) -->
                <div id="missingStudentEditWrap" class="inline-flex items-center space-x-1.5 hidden">
                  <input id="inputMissingEditStudent" type="text" value="${q(t)}" class="px-2 py-0.5 rounded border border-blue-500 text-xs font-bold font-heading text-slate-800 focus:outline-none w-48 shadow-2xs">
                  <button id="btnMissingApplyStudent" type="button" class="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer">Apply</button>
                  <button id="btnMissingCancelStudent" type="button" class="px-1.5 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-600 text-[11px] cursor-pointer">✕</button>
                </div>
              </div>

              <div class="flex items-center flex-wrap gap-2 pt-0.5">
                <h2 class="text-base sm:text-lg font-extrabold text-slate-900 font-heading">
                  ${u} of ${d} Documents Staged (${f}% Verified)
                </h2>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-3 shrink-0">
            <!-- Left Summary Card: MISSING DOCUMENTS (Aliged with Left Column) -->
            <div class="bg-white border border-rose-200/90 rounded-xl px-4 py-2.5 min-w-[130px] flex items-center space-x-3 shadow-xs">
              <div class="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center border border-rose-100">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
              </div>
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-rose-600 leading-none">MISSING DOCUMENTS</p>
                <p class="text-sm font-extrabold text-rose-600 mt-1">${l} Documents</p>
              </div>
            </div>

            <!-- Right Summary Card: PRESENT DOCUMENTS (Aligned with Right Column) -->
            <div class="bg-white border-2 border-emerald-500/80 rounded-xl px-4 py-2.5 min-w-[140px] flex items-center space-x-3 shadow-xs ring-2 ring-emerald-100">
              <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                  <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
              </div>
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-emerald-600 leading-none">PRESENT DOCUMENTS</p>
                <p class="text-sm font-extrabold text-emerald-700 mt-1">${u} Documents</p>
              </div>
            </div>
          </div>
        </section>
        <!-- END: ApplicationReadinessSection -->

        <!-- BEGIN: 2-COLUMN SIDE-BY-SIDE BENTO LAYOUT (EXACT STITCH REPLICATION) -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5" data-purpose="bento-columns-layout">

          <!-- LEFT COLUMN: Missing Documents (${l} Required) -->
          <div class="flex flex-col bg-slate-50/60 border border-slate-200/90 rounded-xl overflow-hidden shadow-xs">
            <!-- Column Header -->
            <div class="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
              <div class="flex items-center space-x-2">
                <span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <h3 class="font-heading text-sm sm:text-base font-bold text-slate-900 tracking-tight">Missing Documents</h3>
              </div>
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${l > 0 ? "bg-rose-100 text-rose-700 border border-rose-200" : "bg-emerald-100 text-emerald-800 border border-emerald-200"}">
                ${l > 0 ? `${l} Required` : "0 Required"}
              </span>
            </div>

            <!-- Scrollable Missing Documents List -->
            <div class="p-3.5 space-y-2.5 overflow-y-auto custom-pan-scroll" style="max-height: 440px;">
              ${l === 0 ? "\n                <div class=\"p-6 text-center text-emerald-700 bg-emerald-50 rounded-lg border border-emerald-200 font-medium text-xs\">\n                  🎉 All required documents have been verified and staged in this folder!\n                </div>\n              " : a.map((e) => {
			let t = typeof e == "string" ? e : e.name || "", n = s[t] || "";
			return `
                  <div class="bg-white border border-slate-200 border-l-[3.5px] border-l-rose-500 rounded-lg p-3 flex items-center justify-between gap-3 shadow-xs hover:border-slate-300 transition">
                    <div class="min-w-0 flex-1 flex items-center space-x-2.5 mr-2">
                      <span class="text-xs sm:text-sm font-bold text-slate-800 tracking-wide uppercase truncate" title="${q(t)}">${q(t)}</span>
                      <span class="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded-full shrink-0">Missing</span>
                    </div>

                    <div class="flex items-center space-x-2 shrink-0">
                      <!-- Compact Calendar Icon Button (Point 3) -->
                      <div class="relative flex items-center" title="Set follow-up promise date">
                        <button type="button" class="btn-missing-date-trigger p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-lg transition cursor-pointer flex items-center gap-1.5 shadow-2xs" title="${n ? `Follow-up Date: ${n}` : "Set follow-up promise date"}">
                          <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                          </svg>
                          ${n ? `<span class="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">${q(n)}</span>` : ""}
                        </button>
                        <input type="date" value="${q(n)}" data-doc="${q(t)}" class="missing-followup-input absolute opacity-0 pointer-events-none w-0 h-0">
                      </div>

                      <button type="button" data-doc="${q(t)}" class="btn-missing-import-file bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold px-3 py-1.5 rounded-lg inline-flex items-center space-x-1 shadow-xs transition cursor-pointer" title="Import external file for ${q(t)}">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                        </svg>
                        <span>Import</span>
                      </button>
                    </div>
                  </div>
                `;
		}).join("")}
            </div>
          </div>

          <!-- RIGHT COLUMN: Present Documents in Folder (${u} Verified / Ready) -->
          <div class="flex flex-col bg-slate-50/60 border border-slate-200/90 rounded-xl overflow-hidden shadow-xs">
            <!-- Column Header -->
            <div class="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
              <div class="flex items-center space-x-2">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <h3 class="font-heading text-sm sm:text-base font-bold text-slate-900 tracking-tight">Present Documents in Folder</h3>
              </div>
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                ${u} Verified / Ready
              </span>
            </div>

            <!-- Scrollable Present Documents List -->
            <div class="p-3.5 space-y-2.5 overflow-y-auto custom-pan-scroll" style="max-height: 440px;">
              ${o.length === 0 ? "\n                <div class=\"p-6 text-center text-slate-500 bg-white rounded-lg border border-slate-200 font-medium text-xs\">\n                  No verified documents found in this folder yet. Use [Import] on the left to add missing files.\n                </div>\n              " : o.map((e, t) => {
			let n = e.docType || e.name || "Document", r = ut(e.size), i = e.isCombined || !1, a = (e.ext || (e.name ? e.name.split(".").pop() : "PDF")).toUpperCase().replace(".", ""), o = dt(e.dateCreated || e.ctime || e.birthtime || e.dateModified || e.lastModified), s = a === "JPG" || a === "JPEG" || a === "PNG";
			return `
                  <div class="bg-white border border-emerald-200/90 border-l-[3.5px] border-l-emerald-500 rounded-lg p-3 shadow-xs hover:border-emerald-300 transition flex items-center justify-between gap-3">
                    <div class="min-w-0 space-y-1">
                      <div class="flex items-center space-x-2">
                        <span class="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 text-[10px] font-bold">✓</span>
                        <h4 class="font-heading font-bold text-xs sm:text-sm text-slate-900 tracking-tight truncate" title="${q(n)}">${q(n)}</h4>
                        <span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full shrink-0">Verified</span>
                      </div>
                      <div class="flex items-center space-x-2 text-[11px] text-slate-500 pl-7">
                        <span class="${s ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-700"} font-bold text-[9px] px-1 py-0.2 rounded">${q(a)}</span>
                        <span class="font-semibold text-slate-700">${q(r)}</span>
                        <span>•</span>
                        <span>Created: ${q(o)}</span>
                        ${i ? "<span class=\"px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[9px] font-bold\">via Combined</span>" : ""}
                      </div>
                    </div>

                    <!-- Eye Icon Quick Inspect Button (Choice 3-C) -->
                    <button type="button" data-doc-idx="${t}" class="btn-present-view-inspect p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition shrink-0 cursor-pointer active:scale-95" title="View / Inspect Document (${q(n)})">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                        <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                      </svg>
                    </button>
                  </div>
                `;
		}).join("")}
            </div>
          </div>
        </div>
        <!-- END: 2-COLUMN SIDE-BY-SIDE BENTO LAYOUT -->
      </main>
      <!-- END: ModalBodyContent -->

      <!-- BEGIN: ModalFooter -->
      <footer class="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between sticky bottom-0 z-20 shrink-0">
        <!-- Left Action Button: Student Report (Notepad) -->
        <div>
          <button id="btnDeskReport" type="button" class="inline-flex items-center space-x-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-300 text-slate-800 px-3.5 py-2 rounded-lg text-xs font-bold shadow-2xs hover:border-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer active:scale-95" title="Generate and open student document report in Notepad">
            <span class="text-base leading-none">📝</span>
            <span class="font-heading font-extrabold text-slate-800">Report</span>
            <span class="px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 font-mono text-[10px] font-bold border border-blue-200">Notepad</span>
          </button>
        </div>

        <!-- Right Action Button: Back to Renamer -->
        <div>
          <button id="btnMissingModalDone" type="button" class="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md shadow-blue-500/20 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 cursor-pointer active:scale-95" title="Close and return to Bulk Renamer (Esc)">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M10 19l-7-7m0 0l7-7m-7 7h18" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"></path>
            </svg>
            <span>Back to Renamer</span>
            <kbd class="ml-1.5 px-1.5 py-0.5 bg-blue-700 text-blue-100 rounded text-[10px] font-mono font-normal">Esc</kbd>
          </button>
        </div>
      </footer>
      <!-- END: ModalFooter -->
    `;
		let h = this.contentEl.querySelector("#btnDeskReport");
		h && (h.onclick = () => this.showNotepadReport());
		let g = this.contentEl.querySelector("#btnMissingModalDone");
		g && (g.onclick = () => this.close());
		let _ = this.contentEl.querySelector("#modalPresetCard"), v = this.contentEl.querySelector("#modalPresetMenu"), y = this.contentEl.querySelector("#modalPresetChevron");
		_ && v && (_.onclick = (e) => {
			e.stopPropagation(), v.classList.contains("hidden") ? (v.classList.remove("hidden"), y && y.classList.add("rotate-180")) : (v.classList.add("hidden"), y && y.classList.remove("rotate-180"));
		}, v.querySelectorAll(".modal-preset-item").forEach((e) => {
			e.onclick = (t) => {
				t.stopPropagation();
				let n = e.getAttribute("data-preset");
				v.classList.add("hidden"), y && y.classList.remove("rotate-180"), n && n !== r && this.onPresetChange(n);
			};
		}), document.addEventListener("click", (e) => {
			_.contains(e.target) || (v.classList.add("hidden"), y && y.classList.remove("rotate-180"));
		}, { once: !0 }));
		let b = this.contentEl.querySelector("#btnMissingEditFolder"), x = this.contentEl.querySelector("#missingStudentDisplayWrap"), S = this.contentEl.querySelector("#missingStudentEditWrap"), C = this.contentEl.querySelector("#inputMissingEditStudent"), w = this.contentEl.querySelector("#btnMissingApplyStudent"), T = this.contentEl.querySelector("#btnMissingCancelStudent");
		if (b && x && S && C) {
			b.onclick = () => {
				x.classList.add("hidden"), S.classList.remove("hidden"), C.focus(), C.select();
			};
			let e = () => {
				let e = C.value.trim();
				S.classList.add("hidden"), x.classList.remove("hidden"), e && e !== t && this.onRenameFolder(e);
			};
			w && (w.onclick = e), T && (T.onclick = () => {
				C.value = t, S.classList.add("hidden"), x.classList.remove("hidden");
			}), C.onkeydown = (n) => {
				n.key === "Enter" ? (n.preventDefault(), e()) : n.key === "Escape" && (n.preventDefault(), n.stopPropagation(), C.value = t, S.classList.add("hidden"), x.classList.remove("hidden"));
			};
		}
		this.contentEl.querySelectorAll(".btn-missing-date-trigger").forEach((e) => {
			e.onclick = (t) => {
				t.stopPropagation();
				let n = e.closest("div"), r = n ? n.querySelector(".missing-followup-input") : null;
				r && (typeof r.showPicker == "function" ? r.showPicker() : r.click());
			};
		}), this.contentEl.querySelectorAll(".missing-followup-input").forEach((e) => {
			e.onchange = (e) => {
				let t = e.target.getAttribute("data-doc"), n = e.target.value;
				this.onSetFollowup({
					docName: t,
					date: n
				});
			};
		}), this.contentEl.querySelectorAll(".btn-missing-import-file").forEach((e) => {
			e.onclick = (t) => {
				t.stopPropagation();
				let n = e.getAttribute("data-doc");
				this.onImportFile(n);
			};
		}), this.contentEl.querySelectorAll(".btn-present-view-inspect").forEach((e) => {
			e.onclick = (t) => {
				t.stopPropagation();
				let n = parseInt(e.getAttribute("data-doc-idx"), 10), r = o[n];
				r && this.showQuickPreview(r);
			};
		});
	}
};
// tools/rename_tool/rename_tool_ui.js
function pt() {
	if (typeof window < "u") {
		if (window.__TAURI__?.core?.invoke) return window.__TAURI__.core.invoke;
		if (window.__TAURI_INTERNALS__?.invoke) return window.__TAURI_INTERNALS__.invoke;
		if (window.__TAURI__?.invoke) return window.__TAURI__.invoke;
	}
	return null;
}
function mt(e) {
	if (!e) return null;
	if (e._blobUrl) return e._blobUrl;
	if (typeof e.url == "string" && (e.url.startsWith("blob:") || e.url.startsWith("data:"))) return e.url;
	if (e.fileObj && typeof URL < "u" && URL.createObjectURL) try {
		return e._blobUrl = URL.createObjectURL(e.fileObj), e.url = e._blobUrl, e.url;
	} catch {}
	let t = e.path || e.name || "";
	if (typeof window < "u") {
		let n = window.__TAURI__?.core?.convertFileSrc || window.__TAURI__?.tauri?.convertFileSrc || window.__TAURI_INTERNALS__?.convertFileSrc;
		if (typeof n == "function" && t && (t.includes(":") || t.startsWith("/"))) {
			let r = n(t);
			if (r) return e.url = r, r;
		}
	}
	if (t) {
		let n = "http://localhost:3000";
		if (typeof window < "u" && window.location && window.location.origin) {
			let e = window.location.origin;
			!e.startsWith("file:") && !e.includes("tauri") && (n = e);
		}
		let r = `${n}/api/serve-file?path=${encodeURIComponent(t)}`;
		return e.url = e.url || r, r;
	}
	return e.url || null;
}
function ht(e) {
	if (!e) return !0;
	let t = e.toLowerCase().trim();
	return !!(t === "thumbs.db" || t === "ehthumbs.db" || t === "desktop.ini" || t === ".ds_store" || t.startsWith(".") || t.startsWith("~$") || t.endsWith(".tmp") || t.includes(".docmitra_id"));
}
function gt(e) {
	let t = (e || "").toUpperCase().trim();
	return [
		"ADR",
		"PAN",
		"PIC",
		"SIG",
		"VOT",
		"DL",
		"UID",
		"APR"
	].includes(t) ? "bg-blue-600 text-white font-extrabold" : [
		"10M",
		"10P",
		"10MP",
		"11M",
		"12M",
		"12P",
		"12LC",
		"12MP",
		"1YM",
		"2YM",
		"3YM",
		"4YM",
		"PYM",
		"DPC",
		"DEG",
		"REG",
		"INT",
		"CHR",
		"ATM",
		"BNF",
		"BRT"
	].includes(t) ? "bg-emerald-700 text-white font-extrabold" : [
		"CST",
		"VAL",
		"NCL",
		"VLD"
	].includes(t) ? "bg-purple-700 text-white font-extrabold" : [
		"INC",
		"DOM",
		"NAT",
		"DOMNAT",
		"BNK",
		"RAT",
		"EWS"
	].includes(t) ? "bg-amber-600 text-white font-extrabold" : [
		"SDC",
		"PDC",
		"GAP",
		"SLF",
		"PAR",
		"NHC",
		"DIS",
		"PWD",
		"MED",
		"GAZ",
		"MIN",
		"DTH",
		"CETAF",
		"CETSC",
		"SRF",
		"CAP",
		"BON",
		"FEE",
		"ATT",
		"HST"
	].includes(t) ? "bg-slate-700 text-white font-extrabold" : "bg-primary text-on-primary font-extrabold";
}
var _t = j.map((e) => ({
	code: e.primaryShortcut,
	codes: [e.primaryShortcut, ...e.alternateShortcuts || []],
	label: e.outputName,
	canonical: e.outputName,
	keywords: Array.isArray(e.alternateKeywords) ? [...e.alternateKeywords] : []
})), vt = /* @__PURE__ */ new Map();
_t.forEach((e) => {
	vt.set(e.code, e), Array.isArray(e.codes) && e.codes.forEach((t) => {
		vt.has(t) || vt.set(t, e);
	});
});
var yt = {
	"MAHA DBT": [
		"PIC",
		"SIG",
		"ADR",
		"10M",
		"10P",
		"12M",
		"12P",
		"12LC",
		"CST",
		"VAL",
		"NCL",
		"INC",
		"DOM",
		"NAT",
		"BNK",
		"CAP",
		"BON",
		"FEE",
		"ATM",
		"GAP"
	].map((e) => {
		let t = vt.get(e);
		return {
			name: t.canonical,
			code: t.code,
			keywords: [...t.keywords]
		};
	}),
	"SWAYAM DEENDAYAL YOJANA": [
		"PIC",
		"SIG",
		"ADR",
		"10M",
		"10P",
		"12M",
		"12P",
		"12LC",
		"CST",
		"VAL",
		"DOM",
		"INC",
		"BNK",
		"BON",
		"CAP",
		"ATM"
	].map((e) => {
		let t = vt.get(e);
		return {
			name: t.canonical,
			code: t.code,
			keywords: [...t.keywords]
		};
	}),
	"CET CELL": [
		"PIC",
		"SIG",
		"ADR",
		"APR",
		"CAP",
		"10M",
		"10P",
		"12M",
		"12P",
		"12LC",
		"DOM",
		"NAT",
		"CST",
		"VAL",
		"NCL",
		"INC",
		"GAP",
		"MED"
	].map((e) => {
		let t = vt.get(e);
		return {
			name: t.canonical,
			code: t.code,
			keywords: [...t.keywords]
		};
	}),
	"EDUCATIONAL DOCUMENTS": (/* @__PURE__ */ "PIC.SIG.ADR.10M.10P.12M.12P.12LC.CST.VAL.NCL.INC.DOM.NAT.BNK.CAP.BON.FEE.ATM.GAP.APR.MED.PAN.11M.1YM.2YM.3YM.4YM".split(".")).map((e) => {
		let t = vt.get(e);
		return {
			name: t.canonical,
			code: t.code,
			keywords: [...t.keywords]
		};
	}),
	MSBNPE: [
		"PIC",
		"10M",
		"10P",
		"12M",
		"12P",
		"12LC",
		"DOM",
		"NAT",
		"CST",
		"VAL",
		"MED"
	].map((e) => {
		let t = vt.get(e);
		return {
			name: t.canonical,
			code: t.code,
			keywords: [...t.keywords]
		};
	})
}, bt = class {
	constructor() {
		this.state = {
			folder: null,
			subfolders: [],
			currentSubfolderIndex: 0,
			files: [],
			currentIndex: 0,
			studentName: "",
			style: "preserve",
			settings: null,
			documentPresets: null,
			activePreset: "MAHA DBT",
			customShortcuts: [],
			history: [],
			zoom: 100,
			rotation: 0,
			panEnabled: !1,
			splitCompare: !1,
			watcherActive: !0,
			lastMtimeCheck: 0,
			currentPdfPage: 1,
			totalPdfPages: 1,
			activePdfDoc: null,
			activePdfUrl: null,
			isSmartScanning: !1,
			isMissingDocsCollapsed: !0,
			isMissingModalOpen: !1
		}, this._scanAbortController = null, this.missingModal = null, this.shortcuts21 = JSON.parse(JSON.stringify(_t)), this._presetDocsSearchQuery = "", this._shortcutsSearchQuery = "", this._sortOrder = "asc", this._recentMoves = [];
	}
	init() {
		this.state.settings = We(), this.loadPresetsAndSettings();
		let e = localStorage.getItem("docmitra_casing_style");
		this.state.style = e && [
			"upper",
			"title",
			"lower"
		].includes(e.toLowerCase()) ? e.toLowerCase() : "upper", this._bindDOM(), this._bindKeyboardShortcuts(), this._startBackgroundWatcher(), window.addEventListener("storage", (e) => {
			if (e.key === "docmitra_settings" || e.key === "docmitra_casing_style" || e.key === "docmitra_active_preset") {
				this.state.settings = We();
				let e = localStorage.getItem("docmitra_casing_style");
				this.state.style = e && [
					"upper",
					"title",
					"lower"
				].includes(e.toLowerCase()) ? e.toLowerCase() : "upper", this.loadPresetsAndSettings(), this._recalculateTargetNames(!0), this.renderQueue(), this.renderCurrentPreview();
			}
		}), console.info("[DocMitra Renamer] Renamer UI manager initialized."), this.renderQueue(), typeof window < "u" && (window.location.search.includes("test_mode=1") || window.__DOCMITRA_TEST_MODE__) && this._initTestModeData();
	}
	_initTestModeData() {
		console.info("[DocMitra Renamer] Test mode active (?test_mode=1). Loading mock dataset..."), this.loadFolderData({
			name: "Vijay_Ramesh_Yadav",
			path: "E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav",
			files: [
				{
					name: "10th_marksheet.pdf",
					path: "E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav/10th_marksheet.pdf",
					size: 154200,
					ext: ".pdf"
				},
				{
					name: "aadhaar_card_front.jpg",
					path: "E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav/aadhaar_card_front.jpg",
					size: 21e4,
					ext: ".jpg"
				},
				{
					name: "caste_certificate.pdf",
					path: "E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav/caste_certificate.pdf",
					size: 18e4,
					ext: ".pdf"
				},
				{
					name: "12th_hsc_marksheet.pdf",
					path: "E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav/12th_hsc_marksheet.pdf",
					size: 165e3,
					ext: ".pdf"
				},
				{
					name: "domicile_certificate.pdf",
					path: "E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav/domicile_certificate.pdf",
					size: 195e3,
					ext: ".pdf"
				},
				{
					name: "leaving_certificate_tc.pdf",
					path: "E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav/leaving_certificate_tc.pdf",
					size: 14e4,
					ext: ".pdf"
				},
				{
					name: "unrecognized_scan_img_0099.pdf",
					path: "E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav/unrecognized_scan_img_0099.pdf",
					size: 98e3,
					ext: ".pdf"
				}
			]
		});
	}
	_bindDOM() {
		let e = document.getElementById("btnSelectFolder");
		e && e.addEventListener("click", () => this.handleSelectFolder()), document.addEventListener("focusin", (e) => {
			e.target && e.target.tagName === "INPUT" && ![
				"checkbox",
				"radio",
				"range"
			].includes(e.target.type) && (e.target.setAttribute("autocomplete", "new-password"), e.target.setAttribute("autocorrect", "off"), e.target.setAttribute("autocapitalize", "off"), e.target.setAttribute("spellcheck", "false"), e.target.setAttribute("data-form-type", "other"), e.target.setAttribute("data-lpignore", "true"));
		}, !0);
		let t = document.getElementById("chkIncludeFolderName");
		if (t) {
			let e = localStorage.getItem("docmitra_include_folder_name");
			e !== null && (t.checked = e === "true"), t.addEventListener("change", () => {
				localStorage.setItem("docmitra_include_folder_name", String(t.checked)), this._recalculateTargetNames(!0), this.renderQueue(), this.renderCurrentPreview(), this.updateTelemetry();
				let e = t.checked ? "Folder name included in files" : "Folder name removed from files";
				r.show("Filename Setting", e, "info");
			});
		}
		let n = document.getElementById("btnEditFolderName"), i = document.getElementById("btnApplyFolderName"), a = document.getElementById("displayFolderName"), o = document.getElementById("inputEditFolderName");
		if (n && o && a) {
			n.addEventListener("click", () => {
				o.value = this.state.studentName || this.state.folder?.name || "", o.setAttribute("autocomplete", "new-password"), o.setAttribute("autocorrect", "off"), o.setAttribute("autocapitalize", "off"), o.setAttribute("spellcheck", "false"), o.setAttribute("data-form-type", "other"), o.setAttribute("data-lpignore", "true"), a.classList.add("hidden"), n.classList.add("hidden"), o.classList.remove("hidden"), i && i.classList.remove("hidden"), o.focus(), o.select();
			});
			let e = async () => {
				let e = o.value.trim();
				o.classList.add("hidden"), i && i.classList.add("hidden"), a.classList.remove("hidden"), n.classList.remove("hidden"), await this.applyFolderRename(e);
			};
			i && i.addEventListener("click", e), o.addEventListener("keydown", (t) => {
				t.key === "Enter" ? (t.preventDefault(), e()) : t.key === "Escape" && (o.classList.add("hidden"), i && i.classList.add("hidden"), a.classList.remove("hidden"), n.classList.remove("hidden"));
			});
		}
		let s = document.getElementById("btnRenameAll");
		s && s.addEventListener("click", () => this.handleRenameAll());
		let c = document.getElementById("btnUndoRename");
		c && c.addEventListener("click", () => this.handleUndo());
		let l = document.getElementById("btnMoveToDuplicates");
		l && l.addEventListener("click", () => {
			this.getExtraDuplicateFiles().length > 0 ? this.handleMoveAllDuplicates() : this.handleMoveFileToDuplicates();
		});
		let u = document.getElementById("btnUndoSafeMove");
		u && u.addEventListener("click", () => this.handleUndoSafeMove());
		let d = document.getElementById("btnRescanFiles");
		d && d.addEventListener("click", () => this.handleRescanFiles());
		let f = document.getElementById("btnSortQueue");
		f && f.addEventListener("click", () => this.handleSortDocuments());
		let p = document.getElementById("btnSortPreset");
		p && p.addEventListener("click", () => this.handleSortByPreset());
		let m = document.getElementById("btnSaveBatch");
		m && m.addEventListener("click", () => this.handleSaveBatch());
		let h = document.getElementById("btnSmartScanBatch");
		h && h.addEventListener("click", () => this.handleSmartScanBatch());
		let g = document.getElementById("btnRenameMatched");
		g && g.addEventListener("click", () => this.openCrossCheckModal());
		let _ = document.getElementById("btnCloseAddDocModal");
		_ && _.addEventListener("click", () => this.closeAddDocumentModal());
		let v = document.getElementById("btnCancelAddDoc");
		v && v.addEventListener("click", () => this.closeAddDocumentModal());
		let y = document.getElementById("btnSaveAddDoc");
		y && y.addEventListener("click", () => this.handleSaveDocumentType());
		let b = document.getElementById("btnRenameSettings");
		b && b.addEventListener("click", () => this.handleOpenSettingsModal("presets"));
		let x = document.getElementById("btnCloseRenameSettings");
		x && x.addEventListener("click", () => this.handleCloseSettingsModal());
		let S = document.getElementById("btnDoneRenameSettings");
		S && S.addEventListener("click", () => this.handleCloseSettingsModal());
		let C = document.getElementById("tabBtnPresets");
		C && C.addEventListener("click", () => this.renderSettingsModal("presets"));
		let w = document.getElementById("tabBtnShortcuts");
		w && w.addEventListener("click", () => this.renderSettingsModal("shortcuts"));
		let T = document.getElementById("tabBtnLinked");
		T && T.addEventListener("click", () => this.renderSettingsModal("linked"));
		let E = document.getElementById("btnOpenAddLinkRuleModal");
		E && E.addEventListener("click", () => this.openAddLinkRuleModal());
		let D = document.getElementById("btnCloseLinkRuleModal");
		D && D.addEventListener("click", () => this.closeAddLinkRuleModal());
		let O = document.getElementById("btnCancelLinkRuleModal");
		O && O.addEventListener("click", () => this.closeAddLinkRuleModal());
		let k = document.getElementById("btnSaveLinkRule");
		k && k.addEventListener("click", () => this.handleSaveLinkRule());
		let A = document.getElementById("inputSearchLinkedRules");
		A && A.addEventListener("input", (e) => {
			this._linkedRulesSearchQuery = e.target.value, this.renderLinkedRulesTable();
		});
		let j = document.getElementById("selectActivePreset");
		j && j.addEventListener("change", (e) => this.handleSwitchActivePreset(e.target.value));
		let M = document.getElementById("btnNewPreset");
		M && M.addEventListener("click", () => this.handleNewPreset());
		let N = document.getElementById("btnCopyPreset");
		N && N.addEventListener("click", () => this.handleCopyPreset());
		let P = document.getElementById("btnRenamePreset");
		P && P.addEventListener("click", () => this.handleRenamePreset());
		let F = document.getElementById("btnDeletePreset");
		F && F.addEventListener("click", () => this.handleDeletePreset());
		let I = document.getElementById("btnResetPresetsDefault");
		I && I.addEventListener("click", () => this.handleResetPresetsDefault());
		let L = document.getElementById("btnAddDocToPreset");
		L && L.addEventListener("click", () => this.openAddDocumentModal());
		let R = document.getElementById("btnAddNewShortcut");
		R && R.addEventListener("click", () => this.openAddDocumentModal(null, !0));
		let z = document.getElementById("btnAddDocOrShortcut");
		z && z.addEventListener("click", () => {
			let e = this.state.settingsActiveTab === "shortcuts" || document.getElementById("tabContentShortcuts") && !document.getElementById("tabContentShortcuts").classList.contains("hidden");
			this.openAddDocumentModal(null, e);
		}), document.addEventListener("keydown", (e) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
				let t = document.getElementById("modalRenameSettings");
				if (t && !t.classList.contains("hidden")) {
					e.preventDefault();
					let t = document.getElementById("btnAddDocOrShortcut") || document.getElementById("btnAddDocToPreset");
					t && t.click();
				}
			}
		}), document.addEventListener("click", (e) => {
			e.target.closest(".keyword-popover-container") || document.querySelectorAll(".keyword-popover-card:not(.hidden)").forEach((e) => e.classList.add("hidden"));
		});
		let B = document.getElementById("inputSearchPresetDocs");
		B && B.addEventListener("input", (e) => {
			this._presetDocsSearchQuery = e.target.value.trim().toLowerCase(), this.renderPresetDocsTable();
		});
		let V = document.getElementById("inputSearchShortcuts");
		V && V.addEventListener("input", (e) => {
			this._shortcutsSearchQuery = e.target.value.trim().toLowerCase(), this.renderShortcutsTable();
		}), this._initCrossCheckEvents();
		let ee = () => {
			document.querySelectorAll("#casingRadiosGroup label").forEach((e) => {
				let t = e.querySelector("input");
				e.className = t && t.checked ? "flex items-center cursor-pointer text-white bg-primary font-mono-code text-[11px] px-2 py-0.5 rounded shadow-xs select-none font-bold transition-all casing-pill-active" : "flex items-center cursor-pointer text-secondary hover:text-on-surface font-mono-code text-[11px] px-2 py-0.5 rounded transition-all select-none";
			});
		};
		document.querySelectorAll("input[name=\"casingStyleRadio\"]").forEach((e) => {
			e.value === (this.state.style || "upper") && (e.checked = !0), e.addEventListener("change", (e) => {
				if (e.target.checked) {
					let t = e.target.value;
					this.state.style = t, localStorage.setItem("docmitra_casing_style", t), ee();
					for (let e of this.state.files) !e.isRenamed && !e.isKept && (e.userEditedName = U(e.userEditedName || H(e.name), t));
					this._recalculateTargetNames(), this.renderQueue(), this.renderCurrentPreview();
					let n = this.state.files.filter((e) => !e.isRenamed && !e.isKept).length, i = t.toUpperCase() === "UPPER" ? "UPPERCASE" : t.toUpperCase() === "LOWER" ? "LOWERCASE" : "TITLE CASE";
					r.show("Case Style Changed", `Applied ${i} to ${n} pending files`, "info");
				}
			});
		}), ee();
		let W = document.getElementById("btnClearWorkspace");
		W && W.addEventListener("click", () => this.handleClearQueue());
		let G = document.getElementById("btnClearQueue");
		G && G.addEventListener("click", () => this.handleClearQueue());
		let te = document.getElementById("btnEmptySelectFolder");
		te && te.addEventListener("click", () => this.handleSelectFolder());
		let ne = document.getElementById("btnEmptyAddFiles");
		ne && ne.addEventListener("click", () => this.handleAddFiles());
		let re = document.querySelector("#col-queue input");
		re && (re.addEventListener("keydown", (e) => {
			(e.key === "Tab" || e.key === "Enter") && (e.preventDefault(), r.show("Intake Folder Needed", "Press \"Select Folder\" (F2) to choose admission documents.", "info")), /[\\/:*?"<>|]/.test(e.key) && (e.preventDefault(), r.show("Character Not Allowed", `Windows filenames cannot contain ${e.key}`, "warning"));
		}), re.addEventListener("input", (e) => {
			/[\\/:*?"<>|]/.test(e.target.value) && (e.target.value = e.target.value.replace(/[\\/:*?"<>|]/g, ""), r.show("Character Not Allowed", "Illegal characters removed", "warning"));
		})), document.querySelectorAll("#col-queue .grid-cols-3 button").forEach((e) => {
			e.addEventListener("click", () => {
				let t = e.querySelector("span:first-child")?.textContent?.trim() || "", n = e.querySelector("span:last-child")?.textContent?.trim() || "";
				r.show(`Preset Selected: ${t}`, `Press "Select Folder" (F2) to rename documents with ${n}.`, "info");
			});
		}), this._bindPreviewControls();
	}
	_bindKeyboardShortcuts() {
		window.addEventListener("keydown", (e) => {
			let t = document.getElementById("view-bulk-renamer");
			if (!t || t.classList.contains("hidden")) return;
			let n = document.getElementById("settings-modal-overlay");
			if (!n || n.classList.contains("hidden")) {
				if (e.key === "Escape") {
					if (this.missingModal && this.missingModal.isOpen) {
						e.preventDefault(), this.missingModal.quickPreviewEl && !this.missingModal.quickPreviewEl.classList.contains("hidden") ? this.missingModal.closeQuickPreview() : this.missingModal.close();
						return;
					}
					let t = document.getElementById("modalRenameSettings");
					if (t && !t.classList.contains("hidden")) {
						e.preventDefault(), this.handleCloseSettingsModal();
						return;
					}
					let n = document.getElementById("modalAddLinkRule");
					if (n && !n.classList.contains("hidden")) {
						e.preventDefault(), this.closeAddLinkRuleModal();
						return;
					}
					let r = document.getElementById("modalAddDocument");
					if (r && !r.classList.contains("hidden")) {
						e.preventDefault(), this.closeAddDocumentModal();
						return;
					}
					let i = document.getElementById("modalCrossCheck");
					if (i && !i.classList.contains("hidden")) {
						e.preventDefault(), this.closeCrossCheckModal();
						return;
					}
				}
				if (e.key === "F2") e.preventDefault(), this.handleSelectFolder();
				else if (e.key === "F4") e.preventDefault(), this.handleSmartScanBatch();
				else if (e.key === "F8") e.preventDefault(), this.handleRenameAll();
				else if (e.key === "F5") e.preventDefault(), this.handleRescanFiles();
				else if (e.key === "Delete") {
					if (e.target && e.target.tagName === "INPUT" && e.target.id !== "inputRenameTarget") return;
					e.preventDefault();
					let t = this.state.files[this.state.currentIndex];
					t && this.handleMoveFileToDuplicates(t);
				} else if ((e.ctrlKey || e.metaKey) && e.key === "ArrowLeft") e.preventDefault(), this.handlePrevFolder();
				else if ((e.ctrlKey || e.metaKey) && e.key === "ArrowRight") e.preventDefault(), this.handleNextFolder();
				else if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z") && !e.shiftKey && e.target.tagName !== "INPUT") e.preventDefault(), this.handleUndo();
				else if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) e.preventDefault(), this.handleSaveBatch();
				else if ((e.key === "PageDown" || e.key === "PageUp") && this.state.totalPdfPages > 1 && !(e.target && e.target.tagName === "INPUT" && e.target.id !== "inputRenameTarget")) e.preventDefault(), e.key === "PageDown" && this.state.currentPdfPage < this.state.totalPdfPages ? this._renderPdfPage(this.state.currentPdfPage + 1) : e.key === "PageUp" && this.state.currentPdfPage > 1 && this._renderPdfPage(this.state.currentPdfPage - 1);
				else {
					if (e.ctrlKey || e.metaKey) {
						if (e.key === "+" || e.key === "=") {
							e.preventDefault(), this.state.zoom = Math.min(300, this.state.zoom + 20), this._applyPreviewTransform();
							return;
						}
						if (e.key === "-" || e.key === "_") {
							e.preventDefault(), this.state.zoom = Math.max(40, this.state.zoom - 20), this._applyPreviewTransform();
							return;
						}
						if (e.key === "0") {
							e.preventDefault(), this.state.zoom = 100, this._applyPreviewTransform();
							return;
						}
					}
					if ((e.key === "r" || e.key === "R") && !e.ctrlKey && !e.metaKey && !e.altKey) {
						if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable)) return;
						let t = document.getElementById("btnRotateCW");
						if (t) {
							e.preventDefault(), t.click();
							return;
						}
					}
				}
			}
		});
	}
	_bindPreviewControls() {
		let e = document.getElementById("col-preview");
		if (!e) return;
		let t = e.querySelector("button[title*=\"Zoom In\"]"), n = e.querySelector("button[title*=\"Zoom Out\"]"), i = e.querySelector("button[title*=\"Fit to Page\"]") || e.querySelector("button[title*=\"Fit to A4 Width\"]"), a = e.querySelector("button[title*=\"Reset Zoom\"]"), o = e.querySelector("#btnRotateCCW"), s = e.querySelector("#btnRotateCW") || e.querySelector("#btnRenamerRotatePreview"), c = e.querySelector("#btnRotateFlip"), l = e.querySelector("input[type=\"range\"]"), u = e.querySelector("button[title*=\"Fit to A4 Width\"]"), d = e.querySelector("button[title*=\"Pan Hand\"]"), f = e.querySelector("button[title*=\"Split Compare\"]"), p = e.querySelector(".border-t button");
		t && t.addEventListener("click", () => {
			this.state.zoom = Math.min(300, this.state.zoom + 20), l && (l.value = this.state.zoom), this._applyPreviewTransform();
		}), n && n.addEventListener("click", () => {
			this.state.zoom = Math.max(40, this.state.zoom - 20), l && (l.value = this.state.zoom), this._applyPreviewTransform();
		}), i && i.addEventListener("click", () => {
			this.state.zoom = 100, l && (l.value = 100), this._applyPreviewTransform();
		}), l && l.addEventListener("input", (e) => {
			this.state.zoom = Number(e.target.value), this._applyPreviewTransform();
		}), a && a.addEventListener("click", () => {
			this.state.zoom = 100;
			let e = this.state.files[this.state.currentIndex];
			e && (e.rotation = 0), this.state.rotation = 0, l && (l.value = 100), this._applyPreviewTransform();
		});
		let m = async (e, t) => {
			let n = this.state.files[this.state.currentIndex];
			if (!n) {
				this.state.rotation = ((this.state.rotation || 0) + e + 360) % 360, this._applyPreviewTransform();
				return;
			}
			let i = t ? t.innerHTML : null;
			t && (t.disabled = !0, t.innerHTML = "<span class=\"material-symbols-outlined text-[15px] animate-spin\">refresh</span>");
			try {
				let t = n._pdfBytes || n.bytes, i = await C({
					filePath: n.path,
					ext: n.ext || (n.name ? n.name.split(".").pop() : ""),
					bytes: t,
					degrees: e
				});
				if (i.success && i.newBytes) {
					if (n.bytes = i.newBytes, n._pdfBytes = i.newBytes, n._blobUrl = null, n.url) try {
						URL.revokeObjectURL(n.url);
					} catch {}
					let t = (n.ext || n.name.split(".").pop() || "").toLowerCase(), a = t.includes("pdf") ? "application/pdf" : t.includes("png") ? "image/png" : "image/jpeg";
					n.url = URL.createObjectURL(new Blob([i.newBytes], { type: a })), n._blobUrl = n.url, n.rotation = 0, this.state.rotation = 0, this._applyPreviewTransform(), this.renderCurrentPreview();
					let o = e > 0 ? `+${e}` : `${e}`;
					r.show("Document Rotated", `${n.name} rotated ${o}° and saved to disk.`, "success");
				} else n.rotation = ((n.rotation || 0) + e + 360) % 360, this.state.rotation = n.rotation, this._applyPreviewTransform(), r.show("Preview Rotated", i.error || "Rotated in viewport.", "info");
			} catch (t) {
				console.error("[DocMitra Renamer] Rotation failed:", t), n.rotation = ((n.rotation || 0) + e + 360) % 360, this.state.rotation = n.rotation, this._applyPreviewTransform();
			} finally {
				t && i && (t.disabled = !1, t.innerHTML = i);
			}
		};
		o && o.addEventListener("click", () => m(-90, o)), s && s.addEventListener("click", () => m(90, s)), c && c.addEventListener("click", () => m(180, c)), u && u.addEventListener("click", () => {
			this.state.zoom = 120, l && (l.value = 120), this._applyPreviewTransform(), r.show("Fit to A4 Width", "Zoom set to 120% standard document view", "info");
		}), d && d.addEventListener("click", () => {
			this.state.panEnabled = !this.state.panEnabled;
			let t = e.querySelector(".overflow-auto");
			t && (t.classList.toggle("cursor-grab", this.state.panEnabled), t.classList.toggle("bg-primary/5", this.state.panEnabled)), d.classList.toggle("bg-primary/20", this.state.panEnabled), d.classList.toggle("text-primary", this.state.panEnabled), r.show("Pan Hand", this.state.panEnabled ? "Pan mode active: click & drag preview" : "Pan mode disabled", "info");
		});
		let h = e.querySelector(".overflow-auto");
		if (h) {
			let e = !1;
			h.addEventListener("wheel", (t) => {
				if (t.ctrlKey) {
					t.preventDefault();
					let e = t.deltaY < 0 ? 15 : -15;
					this.state.zoom = Math.max(40, Math.min(300, this.state.zoom + e)), l && (l.value = this.state.zoom), this._applyPreviewTransform();
				} else if (this.state.totalPdfPages > 1) {
					if (e) return;
					t.deltaY > 18 ? this.state.currentPdfPage < this.state.totalPdfPages && (t.preventDefault(), e = !0, this._renderPdfPage(this.state.currentPdfPage + 1), setTimeout(() => {
						e = !1;
					}, 260)) : t.deltaY < -18 && this.state.currentPdfPage > 1 && (t.preventDefault(), e = !0, this._renderPdfPage(this.state.currentPdfPage - 1), setTimeout(() => {
						e = !1;
					}, 260));
				}
			}, { passive: !1 });
			let t = !1, n = 0, r = 0, i = 0, a = 0;
			h.addEventListener("mousedown", (e) => {
				this.state.panEnabled && (t = !0, h.classList.add("cursor-grabbing"), n = e.pageX - h.offsetLeft, r = e.pageY - h.offsetTop, i = h.scrollLeft, a = h.scrollTop);
			}), window.addEventListener("mousemove", (e) => {
				if (!t) return;
				e.preventDefault();
				let o = e.pageX - h.offsetLeft, s = e.pageY - h.offsetTop;
				h.scrollLeft = i - (o - n), h.scrollTop = a - (s - r);
			}), window.addEventListener("mouseup", () => {
				t && (t = !1, h.classList.remove("cursor-grabbing"));
			});
		}
		f && f.addEventListener("click", () => {
			this.state.splitCompare = !this.state.splitCompare, f.classList.toggle("bg-primary/20", this.state.splitCompare), f.classList.toggle("text-primary", this.state.splitCompare), this.renderCurrentPreview(), r.show("Split Compare", this.state.splitCompare ? "Split compare mode active" : "Single view restored", "info");
		}), p && p.addEventListener("click", () => {
			this.state.zoom = 100, this.state.rotation = 0, l && (l.value = 100), this._applyPreviewTransform(), r.show("Filters Reset", "Preview display restored to default", "info");
		});
		let g = e.querySelector("#btnPdfPrevPage"), _ = e.querySelector("#btnPdfNextPage"), v = e.querySelector("#renamerPdfPageBadge");
		g && g.addEventListener("click", (e) => {
			e.stopPropagation(), this.state.currentPdfPage > 1 && this._renderPdfPage(this.state.currentPdfPage - 1);
		}), _ && _.addEventListener("click", (e) => {
			e.stopPropagation(), this.state.currentPdfPage < this.state.totalPdfPages && this._renderPdfPage(this.state.currentPdfPage + 1);
		}), v && v.addEventListener("click", (e) => {
			if (e.stopPropagation(), this.state.totalPdfPages > 1) {
				let e = window.prompt(`Jump to Page (1 to ${this.state.totalPdfPages}):`, String(this.state.currentPdfPage));
				if (e) {
					let t = parseInt(e, 10);
					!isNaN(t) && t >= 1 && t <= this.state.totalPdfPages && this._renderPdfPage(t);
				}
			}
		});
	}
	_applyPreviewTransform() {
		let e = document.getElementById("previewContainerStage"), t = this.state.files[this.state.currentIndex], n = t ? t.rotation || 0 : this.state.rotation || 0;
		e && (e.style.transform = `scale(${this.state.zoom / 100}) rotate(${n}deg)`, e.style.transformOrigin = "center center", e.style.transition = "transform 0.15s ease-out");
		let r = document.getElementById("col-preview");
		if (r) {
			let e = r.querySelector("#renamerZoomReadout") || r.querySelector(".font-mono-code.text-label-sm");
			e && (e.textContent = this.state.zoom === 100 ? "Fit" : `${this.state.zoom}%`);
		}
	}
	_startBackgroundWatcher() {
		setInterval(async () => {
			if (this.state.watcherActive && this.state.folder?.path && (typeof window > "u" || window.__TAURI__ || window.__DOCMITRA_HAS_BACKEND__)) try {
				let e = await p(this.state.folder.path);
				if (e.success && Array.isArray(e.files)) {
					let t = e.files.filter((e) => !ht(e.name)), n = new Set(this.state.files.map((e) => e.name)), r = new Set(t.map((e) => e.name)), i = !1;
					if (n.size !== r.size) i = !0;
					else for (let e of r) if (!n.has(e)) {
						i = !0;
						break;
					}
					i && this._syncDiskFiles(t);
				}
			} catch {}
		}, 4e3);
	}
	_syncDiskFiles(e) {
		let t = /* @__PURE__ */ new Map();
		this.state.files.forEach((e) => {
			t.set(e.name, {
				targetName: e.targetName,
				isRenamed: e.isRenamed,
				isKept: e.isKept,
				docType: e.docType,
				isMatched: e.isMatched
			});
		}), this.loadFolderData({
			name: this.state.folder.name,
			path: this.state.folder.path,
			files: e
		}, t);
	}
	async collectFilesRecursively(e, t = 0, n = 4) {
		if (!e || t > n) return [];
		try {
			let r = await p(e);
			if (!r || !r.success) return [];
			let i = (r.files || []).filter((e) => !ht(e.name));
			if (r.subfolders && r.subfolders.length > 0) for (let e of r.subfolders) {
				let r = typeof e == "string" ? e : e.path || "";
				if (r) {
					let e = await this.collectFilesRecursively(r, t + 1, n);
					i = i.concat(e);
				}
			}
			return i;
		} catch {
			return [];
		}
	}
	async handleSelectFolder() {
		if (!this._isSelectingFolder) {
			this._isSelectingFolder = !0, r.show("Opening Folder Picker", "Navigating Windows Explorer...", "info");
			try {
				let e = await d();
				if (!e.success) {
					e.cancelled || r.show("Folder Select Error", e.error || "Failed to select folder", "error");
					return;
				}
				let t = (e.files || []).filter((e) => !ht(e.name));
				if (e.subfolders && e.subfolders.length > 1) {
					this.state.subfolders = e.subfolders, this.state.currentSubfolderIndex = 0, await this.loadSubfolder(0), r.show("Batch Folder Loaded", `${e.subfolders.length} student folders detected`, "success");
					return;
				}
				if (e.subfolders && e.subfolders.length === 1 && t.length === 0) {
					this.state.subfolders = e.subfolders, this.state.currentSubfolderIndex = 0, await this.loadSubfolder(0);
					return;
				}
				if (t.length > 0) {
					e.files = t, this.state.subfolders = e.subfolders || [], this.loadFolderData(e), r.show("Folder Loaded", `${t.length} files found`, "success");
					return;
				}
				r.show("Scanning Nested Folders", "Searching for admission document files...", "info");
				let n = await this.collectFilesRecursively(e.path);
				if (n.length > 0) {
					e.files = n, this.state.subfolders = [], this.loadFolderData(e), r.show("Folder Loaded", `${n.length} files found across subfolders`, "success");
					return;
				}
				r.show("Selected Folder is Empty", "No valid documents found in selected folder or subfolders.", "warning");
			} catch (e) {
				r.show("Folder Error", e.message, "error");
			} finally {
				this._isSelectingFolder = !1;
			}
		}
	}
	async loadSubfolder(e) {
		if (e < 0 || e >= this.state.subfolders.length) return;
		this.state.currentSubfolderIndex = e;
		let t = this.state.subfolders[e], n = typeof t == "string" ? t : t.path || "";
		try {
			let e = await p(n);
			if (e.success) {
				let i = (e.files || []).filter((e) => !ht(e.name));
				i.length === 0 && e.subfolders && e.subfolders.length > 0 && (i = await this.collectFilesRecursively(n)), e.files = i, this.loadFolderData(e), r.show("Student Folder Loaded", e.name || t.name || "Subfolder", "success");
			}
		} catch (e) {
			r.show("Subfolder Error", e.message, "error");
		}
	}
	handlePrevFolder() {
		this.state.subfolders.length === 0 ? r.show("Single Folder Mode", "No parent batch subfolders active.", "info") : this.state.currentSubfolderIndex > 0 ? this.loadSubfolder(this.state.currentSubfolderIndex - 1) : r.show("First Folder", "Already on the first student folder.", "info");
	}
	handleNextFolder() {
		this.state.subfolders.length === 0 ? r.show("Single Folder Mode", "No parent batch subfolders active.", "info") : this.state.currentSubfolderIndex < this.state.subfolders.length - 1 ? this.loadSubfolder(this.state.currentSubfolderIndex + 1) : r.show("Last Folder", "Already on the last student folder.", "info");
	}
	async handleAddFiles() {
		if (!this._isAddingFiles) {
			this._isAddingFiles = !0, r.show("Opening File Picker", "Select files to append in-place...", "info");
			try {
				let e = await f("All Supported Files (*.pdf;*.jpg;*.jpeg;*.png;*.docx)|*.pdf;*.jpg;*.jpeg;*.png;*.docx|All Files (*.*)|*.*", "Select Files to Add");
				if (!e.success) return;
				let t = (e.files || []).filter((e) => !ht(e.name));
				if (t.length === 0) {
					r.show("No Files Selected", "0 valid documents selected.", "info");
					return;
				}
				this.state.folder?.path;
				let n = new Set(this.state.files.map((e) => e.targetName)), i = t.map((e, t) => {
					let r = e.ext || V(e.name), i = H(e.name), a = ye(e.name, this.state.studentName, this.state.settings?.groups, this.getAllPresetDocuments()), o = a.docType, s = a.confidence >= 50, c = i;
					c = o ? W(o, this.state.studentName, this.state.settings?.groups, this.state.style) : W(i, this.state.studentName, null, this.state.style);
					let l = te(c.endsWith(r) ? c : c + r, e.name, n, this.state.studentName);
					n.add(l);
					let u = a.confidence;
					return i.toUpperCase() === H(c).toUpperCase() && (u = 100), {
						id: `file_append_${Date.now()}_${t}`,
						name: e.name,
						path: e.path,
						size: e.size || 0,
						ext: r,
						fileObj: e.fileObj || null,
						url: mt(e),
						docType: o,
						smartDocType: o,
						smartConfidence: u,
						isMatched: s,
						suggestedName: l,
						targetName: l,
						status: s ? u >= 80 ? "matched" : "needs_review" : "unmatched",
						isRenamed: !1,
						isKept: !1,
						rotation: 0,
						isScanning: !1
					};
				});
				this.state.files.push(...i), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), r.show("Files Appended", `${i.length} files added to queue in-place`, "success"), i.length > 0 && this.handleSmartScanBatch();
			} catch (e) {
				r.show("Add Files Error", e.message, "error");
			} finally {
				this._isAddingFiles = !1;
			}
		}
	}
	handleOpenInExplorer() {
		this.state.folder?.path ? (b(this.state.folder.path), r.show("Opening Windows Explorer", this.state.folder.path, "info")) : r.show("No Active Folder", "Please select a folder first.", "warning");
	}
	getEffectiveStudentName() {
		let e = document.getElementById("chkIncludeFolderName");
		return e && !e.checked ? "" : this.state.studentName || "";
	}
	formatCustomTypedName(e, t, n = "upper") {
		let r = H((e || "").trim());
		if (!r) return "";
		let i = r;
		if (t && t.trim()) {
			let e = t.trim().replace(/[_\-]+/g, " ").replace(/\s+/g, " "), n = r.replace(/[_\-]+/g, " ").replace(/\s+/g, " "), a = e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
			i = RegExp(`(^|\\s)${a}(\\s|$)`, "i").test(n) ? r : `${r} ${e}`;
		}
		return U(i, n);
	}
	loadFolderData(e, t = null) {
		let n = e.path || "", i = e.name || (n ? n.split(/[\\/]/).pop() : "Selected Folder"), a = i.replace(/\.[a-zA-Z0-9]+$/i, "").replace(/^(?:roll\s*no\.?|student|candidate|sr\.?\s*no\.?)\s*[\d\w]*[\s_\.\-]+/i, "").replace(/^[0-9]+[_\.\s-]+/, "").replace(/\s*[\(\[][^\)\]]*(?:final|new|copy|admission|cet|dbt|\d{4})[^\)\]]*[\)\]]/gi, "").trim(), o = a.replace(/\.[a-zA-Z0-9]+$/i, "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
		/^\d+$/.test(o) && (o = "");
		let s = /\b(20\d{2}|batch|admission|documents?|docs|folder|new folder|scan|gnm|anm|cet|college|backup)\b/i.test(o || a);
		this.state.folder = {
			name: i,
			path: n,
			nativePath: n,
			isBatchFolder: s
		}, this.state.studentName = o;
		let c = document.getElementById("displayFolderName");
		c && (c.textContent = a || "Selected Folder", c.title = n || a);
		let l = document.getElementById("badgeBatchFolder");
		l && l.classList.toggle("hidden", !s), s && r.show("Batch Name Detected", "Folder contains batch/administrative keywords. Verify student name before renaming.", "warning");
		let u = document.getElementById("inputEditFolderName");
		u && (u.value = o || a);
		let d = (e.files || []).filter((e) => !ht(e.name)), f = /* @__PURE__ */ new Set(), p = this.getEffectiveStudentName();
		this.state.files = d.map((e, r) => {
			let i = e.ext || V(e.name), a = H(e.name), o = t ? t.get(e.name) : null;
			if (o) return f.add(o.targetName), {
				id: `file_${r}_${Date.now()}`,
				name: e.name,
				path: e.path || `${n}/${e.name}`,
				size: e.size || 0,
				dateCreated: e.ctime || e.birthtime || e.dateCreated || e.lastModified || Date.now(),
				dateModified: e.lastModified || e.fileObj?.lastModified || e.dateModified || e.modified || Date.now(),
				ext: i,
				fileObj: e.fileObj || null,
				url: mt(e),
				docType: o.docType,
				isMatched: o.isMatched,
				suggestedName: o.targetName,
				targetName: o.targetName,
				status: o.isRenamed ? "renamed" : o.isKept ? "kept" : o.isMatched ? "matched" : "pending",
				isRenamed: o.isRenamed,
				isKept: o.isKept
			};
			let s = ye(e.name, p, this.state.settings?.groups, this.getAllPresetDocuments()), c = s.docType, l = s.confidence >= 50, u = a;
			u = c ? W(c, p, this.state.settings?.groups, this.state.style) : W(a, p, null, this.state.style);
			let d = te(u.endsWith(i) ? u : u + i, e.name, f, p);
			f.add(d);
			let m = s.confidence;
			return a.toUpperCase() === H(u).toUpperCase() && (m = 100), {
				id: `file_${r}_${Date.now()}`,
				name: e.name,
				path: e.path || `${n}/${e.name}`,
				size: e.size || 0,
				dateCreated: e.ctime || e.birthtime || e.dateCreated || e.lastModified || Date.now(),
				dateModified: e.lastModified || e.fileObj?.lastModified || e.dateModified || e.modified || Date.now(),
				ext: i,
				fileObj: e.fileObj || null,
				url: mt(e),
				docType: c,
				smartDocType: c,
				smartConfidence: m,
				isMatched: l,
				suggestedName: d,
				targetName: d,
				status: l ? m >= 80 ? "matched" : "needs_review" : "unmatched",
				isRenamed: !1,
				isKept: !1,
				rotation: 0,
				isScanning: !1
			};
		}), this._scanAbortController &&= (this._scanAbortController.abort(), null), this.state.currentIndex = 0, this.state.rotation = 0, this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.state.files.length > 0 && (this.handleSmartScanBatch(), this._computeDuplicateHashesAsync());
	}
	async _computeDuplicateHashesAsync() {
		if (!this.state.files || this.state.files.length === 0) return;
		let e = /* @__PURE__ */ new Map();
		this.state.files.forEach((t) => {
			let n = Number(t.size) || 0, r = (t.ext || V(t.name) || "").toLowerCase();
			if (n > 0 && r) {
				let i = `${n}_${r}`;
				e.has(i) || e.set(i, []), e.get(i).push(t);
			}
		});
		let t = [];
		if (e.forEach((e) => {
			e.length >= 2 && e.forEach((e) => {
				e.sha256 || t.push(e);
			});
		}), t.length === 0) return;
		let n = pt(), r = !1;
		for (let e of t) try {
			let t = null;
			if (e.fileObj && typeof e.fileObj.arrayBuffer == "function") t = await e.fileObj.arrayBuffer();
			else if (e.path && n) {
				let r = await n("read_binary_file", { path: e.path });
				r && (t = new Uint8Array(r).buffer);
			}
			if (t && typeof crypto < "u" && crypto.subtle) {
				let n = await crypto.subtle.digest("SHA-256", t);
				e.sha256 = Array.from(new Uint8Array(n)).map((e) => e.toString(16).padStart(2, "0")).join(""), r = !0;
			}
		} catch {}
		if (r) {
			this.renderQueue();
			let e = document.getElementById("modalCrossCheck");
			e && !e.classList.contains("hidden") && this._renderCrossCheckRows();
		}
	}
	_recalculateTargetNames(e = !1) {
		let t = /* @__PURE__ */ new Set();
		for (let e of this.state.files) (e.isRenamed || e.isKept) && t.add(e.targetName || e.name);
		let n = this.getEffectiveStudentName(), r = this.getAllPresetDocuments();
		for (let i of this.state.files) if (!i.isRenamed && !i.isKept) {
			if (e || !i.isMatched) {
				let e = ye(i.name, n, this.state.settings?.groups, r);
				e.confidence >= 50 && (i.docType = e.docType, i.smartDocType = e.docType, i.smartConfidence = e.confidence, i.isMatched = !0, i.status = e.confidence >= 80 ? "matched" : "needs_review");
			}
			i.docType && (i.docType = U(i.docType, this.state.style), i.smartDocType = U(i.smartDocType || i.docType, this.state.style)), i.hasUserEdited && i.userEditedName && (i.userEditedName = U(i.userEditedName, this.state.style));
			let a = i.docType || H(i.name), o = i.ext || ("." + i.name.split(".").pop()).toLowerCase(), s = i.hasUserEdited && i.userEditedName ? i.userEditedName : W(a, n, this.state.settings?.groups, this.state.style), c = te(s.endsWith(o) ? s : `${s}${o}`, i.name, t, n);
			t.add(c), i.targetName = c, H(i.name).toUpperCase() === H(s).toUpperCase() && (i.smartConfidence = 100);
		}
	}
	updateTelemetry() {
		let e = this.state.files.length, t = this.state.files.filter((e) => e.isMatched || e.isRenamed || e.isKept).length, n = e - t, i = e > 0 ? Math.round(t / e * 100) : 0, a = document.getElementById("activeFolderPath");
		if (a) {
			for (; a.firstChild;) a.removeChild(a.firstChild);
			if (this.state.folder?.path) {
				a.title = this.state.folder.path;
				let e = this.state.folder.path.replace(/\\/g, "/"), t = e.split("/").filter(Boolean), n = [], i = "";
				t.forEach((t, r) => {
					i = r === 0 && (t.includes(":") || e.startsWith("/")) ? t : i ? `${i}/${t}` : t, n.push(i);
				});
				let o = [];
				o = t.length > 3 ? [
					{
						seg: t[0],
						path: n[0],
						isLast: !1
					},
					{
						isEllipsis: !0,
						title: n.slice(1, t.length - 2).join(" / ")
					},
					{
						seg: t[t.length - 2],
						path: n[t.length - 2],
						isLast: !1
					},
					{
						seg: t[t.length - 1],
						path: n[t.length - 1],
						isLast: !0
					}
				] : t.map((e, r) => ({
					seg: e,
					path: n[r],
					isLast: r === t.length - 1
				})), o.forEach((e, t) => {
					if (e.isEllipsis) {
						let t = document.createElement("span");
						t.className = "text-secondary/70 font-mono-code px-1 py-0.5 rounded hover:bg-surface-container cursor-default select-none text-[11px]", t.textContent = "...", t.title = `Intermediate folders: ${e.title}`, a.appendChild(t);
					} else {
						let t = document.createElement("span");
						t.className = e.isLast ? "text-on-surface font-bold truncate select-text px-1 py-0.5 rounded" : "text-secondary hover:text-primary transition-colors cursor-pointer px-1 py-0.5 rounded hover:bg-surface-container", t.textContent = e.seg, t.title = e.isLast ? e.path : `Click to jump to parent folder: ${e.path}`, e.isLast || t.addEventListener("click", async (t) => {
							t.stopPropagation(), r.show("Navigating Folder", `Opening ${e.path}...`, "info");
							let n = await p(e.path);
							n && n.success ? (this.loadFolderData(n), r.show("Navigated to Folder", e.path, "success")) : r.show("Navigation Failed", n?.error || "Could not read directory", "error");
						}), a.appendChild(t);
					}
					if (t < o.length - 1) {
						let e = document.createElement("span");
						e.className = "text-outline-variant/60 mx-0.5 select-none font-normal text-[10px]", e.textContent = ">", a.appendChild(e);
					}
				});
			} else a.textContent = "No folder selected";
		}
		let o = document.getElementById("folderCounterPill");
		o && (o.textContent = this.state.subfolders.length > 0 ? `Folder ${this.state.currentSubfolderIndex + 1} of ${this.state.subfolders.length}` : e > 0 ? "Folder 1 of 1" : "Folder 0 of 0");
		let s = document.getElementById("telemetryTotalFiles");
		s && (s.textContent = String(e));
		let c = document.getElementById("telemetryReadyFiles");
		c && (c.textContent = `${t} (${i}%)`);
		let l = document.getElementById("telemetryUnmatchedFiles");
		l && (l.textContent = String(n));
		let u = document.getElementById("btnRenameAll");
		if (u) {
			let e = this.state.files.filter((e) => !e.isRenamed && (e.targetName && e.targetName !== e.name || e.rotation && e.rotation % 360 != 0)), t = u.querySelector(".font-bold");
			t && (t.textContent = `Rename All (${e.length} Files)`);
		}
		let d = document.getElementById("btnRenameMatched");
		if (d) {
			let e = d.querySelector("span:not(.material-symbols-outlined)");
			e && (e.textContent = "Bulk Rename"), d.disabled = this.state.files.length === 0;
		}
		let f = document.getElementById("btnMoveToDuplicates"), m = document.getElementById("moveDuplicatesLabel");
		if (f) {
			let e = this.getExtraDuplicateFiles();
			e.length > 0 ? (m && (m.textContent = `Move Duplicates (${e.length})`), f.classList.add("bg-rose-950/80", "hover:bg-rose-900", "border-rose-700/80", "text-rose-200"), f.classList.remove("bg-slate-800", "hover:bg-slate-700", "border-slate-700", "text-slate-200"), f.title = `Bulk move ${e.length} extra duplicate copies to "Duplicate Files" subfolder`) : (m && (m.textContent = "Move Duplicates"), f.classList.remove("bg-rose-950/80", "hover:bg-rose-900", "border-rose-700/80", "text-rose-200"), f.classList.add("bg-slate-800", "hover:bg-slate-700", "border-slate-700", "text-slate-200"), f.title = "No extra duplicate copies found");
		}
		let h = document.getElementById("btnUndoSafeMove");
		h && (this._recentMoves && this._recentMoves.length > 0 ? (h.classList.remove("opacity-40", "cursor-not-allowed"), h.classList.add("opacity-100", "cursor-pointer"), h.disabled = !1, h.title = "Undo last move (Restore moved document from \"Duplicate Files\")") : (h.classList.add("opacity-40", "cursor-not-allowed"), h.classList.remove("opacity-100", "cursor-pointer"), h.disabled = !0, h.title = "No recently moved files to undo"));
	}
	renderQueue() {
		let e = document.getElementById("col-queue");
		if (!e) return;
		for (; e.firstChild;) e.removeChild(e.firstChild);
		let t = document.createElement("div");
		if (t.className = "flex flex-col gap-space-sm overflow-y-auto pr-1 flex-1 min-h-0 custom-pan-scroll pan-grab-active queue-scroll-area", this.state.files.length === 0) {
			let n = document.createElement("div");
			n.className = "flex flex-col gap-space-xs shrink-0 select-none";
			let r = document.createElement("div");
			r.className = "flex items-center justify-between px-1 text-label-sm";
			let i = document.createElement("div");
			i.className = "flex items-center gap-2";
			let a = document.createElement("span");
			a.className = "px-2 py-0.5 rounded bg-surface-container-high text-secondary font-bold text-[11px] flex items-center gap-1.5 shadow-xs";
			let o = document.createElement("span");
			o.className = "material-symbols-outlined text-[13px]", o.textContent = "edit_document", a.appendChild(o), a.appendChild(document.createTextNode("Standby (0 / 0)")), i.appendChild(a), r.appendChild(i), n.appendChild(r);
			let s = document.createElement("div");
			s.className = "p-space-sm bg-surface-container-lowest rounded-xl border border-outline-variant/30 shadow-xs flex flex-col gap-2 relative";
			let c = document.createElement("div");
			c.className = "flex items-center justify-between text-label-sm";
			let l = document.createElement("label");
			l.className = "font-bold text-on-surface text-[12px]", l.textContent = "Rename To:", c.appendChild(l);
			let u = document.createElement("span");
			u.className = "text-[11px] text-secondary font-mono-code", u.textContent = "Awaiting intake files", c.appendChild(u), s.appendChild(c);
			let d = document.createElement("div");
			d.className = "h-9 w-full rounded-lg bg-surface-container/60 border border-outline-variant/30 px-3 flex items-center justify-between text-secondary/40 font-mono-code text-[12px]";
			let f = document.createElement("span");
			f.className = "italic text-secondary/50", f.textContent = "Select student folder (F2) to rename...", d.appendChild(f), s.appendChild(d), n.appendChild(s), t.appendChild(n);
			let p = document.createElement("div");
			p.className = "flex flex-col gap-1.5 pt-2 select-none";
			let m = document.createElement("div");
			m.className = "flex items-center justify-between px-1 text-label-sm pb-1";
			let h = document.createElement("span");
			h.className = "font-bold text-on-surface text-[12px]", h.textContent = "ALL LOADED DOCUMENTS (0 / 0 Done)", m.appendChild(h);
			let g = document.createElement("span");
			g.className = "text-secondary text-[11px] font-mono-code", g.textContent = "Standby", m.appendChild(g), p.appendChild(m);
			for (let e = 1; e <= 5; e++) {
				let t = document.createElement("div");
				t.className = "p-2 rounded-lg border border-outline-variant/20 bg-surface-container-lowest/50 flex items-center justify-between gap-2 opacity-50";
				let n = document.createElement("div");
				n.className = "flex items-center gap-2 flex-1 min-w-0";
				let r = document.createElement("span");
				r.className = "w-5 h-5 rounded bg-surface-container text-secondary text-[10px] font-mono-code font-bold flex items-center justify-center shrink-0", r.textContent = String(e), n.appendChild(r);
				let i = document.createElement("div");
				i.className = "h-3 rounded bg-slate-300 dark:bg-slate-700/60 skeleton-bar flex-1 max-w-[160px]", n.appendChild(i), t.appendChild(n), p.appendChild(t);
			}
			t.appendChild(p), e.appendChild(t);
			let _ = document.getElementById("utilityScrollArea");
			_ && this.renderUtilityPanel(_);
			return;
		}
		let n = this.state.files[this.state.currentIndex];
		if (n) {
			let e = document.createElement("div");
			e.className = "flex flex-col gap-space-xs shrink-0";
			let i = document.createElement("div");
			i.className = "flex items-center justify-between px-1 text-label-sm";
			let a = document.createElement("div");
			a.className = "flex items-center gap-2";
			let o = document.createElement("span");
			o.className = "px-2.5 py-1 rounded bg-primary text-on-primary font-bold text-[11px] flex items-center gap-1.5 shadow-sm";
			let s = document.createElement("span");
			s.className = "material-symbols-outlined text-[14px]", s.textContent = "edit_document", o.appendChild(s);
			let c = document.createTextNode(`Editing ${this.state.currentIndex + 1} of ${this.state.files.length}`);
			o.appendChild(c), a.appendChild(o), i.appendChild(a);
			let l = document.createElement("div");
			l.className = "flex items-center gap-1.5";
			let u = document.createElement("span");
			u.id = "activeFileLiveBadge", n.status === "needs_review" ? (u.className = "confidence-badge confidence-badge-med", u.textContent = "🟡 Needs Review") : n.smartConfidence !== void 0 && n.smartConfidence >= 50 ? n.smartConfidence >= 80 ? (u.className = "confidence-badge confidence-badge-high", u.textContent = `🟢 ${n.smartConfidence}% ${n.smartDocType || n.docType || "DOCUMENT"}`) : (u.className = "confidence-badge confidence-badge-med", u.textContent = `🟡 ${n.smartConfidence}% ${n.smartDocType || n.docType || "DOCUMENT"}`) : n.isMatched && n.docType ? (u.className = "confidence-badge confidence-badge-high", u.textContent = `🟢 Matched: ${n.docType}`) : (u.className = "confidence-badge confidence-badge-low", u.textContent = "🔴 Unmatched"), l.appendChild(u);
			let d = H(n.name), f = H(n.targetName || n.suggestedName || "");
			if (f && d.toLowerCase() !== f.toLowerCase()) {
				let e = de(d, f);
				if (e >= .4 && e < .99) {
					let t = Math.round((1 - e) * 100), n = document.createElement("span");
					n.className = "px-1.5 py-0.5 rounded text-[10px] font-mono-code font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30", n.textContent = `~${t}% Typo/Diff`, l.appendChild(n);
				}
			}
			i.appendChild(l), e.appendChild(i);
			let p = document.createElement("article");
			p.className = "bg-surface-container-lowest rounded-xl shadow-sm p-3 flex flex-col gap-2.5 border border-outline-variant/30 border-l-4 border-l-primary relative";
			let m = document.createElement("div");
			m.className = "flex items-center gap-1.5 text-[11px] font-mono-code text-secondary w-full min-w-0 overflow-hidden";
			let h = document.createElement("span");
			h.className = "shrink-0 select-none text-secondary", h.textContent = "Original:", m.appendChild(h);
			let g = document.createElement("strong");
			g.className = "text-on-surface truncate min-w-0 flex-1 cursor-pointer hover:underline hover:text-primary transition-colors font-medium", g.title = "Click to reset input to original name", g.textContent = H(n.name), g.addEventListener("click", () => {
				let e = H(n.name);
				delete n.userEditedName, n.hasUserEdited = !1, n.targetName = n.name, w.value = e, this.updateTelemetry(), this.renderCoreShortcuts(""), r.show("Input Reset", e, "info");
			}), m.appendChild(g), p.appendChild(m);
			let _ = document.createElement("div");
			_.className = "flex flex-col gap-1.5";
			let v = document.createElement("div");
			v.className = "flex items-center justify-between font-label-sm font-semibold";
			let y = document.createElement("label");
			y.className = "text-on-surface font-bold text-[13px]", y.textContent = "Rename To:", v.appendChild(y);
			let b = document.createElement("span");
			b.className = "text-secondary text-[11px] flex items-center gap-1", b.appendChild(document.createTextNode("Press "));
			let x = document.createElement("kbd");
			x.className = "px-1.5 py-0.5 rounded bg-surface-container font-mono-code text-[10px] text-on-surface font-bold border border-outline-variant/40", x.textContent = "Tab", b.appendChild(x), b.appendChild(document.createTextNode(" or "));
			let S = document.createElement("kbd");
			S.className = "px-1.5 py-0.5 rounded bg-surface-container font-mono-code text-[10px] text-on-surface font-bold border border-outline-variant/40", S.textContent = "Enter", b.appendChild(S), b.appendChild(document.createTextNode(" to save & next")), v.appendChild(b), _.appendChild(v);
			let C = document.createElement("div");
			C.className = "relative flex items-center w-full shadow-sm";
			let w = document.createElement("input");
			w.id = "inputRenameTarget", w.type = "text", w.autocomplete = "new-password", w.setAttribute("autocomplete", "new-password"), w.setAttribute("autocorrect", "off"), w.setAttribute("autocapitalize", "off"), w.setAttribute("spellcheck", "false"), w.setAttribute("name", `docmitra_rename_${Date.now()}`), w.className = "w-full h-10 px-3 rounded-lg bg-surface-container-lowest font-mono-code text-[13px] text-on-surface font-semibold border-2 border-primary focus:ring-1 focus:ring-primary outline-none transition-all shadow-xs", w.value = U(n.userEditedName === void 0 ? n.targetName ? H(n.targetName) : H(n.name) : n.userEditedName, this.state.style || "upper"), w.addEventListener("keydown", (e) => {
				if (e.key === "Delete") e.preventDefault(), this.handleMoveFileToDuplicates(n);
				else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.preventDefault(), this.handleRenameSingleFile(n);
				else if (e.key === "Tab" && !e.shiftKey) {
					e.preventDefault();
					let t = w.value.trim(), r = this.getEffectiveStudentName(), i = this.resolveShortcut(t);
					if (i) {
						let e = W(i.canonical || i.label, r, this.state.settings?.groups, this.state.style).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim();
						w.value = e, this.handleConfirmCurrentName(e);
					} else {
						let e = (t || n.targetName || n.suggestedName || H(n.name)).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim(), i = this.formatCustomTypedName(e, r, this.state.style);
						w.value = i, this.handleConfirmCurrentName(i);
					}
				} else if (e.key === "Tab" && e.shiftKey) e.preventDefault(), this.handleNavigateBackward();
				else if (e.key === "Enter") {
					e.preventDefault();
					let t = w.value.trim(), r = this.getEffectiveStudentName(), i = this.resolveShortcut(t);
					if (i) {
						let e = W(i.canonical || i.label, r, this.state.settings?.groups, this.state.style).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim();
						w.value = e, this.handleConfirmCurrentName(e);
					} else {
						let e = (t || n.targetName || n.suggestedName || H(n.name)).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim(), i = this.formatCustomTypedName(e, r, this.state.style);
						w.value = i, this.handleConfirmCurrentName(i);
					}
				} else /[\\/:*?"<>|]/.test(e.key) && (e.preventDefault(), r.show("Character Not Allowed", `Windows filenames cannot contain ${e.key}`, "warning"));
			}), w.addEventListener("input", (e) => {
				let t = e.target.value;
				/[\\/:*?"<>|]/.test(t) && (t = t.replace(/[\\/:*?"<>|]/g, ""), e.target.value = t, r.show("Character Not Allowed", "Illegal Windows filename characters removed", "warning")), n.hasUserEdited = !0, n.userEditedName = t;
				let i = n.ext || V(n.name), a = t.replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim(), o = document.getElementById("activeFileLiveBadge");
				if (!a) {
					n.targetName = n.name, n.docType = null, n.isMatched = !1, o && (o.className = "confidence-badge confidence-badge-low", o.textContent = "🔴 Unmatched"), this.updateTelemetry(), this.renderCoreShortcuts("");
					return;
				}
				let s = a.replace(/\s+/g, "").toLowerCase(), c = this.resolveShortcut(a) || this.resolveShortcut(s);
				if (c) {
					let e = c.canonical || c.label;
					n.docType = e, n.isMatched = !0, o && (o.className = "confidence-badge confidence-badge-high", o.textContent = `🟢 Matched: ${e}`);
					let t = W(e, this.getEffectiveStudentName(), this.state.settings?.groups, this.state.style).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim();
					n.targetName = `${t}${i}`;
				} else {
					n.docType = a, n.isMatched = !1, o && (o.className = "confidence-badge confidence-badge-med", o.textContent = `✏️ Custom: ${a}`);
					let e = this.getEffectiveStudentName(), t = this.formatCustomTypedName(a, e, this.state.style);
					n.targetName = `${t}${i}`;
				}
				this.updateTelemetry();
				let l = document.querySelector("#previewContainerStage .font-headline-sm");
				l && (l.textContent = H(n.targetName)), this.renderCoreShortcuts(t);
			}), C.appendChild(w), _.appendChild(C), p.appendChild(_), e.appendChild(p), t.appendChild(e), requestAnimationFrame(() => {
				w.focus(), w.select(), e.scrollIntoView({
					behavior: "smooth",
					block: "start"
				}), this.renderCoreShortcuts(w.value);
			});
		}
		let i = document.createElement("div");
		i.className = "flex flex-col gap-1.5 pt-1.5 flex-1 min-h-0 select-none";
		let a = document.createElement("div");
		a.className = "flex items-center justify-between px-2 py-1 rounded bg-surface-container border border-outline-variant/40 text-[11px] font-mono-code text-secondary shrink-0";
		let o = document.createElement("div");
		o.className = "flex items-center gap-1.5 text-primary font-semibold";
		let s = document.createElement("span");
		s.className = "material-symbols-outlined text-[15px]", s.textContent = "format_list_bulleted", o.appendChild(s), o.appendChild(document.createTextNode("ALL LOADED DOCUMENTS")), a.appendChild(o);
		let c = this.state.files.filter((e) => e.isRenamed).length, l = document.createElement("span");
		l.className = "text-[10px] text-secondary font-medium", l.textContent = `${c} / ${this.state.files.length} Done`, a.appendChild(l), i.appendChild(a);
		let u = document.createElement("div");
		u.className = "flex flex-col gap-1 overflow-y-auto pr-0.5 custom-pan-scroll flex-1";
		let d = Te(this.state.files);
		this.state.files.forEach((e, t) => {
			let n = t === this.state.currentIndex, r = !!e.isRenamed, i = document.createElement("article");
			i.dataset.index = String(t), i.className = n ? "h-8 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/50 ring-1 ring-primary/30 shadow-xs flex items-center justify-between gap-2 transition-all cursor-pointer shrink-0 font-semibold active-queue-item" : r ? "h-8 px-2.5 py-1 rounded-lg bg-surface-container-lowest/80 border border-emerald-500/30 shadow-xs flex items-center justify-between gap-2 hover:bg-surface-container-low transition-colors cursor-pointer shrink-0 text-secondary" : "h-8 px-2.5 py-1 rounded-lg bg-surface-container-lowest shadow-xs flex items-center justify-between gap-2 hover:bg-surface-container-low transition-colors border border-outline-variant/30 cursor-pointer shrink-0", i.title = `Original: ${H(e.name)}\nTarget: ${H(e.targetName || e.name)} (Click to jump & edit)`, i.addEventListener("click", () => {
				this.state.currentIndex = t, this.renderQueue(), this.renderCurrentPreview();
			});
			let a = document.createElement("div");
			a.className = "flex items-center gap-1.5 min-w-0 flex-1";
			let o = document.createElement("span");
			o.className = r ? "w-4 h-4 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-mono-code font-bold text-[10px] flex items-center justify-center shrink-0 border border-emerald-300 dark:border-emerald-700" : n ? "w-4 h-4 rounded bg-primary text-on-primary font-mono-code font-bold text-[10px] flex items-center justify-center shrink-0 shadow-2xs" : "w-4 h-4 rounded bg-surface-container text-secondary font-mono-code font-bold text-[10px] flex items-center justify-center shrink-0", o.textContent = String(t + 1), a.appendChild(o);
			let s = document.createElement("span");
			s.className = n ? "font-mono-code text-[11px] text-primary font-bold truncate flex-1 min-w-0" : r ? "font-mono-code text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold truncate flex-1 min-w-0" : "font-mono-code text-[11px] text-on-surface font-medium truncate flex-1 min-w-0", s.textContent = H(r ? e.name : e.hasUserEdited && e.targetName ? e.targetName : U(H(e.name), this.state.style)), a.appendChild(s), i.appendChild(a), this.getShortCodeForDoc(e.smartDocType || e.docType);
			let c = e.smartConfidence === void 0 ? e.isMatched ? 90 : 0 : e.smartConfidence, l = d.get(e.id || e.name), f = l ? l.status : null;
			if (f === "confirmed") {
				let e = document.createElement("span");
				e.className = "confidence-badge badge-dup-confirmed shrink-0 text-[10px] px-1.5 py-0.5 select-none", e.textContent = "Duplicate", e.title = "Confirmed Duplicate (100% Identical or Copy Suffix Collision)", i.appendChild(e);
			} else if (f === "probable") {
				let e = document.createElement("span");
				e.className = "confidence-badge badge-dup-probable shrink-0 text-[10px] px-1.5 py-0.5 select-none", e.textContent = "50% Dup", e.title = "Probable Duplicate (Exact same byte size & file extension)", i.appendChild(e);
			}
			if (e.isScanning) {
				let e = document.createElement("span");
				e.className = "confidence-badge bg-primary/20 text-primary flex items-center gap-1 font-bold shrink-0 text-[10px] px-1.5 py-0.5";
				let t = document.createElement("span");
				t.className = "material-symbols-outlined text-[11px] animate-spin", t.textContent = "sync", e.appendChild(t), e.appendChild(document.createTextNode("SCANNING")), i.appendChild(e);
			} else if (r) {
				let e = document.createElement("span");
				e.className = "confidence-badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold shrink-0 text-[10px] px-1.5 py-0.5", e.textContent = "✓", i.appendChild(e);
			} else if (c >= 30) {
				let e = document.createElement("span");
				c >= 80 ? (e.className = "confidence-badge confidence-badge-high shrink-0 text-[10px] px-1.5 py-0.5", e.textContent = `🟢 ${c}%`) : (e.className = "confidence-badge confidence-badge-med shrink-0 text-[10px] px-1.5 py-0.5", e.textContent = `🟡 ${c}%`), i.appendChild(e);
			} else {
				let e = document.createElement("span");
				e.className = "confidence-badge confidence-badge-low shrink-0 text-[10px] px-1.5 py-0.5", e.textContent = "🔴 UNMATCH", i.appendChild(e);
			}
			let p = document.createElement("button");
			p.type = "button", p.title = "Move to \"Duplicate Files\" subfolder (Del)", p.className = "w-5 h-5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-amber-500 flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer", p.innerHTML = "<span class=\"material-symbols-outlined text-[13px]\">drive_file_move</span>", p.addEventListener("click", (t) => {
				t.stopPropagation(), this.handleMoveFileToDuplicates(e);
			}), i.classList.add("group"), i.appendChild(p), u.appendChild(i);
		}), i.appendChild(u), t.appendChild(i), requestAnimationFrame(() => {
			let e = u.querySelector(".active-queue-item");
			e && e.scrollIntoView({
				behavior: "smooth",
				block: "nearest"
			});
		}), e.appendChild(t);
		let f = document.getElementById("utilityScrollArea");
		f && this.renderUtilityPanel(f);
	}
	buildPresetDropdown() {
		let e = document.createElement("div");
		e.id = "customPresetCard", e.className = "group relative flex items-center justify-between bg-surface-container-lowest border border-outline-variant/60 hover:border-primary/80 rounded-xl px-3 h-[38px] shadow-2xs hover:shadow-[0_0_15px_rgba(0,55,176,0.18)] transition-all duration-200 cursor-pointer select-none", e.title = "Click to switch active document preset";
		let t = document.createElement("div");
		t.className = "flex items-center gap-1.5 min-w-0 flex-1 mr-2";
		let n = document.createElement("span");
		n.className = "w-1.5 h-1.5 rounded-full bg-primary inline-block shrink-0 shadow-[0_0_6px_rgba(0,55,176,0.4)]", t.appendChild(n);
		let r = document.createElement("span");
		r.className = "font-mono-code text-[10px] text-secondary group-hover:text-primary uppercase font-bold tracking-wider shrink-0 transition-colors", r.textContent = "PRESET:", t.appendChild(r);
		let i = document.createElement("span");
		i.id = "customPresetActiveName", i.className = "font-mono-code text-[12px] font-bold text-on-surface truncate text-left tracking-wide flex-1", i.textContent = this.state.activePreset || "MAHA DBT", t.appendChild(i), e.appendChild(t);
		let a = document.createElement("span");
		a.id = "customPresetChevron", a.className = "material-symbols-outlined text-[18px] text-secondary group-hover:text-primary transition-transform duration-200 shrink-0", a.textContent = "expand_more", e.appendChild(a);
		let o = document.createElement("select");
		o.id = "selectQuickPreset", o.className = "hidden", e.appendChild(o);
		let s = document.createElement("div");
		s.id = "customPresetMenu", s.className = "hidden absolute top-[calc(100%+6px)] left-0 w-full min-w-[240px] bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-xl z-[9999] py-1.5 overflow-hidden backdrop-blur-md transition-all duration-150";
		let c = this.state.documentPresets ? Object.keys(this.state.documentPresets) : [
			"MAHA DBT",
			"SWAYAM DEENDAYAL YOJANA",
			"CET CELL",
			"EDUCATIONAL DOCUMENTS"
		], l = Array.from(/* @__PURE__ */ new Set([
			...c,
			"MAHA DBT",
			"SWAYAM DEENDAYAL YOJANA",
			"CET CELL",
			"EDUCATIONAL DOCUMENTS"
		])), u = () => {
			s.innerHTML = "", o.innerHTML = "", l.forEach((e) => {
				let t = document.createElement("option");
				t.value = e, t.textContent = e, e === (this.state.activePreset || "MAHA DBT") && (t.selected = !0), o.appendChild(t);
				let n = document.createElement("div"), r = e === (this.state.activePreset || "MAHA DBT");
				n.className = `flex items-center justify-between px-3 py-2 text-[12px] font-mono-code font-semibold cursor-pointer transition-colors rounded-lg mx-1 ${r ? "bg-primary/10 text-primary font-bold" : "text-on-surface hover:bg-surface-container-high/60 hover:text-primary"}`;
				let c = document.createElement("span");
				if (c.className = "truncate mr-2", c.textContent = e, n.appendChild(c), r) {
					let e = document.createElement("span");
					e.className = "material-symbols-outlined text-[16px] text-primary shrink-0", e.textContent = "check", n.appendChild(e);
				}
				n.addEventListener("click", (t) => {
					t.stopPropagation(), this.handleSwitchActivePreset(e), i.textContent = e, o.value = e, o.dispatchEvent(new Event("change", { bubbles: !0 })), s.classList.add("hidden"), a.classList.remove("rotate-180"), u(), this.state.isMissingModalOpen && this.updateMissingModal();
				}), s.appendChild(n);
			});
		};
		return u(), e.addEventListener("click", (e) => {
			e.stopPropagation(), s.classList.contains("hidden") ? (document.querySelectorAll("#customPresetMenu:not(.hidden)").forEach((e) => e.classList.add("hidden")), s.classList.remove("hidden"), a.classList.add("rotate-180")) : (s.classList.add("hidden"), a.classList.remove("rotate-180"));
		}), document.addEventListener("click", (t) => {
			e.contains(t.target) || (s.classList.add("hidden"), a.classList.remove("rotate-180"));
		}), e.appendChild(s), e;
	}
	buildSettingsPresetDropdown() {
		let e = document.getElementById("settingsPresetContainer");
		if (!e) return;
		e.innerHTML = "";
		let t = document.createElement("div");
		t.id = "settingsPresetCard", t.className = "group relative flex items-center justify-between bg-surface-container-lowest border border-outline-variant/60 hover:border-primary/80 rounded-xl px-3 h-[38px] shadow-2xs hover:shadow-[0_0_15px_rgba(0,55,176,0.18)] transition-all duration-200 cursor-pointer select-none min-w-[220px]", t.title = "Click to switch active document preset";
		let n = document.createElement("div");
		n.className = "flex items-center gap-1.5 min-w-0 flex-1 mr-2";
		let r = document.createElement("span");
		r.className = "w-1.5 h-1.5 rounded-full bg-primary inline-block shrink-0 shadow-[0_0_6px_rgba(0,55,176,0.4)]", n.appendChild(r);
		let i = document.createElement("span");
		i.className = "font-mono-code text-[10px] text-secondary group-hover:text-primary uppercase font-bold tracking-wider shrink-0 transition-colors", i.textContent = "PRESET:", n.appendChild(i);
		let a = document.createElement("span");
		a.id = "settingsPresetActiveName", a.className = "font-mono-code text-[12px] font-bold text-on-surface truncate text-left tracking-wide flex-1", a.textContent = this.state.activePreset || "MAHA DBT", n.appendChild(a), t.appendChild(n);
		let o = document.createElement("span");
		o.id = "settingsPresetChevron", o.className = "material-symbols-outlined text-[18px] text-secondary group-hover:text-primary transition-transform duration-200 shrink-0", o.textContent = "expand_more", t.appendChild(o);
		let s = document.createElement("select");
		s.id = "selectActivePreset", s.className = "hidden", t.appendChild(s);
		let c = document.createElement("div");
		c.id = "settingsPresetMenu", c.className = "hidden absolute top-[calc(100%+6px)] left-0 w-full min-w-[240px] bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-xl z-[9999] py-1.5 overflow-hidden backdrop-blur-md transition-all duration-150";
		let l = this.state.documentPresets ? Object.keys(this.state.documentPresets) : [
			"MAHA DBT",
			"SWAYAM DEENDAYAL YOJANA",
			"CET CELL",
			"EDUCATIONAL DOCUMENTS"
		], u = Array.from(/* @__PURE__ */ new Set([
			...l,
			"MAHA DBT",
			"SWAYAM DEENDAYAL YOJANA",
			"CET CELL",
			"EDUCATIONAL DOCUMENTS"
		])), d = () => {
			c.innerHTML = "", s.innerHTML = "", u.forEach((e) => {
				let t = document.createElement("option");
				t.value = e, t.textContent = e, e === (this.state.activePreset || "MAHA DBT") && (t.selected = !0), s.appendChild(t);
				let n = document.createElement("div"), r = e === (this.state.activePreset || "MAHA DBT");
				n.className = `flex items-center justify-between px-3 py-2 text-[12px] font-mono-code font-semibold cursor-pointer transition-colors rounded-lg mx-1 ${r ? "bg-primary/10 text-primary font-bold" : "text-on-surface hover:bg-surface-container-high/60 hover:text-primary"}`;
				let i = document.createElement("span");
				if (i.className = "truncate mr-2", i.textContent = e, n.appendChild(i), r) {
					let e = document.createElement("span");
					e.className = "material-symbols-outlined text-[16px] text-primary shrink-0", e.textContent = "check", n.appendChild(e);
				}
				n.addEventListener("click", (t) => {
					t.stopPropagation(), this.handleSwitchActivePreset(e), a.textContent = e, s.value = e, s.dispatchEvent(new Event("change", { bubbles: !0 })), c.classList.add("hidden"), o.classList.remove("rotate-180"), d(), this.renderPresetDocsTable();
				}), c.appendChild(n);
			});
		};
		d(), t.addEventListener("click", (e) => {
			e.stopPropagation(), c.classList.contains("hidden") ? (document.querySelectorAll("#settingsPresetMenu:not(.hidden), #customPresetMenu:not(.hidden)").forEach((e) => e.classList.add("hidden")), c.classList.remove("hidden"), o.classList.add("rotate-180")) : (c.classList.add("hidden"), o.classList.remove("rotate-180"));
		}), document.addEventListener("click", (e) => {
			t.contains(e.target) || (c.classList.add("hidden"), o.classList.remove("rotate-180"));
		}), t.appendChild(c), e.appendChild(t);
	}
	renderUtilityPanel(e) {
		for (; e.firstChild;) e.removeChild(e.firstChild);
		if (this.state.files.length === 0) {
			let t = document.createElement("div");
			t.className = "flex flex-col gap-2 shrink-0 select-none";
			let n = this.buildPresetDropdown();
			t.appendChild(n);
			let r = document.createElement("div");
			r.className = "grid grid-cols-2 gap-2", r.innerHTML = "\n        <div class=\"bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-2.5 shadow-2xs flex items-center gap-2 opacity-60\">\n          <div class=\"w-7 h-7 rounded-lg bg-surface-container text-secondary flex items-center justify-center font-bold shrink-0\">\n            <span class=\"material-symbols-outlined text-[18px]\">verified</span>\n          </div>\n          <div class=\"min-w-0\">\n            <span class=\"text-[9px] text-secondary uppercase font-semibold block leading-tight truncate\">Completed</span>\n            <span class=\"font-mono-code text-[12px] font-bold text-secondary block leading-tight truncate\">0 Docs</span>\n          </div>\n        </div>\n        <div class=\"bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-2.5 shadow-2xs flex items-center gap-2 opacity-60\">\n          <div class=\"w-7 h-7 rounded-lg bg-surface-container text-secondary flex items-center justify-center font-bold shrink-0\">\n            <span class=\"material-symbols-outlined text-[18px]\">pending_actions</span>\n          </div>\n          <div class=\"min-w-0\">\n            <span class=\"text-[9px] text-secondary uppercase font-semibold block leading-tight truncate\">Missing</span>\n            <span class=\"font-mono-code text-[12px] font-bold text-secondary block leading-tight truncate\">-- Docs</span>\n          </div>\n        </div>\n      ", t.appendChild(r);
			let i = document.createElement("button");
			i.type = "button", i.id = "btnOpenMissingDeskModal", i.className = "w-full py-2 px-3 rounded-xl bg-surface-container-lowest text-secondary font-mono-code text-[11px] font-bold border border-outline-variant/60 shadow-2xs flex items-center justify-center gap-1.5 cursor-not-allowed opacity-50 shrink-0", i.disabled = !0, i.innerHTML = "\n        <span class=\"material-symbols-outlined text-[15px]\">open_in_new</span>\n        <span>↗ Document Desk</span>\n      ", t.appendChild(i), e.appendChild(t);
			let a = document.createElement("div");
			a.className = "p-2.5 rounded-xl border border-dashed border-outline-variant/40 bg-surface-container-lowest/60 text-[11px] text-secondary/70 italic text-center select-none", a.textContent = "Select an intake folder (F2) to verify missing documents.", e.appendChild(a);
			return;
		}
		let t = this.getActivePresetDocuments(), n = /* @__PURE__ */ new Set(), r = this.getEffectiveStudentName ? this.getEffectiveStudentName() : this.state.studentName || this.state.folder?.name || "";
		for (let e of this.state.files) if (e.docType && n.add(T(e.docType)), e.smartDocType && n.add(T(e.smartDocType)), e.isRenamed || e.isMatched || e.status === "ready" || e.status === "renamed") {
			let t = H(e.name);
			if (r) {
				let e = r.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
				t = t.replace(RegExp(`(^|\\s)${e}(\\s|$)`, "gi"), " ").replace(/\s+/g, " ").trim();
			}
			t && n.add(T(t));
		}
		let i = t.filter((e) => {
			let t = (e.name || e).toUpperCase();
			return !this.isChecklistRuleSatisfied(t, n);
		}), a = this.state.files.length, o = i.length, s = document.createElement("div");
		s.className = "flex flex-col gap-2 shrink-0 select-none";
		let c = this.buildPresetDropdown();
		s.appendChild(c);
		let l = document.createElement("div");
		l.className = "grid grid-cols-2 gap-2";
		let u = document.createElement("div");
		u.className = "bg-surface-container-lowest border border-emerald-300 dark:border-emerald-700 rounded-xl p-2.5 shadow-2xs flex items-center gap-2", u.innerHTML = `
      <div class="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
        <span class="material-symbols-outlined text-[18px]">verified</span>
      </div>
      <div class="min-w-0">
        <span class="text-[9px] text-secondary uppercase font-semibold block leading-tight truncate">Completed</span>
        <span class="font-mono-code text-[12px] font-bold text-emerald-800 dark:text-emerald-400 block leading-tight truncate">${a} Docs</span>
      </div>
    `, l.appendChild(u);
		let d = document.createElement("div");
		d.className = "bg-surface-container-lowest border border-rose-300 dark:border-rose-700 rounded-xl p-2.5 shadow-2xs flex items-center gap-2", d.innerHTML = `
      <div class="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold shrink-0">
        <span class="material-symbols-outlined text-[18px]">pending_actions</span>
      </div>
      <div class="min-w-0">
        <span class="text-[9px] text-secondary uppercase font-semibold block leading-tight truncate">Missing</span>
        <span class="font-mono-code text-[12px] font-bold text-rose-700 dark:text-rose-400 block leading-tight truncate">${o} Docs</span>
      </div>
    `, l.appendChild(d), s.appendChild(l);
		let f = document.createElement("button");
		f.type = "button", f.id = "btnOpenMissingDeskModal", f.className = "w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-98 text-white font-mono-code text-[11px] font-bold border border-slate-700 shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0", f.title = "Open Document Desk Modal (Missing docs, follow-up dates & import)", f.innerHTML = `
      <span class="material-symbols-outlined text-[15px]">open_in_new</span>
      <span>↗ Document Desk</span>
      ${o > 0 ? `
      <span class="relative flex h-2 w-2 mr-0.5 shrink-0" title="${o} missing documents need attention">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
        <span class="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
      </span>
    ` : ""}
    `, f.onclick = (e) => {
			e.stopPropagation(), this.openMissingDocumentsModal();
		}, s.appendChild(f), e.appendChild(s);
		let p = document.createElement("div");
		p.id = "coreShortcutsContainer", p.className = "flex flex-col gap-1.5 shrink-0 mt-2 bg-surface-container-lowest/80 p-2.5 rounded-xl border border-outline-variant/30 shadow-xs", e.appendChild(p);
		let m = document.getElementById("inputRenameTarget")?.value || "";
		this.renderCoreShortcuts(m);
	}
	renderCoreShortcuts(e = "") {
		let t = document.getElementById("coreShortcutsContainer");
		if (!t) return;
		for (; t.firstChild;) t.removeChild(t.firstChild);
		if (this.state.files.length === 0) return;
		let n = this.state.files[this.state.currentIndex], r = n ? H(n.name) : "", i = (e || "").trim();
		!n?.hasUserEdited && i.toLowerCase() === r.toLowerCase() && (i = "");
		let a = this.getAllPresetDocuments(), o = [], s = /* @__PURE__ */ new Set();
		for (let e of this.shortcuts21 || []) {
			let t = e.canonical || e.label, n = Array.isArray(e.codes) && e.codes.length > 0 ? e.codes : e.code ? [e.code] : [];
			for (let r of n) {
				let i = (r || "").toUpperCase();
				i && !s.has(i) && (o.push({
					code: i,
					codes: n,
					label: t,
					canonical: t,
					keywords: e.keywords
				}), s.add(i));
			}
		}
		for (let e of a) {
			let t = (e.code || "").toUpperCase();
			t && !s.has(t) && (o.push({
				code: t,
				codes: [t],
				label: e.name,
				canonical: e.name.toUpperCase(),
				keywords: e.keywords
			}), s.add(t));
		}
		let c = [];
		if (i) {
			let e = i.toLowerCase(), t = o.filter((t) => t.code.toLowerCase() === e), n = o.filter((t) => t.code.toLowerCase().startsWith(e) && t.code.toLowerCase() !== e), r = o.filter((t) => !t.code.toLowerCase().startsWith(e) && (Array.isArray(t.keywords) ? t.keywords : []).some((t) => t.toLowerCase().includes(e))), a = o.filter((t) => t.code.toLowerCase().startsWith(e) || (Array.isArray(t.keywords) ? t.keywords : []).some((t) => t.toLowerCase().includes(e)) ? !1 : (t.label || "").toLowerCase().includes(e) || (t.canonical || "").toLowerCase().includes(e)), s = [
				...t,
				...n,
				...r,
				...a
			], l = /* @__PURE__ */ new Set(), u = [];
			for (let e of s) l.has(e.code) || (l.add(e.code), u.push(e));
			c = u.length > 0 ? u.slice(0, 5) : o.slice(0, 5);
		} else {
			let e = this.getActivePresetDocuments(), t = new Set(this.state.files.map((e) => (e.docType || "").toUpperCase()).filter(Boolean)), n = e.filter((e) => !t.has(e.name.toUpperCase())), r = [];
			for (let e of n) {
				let t = o.find((t) => t.canonical === e.name.toUpperCase() || t.code === e.code);
				if (t && !r.some((e) => e.code === t.code) && (r.push(t), r.length >= 5)) break;
			}
			for (let e of o) {
				if (r.length >= 5) break;
				r.some((t) => t.code === e.code) || r.push(e);
			}
			c = r.slice(0, 5);
		}
		c.forEach((e) => {
			let n = document.createElement("div");
			n.className = "flex items-center justify-between p-2 rounded-lg bg-surface-container-lowest border border-outline-variant/30 hover:border-primary/50 hover:bg-surface-container-low transition-all cursor-pointer shadow-xs group", n.title = `Click or type ${e.code} to rename`;
			let r = document.createElement("div");
			r.className = "flex items-center gap-2 min-w-0 flex-1";
			let i = this.state.style || "upper", a = i === "lower" ? e.code.toLowerCase() : i === "title" ? e.code.length <= 4 && /\d/.test(e.code) ? e.code.toUpperCase() : U(e.code, "title") : e.code.toUpperCase(), o = U(e.label || e.canonical, i), s = document.createElement("span");
			s.className = `px-2 py-0.5 rounded font-mono-code font-bold text-[11px] shrink-0 ${gt(e.code)}`, s.textContent = a, r.appendChild(s);
			let c = document.createElement("span");
			c.className = "text-[12px] font-semibold text-on-surface truncate flex-1", c.textContent = o, r.appendChild(c), n.appendChild(r);
			let l = document.createElement("span");
			l.className = "material-symbols-outlined text-[16px] text-secondary group-hover:text-primary transition-colors shrink-0", l.textContent = "arrow_forward", n.appendChild(l), n.addEventListener("click", (t) => {
				t.stopPropagation(), this.applyShortcutToCurrentFile(e.code);
			}), t.appendChild(n);
		});
	}
	resolveShortcut(e) {
		if (!e) return null;
		let t = String(e).trim().toUpperCase();
		if (!t) return null;
		for (let e of this.shortcuts21 || []) if (e.code && e.code.toUpperCase() === t || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === t)) return e;
		for (let e of this.state.customShortcuts || []) if (e.code && e.code.toUpperCase() === t || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === t)) return e;
		let n = this.getAllPresetDocuments();
		for (let e of n) if (e.code && e.code.toUpperCase() === t) return {
			code: e.code,
			codes: [e.code],
			canonical: e.name.toUpperCase(),
			label: e.name,
			keywords: e.keywords
		};
		for (let e of j || []) {
			let n = [e.primaryShortcut, ...e.alternateShortcuts || []];
			if (n.some((e) => e && e.toUpperCase() === t)) return {
				code: e.primaryShortcut,
				codes: n,
				canonical: e.outputName,
				label: e.outputName,
				keywords: e.alternateKeywords
			};
		}
		return null;
	}
	applyShortcutToCurrentFile(e) {
		let t = this.state.files[this.state.currentIndex];
		if (!t) return;
		let n = this.resolveShortcut(e), i = n ? (n.canonical || n.outputName || n.label || n.name).toUpperCase() : e.toUpperCase(), a = t.ext || ("." + t.name.split(".").pop()).toLowerCase(), o = W(i, this.getEffectiveStudentName(), this.state.settings?.groups, this.state.style).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim();
		t.targetName = `${o}${a}`, t.userEditedName = o, t.hasUserEdited = !0, t.isMatched = !0, t.docType = i, t.smartDocType = i, t.smartConfidence = 100, t.status = "ready";
		let s = document.getElementById("inputRenameTarget");
		s && (s.value = o, s.focus(), s.select()), r.show("Selected Document", `${e} → ${o}`, "info"), this.updateTelemetry(), this.renderQueue();
	}
	handleNavigateBackward() {
		this.state.files.length > 0 && (this.state.currentIndex = (this.state.currentIndex - 1 + this.state.files.length) % this.state.files.length, this.renderQueue(), this.renderCurrentPreview());
	}
	async handleRescanFiles() {
		if (!this.state.files || this.state.files.length === 0) {
			r.show("No Files to Re-Scan", "Please select a folder first.", "info");
			return;
		}
		let e = this.state.folder?.nativePath || this.state.folder?.path;
		if (e && u()) try {
			let t = await p(e);
			if (t && t.success && Array.isArray(t.files)) {
				let e = t.files.filter((e) => !ht(e.name) && !e.name.toLowerCase().includes("duplicate files"));
				t.files = e, this.loadFolderData(t), this._computeDuplicateHashesAsync(), r.show("Fresh Re-Scan Complete", `Reloaded ${e.length} files from disk. All reset to pending.`, "success");
				return;
			}
		} catch (e) {
			console.warn("[DocMitra Renamer] Native rescan fallback:", e);
		}
		this.state.files.forEach((e) => {
			e.isRenamed = !1, e.isKept = !1, e.hasUserEdited = !1, e.userEditedName = void 0, e.status = "pending";
		}), this.state.currentIndex = 0, this._recalculateTargetNames(!0), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.state.isMissingModalOpen && this.updateMissingModal(), this._computeDuplicateHashesAsync(), this._scanAbortController &&= (this._scanAbortController.abort(), null), this.handleSmartScanBatch(), r.show("Fresh Re-Scan Complete", `All ${this.state.files.length} files reset to 0 Done. Ready for re-matching.`, "success");
	}
	handleSortDocuments(e = null) {
		if (!this.state.files || this.state.files.length === 0) {
			r.show("No Files to Sort", "Please load documents first.", "info");
			return;
		}
		this._sortOrder = e === "asc" || e === "desc" ? e : this._sortOrder === "asc" ? "desc" : "asc";
		let t = this.state.files[this.state.currentIndex];
		if (this.state.files.sort((e, t) => {
			let n = e.targetName || e.name || "", r = t.targetName || t.name || "", i = n.localeCompare(r, void 0, {
				numeric: !0,
				sensitivity: "base"
			});
			return this._sortOrder === "asc" ? i : -i;
		}), t) {
			let e = this.state.files.findIndex((e) => e.id === t.id || e.name === t.name);
			e !== -1 && (this.state.currentIndex = e);
		}
		let n = document.getElementById("sortQueueLabel");
		n && (n.textContent = this._sortOrder === "asc" ? "Sort A–Z" : "Sort Z–A");
		let i = document.getElementById("modalSortLabel");
		i && (i.textContent = this._sortOrder === "asc" ? "Sort A–Z" : "Sort Z–A"), this.renderQueue(), this.renderCurrentPreview();
		let a = document.getElementById("modalCrossCheck");
		a && !a.classList.contains("hidden") && this._renderCrossCheckRows(), r.show("Sorted", `Documents sorted ${this._sortOrder === "asc" ? "A → Z" : "Z → A"}`, "info");
	}
	getSequencePrefixForDoc(e) {
		return "";
	}
	handleSortByPreset() {
		if (!this.state.files || this.state.files.length === 0) {
			r.show("No Files to Sort", "Please load documents first.", "info");
			return;
		}
		let e = this.state.files[this.state.currentIndex], t = this.getActivePresetDocuments(), n = /* @__PURE__ */ new Map();
		t.forEach((e, t) => {
			let r = (e.name || "").trim().toUpperCase();
			r && !n.has(r) && n.set(r, t);
			let i = H(r);
			if (i && !n.has(i) && n.set(i, t), e.code) {
				let r = e.code.trim().toUpperCase();
				r && !n.has(r) && n.set(r, t);
			}
			Array.isArray(e.keywords) && e.keywords.forEach((e) => {
				if (e) {
					let r = e.trim().toUpperCase();
					r && !n.has(r) && n.set(r, t);
				}
			});
		});
		let i = (e) => {
			if (!(e.isMatched || e.status === "matched" || e.status === "ready" || e.smartConfidence !== void 0 && e.smartConfidence >= 50)) return 9999;
			if (e.docType) {
				let t = e.docType.trim().toUpperCase();
				if (n.has(t)) return n.get(t);
				let r = H(t);
				if (n.has(r)) return n.get(r);
			}
			if (e.smartDocType) {
				let t = e.smartDocType.trim().toUpperCase();
				if (n.has(t)) return n.get(t);
				let r = H(t);
				if (n.has(r)) return n.get(r);
			}
			let t = H(e.targetName || e.name || "").toUpperCase();
			for (let [e, r] of n.entries()) if (t.includes(e)) return r;
			return 9990;
		};
		if (this.state.files.sort((e, t) => {
			let n = i(e), r = i(t);
			if (n !== r) return n - r;
			let a = e.targetName || e.name || "", o = t.targetName || t.name || "";
			return a.localeCompare(o, void 0, {
				numeric: !0,
				sensitivity: "base"
			});
		}), e) {
			let t = this.state.files.findIndex((t) => t.id === e.id || t.name === e.name);
			t !== -1 && (this.state.currentIndex = t);
		}
		this.renderQueue(), this.renderCurrentPreview();
		let a = document.getElementById("modalCrossCheck");
		a && !a.classList.contains("hidden") && this._renderCrossCheckRows(), r.show("Sorted by Preset", `Documents sorted according to "${this.state.activePreset || "Active Preset"}" sequence`, "info");
	}
	getExtraDuplicateFiles() {
		if (!this.state.files || this.state.files.length === 0) return [];
		let e = Te(this.state.files), t = [];
		return this.state.files.forEach((n) => {
			let r = e.get(n.id || n.name);
			r && (r.status === "confirmed" || r.status === "probable") && !r.isMaster && t.push(n);
		}), t;
	}
	async handleMoveAllDuplicates() {
		let e = this.getExtraDuplicateFiles();
		if (e.length === 0) {
			r.show("No Extra Duplicates", "All documents are single master copies.", "info");
			return;
		}
		let t = this.state.folder?.nativePath || this.state.folder?.path || (e[0].path ? e[0].path.substring(0, Math.max(e[0].path.lastIndexOf("\\"), e[0].path.lastIndexOf("/"))) : ""), n = t ? `${t}\\Duplicate Files` : "Duplicate Files", i = [], a = new Set(e.map((e) => e.id || e.name));
		for (let t of e) {
			let e = "";
			if (t.path && u()) try {
				let r = await g(t.path, n);
				r && r.success && (e = r.new_path || r.path || `${n}\\${t.name}`);
			} catch (e) {
				console.warn("[DocMitra Renamer] Move error for", t.name, e);
			}
			else e = `${n}\\${t.name}`;
			let r = this.state.files.findIndex((e) => e.id === t.id || e.name === t.name);
			i.push({
				file: { ...t },
				srcPath: t.path,
				movedPath: e,
				originalIndex: r
			});
		}
		this._recentMoves.push({
			isBatch: !0,
			records: i
		}), this.state.files = this.state.files.filter((e) => !a.has(e.id || e.name)), this.state.currentIndex >= this.state.files.length && (this.state.currentIndex = Math.max(0, this.state.files.length - 1)), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.state.isMissingModalOpen && this.updateMissingModal(), this._computeDuplicateHashesAsync();
		let o = document.getElementById("modalCrossCheck");
		o && !o.classList.contains("hidden") && this._renderCrossCheckRows(), r.show("Duplicates Moved", `Safely moved ${i.length} duplicate file(s) to "Duplicate Files"`, "success", 7e3, {
			label: "Undo",
			onClick: () => this.handleUndoSafeMove()
		});
	}
	async handleMoveFileToDuplicates(e = null) {
		let t = e || this.state.files[this.state.currentIndex];
		if (!t) {
			r.show("No Document Selected", "Please select a document to move.", "warning");
			return;
		}
		let n = this.state.folder?.nativePath || this.state.folder?.path || (t.path ? t.path.substring(0, Math.max(t.path.lastIndexOf("\\"), t.path.lastIndexOf("/"))) : ""), i = n ? `${n}\\Duplicate Files` : "Duplicate Files", a = "";
		if (t.path && u()) try {
			let e = await g(t.path, i);
			if (!e || !e.success) {
				r.show("Move Failed", e?.error || "Could not move file to Duplicate Files folder.", "error");
				return;
			}
			a = e.new_path || e.path || `${i}\\${t.name}`;
		} catch (e) {
			r.show("Move Error", e?.message || String(e), "error");
			return;
		}
		else a = `${i}\\${t.name}`;
		let o = this.state.files.findIndex((e) => e.id === t.id || e.name === t.name);
		this._recentMoves.push({
			file: { ...t },
			srcPath: t.path,
			movedPath: a,
			originalIndex: o
		}), o !== -1 && (this.state.files.splice(o, 1), this.state.currentIndex >= this.state.files.length && (this.state.currentIndex = Math.max(0, this.state.files.length - 1))), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.state.isMissingModalOpen && this.updateMissingModal(), this._computeDuplicateHashesAsync();
		let s = document.getElementById("modalCrossCheck");
		s && !s.classList.contains("hidden") && this._renderCrossCheckRows(), r.show("Safe Moved", `"${t.name}" moved to "Duplicate Files"`, "info", 6e3, {
			label: "Undo",
			onClick: () => this.handleUndoSafeMove()
		});
	}
	async handleUndoSafeMove() {
		if (!this._recentMoves || this._recentMoves.length === 0) {
			r.show("Nothing to Undo", "No recent moved files found.", "info");
			return;
		}
		let e = this._recentMoves.pop();
		if (!e) return;
		if (e.isBatch && Array.isArray(e.records)) {
			let t = 0, n = [...e.records].sort((e, t) => (e.originalIndex ?? 0) - (t.originalIndex ?? 0));
			for (let e of n) {
				if (e.srcPath && e.movedPath && u()) try {
					let t = e.srcPath.substring(0, Math.max(e.srcPath.lastIndexOf("\\"), e.srcPath.lastIndexOf("/")));
					await g(e.movedPath, t);
				} catch (t) {
					console.warn("[DocMitra Renamer] Restore error for", e.file?.name, t);
				}
				let n = Math.min(e.originalIndex ?? this.state.files.length, this.state.files.length);
				this.state.files.splice(n, 0, e.file), t++;
			}
			this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this._computeDuplicateHashesAsync();
			let i = document.getElementById("modalCrossCheck");
			i && !i.classList.contains("hidden") && this._renderCrossCheckRows(), r.show("Restored", `Restored ${t} file(s) from "Duplicate Files"`, "success");
			return;
		}
		if (e.srcPath && e.movedPath && u()) try {
			let t = e.srcPath.substring(0, Math.max(e.srcPath.lastIndexOf("\\"), e.srcPath.lastIndexOf("/"))), n = await g(e.movedPath, t);
			if (!n || !n.success) {
				r.show("Restore Failed", n?.error || "Could not restore file from Duplicate Files.", "error");
				return;
			}
		} catch (e) {
			r.show("Restore Error", e?.message || String(e), "error");
			return;
		}
		let t = Math.min(e.originalIndex ?? this.state.files.length, this.state.files.length);
		this.state.files.splice(t, 0, e.file), this.state.currentIndex = t, this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.state.isMissingModalOpen && this.updateMissingModal(), this._computeDuplicateHashesAsync();
		let n = document.getElementById("modalCrossCheck");
		n && !n.classList.contains("hidden") && this._renderCrossCheckRows(), r.show("Restored", `"${e.file.name}" restored from "Duplicate Files"`, "success");
	}
	async handleMoveModalDuplicates() {
		await this.handleMoveAllDuplicates();
	}
	async handleConfirmCurrentName(e) {
		let t = this.state.files[this.state.currentIndex];
		if (!t) return;
		let n = t.ext || V(t.name), i = (e || "").trim();
		if (!i) {
			r.show("Document Name Required", "Please provide a valid filename.", "warning");
			return;
		}
		let a = i.replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim(), o = this.getEffectiveStudentName(), s = this.resolveShortcut(a);
		if (s) {
			let e = s.canonical || s.label;
			a = W(e, o, this.state.settings?.groups, this.state.style).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim(), t.docType = e, t.isMatched = !0;
		} else {
			a = this.formatCustomTypedName(a, o, this.state.style);
			let e = i.replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim();
			if (o) {
				let t = o.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
				e = e.replace(RegExp(`(^|\\s)${t}(\\s|$)`, "gi"), " ").replace(/\s+/g, " ").trim();
			}
			let n = e || i.replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim();
			t.docType = T(n) || n, t.smartDocType = t.docType, t.isMatched = !0;
		}
		let c = `${a}${n}`, l = /* @__PURE__ */ new Set();
		for (let e of this.state.files) e !== t && (e.isRenamed || e.isKept ? l.add(e.targetName || e.name) : e.name && l.add(e.name));
		let u = te(c, t.name, l, o), d = u.toLowerCase() !== c.toLowerCase();
		c = u;
		let f = H(c), p = G(c);
		if (p) {
			r.show("Validation Error", `${f}: ${p}`, "error");
			return;
		}
		let h = this.state.folder && (this.state.folder.nativePath || this.state.folder.path) || "", g = t.nativePath || t.path || (h ? `${h}/${t.name}` : null), _ = H(t.name) !== f, v = t.rotation && t.rotation % 360 != 0, y = typeof window < "u" && (window.location?.search?.includes("test_mode=1") || window.__DOCMITRA_TEST_MODE__);
		if (g && (_ || v)) {
			let e = o || t.studentName || "", i = t.rotation || 0;
			r.show("Renaming Document", `Renaming to ${f}...`, "info");
			try {
				let o;
				if (o = y ? {
					success: !0,
					name: c,
					path: g.replace(/[^\\\/]+$/, c)
				} : await m(g, c, e, i), !o.success) throw Error(o.error || `Failed to rename ${t.name}`);
				let s = o.name || c, l = o.path || o.newPath || g.replace(/[^\\\/]+$/, s), u = {
					old: t.name,
					next: s,
					file: t,
					nativePath: g,
					studentName: e,
					rotation: i
				};
				if (ne.pushBatch(this.state.folder, [u]), t.name = s, t.targetName = s, t.userEditedName = H(s), t.path = l, t.nativePath = l, t.isRenamed = !0, t.status = "renamed", t.smartConfidence = 100, t.docType = T(t.docType || t.smartDocType || cleanDocOnly || H(s)), t.smartDocType = t.docType, t.hasUserEdited = !0, t.rotation = 0, t._pdfBytes = null, t._blobUrl && typeof URL < "u" && URL.revokeObjectURL) {
					try {
						URL.revokeObjectURL(t._blobUrl);
					} catch {}
					t._blobUrl = null;
				}
				t.url = `${typeof window < "u" && window.location?.origin && !window.location.origin.startsWith("file:") && !window.location.origin.includes("tauri") ? window.location.origin : "http://localhost:3000"}/api/serve-file?path=${encodeURIComponent(l)}`, d || s.toLowerCase() !== `${a}${n}`.toLowerCase() ? r.show("Duplicate Auto-Numbered", `Saved as: ${H(s)}`, "info") : r.show("Renamed Successfully", H(s), "success");
			} catch (e) {
				r.show("Rename Error", e.message, "error");
				return;
			}
		} else t.targetName = c, t.userEditedName = f, t.hasUserEdited = !0, t.isMatched = !0, t.status = "ready", t.smartConfidence = 100, t.docType = T(t.docType || t.smartDocType || cleanDocOnly || f), t.smartDocType = t.docType, d ? r.show("Duplicate Auto-Numbered", `Saved as: ${f}`, "info") : r.show("Name Confirmed", f, "info");
		if (this.state.files.length > 0) {
			let e = this.state.currentIndex, t = (e + 1) % this.state.files.length;
			this.state.currentIndex = t, e === this.state.files.length - 1 && t === 0 && (this.handleSortDocuments("asc"), this.state.currentIndex = 0, r.show("Queue Auto-Sorted", "Cycle complete: documents sorted 1–0 & A–Z", "info"));
		}
		this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.state.isMissingModalOpen && this.updateMissingModal(), this._computeDuplicateHashesAsync();
	}
	async handleRenameSingleFile(e) {
		let t = e || this.state.files[this.state.currentIndex];
		if (!t) return;
		if (!t.targetName || t.targetName === t.name) {
			let e = document.getElementById("inputRenameTarget");
			if (e && e.value.trim()) {
				let n = t.ext || V(t.name), r = e.value.trim().replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim(), i = this.getEffectiveStudentName(), a = this.resolveShortcut(r), o = r;
				o = a ? W(a.canonical || a.label, i, this.state.settings?.groups, this.state.style).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim() : this.formatCustomTypedName(r, i, this.state.style), t.targetName = `${o}${n}`, t.userEditedName = o, t.hasUserEdited = !0, t.isMatched = !0, t.status = "ready", t.smartConfidence = 100;
				let s = r;
				if (i) {
					let e = i.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
					s = s.replace(RegExp(`(^|\\s)${e}(\\s|$)`, "gi"), " ").replace(/\s+/g, " ").trim();
				}
				t.smartDocType = t.docType || s || o;
			}
		}
		if (!t.targetName) {
			r.show("Document Name Required", "Please enter a target name first.", "warning");
			return;
		}
		let n = G(t.targetName);
		if (n) {
			r.show("Validation Error", `${H(t.name)}: ${n}`, "error");
			return;
		}
		let i = this.state.folder && (this.state.folder.nativePath || this.state.folder.path) || "", a = t.nativePath || t.path || (i ? `${i}/${t.name}` : null);
		if (!a) {
			r.show("Path Error", "Cannot determine file disk path.", "error");
			return;
		}
		let o = this.state.studentName || t.studentName || "", s = t.rotation || 0;
		r.show("Renaming File", `Renaming to ${H(t.targetName)}...`, "info");
		try {
			let e = await m(a, t.targetName, o, s);
			if (!e.success) throw Error(e.error || `Failed to rename ${t.name}`);
			let n = e.name || t.targetName, i = e.path || e.newPath || a.replace(/[^\\\/]+$/, n), c = {
				old: t.name,
				next: n,
				file: t,
				nativePath: a,
				studentName: o,
				rotation: s
			};
			if (ne.pushBatch(this.state.folder, [c]), t.name = n, t.targetName = n, t.userEditedName = H(n), t.isRenamed = !0, t.status = "renamed", t.path = i, t.nativePath = i, t.rotation = 0, t._pdfBytes = null, t._blobUrl && typeof URL < "u" && URL.revokeObjectURL) {
				try {
					URL.revokeObjectURL(t._blobUrl);
				} catch {}
				t._blobUrl = null;
			}
			t.url = `${typeof window < "u" && window.location?.origin && !window.location.origin.startsWith("file:") && !window.location.origin.includes("tauri") ? window.location.origin : "http://localhost:3000"}/api/serve-file?path=${encodeURIComponent(i)}`, r.show("Renamed Successfully", H(n), "success");
			let l = this.state.files.findIndex((e, t) => t > this.state.currentIndex && !e.isRenamed && !e.isKept);
			l === -1 ? this.state.currentIndex < this.state.files.length - 1 && this.state.currentIndex++ : this.state.currentIndex = l, this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview();
		} catch (e) {
			r.show("Rename Error", e.message, "error");
		}
	}
	async handleRenameAll() {
		let e = this.state.files.filter((e) => !e.isRenamed && (e.targetName && e.targetName !== e.name || e.rotation && e.rotation % 360 != 0));
		if (e.length === 0) {
			r.show("No Changes Needed", "All files are already named or kept.", "info");
			return;
		}
		for (let t of e) {
			let e = G(t.targetName);
			if (e) {
				r.show("Validation Error", `${H(t.name)}: ${e}`, "error");
				return;
			}
		}
		let t = e.map((e) => ({
			old: e.name,
			next: e.targetName,
			file: e,
			nativePath: e.path || e.nativePath,
			studentName: this.state.studentName || "",
			rotation: e.rotation || 0
		}));
		r.show("Executing Batch Rename", `Processing ${t.length} files atomically...`, "info");
		try {
			let n = await oe(this.state.folder, t, (e, t) => {
				console.log(`[Rename Progress] ${e}%: ${t}`);
			}), i = n.failures || [], a = n;
			a.length > 0 && ne.pushBatch(this.state.folder, a);
			let o = new Set(a.map((e) => e.old));
			e.forEach((e) => {
				if (!o.has(e.name)) return;
				if (e.name = e.targetName, e.isRenamed = !0, e.status = "renamed", e.docType = T(e.docType || e.smartDocType || H(e.name)), e.smartDocType = e.docType, e.rotation = 0, e._pdfBytes = null, e._blobUrl && typeof URL < "u" && URL.revokeObjectURL) {
					try {
						URL.revokeObjectURL(e._blobUrl);
					} catch {}
					e._blobUrl = null;
				}
				e.path &&= e.path.replace(/[^\\\/]+$/, e.name), e.nativePath &&= e.nativePath.replace(/[^\\\/]+$/, e.name);
				let t = typeof window < "u" && window.location?.origin && !window.location.origin.startsWith("file:") && !window.location.origin.includes("tauri") ? window.location.origin : "http://localhost:3000";
				(e.path || e.nativePath) && (e.url = `${t}/api/serve-file?path=${encodeURIComponent(e.path || e.nativePath)}`);
			}), i.length > 0 ? r.show("Rename Completed with Warnings", `${a.length} file(s) renamed. ${i.length} file(s) skipped (locked by another application).`, "warning") : r.show("Batch Complete!", `Successfully renamed ${a.length} files.`, "success"), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this._computeDuplicateHashesAsync();
		} catch (e) {
			r.show("Rename Failed", e.message, "error");
		}
	}
	async handleUndo() {
		if (!ne.canUndo()) {
			r.show("Undo Stack Empty", "No previous rename batch to undo.", "info");
			return;
		}
		let e = ne.pop();
		r.show("Reverting Changes", `Restoring ${e.plan.length} files...`, "info");
		try {
			await se(e.dir, e.plan, (e, t) => {
				console.log(`[Undo Progress] ${e}%: ${t}`);
			}), e.plan.forEach((e) => {
				let t = this.state.files.find((t) => t.targetName === e.next || t.name === e.next || e.file && t.id === e.file.id);
				if (t) {
					t.name = e.old, t.targetName = e.old, t.isRenamed = !1, t.status = "pending";
					let n = e.nativePath || (this.state.folder?.path ? `${this.state.folder.path}/${e.old}` : t.path?.replace(/[^\\\/]+$/, e.old));
					n && (t.path = n, t.nativePath = n, t.url = mt(t));
				}
			}), r.show("Undo Successful", `Restored ${e.plan.length} files to original names.`, "success"), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this._computeDuplicateHashesAsync();
		} catch (e) {
			r.show("Undo Failed", e.message, "error");
		}
	}
	async extractTextFromFile(e) {
		if (!e) return "";
		if (e.ext === ".pdf" || e.name && e.name.toLowerCase().endsWith(".pdf")) try {
			if (window.pdfjsLib || await new Promise((e) => this._loadPdfJs(e)), window.pdfjsLib && e.url) {
				let t = await (await window.pdfjsLib.getDocument(e.url).promise).getPage(1), n = ((await t.getTextContent()).items || []).map((e) => e.str).join(" ").trim();
				if (n && n.length >= 35) return n;
				let r = t.getViewport({ scale: 1.5 }), i = document.createElement("canvas");
				i.width = r.width, i.height = r.height;
				let a = i.getContext("2d");
				await t.render({
					canvasContext: a,
					viewport: r
				}).promise;
				let o = i.toDataURL("image/jpeg", .85), s = await (await fetch("http://localhost:3000/api/ocr-extract", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ base64Image: o })
				})).json();
				if (s && s.success) return s.text || "";
			}
		} catch (e) {
			console.warn("[DocMitra Renamer] PDF OCR extraction warning:", e);
		}
		else try {
			let t = await (await fetch("http://localhost:3000/api/ocr-extract", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ filePath: e.path || e.nativePath || "" })
			})).json();
			if (t && t.success) return t.text || "";
		} catch (e) {
			console.warn("[DocMitra Renamer] Image OCR extraction warning:", e);
		}
		return "";
	}
	async handleSmartScanBatch() {
		if (this.state.files.length === 0) return;
		this._scanAbortController && this._scanAbortController.abort(), this._scanAbortController = new AbortController();
		let e = this._scanAbortController.signal, t = this.state.files.filter((e) => !e.isRenamed && !e.isKept);
		if (t.length === 0) return;
		this.state.isSmartScanning = !0;
		let n = document.getElementById("btnSmartScanBatch"), i = n ? n.innerHTML : "";
		n && (n.classList.add("smart-scan-pulse"), n.innerHTML = `<span class="material-symbols-outlined text-[16px] animate-spin text-primary">sync</span><span>Scanning (0/${t.length})...</span>`);
		let a = /* @__PURE__ */ new Set();
		for (let e of this.state.files) (e.isRenamed || e.isKept) && a.add(e.targetName || e.name);
		r.show("Smart Scan Started", "Scanning File #1 immediately...", "info");
		let o = 0, s = [...t], c = this.state.files[this.state.currentIndex];
		if (c && s.includes(c)) {
			let e = s.indexOf(c);
			e > 0 && (s.splice(e, 1), s.unshift(c));
		}
		try {
			for (let t = 0; t < s.length && !e.aborted; t++) {
				let r = s[t];
				if (!r.isKept) {
					if (r.isScanning = !0, n && (n.innerHTML = `<span class="material-symbols-outlined text-[16px] animate-spin text-primary">sync</span><span>Scanning (${t + 1}/${s.length})...</span>`), this.renderQueue(), await new Promise((e) => setTimeout(e, 40)), e.aborted) break;
					try {
						let e = ye(r.name, this.state.studentName, this.state.settings?.groups, this.getActivePresetDocuments());
						if (r.smartEvaluation = e, r.smartConfidence = e.confidence, r.smartDocType = e.docType, e.confidence >= 50 && e.docType) {
							r.docType = e.docType, r.isMatched = !0, e.confidence >= 80 && o++;
							let t = te(`${W(e.docType, this.state.studentName, this.state.settings?.groups, this.state.style).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim()}${r.ext || ("." + r.name.split(".").pop()).toLowerCase()}`, r.name, a, this.state.studentName);
							a.add(t), r.targetName = t, r.status = e.confidence >= 80 ? "matched" : "needs_review";
						} else r.isMatched = !1, r.docType = null, r.status = "unmatched";
					} catch (e) {
						console.error("[DocMitra Renamer] Filename match error on file:", r.name, e), r.smartConfidence = 0, r.isMatched = !1, r.docType = null, r.status = "unmatched";
					} finally {
						r.isScanning = !1;
					}
					this.updateTelemetry(), this.renderQueue(), await new Promise((e) => setTimeout(e, 40));
				}
			}
		} finally {
			this.state.isSmartScanning = !1, this.state.files.forEach((e) => {
				e.isScanning = !1;
			}), n && (n.classList.remove("smart-scan-pulse"), n.innerHTML = i), this.updateTelemetry(), this.renderQueue();
		}
		e.aborted || r.show("Smart Scan Complete", `${o} of ${t.length} documents identified with high confidence (>=80%).`, o > 0 ? "success" : "info");
	}
	async handleRenameAllMatched() {
		this.openCrossCheckModal();
	}
	loadPresetsAndSettings() {
		let e = null;
		try {
			let t = localStorage.getItem("docmitra_rename_presets");
			if (t) {
				let n = JSON.parse(t);
				n && typeof n == "object" && Object.keys(n).length > 0 && (e = n);
			}
		} catch (e) {
			console.warn("[DocMitra Renamer] Failed to parse stored presets:", e);
		}
		e ? this.state.documentPresets = e : (this.state.documentPresets = JSON.parse(JSON.stringify(yt)), this.savePresetsAndSettings());
		let t = localStorage.getItem("docmitra_active_preset"), n = Object.keys(this.state.documentPresets || yt);
		t && n.includes(t) ? this.state.activePreset = t : this.state.activePreset = n[0] || "MAHA DBT";
		try {
			let e = JSON.parse(localStorage.getItem("docmitra_deleted_shortcuts") || "[]");
			if (Array.isArray(e) && e.length > 0) {
				let t = new Set(e.map((e) => String(e).trim().toUpperCase()));
				this.shortcuts21 = this.shortcuts21.filter((e) => {
					let n = (e.code || "").toUpperCase(), r = Array.isArray(e.codes) ? e.codes.map((e) => String(e).trim().toUpperCase()) : [];
					return !(t.has(n) || r.some((e) => t.has(e)));
				});
			}
		} catch (e) {
			console.warn("[DocMitra Renamer] Failed to apply deleted shortcuts:", e);
		}
		try {
			let e = localStorage.getItem("docmitra_custom_shortcuts");
			if (e && (this.state.customShortcuts = JSON.parse(e), Array.isArray(this.state.customShortcuts))) for (let e of this.state.customShortcuts) {
				if (!e || !e.code) continue;
				let t = e.code.toUpperCase(), n = this.shortcuts21.findIndex((e) => e.code.toUpperCase() === t), r = {
					code: t,
					codes: e.codes || [t],
					label: e.label || e.canonical || t,
					canonical: T(e.canonical || e.label || t),
					keywords: Array.isArray(e.keywords) ? e.keywords : []
				};
				n === -1 ? this.shortcuts21.push(r) : this.shortcuts21[n] = r;
			}
		} catch (e) {
			console.warn("[DocMitra Renamer] Failed to parse custom shortcuts:", e);
		}
		let r = !1, i = (e) => {
			if (!e || typeof e != "string") return e;
			let t = e.trim().toUpperCase();
			return /^[A-Z0-9]+_\d+$/.test(t) ? t.replace(/_(\d+)$/, "$1") : t;
		};
		if (this.state.documentPresets && typeof this.state.documentPresets == "object") for (let e of Object.keys(this.state.documentPresets)) {
			let t = this.state.documentPresets[e];
			if (Array.isArray(t)) for (let e of t) {
				if (e && e.code) {
					let t = i(e.code);
					t !== e.code && (e.code = t, r = !0);
				}
				if (e && Array.isArray(e.codes)) {
					let t = e.codes.map((e) => i(e));
					JSON.stringify(t) !== JSON.stringify(e.codes) && (e.codes = t, r = !0);
				}
				if (e && Array.isArray(e.keywords)) {
					let t = e.keywords.length;
					e.keywords = e.keywords.filter((e) => {
						if (!e || typeof e != "string") return !1;
						let t = e.trim().toLowerCase();
						return !F.has(t);
					}), e.keywords.length !== t && (r = !0);
				}
			}
		}
		if (Array.isArray(this.state.customShortcuts)) for (let e of this.state.customShortcuts) {
			if (e && e.code) {
				let t = i(e.code);
				t !== e.code && (e.code = t, r = !0);
			}
			if (e && Array.isArray(e.codes)) {
				let t = e.codes.map((e) => i(e));
				JSON.stringify(t) !== JSON.stringify(e.codes) && (e.codes = t, r = !0);
			}
			if (e && Array.isArray(e.keywords)) {
				let t = e.keywords.length;
				e.keywords = e.keywords.filter((e) => {
					if (!e || typeof e != "string") return !1;
					let t = e.trim().toLowerCase();
					return !F.has(t);
				}), e.keywords.length !== t && (r = !0);
			}
		}
		if (Array.isArray(this.shortcuts21)) for (let e of this.shortcuts21) e && e.code && (e.code = i(e.code)), e && Array.isArray(e.codes) && (e.codes = e.codes.map((e) => i(e))), e && Array.isArray(e.keywords) && (e.keywords = e.keywords.filter((e) => {
			if (!e || typeof e != "string") return !1;
			let t = e.trim().toLowerCase();
			return !F.has(t);
		}));
		r && this.savePresetsAndSettings(), this.syncPresetsToShortcuts();
		let a = this.getAllPresetDocuments();
		O(a);
		for (let e of a) e && e.code && e.name && (z(e.code, e.name, e.keywords), E(e.name, e.name));
		try {
			let e = localStorage.getItem("docmitra_rename_linked_rules");
			e && (this.state.linkedRules = JSON.parse(e));
		} catch (e) {
			console.warn("[DocMitra Renamer] Failed to parse linked rules:", e);
		}
		let o = [
			{
				id: "link_10th",
				combined: "10TH MARKSHEET AND PASSING CERTIFICATE",
				part1: "10TH MARKSHEET",
				part2: "10TH PASSING CERTIFICATE"
			},
			{
				id: "link_12th",
				combined: "12TH MARKSHEET AND PASSING CERTIFICATE",
				part1: "12TH MARKSHEET",
				part2: "12TH PASSING CERTIFICATE"
			},
			{
				id: "link_nat_dom",
				combined: "NATIONALITY AND DOMICILE CERTIFICATE",
				part1: "DOMICILE CERTIFICATE",
				part2: "NATIONALITY CERTIFICATE"
			}
		];
		if (!Array.isArray(this.state.linkedRules) || this.state.linkedRules.length === 0) this.state.linkedRules = JSON.parse(JSON.stringify(o)), this.saveLinkedRules();
		else {
			this.state.linkedRules = this.state.linkedRules.map((e) => {
				let t = T(e.combined), n = T(e.part1), r = T(e.part2);
				return (t.includes("DOMICILE") && t.includes("NATIONALITY") || n === "DOMICILE CERTIFICATE" && (r.includes("DOMICILE") || r.includes("DOMOCILE") || r.includes("NATIONALITY"))) && (t = "NATIONALITY AND DOMICILE CERTIFICATE", n = "DOMICILE CERTIFICATE", r = "NATIONALITY CERTIFICATE"), t.includes("10TH") && t.includes("MARKSHEET") && t.includes("PASSING") && (t = "10TH MARKSHEET AND PASSING CERTIFICATE", n = "10TH MARKSHEET", r = "10TH PASSING CERTIFICATE"), t.includes("12TH") && t.includes("MARKSHEET") && t.includes("PASSING") && (t = "12TH MARKSHEET AND PASSING CERTIFICATE", n = "12TH MARKSHEET", r = "12TH PASSING CERTIFICATE"), {
					id: e.id || `link_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
					combined: t,
					part1: n,
					part2: r
				};
			});
			let e = /* @__PURE__ */ new Set();
			this.state.linkedRules = this.state.linkedRules.filter((t) => {
				let n = T(t.combined);
				return !e.has(n) && (e.add(n), !0);
			});
			for (let t of o) {
				let n = T(t.combined);
				e.has(n) || (this.state.linkedRules.push(JSON.parse(JSON.stringify(t))), e.add(n));
			}
			this.saveLinkedRules(), this.updateLinkedRulesCountBadge();
		}
	}
	savePresetsAndSettings() {
		try {
			localStorage.setItem("docmitra_rename_presets", JSON.stringify(this.state.documentPresets)), localStorage.setItem("docmitra_active_preset", this.state.activePreset), this.state.linkedRules && localStorage.setItem("docmitra_rename_linked_rules", JSON.stringify(this.state.linkedRules)), this.state.settings && (this.state.settings.activeChecklist = this.state.activePreset, this.state.settings.checklists = this.state.documentPresets, qe(this.state.settings)), this.state.customShortcuts && localStorage.setItem("docmitra_custom_shortcuts", JSON.stringify(this.state.customShortcuts)), Ye({ forms: this.state.documentPresets }).catch(() => {});
		} catch (e) {
			console.warn("[DocMitra Renamer] Failed to persist presets and settings:", e);
		}
	}
	saveLinkedRules() {
		try {
			Array.isArray(this.state.linkedRules) && localStorage.setItem("docmitra_rename_linked_rules", JSON.stringify(this.state.linkedRules));
		} catch (e) {
			console.warn("[DocMitra Renamer] Failed to save linked rules:", e);
		}
		this.updateLinkedRulesCountBadge();
	}
	updateLinkedRulesCountBadge() {
		let e = (this.state.linkedRules || []).length, t = document.getElementById("linkedRulesCountBadge");
		t && (t.textContent = String(e));
		let n = document.getElementById("linkedTableCountBadge");
		n && (n.textContent = String(e));
	}
	getLinkedRules() {
		return Array.isArray(this.state.linkedRules) && this.state.linkedRules.length > 0 ? this.state.linkedRules : [
			{
				id: "link_10th",
				combined: "10TH MARKSHEET AND PASSING CERTIFICATE",
				part1: "10TH MARKSHEET",
				part2: "10TH PASSING CERTIFICATE"
			},
			{
				id: "link_12th",
				combined: "12TH MARKSHEET AND PASSING CERTIFICATE",
				part1: "12TH MARKSHEET",
				part2: "12TH PASSING CERTIFICATE"
			},
			{
				id: "link_nat_dom",
				combined: "NATIONALITY AND DOMICILE CERTIFICATE",
				part1: "DOMICILE CERTIFICATE",
				part2: "NATIONALITY CERTIFICATE"
			}
		];
	}
	isChecklistRuleSatisfied(e, t = null) {
		let n = T(e), r;
		if (t) r = new Set(Array.from(t).map((e) => T(e)));
		else {
			r = /* @__PURE__ */ new Set();
			let e = this.getEffectiveStudentName ? this.getEffectiveStudentName() : this.state.studentName || this.state.folder?.name || "";
			for (let t of this.state.files || []) if (t.docType && r.add(T(t.docType)), t.smartDocType && r.add(T(t.smartDocType)), t.isRenamed || t.isMatched || t.status === "ready" || t.status === "renamed") {
				let n = H(t.name);
				if (e) {
					let t = e.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
					n = n.replace(RegExp(`(^|\\s)${t}(\\s|$)`, "gi"), " ").replace(/\s+/g, " ").trim();
				}
				n && r.add(T(n));
			}
		}
		if (r.has(n)) return !0;
		let i = this.getLinkedRules();
		for (let e of i) {
			let t = T(e.combined), i = T(e.part1), a = T(e.part2);
			if (t && (r.has(t) || t.includes("DOMICILE") && t.includes("NATIONALITY") && (r.has("NATIONALITY AND DOMICILE CERTIFICATE") || r.has("DOMICILE AND NATIONALITY CERTIFICATE"))) && (n === i || n === a || n.includes("DOMICILE") && (i.includes("DOMICILE") || a.includes("DOMICILE")) || n.includes("NATIONALITY") && (i.includes("NATIONALITY") || a.includes("NATIONALITY")))) return !0;
			if (n === t || t.includes("DOMICILE") && t.includes("NATIONALITY") && (n === "NATIONALITY AND DOMICILE CERTIFICATE" || n === "DOMICILE AND NATIONALITY CERTIFICATE")) {
				let e = r.has(i) || i.includes("DOMICILE") && r.has("DOMICILE CERTIFICATE"), t = r.has(a) || a.includes("NATIONALITY") && r.has("NATIONALITY CERTIFICATE");
				if (e && t) return !0;
			}
		}
		return !1;
	}
	syncPresetsToShortcuts() {
		if (!this.state.documentPresets) return;
		let e = /* @__PURE__ */ new Map();
		for (let t of this.shortcuts21) t && t.code && e.set(t.code.toUpperCase(), t);
		for (let t of Object.keys(this.state.documentPresets)) {
			let n = this.state.documentPresets[t];
			if (Array.isArray(n)) for (let t of n) {
				if (!t) continue;
				let n = (t.code || "").trim().toUpperCase();
				if (!n) continue;
				let r = (t.name || "").trim(), i = Array.isArray(t.keywords) ? t.keywords : typeof t.keywords == "string" ? t.keywords.split(",").map((e) => e.trim()) : [];
				if (e.has(n)) {
					let t = e.get(n);
					if (r && (t.canonical = r.toUpperCase(), t.label = r), Array.isArray(t.keywords)) {
						let e = /* @__PURE__ */ new Set([...t.keywords, ...i]);
						t.keywords = Array.from(e);
					} else t.keywords = i;
				} else {
					let t = {
						code: n,
						label: r || n,
						canonical: (r || n).toUpperCase(),
						keywords: i
					};
					this.shortcuts21.push(t), e.set(n, t);
				}
			}
		}
	}
	getAllPresetDocuments() {
		let e = /* @__PURE__ */ new Map();
		if (this.state.documentPresets) for (let t of Object.keys(this.state.documentPresets)) {
			let n = this.state.documentPresets[t];
			if (Array.isArray(n)) for (let t of n) {
				if (!t) continue;
				let n = (t.code || "").toUpperCase().trim(), r = (t.name || "").toUpperCase().trim(), i = n || r;
				i && !e.has(i) && e.set(i, {
					name: (t.name || "").toUpperCase(),
					code: n,
					keywords: Array.isArray(t.keywords) ? t.keywords : []
				});
			}
		}
		for (let t of this.shortcuts21) {
			let n = (t.code || "").toUpperCase().trim(), r = (t.canonical || t.label || "").toUpperCase().trim(), i = n || r;
			i && !e.has(i) && e.set(i, {
				name: r,
				code: n,
				keywords: Array.isArray(t.keywords) ? t.keywords : []
			});
		}
		return Array.from(e.values());
	}
	getShortCodeForDoc(e) {
		if (!e) return null;
		let t = e.toUpperCase().trim(), n = this.shortcuts21.find((e) => e.code.toUpperCase() === t || e.canonical && e.canonical.toUpperCase() === t || e.label && e.label.toUpperCase() === t);
		if (n && n.code) return n.code;
		let r = this.getAllPresetDocuments().find((e) => e.code.toUpperCase() === t || e.name.toUpperCase() === t);
		return r && r.code ? r.code : null;
	}
	getActivePresetDocuments() {
		let e = this.state.activePreset || "MAHA DBT";
		return (this.state.documentPresets && this.state.documentPresets[e] || this.state.documentPresets && this.state.documentPresets["MAHA DBT"] || []).map((e) => typeof e == "string" ? {
			name: e.toUpperCase(),
			code: "",
			keywords: [e.toLowerCase()]
		} : Array.isArray(e) ? {
			name: e[0].toUpperCase(),
			code: e[2] || "",
			keywords: e[1] || [e[0].toLowerCase()]
		} : {
			name: (e.name || "").toUpperCase(),
			code: (e.code || "").toUpperCase(),
			keywords: e.keywords || [e.name?.toLowerCase()]
		});
	}
	handleOpenSettingsModal(e = "presets") {
		let t = document.getElementById("modalRenameSettings");
		t && (t.classList.remove("hidden"), this.renderSettingsModal(e));
	}
	handleCloseSettingsModal() {
		let e = document.getElementById("modalRenameSettings");
		e && e.classList.add("hidden"), this._presetDocsSearchQuery = "", this._shortcutsSearchQuery = "";
		let t = document.getElementById("inputSearchPresetDocs");
		t && (t.value = "");
		let n = document.getElementById("inputSearchShortcuts");
		n && (n.value = ""), this._recalculateTargetNames(!0), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview();
	}
	renderSettingsModal(e = "presets") {
		let t = document.getElementById("tabContentPresets"), n = document.getElementById("tabContentShortcuts"), r = document.getElementById("tabContentLinked"), i = document.getElementById("tabBtnPresets"), a = document.getElementById("tabBtnShortcuts"), o = document.getElementById("tabBtnLinked");
		[
			i,
			a,
			o
		].forEach((e) => {
			e?.classList.remove("text-primary", "border-primary", "font-bold"), e?.classList.add("text-secondary", "border-transparent", "font-medium");
		}), t?.classList.add("hidden"), n?.classList.add("hidden"), r?.classList.add("hidden"), e === "presets" ? (t?.classList.remove("hidden"), i?.classList.add("text-primary", "border-primary", "font-bold"), i?.classList.remove("text-secondary", "border-transparent", "font-medium")) : e === "shortcuts" ? (n?.classList.remove("hidden"), a?.classList.add("text-primary", "border-primary", "font-bold"), a?.classList.remove("text-secondary", "border-transparent", "font-medium")) : e === "linked" && (r?.classList.remove("hidden"), o?.classList.add("text-primary", "border-primary", "font-bold"), o?.classList.remove("text-secondary", "border-transparent", "font-medium")), this.buildSettingsPresetDropdown(), this.renderPresetDocsTable(), this.renderShortcutsTable(), this.renderLinkedRulesTable();
	}
	renderPresetDocsTable() {
		let e = this.getActivePresetDocuments(), t = document.getElementById("presetDocCountBadge"), n = document.getElementById("presetDocsTableBody");
		if (!n) return;
		n.innerHTML = "";
		let r = (this._presetDocsSearchQuery || "").trim().toLowerCase(), i = r ? e.filter((e) => {
			let t = (e.name || "").toLowerCase(), n = (Array.isArray(e.keywords) ? e.keywords.join(" ") : e.keywords || "").toLowerCase();
			return t.includes(r) || n.includes(r);
		}) : e;
		if (t && (t.textContent = r ? `${i.length} / ${e.length}` : String(e.length)), i.length === 0) {
			let e = document.createElement("tr");
			e.innerHTML = r ? `<td colspan="4" class="py-6 text-center text-secondary italic">No documents match "${this._presetDocsSearchQuery}".</td>` : "<td colspan=\"4\" class=\"py-6 text-center text-secondary italic\">No documents in this preset. Click \"Add Document\" above.</td>", n.appendChild(e);
		} else i.forEach((t, r) => {
			let i = document.createElement("tr");
			i.className = "row-compact-42 hover:bg-surface-container-low transition-colors group";
			let a = e.indexOf(t);
			i.innerHTML = `
        <td class="py-1 px-3 text-center text-secondary font-mono-code text-[11px]" style="width: 44px;">${r + 1}</td>
        <td class="py-1 px-3 font-semibold text-on-surface truncate text-[12px]" style="width: 32%;" title="${K(t.name)}">${K(t.name)}</td>
        <td class="py-1 px-3 text-secondary text-[11px] overflow-visible relative" style="width: 55%;">${this._renderKeywordsWithPopover(t.keywords)}</td>
        <td class="py-1 px-3 text-right whitespace-nowrap pr-4" style="width: 80px;">
          <div class="flex items-center justify-end gap-1">
            <button class="w-6 h-6 rounded hover:bg-primary/10 text-secondary hover:text-primary transition-colors flex items-center justify-center cursor-pointer btn-edit-doc" title="Edit document" type="button" data-doc-idx="${a}">
              <span class="material-symbols-outlined text-[15px]">edit</span>
            </button>
            <button class="w-6 h-6 rounded hover:bg-error/10 text-secondary hover:text-error transition-colors flex items-center justify-center cursor-pointer btn-del-doc" title="Remove document from preset" type="button" data-doc-idx="${a}">
              <span class="material-symbols-outlined text-[15px]">delete</span>
            </button>
          </div>
        </td>
      `;
			let o = i.querySelector(".btn-edit-doc");
			o && o.addEventListener("click", () => this.openEditDocumentModal(t, a));
			let s = i.querySelector(".btn-del-doc");
			s && s.addEventListener("click", () => this.handleRemoveDocFromPreset(a)), this._initKeywordPopoverEvents(i), n.appendChild(i);
		});
	}
	_renderKeywordsWithPopover(e) {
		let t = Array.isArray(e) ? e : typeof e == "string" && e ? e.split(",").map((e) => e.trim()).filter(Boolean) : [];
		if (!t || t.length === 0) return "<span class=\"italic opacity-50 text-[11px]\">-</span>";
		let n = t.slice(0, 2), r = t.slice(2), i = n.map((e) => `<span class="px-2 py-0.5 rounded bg-surface-container text-on-surface font-medium text-[11px] border border-outline-variant/30 shrink-0 truncate max-w-[120px]" title="${K(e)}">${K(e)}</span>`).join("");
		if (r.length === 0) return `<div class="flex items-center gap-1.5 h-full overflow-hidden">${i}</div>`;
		let a = r.map((e) => `<span class="px-1.5 py-0.5 rounded bg-surface-container text-secondary text-[10px] border border-outline-variant/30">${K(e)}</span>`).join("");
		return `
      <div class="flex items-center gap-1.5 h-full overflow-visible">
        ${i}
        <div class="relative inline-block keyword-popover-container">
          <button type="button" class="btn-kw-popover px-2 py-0.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[10px] border border-primary/20 cursor-pointer transition-all flex items-center gap-0.5 shrink-0 select-none" title="Click to view all ${t.length} keywords">
            <span>+${r.length} more</span>
            <span class="material-symbols-outlined text-[12px]">expand_more</span>
          </button>
          <div class="keyword-popover-card hidden">
            <div class="text-[10px] font-bold text-secondary uppercase font-mono-code mb-1.5 flex items-center justify-between">
              <span>All ${t.length} Keyword Aliases</span>
              <span class="text-primary font-bold">100% Match Engine</span>
            </div>
            <div class="flex flex-wrap gap-1 max-h-40 overflow-y-auto pr-1 custom-pan-scroll">
              ${a}
            </div>
          </div>
        </div>
      </div>
    `;
	}
	_initKeywordPopoverEvents(e) {
		e && e.querySelectorAll(".btn-kw-popover").forEach((e) => {
			e.addEventListener("click", (t) => {
				t.stopPropagation();
				let n = e.closest(".keyword-popover-container")?.querySelector(".keyword-popover-card");
				if (!n) return;
				let r = n.classList.contains("hidden");
				document.querySelectorAll(".keyword-popover-card:not(.hidden)").forEach((e) => e.classList.add("hidden")), r && n.classList.remove("hidden");
			});
		});
	}
	renderShortcutsTable() {
		let e = document.getElementById("shortcutsTableBody");
		if (!e) return;
		e.innerHTML = "";
		let t = document.getElementById("shortcutsCountBadge"), n = this.shortcuts21.length, r = (this._shortcutsSearchQuery || "").trim().toLowerCase(), i = r ? this.shortcuts21.filter((e) => {
			let t = (Array.isArray(e.codes) && e.codes.length > 0 ? e.codes : e.code ? [e.code] : []).some((e) => (e || "").toLowerCase().includes(r)), n = (e.canonical || e.label || "").toLowerCase(), i = (Array.isArray(e.keywords) ? e.keywords.join(" ") : e.keywords || "").toLowerCase();
			return t || n.includes(r) || i.includes(r);
		}) : this.shortcuts21;
		if (t && (t.textContent = r ? `${i.length} / ${n}` : String(n)), i.length === 0) {
			let t = document.createElement("tr");
			t.innerHTML = `<td colspan="5" class="py-6 text-center text-secondary italic">No shortcuts match "${this._shortcutsSearchQuery}".</td>`, e.appendChild(t);
		} else i.forEach((t, n) => {
			let r = document.createElement("tr");
			r.className = "row-compact-42 hover:bg-surface-container-low transition-colors group";
			let i = Array.isArray(t.codes) && t.codes.length > 0 ? t.codes : t.code ? [t.code] : [], a = i.map((e) => `<span class="px-1.5 py-0.5 rounded font-mono-code font-bold text-[10px] ${gt(e)}">${e}</span>`).join(" ");
			r.innerHTML = `
        <td class="py-1 px-3 text-center text-secondary font-mono-code text-[11px]" style="width: 44px;">${n + 1}</td>
        <td class="py-1 px-3 whitespace-normal" style="width: 15%;"><div class="flex flex-wrap gap-1 max-h-[30px] overflow-hidden">${a}</div></td>
        <td class="py-1 px-3 font-semibold text-on-surface truncate text-[12px]" style="width: 25%;" title="${K(t.canonical || t.label)}">${K(t.canonical || t.label)}</td>
        <td class="py-1 px-3 text-secondary text-[11px] overflow-visible relative" style="width: 46%;">${this._renderKeywordsWithPopover(t.keywords)}</td>
        <td class="py-1 px-3 text-right whitespace-nowrap pr-4" style="width: 80px;">
          <div class="flex items-center justify-end gap-1">
            <button class="w-6 h-6 rounded hover:bg-primary/10 text-secondary hover:text-primary transition-colors flex items-center justify-center cursor-pointer btn-edit-shortcut" title="Edit shortcut" type="button" data-code="${t.code || i[0]}">
              <span class="material-symbols-outlined text-[15px]">edit</span>
            </button>
            <button class="w-6 h-6 rounded hover:bg-error/10 text-secondary hover:text-error transition-colors flex items-center justify-center cursor-pointer btn-del-shortcut" title="Delete shortcut" type="button" data-code="${t.code || i[0]}">
              <span class="material-symbols-outlined text-[15px]">delete</span>
            </button>
          </div>
        </td>
      `;
			let o = r.querySelector(".btn-edit-shortcut");
			o && o.addEventListener("click", () => this.handleEditShortcut(t.code || i[0]));
			let s = r.querySelector(".btn-del-shortcut");
			s && s.addEventListener("click", () => this.handleRemoveShortcut(t.code || i[0])), this._initKeywordPopoverEvents(r), e.appendChild(r);
		});
	}
	handleSwitchActivePreset(e) {
		e && this.state.documentPresets[e] && (this.state.activePreset = e, this.savePresetsAndSettings(), this._recalculateTargetNames(!0), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.renderSettingsModal("presets"), r.show("Preset Switched", `Active preset: ${e}`, "success"));
	}
	_showInlinePresetAction(e, t, n) {
		let r = document.getElementById("settingsPresetContainer");
		if (!r) return;
		r.innerHTML = "";
		let i = document.createElement("div");
		i.id = "settingsPresetInlineForm", i.className = "flex items-center gap-1.5 bg-surface-container-lowest border-2 border-primary rounded-xl px-2.5 h-[38px] shadow-sm select-none min-w-[260px] animate-in fade-in duration-100";
		let a = document.createElement("span");
		a.className = "w-1.5 h-1.5 rounded-full bg-primary inline-block shrink-0 shadow-[0_0_6px_rgba(0,55,176,0.4)]", i.appendChild(a);
		let o = document.createElement("span");
		o.className = "font-mono-code text-[10px] text-primary uppercase font-bold tracking-wider shrink-0", o.textContent = `${e}:`, i.appendChild(o);
		let s = document.createElement("input");
		s.id = "inputInlinePresetAction", s.type = "text", s.value = t || "", s.className = "font-mono-code text-[12px] font-bold text-on-surface bg-transparent border-b border-primary/50 focus:border-primary focus:outline-none w-44 uppercase px-1", i.appendChild(s);
		let c = document.createElement("button");
		c.id = "btnApplyInlinePresetAction", c.type = "button", c.className = "w-6 h-6 rounded bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white flex items-center justify-center cursor-pointer transition shrink-0", c.title = "Apply (Enter)", c.innerHTML = "<svg class=\"w-3.5 h-3.5\" fill=\"none\" stroke=\"currentColor\" viewBox=\"0 0 24 24\"><path d=\"M5 13l4 4L19 7\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", i.appendChild(c);
		let l = document.createElement("button");
		l.id = "btnCancelInlinePresetAction", l.type = "button", l.className = "w-6 h-6 rounded bg-slate-200 hover:bg-slate-300 active:scale-95 text-slate-700 flex items-center justify-center cursor-pointer transition shrink-0", l.title = "Cancel (Esc)", l.innerHTML = "<svg class=\"w-3.5 h-3.5\" fill=\"none\" stroke=\"currentColor\" viewBox=\"0 0 24 24\"><path d=\"M6 18L18 6M6 6l12 12\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", i.appendChild(l), r.appendChild(i), s.focus(), s.select();
		let u = () => {
			let e = s.value.trim().toUpperCase();
			e ? n(e) : this.buildSettingsPresetDropdown();
		};
		c.onclick = (e) => {
			e.stopPropagation(), u();
		}, l.onclick = (e) => {
			e.stopPropagation(), this.buildSettingsPresetDropdown();
		}, s.onkeydown = (e) => {
			e.key === "Enter" ? (e.preventDefault(), e.stopPropagation(), u()) : e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), this.buildSettingsPresetDropdown());
		};
	}
	showCustomConfirmationDialog({ title: e = "Confirm Action", messageHtml: t = "", confirmText: n = "Confirm", onConfirm: r = null }) {
		let i = document.getElementById("modalConfirmActionDialog");
		i || (i = document.createElement("div"), i.id = "modalConfirmActionDialog", i.className = "fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 select-none animate-in fade-in duration-150", document.body.appendChild(i)), i.innerHTML = `
      <div class="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-rose-200 overflow-hidden p-5 flex flex-col items-center text-center space-y-4">
        <div class="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="space-y-1">
          <h3 class="text-base font-bold text-slate-900 font-heading">${K(e)}</h3>
          <p class="text-xs text-slate-600 leading-relaxed">
            ${t}
          </p>
        </div>
        <div class="flex items-center justify-center gap-2.5 w-full pt-1">
          <button id="btnCancelCustomConfirm" type="button" class="flex-1 py-2 px-3 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer">
            Cancel
          </button>
          <button id="btnProceedCustomConfirm" type="button" class="flex-1 py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-xs font-bold shadow-xs transition cursor-pointer">
            ${K(n)}
          </button>
        </div>
      </div>
    `, i.classList.remove("hidden");
		let a = () => {
			i.classList.add("hidden"), document.removeEventListener("keydown", o);
		}, o = (e) => {
			e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), a());
		};
		document.addEventListener("keydown", o);
		let s = i.querySelector("#btnCancelCustomConfirm");
		s && (s.onclick = a), i.onclick = (e) => {
			e.target === i && a();
		};
		let c = i.querySelector("#btnProceedCustomConfirm");
		c && (c.onclick = () => {
			a(), typeof r == "function" && r();
		});
	}
	showCustomPresetDeleteDialog(e) {
		this.showCustomConfirmationDialog({
			title: "Delete Preset",
			messageHtml: `Are you sure you want to permanently delete preset <strong class="text-rose-700 font-mono">${K(e)}</strong>?`,
			confirmText: "Delete Preset",
			onConfirm: () => {
				delete this.state.documentPresets[e], this.state.settings && this.state.settings.checklists && delete this.state.settings.checklists[e];
				let t = Object.keys(this.state.documentPresets);
				this.state.activePreset = t[0] || "MAHA DBT", this.savePresetsAndSettings(), this._recalculateTargetNames(!0), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.renderSettingsModal("presets"), r.show("Preset Deleted", `Preset "${e}" deleted. Switched to ${this.state.activePreset}.`, "info");
			}
		});
	}
	renderLinkedRulesTable() {
		let e = this.getLinkedRules(), t = document.getElementById("linkedTableCountBadge"), n = document.getElementById("linkedRulesCountBadge"), r = document.getElementById("linkedRulesTableBody");
		if (!r) return;
		r.innerHTML = "";
		let i = (this._linkedRulesSearchQuery || "").trim().toLowerCase(), a = i ? e.filter((e) => {
			let t = (e.combined || "").toLowerCase(), n = (e.part1 || "").toLowerCase(), r = (e.part2 || "").toLowerCase();
			return t.includes(i) || n.includes(i) || r.includes(i);
		}) : e;
		if (t && (t.textContent = i ? `${a.length} / ${e.length}` : String(e.length)), n && (n.textContent = String(e.length)), a.length === 0) {
			let e = document.createElement("tr");
			e.innerHTML = i ? `<td colspan="5" class="py-6 text-center text-secondary italic">No linked rules match "${K(this._linkedRulesSearchQuery)}".</td>` : "<td colspan=\"5\" class=\"py-6 text-center text-secondary italic\">No linked rules configured. Click \"+ Add Link Rule\" to link combined documents.</td>", r.appendChild(e);
		} else a.forEach((e, t) => {
			let n = document.createElement("tr");
			n.className = "row-compact-42 hover:bg-surface-container-low transition-colors group", n.innerHTML = `
        <td class="py-1 px-3 text-center text-secondary font-mono-code text-[11px]" style="width: 44px;">${t + 1}</td>
        <td class="py-1 px-3 font-semibold text-primary truncate text-[12px]" style="width: 32%;" title="${K(e.combined)}">
          <div class="flex items-center gap-1.5 truncate">
            <span class="material-symbols-outlined text-[14px] text-primary shrink-0">link</span>
            <span class="truncate">${K(e.combined)}</span>
          </div>
        </td>
        <td class="py-1 px-3 text-on-surface truncate text-[12px]" style="width: 27%;" title="${K(e.part1)}">
          <span class="px-2 py-0.5 rounded bg-surface-container text-slate-800 text-[11px] font-mono-code">${K(e.part1)}</span>
        </td>
        <td class="py-1 px-3 text-on-surface truncate text-[12px]" style="width: 27%;" title="${K(e.part2)}">
          <span class="px-2 py-0.5 rounded bg-surface-container text-slate-800 text-[11px] font-mono-code">${K(e.part2)}</span>
        </td>
        <td class="py-1 px-3 text-right whitespace-nowrap pr-4" style="width: 80px;">
          <div class="flex items-center justify-end gap-1">
            <button class="w-6 h-6 rounded hover:bg-primary/10 text-secondary hover:text-primary transition-colors flex items-center justify-center cursor-pointer btn-edit-link" title="Edit linked rule" type="button" data-rule-id="${K(e.id)}">
              <span class="material-symbols-outlined text-[15px]">edit</span>
            </button>
            <button class="w-6 h-6 rounded hover:bg-error/10 text-secondary hover:text-error transition-colors flex items-center justify-center cursor-pointer btn-del-link" title="Delete linked rule" type="button" data-rule-id="${K(e.id)}">
              <span class="material-symbols-outlined text-[15px]">delete</span>
            </button>
          </div>
        </td>
      `;
			let i = n.querySelector(".btn-edit-link");
			i && i.addEventListener("click", () => this.openAddLinkRuleModal(e.id));
			let a = n.querySelector(".btn-del-link");
			a && a.addEventListener("click", () => this.handleDeleteLinkRule(e.id)), r.appendChild(n);
		});
	}
	getMasterCanonicalDocuments() {
		let e = /* @__PURE__ */ new Map();
		if (Array.isArray(this.shortcuts21)) for (let t of this.shortcuts21) {
			let n = (t.canonical || t.label || t.name || "").trim();
			if (!n) continue;
			let r = T(n);
			r && !e.has(r) && e.set(r, {
				name: r,
				code: t.code || ""
			});
		}
		if (this.state.documentPresets) {
			for (let t of Object.values(this.state.documentPresets)) if (Array.isArray(t)) for (let n of t) {
				let t = (n.name || n.label || n || "").trim();
				if (!t) continue;
				let r = T(t);
				r && !e.has(r) && e.set(r, {
					name: r,
					code: n.code || ""
				});
			}
		}
		for (let t of [
			{
				name: "10TH MARKSHEET AND PASSING CERTIFICATE",
				code: "10MP"
			},
			{
				name: "12TH MARKSHEET AND PASSING CERTIFICATE",
				code: "12MP"
			},
			{
				name: "NATIONALITY AND DOMICILE CERTIFICATE",
				code: "DM"
			}
		]) {
			let n = T(t.name);
			n && !e.has(n) && e.set(n, {
				name: n,
				code: t.code
			});
		}
		let t = this.getLinkedRules();
		for (let n of t) {
			if (n.combined) {
				let t = T(n.combined);
				t && !e.has(t) && e.set(t, {
					name: t,
					code: "LINK"
				});
			}
			if (n.part1) {
				let t = T(n.part1);
				t && !e.has(t) && e.set(t, {
					name: t,
					code: ""
				});
			}
			if (n.part2) {
				let t = T(n.part2);
				t && !e.has(t) && e.set(t, {
					name: t,
					code: ""
				});
			}
		}
		let n = /\b(test|anita|vijay|all document|2026)\b/i;
		return Array.from(e.values()).filter((e) => !!e.name && !n.test(e.name)).sort((e, t) => e.name.localeCompare(t.name));
	}
	_renderSearchableCombobox(e, t, { placeholder: n, selectedVal: r, excludedDocs: i = [], onChange: a }) {
		let o = document.getElementById(e), s = document.getElementById(t);
		if (!o || !s) return;
		s.value = r || "", o.innerHTML = "";
		let c = this.getMasterCanonicalDocuments(), l = new Set((i || []).map((e) => (e || "").trim().toUpperCase())), u = c.filter((e) => !l.has(e.name.trim().toUpperCase())), d = c.find((e) => e.name.toUpperCase() === (r || "").toUpperCase()), f = d ? d.code ? `[${d.code}] ${d.name}` : d.name : r || n, p = document.createElement("div");
		p.className = "combobox-trigger w-full h-10 px-3 rounded-xl bg-surface border border-outline-variant/60 hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-primary/20 flex items-center justify-between cursor-pointer transition-all shadow-2xs select-none";
		let m = document.createElement("span");
		m.className = `truncate font-mono-code text-[12px] font-bold ${r ? "text-on-surface" : "text-secondary/70"}`, m.textContent = f, p.appendChild(m);
		let h = document.createElement("span");
		h.className = "material-symbols-outlined text-[18px] text-secondary shrink-0 transition-transform duration-150", h.textContent = "expand_more", p.appendChild(h), o.appendChild(p);
		let g = document.createElement("div");
		g.className = "combobox-panel hidden absolute top-[calc(100%+4px)] left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-2xl z-[10000] overflow-hidden flex flex-col animate-in fade-in duration-100";
		let _ = document.createElement("div");
		_.className = "p-2 border-b border-slate-100 bg-slate-50/90 sticky top-0 z-10 flex items-center gap-1.5", _.innerHTML = `
      <span class="material-symbols-outlined text-[16px] text-slate-400 shrink-0">search</span>
      <input type="text" class="combobox-search-input w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[12px] font-mono-code font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all" placeholder="Type name or code to filter ${u.length} documents...">
    `, g.appendChild(_);
		let v = _.querySelector("input"), y = document.createElement("div");
		y.className = "combobox-items-list max-h-52 overflow-y-auto divide-y divide-slate-50 py-1", g.appendChild(y), o.appendChild(g);
		let b = (e = "") => {
			y.innerHTML = "";
			let t = e.trim().toLowerCase(), n = t ? u.filter((e) => e.name.toLowerCase().includes(t) || e.code && e.code.toLowerCase().includes(t)) : u;
			if (n.length === 0) {
				let e = document.createElement("div");
				e.className = "p-4 text-center text-[12px] text-slate-400 italic", e.textContent = "No matching documents found", y.appendChild(e);
			} else n.forEach((e) => {
				let t = e.name, n = e.code, i = r && t.toUpperCase() === r.toUpperCase(), o = document.createElement("div");
				o.className = `combobox-item px-3 py-2 text-[12px] font-mono-code font-semibold cursor-pointer flex items-center justify-between transition-colors ${i ? "bg-blue-50 text-blue-700 font-bold" : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"}`;
				let c = document.createElement("div");
				if (c.className = "flex items-center gap-2 truncate mr-2", n) {
					let e = document.createElement("span");
					e.className = `px-1.5 py-0.5 rounded font-mono-code font-bold text-[10px] shrink-0 ${gt(n)}`, e.textContent = n, c.appendChild(e);
				}
				let l = document.createElement("span");
				if (l.className = "truncate", l.textContent = t, c.appendChild(l), o.appendChild(c), i) {
					let e = document.createElement("span");
					e.className = "material-symbols-outlined text-[16px] text-blue-600 shrink-0", e.textContent = "check", o.appendChild(e);
				}
				o.addEventListener("click", (e) => {
					e.stopPropagation(), s.value = t, m.textContent = n ? `[${n}] ${t}` : t, m.classList.remove("text-secondary/70"), m.classList.add("text-on-surface"), S(), typeof a == "function" && a(t);
				}), y.appendChild(o);
			});
		};
		b(""), v && (v.addEventListener("input", (e) => {
			b(e.target.value);
		}), v.addEventListener("click", (e) => e.stopPropagation()));
		let x = () => {
			document.querySelectorAll(".combobox-panel").forEach((e) => {
				e !== g && e.classList.add("hidden");
			}), g.classList.remove("hidden"), h.style.transform = "rotate(180deg)", v && (v.value = "", b(""), setTimeout(() => v.focus(), 50));
		}, S = () => {
			g.classList.add("hidden"), h.style.transform = "rotate(0deg)";
		};
		p.addEventListener("click", (e) => {
			e.stopPropagation(), g.classList.contains("hidden") ? x() : S();
		});
		let C = (e) => {
			o.contains(e.target) || (S(), document.removeEventListener("click", C));
		};
		document.addEventListener("click", C);
	}
	openAddLinkRuleModal(e = null) {
		let t = document.getElementById("modalAddLinkRule");
		if (!t) return;
		let n = document.getElementById("modalAddLinkRuleTitle"), r = document.getElementById("inputEditLinkRuleId"), i = null;
		e && (i = this.getLinkedRules().find((t) => t.id === e));
		let a = i && i.part1 || "", o = i && i.part2 || "", s = i && i.combined || "";
		i ? (n && (n.textContent = "Edit Link Rule"), r && (r.value = i.id)) : (n && (n.textContent = "Add Link Rule"), r && (r.value = ""));
		let c = () => {
			this._renderSearchableCombobox("comboboxContainerPart1", "selectLinkPart1", {
				placeholder: "-- Select Document No. 1 --",
				selectedVal: a,
				excludedDocs: [],
				onChange: (e) => {
					a = e, o && o.toUpperCase() === a.toUpperCase() && (o = ""), s && s.toUpperCase() === a.toUpperCase() && (s = ""), c();
				}
			}), this._renderSearchableCombobox("comboboxContainerPart2", "selectLinkPart2", {
				placeholder: "-- Select Document No. 2 --",
				selectedVal: o,
				excludedDocs: a ? [a] : [],
				onChange: (e) => {
					o = e, s && s.toUpperCase() === o.toUpperCase() && (s = ""), c();
				}
			}), this._renderSearchableCombobox("comboboxContainerCombined", "selectLinkCombined", {
				placeholder: "-- Select Combined Document --",
				selectedVal: s,
				excludedDocs: [a, o].filter(Boolean),
				onChange: (e) => {
					s = e, c();
				}
			});
		};
		c(), t.classList.remove("hidden");
	}
	closeAddLinkRuleModal() {
		let e = document.getElementById("modalAddLinkRule");
		e && e.classList.add("hidden");
		let t = document.getElementById("inputEditLinkRuleId");
		t && (t.value = ""), document.querySelectorAll(".combobox-panel").forEach((e) => e.classList.add("hidden"));
	}
	handleSaveLinkRule() {
		let e = document.getElementById("inputEditLinkRuleId"), t = document.getElementById("selectLinkCombined"), n = document.getElementById("selectLinkPart1"), i = document.getElementById("selectLinkPart2"), a = e ? e.value.trim() : "", o = t ? t.value.trim().toUpperCase() : "", s = n ? n.value.trim().toUpperCase() : "", c = i ? i.value.trim().toUpperCase() : "";
		if (!o || !s || !c) r.show("Missing Selection", "Please select Document No. 1, Document No. 2, and Combined Document.", "warning");
		else if (s === c) r.show("Invalid Rule", "Document No. 1 and Document No. 2 cannot be the same document.", "warning");
		else if (o === s || o === c) r.show("Invalid Rule", "Combined document cannot be identical to its component parts.", "warning");
		else if (this.getLinkedRules().find((e) => {
			if (a && e.id === a) return !1;
			let t = (e.combined || "").toUpperCase() === o, n = (e.part1 || "").toUpperCase() === s && (e.part2 || "").toUpperCase() === c || (e.part1 || "").toUpperCase() === c && (e.part2 || "").toUpperCase() === s;
			return t || n;
		})) r.show("Duplicate Rule", "A link rule with these documents already exists.", "warning");
		else {
			if (a) {
				let e = this.state.linkedRules.findIndex((e) => e.id === a);
				e !== -1 && (this.state.linkedRules[e] = {
					id: a,
					combined: o,
					part1: s,
					part2: c
				});
			} else {
				let e = `link_${Date.now()}`;
				Array.isArray(this.state.linkedRules) || (this.state.linkedRules = []), this.state.linkedRules.push({
					id: e,
					combined: o,
					part1: s,
					part2: c
				});
			}
			this.saveLinkedRules(), this.closeAddLinkRuleModal(), this.renderLinkedRulesTable(), this.updateTelemetry(), this.updateMissingModal(), r.show("Rule Saved", `Linked rule for "${o}" saved successfully.`, "success");
		}
	}
	handleDeleteLinkRule(e) {
		let t = this.getLinkedRules().find((t) => t.id === e);
		t && this.showCustomConfirmationDialog({
			title: "Delete Link Rule",
			messageHtml: `Are you sure you want to permanently delete the link rule for <strong class="text-rose-700 font-mono">${K(t.combined)}</strong>?`,
			confirmText: "Delete Rule",
			onConfirm: () => {
				this.state.linkedRules = this.getLinkedRules().filter((t) => t.id !== e), this.saveLinkedRules(), this.renderLinkedRulesTable(), this.updateTelemetry(), this.updateMissingModal(), r.show("Rule Deleted", `Removed linked rule for "${t.combined}".`, "info");
			}
		});
	}
	handleNewPreset() {
		this._showInlinePresetAction("NEW", "", (e) => {
			this.state.documentPresets[e] ? r.show("Preset Exists", `Preset "${e}" already exists.`, "warning") : (this.state.documentPresets[e] = [], this.handleSwitchActivePreset(e), r.show("Preset Created", `New preset "${e}" created.`, "success"));
		});
	}
	handleCopyPreset() {
		let e = this.state.activePreset, t = this.state.documentPresets[e] || [], n = `${e} 2`, i = 2;
		for (; this.state.documentPresets[n];) i++, n = `${e} ${i}`;
		this._showInlinePresetAction("COPY TO", n, (n) => {
			this.state.documentPresets[n] ? r.show("Duplicate Preset", `Preset "${n}" already exists.`, "warning") : (this.state.documentPresets[n] = JSON.parse(JSON.stringify(t)), this.handleSwitchActivePreset(n), r.show("Preset Copied", `Copied "${e}" to "${n}".`, "success"));
		});
	}
	handleRenamePreset() {
		let e = this.state.activePreset;
		this._showInlinePresetAction("RENAME", e, (t) => {
			t === e ? this.buildSettingsPresetDropdown() : this.state.documentPresets[t] ? r.show("Duplicate Name", `Preset "${t}" already exists.`, "warning") : (this.state.documentPresets[t] = this.state.documentPresets[e], delete this.state.documentPresets[e], this.handleSwitchActivePreset(t), r.show("Preset Renamed", `Preset renamed to "${t}".`, "success"));
		});
	}
	handleDeletePreset() {
		if (Object.keys(this.state.documentPresets).length <= 1) {
			r.show("Cannot Delete", "At least one preset must remain.", "warning");
			return;
		}
		let e = this.state.activePreset;
		this.showCustomPresetDeleteDialog(e);
	}
	handleResetPresetsDefault() {
		this.showCustomConfirmationDialog({
			title: "Reset Presets",
			messageHtml: "Reset document presets to factory defaults? All custom presets will be removed and default 4 presets restored.",
			confirmText: "Reset Presets",
			onConfirm: () => {
				this.state.documentPresets = JSON.parse(JSON.stringify(yt)), this.state.activePreset = "MAHA DBT", this.state.customShortcuts = [], this.shortcuts21 = JSON.parse(JSON.stringify(_t)), this.savePresetsAndSettings(), this._recalculateTargetNames(!0), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.renderSettingsModal("presets"), r.show("Reset Complete", "Document presets restored to factory defaults.", "success");
			}
		});
	}
	handleRemoveDocFromPreset(e) {
		let t = this.state.documentPresets[this.state.activePreset];
		if (t && t[e]) {
			let n = t.splice(e, 1)[0];
			this.savePresetsAndSettings(), this._recalculateTargetNames(!0), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.renderSettingsModal("presets"), r.show("Document Removed from Preset", `${n.name || "Document"} unlinked from "${this.state.activePreset}". Global shortcut preserved.`, "info");
		}
	}
	handleRemoveShortcut(e) {
		if (!e) return;
		let t = String(e).trim().toUpperCase(), n = this.shortcuts21.find((e) => e.code && e.code.toUpperCase() === t || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === t)), i = (n?.canonical || n?.label || t).toUpperCase();
		this.shortcuts21 = n ? this.shortcuts21.filter((e) => e !== n) : this.shortcuts21.filter((e) => e.code.toUpperCase() !== t), this.state.customShortcuts && (this.state.customShortcuts = this.state.customShortcuts.filter((e) => {
			if (e === n || e.code && e.code.toUpperCase() === t || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === t)) return !1;
			let r = (e.canonical || e.label || "").toUpperCase();
			return !(r && r === i);
		}));
		let a = 0;
		if (this.state.documentPresets) for (let e of Object.keys(this.state.documentPresets)) {
			let n = this.state.documentPresets[e];
			if (Array.isArray(n)) {
				let r = n.length;
				this.state.documentPresets[e] = n.filter((e) => {
					let n = (e.name || "").trim().toUpperCase(), r = (e.code || "").trim().toUpperCase();
					return !(n && n === i || r && r === t);
				}), n.length < r && a++;
			}
		}
		try {
			let e = JSON.parse(localStorage.getItem("docmitra_deleted_shortcuts") || "[]");
			e.includes(t) || (e.push(t), localStorage.setItem("docmitra_deleted_shortcuts", JSON.stringify(e)));
		} catch {}
		this.savePresetsAndSettings(), this.renderSettingsModal("shortcuts"), r.show("Shortcut Removed", `Removed "${i}" and unlinked from ${a} preset(s).`, "info");
	}
	openEditDocumentModal(e, t) {
		this._editingDocIdx = t, this._editingShortcutCode = null, this.openAddDocumentModal(e, !1);
	}
	handleEditShortcut(e) {
		let t = (e || "").toUpperCase(), n = this.resolveShortcut(t) || this.shortcuts21.find((e) => e.code && e.code.toUpperCase() === t || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === t));
		if (!n) return;
		let r = (this.state.customShortcuts || []).find((e) => e.code && e.code.toUpperCase() === t || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === t));
		this._editingShortcutCode = t, this._editingDocIdx = null;
		let i = Array.isArray(n.codes) && n.codes.length > 0 ? n.codes : [n.code || t];
		this.openAddDocumentModal({
			code: n.code || t,
			codes: i,
			name: n.canonical || n.label,
			keywords: r ? r.keywords : n.keywords || []
		}, !0);
	}
	findAvailableShortcutCode(e, t = "") {
		if (!e) return "";
		let n = String(e).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
		if (!n) return "";
		let r = (t || "").trim().toUpperCase(), i = (e) => {
			if (this._currentShortcutCodes && this._currentShortcutCodes.some((t) => t && t.toUpperCase() === e)) return !0;
			let t = [...this.shortcuts21 || [], ...this.state.customShortcuts || []];
			for (let n of t) {
				let t = (n.canonical || n.label || n.name || "").trim().toUpperCase();
				if (!(r && t === r) && (n.code && n.code.toUpperCase() === e || Array.isArray(n.codes) && n.codes.some((t) => t && t.toUpperCase() === e))) return !0;
			}
			let n = this.getAllPresetDocuments();
			for (let t of n) {
				let n = (t.name || "").trim().toUpperCase();
				if (!(r && n === r) && t.code && t.code.toUpperCase() === e) return !0;
			}
			return !1;
		};
		if (!i(n)) return n;
		let a = 2, o = `${n}${a}`;
		for (; i(o);) a++, o = `${n}${a}`;
		return o;
	}
	renderShortcutChips(e = null) {
		let t = document.getElementById("containerShortcutChips");
		if (t) {
			if (t.innerHTML = "", !this._currentShortcutCodes || this._currentShortcutCodes.length === 0) {
				let e = document.createElement("span");
				e.className = "text-secondary text-[11px] italic select-none", e.textContent = "No short codes added. Type code above and click Add or press Enter.", t.appendChild(e);
			} else this._currentShortcutCodes.forEach((n) => {
				let r = e && e.toUpperCase() === n.toUpperCase(), i = document.createElement("span");
				i.className = `inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-primary text-white font-mono-code font-bold text-[11px] shadow-xs select-none transition-all duration-300 ${r ? "chip-glow-anim ring-2 ring-primary ring-offset-2" : ""}`, i.dataset.code = n;
				let a = document.createElement("span");
				a.textContent = n, i.appendChild(a);
				let o = document.createElement("button");
				o.type = "button", o.className = "hover:bg-white/20 rounded p-0.5 inline-flex items-center justify-center cursor-pointer text-white/80 hover:text-white transition-colors", o.title = `Remove ${n}`, o.innerHTML = "<span class=\"material-symbols-outlined text-[13px]\">close</span>", o.addEventListener("click", (e) => {
					e.preventDefault(), e.stopPropagation(), this._currentShortcutCodes = this._currentShortcutCodes.filter((e) => e !== n), this.renderShortcutChips();
					let t = document.getElementById("inputAddDocName"), r = document.getElementById("inputAddDocAliases");
					!this._aliasesManuallyEdited && t?.value.trim() && (r && (r.value = I(t.value, this._currentShortcutCodes)), this.validateKeywordsInput());
				}), i.appendChild(o), t.appendChild(i);
			});
		}
	}
	renderPresetPills() {
		let e = document.getElementById("containerPresetPills");
		if (!e) return;
		e.innerHTML = "";
		let t = Object.keys(this.state.documentPresets || yt);
		t.length === 0 ? e.innerHTML = "<span class=\"text-secondary text-[11px] italic\">No presets available.</span>" : (t.forEach((t) => {
			let n = this._selectedPresetKeys && this._selectedPresetKeys.has(t), r = document.createElement("button");
			r.type = "button", r.className = n ? "inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#0037b0] text-white font-bold text-[11px] shadow-xs cursor-pointer transition-all border border-[#0037b0]" : "inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-surface text-secondary hover:text-on-surface font-medium text-[11px] cursor-pointer transition-all border border-outline-variant/50 hover:border-primary/50", r.innerHTML = `
        <span class="material-symbols-outlined text-[13px] ${n ? "font-bold" : "opacity-40"}">${n ? "check" : "add"}</span>
        <span>${K(t)}</span>
      `, r.addEventListener("click", (e) => {
				e.preventDefault(), this._selectedPresetKeys ||= /* @__PURE__ */ new Set(), this._selectedPresetKeys.has(t) ? this._selectedPresetKeys.delete(t) : this._selectedPresetKeys.add(t), this.renderPresetPills();
			}), e.appendChild(r);
		}), this.updatePresetFeedbackBanner());
	}
	updatePresetFeedbackBanner() {
		let e = document.getElementById("dynamicPresetFeedback"), t = document.getElementById("dynamicPresetFeedbackText");
		if (e && t) {
			if ((this._selectedPresetKeys ? this._selectedPresetKeys.size : 0) === 0) {
				e.className = "p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 text-[11px] flex items-start gap-2 mt-1";
				let n = e.querySelector(".material-symbols-outlined");
				n && (n.className = "material-symbols-outlined text-[16px] text-amber-600 shrink-0 mt-0.5"), t.innerHTML = "<strong>Shortcut Only:</strong> No presets selected. This will be saved purely as a <em>Keyboard Shortcut &amp; Rename Rule</em> without appearing in any preset checklist.";
			} else {
				e.className = "p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-on-surface text-[11px] flex items-start gap-2 mt-1";
				let n = e.querySelector(".material-symbols-outlined");
				n && (n.className = "material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5"), t.innerHTML = `<strong>Dual Save:</strong> Will be added to <strong>Shortcuts &amp; Rename Rules</strong> AND simultaneously included in preset checklists for: <strong>${K(Array.from(this._selectedPresetKeys).join(", "))}</strong>.`;
			}
		}
	}
	validateKeywordsInput() {
		let e = document.getElementById("inputAddDocAliases"), t = document.getElementById("btnSaveAddDoc"), n = document.getElementById("hintKeywordsValidation"), r = (e?.value || "").trim().length > 0;
		return t && (t.disabled = !r), n && n.classList.toggle("hidden", r), r;
	}
	openAddDocumentModal(e = null, t = !1) {
		let n = document.getElementById("modalAddDocument");
		if (!n) return;
		let i = document.getElementById("containerAddDocCode"), a = document.getElementById("inputAddDocCode"), o = document.getElementById("inputAddDocName"), s = document.getElementById("inputAddDocAliases"), c = document.getElementById("addDocTargetPreview"), l = n.querySelector("h3"), u = n.querySelector("p");
		if (i && i.classList.remove("hidden"), u && (u.textContent = "Define document name, short code(s), keywords, and preset assignments"), this._fromShortcutsTab = !!t, this._selectedPresetKeys = /* @__PURE__ */ new Set(), this._aliasesManuallyEdited = !1, e) {
			let n = (e.name || e.canonical || "").trim().toUpperCase(), r = (e.code || (Array.isArray(e.codes) ? e.codes[0] : "")).trim().toUpperCase();
			if (this.state.documentPresets) for (let [e, t] of Object.entries(this.state.documentPresets)) Array.isArray(t) && t.some((e) => {
				let t = (e.name || "").trim().toUpperCase(), i = (e.code || "").trim().toUpperCase();
				return n && t === n || r && i === r;
			}) && this._selectedPresetKeys.add(e);
			!t && this.state.activePreset && this._selectedPresetKeys.add(this.state.activePreset);
			let i = [];
			if (Array.isArray(e.codes) && e.codes.length > 0) i = [...e.codes];
			else if (e.code) i = [e.code];
			else {
				let e = this.shortcuts21.find((e) => (e.canonical || e.label || "").toUpperCase() === n);
				e && (i = Array.isArray(e.codes) && e.codes.length > 0 ? [...e.codes] : [e.code]);
			}
			this._currentShortcutCodes = i, l && (l.textContent = "Edit Document Type"), a && (a.value = ""), o && (o.value = e.name || e.canonical || ""), s && (s.value = Array.isArray(e.keywords) ? e.keywords.join(", ") : e.keywords || "", s.value.trim() && (this._aliasesManuallyEdited = !0));
		} else this._editingDocIdx = null, this._editingShortcutCode = null, this._currentShortcutCodes = [], !t && this.state.activePreset && this._selectedPresetKeys.add(this.state.activePreset), l && (l.textContent = "Add Document Type"), a && (a.value = ""), o && (o.value = ""), s && (s.value = "");
		this.renderShortcutChips(), this.renderPresetPills();
		let d = () => {
			let e = W(o?.value.trim() || "DOCUMENT", this.getEffectiveStudentName(), null, this.state.style).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim();
			c && (c.textContent = e);
		};
		o && (o.oninput = () => {
			if (d(), !this._aliasesManuallyEdited) {
				let e = I(o.value, this._currentShortcutCodes);
				s && (s.value = e);
			}
			this.validateKeywordsInput();
		}, o.onkeydown = (e) => {
			e.key === "Enter" && (e.preventDefault(), this.handleSaveDocumentType());
		});
		let f = () => {
			let e = (a?.value || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
			if (!e) return;
			if (this._currentShortcutCodes && this._currentShortcutCodes.includes(e)) {
				a && (a.classList.add("shake-anim", "border-primary"), setTimeout(() => a.classList.remove("shake-anim", "border-primary"), 600)), this.renderShortcutChips(e), r.show("Code Already Added", `Code "${e}" is already added as a chip.`, "info"), a && (a.value = "");
				return;
			}
			let t = (o?.value || "").trim().toUpperCase(), n = null, i = [...this.shortcuts21 || [], ...this.state.customShortcuts || []];
			for (let r of i) {
				let i = (r.canonical || r.label || r.name || "").trim().toUpperCase();
				if (!(t && i === t) && (r.code && r.code.toUpperCase() === e || Array.isArray(r.codes) && r.codes.some((t) => t && t.toUpperCase() === e))) {
					n = i;
					break;
				}
			}
			if (this._currentShortcutCodes ||= [], n) {
				let i = this.findAvailableShortcutCode(e, t);
				this._currentShortcutCodes.push(i), this.renderShortcutChips(i), r.show("Auto-Numbered Code", `Code "${e}" is assigned to "${n}". Auto-assigned "${i}".`, "info");
			} else this._currentShortcutCodes.push(e), this.renderShortcutChips();
			if (!this._aliasesManuallyEdited && o?.value.trim()) {
				let e = I(o.value, this._currentShortcutCodes);
				s && (s.value = e);
			}
			this.validateKeywordsInput(), a && (a.value = ""), a?.focus();
		}, p = document.getElementById("btnAddShortcutChip");
		p && (p.onclick = (e) => {
			e.preventDefault(), f();
		}), a && (a.oninput = () => {
			a.value = a.value.toUpperCase();
		}, a.onkeydown = (e) => {
			e.key === "Enter" && (e.preventDefault(), (a.value || "").trim() ? f() : o?.focus());
		});
		let m = document.getElementById("btnAutoGenerateKeywords");
		m && (m.onclick = (e) => {
			e.preventDefault();
			let t = (o?.value || "").trim();
			if (!t) {
				r.show("Document Name Required", "Please enter Full Document Name first to generate smart keywords.", "info"), o?.focus();
				return;
			}
			let n = I(t, this._currentShortcutCodes);
			s && (s.value = n, this._aliasesManuallyEdited = !1, this.validateKeywordsInput(), r.show("Keywords Auto-Generated", "Smart Indian academic aliases generated.", "success"));
		}), s && (s.oninput = () => {
			this._aliasesManuallyEdited = !0, this.validateKeywordsInput();
		}), d(), this.validateKeywordsInput(), n.classList.remove("hidden"), o && o.focus();
	}
	closeAddDocumentModal() {
		let e = document.getElementById("modalAddDocument");
		e && e.classList.add("hidden"), this._editingDocIdx = null, this._editingShortcutCode = null, this._fromShortcutsTab = !1, this._currentShortcutCodes = [], this._selectedPresetKeys = /* @__PURE__ */ new Set(), this._aliasesManuallyEdited = !1;
	}
	handleSaveDocumentType() {
		let e = document.getElementById("inputAddDocCode"), t = document.getElementById("inputAddDocName"), n = document.getElementById("inputAddDocAliases"), i = (t?.value || "").trim();
		if (!i) {
			r.show("Document Name Required", "Please enter a Full Document Name.", "warning"), t?.focus();
			return;
		}
		let a = i.toUpperCase(), o = (n?.value || "").trim();
		if (!o) {
			r.show("Keywords Required", "Keywords / Aliases are required for smart scanning & auto-matching.", "warning"), n?.focus(), this.validateKeywordsInput();
			return;
		}
		let s = o.split(",").map((e) => e.trim().toLowerCase().replace(/[^a-z0-9\s_-]/g, "")).filter((e) => e.length >= 2), c = Array.from(new Set(s)), l = (e?.value || "").trim().toUpperCase();
		if (l) {
			let e = l.replace(/[^A-Z0-9_-]/g, "");
			if (e && !this._currentShortcutCodes.includes(e)) {
				let t = this.findAvailableShortcutCode(e, a);
				this._currentShortcutCodes.push(t);
			}
		}
		if (!this._currentShortcutCodes || this._currentShortcutCodes.length === 0) {
			let e = a.split(/[\s_-]+/).filter((e) => e.length > 0), t = "";
			t = e.length >= 2 ? (e[0][0] + e[1][0] + (e[2] ? e[2][0] : "")).toUpperCase() : a.substring(0, 3).toUpperCase();
			let n = this.findAvailableShortcutCode(t || "DOC", a);
			this._currentShortcutCodes.push(n);
		}
		let u = [...this._currentShortcutCodes], d = u[0], f = null, p = null;
		if (this._editingShortcutCode) {
			p = this._editingShortcutCode.toUpperCase();
			let e = this.shortcuts21.find((e) => e.code && e.code.toUpperCase() === p || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === p));
			f = (e?.canonical || e?.label || "").toUpperCase();
		} else if (this._editingDocIdx !== null && this._editingDocIdx !== void 0) {
			let e = this.state.documentPresets[this.state.activePreset];
			e && e[this._editingDocIdx] && (f = (e[this._editingDocIdx].name || "").toUpperCase(), p = (e[this._editingDocIdx].code || "").toUpperCase());
		}
		(p || f) && (this.shortcuts21 = this.shortcuts21.filter((e) => {
			let t = (e.canonical || e.label || "").toUpperCase(), n = (e.code || "").toUpperCase();
			return !(p && (n === p || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === p)) || f && t === f);
		}), this.state.customShortcuts && (this.state.customShortcuts = this.state.customShortcuts.filter((e) => {
			let t = (e.canonical || e.label || "").toUpperCase(), n = (e.code || "").toUpperCase();
			return !(p && (n === p || Array.isArray(e.codes) && e.codes.some((e) => e && e.toUpperCase() === p)) || f && t === f);
		})));
		let m = {
			code: d,
			codes: u,
			label: a,
			canonical: a,
			keywords: c
		};
		this.shortcuts21.push(m), this.state.customShortcuts || (this.state.customShortcuts = []), this.state.customShortcuts.push(m), u.forEach((e) => {
			le({
				canonical: a,
				code: e,
				primaryKeywords: [a.toLowerCase(), e.toLowerCase()],
				secondaryKeywords: c
			});
		});
		try {
			let e = JSON.parse(localStorage.getItem("docmitra_deleted_shortcuts") || "[]");
			if (Array.isArray(e) && e.length > 0) {
				let t = new Set(u.map((e) => e.toUpperCase()));
				e = e.filter((e) => !t.has(String(e).trim().toUpperCase())), localStorage.setItem("docmitra_deleted_shortcuts", JSON.stringify(e));
			}
		} catch {}
		if (E(a, a), z(d, a, c), vt.set(d, {
			code: d,
			canonical: a,
			label: a,
			keywords: c
		}), f && f !== a) {
			D(f), E(f, a);
			for (let e of this.state.files) e.docType && e.docType.toUpperCase() === f && (e.docType = a, e.smartDocType = a);
		}
		let h = this._selectedPresetKeys || /* @__PURE__ */ new Set();
		this.state.documentPresets || (this.state.documentPresets = {});
		for (let e of Object.keys(this.state.documentPresets)) {
			Array.isArray(this.state.documentPresets[e]) || (this.state.documentPresets[e] = []);
			let t = this.state.documentPresets[e];
			if (h.has(e)) {
				let e = t.findIndex((e) => {
					let t = (e.name || "").trim().toUpperCase(), n = (e.code || "").trim().toUpperCase();
					return !!(f && t === f || p && n === p || t === a || n === d);
				}), n = {
					name: a,
					code: d,
					keywords: c
				};
				e === -1 ? t.push(n) : t[e] = n;
			} else (f || p) && (this.state.documentPresets[e] = t.filter((e) => {
				let t = (e.name || "").trim().toUpperCase(), n = (e.code || "").trim().toUpperCase();
				return !(f && t === f || p && n === p);
			}));
		}
		let g = this._fromShortcutsTab;
		this.closeAddDocumentModal(), this.savePresetsAndSettings(), this.syncPresetsToShortcuts(), O(this.getAllPresetDocuments()), this._recalculateTargetNames(!0), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.renderSettingsModal(g ? "shortcuts" : "presets"), h.size === 0 ? r.show("Shortcut Saved", `"${a}" saved purely as Keyboard Shortcut & Rename Rule.`, "success") : r.show("Document Type Saved", `"${a}" saved to Shortcuts & included in ${h.size} preset(s).`, "success");
	}
	_initCrossCheckEvents() {
		let e = document.getElementById("modalCrossCheck");
		if (!e) return;
		let t = document.getElementById("btnCloseCrossCheckModal");
		t && t.addEventListener("click", () => this.closeCrossCheckModal());
		let n = document.getElementById("btnCancelCrossCheck");
		n && n.addEventListener("click", () => this.closeCrossCheckModal());
		let i = document.getElementById("btnConfirmBatchRename");
		i && i.addEventListener("click", () => this.handleConfirmCrossCheckRename()), e.querySelectorAll("[data-pattern-order]").forEach((t) => {
			t.addEventListener("click", () => {
				this._crossCheckState && (this._crossCheckState.order = t.dataset.patternOrder, e.querySelectorAll("[data-pattern-order]").forEach((e) => e.classList.toggle("active", e === t)), this._recalculateAndRenderCrossCheck(!0));
			});
		});
		let a = document.getElementById("btnToggleCrossCheckStudent"), o = document.getElementById("crossCheckStudentToggleLabel");
		a && a.addEventListener("click", () => {
			if (!this._crossCheckState) return;
			this._crossCheckState.includeStudent = !this._crossCheckState.includeStudent;
			let e = this._crossCheckState.includeStudent;
			o && (o.textContent = e ? "ON" : "OFF"), a.className = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-all cursor-pointer ${e ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-100"}`, this._recalculateAndRenderCrossCheck(!0);
		}), e.querySelectorAll("[data-pattern-case]").forEach((t) => {
			t.addEventListener("click", () => {
				this._crossCheckState && (this._crossCheckState.casing = t.dataset.patternCase, e.querySelectorAll("[data-pattern-case]").forEach((e) => e.classList.toggle("active", e === t)), this._recalculateAndRenderCrossCheck(!0));
			});
		}), e.querySelectorAll("[data-pattern-filter]").forEach((t) => {
			t.addEventListener("click", () => {
				this._crossCheckState && (this._crossCheckState.filter = t.dataset.patternFilter, e.querySelectorAll("[data-pattern-filter]").forEach((e) => e.classList.toggle("active", e === t)), this._renderCrossCheckRows());
			});
		});
		let s = document.getElementById("btnModalMoveDuplicates");
		s && s.addEventListener("click", () => this.handleMoveModalDuplicates());
		let c = document.getElementById("btnTogglePowerUtilities"), l = document.getElementById("stripPowerUtilities"), u = document.getElementById("powerUtilitiesArrow");
		c && l && c.addEventListener("click", () => {
			let e = l.classList.contains("hidden");
			l.classList.toggle("hidden", !e), l.classList.toggle("flex", e), c.classList.toggle("bg-amber-100", e), c.classList.toggle("text-amber-800", e), c.classList.toggle("border-amber-300", e), c.classList.toggle("bg-white", !e), c.classList.toggle("text-slate-700", !e), c.classList.toggle("border-slate-200", !e), u && u.classList.toggle("rotate-180", e);
		});
		let d = document.getElementById("btnCrossCheckApplyReplace"), f = document.getElementById("inputCrossCheckFind"), p = document.getElementById("inputCrossCheckReplace");
		d && f && p && d.addEventListener("click", () => {
			let e = f.value, t = p.value;
			if (!e) {
				r.show("Find Empty", "Please enter text to find.", "info");
				return;
			}
			let n = 0;
			this._getMatchedCrossCheckFiles().forEach((r) => {
				let i = this._getCrossCheckTargetBase(r);
				if (i.toLowerCase().includes(e.toLowerCase())) {
					let a = new RegExp(e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), o = i.replace(a, t);
					this._crossCheckState.overrides.set(r.id, o), n++;
				}
			}), r.show("Find & Replace", `Replaced in ${n} document(s).`, "success"), this._recalculateAndRenderCrossCheck(!0);
		});
		let m = document.getElementById("btnCrossCheckCleanJunk");
		m && m.addEventListener("click", () => {
			let e = 0;
			this._getMatchedCrossCheckFiles().forEach((t) => {
				let n = this._getCrossCheckTargetBase(t), r = Se(n);
				r !== n && (this._crossCheckState.overrides.set(t.id, r), e++);
			}), r.show("Junk Cleanup", `Cleaned scanner timestamps and prefixes in ${e} document(s).`, "success"), this._recalculateAndRenderCrossCheck(!0);
		});
		let h = document.getElementById("btnCrossCheckPortalSafe");
		h && h.addEventListener("click", () => {
			let e = 0;
			this._getMatchedCrossCheckFiles().forEach((t) => {
				let n = this._getCrossCheckTargetBase(t), r = Ce(n);
				r !== n && (this._crossCheckState.overrides.set(t.id, r), e++);
			}), r.show("Portal-Safe Cleaned", `Formatted ${e} document(s) for admission portals.`, "success"), this._recalculateAndRenderCrossCheck(!0);
		});
		let g = document.getElementById("btnCrossCheckResetPatterns");
		g && g.addEventListener("click", () => {
			this._crossCheckState.overrides.clear(), this._crossCheckState.order = "doc_student", this._crossCheckState.separator = " ", this._crossCheckState.includeStudent = !0, this._crossCheckState.casing = this.state.style || "upper", this._crossCheckState.filter = "all", e.querySelectorAll("[data-pattern-order]").forEach((e) => e.classList.toggle("active", e.dataset.patternOrder === "doc_student")), e.querySelectorAll("[data-pattern-case]").forEach((e) => e.classList.toggle("active", e.dataset.patternCase === this._crossCheckState.casing)), e.querySelectorAll("[data-pattern-filter]").forEach((e) => e.classList.toggle("active", e.dataset.patternFilter === "all")), o && (o.textContent = "ON"), a && (a.className = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-all cursor-pointer bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"), r.show("Rules Reset", "Reset patterns to smart auto-match defaults.", "info"), this._recalculateAndRenderCrossCheck(!0);
		});
		let _ = document.getElementById("chkCrossCheckSelectAll");
		_ && _.addEventListener("change", (t) => {
			e.querySelectorAll("#crossCheckTableBody > div").forEach((e) => {
				e.dataset.fileId && this._crossCheckState.userToggled.set(e.dataset.fileId, t.target.checked);
			}), this._renderCrossCheckRows();
		});
		let v = document.getElementById("btnModalSort");
		v && v.addEventListener("click", () => this.handleSortDocuments());
		let y = document.getElementById("btnModalSortPreset");
		y && y.addEventListener("click", () => this.handleSortByPreset()), e.addEventListener("keydown", (t) => {
			if (e.classList.contains("hidden")) return;
			let n = t.target.tagName === "INPUT" && t.target.type === "text";
			if (t.key === "Escape") {
				t.preventDefault(), this.closeCrossCheckModal();
				return;
			}
			if (t.key === "Enter") {
				if (n) {
					if (t.target.id === "inputCrossCheckFind" || t.target.id === "inputCrossCheckReplace") {
						t.preventDefault();
						let e = document.getElementById("btnCrossCheckApplyReplace");
						e && e.click();
					}
					return;
				}
				t.preventDefault();
				let e = document.getElementById("btnConfirmBatchRename");
				e && !e.disabled && this.handleConfirmCrossCheckRename();
				return;
			}
			if (n) return;
			let r = Array.from(e.querySelectorAll("#crossCheckTableBody > div"));
			if (r.length !== 0) {
				if (t.key === "ArrowDown") {
					t.preventDefault(), this._crossCheckState.focusedIndex = Math.min(this._crossCheckState.focusedIndex + 1, r.length - 1), this._renderCrossCheckRows();
					let e = r[this._crossCheckState.focusedIndex];
					e && e.scrollIntoView({ block: "nearest" });
				} else if (t.key === "ArrowUp") {
					t.preventDefault(), this._crossCheckState.focusedIndex = Math.max(this._crossCheckState.focusedIndex - 1, 0), this._renderCrossCheckRows();
					let e = r[this._crossCheckState.focusedIndex];
					e && e.scrollIntoView({ block: "nearest" });
				} else if (t.key === " ") {
					t.preventDefault();
					let e = r[this._crossCheckState.focusedIndex];
					if (e && e.dataset.fileId) {
						let t = e.dataset.fileId, n = this._crossCheckState.userToggled.get(t) ?? !1;
						this._crossCheckState.userToggled.set(t, !n), this._renderCrossCheckRows();
					}
				}
			}
		});
		let b = document.getElementById("btnFloatingUndo");
		b && b.addEventListener("click", () => {
			this.hideFloatingUndoToast(), this.handleUndo();
		});
		let x = document.getElementById("btnDismissFloatingUndo");
		x && x.addEventListener("click", () => {
			this.hideFloatingUndoToast();
		});
	}
	_highlightFocusedCrossCheckRow(e) {
		e.forEach((e, t) => {
			let n = t === this._crossCheckState.focusedIndex;
			e.classList.toggle("keyboard-focused-row", n), n && e.scrollIntoView({
				block: "nearest",
				behavior: "smooth"
			});
		});
	}
	_getMatchedCrossCheckFiles() {
		return (this.state.files || []).filter((e) => !ht(e.name));
	}
	_getCrossCheckTargetBase(e) {
		if (this._crossCheckState && this._crossCheckState.overrides && this._crossCheckState.overrides.has(e.id)) return this._crossCheckState.overrides.get(e.id);
		let t = (this.state.studentName || "").replace(/\.[a-zA-Z0-9]+$/i, "").trim(), n = e.docType || e.smartDocType || e.smartMatchedDoc || H(e.name);
		if (t) {
			let e = t.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"), r = RegExp(`(^|\\s)${e}(\\s|$)`, "gi");
			n = n.replace(r, " ").replace(/\s+/g, " ").trim();
		}
		return n || H(e.name);
	}
	_getCrossCheckTargetName(e) {
		let t = (this.state.studentName || "").replace(/\.[a-zA-Z0-9]+$/i, "").trim(), n = e.ext || V(e.name) || "", r = this._getCrossCheckTargetBase(e), i = "";
		if (i = this._crossCheckState && this._crossCheckState.overrides && this._crossCheckState.overrides.has(e.id) ? U(r, this._crossCheckState.casing) : xe(r, t, {
			order: this._crossCheckState ? this._crossCheckState.order : "doc_student",
			separator: this._crossCheckState ? this._crossCheckState.separator : " ",
			includeStudent: !this._crossCheckState || this._crossCheckState.includeStudent,
			casing: this._crossCheckState ? this._crossCheckState.casing : this.state.style || "upper"
		}), t) {
			let e = t.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"), n = RegExp(`(${e})\\s+(${e})`, "gi");
			i = i.replace(n, "$1");
		}
		return `${i}${n}`;
	}
	openCrossCheckModal() {
		let e = this._getMatchedCrossCheckFiles();
		if (e.length === 0) {
			r.show("No Documents", "Please select a folder first to bulk rename.", "info");
			return;
		}
		let t = document.getElementById("modalCrossCheck");
		if (!t) return;
		this._crossCheckState = {
			order: "doc_student",
			separator: " ",
			includeStudent: !0,
			casing: this.state.style || "upper",
			filter: "all",
			overrides: /* @__PURE__ */ new Map(),
			userToggled: /* @__PURE__ */ new Map(),
			focusedIndex: 0
		}, e.forEach((e) => {
			let t = this._getCrossCheckTargetName(e), n = H(e.name) === H(t), r = e.isMatched === !1 || e.status === "unmatched" || e.smartConfidence !== void 0 && e.smartConfidence < 50;
			this._crossCheckState.userToggled.set(e.id, !n && !r);
		}), t.querySelectorAll("[data-pattern-order]").forEach((e) => e.classList.toggle("active", e.dataset.patternOrder === "doc_student")), t.querySelectorAll("[data-pattern-case]").forEach((e) => e.classList.toggle("active", e.dataset.patternCase === this._crossCheckState.casing)), t.querySelectorAll("[data-pattern-filter]").forEach((e) => e.classList.toggle("active", e.dataset.patternFilter === "all"));
		let n = document.getElementById("crossCheckStudentToggleLabel");
		n && (n.textContent = "ON");
		let i = document.getElementById("btnToggleCrossCheckStudent");
		i && (i.className = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-all cursor-pointer bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"), this._renderCrossCheckRows(), t.classList.remove("hidden");
	}
	_recalculateAndRenderCrossCheck(e = !0) {
		if (!this._crossCheckState) return;
		let t = this._getMatchedCrossCheckFiles();
		e && t.forEach((e) => {
			let t = this._getCrossCheckTargetName(e), n = H(e.name) === H(t), r = e.isMatched === !1 || e.status === "unmatched" || e.smartConfidence !== void 0 && e.smartConfidence < 50;
			this._crossCheckState.userToggled.set(e.id, !n && !r);
		}), this._renderCrossCheckRows();
	}
	_renderCrossCheckRows() {
		if (!document.getElementById("modalCrossCheck")) return;
		let e = document.getElementById("crossCheckTableBody"), t = document.getElementById("crossCheckTotalCount"), n = document.getElementById("crossCheckActiveEmpty"), r = document.getElementById("crossCheckStudentLabel"), i = (this.state.studentName || "").replace(/\.[a-zA-Z0-9]+$/i, "").trim();
		r && (r.textContent = i || "Not Set");
		let a = this._getMatchedCrossCheckFiles();
		t && (t.textContent = String(a.length));
		let o = this._crossCheckState ? this._crossCheckState.filter : "all", s = a.filter((e) => {
			let t = (e.ext || V(e.name) || "").toLowerCase();
			return o === "pdf" ? t === ".pdf" : o !== "images" || [
				".jpg",
				".jpeg",
				".png",
				".webp",
				".bmp"
			].includes(t);
		});
		e && (e.innerHTML = ""), n && n.classList.toggle("hidden", s.length > 0);
		let c = Te(this.state.files), l = 0;
		this.state.files.forEach((e) => {
			let t = c.get(e.id || e.name);
			t && t.status === "confirmed" && !t.isMaster && l++;
		});
		let u = document.getElementById("btnModalMoveDuplicates"), d = document.getElementById("modalMoveDuplicatesLabel");
		u && (l > 0 ? (u.classList.remove("hidden"), d && (d.textContent = `Move Duplicates (${l})`)) : u.classList.add("hidden")), s.forEach((t, n) => {
			let r = this._getCrossCheckTargetName(t), i = H(t.name) === H(r), a = this._crossCheckState.userToggled.has(t.id) ? this._crossCheckState.userToggled.get(t.id) : !i, o = this._crossCheckState.focusedIndex === n, s = be(t.name, r, this.state.studentName), l = document.createElement("div");
			l.dataset.fileId = t.id;
			let u = "grid grid-cols-[32px_minmax(0,1fr)_22px_minmax(0,1.1fr)_104px] items-center gap-2 px-3 min-h-[38px] py-1.5 rounded-lg border transition-all cursor-pointer ";
			u += o ? "border-blue-600 bg-blue-50/35 shadow-2xs" : i && !a ? "border-transparent bg-slate-50/45 hover:bg-slate-100/60" : "border-transparent hover:bg-slate-50 border-b-slate-100", l.className = u;
			let d = document.createElement("div");
			d.className = "flex items-center justify-center";
			let f = document.createElement("input");
			f.type = "checkbox", f.checked = a, f.className = "w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600 crosscheck-row-cb", f.addEventListener("change", (e) => {
				e.stopPropagation(), this._crossCheckState.userToggled.set(t.id, f.checked), this._updateCrossCheckSelectionCount(), this._renderCrossCheckRows();
			}), d.appendChild(f), l.appendChild(d);
			let p = document.createElement("div");
			p.className = "font-mono-code text-[12px] flex items-center justify-between gap-1.5 min-w-0";
			let m = document.createElement("span");
			m.className = "truncate flex-1 min-w-0", m.title = H(t.name), m.innerHTML = i ? `<span class="text-slate-400">${K(H(t.name))}</span>` : s.oldHtml, p.appendChild(m);
			let h = document.createElement("div");
			h.className = "flex items-center gap-1 shrink-0";
			let g = c.get(t.id || t.name), _ = g ? g.status : null;
			if (_ === "confirmed") {
				let e = document.createElement("span");
				e.className = "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold badge-dup-confirmed whitespace-nowrap select-none", e.textContent = "Duplicate", e.title = "Confirmed Duplicate (100% Identical or Copy Suffix Collision)", h.appendChild(e);
			} else if (_ === "probable") {
				let e = document.createElement("span");
				e.className = "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold badge-dup-probable whitespace-nowrap select-none", e.textContent = "50% Dup", e.title = "Probable Duplicate (Exact same byte size & file extension)", h.appendChild(e);
			}
			let v = we(t.name, r, this.state.studentName);
			if (v.isShortName) {
				let e = document.createElement("span");
				e.className = "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap select-none", e.textContent = "Short Name", e.title = "Old name is a recognized short form of this document", h.appendChild(e);
			} else if (v.errorPercent > 0) {
				let e = document.createElement("span");
				e.className = `inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap select-none ${v.errorPercent >= 30 ? "badge-wrong-major" : "badge-wrong-minor"}`, e.textContent = `${v.errorPercent}% Wrong`, e.title = `${v.errorPercent}% difference from suggested document name`, h.appendChild(e);
			}
			if (_ === "confirmed" || _ === "probable") {
				let e = document.createElement("button");
				e.type = "button", e.title = "Move this file to \"Duplicate Files\" subfolder (Del)", e.className = "w-4 h-4 rounded hover:bg-slate-200 text-slate-400 hover:text-amber-600 flex items-center justify-center shrink-0 cursor-pointer ml-0.5", e.innerHTML = "<span class=\"material-symbols-outlined text-[12px]\">drive_file_move</span>", e.addEventListener("click", (e) => {
					e.stopPropagation(), this.handleMoveFileToDuplicates(t);
				}), h.appendChild(e);
			}
			h.children.length > 0 && p.appendChild(h), l.appendChild(p);
			let y = document.createElement("div");
			y.className = "flex items-center justify-center text-slate-300 font-bold select-none", y.innerHTML = "<svg class=\"w-3.5 h-3.5 text-slate-300\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M14 5l7 7m0 0l-7 7m7-7H3\"/></svg>", l.appendChild(y);
			let b = document.createElement("div");
			b.className = "font-mono-code text-[12px] truncate", b.title = H(r), b.innerHTML = i ? `<span class="text-slate-400 font-medium">${K(H(r))}</span>` : s.newHtml, l.appendChild(b);
			let x = document.createElement("div");
			if (x.className = "flex justify-end", i) x.innerHTML = "\n          <span class=\"inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50/90 text-emerald-700 border border-emerald-200/90 whitespace-nowrap\">\n            <svg class=\"w-3 h-3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M5 13l4 4L19 7\"/></svg>\n            <span>Perfect</span>\n          </span>\n        ";
			else {
				let e = t.smartConfidence === void 0 ? t.isMatched ? 90 : 0 : t.smartConfidence;
				if (!(t.isMatched === !0 && t.status !== "unmatched" && e >= 50)) x.innerHTML = "\n            <span class=\"inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-rose-50 text-rose-700 border-rose-200 whitespace-nowrap\">\n              <span class=\"w-1.5 h-1.5 rounded-full bg-rose-500\"></span>\n              Unmatched\n            </span>\n          ";
				else {
					let t = e >= 90;
					x.innerHTML = `
            <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${t ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"} whitespace-nowrap">
              <span class="w-1.5 h-1.5 rounded-full ${t ? "bg-emerald-500" : "bg-amber-500"}"></span>
              ${e}% Match
            </span>
          `;
				}
			}
			l.appendChild(x), l.addEventListener("click", (e) => {
				e.target !== f && (this._crossCheckState.focusedIndex = n, this._renderCrossCheckRows());
			}), e && e.appendChild(l);
		}), s.length > 0 && (this._crossCheckState.focusedIndex = Math.min(this._crossCheckState.focusedIndex, s.length - 1)), this._updateCrossCheckSelectionCount();
	}
	_updateCrossCheckSelectionCount() {
		let e = document.getElementById("modalCrossCheck");
		if (!e) return;
		let t = this._getMatchedCrossCheckFiles(), n = 0;
		t.forEach((e) => {
			(this._crossCheckState?.userToggled.get(e.id) ?? !1) && n++;
		});
		let r = document.getElementById("crossCheckSelectedCount"), i = document.getElementById("crossCheckTotalCount"), a = document.getElementById("confirmRenameLabel"), o = document.getElementById("btnConfirmBatchRename"), s = document.getElementById("chkCrossCheckSelectAll");
		r && (r.textContent = String(n)), i && (i.textContent = String(t.length)), a && (a.textContent = `Confirm & Rename (${n})`), o && (o.disabled = n === 0, o.classList.toggle("opacity-40", n === 0), o.classList.toggle("cursor-not-allowed", n === 0), o.classList.toggle("cursor-pointer", n > 0));
		let c = Array.from(e.querySelectorAll(".crosscheck-row-cb")), l = c.filter((e) => e.checked).length;
		s && (s.checked = c.length > 0 && l === c.length, s.indeterminate = l > 0 && l < c.length);
	}
	closeCrossCheckModal() {
		let e = document.getElementById("modalCrossCheck");
		e && e.classList.add("hidden");
	}
	showFloatingUndoToast(e) {
		let t = document.getElementById("toastFloatingUndo");
		if (!t) return;
		let n = document.getElementById("floatingUndoMessage"), r = document.getElementById("floatingUndoBtnLabel");
		n && (n.innerHTML = `Successfully renamed <strong>${e}</strong> documents in 0.1s`), r && (r.textContent = `Undo All (${e})`), t.classList.remove("hidden"), this._floatingUndoTimer && clearTimeout(this._floatingUndoTimer), this._floatingUndoTimer = setTimeout(() => {
			this.hideFloatingUndoToast();
		}, 7e3);
	}
	hideFloatingUndoToast() {
		let e = document.getElementById("toastFloatingUndo");
		e && e.classList.add("hidden"), this._floatingUndoTimer &&= (clearTimeout(this._floatingUndoTimer), null);
	}
	async handleConfirmCrossCheckRename() {
		let e = document.getElementById("modalCrossCheck");
		if (!e) return;
		let t = e.querySelectorAll(".crosscheck-row-cb:checked"), n = [];
		if (t.forEach((e) => {
			let t = e.closest("[data-file-id]");
			if (t && t.dataset.fileId) {
				let e = this.state.files.find((e) => e.id === t.dataset.fileId);
				e && n.push(e);
			}
		}), n.length === 0) {
			r.show("No Files Selected", "Please select at least one document to rename.", "warning");
			return;
		}
		let i = [];
		for (let e of n) {
			let t = this._getCrossCheckTargetName(e), n = G(t);
			if (n) {
				r.show("Validation Error", `${H(e.name)}: ${n}`, "error");
				return;
			}
			i.push({
				old: e.name,
				next: t,
				file: e,
				nativePath: e.path || e.nativePath,
				studentName: this.state.studentName || "",
				rotation: e.rotation || 0
			});
		}
		try {
			let e = await oe(this.state.folder, i, (e, t) => {
				console.log(`[Batch Rename Progress] ${e}%: ${t}`);
			}), t = e.failures || [], n = e;
			n.length > 0 && ne.pushBatch(this.state.folder, n);
			let a = new Set(n.map((e) => e.old));
			i.forEach((e) => {
				if (!a.has(e.old)) return;
				let t = e.file;
				if (t.name = e.next, t.targetName = e.next, t.isRenamed = !0, t.status = "renamed", t.docType = T(t.docType || t.smartDocType || H(t.name)), t.smartDocType = t.docType, t.rotation = 0, t._pdfBytes = null, t._blobUrl && typeof URL < "u" && URL.revokeObjectURL) {
					try {
						URL.revokeObjectURL(t._blobUrl);
					} catch {}
					t._blobUrl = null;
				}
				t.path &&= t.path.replace(/[^\\\/]+$/, t.name), t.nativePath &&= t.nativePath.replace(/[^\\\/]+$/, t.name);
				let n = typeof window < "u" && window.location?.origin && !window.location.origin.startsWith("file:") && !window.location.origin.includes("tauri") ? window.location.origin : "http://localhost:3000";
				(t.path || t.nativePath) && (t.url = `${n}/api/serve-file?path=${encodeURIComponent(t.path || t.nativePath)}`);
			}), this.closeCrossCheckModal(), t.length > 0 && r.show("Rename Completed with Warnings", `${n.length} file(s) renamed. ${t.length} file(s) skipped (locked by another application).`, "warning"), n.length > 0 && this.showFloatingUndoToast(n.length);
			let o = this.state.files.findIndex((e) => !e.isRenamed);
			o !== -1 && (this.state.currentIndex = o), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this._computeDuplicateHashesAsync();
		} catch (e) {
			r.show("Rename Failed", e.message, "error");
		}
	}
	handleSaveBatch() {
		if (!this.state.folder) {
			r.show("No Active Batch", "Please load a folder first.", "warning");
			return;
		}
		let e = {
			folder: this.state.folder,
			files: this.state.files.map((e) => ({
				name: e.name,
				targetName: e.targetName,
				docType: e.docType,
				isMatched: e.isMatched,
				isRenamed: e.isRenamed,
				isKept: e.isKept
			})),
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		};
		localStorage.setItem("docmitra_last_batch", JSON.stringify(e)), r.show("Batch State Saved", "Current progress saved locally.", "success");
	}
	handleClearQueue(e = !1) {
		if (this.state.files && typeof URL < "u" && URL.revokeObjectURL) for (let e of this.state.files) {
			if (e && e._blobUrl) {
				try {
					URL.revokeObjectURL(e._blobUrl);
				} catch {}
				e._blobUrl = null;
			}
			e._pdfBytes = null;
		}
		this.state.files = [], this.state.folder = null, this.state.subfolders = [], this.state.currentSubfolderIndex = 0, this.state.studentName = "", this.state.currentIndex = 0, this.state.activePdfDoc = null, this.state.activePdfUrl = null, this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), e || r.show("Workspace Cleared", "Intake queue and preview have been reset.", "info");
	}
	renderPreview() {
		return this.renderCurrentPreview();
	}
	renderCurrentPreview() {
		let e = document.getElementById("col-preview");
		if (!e) return;
		let t = this.state.files[this.state.currentIndex];
		this.state.rotation = t && t.rotation || 0;
		let n = e.querySelector(".overflow-auto");
		if (!n) return;
		for (; n.firstChild;) n.removeChild(n.firstChild);
		if (!t) {
			let e = document.createElement("div");
			e.id = "previewContainerStage", e.className = "h-full max-h-[calc(100vh-175px)] aspect-[1/1.414] bg-surface-container-lowest rounded-xl shadow-md p-space-lg flex flex-col items-center justify-center text-center gap-4 relative select-none border border-outline-variant/30 shrink-0";
			let t = document.createElement("div");
			t.className = "w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-inner";
			let r = document.createElement("span");
			r.className = "material-symbols-outlined text-[36px]", r.textContent = "drive_file_rename_outline", t.appendChild(r), e.appendChild(t);
			let i = document.createElement("div");
			i.className = "flex flex-col gap-1 max-w-xs";
			let a = document.createElement("h3");
			a.className = "font-headline-sm text-[17px] font-bold text-on-surface", a.textContent = "No Document Loaded for Preview", i.appendChild(a);
			let o = document.createElement("p");
			o.className = "text-body-sm text-secondary text-[12px] leading-relaxed", o.textContent = "Select a student folder (F2) from the top-right toolbar to begin admission document renaming.", i.appendChild(o), e.appendChild(i);
			let s = document.createElement("div");
			s.className = "flex items-center gap-2 font-mono-code text-[11px] text-secondary opacity-60 mt-1 select-none", s.innerHTML = "<span>Standby • Ready for Intake</span>", e.appendChild(s), n.appendChild(e);
			return;
		}
		if (/\.pdf$/i.test(t.name) || (this.state.activePdfDoc = null, this.state.activePdfUrl = null, this.state.currentPdfPage = 1, this.state.totalPdfPages = 1, this._updatePdfPageIndicator()), this.state.splitCompare && this.state.files.length > 1) {
			let e = this.state.currentIndex > 0 ? this.state.currentIndex - 1 : 1, r = this.state.files[e], i = document.createElement("div");
			i.id = "previewContainerStage", i.className = "flex flex-row gap-space-md items-center justify-center h-full max-h-[calc(100vh-175px)]";
			let a = this._createStageElement(r, `Compare: ${r.name}`), o = this._createStageElement(t, `Active: ${t.targetName || t.name}`);
			i.appendChild(a), i.appendChild(o), n.appendChild(i), this._applyPreviewTransform();
			return;
		}
		let r = this._createStageElement(t);
		n.appendChild(r), this._applyPreviewTransform();
	}
	_createStageElement(e, t = null) {
		let n = document.createElement("div");
		if (t || (n.id = "previewContainerStage"), n.className = "h-full max-h-[calc(100vh-175px)] aspect-[1/1.414] bg-surface-container-lowest rounded shadow-2xl p-space-md flex flex-col justify-between relative overflow-hidden select-text border border-outline-variant/40 shrink-0", t) {
			let e = document.createElement("div");
			e.className = "absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-surface-container-highest text-on-surface font-mono-code text-[10px] font-bold shadow-xs", e.textContent = t, n.appendChild(e);
		}
		let r = () => {
			if (t) return n;
			let e = document.getElementById("previewContainerStage");
			return e && e.isConnected ? e : n;
		}, i = /\.(jpe?g|png|webp|bmp|gif)$/i.test(e.name), a = /\.pdf$/i.test(e.name);
		if (i) {
			let t = document.createElement("img");
			t.alt = e.name, t.className = "w-full h-full object-contain";
			let i = (n) => {
				e._blobUrl = n, t.src = n;
				let i = r();
				i.contains(t) || (i.innerHTML = "", i.appendChild(t));
			};
			if (e._blobUrl) i(e._blobUrl);
			else if (e.fileObj) try {
				i(URL.createObjectURL(e.fileObj));
			} catch {
				this._renderDocumentInfoFallback(r(), e);
			}
			else {
				let a = pt();
				if (e.path && a) n.innerHTML = "<div class=\"flex items-center justify-center w-full h-full text-secondary text-[12px]\"><span class=\"material-symbols-outlined text-[20px] animate-spin text-primary mr-2\">sync</span><span>Loading document preview...</span></div>", a("read_binary_file", { path: e.path }).then((t) => {
					let n = e.name.toLowerCase().endsWith(".png") ? "image/png" : e.name.toLowerCase().endsWith(".webp") ? "image/webp" : "image/jpeg", r = new Blob([new Uint8Array(t)], { type: n });
					i(URL.createObjectURL(r));
				}).catch((n) => {
					console.warn("Native read_binary_file error, falling back:", n);
					let i = mt(e);
					i ? (t.src = i, t.onload = () => {
						let e = r();
						e.innerHTML = "", e.appendChild(t);
					}, t.onerror = () => this._renderDocumentInfoFallback(r(), e)) : this._renderDocumentInfoFallback(r(), e);
				});
				else {
					let n = mt(e);
					n ? (t.src = n, t.onload = () => {
						let e = r();
						e.innerHTML = "", e.appendChild(t);
					}, t.onerror = () => this._renderDocumentInfoFallback(r(), e)) : this._renderDocumentInfoFallback(r(), e);
				}
			}
		} else if (a) {
			let t = document.createElement("canvas");
			t.id = "previewPdfCanvas", t.className = "w-full h-full object-contain";
			let i = async (n) => {
				if (!window.pdfjsLib) this._loadPdfJs(() => i(n));
				else try {
					let i = r();
					i.innerHTML = "", i.appendChild(t);
					let a = n instanceof Uint8Array ? n.slice(0) : new Uint8Array(n);
					this.state.activePdfDoc = await window.pdfjsLib.getDocument({ data: a }).promise, this.state.activePdfUrl = e.path || e.name, this.state.totalPdfPages = this.state.activePdfDoc.numPages || 1, this.state.currentPdfPage = 1, this._updatePdfPageIndicator(), await this._renderPdfPage(1, t);
				} catch (t) {
					console.warn("PDF render error:", t), this._renderDocumentInfoFallback(r(), e);
				}
			};
			if (e._pdfBytes) i(e._pdfBytes);
			else if (e.fileObj) e.fileObj.arrayBuffer().then((t) => {
				e._pdfBytes = new Uint8Array(t), i(e._pdfBytes);
			}).catch(() => this._renderDocumentInfoFallback(r(), e));
			else {
				let t = pt();
				if (e.path && t) n.innerHTML = "<div class=\"flex items-center justify-center w-full h-full text-secondary text-[12px]\"><span class=\"material-symbols-outlined text-[20px] animate-spin text-primary mr-2\">sync</span><span>Loading PDF preview...</span></div>", t("read_binary_file", { path: e.path }).then((t) => {
					e._pdfBytes = new Uint8Array(t), i(e._pdfBytes);
				}).catch((t) => {
					console.warn("Native PDF read error, falling back to fetch:", t);
					let n = mt(e);
					n ? fetch(n).then((e) => e.arrayBuffer()).then((t) => {
						e._pdfBytes = new Uint8Array(t), i(e._pdfBytes);
					}).catch(() => this._renderDocumentInfoFallback(r(), e)) : this._renderDocumentInfoFallback(r(), e);
				});
				else {
					let t = mt(e);
					t ? fetch(t).then((e) => e.arrayBuffer()).then((t) => {
						e._pdfBytes = new Uint8Array(t), i(e._pdfBytes);
					}).catch(() => this._renderDocumentInfoFallback(r(), e)) : this._renderDocumentInfoFallback(r(), e);
				}
			}
		} else this._renderDocumentInfoFallback(r(), e);
		return n;
	}
	async _renderPdfPage(e, t = null) {
		if (!this.state.activePdfDoc) return;
		let n = t || document.getElementById("previewPdfCanvas");
		if (n) {
			if (this._pdfPageRenderTask) {
				try {
					this._pdfPageRenderTask.cancel();
				} catch {}
				this._pdfPageRenderTask = null;
			}
			try {
				let t = await this.state.activePdfDoc.getPage(e), r = t.getViewport({ scale: 2 });
				n.height = r.height, n.width = r.width;
				let i = n.getContext("2d"), a = t.render({
					canvasContext: i,
					viewport: r
				});
				this._pdfPageRenderTask = a, await a.promise, this._pdfPageRenderTask = null, this.state.currentPdfPage = e, this._updatePdfPageIndicator();
			} catch (t) {
				if (t && t.name === "RenderingCancelledException") return;
				console.warn(`Error rendering PDF page ${e}:`, t);
			}
		}
	}
	_updatePdfPageIndicator() {
		let e = document.getElementById("col-preview");
		if (!e) return;
		let t = e.querySelector("#renamerPdfPageBadge"), n = e.querySelector("#renamerPdfPageBadgeText") || t, r = e.querySelector("#btnPdfPrevPage"), i = e.querySelector("#btnPdfNextPage"), a = e.querySelector("#pdfPulseDot"), o = this.state.totalPdfPages > 1;
		n && (n.textContent = o ? `Page ${this.state.currentPdfPage} of ${this.state.totalPdfPages}` : "Page 1 of 1"), t && (t.style.cursor = o ? "pointer" : "default", t.title = o ? "Click to jump to any page" : "Single page document"), a && (a.style.display = o ? "inline-block" : "none"), r && (r.disabled = this.state.currentPdfPage <= 1), i && (i.disabled = this.state.currentPdfPage >= this.state.totalPdfPages || !o);
	}
	_loadPdfJs(e) {
		if (window.pdfjsLib) {
			e && e();
			return;
		}
		if (this._pdfCallbacks ||= [], e && this._pdfCallbacks.push(e), this._pdfLoading) return;
		this._pdfLoading = !0;
		let t = [
			"assets/js/libs/pdf.min.js",
			"/app/assets/js/libs/pdf.min.js",
			"app/assets/js/libs/pdf.min.js",
			"src/js/pdf.min.js",
			"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"
		], n = 0, r = () => {
			if (n >= t.length) {
				this._pdfLoading = !1, console.warn("[DocMitra Renamer] Could not load pdf.js from any candidate source."), this._pdfCallbacks && [...this._pdfCallbacks], this._pdfCallbacks = [];
				return;
			}
			let e = t[n++], i = document.createElement("script");
			i.src = e, i.onload = () => {
				if (window.pdfjsLib) {
					let t = e.includes("cdnjs") ? "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js" : e.replace("pdf.min.js", "pdf.worker.min.js");
					window.pdfjsLib.GlobalWorkerOptions.workerSrc = t, this._pdfLoading = !1;
					let n = this._pdfCallbacks ? [...this._pdfCallbacks] : [];
					this._pdfCallbacks = [], n.forEach((e) => {
						try {
							e();
						} catch (e) {
							console.error("[DocMitra Renamer] PDF callback error:", e);
						}
					});
				} else r();
			}, i.onerror = () => r(), document.head.appendChild(i);
		};
		r();
	}
	_renderDocumentInfoFallback(e, t) {
		for (; e.firstChild;) e.removeChild(e.firstChild);
		let n = document.createElement("div");
		n.className = "flex flex-col items-center text-center gap-1 border-b pb-2 border-outline-variant/50";
		let r = document.createElement("span");
		r.className = "font-mono-code text-[10px] tracking-widest text-secondary uppercase font-bold", r.textContent = "DocMitra Offline Document Inspector", n.appendChild(r);
		let i = document.createElement("span");
		i.className = "font-headline-sm text-[15px] font-bold text-on-surface uppercase", i.textContent = t.targetName || t.name, n.appendChild(i), e.appendChild(n);
		let a = document.createElement("div");
		a.className = "flex-1 flex flex-col items-center justify-center gap-2 text-center p-4";
		let o = document.createElement("span");
		o.className = "material-symbols-outlined text-[64px] text-primary opacity-40", o.textContent = "description", a.appendChild(o);
		let s = document.createElement("div");
		s.className = "font-mono-code text-[12px] text-secondary";
		let c = t.ext || V(t.name) || "DOC";
		s.textContent = `Size: ${t.size ? (t.size / 1024).toFixed(1) : "0.0"} KB • Type: ${c.toUpperCase().replace(/^\./, "")}`, a.appendChild(s);
		let l = document.createElement("div");
		l.className = t.isMatched ? "px-3 py-1 rounded bg-tertiary-fixed text-on-tertiary-fixed font-bold font-mono-code text-[11px]" : "px-3 py-1 rounded bg-surface-variant text-on-surface-variant font-bold font-mono-code text-[11px]", l.textContent = t.isMatched ? `Matched: ${t.docType}` : "Unmatched File", a.appendChild(l), e.appendChild(a);
		let u = document.createElement("div");
		u.className = "text-center border-t pt-2 border-outline-variant/30 text-[10px] font-mono-code text-secondary", u.textContent = "Air-Gapped High-Precision Preview Stage", e.appendChild(u);
	}
	async applyFolderRename(e) {
		let t = this.state.studentName || this.state.folder?.name || "", n = this.state.folder && (this.state.folder.nativePath || this.state.folder.path) || "";
		if (!e || e === t) return;
		this.state.studentName = e;
		let i = /\b(20\d{2}|batch|admission|documents?|docs|folder|new folder|scan|gnm|anm|cet|college|backup)\b/i.test(e);
		this.state.folder && (this.state.folder.isBatchFolder = i);
		let a = document.getElementById("badgeBatchFolder");
		a && a.classList.toggle("hidden", !i);
		let o = document.getElementById("displayFolderName");
		o && (o.textContent = e, o.title = e);
		let s = document.getElementById("inputEditFolderName");
		if (s && (s.value = e), n) try {
			let t = await h(n, e);
			if (t && t.success) {
				let r = t.newPath || t.path;
				if (r) {
					let t = n.replace(/\\/g, "/").toLowerCase(), i = r.replace(/\\/g, "/");
					this.state.folder && (this.state.folder.name = e, this.state.folder.path = r, this.state.folder.nativePath = r);
					for (let e of this.state.files) if (e.path) {
						let n = e.path.replace(/\\/g, "/");
						n.toLowerCase().startsWith(t) && (e.path = i + n.slice(t.length), e.nativePath &&= e.path);
					}
				}
			} else t && t.error && console.warn("[DocMitra] Physical folder rename notice:", t.error);
		} catch (e) {
			console.warn("[DocMitra] Physical folder rename error:", e);
		}
		let c = document.getElementById("chkIncludeFolderName");
		(!c || c.checked) && (this._recalculateTargetNames(!0), this.renderQueue(), this.renderCurrentPreview()), this.updateTelemetry(), this.updateMissingModal(), r.show("Folder Renamed", `Folder name updated to: ${e}`, "success");
	}
	async handleImportMissingDocument(e) {
		if (!this.state.folder?.path) r.show("Select Folder First", "Please select a student folder before importing documents.", "warning");
		else {
			r.show("Select File for Import", `Select document for ${e}`, "info");
			try {
				let t = await f("All Supported Files (*.pdf;*.jpg;*.jpeg;*.png;*.docx)|*.pdf;*.jpg;*.jpeg;*.png;*.docx|All Files (*.*)|*.*", `Select File for ${e}`);
				if (!t.success || !t.files || t.files.length === 0) return;
				let n = t.files[0], i = n.ext || V(n.name), a = this.state.folder.path, o = document.getElementById("chkIncludeFolderName"), s = (o ? o.checked : this.state.settings?.includeFolderNameInFile !== !1) && (this.state.studentName || this.state.folder?.name) || "", c = this.state.style || "upper", l = `${W(e || H(n.name), s, this.state.settings?.groups, c).replace(/(\.[a-zA-Z0-9]+)+$/i, "").trim()}${i}`, u = null;
				if (a && n.path && (u = await y({
					sourcePath: n.path,
					targetDir: a,
					targetName: l,
					studentName: s,
					moveFile: !0
				})), u && u.success === !1) throw Error(u.error || "Failed to move file to destination folder");
				let d = u && u.name ? u.name : l, p = u && u.path ? u.path : `${a}/${d}`, m = u && u.size ? u.size : n.size || 0, h = {
					id: `imported_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
					name: d,
					targetName: d,
					suggestedName: d,
					path: p,
					nativePath: p,
					size: m,
					ext: i,
					dateCreated: u && (u.ctime || u.dateCreated) ? u.ctime || u.dateCreated : n.ctime || n.dateCreated || Date.now(),
					dateModified: Date.now(),
					lastModified: Date.now(),
					url: u && u.url ? u.url : n.url || mt(n),
					docType: e,
					isMatched: !0,
					isRenamed: !1,
					isKept: !1,
					rotation: 0,
					isScanning: !1,
					smartConfidence: 100,
					smartDocType: e,
					status: "matched"
				};
				this.state.files.push(h), this.updateTelemetry(), this.renderQueue(), this.renderCurrentPreview(), this.updateMissingModal(), r.show("Document Imported", `Moved & imported ${d} as ${e}`, "success");
			} catch (e) {
				console.error("[DocMitra Import] Import error:", e), r.show("Import Error", e.message || "Failed to import document", "error");
			}
		}
	}
	openMissingDocumentsModal() {
		this.missingModal ||= new ft({
			onImportFile: (e) => this.handleImportMissingDocument(e),
			onRenameFolder: async (e) => {
				await this.applyFolderRename(e);
			},
			onViewDocument: (e) => {
				let t = this.state.files.findIndex((t) => t.name === e.name || t.path === e.path);
				t !== -1 && (this.state.currentIndex = t, this.renderQueue(), this.renderCurrentPreview(), r.show("Document Selected", `Focused on ${e.name}`, "info"));
			},
			onSetFollowup: ({ docName: e, date: t }) => {
				let n = this.state.studentName || this.state.folder?.name || "Student";
				et({
					folderName: n,
					studentName: n,
					documentName: e,
					promisedDate: t,
					note: "Missing document follow-up"
				}), r.show("Follow-up Scheduled", `${e} promise date set for ${t}`, "success"), this.updateMissingModal(), this.renderQueue();
			},
			onPresetChange: (e) => {
				this.handleSwitchActivePreset(e), this.updateMissingModal();
			},
			onClose: () => {
				this.state.isMissingModalOpen = !1;
			}
		}), this.state.isMissingModalOpen = !0, this.updateMissingModal();
	}
	updateMissingModal() {
		if (!this.missingModal || !this.state.isMissingModalOpen) return;
		let e = this.state.studentName || this.state.folder?.name || "Student", t = this.state.folder?.path || "", n = this.state.activePreset || "MAHA DBT", r = this.state.documentPresets ? Object.keys(this.state.documentPresets) : [
			"MAHA DBT",
			"SWAYAM DEENDAYAL YOJANA",
			"CET CELL",
			"EDUCATIONAL DOCUMENTS"
		], i = this.getActivePresetDocuments(), a = /* @__PURE__ */ new Set(), o = this.getEffectiveStudentName ? this.getEffectiveStudentName() : this.state.studentName || this.state.folder?.name || "";
		for (let e of this.state.files) if (e.docType && a.add(T(e.docType)), e.smartDocType && a.add(T(e.smartDocType)), e.isRenamed || e.isMatched || e.status === "ready" || e.status === "renamed") {
			let t = H(e.name);
			if (o) {
				let e = o.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
				t = t.replace(RegExp(`(^|\\s)${e}(\\s|$)`, "gi"), " ").replace(/\s+/g, " ").trim();
			}
			t && a.add(T(t));
		}
		let s = i.filter((e) => {
			let t = (e.name || e).toUpperCase();
			return !this.isChecklistRuleSatisfied(t, a);
		}), c = this.state.files.map((e) => {
			let n = e.docType || e.targetName || e.name, r = !1, i = this.getLinkedRules();
			for (let e of i) {
				let t = T(e.combined), i = T(n);
				if (t && i === t) {
					r = !0;
					break;
				}
			}
			let a = e.ext || V(e.name) || "pdf", o = e.dateModified || e.lastModified || e.modified || Date.now(), s = e.dateCreated || e.ctime || e.birthtime || o, c = e.path || e.filePath || e.nativePath || (t ? `${t.replace(/[\\/]+$/, "")}\\${e.name}` : e.name);
			return {
				name: e.name,
				docType: n,
				size: e.size || 0,
				ext: a.toUpperCase().replace(".", ""),
				dateModified: o,
				dateCreated: s,
				isCombined: r,
				path: c,
				nativePath: c,
				rotation: e.rotation || 0,
				_blobUrl: e._blobUrl || null,
				_pdfBytes: e._pdfBytes || null,
				fileObj: e.fileObj || e.file || null
			};
		});
		for (let e of i) {
			let t = (e.name || e).toUpperCase(), n = T(t);
			if (!a.has(t) && this.isChecklistRuleSatisfied(t, a)) {
				let e = this.getLinkedRules().find((e) => {
					let t = T(e.part1), r = T(e.part2);
					return t === n || r === n;
				}), r = e ? T(e.combined) : "", i = this.state.files.find((e) => {
					let t = T(e.docType || e.targetName || e.name || "");
					return r && (t === r || t.includes(r) || r.includes(t));
				}) || this.state.files[0];
				if (i) {
					let e = i.ext || V(i.name) || "pdf", n = i.path || i.filePath || i.nativePath || "";
					c.push({
						name: `${i.name} (${t})`,
						docType: t,
						size: i.size || 0,
						ext: e.toUpperCase().replace(".", ""),
						dateModified: i.dateModified || Date.now(),
						dateCreated: i.dateCreated || Date.now(),
						isCombined: !0,
						path: n,
						nativePath: n,
						rotation: i.rotation || 0,
						_blobUrl: i._blobUrl || null,
						_pdfBytes: i._pdfBytes || null,
						fileObj: i.fileObj || null
					});
				}
			}
		}
		let l = {};
		s.forEach((t) => {
			let n = typeof t == "string" ? t : t.name || "", r = nt(e, n);
			r && r.promisedDate && (l[n] = r.promisedDate);
		}), s.sort((e, t) => ct(typeof e == "string" ? e : e.name || "", typeof t == "string" ? t : t.name || "")), c.sort((e, t) => ct(e.docType || e.name || "", t.docType || t.name || "")), this.missingModal.open({
			studentName: e,
			folderPath: t,
			activePreset: n,
			presetsList: r,
			missingRules: s,
			presentDocs: c,
			followupMap: l,
			totalRequiredCount: i.length
		});
	}
};
function xt() {
	let e = new bt();
	return e.init(), typeof window < "u" && (window.docmitraRenamer = e), e;
}
// src/services/export-import-service.js
function St(e) {
	let t = {
		format: "BulkStudentRenamerSettings",
		version: 1,
		exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
		groups: e.groups,
		profiles: e.profiles,
		checklists: e.checklists,
		spelling: e.spelling,
		style: e.style
	}, n = new Blob([JSON.stringify(t, null, 2)], { type: "application/json" }), r = URL.createObjectURL(n), i = document.createElement("a");
	i.href = r, i.download = `student-renamer-settings-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`, i.click(), setTimeout(() => URL.revokeObjectURL(r), 1e3);
}
function Ct(e, t) {
	return new Promise((n, r) => {
		if (!e) return r(/* @__PURE__ */ Error("No backup file selected."));
		if (e.size > 5242880) return r(/* @__PURE__ */ Error("Backup file exceeds maximum allowed size (5 MB)."));
		let i = new FileReader();
		i.onload = () => {
			try {
				let e = JSON.parse(i.result);
				if (!e || typeof e != "object") throw Error("Invalid JSON data.");
				if (e.format !== "BulkStudentRenamerSettings") throw Error("Invalid settings backup format. Expected BulkStudentRenamerSettings.");
				e.groups && typeof e.groups == "object" && (t.groups = JSON.parse(JSON.stringify(e.groups))), e.profiles && typeof e.profiles == "object" && (t.profiles = JSON.parse(JSON.stringify(e.profiles))), e.checklists && typeof e.checklists == "object" && (t.checklists = JSON.parse(JSON.stringify(e.checklists))), e.spelling && typeof e.spelling == "object" && (t.spelling = JSON.parse(JSON.stringify(e.spelling))), [
					"preserve",
					"upper",
					"lower",
					"title"
				].includes(e.style) && (t.style = e.style), t.active = Object.keys(t.profiles || {})[0] || "Default", n(t);
			} catch (e) {
				r(e);
			}
		}, i.onerror = () => r(/* @__PURE__ */ Error("Failed to read the file.")), i.readAsText(e);
	});
}
// src/ui/settings-ui.js
var wt = class {
	constructor() {
		this.state = null, this.initialState = null, this.activeChecklist = "MAHA DBT FORM";
	}
	async init() {
		await this.loadState(), this._bindButtons(), this.renderAll(), console.info("[DocMitra Settings] Settings UI manager initialized.");
	}
	async loadState() {
		this.state = We();
		try {
			let e = await Je();
			e && e.forms && Object.keys(e.forms).length > 0 && (this.state.checklists = e.forms);
		} catch (e) {
			console.warn("[SettingsUI] Could not load presets from server:", e);
		}
		this.initialState = JSON.parse(JSON.stringify(this.state));
	}
	_bindButtons() {
		let e = document.getElementById("saveRulesBtn");
		e && e.addEventListener("click", () => this.handleSave());
		let t = document.getElementById("resetRulesBtn");
		t && t.addEventListener("click", () => this.handleReset());
		let n = document.getElementById("discardBtn");
		n && n.addEventListener("click", () => this.handleDiscard());
		let i = document.getElementById("addNewRuleBtn");
		i && i.addEventListener("click", () => this.handleAddNewRule());
		let a = document.getElementById("btnExportSettingsJSON");
		a && a.addEventListener("click", () => {
			try {
				St(this.state), r.show("Settings Exported", "Configuration JSON file downloaded.", "success");
			} catch (e) {
				r.show("Export Error", e.message, "error");
			}
		});
		let o = document.getElementById("btnTriggerImportJSON"), s = document.getElementById("inputImportSettingsJSON");
		o && s && (o.addEventListener("click", () => s.click()), s.addEventListener("change", async (e) => {
			let t = e.target.files?.[0];
			if (t) try {
				await Ct(t, this.state), qe(this.state), this.initialState = JSON.parse(JSON.stringify(this.state)), this.renderAll(), r.show("Import Successful", "System configuration restored and verified.", "success");
			} catch (e) {
				r.show("Import Failed", e.message || "Invalid settings JSON format.", "error");
			} finally {
				s.value = "";
			}
		}));
	}
	renderAll() {
		this.renderCanonicalRules(), this.renderShortcutMatrix(), this.renderChecklists();
	}
	renderCanonicalRules() {
		let e = document.getElementById("canonicalRuleRows");
		if (!e) return;
		for (; e.firstChild;) e.removeChild(e.firstChild);
		let t = this.state.groups || {};
		Object.entries(t).forEach(([t, n], i) => {
			let a = i % 2 == 1, o = document.createElement("div");
			o.className = `grid grid-cols-12 items-center px-space-md py-space-sm ${a ? "bg-surface-container-low/40" : "bg-surface-container-lowest"} hover:bg-surface-container-low transition-colors group`;
			let s = document.createElement("div");
			s.className = "col-span-1";
			let c = document.createElement("span");
			c.className = "px-2 py-0.5 rounded bg-surface-container-high text-primary font-mono-code text-[11px] font-bold", c.textContent = `#${String(i + 1).padStart(2, "0")}`, s.appendChild(c), o.appendChild(s);
			let l = document.createElement("div");
			l.className = "col-span-4 flex flex-col pr-space-sm";
			let u = document.createElement("span");
			u.className = "font-label-lg text-label-lg font-bold text-on-surface group-hover:text-primary transition-colors", u.textContent = t, l.appendChild(u);
			let d = document.createElement("span");
			d.className = "font-mono-code text-[10px] text-on-surface-variant", d.textContent = `TOKEN_${t.replace(/[^A-Z0-9]/gi, "_").toUpperCase()}`, l.appendChild(d), o.appendChild(l);
			let f = document.createElement("div");
			f.className = "col-span-2";
			let p = Me.find((e) => e.outputName.toUpperCase() === t.toUpperCase()), m = p ? p.primaryShortcut : (n[0] || "DOC").toUpperCase().slice(0, 4), h = document.createElement("span");
			h.className = "px-2 py-1 bg-surface-container-high rounded text-on-surface font-mono-code text-[12px] font-bold shadow-2xs", h.textContent = m, f.appendChild(h), o.appendChild(f);
			let g = document.createElement("div");
			g.className = "col-span-4 pr-space-sm";
			let _ = document.createElement("div");
			_.className = "flex flex-wrap gap-1 max-h-16 overflow-y-auto", (n || []).forEach((e) => {
				let t = document.createElement("span");
				t.className = /[\u0900-\u097F]/.test(e) ? "px-1.5 py-0.5 rounded bg-surface-container text-primary font-semibold text-[11px]" : "px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant font-mono-code text-[11px]", t.textContent = e, _.appendChild(t);
			}), g.appendChild(_), o.appendChild(g);
			let v = document.createElement("div");
			v.className = "col-span-1 flex items-center justify-end gap-1";
			let y = document.createElement("button");
			y.type = "button", y.className = "p-1 text-on-surface-variant hover:text-primary hover:bg-surface-container-high rounded transition-colors cursor-pointer", y.title = "Edit Keywords";
			let b = document.createElement("span");
			b.className = "material-symbols-outlined text-[16px]", b.textContent = "edit", y.appendChild(b), y.addEventListener("click", () => {
				let e = (n || []).join(", "), i = window.prompt(`Edit keywords for "${t}" (comma-separated):`, e);
				if (i !== null) {
					let e = i.split(",").map((e) => e.trim()).filter(Boolean);
					this.state.groups[t] = e, this.renderCanonicalRules(), r.show("Rule Updated", `Keywords updated for ${t}`, "info");
				}
			}), v.appendChild(y);
			let x = document.createElement("button");
			x.type = "button", x.className = "p-1 text-on-surface-variant hover:text-error hover:bg-error-container hover:text-on-error-container rounded transition-colors cursor-pointer", x.title = "Delete Rule";
			let S = document.createElement("span");
			S.className = "material-symbols-outlined text-[16px]", S.textContent = "delete", x.appendChild(S), x.addEventListener("click", () => {
				window.confirm(`Are you sure you want to delete canonical rule "${t}"?`) && (delete this.state.groups[t], this.renderCanonicalRules(), r.show("Rule Deleted", t, "warning"));
			}), v.appendChild(x), o.appendChild(v), e.appendChild(o);
		});
	}
	handleAddNewRule() {
		let e = window.prompt("Enter Canonical Document Label (e.g. \"MINORITY CERTIFICATE\"):");
		if (!e || !e.trim()) return;
		let t = e.trim().toUpperCase();
		if (this.state.groups[t]) {
			r.show("Rule Exists", `Rule "${t}" is already registered.`, "warning");
			return;
		}
		let n = (window.prompt(`Enter keywords for "${t}" (comma-separated):`, t.toLowerCase()) || t.toLowerCase()).split(",").map((e) => e.trim()).filter(Boolean);
		this.state.groups[t] = n, this.renderCanonicalRules(), r.show("Custom Rule Added", t, "success");
	}
	renderShortcutMatrix() {
		let e = document.getElementById("shortcutMatrixRows");
		if (e) {
			for (; e.firstChild;) e.removeChild(e.firstChild);
			[
				{
					code: "ADR",
					doc: "Aadhaar Card",
					logic: "Match \\b(ADR|Aadhaar|UID)\\b",
					canonical: "AADHAAR CARD"
				},
				{
					code: "PAN",
					doc: "PAN Card",
					logic: "Match \\b(PAN|Pancard)\\b (Never \"Pankaj\")",
					canonical: "PAN CARD"
				},
				{
					code: "PIC",
					doc: "Student Photo",
					logic: "Match \\b(PIC|Photo|Passport)\\b",
					canonical: "PHOTO"
				},
				{
					code: "10M",
					doc: "10th Marksheet",
					logic: "Match \\b(10M|10th mark|ssc)\\b",
					canonical: "10TH MARKSHEET"
				},
				{
					code: "10P",
					doc: "10th Passing",
					logic: "Match \\b(10P|10th passing|sanad)\\b",
					canonical: "10TH PASSING CERTIFICATE"
				},
				{
					code: "12M",
					doc: "12th Marksheet",
					logic: "Match \\b(12M|12th mark|hsc)\\b",
					canonical: "12TH MARKSHEET"
				},
				{
					code: "12P",
					doc: "12th Passing",
					logic: "Match \\b(12P|12th passing|hsc pass)\\b",
					canonical: "12TH PASSING CERTIFICATE"
				},
				{
					code: "12LC",
					doc: "12th Leaving Cert",
					logic: "Match \\b(12LC|12th lc|tc|leaving)\\b",
					canonical: "12TH LC"
				},
				{
					code: "12MP",
					doc: "12th Mark & Passing",
					logic: "Combined Dual Document Match",
					canonical: "12TH MARKSHEET AND PASSING"
				},
				{
					code: "CST",
					doc: "Caste Certificate",
					logic: "Match \\b(CST|Cast|Caste)\\b (No Validity)",
					canonical: "CASTE CERTIFICATE"
				},
				{
					code: "VLD",
					doc: "Validity Certificate",
					logic: "Match \\b(VLD|Validity|Pramanpatra)\\b",
					canonical: "VALIDITY CERTIFICATE"
				},
				{
					code: "DOM",
					doc: "Domicile Certificate",
					logic: "Match \\b(DOM|Domicile|Adhiwas)\\b",
					canonical: "DOMICILE CERTIFICATE"
				},
				{
					code: "NAT",
					doc: "Nationality Certificate",
					logic: "Match \\b(NAT|Nationality|Rashtriyatva)\\b",
					canonical: "NATIONALITY CERTIFICATE"
				},
				{
					code: "INC",
					doc: "Income Certificate",
					logic: "Match \\b(INC|Income|Utpanna)\\b",
					canonical: "INCOME CERTIFICATE"
				},
				{
					code: "BNK",
					doc: "Bank Passbook",
					logic: "Match \\b(BNK|Passbook|Bank)\\b",
					canonical: "PASSBOOK BANK"
				},
				{
					code: "ATM",
					doc: "Attempt Certificate",
					logic: "Match \\b(ATM|Attempt)\\b",
					canonical: "ATTEMPT CERTIFICATE"
				},
				{
					code: "BRT",
					doc: "Birth Certificate",
					logic: "Match \\b(BRT|Birth|Janam)\\b",
					canonical: "BIRTH CERTIFICATE"
				},
				{
					code: "BNF",
					doc: "Bonafide Certificate",
					logic: "Match \\b(BNF|Bonafide)\\b",
					canonical: "BONAFIDE CERTIFICATE"
				},
				{
					code: "GAP",
					doc: "Gap Certificate",
					logic: "Match \\b(GAP|Gap cert|Affidavit)\\b",
					canonical: "GAP CERTIFICATE"
				},
				{
					code: "SLF",
					doc: "Self Declaration",
					logic: "Match \\b(SLF|Self decl|Pratidnyapatra)\\b",
					canonical: "SELF DECLARATION"
				},
				{
					code: "PAR",
					doc: "Parent Declaration",
					logic: "Match \\b(PAR|Parent decl)\\b",
					canonical: "PARENT DECLARATION"
				}
			].forEach((t) => {
				let n = document.createElement("div");
				n.className = "grid grid-cols-12 items-center px-space-md py-2 hover:bg-surface-container-lowest transition-colors";
				let r = document.createElement("div");
				r.className = "col-span-2";
				let i = document.createElement("span");
				i.className = "px-2 py-0.5 rounded bg-primary-fixed text-on-primary-fixed font-mono-code text-[12px] font-bold", i.textContent = t.code, r.appendChild(i), n.appendChild(r);
				let a = document.createElement("div");
				a.className = "col-span-4 font-label-md font-semibold text-on-surface", a.textContent = t.doc, n.appendChild(a);
				let o = document.createElement("div");
				o.className = "col-span-4 font-mono-code text-[11px] text-secondary", o.textContent = t.logic, n.appendChild(o);
				let s = document.createElement("div");
				s.className = "col-span-2 text-right";
				let c = document.createElement("span");
				c.className = "px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono-code text-[10px] font-bold", c.textContent = "Word-Safe \\b", s.appendChild(c), n.appendChild(s), e.appendChild(n);
			});
		}
	}
	renderChecklists() {
		let e = document.getElementById("checklistFormTabs"), t = document.getElementById("checklistRulesList");
		if (!e || !t) return;
		for (; e.firstChild;) e.removeChild(e.firstChild);
		for (; t.firstChild;) t.removeChild(t.firstChild);
		let n = this.state.checklists || ke;
		Object.keys(n).forEach((t) => {
			let n = document.createElement("button");
			n.type = "button", n.className = t === this.activeChecklist ? "px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label-sm font-bold shadow-xs cursor-pointer" : "px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm font-semibold cursor-pointer", n.textContent = t, n.addEventListener("click", () => {
				this.activeChecklist = t, this.renderChecklists();
			}), e.appendChild(n);
		});
		let i = n[this.activeChecklist] || [], a = document.createElement("div");
		a.className = "flex items-center justify-between pb-2 mb-2 border-b border-outline-variant/30";
		let o = document.createElement("span");
		o.className = "font-label-sm font-bold text-secondary uppercase", o.textContent = `${this.activeChecklist} (${i.length} Documents)`, a.appendChild(o);
		let s = document.createElement("button");
		s.type = "button", s.className = "px-2.5 py-1 rounded bg-primary text-on-primary font-label-sm font-bold flex items-center gap-1 shadow-xs cursor-pointer hover:bg-primary/90";
		let c = document.createElement("span");
		c.className = "material-symbols-outlined text-[14px]", c.textContent = "add", s.appendChild(c), s.appendChild(document.createTextNode("Add Document")), s.onclick = () => {
			let e = window.prompt("Enter document name (e.g. INCOME CERTIFICATE):");
			if (!e || !e.trim()) return;
			let t = window.prompt("Enter document shortcode (e.g. INC):") || "", i = {
				name: e.trim().toUpperCase(),
				code: t.trim().toUpperCase(),
				required: !0
			};
			n[this.activeChecklist] || (n[this.activeChecklist] = []), n[this.activeChecklist].push(i), this.state.checklists = n, this.renderChecklists(), r.show("Document Added", `${i.name} added to ${this.activeChecklist}`, "success");
		}, a.appendChild(s), t.appendChild(a), i.forEach((e, n) => {
			let a = document.createElement("div");
			a.className = "p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30 flex items-center justify-between gap-3 shadow-2xs";
			let o = typeof e == "string" ? e : e.name || (Array.isArray(e) ? e[0] : ""), s = e.code || "", c = e.required === void 0 || !!e.required, l = document.createElement("div");
			l.className = "flex items-center gap-2.5 min-w-0 flex-1";
			let u = document.createElement("span");
			if (u.className = "w-6 h-6 rounded bg-surface-container text-secondary font-mono-code text-[11px] font-bold flex items-center justify-center shrink-0", u.textContent = String(n + 1), l.appendChild(u), s) {
				let e = document.createElement("span");
				e.className = "px-1.5 py-0.5 rounded bg-surface-container-high text-primary font-mono-code text-[10px] font-bold shrink-0", e.textContent = s, l.appendChild(e);
			}
			let d = document.createElement("span");
			d.className = "font-label-md font-bold text-on-surface truncate", d.textContent = o, l.appendChild(d), a.appendChild(l);
			let f = document.createElement("div");
			f.className = "flex items-center gap-1.5 shrink-0";
			let p = document.createElement("button");
			p.type = "button", p.className = c ? "px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-mono-code text-[10px] font-bold cursor-pointer transition-colors" : "px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-mono-code text-[10px] font-semibold cursor-pointer transition-colors", p.textContent = c ? "Mandatory" : "Optional", p.title = "Click to toggle Mandatory / Optional", p.onclick = () => {
				typeof e == "object" && !Array.isArray(e) ? e.required = !c : i[n] = {
					name: o,
					code: s,
					required: !c
				}, this.renderChecklists();
			}, f.appendChild(p);
			let m = document.createElement("button");
			m.type = "button", m.className = "w-6 h-6 rounded bg-surface-container hover:bg-surface-container-high text-secondary flex items-center justify-center cursor-pointer transition-colors", m.title = "Edit document rule";
			let h = document.createElement("span");
			h.className = "material-symbols-outlined text-[13px]", h.textContent = "edit", m.appendChild(h), m.onclick = () => {
				let e = window.prompt("Edit document name:", o);
				if (!e || !e.trim()) return;
				let t = window.prompt("Edit document shortcode:", s) || "";
				i[n] = {
					name: e.trim().toUpperCase(),
					code: t.trim().toUpperCase(),
					required: c
				}, this.renderChecklists(), r.show("Document Updated", e, "info");
			}, f.appendChild(m);
			let g = document.createElement("button");
			g.type = "button", g.className = "w-6 h-6 rounded bg-surface-container hover:bg-error/20 hover:text-error text-secondary flex items-center justify-center cursor-pointer transition-colors", g.title = "Delete document rule";
			let _ = document.createElement("span");
			_.className = "material-symbols-outlined text-[13px]", _.textContent = "delete", g.appendChild(_), g.onclick = () => {
				window.confirm(`Remove ${o} from ${this.activeChecklist}?`) && (i.splice(n, 1), this.renderChecklists(), r.show("Document Removed", o, "info"));
			}, f.appendChild(g), a.appendChild(f), t.appendChild(a);
		});
	}
	async handleSave() {
		qe(this.state), await Ye({ forms: this.state.checklists }), this.initialState = JSON.parse(JSON.stringify(this.state)), r.show("Settings Saved", "System rules updated and applied to workstation.", "success");
		let e = document.getElementById("settings-modal-overlay");
		e && e.classList.add("hidden"), document.body.style.overflow = "";
	}
	handleReset() {
		window.confirm("Reset all rules, shortcuts, and checklists to factory defaults?") && (this.state.groups = Ne(), this.state.checklists = JSON.parse(JSON.stringify(ke)), qe(this.state), this.initialState = JSON.parse(JSON.stringify(this.state)), this.renderAll(), r.show("Factory Defaults Restored", "All default rules loaded.", "info"));
	}
	handleDiscard() {
		this.state = JSON.parse(JSON.stringify(this.initialState)), this.renderAll(), r.show("Changes Discarded", "Reverted to previous configuration.", "info");
		let e = document.getElementById("settings-modal-overlay");
		e && e.classList.add("hidden"), document.body.style.overflow = "";
	}
};
function Tt() {
	let e = new wt();
	return e.init(), e;
}
// tools/pdf_studio/pdf_studio_logic.js
var Et = {
	A4_PORTRAIT: {
		width: 595.28,
		height: 841.89,
		label: "A4 Portrait"
	},
	A4_LANDSCAPE: {
		width: 841.89,
		height: 595.28,
		label: "A4 Landscape"
	}
};
function Dt(e) {
	let t = null;
	if (e instanceof Uint8Array ? t = e : e instanceof ArrayBuffer ? t = new Uint8Array(e) : e?.bytes instanceof Uint8Array ? t = e.bytes : e?.bytes instanceof ArrayBuffer ? t = new Uint8Array(e.bytes) : e?.buffer instanceof ArrayBuffer && (t = new Uint8Array(e.buffer)), !t || !t.length || t.length < 4) return {
		width: 1240,
		height: 1754
	};
	let n = 2, r = t.length;
	for (; n < r && t[n] === 255;) {
		let e = t[n + 1];
		n += 2;
		let i = e >= 192 && e <= 195 || e >= 197 && e <= 199 || e >= 201 && e <= 203 || e >= 205 && e <= 207;
		if (n + 1 >= r) break;
		let a = t[n] << 8 | t[n + 1];
		if (i && n + 6 < r) {
			let e = t[n + 3] << 8 | t[n + 4];
			return {
				width: t[n + 5] << 8 | t[n + 6],
				height: e
			};
		}
		n += a;
	}
	return {
		width: 595,
		height: 842
	};
}
function Ot(e = [], t = "portrait", n = 0, r = {}) {
	if (!e.length) throw Error("No images provided for PDF creation.");
	let i = [], a = 0, o = (e) => new TextEncoder().encode(e), s = [], c = (e) => {
		s.push(e), a += e.length;
	};
	c(o("%PDF-1.4\n%âãÏÓ\n")), i.push(a), c(o("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"));
	let l = e.length, u = [];
	for (let e = 0; e < l; e++) u.push(3 + e * 3);
	i.push(a), c(o(`2 0 obj\n<< /Type /Pages /Kids [ ${u.map((e) => `${e} 0 R`).join(" ")} ] /Count ${l} >>\nendobj\n`));
	for (let s = 0; s < l; s++) {
		let l = e[s], u = 3 + s * 3, d = u + 1, f = u + 2, p;
		p = l instanceof Uint8Array ? l : l instanceof ArrayBuffer ? new Uint8Array(l) : l?.bytes instanceof Uint8Array ? l.bytes : l?.bytes instanceof ArrayBuffer ? new Uint8Array(l.bytes) : l?.buffer instanceof ArrayBuffer ? new Uint8Array(l.buffer) : new Uint8Array(l?.bytes || l || 0);
		let m = l?.width, h = l?.height;
		if (!m || !h) {
			let e = Dt(p);
			m = e.width || 1240, h = e.height || 1754;
		}
		let g = Et.A4_PORTRAIT.width, _ = Et.A4_PORTRAIT.height;
		(t === "landscape" || t === "fit" && m > h) && (g = Et.A4_LANDSCAPE.width, _ = Et.A4_LANDSCAPE.height);
		let v = r && typeof r.margin == "number" ? r.margin : 0, y = g - v * 2, b = _ - v * 2, x = Math.min(y / m, b / h), S = m * x, C = h * x, w = (g - S) / 2, T = (_ - C) / 2, E = n ? ` /Rotate ${n}` : "";
		i.push(a), c(o(`${u} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${g.toFixed(2)} ${_.toFixed(2)}]${E} /Contents ${d} 0 R /Resources << /XObject << /Im${s + 1} ${f} 0 R >> >> >>\nendobj\n`));
		let D = `q ${S.toFixed(2)} 0 0 ${C.toFixed(2)} ${w.toFixed(2)} ${T.toFixed(2)} cm /Im${s + 1} Do Q\n`, O = D.length;
		i.push(a), c(o(`${d} 0 obj\n<< /Length ${O} >>\nstream\n${D}endstream\nendobj\n`)), i.push(a), c(o(`${f} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${m} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.length} >>\nstream\n`)), c(p), c(o("\nendstream\nendobj\n"));
	}
	let d = a, f = 3 + l * 3;
	c(o(`xref\n0 ${f}\n0000000000 65535 f \n`));
	for (let e of i) c(o(`${String(e).padStart(10, "0")} 00000 n \n`));
	return c(o(`trailer\n<< /Size ${f} /Root 1 0 R >>\nstartxref\n${d}\n%%EOF\n`)), new Blob(s, { type: "application/pdf" });
}
function kt(e) {
	let t = [], n = e.length, r = 0;
	for (; r < n - 3;) if (e[r] === 255 && e[r + 1] === 216 && e[r + 2] === 255) {
		let i = r;
		for (r += 2; r < n - 1;) {
			if (e[r] === 255 && e[r + 1] === 217) {
				let n = r + 2, a = e.slice(i, n), o = Dt(a);
				t.push({
					bytes: a,
					width: o.width,
					height: o.height
				}), r = n;
				break;
			}
			r++;
		}
	} else r++;
	return t;
}
function At(e) {
	let t = kt(e);
	if (!t.length) return [];
	if (t.length === 1) return t;
	let n = Math.max(...t.map((e) => (e.width || 0) * (e.height || 0))), r = Math.max(...t.map((e) => e.bytes?.length || 0)), i = t.filter((e) => {
		let t = e.width || 1, i = e.height || 1, a = t * i, o = t / i, s = e.bytes?.length || 0;
		return !((o > 3 || o < .33 || i < 220 || t < 220) && (a < n * .35 || s < r * .35));
	});
	return (i.length ? i : t).sort((e, t) => {
		let n = (e.width || 0) * (e.height || 0), r = (t.width || 0) * (t.height || 0);
		return r === n ? (t.bytes?.length || 0) - (e.bytes?.length || 0) : r - n;
	});
}
function jt(e, t = "Document.pdf", n = []) {
	let r = At(e);
	!r.length && n && n.length && (r = n);
	let i = t.replace(/\.pdf$/i, "");
	return r.length ? r.map((e, t) => {
		let n = r.length === 1 ? `${i}.jpg` : `${i}_page_${t + 1}.jpg`, a = new Blob([e.bytes], { type: "image/jpeg" });
		return {
			fileName: n,
			blob: a,
			bytes: e.bytes,
			size: a.size,
			pageIndex: t + 1,
			width: e.width,
			height: e.height
		};
	}) : [];
}
function Mt(e, t = "Document.pdf", n = null, r = []) {
	let i = At(e);
	!i.length && r && r.length && (i = r);
	let a = t.replace(/\.pdf$/i, "");
	if (!i.length) return [];
	let o = [];
	return i.forEach((e, t) => {
		if (n && !n.includes(t)) return;
		let r = `${a}_page_${t + 1}.pdf`, i = Ot([e], "portrait");
		o.push({
			fileName: r,
			blob: i,
			bytes: e.bytes,
			size: i.size,
			pageIndex: t + 1
		});
	}), o;
}
function Nt(e = [], t = "portrait") {
	let n = [];
	for (let t of e) {
		let e = At(t);
		n.push(...e);
	}
	if (!n.length) throw Error("No document images could be extracted to merge PDFs.");
	return Ot(n, t);
}
function Pt(e, t = 90) {
	let n = (t % 360 + 360) % 360;
	if (n === 0) return new Blob([e], { type: "application/pdf" });
	let r = At(e);
	if (r.length > 0) return Ot(r, "portrait", n);
	try {
		let t = "", r = 65536;
		for (let n = 0; n < e.length; n += r) t += String.fromCharCode.apply(null, e.subarray(n, n + r));
		let i = /(\d+\s+\d+\s+obj\s*<<[\s\S]*?\/Type\s*\/Page(?!\w)[\s\S]*?>>\s*endobj)/g;
		if (i.test(t)) {
			let e = t.replace(i, (e) => /\/Rotate\s+\d+/.test(e) ? e.replace(/\/Rotate\s+\d+/, `/Rotate ${n}`) : e.replace(/\/Type\s*\/Page(?!\w)/, `/Type /Page /Rotate ${n}`)), r = new Uint8Array(e.length);
			for (let t = 0; t < e.length; t++) r[t] = e.charCodeAt(t) & 255;
			return new Blob([r], { type: "application/pdf" });
		}
	} catch (e) {
		console.warn("In-place PDF dictionary rotation skipped:", e);
	}
	throw Error("No pages found in PDF to rotate.");
}
function Ft(e) {
	switch (e) {
		case "compress_pdf": return "Compressed_PDF";
		case "hyper_compress": return "Hyper_Compressed_PDF";
		case "pdf_to_jpg": return "Converted_JPG";
		case "jpg_to_pdf": return "Converted_PDF";
		case "merge_pdf": return "Merged_PDF";
		case "split_pdf": return "Split_PDF";
		case "rotate_pdf": return "Rotated_PDF";
		case "clean_pdf": return "Enhanced_PDF";
		case "compress_jpg":
		case "bulk_compress": return "Compressed_JPG";
		case "rotate_image": return "Rotated_JPG";
		case "clean_image": return "Enhanced_JPG";
		case "format_convert": return "Converted_Images";
		case "converted_png": return "Converted_PNG";
		default: return "Processed_Files";
	}
}
function It(e, t) {
	if (!e || !e.trim() || e.trim().toLowerCase() === "all") return Array.from({ length: t }, (e, t) => t);
	let n = /* @__PURE__ */ new Set(), r = e.split(/[,;\s]+/);
	for (let e of r) if (e) {
		if (e.includes("-")) {
			let [r, i] = e.split("-"), a = parseInt(r, 10), o = parseInt(i, 10);
			if (!isNaN(a) && !isNaN(o)) {
				let e = Math.max(1, Math.min(a, o)), r = Math.min(t, Math.max(a, o));
				for (let t = e; t <= r; t++) n.add(t - 1);
			}
		} else {
			let r = parseInt(e, 10);
			!isNaN(r) && r >= 1 && r <= t && n.add(r - 1);
		}
	}
	let i = Array.from(n).sort((e, t) => e - t);
	return i.length ? i : Array.from({ length: t }, (e, t) => t);
}
async function Lt(e, t = 150, n = .82) {
	if (typeof window > "u" || !window.pdfjsLib) throw Error("PDF.js library is not loaded");
	let r = await window.pdfjsLib.getDocument({ data: e.slice() }).promise, i = r.numPages, a = (t || 150) / 72, o = [];
	for (let e = 1; e <= i; e++) {
		let t = await r.getPage(e), i = t.getViewport({ scale: a }), s = document.createElement("canvas");
		s.width = Math.floor(i.width), s.height = Math.floor(i.height);
		let c = s.getContext("2d");
		await t.render({
			canvasContext: c,
			viewport: i
		}).promise;
		let l = s.toDataURL("image/jpeg", n).split(",")[1], u = atob(l), d = new Uint8Array(u.length);
		for (let e = 0; e < u.length; e++) d[e] = u.charCodeAt(e);
		o.push({
			bytes: d,
			width: s.width,
			height: s.height,
			pageIndex: e
		});
	}
	return o;
}
// tools/pdf_studio/rotation_engine.js
function Rt(e, t = 90) {
	let n = (t % 360 + 360) % 360;
	if (n === 0) return e;
	try {
		let t = "", r = 65536;
		for (let n = 0; n < e.length; n += r) t += String.fromCharCode.apply(null, e.subarray(n, n + r));
		let i = /(\d+\s+\d+\s+obj\s*<<[\s\S]*?\/Type\s*\/Page(?!\w)[\s\S]*?>>\s*endobj)/g, a = 0, o = t.replace(i, (e) => {
			a++;
			let t = e.match(/\/Rotate\s+(\d+)/);
			if (t) {
				let r = ((parseInt(t[1], 10) || 0) + n) % 360;
				return e.replace(/\/Rotate\s+\d+/, `/Rotate ${r}`);
			}
			return e.replace(/\/Type\s*\/Page(?!\w)/, `/Type /Page /Rotate ${n}`);
		});
		if (a > 0) {
			let e = new Uint8Array(o.length);
			for (let t = 0; t < o.length; t++) e[t] = o.charCodeAt(t) & 255;
			return e;
		}
		let s = /(\d+\s+\d+\s+obj\s*<<[\s\S]*?\/Type\s*\/Pages(?!\w)[\s\S]*?>>\s*endobj)/g, c = 0, l = t.replace(s, (e) => {
			c++;
			let t = e.match(/\/Rotate\s+(\d+)/);
			if (t) {
				let r = ((parseInt(t[1], 10) || 0) + n) % 360;
				return e.replace(/\/Rotate\s+\d+/, `/Rotate ${r}`);
			}
			return e.replace(/\/Type\s*\/Pages(?!\w)/, `/Type /Pages /Rotate ${n}`);
		});
		if (c > 0) {
			let e = new Uint8Array(l.length);
			for (let t = 0; t < l.length; t++) e[t] = l.charCodeAt(t) & 255;
			return e;
		}
		return e;
	} catch (t) {
		return console.warn("[PDF Studio RotationEngine] PDF in-place rotation failed:", t), e;
	}
}
async function zt(e, t = "image/jpeg", n = 90) {
	let r = (n % 360 + 360) % 360;
	if (r === 0 || typeof window > "u" || !window.document) return e;
	let i = new Blob([e], { type: t }), a = URL.createObjectURL(i), o = new Image();
	await new Promise((e, t) => {
		o.onload = e, o.onerror = () => t(/* @__PURE__ */ Error("Failed to load image for rotation")), o.src = a;
	}), URL.revokeObjectURL(a);
	let s = document.createElement("canvas"), c = s.getContext("2d");
	r === 90 || r === 270 ? (s.width = o.naturalHeight || o.height, s.height = o.naturalWidth || o.width) : (s.width = o.naturalWidth || o.width, s.height = o.naturalHeight || o.height), c.translate(s.width / 2, s.height / 2), c.rotate(r * Math.PI / 180), c.drawImage(o, -o.width / 2, -o.height / 2);
	let l = t.includes("png") ? "image/png" : "image/jpeg", u = await (await new Promise((e) => {
		s.toBlob((t) => e(t), l, .95);
	})).arrayBuffer();
	return new Uint8Array(u);
}
async function Bt({ filePath: e, ext: t, bytes: n, degrees: r = 90 }) {
	try {
		let i = n;
		if (!i && e && (i = await _(e)), !i || !i.length) return {
			success: !1,
			error: "File content could not be read"
		};
		let a = (t || (e ? e.split(".").pop() : "")).toLowerCase().replace(/^\./, ""), o;
		if (a === "pdf") o = Rt(i, r);
		else if (a === "png") o = await zt(i, "image/png", r);
		else if (a === "jpg" || a === "jpeg") o = await zt(i, "image/jpeg", r);
		else return {
			success: !1,
			error: `Unsupported file extension: ${a}`
		};
		if (!o || !o.length) return {
			success: !1,
			error: "Rotation engine returned empty buffer"
		};
		if (e) {
			let t = await v(e, o);
			if (!t.success) return {
				success: !1,
				error: t.error || "Failed to write rotated file to disk"
			};
			if (typeof window < "u" && window.__TAURI__?.invoke) try {
				await window.__TAURI__.invoke("strip_windows_file_locks", { paths: [e] });
			} catch (e) {
				console.warn("[PDF Studio] strip_windows_file_locks warning:", e);
			}
		}
		return {
			success: !0,
			newBytes: o
		};
	} catch (e) {
		return console.error("[PDF Studio RotationEngine] Physical rotation failed:", e), {
			success: !1,
			error: e.message
		};
	}
}
// tools/pdf_studio/compress_pro_engine.js
function Vt(e) {
	if (!e) return "Document.pdf";
	let t = e.lastIndexOf("."), n = t === -1 ? e : e.slice(0, t), r = t === -1 ? "" : e.slice(t);
	return `${n.replace(/[\s_-]+\d+(?:\.\d+)?\s*(?:KB|MB)$/i, "").trim()}${r}`;
}
function Ht(e, t) {
	let n = Vt(e), r = n.lastIndexOf("."), i = r === -1 ? n : n.slice(0, r), a = r === -1 ? ".pdf" : n.slice(r);
	return t >= 10485760 ? `${i} ${(t / 1048576).toFixed(2)} MB${a}` : `${i} ${Math.max(1, Math.round(t / 1024))} KB${a}`;
}
function Ut(e, t) {
	return (e || 0) <= t * 1024;
}
function Wt(e, t, n) {
	try {
		let r = e.getImageData(0, 0, t, n), i = r.data, a = i.length, o = 255 / 232;
		for (let e = 0; e < a; e += 4) i[e] = Math.min(255, Math.max(0, (i[e] - 14) * o)), i[e + 1] = Math.min(255, Math.max(0, (i[e + 1] - 14) * o)), i[e + 2] = Math.min(255, Math.max(0, (i[e + 2] - 14) * o));
		let s = new Uint8ClampedArray(i), c = t * 4;
		for (let e = 1; e < n - 1; e += 2) {
			let n = e * c;
			for (let e = 1; e < t - 1; e += 2) {
				let t = n + e * 4;
				for (let e = 0; e < 3; e++) {
					let n = s[t + e], r = s[t - c + e], a = s[t + c + e], o = s[t - 4 + e], l = s[t + 4 + e], u = n * 2.2 - (r + a + o + l) * .3;
					i[t + e] = u < 0 ? 0 : u > 255 ? 255 : u;
				}
			}
		}
		e.putImageData(r, 0, 0);
	} catch (e) {
		console.warn("[CompressProEngine] Micro-sharpen skipped:", e);
	}
}
function Gt(e, t, n) {
	try {
		let r = Math.min(n, 800), i = Math.min(t, 800), a = e.getImageData(0, 0, i, r).data, o = 0;
		for (let e = 20; e < r - 20; e += 15) {
			let t = e * i * 4, n = a[t] < 110;
			for (let e = 20; e < i - 20; e += 4) {
				let r = a[t + e * 4] < 110;
				r !== n && (o++, n = r);
			}
		}
		return o > 180;
	} catch {
		return !1;
	}
}
function Kt(e, t) {
	let n = document.createElement("canvas");
	n.width = Math.max(1, Math.round(e.width * t)), n.height = Math.max(1, Math.round(e.height * t));
	let r = n.getContext("2d");
	return r.imageSmoothingEnabled = !0, r.imageSmoothingQuality = "high", r.drawImage(e, 0, 0, n.width, n.height), n;
}
async function qt(e) {
	try {
		if (typeof createImageBitmap == "function") return await createImageBitmap(e);
	} catch (e) {
		console.warn("[CompressProEngine] createImageBitmap fallback to Image():", e);
	}
	return new Promise((t, n) => {
		let r = new Image(), i = URL.createObjectURL(e);
		r.onload = () => {
			URL.revokeObjectURL(i), t(r);
		}, r.onerror = () => {
			URL.revokeObjectURL(i), n(/* @__PURE__ */ Error("Failed to load image into bitmap"));
		}, r.src = i;
	});
}
function Jt(e, t = 150) {
	let n = document.createElement("canvas"), r = (t || 150) / 72, i = e.naturalWidth || e.width, a = e.naturalHeight || e.height, o = i > a, s = Math.round(o ? 841.89 * r : 595.28 * r), c = Math.round(o ? 595.28 * r : 841.89 * r);
	n.width = s, n.height = c;
	let l = n.getContext("2d");
	l.fillStyle = "#FFFFFF", l.fillRect(0, 0, s, c);
	let u = 841.89 / 595.28, d = o ? i / a : a / i, f = Math.abs(d - u) / u, p = i < 320 && a < 320, m, h, g, _;
	if (p) m = i, h = a, g = Math.round((s - m) / 2), _ = Math.round((c - h) / 2);
	else if (f < .04) m = s, h = c, g = 0, _ = 0;
	else if (f < .08) {
		let e = Math.min(s / i, c / a);
		m = Math.round(i * e), h = Math.round(a * e), g = Math.round((s - m) / 2), _ = Math.round((c - h) / 2);
	} else {
		let e = Math.min(s / i, c / a);
		m = Math.round(i * e), h = Math.round(a * e), g = Math.round((s - m) / 2), _ = Math.round((c - h) / 2);
	}
	return l.imageSmoothingEnabled = !0, l.imageSmoothingQuality = "high", l.drawImage(e, g, _, m, h), n;
}
function Yt(e) {
	try {
		let t = "", n = 65536;
		for (let r = 0; r < e.length; r += n) t += String.fromCharCode.apply(null, e.subarray(r, r + n));
		let r = t.replace(/\/Metadata\s+\d+\s+\d+\s+R/g, "");
		if (r = r.replace(/\/PieceInfo\s*<<[\s\S]*?>>/g, ""), r = r.replace(/\/Thumb\s+\d+\s+\d+\s+R/g, ""), r.length < t.length) {
			let e = new Uint8Array(r.length);
			for (let t = 0; t < r.length; t++) e[t] = r.charCodeAt(t) & 255;
			return e;
		}
		return e;
	} catch {
		return e;
	}
}
function Xt(e) {
	if (!e || e.length < 8) return e;
	let t = -1, n = Math.min(e.length - 5, 2048);
	for (let r = 0; r < n; r++) if (e[r] === 37 && e[r + 1] === 80 && e[r + 2] === 68 && e[r + 3] === 70) {
		t = r;
		break;
	}
	return t > 0 ? e.slice(t) : e;
}
async function Zt(e, t = .82) {
	return new Promise((n) => {
		e.toBlob((e) => {
			e ? e.arrayBuffer().then((e) => n(new Uint8Array(e))) : n(/* @__PURE__ */ new Uint8Array());
		}, "image/jpeg", t);
	});
}
async function Qt({ canvases: e, targetKb: t, hasQr: n = !1, rotation: r = 0 }) {
	let i = t * 1024, a = e.length || 1, o = .28, s = .94, c = null, l = null;
	n && (o = Math.max(o, .45));
	let u = i * .94;
	i * .99;
	let d = e.length > 0 && e[0].width > e[0].height ? "landscape" : "portrait";
	for (let t = 1; t <= 4; t++) {
		let t = (o + s) / 2, n = [];
		for (let r of e) {
			let e = await Zt(r, t);
			n.push(e);
		}
		let a = Ot(n, d, r, { margin: 0 }), f = a.size;
		if (!c || f <= i || f < c.size && c.size > i) {
			c = a;
			let e = await a.arrayBuffer();
			l = new Uint8Array(e);
		}
		if (f >= u && f <= i) break;
		f > i ? s = t : o = t;
	}
	if (c && c.size > i && a >= 1) {
		let t = n ? [.35, .28] : [
			.2,
			.14,
			.1
		];
		for (let n of t) {
			let t = [];
			for (let r of e) {
				let e = await Zt(r, n);
				t.push(e);
			}
			let a = Ot(t, d, r, { margin: 0 });
			if (a.size < c.size) {
				c = a;
				let e = await a.arrayBuffer();
				l = new Uint8Array(e);
			}
			if (a.size <= i) break;
		}
		if (c.size > i) for (let t of [
			.8,
			.65,
			.5
		]) {
			let n = e.map((e) => Kt(e, t)), a = [];
			for (let e of n) {
				let t = await Zt(e, .55);
				a.push(t);
			}
			let o = Ot(a, d, r, { margin: 0 });
			if (o.size < c.size) {
				c = o;
				let e = await o.arrayBuffer();
				l = new Uint8Array(e);
			}
			if (o.size <= i) break;
		}
	}
	let f = !1, p = 0;
	return c && c.size > i && (f = !0, p = Math.round(c.size / 1024)), {
		blob: c,
		finalBytes: l,
		size: c ? c.size : 0,
		isAtFloor: f,
		floorKb: p
	};
}
async function $t(e, t = 300) {
	if (!e || !e.bytes || !e.bytes.length) return {
		success: !1,
		error: "Empty file buffer"
	};
	let n = /\.(jpe?g|png|webp)$/i.test(e.name), r = t * 1024;
	if (Ut(e.size, t)) {
		if (n) {
			let t = Jt(await qt(new Blob([e.bytes.slice()], { type: e.name.match(/\.png$/i) ? "image/png" : "image/jpeg" })), 150), n = await Zt(t, .94), r = t.width > t.height, i = Ot([n], r ? "landscape" : "portrait", e.rotation || 0, { margin: 0 }), a = await i.arrayBuffer(), o = new Uint8Array(a), s = Ht(e.name.replace(/\.[^/.]+$/, "") + ".pdf", o.length);
			return {
				success: !0,
				finalBytes: o,
				finalBlob: i,
				finalSize: o.length,
				outName: s,
				isAtFloor: !1,
				floorKb: 0,
				skippedSmaller: !0
			};
		}
		{
			let t = Ht(e.name, e.size), n = new Blob([e.bytes.slice()], { type: "application/pdf" });
			return {
				success: !0,
				finalBytes: e.bytes.slice(),
				finalBlob: n,
				finalSize: e.size,
				outName: t,
				isAtFloor: !1,
				floorKb: 0,
				skippedSmaller: !0
			};
		}
	}
	let i = e.bytes.slice();
	if (!n && (i = Xt(i), i = Yt(i), i.length <= r)) {
		let t = Ht(e.name, i.length), n = new Blob([i], { type: "application/pdf" });
		return {
			success: !0,
			finalBytes: i,
			finalBlob: n,
			finalSize: i.length,
			outName: t,
			isAtFloor: !1,
			floorKb: 0,
			skippedSmaller: !1
		};
	}
	let a = [], o = !1;
	if (n) {
		let t = Jt(await qt(new Blob([i], { type: e.name.match(/\.png$/i) ? "image/png" : "image/jpeg" })), 150), n = t.getContext("2d");
		o = Gt(n, t.width, t.height), Wt(n, t.width, t.height), a.push(t);
	} else if (window.pdfjsLib) {
		let t = await window.pdfjsLib.getDocument({ data: i.slice() }).promise, n = t.numPages;
		for (let r = 1; r <= n; r++) {
			let n = await t.getPage(r), i = n.getViewport({
				scale: 150 / 72,
				rotation: e.rotation || 0
			}), s = document.createElement("canvas");
			s.width = Math.floor(i.width), s.height = Math.floor(i.height);
			let c = s.getContext("2d");
			await n.render({
				canvasContext: c,
				viewport: i
			}).promise, o ||= Gt(c, s.width, s.height), Wt(c, s.width, s.height), a.push(s);
		}
	}
	let s = await Qt({
		canvases: a,
		targetKb: t,
		hasQr: o,
		rotation: e.rotation || 0
	}), c = Ht(e.name.replace(/\.[^/.]+$/, "") + ".pdf", s.size);
	return {
		success: !0,
		finalBytes: s.finalBytes,
		finalBlob: s.blob,
		finalSize: s.size,
		outName: c,
		isAtFloor: s.isAtFloor,
		floorKb: s.floorKb,
		skippedSmaller: !1
	};
}
async function en(e, t, n, r) {
	let i = [], a = Math.min(3, Math.max(2, (navigator.hardwareConcurrency || 4) - 1)), o = [...e], s = Array(a).fill(null).map(async () => {
		for (; o.length > 0;) {
			let e = o.shift();
			if (!e) break;
			try {
				n && n(e.id, 25);
				let a = await $t(e, t);
				n && n(e.id, 100), i.push({
					file: e,
					res: a
				}), r && await r(e, a);
			} catch (t) {
				console.error("[CompressProEngine] File failed:", e.name, t);
				let n = {
					success: !1,
					error: t.message
				};
				i.push({
					file: e,
					res: n
				}), r && await r(e, n);
			}
		}
	});
	return await Promise.all(s), i;
}
// tools/pdf_studio/pdf_studio_ui.js
var tn = class {
	constructor() {
		this.activeTool = "compress_pdf", this.files = [], this.activeFolderPath = "", this.activeFolderName = "", this.targetKb = 300, this.jpgDpi = 150, this.splitPageRange = "", this.isProcessing = !1, this.lastOutputFolder = "", this.sortDesc = !0, this.draggedIndex = null, this.isDraggingCard = !1, this.cardDragMoved = !1, this.targetSizeMode = "kb", this.completionSummary = null, this.mergeOutputFilename = "Merged Document.pdf", this.isCustomMergeFilenameEdited = !1, this.mergeAutoCompress = !1, this.mergeTargetKb = 500, this.modalFileIdx = -1, this.modalPage = 1, this.modalTotalPages = 1, this.modalZoom = "fit", this.modalRotation = 0, this.modalPdfDoc = null, this.renderTask = null;
	}
	init() {
		this._bindRibbonTools(), this._bindActions(), this._bindDropzone(), this._bindGridDragReorder(), this._bindTargetSizeControls(), this._bindMergeControls(), this._bindBentoDropdowns(), this._bindModalControls(), this._bindHotkeys(), this.setTool("compress_pdf"), this.renderQueue(), console.info("[DocMitra PDF Studio] Zero-Port Native UI Manager initialized.");
	}
	_bindRibbonTools() {
		document.querySelectorAll("#view-pdf-studio .tool-ribbon-btn").forEach((e) => {
			e.addEventListener("click", (t) => {
				t.preventDefault();
				let n = e.getAttribute("data-tool") || "compress_pdf";
				this.setTool(n, e);
			});
		});
	}
	setTool(e, t = null) {
		this.activeTool = e, document.querySelectorAll("#view-pdf-studio .tool-ribbon-btn").forEach((e) => {
			e.classList.remove("bg-primary-container", "text-on-primary", "font-semibold", "shadow-sm"), e.classList.add("text-on-surface-variant", "hover:bg-surface-container-low", "hover:text-on-surface");
			let t = e.querySelector(".active-tool-badge");
			t && t.remove();
		});
		let n = t || document.querySelector(`#view-pdf-studio .tool-ribbon-btn[data-tool="${e}"]`);
		if (n && (n.classList.remove("text-on-surface-variant", "hover:bg-surface-container-low", "hover:text-on-surface"), n.classList.add("bg-primary-container", "text-on-primary", "font-semibold", "shadow-sm"), !n.querySelector(".active-tool-badge"))) {
			let e = document.createElement("span");
			e.className = "active-tool-badge bg-primary/60 text-on-primary text-[10px] font-mono-code px-1.5 py-0.5 rounded font-bold uppercase tracking-tight", e.textContent = "Active", n.appendChild(e);
		}
		let i = document.getElementById("compressTargetControlBar"), a = document.getElementById("mergeControlBar"), o = document.getElementById("bentoJpgDpiWrapper"), s = document.getElementById("splitRangeWrapper"), c = document.getElementById("chipCompressOutputEstimate"), l = document.getElementById("chipMergeDossierSummary"), u = document.getElementById("chipCurrentTotalSize");
		i && i.classList.toggle("hidden", e !== "compress_pdf"), a && a.classList.toggle("hidden", e !== "merge_pdf"), o && o.classList.toggle("hidden", e !== "pdf_to_jpg"), s && s.classList.toggle("hidden", e !== "split_pdf"), c && c.classList.toggle("hidden", e !== "compress_pdf"), l && l.classList.toggle("hidden", e !== "merge_pdf"), u && u.classList.toggle("hidden", e === "merge_pdf");
		let d = Ft(e), f = document.getElementById("sidebarOutputSubfolderText");
		f && (f.textContent = d);
		let p = document.getElementById("footerSubfolderOutputText");
		p && (p.textContent = `${d}/`), this._updateProcessButtonLabel(), this.updateStats(), this.renderQueue(), r.show("Tool Selected", this._getToolDisplayName(e), "info");
	}
	_getToolDisplayName(e) {
		switch (e) {
			case "compress_pdf": return "Compress PDF";
			case "merge_pdf": return "Merge PDF";
			case "split_pdf": return "Split PDF";
			case "pdf_to_jpg": return "PDF to JPG";
			case "jpg_to_pdf": return "JPG to PDF";
			case "rotate_pdf": return "Rotate PDF";
			case "clean_pdf": return "Clean & Enhance";
			default: return "Compress PDF";
		}
	}
	_updateProcessButtonLabel() {
		let e = document.getElementById("startCompressBtn");
		if (!e) return;
		let t = e.querySelector("span:nth-of-type(2)") || e.querySelector("span:last-of-type");
		t && (t.textContent = this.activeTool === "merge_pdf" && this.mergeAutoCompress ? "Merge & Compress" : this._getToolDisplayName(this.activeTool));
	}
	generateSmartMergeFilename(e = []) {
		if (!e || e.length === 0) return "Merged Document.pdf";
		let t = (e) => {
			if (!e) return "";
			let t = e.replace(/\.[a-zA-Z0-9]+$/i, "");
			return t = t.replace(/[_\-]+/g, " "), t = t.replace(/[\s\-_]*\b\d+\b$/g, ""), t.trim();
		}, n = t(e[0]?.name || ""), r = t(e[1]?.name || "");
		if (!n && !r) return "Merged Document.pdf";
		if (n && !r) return `${n.split(/\s+/).filter(Boolean).map((e) => e.charAt(0).toUpperCase() + e.slice(1)).join(" ")} Merged Document.pdf`.replace(/\s+/g, " ").trim();
		let i = n.split(/\s+/).filter(Boolean), a = r.split(/\s+/).filter(Boolean), o = [], s = /* @__PURE__ */ new Set();
		for (let e of [...i, ...a]) {
			let t = e.toLowerCase();
			if (!s.has(t)) {
				s.add(t);
				let n = e.charAt(0).toUpperCase() + e.slice(1);
				o.push(n);
			}
		}
		let c = o.join(" ").trim();
		return c ? `${c} Merged Document.pdf` : "Merged Document.pdf";
	}
	updateSmartMergeFilename() {
		if (this.activeTool !== "merge_pdf" || this.isCustomMergeFilenameEdited) return;
		this.mergeOutputFilename = this.generateSmartMergeFilename(this.files);
		let e = document.getElementById("inputMergeOutputFilename");
		e && (e.value = this.mergeOutputFilename);
	}
	reorderFile(e, t) {
		if (e == null || t == null || e < 0 || e >= this.files.length || (t = Math.max(0, Math.min(t, this.files.length - 1)), e === t)) return;
		let [n] = this.files.splice(e, 1);
		n && (this.files.splice(t, 0, n), this.updateSmartMergeFilename(), this.renderQueue(), r.show("Document Reordered", `Moved "${n.name}" to position #${t + 1}.`, "info"));
	}
	_bindTargetSizeControls() {
		let e = document.getElementById("targetRadioGroup"), t = document.querySelectorAll("#compressTargetControlBar .target-radio-pill"), n = document.getElementById("sliderTargetKb"), i = document.getElementById("inputManualTargetKb"), a = document.getElementById("inputManualTargetMb"), o = document.getElementById("wrapManualKb"), s = document.getElementById("wrapManualMb"), c = document.getElementById("radioModeKb"), l = document.getElementById("radioModeMb"), u = document.getElementById("lblModeKb"), d = document.getElementById("lblModeMb"), f = document.getElementById("overlayLockKb"), p = document.getElementById("overlayLockMb"), m = document.getElementById("badgeUnitKb"), h = document.getElementById("badgeUnitMb"), g = (e) => {
			let n = [
				100,
				200,
				300,
				400,
				500
			].includes(e);
			t.forEach((t) => {
				let r = parseInt(t.getAttribute("data-kb"), 10);
				this.targetSizeMode === "kb" && n && r === e ? (t.className = "target-radio-pill relative px-3 py-0.5 text-xs font-extrabold text-white bg-blue-600 rounded-md shadow-md ring-2 ring-blue-500/50 flex items-center gap-1.5 transition cursor-pointer", t.innerHTML = `
            <span class="relative flex h-1.5 w-1.5">
              <span class="animate-beacon-ping absolute inline-flex h-full w-full rounded-full bg-sky-300 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
            </span>
            <span class="tracking-wide">${r} KB</span>
          `) : (t.className = "target-radio-pill px-2.5 py-0.5 text-xs font-medium text-slate-600 rounded-md hover:bg-white hover:text-slate-900 transition cursor-pointer", t.textContent = `${r} KB`);
			});
		}, _ = (r) => {
			this.targetSizeMode = r, r === "kb" ? (c && (c.checked = !0), l && (l.checked = !1), u && (u.className = "flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white text-blue-700 ring-2 ring-blue-500/40 shadow-xs cursor-pointer transition-all", u.querySelector(".mode-pulse-dot")?.classList.remove("hidden")), d && (d.className = "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-slate-500 hover:text-slate-800 cursor-pointer transition-all", d.querySelector(".mode-pulse-dot")?.classList.add("hidden")), f && f.classList.add("hidden"), o && (o.className = "group flex items-center h-8 bg-white border-2 border-blue-500 rounded-lg px-2 shadow-xs transition-all cursor-pointer", o.title = "KB Mode Active"), i && (i.disabled = !1, i.className = "w-14 text-center font-mono text-xs font-black text-slate-900 bg-transparent border-none focus:outline-none p-0 cursor-text"), m && (m.className = "px-1.5 py-0.5 bg-blue-100 text-blue-800 font-mono text-[10px] font-bold rounded ml-1"), e && e.classList.remove("opacity-40", "pointer-events-none"), n && (n.disabled = !1, n.classList.remove("opacity-40", "cursor-not-allowed")), p && p.classList.remove("hidden"), s && (s.className = "group flex items-center h-8 bg-white border border-slate-300 rounded-lg px-2 shadow-xs transition-all cursor-pointer", s.title = "Click to unlock MB Mode (up to 100 MB)"), a && (a.disabled = !0, a.className = "w-14 text-center font-mono text-xs font-black text-slate-900 bg-transparent border-none focus:outline-none p-0 cursor-not-allowed"), h && (h.className = "px-1.5 py-0.5 bg-slate-200 text-slate-600 font-mono text-[10px] font-bold rounded ml-1"), g(this.targetKb)) : (c && (c.checked = !1), l && (l.checked = !0), d && (d.className = "flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white text-indigo-700 ring-2 ring-indigo-500/40 shadow-xs cursor-pointer transition-all", d.querySelector(".mode-pulse-dot")?.classList.remove("hidden")), u && (u.className = "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-slate-500 hover:text-slate-800 cursor-pointer transition-all", u.querySelector(".mode-pulse-dot")?.classList.add("hidden")), f && f.classList.remove("hidden"), o && (o.className = "group flex items-center h-8 bg-white border border-slate-300 rounded-lg px-2 shadow-xs transition-all cursor-pointer", o.title = "Click to switch back to KB Mode"), i && (i.disabled = !0, i.className = "w-14 text-center font-mono text-xs font-black text-slate-900 bg-transparent border-none focus:outline-none p-0 cursor-not-allowed"), m && (m.className = "px-1.5 py-0.5 bg-slate-200 text-slate-600 font-mono text-[10px] font-bold rounded ml-1"), e && e.classList.add("opacity-40"), n && (n.disabled = !0, n.classList.add("opacity-40", "cursor-not-allowed")), p && p.classList.add("hidden"), s && (s.className = "group flex items-center h-8 bg-white border-2 border-indigo-500 ring-2 ring-indigo-100 rounded-lg px-2 shadow-xs transition-all cursor-pointer", s.title = "MB Mode Active"), a && (a.disabled = !1, a.className = "w-14 text-center font-mono text-xs font-black text-slate-900 bg-transparent border-none focus:outline-none p-0 cursor-text", a.focus()), h && (h.className = "px-1.5 py-0.5 bg-indigo-100 text-indigo-700 font-mono text-[10px] font-bold rounded ml-1"), t.forEach((e) => {
				let t = parseInt(e.getAttribute("data-kb"), 10);
				e.className = "target-radio-pill px-2.5 py-0.5 text-xs font-medium text-slate-400 rounded-md transition cursor-pointer hover:bg-slate-200", e.textContent = `${t} KB`;
			}));
		}, v = (e, t) => {
			let r = parseInt(e, 10);
			if ((isNaN(r) || r <= 0) && (r = 300), r > 102400 && (r = 102400), this.targetKb = r, n) {
				t !== "slider" && (n.value = Math.min(Math.max(r, 50), 1e3));
				let e = (Math.min(Math.max(r, 50), 1e3) - 50) / 950 * 100;
				n.style.setProperty("--slider-pct", `${e}%`), n.style.background = `linear-gradient(to right, #2563eb 0%, #2563eb ${e}%, #cbd5e1 ${e}%, #cbd5e1 100%)`;
			}
			t !== "inputKb" && i && (i.value = r), g(r), this.updateStats(), this.updateCardsProjectedSize();
		}, y = (e) => {
			let t = parseFloat(e);
			(isNaN(t) || t <= 0) && (t = 1), t > 100 && (t = 100), this.targetKb = Math.round(t * 1024), this.updateStats(), this.updateCardsProjectedSize();
		};
		t.forEach((e) => {
			e.addEventListener("click", (t) => {
				t.preventDefault(), this.targetSizeMode !== "kb" && _("kb");
				let n = parseInt(e.getAttribute("data-kb"), 10);
				v(n, "radio"), r.show("Target Size", `Target set to < ${n} KB`, "info");
			});
		}), n && (n.addEventListener("mousedown", () => {
			this.targetSizeMode !== "kb" && _("kb");
		}), n.addEventListener("input", (e) => {
			this.targetSizeMode !== "kb" && _("kb");
			let t = parseInt(e.target.value, 10);
			v(t, "slider");
		})), c && c.addEventListener("change", () => {
			c.checked && this.targetSizeMode !== "kb" && (_("kb"), r.show("KB Mode", "Switched to KB preset mode.", "info"));
		}), l && l.addEventListener("change", () => {
			if (l.checked && this.targetSizeMode !== "mb") {
				_("mb");
				let e = parseFloat(a?.value || .29);
				y(e), r.show("MB Mode Active", "KB controls locked. Direct MB sizing enabled.", "info");
			}
		}), f && f.addEventListener("click", (e) => {
			e.stopPropagation(), this.targetSizeMode !== "kb" && (_("kb"), i && i.focus(), r.show("KB Mode", "Switched to KB preset mode.", "info"));
		}), p && p.addEventListener("click", (e) => {
			if (e.stopPropagation(), this.targetSizeMode !== "mb") {
				_("mb");
				let e = parseFloat(a?.value || .29);
				y(e), r.show("MB Mode Active", "KB controls locked. Direct MB sizing enabled.", "info");
			}
		}), o && o.addEventListener("click", () => {
			this.targetSizeMode !== "kb" && (_("kb"), i && i.focus(), r.show("KB Mode", "Switched to KB preset mode.", "info"));
		}), i && (i.addEventListener("input", (e) => {
			this.targetSizeMode !== "kb" && _("kb");
			let t = parseInt(e.target.value, 10);
			!isNaN(t) && t > 0 && v(t, "inputKb");
		}), i.addEventListener("change", (e) => {
			let t = parseInt(e.target.value, 10);
			(isNaN(t) || t < 30) && (t = 30), v(t, "inputKb");
		})), s && s.addEventListener("click", () => {
			if (this.targetSizeMode !== "mb") {
				_("mb");
				let e = parseFloat(a?.value || .29);
				y(e), r.show("MB Mode Active", "KB controls locked. Direct MB sizing enabled.", "info");
			}
		}), a && (a.addEventListener("input", (e) => {
			let t = parseFloat(e.target.value);
			!isNaN(t) && t > 0 && y(t);
		}), a.addEventListener("change", (e) => {
			let t = parseFloat(e.target.value);
			(isNaN(t) || t < .01) && (t = .01), t > 100 && (t = 100), a.value = t, y(t);
		})), _("kb"), v(300, "init");
	}
	_bindActions() {
		let e = document.getElementById("btnBrowsePdfDir");
		e && e.addEventListener("click", () => this.handleBrowseFolder());
		let t = document.getElementById("btnAddPdfFiles");
		t && t.addEventListener("click", () => this.handleAddFiles());
		let n = document.getElementById("btnRotateAllPdf");
		n && n.addEventListener("click", () => this.handleRotateAll());
		let i = document.getElementById("btnClearPdfQueue");
		i && i.addEventListener("click", () => this.handleClearQueue());
		let a = document.getElementById("btnFilterOversizedPdf");
		a && a.addEventListener("click", () => this.handleFilterOversized());
		let o = document.getElementById("btnPdfScrollLeft"), s = document.getElementById("btnPdfScrollRight"), c = document.getElementById("pdfCardsGrid");
		o && c && o.addEventListener("click", () => {
			c.scrollBy({
				left: -300,
				behavior: "smooth"
			});
		}), s && c && s.addEventListener("click", () => {
			c.scrollBy({
				left: 300,
				behavior: "smooth"
			});
		});
		let l = document.getElementById("btnPdfSortSize");
		l && l.addEventListener("click", () => {
			this.sortDesc = !this.sortDesc, this.files.sort((e, t) => this.sortDesc ? t.size - e.size : e.size - t.size), l.textContent = this.sortDesc ? "Size (Desc)" : "Size (Asc)", this.renderQueue();
		});
		let u = document.getElementById("btnPdfSortDocket");
		u && u.addEventListener("click", () => {
			this.files.sort((e, t) => e.name.localeCompare(t.name, void 0, {
				numeric: !0,
				sensitivity: "base"
			})), this.renderQueue(), r.show("Queue Sorted", "Natural sorting (1-0, A-Z) applied.", "info");
		});
		let d = document.getElementById("inputSplitPageRange");
		d && d.addEventListener("input", (e) => {
			this.splitPageRange = e.target.value.trim();
		});
		let f = document.getElementById("startCompressBtn");
		f && f.addEventListener("click", () => this.handleStartProcess());
	}
	_bindGridDragReorder() {
		let e = document.getElementById("pdfCardsGridContainer");
		e && !e._hasGridDragBound && (e._hasGridDragBound = !0, e.addEventListener("dragover", (t) => {
			if (this.isDraggingCard && this.activeTool === "merge_pdf") {
				t.preventDefault(), t.dataTransfer.dropEffect = "move";
				let n = e.querySelector(".docket-card");
				if (n) {
					let e = n.getBoundingClientRect();
					t.clientX <= e.right && t.clientY <= e.bottom + 40 && n.classList.add("card-drag-over-left");
				}
			}
		}), e.addEventListener("drop", (t) => {
			if (this.isDraggingCard && this.activeTool === "merge_pdf" && this.draggedIndex !== null && !t.target.closest(".docket-card")) {
				t.preventDefault(), t.stopPropagation();
				let n = this.draggedIndex;
				this.draggedIndex = null, (document.querySelector(".pdf-studio-scope") || document.getElementById("view-pdf-studio"))?.classList.remove("is-card-drag-active"), document.querySelectorAll(".card-drag-over, .card-drag-over-left, .card-drag-over-right").forEach((e) => {
					e.classList.remove("card-drag-over", "card-drag-over-left", "card-drag-over-right");
				});
				let r = e.querySelector(".docket-card");
				if (r) {
					let i = r.getBoundingClientRect();
					if (t.clientX <= i.right && t.clientY <= i.bottom + 40) {
						this.reorderFile(n, 0);
						return;
					}
					let a = Array.from(e.querySelectorAll(".docket-card")), o = 0;
					for (let e = 0; e < a.length; e++) {
						let n = a[e].getBoundingClientRect();
						(t.clientY > n.bottom || t.clientY >= n.top && t.clientX > n.left + n.width / 2) && (o = e + 1);
					}
					this.reorderFile(n, Math.min(o, this.files.length));
				} else this.reorderFile(n, 0);
			}
		}));
	}
	_bindBentoDropdowns() {
		let e = document.getElementById("btnBentoJpgDpi"), t = document.getElementById("menuBentoJpgDpi"), n = document.getElementById("labelJpgDpi");
		e && t && (e.addEventListener("click", (e) => {
			e.stopPropagation(), t.classList.toggle("hidden");
		}), t.querySelectorAll("button[data-dpi]").forEach((e) => {
			e.addEventListener("click", (i) => {
				i.stopPropagation();
				let a = parseInt(e.getAttribute("data-dpi"), 10) || 150;
				this.jpgDpi = a, n && (n.textContent = `${a} DPI ${a === 150 ? "(Fast)" : a === 300 ? "(High Quality)" : "(Web)"}`), t.classList.add("hidden"), this._updateProcessButtonLabel(), r.show("DPI Updated", `PDF to JPG resolution set to ${a} DPI`, "info");
			});
		})), document.addEventListener("click", () => {
			t && !t.classList.contains("hidden") && t.classList.add("hidden");
		});
	}
	_bindMergeControls() {
		let e = document.getElementById("inputMergeOutputFilename"), t = document.getElementById("btnResetMergeFilename"), n = document.getElementById("chkMergeAutoCompress"), i = document.getElementById("mergeTargetSizeSelector"), a = document.getElementById("inputMergeCustomKb"), o = document.querySelectorAll(".merge-preset-btn");
		e && (e.addEventListener("input", (e) => {
			let t = e.target.value;
			t = t.replace(/[\\/:*?"<>|]/g, ""), t = t.replace(/_/g, " "), e.target.value = t, this.isCustomMergeFilenameEdited = !0, this.mergeOutputFilename = t.trim() || "Merged Document.pdf";
		}), e.addEventListener("blur", (e) => {
			let t = e.target.value.trim();
			t ? (t = t.replace(/_/g, " "), t.toLowerCase().endsWith(".pdf") || (t = `${t}.pdf`), e.target.value = t, this.mergeOutputFilename = t) : (this.isCustomMergeFilenameEdited = !1, this.updateSmartMergeFilename());
		})), t && t.addEventListener("click", () => {
			this.isCustomMergeFilenameEdited = !1, this.updateSmartMergeFilename(), r.show("Smart Filename Reset", this.mergeOutputFilename, "info");
		}), n && n.addEventListener("change", (e) => {
			if (this.mergeAutoCompress = e.target.checked, i && i.classList.toggle("hidden", !this.mergeAutoCompress), this._updateProcessButtonLabel(), this.mergeAutoCompress) {
				let e = this.mergeTargetKb >= 1024 ? (this.mergeTargetKb / 1024).toFixed(1) + " MB" : this.mergeTargetKb + " KB";
				r.show("Auto-Compress ON", `Target: ${e}`, "info");
			} else r.show("Auto-Compress OFF", "Output will be uncompressed merged PDF.", "info");
		}), o && o.length && o.forEach((e) => {
			e.addEventListener("click", () => {
				let t = parseInt(e.dataset.kb, 10);
				if (!t) return;
				this.mergeTargetKb = t, o.forEach((e) => {
					e.classList.remove("bg-emerald-600", "text-white", "border-emerald-500"), e.classList.add("bg-slate-100", "text-slate-700", "border-slate-200");
				}), e.classList.add("bg-emerald-600", "text-white", "border-emerald-500"), e.classList.remove("bg-slate-100", "text-slate-700", "border-slate-200"), a && (a.value = "");
				let n = t >= 1024 ? (t / 1024).toFixed(1) + " MB" : t + " KB";
				r.show("Target Size", n, "info");
			});
		}), a && a.addEventListener("input", (e) => {
			let t = parseInt(e.target.value, 10);
			t && t >= 50 && t <= 5e4 && (this.mergeTargetKb = t, o.forEach((e) => {
				e.classList.remove("bg-emerald-600", "text-white", "border-emerald-500"), e.classList.add("bg-slate-100", "text-slate-700", "border-slate-200");
			}));
		});
	}
	_bindDropzone() {
		let e = document.getElementById("view-pdf-studio");
		e && (e.addEventListener("dragover", (e) => {
			e.preventDefault(), e.stopPropagation();
		}), e.addEventListener("drop", async (e) => {
			if (e.preventDefault(), e.stopPropagation(), this.isDraggingCard) return;
			let t = Array.from(e.dataTransfer?.files || []), n = this.activeTool === "compress_pdf" || this.activeTool === "merge_pdf", i = this.activeTool === "jpg_to_pdf", a = n || i ? i ? /\.(jpe?g|png)$/i : /\.(pdf|jpe?g|png)$/i : /\.pdf$/i, o = t.filter((e) => a.test(e.name)), s = t.filter((e) => !a.test(e.name));
			s.length > 0 && r.show("Unsupported File Skipped", `Skipped ${s.length} unsupported file(s). Only PDF, JPG, and PNG are allowed.`, "warning"), o.length === 0 ? s.length === 0 && r.show("No Files Dropped", n ? "Please drop PDF, JPG, or PNG files." : "Please drop valid documents.", "warning") : await this.loadDroppedFiles(o);
		}));
	}
	_bindHotkeys() {
		window.addEventListener("keydown", (e) => {
			let t = document.getElementById("view-pdf-studio");
			if (!t || t.classList.contains("hidden")) return;
			let n = document.getElementById("modalPdfStudioPreview");
			if (n && !n.classList.contains("hidden")) {
				if (e.key === "Escape") {
					e.preventDefault(), this.closePreviewModal();
					return;
				}
				if (e.key === "PageUp" || e.key === "ArrowLeft") {
					e.preventDefault(), this.modalPrevPage();
					return;
				}
				if (e.key === "PageDown" || e.key === "ArrowRight") {
					e.preventDefault(), this.modalNextPage();
					return;
				}
				if (e.key === "r" || e.key === "R") {
					e.preventDefault(), this.modalRotate(90);
					return;
				}
				if (e.ctrlKey && (e.key === "+" || e.key === "=")) {
					e.preventDefault(), this.modalZoomIn();
					return;
				}
				if (e.ctrlKey && e.key === "-") {
					e.preventDefault(), this.modalZoomOut();
					return;
				}
				if (e.ctrlKey && e.key === "0") {
					e.preventDefault(), this.modalZoomFit();
					return;
				}
			} else e.key === "F2" ? (e.preventDefault(), this.handleAddFiles()) : e.key === "F8" ? (e.preventDefault(), this.handleStartProcess()) : e.altKey && (e.key === "m" || e.key === "M") ? (e.preventDefault(), this.setTool("merge_pdf")) : e.altKey && (e.key === "s" || e.key === "S") ? (e.preventDefault(), this.setTool("split_pdf")) : e.altKey && (e.key === "j" || e.key === "J") ? (e.preventDefault(), this.setTool("pdf_to_jpg")) : e.altKey && (e.key === "p" || e.key === "P") ? (e.preventDefault(), this.setTool("jpg_to_pdf")) : e.altKey && (e.key === "r" || e.key === "R") ? (e.preventDefault(), this.setTool("rotate_pdf")) : e.key === "Escape" && this.handleClearQueue();
		});
	}
	async handleBrowseFolder() {
		r.show("Opening Folder Picker", "Navigating Windows Explorer...", "info");
		try {
			let e = await d();
			if (!e.success) {
				e.cancelled || r.show("Folder Select Error", e.error || "Failed to select folder", "error");
				return;
			}
			this.activeFolderPath = e.path || "", this.activeFolderName = e.name || (e.path ? e.path.split(/[\/\\]/).pop() : "Selected Folder");
			let t = document.getElementById("displayPdfFolderName");
			t && (t.textContent = this.activeFolderName, t.title = this.activeFolderPath);
			let n = this.activeTool === "compress_pdf", i = this.activeTool === "jpg_to_pdf", a = (e.files || []).filter((e) => n ? /\.(pdf|jpe?g|png|webp)$/i.test(e.name) : i ? /\.(jpe?g|png|webp)$/i.test(e.name) : /\.pdf$/i.test(e.name));
			if (a.length === 0) {
				r.show("No Files Found", "Folder contains 0 matching documents.", "warning");
				return;
			}
			await this.loadNativeFiles(a), r.show("Files Loaded", `${a.length} files added from ${this.activeFolderName}.`, "success");
		} catch (e) {
			r.show("Folder Error", e.message, "error");
		}
	}
	async handleAddFiles() {
		try {
			let e = this.activeTool === "compress_pdf" || this.activeTool === "merge_pdf", t = this.activeTool === "jpg_to_pdf", n = await f(e ? "Documents & Images (*.pdf;*.jpg;*.jpeg;*.png)|*.pdf;*.jpg;*.jpeg;*.png" : t ? "Images (*.jpg;*.jpeg;*.png)|*.jpg;*.jpeg;*.png" : "PDF Documents (*.pdf)|*.pdf", e ? "Select Documents (PDF, JPG, PNG) - DocMitra" : t ? "Select Images for PDF - DocMitra" : "Select PDF Files - DocMitra");
			if (n && n.success && n.files && n.files.length) {
				if (n.files[0].path) {
					let e = n.files[0].path.replace(/\\/g, "/").split("/");
					e.pop(), this.activeFolderPath = e.join("/"), this.activeFolderName = e.pop() || "Selected Folder";
					let t = document.getElementById("displayPdfFolderName");
					t && (t.textContent = this.activeFolderName, t.title = this.activeFolderPath);
				}
				this.completionSummary = null, await this.loadNativeFiles(n.files), r.show("Files Added", `${n.files.length} files added to execution queue.`, "success");
				return;
			}
		} catch (e) {
			console.warn("Native select files fallback:", e);
		}
		let e = document.createElement("input");
		e.type = "file", e.accept = this.activeTool === "compress_pdf" || this.activeTool === "merge_pdf" || this.activeTool === "jpg_to_pdf" ? ".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf" : ".pdf,application/pdf", e.multiple = !0, e.style.display = "none", e.addEventListener("change", async (t) => {
			let n = Array.from(t.target.files || []), i = this.activeTool === "compress_pdf" || this.activeTool === "merge_pdf" || this.activeTool === "jpg_to_pdf" ? this.activeTool === "jpg_to_pdf" ? /\.(jpe?g|png)$/i : /\.(pdf|jpe?g|png)$/i : /\.pdf$/i, a = n.filter((e) => i.test(e.name)), o = n.filter((e) => !i.test(e.name));
			o.length > 0 && r.show("Unsupported File Skipped", `Skipped ${o.length} unsupported file(s). Only PDF, JPG, and PNG are allowed.`, "warning"), a.length > 0 && (this.completionSummary = null, await this.loadDroppedFiles(a)), document.body.removeChild(e);
		}), document.body.appendChild(e), e.click();
	}
	async loadNativeFiles(e) {
		let t = this.activeTool === "compress_pdf" || this.activeTool === "merge_pdf", n = this.activeTool === "jpg_to_pdf", i = t || n ? n ? /\.(jpe?g|png)$/i : /\.(pdf|jpe?g|png)$/i : /\.pdf$/i, a = e.filter((e) => i.test(e.name)), o = e.filter((e) => !i.test(e.name));
		if (o.length > 0 && r.show("Unsupported File Skipped", `Skipped ${o.length} unsupported file(s). Only PDF, JPG, and PNG are allowed.`, "warning"), a.length !== 0) {
			for (let e of a) try {
				let t = null;
				if (e.path) t = await _(e.path);
				else if (e.fileObj) {
					let n = await e.fileObj.arrayBuffer();
					t = new Uint8Array(n);
				}
				let n = e.path ? Math.max(e.path.lastIndexOf("/"), e.path.lastIndexOf("\\")) : -1, r = e.dir || (e.path && n !== -1 ? e.path.substring(0, n) : this.activeFolderPath);
				if (r) {
					this.activeFolderPath = r.replace(/\\/g, "/"), this.activeFolderName = this.activeFolderPath.split("/").pop() || "Folder";
					let e = document.getElementById("displayPdfFolderName");
					e && (e.textContent = this.activeFolderName, e.title = this.activeFolderPath);
				}
				this.files.push({
					id: `pdf_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
					name: e.name,
					path: e.path || e.name,
					dir: r,
					size: e.size || (t ? t.length : 0),
					bytes: t,
					pageCount: 1,
					rotation: 0,
					status: "ready"
				});
			} catch (t) {
				console.warn(`[PDF-STUDIO] Failed to read bytes for ${e.name} via Native IPC:`, t);
			}
			this.updateSmartMergeFilename(), this.updateStats(), this.renderQueue();
		}
	}
	async loadDroppedFiles(e) {
		this.completionSummary = null;
		for (let t of e) {
			let e = await t.arrayBuffer(), n = new Uint8Array(e);
			this.files.push({
				id: `pdf_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
				name: t.name,
				path: t.name,
				dir: this.activeFolderPath || "",
				size: t.size,
				bytes: n,
				pageCount: 1,
				rotation: 0,
				status: "ready"
			});
		}
		this.updateSmartMergeFilename(), this.updateStats(), this.renderQueue(), r.show("Files Queued", `${e.length} files added to execution queue.`, "success");
	}
	updateStats() {
		let e = this.files.length, t = this.files.reduce((e, t) => e + (t.size || 0), 0), n = (t / 1048576).toFixed(2), r = this.files.reduce((e, t) => e + Math.min(t.size || 0, this.targetKb * 1024), 0), i = (r / 1048576).toFixed(2), a = t > 0 && t > r ? Math.max(0, Math.round((t - r) / t * 100)) : 0, o = document.getElementById("summaryPdfCount");
		o && (o.textContent = `${e} Docs`);
		let s = document.getElementById("summaryPdfTotalSize");
		s && (s.textContent = `${n} MB`);
		let c = document.getElementById("summaryPdfProjected");
		c && (c.textContent = `~${i} MB`);
		let l = document.getElementById("summaryPdfReductionBadge");
		l && (a > 0 ? (l.textContent = `↓ -${a}%`, l.classList.remove("hidden")) : l.classList.add("hidden"));
		let u = document.getElementById("summaryMergeDossierStats");
		u && (u.textContent = `${this.files.reduce((e, t) => e + (t.pageCount || 1), 0)} Pages • ${n} MB`);
		let d = document.getElementById("pdfQueueCount");
		d && (d.textContent = `${e} Files`);
		let f = document.getElementById("pdfQueueStats");
		f && (f.textContent = `Total: ${n} MB → Projected: ~${i} MB`), this._updateProcessButtonLabel();
	}
	renderQueue() {
		let e = document.getElementById("pdfCardsGrid");
		if (e) {
			for (; e.firstChild;) e.removeChild(e.firstChild);
			if (this.files.length === 0) {
				if (this.completionSummary) {
					e.className = "flex items-center justify-center min-h-[380px] w-full";
					let t = this.completionSummary, n = t.origTotalBytes >= 1048576 ? `${(t.origTotalBytes / 1048576).toFixed(2)} MB` : `${Math.round(t.origTotalBytes / 1024)} KB`, r = t.outTotalBytes >= 1048576 ? `${(t.outTotalBytes / 1048576).toFixed(2)} MB` : `${Math.round(t.outTotalBytes / 1024)} KB`, i = document.createElement("div");
					t.tool === "merge_pdf" ? (i.className = "col-span-full max-w-xl w-full mx-auto bg-white rounded-2xl border-2 border-blue-500/30 shadow-xl p-8 flex flex-col items-center text-center", i.innerHTML = `
            <div class="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mb-4 shadow-xs">
              <span class="material-symbols-outlined text-[36px]">layers</span>
            </div>
            <h3 class="text-xl font-bold text-slate-800 tracking-tight">Documents Merged Successfully!</h3>
            <p class="text-xs text-slate-500 mt-1 mb-6">Combined ${t.totalFiles} documents (${t.totalPages} pages) into a single master admission dossier.</p>

            <div class="grid grid-cols-3 gap-3 w-full mb-6">
              <div class="bg-slate-50 rounded-xl p-3 border border-slate-200/80 text-center">
                <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Total Files</div>
                <div class="text-base font-extrabold text-slate-800 mt-1 font-mono">${t.totalFiles} Files</div>
                <div class="text-[10px] text-blue-600 font-semibold mt-0.5">Sequential Order</div>
              </div>
              <div class="bg-slate-50 rounded-xl p-3 border border-slate-200/80 text-center">
                <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Total Pages</div>
                <div class="text-base font-extrabold text-slate-700 mt-1 font-mono">${t.totalPages} Pages</div>
                <div class="text-[10px] text-slate-400 font-medium mt-0.5">Combined</div>
              </div>
              <div class="bg-blue-50/60 rounded-xl p-3 border border-blue-200 text-center">
                <div class="text-[10px] font-bold text-blue-700 uppercase tracking-wider font-mono">Dossier Size</div>
                <div class="text-base font-extrabold text-blue-700 mt-1 font-mono">${r}</div>
                <div class="text-[10px] text-blue-600 font-bold mt-0.5">Optimized PDF</div>
              </div>
            </div>

            <div class="w-full bg-slate-100/90 rounded-lg px-3 py-2 border border-slate-200 flex items-center gap-2 mb-6 text-left">
              <span class="material-symbols-outlined text-blue-500 text-base flex-shrink-0">description</span>
              <div class="flex-1 min-w-0">
                <div class="text-[11px] font-mono font-bold text-slate-800 truncate" title="${t.dossierName}">${t.dossierName}</div>
                <div class="text-[10px] font-mono text-slate-500 truncate" title="${t.outFolderPath}">${t.outFolderPath}</div>
              </div>
            </div>

            ${t.wasAutoCompressed ? "\n            <div class=\"grid grid-cols-2 gap-3 w-full\">\n              <button id=\"btnResetBatchLink\" type=\"button\" class=\"h-10 w-full rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-600 font-bold text-xs border border-slate-200 hover:border-blue-300 flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer active:scale-98\">\n                <span class=\"material-symbols-outlined text-[17px] text-blue-500\">add_circle</span>\n                <span>Merge Another</span>\n              </button>\n              <button id=\"btnCenterOpenFolder\" type=\"button\" class=\"h-10 w-full rounded-lg bg-white hover:bg-blue-50/50 text-slate-700 hover:text-blue-700 font-bold text-xs border border-slate-200 hover:border-blue-300 flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer active:scale-98\">\n                <span class=\"material-symbols-outlined text-[17px] text-blue-600\">folder_open</span>\n                <span>Open Output Folder</span>\n              </button>\n            </div>\n            " : "\n            <div class=\"grid grid-cols-3 gap-2 w-full\">\n              <button id=\"btnResetBatchLink\" type=\"button\" class=\"h-10 w-full rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-600 font-bold text-xs border border-slate-200 hover:border-blue-300 flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-98\">\n                <span class=\"material-symbols-outlined text-[17px] text-blue-500\">add_circle</span>\n                <span>Merge Another</span>\n              </button>\n              <button id=\"btnCenterOpenFolder\" type=\"button\" class=\"h-10 w-full rounded-lg bg-white hover:bg-blue-50/50 text-slate-700 hover:text-blue-700 font-bold text-xs border border-slate-200 hover:border-blue-300 flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-98\">\n                <span class=\"material-symbols-outlined text-[17px] text-blue-600\">folder_open</span>\n                <span>Open Folder</span>\n              </button>\n              <button id=\"btnHandoffToCompress\" type=\"button\" class=\"h-10 w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs border border-emerald-500 flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-98\">\n                <span class=\"material-symbols-outlined text-[17px]\">compress</span>\n                <span>Compress This PDF →</span>\n              </button>\n            </div>\n            "}
          `) : (i.className = "col-span-full max-w-xl w-full mx-auto bg-white rounded-2xl border-2 border-emerald-500/30 shadow-xl p-8 flex flex-col items-center text-center", i.innerHTML = `
            <div class="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-4 shadow-xs">
              <span class="material-symbols-outlined text-[36px]">task_alt</span>
            </div>
            <h3 class="text-xl font-bold text-slate-800 tracking-tight">Batch Compression Complete!</h3>
            <p class="text-xs text-slate-500 mt-1 mb-6">All documents were optimized and saved directly into the source folder.</p>

            <div class="grid grid-cols-3 gap-3 w-full mb-6">
              <div class="bg-slate-50 rounded-xl p-3 border border-slate-200/80 text-center">
                <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Total Files</div>
                <div class="text-base font-extrabold text-slate-800 mt-1 font-mono">${t.totalFiles} Files</div>
                <div class="text-[10px] text-emerald-600 font-semibold mt-0.5">100% Succeeded</div>
              </div>
              <div class="bg-slate-50 rounded-xl p-3 border border-slate-200/80 text-center">
                <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Before Size</div>
                <div class="text-base font-extrabold text-slate-700 mt-1 font-mono">${n}</div>
                <div class="text-[10px] text-slate-400 font-medium mt-0.5">Original Total</div>
              </div>
              <div class="bg-emerald-50/60 rounded-xl p-3 border border-emerald-200 text-center">
                <div class="text-[10px] font-bold text-emerald-700 uppercase tracking-wider font-mono">Output Size</div>
                <div class="text-base font-extrabold text-emerald-700 mt-1 font-mono">${r}</div>
                <div class="text-[10px] text-emerald-700 font-bold mt-0.5">-${t.savedPct}% Saved</div>
              </div>
            </div>

            <div class="w-full bg-slate-100/90 rounded-lg px-3 py-2 border border-slate-200 flex items-center gap-2 mb-6 text-left">
              <span class="material-symbols-outlined text-slate-400 text-base flex-shrink-0">folder</span>
              <span class="text-[11px] font-mono text-slate-600 truncate flex-1" title="${t.outFolderPath}">${t.outFolderPath}</span>
            </div>

            <div class="grid grid-cols-2 gap-3 w-full">
              <button id="btnResetBatchLink" type="button" class="h-10 w-full rounded-lg bg-white hover:bg-rose-50/50 text-slate-700 hover:text-rose-600 font-bold text-xs border border-slate-200 hover:border-rose-300 flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer active:scale-98">
                <span class="material-symbols-outlined text-[17px] text-rose-500">delete_sweep</span>
                <span>Clear Queue</span>
              </button>
              <button id="btnCenterOpenFolder" type="button" class="h-10 w-full rounded-lg bg-white hover:bg-emerald-50/50 text-slate-700 hover:text-emerald-700 font-bold text-xs border border-slate-200 hover:border-emerald-300 flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer active:scale-98">
                <span class="material-symbols-outlined text-[17px] text-emerald-600">folder_open</span>
                <span>Open Output Folder</span>
              </button>
            </div>
          `), e.appendChild(i);
					let a = i.querySelector("#btnCenterOpenFolder");
					a && a.addEventListener("click", () => {
						b(t.outFolderPath);
					});
					let o = i.querySelector("#btnResetBatchLink");
					o && o.addEventListener("click", () => {
						this.handleClearQueue();
					});
					let s = i.querySelector("#btnHandoffToCompress");
					s && s.addEventListener("click", () => {
						this.handoffToCompress(t.dossierName, t.finalBytes, t.destPath, t.totalPages);
					});
					return;
				}
				e.className = "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 min-h-[300px]";
				let t = document.createElement("div");
				t.className = "col-span-full p-8 text-center bg-surface-container-lowest rounded-xl border border-surface-container-high/80 flex flex-col items-center gap-2";
				let n = document.createElement("span");
				n.className = "material-symbols-outlined text-[40px] text-primary opacity-60", n.textContent = this.activeTool === "jpg_to_pdf" ? "add_photo_alternate" : "picture_as_pdf", t.appendChild(n);
				let r = document.createElement("div");
				r.className = "font-headline-sm font-bold text-on-surface", r.textContent = "Drag & Drop Files", t.appendChild(r);
				let i = document.createElement("div");
				i.className = "text-body-sm text-secondary", i.textContent = "or use Add Files above to queue documents for processing.", t.appendChild(i), e.appendChild(t);
			} else e.className = "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 min-h-[300px]", this.files.forEach((t, n) => {
				try {
					let r = document.createElement("div");
					r.className = `docket-card relative bg-white rounded-xl border border-slate-200/90 p-2.5 flex flex-col justify-between hover:border-blue-400 hover:shadow-lg transition-all group ${this.activeTool === "merge_pdf" ? "cursor-grab merge-reorderable" : "cursor-pointer"} stitch-paper-shadow`, r.setAttribute("data-file-id", t.id), r.setAttribute("data-idx", String(n));
					let i = 0, a = 0, o = 0, s = 0, c = -1, l = -1, u = !1, d = !1, f = null, p = null, m = (e) => {
						if (i === 0 && a === 0 || e.clientX === c && e.clientY === l) return;
						c = e.clientX, l = e.clientY;
						let t = Math.hypot(e.clientX - i, e.clientY - a);
						if (Math.hypot(e.clientX - i, e.clientY - a) > 5 && (u = !0), this.activeTool === "merge_pdf" && t > 8 && !d) {
							d = !0, this.isDraggingCard = !0, this.cardDragMoved = !0, this.draggedIndex = n, r.classList.add("card-dragging"), (document.querySelector(".pdf-studio-scope") || document.getElementById("view-pdf-studio"))?.classList.add("is-card-drag-active");
							let t = r.getBoundingClientRect();
							o = i - t.left, s = a - t.top, f = r.cloneNode(!0), f.classList.remove("card-dragging"), f.classList.add("card-drag-ghost"), f.style.width = `${t.width}px`, f.style.height = `${t.height}px`, f.style.left = `${e.clientX - o}px`, f.style.top = `${e.clientY - s}px`;
							let c = r.querySelector("canvas"), l = f.querySelector("canvas");
							c && l && (l.width = c.width, l.height = c.height, l.getContext("2d").drawImage(c, 0, 0)), document.body.appendChild(f), document.body.style.userSelect = "none", document.body.style.cursor = "grabbing";
						}
						if (d) {
							f && (f.style.left = `${e.clientX - o}px`, f.style.top = `${e.clientY - s}px`);
							let t = document.getElementById("pdfCardsGridContainer");
							if (t) {
								let n = t.getBoundingClientRect();
								if (e.clientY >= n.top && e.clientY < n.top + 70) {
									let r = (n.top + 70 - e.clientY) / 70;
									t.scrollTop -= Math.round(r * 14) + 2;
								} else if (e.clientY <= n.bottom && e.clientY > n.bottom - 70) {
									let r = (e.clientY - (n.bottom - 70)) / 70;
									t.scrollTop += Math.round(r * 14) + 2;
								}
							}
							let i = document.elementFromPoint(e.clientX, e.clientY)?.closest("#pdfCardsGrid .docket-card");
							if (document.querySelectorAll("#pdfCardsGrid .docket-card").forEach((e) => {
								e.classList.remove("card-drag-over", "card-drag-over-left", "card-drag-over-right");
							}), p = null, i && i !== r) {
								let t = parseInt(i.getAttribute("data-idx"), 10);
								if (!isNaN(t)) {
									let r = i.getBoundingClientRect();
									if (e.clientX < r.left + r.width / 2) {
										let e = t;
										e !== n && e !== n + 1 && (p = e, i.classList.add("card-drag-over", "card-drag-over-left"));
									} else {
										let e = t + 1;
										e !== n && e !== n + 1 && (p = e, i.classList.add("card-drag-over", "card-drag-over-right"));
									}
								}
							} else if (!i) {
								let t = document.getElementById("pdfCardsGrid"), i = t ? Array.from(t.querySelectorAll(".docket-card")) : [];
								if (i.length > 0) {
									let t = i[0], a = i[i.length - 1], o = t.getBoundingClientRect(), s = a.getBoundingClientRect();
									if (e.clientY < o.top || e.clientY <= o.bottom + 40 && e.clientX <= o.left + 20) n !== 0 && (p = 0, t.classList.add("card-drag-over", "card-drag-over-left"));
									else if (e.clientY > s.bottom || e.clientY >= s.top && e.clientX >= s.right - 20) n !== this.files.length - 1 && (p = this.files.length, a.classList.add("card-drag-over", "card-drag-over-right"));
									else {
										let t = null, a = Infinity;
										if (i.forEach((n) => {
											if (n === r) return;
											let i = n.getBoundingClientRect(), o = i.left + i.width / 2, s = i.top + i.height / 2, c = Math.hypot(e.clientX - o, e.clientY - s);
											c < a && (a = c, t = n);
										}), t) {
											let r = parseInt(t.getAttribute("data-idx"), 10);
											if (!isNaN(r)) {
												let i = t.getBoundingClientRect();
												if (e.clientX < i.left + i.width / 2) {
													let e = r;
													e !== n && e !== n + 1 && (p = e, t.classList.add("card-drag-over", "card-drag-over-left"));
												} else {
													let e = r + 1;
													e !== n && e !== n + 1 && (p = e, t.classList.add("card-drag-over", "card-drag-over-right"));
												}
											}
										}
									}
								}
							}
						}
					}, h = (e) => {
						if (window.removeEventListener("pointermove", m), window.removeEventListener("mousemove", m), window.removeEventListener("pointerup", h), window.removeEventListener("mouseup", h), window.removeEventListener("pointercancel", h), window.removeEventListener("keydown", g), document.body.style.userSelect = "", document.body.style.cursor = "", f && f.parentNode && (f.parentNode.removeChild(f), f = null), d && (r.classList.remove("card-dragging"), (document.querySelector(".pdf-studio-scope") || document.getElementById("view-pdf-studio"))?.classList.remove("is-card-drag-active"), document.querySelectorAll("#pdfCardsGrid .docket-card").forEach((e) => {
							e.classList.remove("card-drag-over", "card-drag-over-left", "card-drag-over-right");
						}), p !== null && p !== n && p !== n + 1)) {
							let e = n < p ? p - 1 : p;
							this.reorderFile(n, e);
						}
						i = 0, a = 0, c = -1, l = -1, d = !1, p = null, setTimeout(() => {
							this.isDraggingCard = !1, this.cardDragMoved = !1, this.draggedIndex = null;
						}, 150);
					}, g = (e) => {
						e.key === "Escape" && (p = null, h(e));
					}, _ = (e) => {
						e.button === 0 && (e.target.closest("button, input, select, textarea, a, .badge-merge-seq, .btn-reorder-left, .btn-reorder-right") || (i === 0 || a === 0) && (i = e.clientX, a = e.clientY, c = e.clientX, l = e.clientY, u = !1, d = !1, p = null, window.addEventListener("pointermove", m), window.addEventListener("mousemove", m), window.addEventListener("pointerup", h), window.addEventListener("mouseup", h), window.addEventListener("pointercancel", h), window.addEventListener("keydown", g)));
					};
					r.addEventListener("pointerdown", _), r.addEventListener("mousedown", _), this.activeTool === "merge_pdf" && (r.setAttribute("draggable", "false"), r.addEventListener("dragstart", (e) => {
						e.dataTransfer && (e.dataTransfer.effectAllowed = "move", e.dataTransfer.setData("text/plain", String(n))), e.preventDefault();
					}), r.addEventListener("drop", (e) => {
						e.preventDefault();
						let t = this.draggedIndex;
						t !== null && t !== n && this.reorderFile(t, n);
					}));
					let v = document.createElement("div");
					v.className = "flex items-center justify-between gap-1 mb-1.5";
					let y = /\.(jpe?g)$/i.test(t.name), b = /\.(png|webp)$/i.test(t.name), x = document.createElement("span");
					y ? (x.className = "px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-600 text-white font-mono uppercase", x.textContent = "JPG") : b ? (x.className = "px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-600 text-white font-mono uppercase", x.textContent = "PNG") : (x.className = "px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-800 text-white font-mono uppercase", x.textContent = "PDF");
					let S = document.createElement("div");
					if (S.className = "flex items-center gap-1.5 min-w-0", this.activeTool === "merge_pdf") {
						let e = document.createElement("span");
						e.className = "material-symbols-outlined text-[15px] text-slate-400 group-hover:text-blue-500 cursor-grab select-none transition-colors shrink-0", e.textContent = "drag_indicator", e.title = "Click and drag to reorder", S.appendChild(e);
						let t = document.createElement("button");
						t.type = "button", t.className = "badge-merge-seq px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-blue-600 hover:bg-blue-700 text-white font-mono shadow-xs border border-blue-500 shrink-0 cursor-pointer transition-all flex items-center gap-1", t.textContent = `#${n + 1}`, t.title = n === 0 ? "Document #1 (First in merge queue)" : "Click to make Document #1 (Move to First)", t.addEventListener("click", (e) => {
							e.stopPropagation(), n !== 0 && this.reorderFile(n, 0);
						}), S.appendChild(t);
					}
					S.appendChild(x), v.appendChild(S);
					let C = document.createElement("div");
					if (C.className = "flex items-center gap-1", this.activeTool === "compress_pdf") {
						let e = this.targetKb * 1024, n = document.createElement("span");
						n.className = "badge-reduction-pct bg-rose-50 border border-rose-200 text-rose-600 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono", t.size > e ? n.textContent = `-${Math.min(95, Math.max(1, Math.round((t.size - e) / t.size * 100)))}%` : n.style.display = "none", C.appendChild(n);
					}
					let w = document.createElement("button");
					w.type = "button", w.className = "w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-blue-50 text-slate-500 hover:text-blue-600 transition-colors shadow-2xs cursor-pointer opacity-70 group-hover:opacity-100", w.title = "Rotate 90° Clockwise";
					let T = document.createElement("span");
					T.className = "material-symbols-outlined text-[13px]", T.textContent = "rotate_right", w.appendChild(T), w.addEventListener("click", (e) => {
						e.stopPropagation(), this.rotateSingleFile(n);
					}), C.appendChild(w);
					let E = document.createElement("button");
					E.type = "button", E.className = "w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors shadow-2xs cursor-pointer opacity-70 group-hover:opacity-100", E.title = "Remove File";
					let D = document.createElement("span");
					if (D.className = "material-symbols-outlined text-[13px]", D.textContent = "close", E.appendChild(D), E.addEventListener("click", (e) => {
						e.stopPropagation(), this.removeFile(n);
					}), C.appendChild(E), this.activeTool === "merge_pdf") {
						let e = document.createElement("button");
						e.type = "button", e.className = `btn-reorder-left w-5 h-5 rounded flex items-center justify-center transition-colors shadow-2xs ${n === 0 ? "bg-slate-50 text-slate-300 cursor-not-allowed opacity-40" : "bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 cursor-pointer opacity-80 hover:opacity-100"}`, e.title = n === 0 ? "Already at position #1" : `Move left to position #${n}`, e.disabled = n === 0;
						let t = document.createElement("span");
						t.className = "material-symbols-outlined text-[13px]", t.textContent = "arrow_back", e.appendChild(t), e.addEventListener("click", (e) => {
							e.stopPropagation(), n > 0 && this.reorderFile(n, n - 1);
						}), C.appendChild(e);
						let r = document.createElement("button");
						r.type = "button", r.className = `btn-reorder-right w-5 h-5 rounded flex items-center justify-center transition-colors shadow-2xs ${n === this.files.length - 1 ? "bg-slate-50 text-slate-300 cursor-not-allowed opacity-40" : "bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 cursor-pointer opacity-80 hover:opacity-100"}`, r.title = n === this.files.length - 1 ? "Already at last position" : `Move right to position #${n + 2}`, r.disabled = n === this.files.length - 1;
						let i = document.createElement("span");
						i.className = "material-symbols-outlined text-[13px]", i.textContent = "arrow_forward", r.appendChild(i), r.addEventListener("click", (e) => {
							e.stopPropagation(), n < this.files.length - 1 && this.reorderFile(n, n + 1);
						}), C.appendChild(r);
					}
					v.appendChild(C), r.appendChild(v);
					let O = document.createElement("div");
					O.className = "relative w-full h-56 rounded-lg bg-slate-50 border border-slate-200/80 overflow-hidden mb-2 p-1.5 flex items-center justify-center group-hover:bg-blue-50/20 transition-colors pointer-events-auto";
					let k = document.createElement("canvas");
					if (k.className = "max-w-full max-h-full object-contain shadow-xs rounded bg-white transition-all pointer-events-none select-none", O.appendChild(k), this.activeTool === "compress_pdf") {
						let e = document.createElement("div");
						e.className = "card-limit-badge absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm flex items-center gap-1 hidden pointer-events-none z-10", e.innerHTML = "<span class=\"material-symbols-outlined text-[12px]\">check_circle</span><span>✓ Already in Limit</span>", O.appendChild(e);
						let t = document.createElement("div");
						t.className = "card-blur-warning absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 pointer-events-none select-none transition-all hidden", O.appendChild(t);
					}
					if (t.thumbUrl) {
						let e = new Image();
						e.onload = () => {
							k.width = e.width, k.height = e.height, k.getContext("2d").drawImage(e, 0, 0);
						}, e.src = t.thumbUrl;
					} else if (t.bytes && window.pdfjsLib && !t.name.match(/\.(jpe?g|png|webp)$/i)) window.pdfjsLib.getDocument({ data: t.bytes.slice() }).promise.then((e) => {
						t.pageCount = e.numPages, e.getPage(1).then((e) => {
							let n = e.getViewport({
								scale: .5,
								rotation: t.rotation || 0
							});
							k.height = n.height, k.width = n.width, e.render({
								canvasContext: k.getContext("2d"),
								viewport: n
							}).promise.then(() => {
								try {
									t.thumbUrl = k.toDataURL("image/jpeg", .85);
								} catch {}
							}).catch(() => {});
						});
					}).catch((e) => {
						console.warn("PDF.js thumbnail render error:", e), k.style.display = "none";
						let t = document.createElement("span");
						t.className = "material-symbols-outlined text-[36px] text-blue-500 opacity-40", t.textContent = "picture_as_pdf", O.appendChild(t);
					});
					else if (t.bytes && t.name.match(/\.(jpe?g|png|webp)$/i)) {
						let e = new Image(), n = new Blob([t.bytes.slice()], { type: b ? "image/png" : "image/jpeg" });
						e.src = URL.createObjectURL(n), e.onload = () => {
							k.width = e.width, k.height = e.height, k.getContext("2d").drawImage(e, 0, 0);
							try {
								t.thumbUrl = k.toDataURL("image/jpeg", .85);
							} catch {}
							URL.revokeObjectURL(e.src);
						};
					}
					r.appendChild(O);
					let A = document.createElement("div");
					A.className = "font-sans text-xs font-bold text-slate-800 truncate mb-1.5", A.title = t.name, A.textContent = t.name, r.appendChild(A);
					let j = document.createElement("div");
					j.className = "flex items-center justify-between gap-1 pt-1 border-t border-slate-100";
					let M = t.size > 1048576 ? `${(t.size / 1048576).toFixed(2)} MB` : `${Math.round(t.size / 1024)} KB`, N = document.createElement("span");
					if (N.className = "badge-orig-size px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded font-mono text-[10px] font-bold truncate", N.textContent = `Orig ${M}`, j.appendChild(N), this.activeTool === "compress_pdf") {
						let e = this.targetKb * 1024, n = t.size > e ? this.targetKb >= 1024 ? `${(this.targetKb / 1024).toFixed(2)} MB` : `${this.targetKb} KB` : M, r = document.createElement("span");
						r.className = t.size > e ? "badge-comp-size px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200/80 rounded font-mono text-[10px] font-bold truncate" : "badge-comp-size px-1.5 py-0.5 bg-slate-50 text-slate-600 border border-slate-200/80 rounded font-mono text-[10px] font-bold truncate", r.textContent = `Comp ${n}`, j.appendChild(r);
					} else if (this.activeTool === "merge_pdf") {
						let e = document.createElement("span"), n = t.name && /\.(jpe?g|png|webp)$/i.test(t.name), r = t.pageCount || 1;
						e.className = "badge-page-count px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200/80 rounded font-mono text-[10px] font-bold truncate", e.textContent = n ? "1 Page (Image)" : `${r} ${r === 1 ? "Page" : "Pages"}`, j.appendChild(e);
					} else {
						let e = document.createElement("span"), n = t.pageCount || 1;
						e.className = "badge-page-count px-1.5 py-0.5 bg-slate-50 text-slate-600 border border-slate-200/80 rounded font-mono text-[10px] font-bold truncate", e.textContent = `${n} ${n === 1 ? "Page" : "Pages"}`, j.appendChild(e);
					}
					r.appendChild(j), r.addEventListener("click", (e) => {
						e.target.closest("button") || (this.isDraggingCard || u || this.cardDragMoved ? (e.preventDefault(), e.stopPropagation()) : this.openPreviewModal(n));
					}), e.appendChild(r);
				} catch (e) {
					console.error(`[PDF-STUDIO] Failed to render card for ${t ? t.name : n}:`, e);
				}
			}), this.updateCardsProjectedSize();
		}
	}
	updateCardsProjectedSize() {
		if (this.activeTool !== "compress_pdf") return;
		let e = document.querySelectorAll("#pdfCardsGrid .docket-card[data-file-id]"), t = this.targetKb * 1024, n = this.targetKb >= 1024 ? `${(this.targetKb / 1024).toFixed(2)} MB` : `${this.targetKb} KB`;
		e.forEach((e) => {
			let r = e.getAttribute("data-file-id"), i = this.files.find((e) => e.id === r);
			if (!i) return;
			let a = e.querySelector(".badge-reduction-pct"), o = e.querySelector(".badge-comp-size"), s = e.querySelector(".card-limit-badge"), c = e.querySelector(".card-blur-warning"), l = e.querySelector("canvas"), u = i.size > 1048576 ? `${(i.size / 1048576).toFixed(2)} MB` : `${Math.round(i.size / 1024)} KB`;
			if (i.size > t) {
				let e = Math.min(95, Math.max(1, Math.round((i.size - t) / i.size * 100)));
				if (a && (a.textContent = `-${e}%`, a.style.display = ""), o && (o.textContent = `Comp ${n}`, o.className = "badge-comp-size px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200/80 rounded font-mono text-[10px] font-bold truncate"), s && s.classList.add("hidden"), e >= 75 || this.targetKb <= 70) {
					let t = 1.2;
					if (e >= 90 || this.targetKb <= 50 ? t = 2.4 : (e >= 80 || this.targetKb <= 70) && (t = 1.7), l && (l.style.filter = `blur(${t}px)`, l.style.transition = "filter 0.2s ease"), c) {
						let e = Math.max(1, i.pageCount || 1), t = this.targetKb / e, n = this.targetKb * 1024, r = Math.min(1, n / i.size), a = Math.min(1, t / 180) * .7 + r * .3, o = Math.round(a * 100);
						o = t <= 25 ? Math.max(5, Math.min(10, Math.round(t / 25 * 10))) : t <= 45 ? Math.max(10, Math.min(20, 10 + Math.round((t - 25) / 20 * 10))) : t <= 70 ? Math.max(20, Math.min(35, 20 + Math.round((t - 45) / 25 * 15))) : t <= 100 ? Math.max(35, Math.min(50, 35 + Math.round((t - 70) / 30 * 15))) : Math.max(50, Math.min(65, o));
						let s, l, u, d;
						o <= 20 ? (s = "border-rose-500/60", l = "text-rose-300", u = "text-rose-400", d = "bg-rose-500") : o <= 35 ? (s = "border-orange-500/50", l = "text-orange-300", u = "text-orange-400", d = "bg-orange-500") : (s = "border-amber-500/45", l = "text-amber-200", u = "text-amber-400", d = "bg-amber-400"), c.className = `card-blur-warning absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 pointer-events-none select-none transition-all px-2 py-0.5 rounded-full bg-slate-950/85 border ${s} shadow-md backdrop-blur-md inline-flex items-center gap-1.5 whitespace-nowrap`, c.innerHTML = `
              <span class="material-symbols-outlined text-[12px] ${u} animate-pulse">warning</span>
              <span class="font-mono text-[9px] font-bold uppercase tracking-wider text-slate-300">Blur</span>
              <span class="text-slate-600 text-[10px] leading-none">•</span>
              <span class="font-mono text-[10px] font-extrabold ${l}">~${o}% Visible</span>
              <div class="w-4 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/80 inline-flex">
                <div class="h-full ${d} rounded-full" style="width: ${o}%"></div>
              </div>
            `, c.classList.remove("hidden");
					}
				} else l && (l.style.filter = "none"), c && c.classList.add("hidden");
			} else a && (a.style.display = "none"), o && (o.textContent = `Comp ${u}`, o.className = "badge-comp-size px-1.5 py-0.5 bg-slate-50 text-slate-600 border border-slate-200/80 rounded font-mono text-[10px] font-bold truncate"), s && s.classList.remove("hidden"), c && c.classList.add("hidden"), l && (l.style.filter = "none");
		});
	}
	async rotateSingleFile(e) {
		let t = this.files[e];
		if (t && t.bytes) {
			r.show("Rotating...", `Rotating ${t.name} 90° clockwise...`, "info");
			try {
				let e = await Bt({
					filePath: t.path,
					ext: t.name.split(".").pop(),
					bytes: t.bytes.slice(),
					degrees: 90
				});
				if (!e.success) {
					r.show("Rotate Failed", e.error || "Could not rotate file on disk", "error");
					return;
				}
				t.bytes = e.newBytes, t.size = e.newBytes.length, t.rotation = ((t.rotation || 0) + 90) % 360, t.thumbUrl = null;
				let n = document.querySelector(`.docket-card[data-file-id="${t.id}"]`);
				if (n) {
					let e = n.querySelector("canvas");
					if (e) {
						if (t.name.match(/\.(jpe?g|png|webp)$/i)) {
							let n = new Image(), r = new Blob([t.bytes.slice()], { type: t.name.match(/\.png$/i) ? "image/png" : "image/jpeg" });
							n.src = URL.createObjectURL(r), n.onload = () => {
								e.width = n.width, e.height = n.height, e.getContext("2d").drawImage(n, 0, 0);
								try {
									t.thumbUrl = e.toDataURL("image/jpeg", .85);
								} catch {}
								URL.revokeObjectURL(n.src);
							};
						} else if (window.pdfjsLib) {
							let n = await (await window.pdfjsLib.getDocument({ data: t.bytes.slice() }).promise).getPage(1), r = n.getViewport({
								scale: .5,
								rotation: 0
							});
							e.width = r.width, e.height = r.height;
							let i = e.getContext("2d");
							await n.render({
								canvasContext: i,
								viewport: r
							}).promise;
							try {
								t.thumbUrl = e.toDataURL("image/jpeg", .85);
							} catch {}
						}
					}
					let r = n.querySelector(".badge-orig-size");
					r && (r.textContent = `Orig ${t.size > 1048576 ? `${(t.size / 1048576).toFixed(2)} MB` : `${Math.round(t.size / 1024)} KB`}`);
				}
				this.updateStats(), this.updateCardsProjectedSize(), r.show("File Rotated & Saved", "File rotated & saved directly to disk.", "success");
			} catch (e) {
				console.error("[PDF Studio] Rotate error:", e), r.show("Rotate Error", e.message, "error");
			}
		}
	}
	removeFile(e) {
		this.files.splice(e, 1), this.updateStats(), this.renderQueue();
	}
	handleRotateAll() {
		if (this.files.length === 0) {
			r.show("Queue Empty", "Add PDF files first.", "info");
			return;
		}
		let e = 0;
		this.files.forEach((t) => {
			if (t.bytes) try {
				t.rotation = ((t.rotation || 0) + 90) % 360;
				let n = Pt(t.bytes, 90);
				n.arrayBuffer().then((i) => {
					t.bytes = new Uint8Array(i), t.size = n.size, e++, e === this.files.length && (this.renderQueue(), r.show("All Rotated", `Rotated all ${this.files.length} PDFs by 90°.`, "success"));
				});
			} catch {}
		});
	}
	handleClearQueue() {
		this.files = [], this.activeFolderPath = "", this.activeFolderName = "", this.lastOutputFolder = "", this.completionSummary = null;
		let e = document.getElementById("displayPdfFolderName");
		e && (e.textContent = "All Documents", e.title = ""), this.updateStats(), this.renderQueue(), r.show("Queue Cleared", "PDF workstation reset.", "info");
	}
	handoffToCompress(e, t, n, i) {
		this.completionSummary = null, this.setTool("compress_pdf"), this.files = [{
			id: `pdf_${Date.now()}_merged`,
			name: e,
			path: n || e,
			dir: this.activeFolderPath || "",
			size: t ? t.length : 0,
			bytes: t,
			pageCount: i || 1,
			rotation: 0,
			status: "ready"
		}], this.targetKb = 300, this.updateStats(), this.renderQueue(), r.show("Loaded in Compress Tool", `"${e}" queued at 300 KB.`, "success");
	}
	handleFilterOversized() {
		let e = this.targetKb * 1024, t = this.files.length;
		this.files = this.files.filter((t) => t.size > e), this.updateStats(), this.renderQueue(), r.show("Filter Applied", `Kept ${this.files.length} oversized files (>${this.targetKb} KB) from ${t}.`, "info");
	}
	_bindModalControls() {
		let e = document.getElementById("btnClosePdfModal");
		e && e.addEventListener("click", () => this.closePreviewModal());
		let t = document.getElementById("btnPdfModalPrev"), n = document.getElementById("btnPdfModalNext");
		t && t.addEventListener("click", () => this.modalPrevPage()), n && n.addEventListener("click", () => this.modalNextPage());
		let r = document.getElementById("btnPdfModalZoomIn"), i = document.getElementById("btnPdfModalZoomOut"), a = document.getElementById("btnPdfModalZoomFit"), o = document.getElementById("btnPdfModalZoomReset");
		r && r.addEventListener("click", () => this.modalZoomIn()), i && i.addEventListener("click", () => this.modalZoomOut()), a && a.addEventListener("click", () => this.modalZoomFit()), o && o.addEventListener("click", () => this.modalZoomReset());
		let s = document.getElementById("btnPdfModalRotateCCW"), c = document.getElementById("btnPdfModalRotateCW"), l = document.getElementById("btnPdfModalRotateFlip");
		s && s.addEventListener("click", () => this.modalRotate(-90)), c && c.addEventListener("click", () => this.modalRotate(90)), l && l.addEventListener("click", () => this.modalRotate(180));
	}
	async openPreviewModal(e) {
		let t = this.files[e];
		if (!t || !t.bytes) return;
		this.modalFileIdx = e, this.modalPage = 1, this.modalZoom = "fit", this.modalRotation = t.rotation || 0;
		let n = document.getElementById("modalPdfStudioPreview");
		n && n.classList.remove("hidden");
		let r = document.getElementById("pdfModalDocTitle");
		r && (r.textContent = t.name);
		let i = document.getElementById("pdfModalDocMeta"), a = t.size > 1048576 ? `${(t.size / 1048576).toFixed(2)} MB` : `${(t.size / 1024).toFixed(0)} KB`;
		if (i && (i.textContent = `Size: ${a} • Direct Output Ready`), window.pdfjsLib && !t.name.match(/\.(jpe?g|png|webp)$/i)) try {
			this.modalPdfDoc = await window.pdfjsLib.getDocument({ data: t.bytes.slice() }).promise, this.modalTotalPages = this.modalPdfDoc.numPages, this.renderModalPage();
		} catch (e) {
			console.warn("PDF.js modal load failed:", e);
		}
		else this.modalTotalPages = 1, this.renderModalImage(t.bytes);
	}
	closePreviewModal() {
		let e = document.getElementById("modalPdfStudioPreview");
		if (e && e.classList.add("hidden"), this.renderTask) try {
			this.renderTask.cancel();
		} catch {}
		this.modalPdfDoc = null, this.modalFileIdx = -1;
	}
	modalPrevPage() {
		this.modalPage > 1 && (this.modalPage--, this.renderModalPage());
	}
	modalNextPage() {
		this.modalPage < this.modalTotalPages && (this.modalPage++, this.renderModalPage());
	}
	modalZoomIn() {
		let e = typeof this.modalZoom == "number" ? this.modalZoom : 1;
		this.modalZoom = Math.min(3, e + .25), this.renderModalPage();
	}
	modalZoomOut() {
		let e = typeof this.modalZoom == "number" ? this.modalZoom : 1;
		this.modalZoom = Math.max(.4, e - .25), this.renderModalPage();
	}
	modalZoomFit() {
		this.modalZoom = "fit", this.renderModalPage();
	}
	modalZoomReset() {
		this.modalZoom = 1, this.renderModalPage();
	}
	modalRotate(e) {
		this.modalRotation = (this.modalRotation + e + 360) % 360, this.modalFileIdx >= 0 && this.files[this.modalFileIdx] && (this.files[this.modalFileIdx].rotation = this.modalRotation), this.renderModalPage(), this.renderQueue();
	}
	async renderModalPage() {
		if (!this.modalPdfDoc) return;
		let e = document.getElementById("pdfModalPageIndicatorText");
		e && (e.textContent = `Page ${this.modalPage} of ${this.modalTotalPages}`);
		let t = document.getElementById("btnPdfModalPrev"), n = document.getElementById("btnPdfModalNext");
		t && (t.disabled = this.modalPage <= 1), n && (n.disabled = this.modalPage >= this.modalTotalPages);
		let r = document.getElementById("pdfModalZoomReadout");
		r && (r.textContent = this.modalZoom === "fit" ? "Fit" : `${Math.round(this.modalZoom * 100)}%`);
		let i = document.getElementById("pdfModalCanvas"), a = document.getElementById("pdfModalViewport");
		if (i && a) try {
			this.renderTask && this.renderTask.cancel();
			let e = await this.modalPdfDoc.getPage(this.modalPage), t = e.getViewport({
				scale: 1,
				rotation: this.modalRotation
			}), n = 1;
			if (this.modalZoom === "fit") {
				let e = a.clientWidth - 48, r = a.clientHeight - 48;
				n = Math.min(e / t.width, r / t.height);
			} else n = this.modalZoom;
			let r = e.getViewport({
				scale: n,
				rotation: this.modalRotation
			});
			i.width = Math.floor(r.width), i.height = Math.floor(r.height);
			let o = i.getContext("2d");
			this.renderTask = e.render({
				canvasContext: o,
				viewport: r
			}), await this.renderTask.promise;
		} catch (e) {
			e.name !== "RenderingCancelledException" && console.warn("Modal page render error:", e);
		}
	}
	renderModalImage(e) {
		let t = document.getElementById("pdfModalCanvas");
		if (!t) return;
		let n = new Image(), r = new Blob([e], { type: "image/jpeg" });
		n.src = URL.createObjectURL(r), n.onload = () => {
			t.width = n.width, t.height = n.height, t.getContext("2d").drawImage(n, 0, 0), URL.revokeObjectURL(n.src);
		};
	}
	async saveOutputFile(e, t, n) {
		let r;
		if (n instanceof Uint8Array) r = n;
		else if (n instanceof Blob) {
			let e = await n.arrayBuffer();
			r = new Uint8Array(e);
		} else throw Error("Invalid output format");
		let i = this.activeFolderPath ? `${this.activeFolderPath}/${e}` : `Output/${e}`, a = t.replace(/[<>:"/\\|?*]/g, "_"), o = a.lastIndexOf(".");
		o !== -1 && a.slice(0, o), o !== -1 && a.slice(o);
		let s = `${i}/${a}`, c = await v(s, r);
		if (!c.success) throw Error(c.error || `Failed to write file ${s}`);
		if (typeof window < "u" && window.__TAURI__?.invoke) try {
			await window.__TAURI__.invoke("strip_windows_file_locks", { paths: [s] });
		} catch {}
		return this.lastOutputFolder = i, s;
	}
	async handleStartProcess() {
		if (this.files.length === 0) {
			r.show("No Files", "Please add files to process.", "warning");
			return;
		}
		if (this.isProcessing) return;
		this.isProcessing = !0;
		let e = this.activeTool, t = Ft(e);
		r.show("Processing Started", `Running ${this._getToolDisplayName(e)} via Zero-Port Native IPC...`, "info");
		let n = document.getElementById("startCompressBtn"), i = document.getElementById("pdfCardsGridContainer"), a = document.getElementById("pdfCardsGrid");
		if (n) {
			n.disabled = !0, n.classList.add("opacity-50", "cursor-not-allowed");
			let t = n.querySelector("span:last-child");
			t && (t.textContent = e === "merge_pdf" ? "Merging..." : "Compressing...");
		}
		i && (i.scrollTop = 0, i.style.overflow = "hidden");
		let o = null, s = null, c = null, l = null, u = null;
		if (e === "compress_pdf" && a) {
			let e = this.files.length, t = this.files.reduce((e, t) => e + (t.size || 0), 0), n = t >= 1048576 ? `${(t / 1048576).toFixed(2)} MB` : `${Math.round(t / 1024)} KB`, r = this.targetKb >= 1024 ? `${(this.targetKb / 1024).toFixed(1)} MB` : `${this.targetKb} KB`;
			a.className = "flex items-center justify-center min-h-[380px] w-full", a.innerHTML = `
        <div id="pdfCenterProgressCard" class="col-span-full max-w-xl w-full mx-auto bg-white rounded-2xl border-2 border-blue-500/30 shadow-xl p-7 flex flex-col items-center text-center">
          <div class="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mb-3 shadow-xs">
            <span class="material-symbols-outlined text-[32px] animate-spin">sync</span>
          </div>
          <h3 class="text-xl font-bold text-slate-800 tracking-tight">Compressing Documents</h3>
          <p id="pdfCenterProgressFileName" class="text-xs text-blue-600 font-mono mt-1 mb-5 truncate max-w-sm">Preparing batch compression...</p>

          <div class="grid grid-cols-3 gap-3 w-full mb-5 text-center font-mono">
            <div class="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Processed</div>
              <div id="pdfCenterProgressCount" class="text-sm font-extrabold text-slate-800 mt-0.5">0 / ${e} Files</div>
              <div class="text-[10px] text-blue-600 font-semibold mt-0.5">Batch Active</div>
            </div>
            <div class="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Before Size</div>
              <div class="text-sm font-extrabold text-slate-700 mt-0.5">${n}</div>
              <div class="text-[10px] text-slate-400 font-medium mt-0.5">Original</div>
            </div>
            <div class="bg-blue-50/60 rounded-xl p-2.5 border border-blue-200">
              <div class="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Time Left</div>
              <div id="pdfCenterProgressEta" class="text-sm font-extrabold text-blue-700 mt-0.5">Estimating...</div>
              <div class="text-[10px] text-blue-600 font-bold mt-0.5">Speed: Fast</div>
            </div>
          </div>

          <div class="w-full bg-slate-100 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-200/80 mb-2">
            <div id="pdfCenterProgressBar" class="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 rounded-full transition-all duration-200 shadow-xs" style="width: 0%;"></div>
          </div>

          <div class="w-full flex items-center justify-between text-xs font-mono text-slate-500 px-1 mb-4">
            <span id="pdfCenterProgressPct" class="font-bold text-slate-800">0% Completed</span>
            <span class="text-slate-400">Target: ${r}</span>
          </div>

          <div class="flex items-center gap-2 text-[11px] text-slate-400">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Zero-Port Native IPC Engine Active</span>
          </div>
        </div>
      `, o = document.getElementById("pdfCenterProgressBar"), s = document.getElementById("pdfCenterProgressCount"), c = document.getElementById("pdfCenterProgressEta"), l = document.getElementById("pdfCenterProgressFileName"), u = document.getElementById("pdfCenterProgressPct");
		} else if (e === "merge_pdf" && a) {
			let e = this.files.length, t = this.files.reduce((e, t) => e + (t.pageCount || 1), 0), n = this.files.reduce((e, t) => e + (t.size || 0), 0), r = n >= 1048576 ? `${(n / 1048576).toFixed(2)} MB` : `${Math.round(n / 1024)} KB`, i = this.mergeOutputFilename || "Merged_Admission_Dossier.pdf";
			a.className = "flex items-center justify-center min-h-[380px] w-full", a.innerHTML = `
        <div id="pdfCenterProgressCard" class="col-span-full max-w-xl w-full mx-auto bg-white rounded-2xl border-2 border-blue-500/30 shadow-xl p-7 flex flex-col items-center text-center">
          <div class="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mb-3 shadow-xs">
            <span class="material-symbols-outlined text-[32px] animate-spin">sync</span>
          </div>
          <h3 class="text-xl font-bold text-slate-800 tracking-tight">Merging Documents into Single Dossier</h3>
          <p id="pdfCenterProgressFileName" class="text-xs text-blue-600 font-mono mt-1 mb-5 truncate max-w-sm">Combining ${e} PDF files...</p>

          <div class="grid grid-cols-3 gap-3 w-full mb-5 text-center font-mono">
            <div class="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Documents</div>
              <div id="pdfCenterProgressCount" class="text-sm font-extrabold text-slate-800 mt-0.5">${e} Files</div>
              <div class="text-[10px] text-blue-600 font-semibold mt-0.5">Sequential Order</div>
            </div>
            <div class="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Pages</div>
              <div class="text-sm font-extrabold text-slate-700 mt-0.5">${t} Pages</div>
              <div class="text-[10px] text-slate-400 font-medium mt-0.5">Combined</div>
            </div>
            <div class="bg-blue-50/60 rounded-xl p-2.5 border border-blue-200">
              <div class="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Estimated Size</div>
              <div class="text-sm font-extrabold text-blue-700 mt-0.5">${r}</div>
              <div class="text-[10px] text-blue-600 font-bold mt-0.5">Native Merge</div>
            </div>
          </div>

          <div class="w-full bg-slate-100 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-200/80 mb-2">
            <div id="pdfCenterProgressBar" class="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 rounded-full transition-all duration-300 shadow-xs" style="width: 50%;"></div>
          </div>

          <div class="w-full flex items-center justify-between text-xs font-mono text-slate-500 px-1 mb-4">
            <span id="pdfCenterProgressPct" class="font-bold text-slate-800">Merging...</span>
            <span class="text-slate-500 font-semibold truncate max-w-[240px]" title="${i}">Dossier: ${i}</span>
          </div>

          <div class="flex items-center gap-2 text-[11px] text-slate-400">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Zero-Port Native IPC Engine Active</span>
          </div>
        </div>
      `, o = document.getElementById("pdfCenterProgressBar"), l = document.getElementById("pdfCenterProgressFileName"), u = document.getElementById("pdfCenterProgressPct");
		}
		try {
			let n = 0;
			if (e === "compress_pdf") {
				let e = this.files.length, a = this.files.reduce((e, t) => e + (t.size || 0), 0), d = 0, f = 0, p = Date.now();
				await en(this.files, this.targetKb, (e, t) => {
					let n = document.querySelector(`.docket-card[data-file-id="${e}"]`);
					if (n) {
						let e = n.querySelector(".badge-comp-size");
						e && (e.textContent = `Comp ~${t}%...`);
					}
				}, async (r, i) => {
					if (i && i.success) {
						await this.saveOutputFile(t, i.outName, i.finalBlob || i.finalBytes), n++, f++, d += i.finalSize || 0;
						let a = Math.round(f / e * 100), m = (Date.now() - p) / 1e3 / f, h = e - f, g = Math.max(0, Math.ceil(h * m)), _ = h > 0 ? `Est. ~${g}s left` : "Finalizing...";
						o && (o.style.width = `${a}%`), s && (s.textContent = `${f} / ${e} Files`), c && (c.textContent = _), l && (l.textContent = r.name), u && (u.textContent = `${a}% Completed`);
						let v = document.querySelector(`.docket-card[data-file-id="${r.id}"]`);
						if (v) {
							let e = v.querySelector(".badge-comp-size");
							if (e && (e.textContent = `Comp ${i.finalSize >= 1048576 ? `${(i.finalSize / 1048576).toFixed(2)} MB` : `${Math.round(i.finalSize / 1024)} KB`}`, e.className = "badge-comp-size px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded font-mono text-[10px] font-bold truncate"), i.isAtFloor) {
								let e = v.querySelector(".badge-floor-limit");
								e || (e = document.createElement("div"), e.className = "badge-floor-limit mt-1 px-1.5 py-0.5 bg-amber-50 border border-amber-300 text-amber-800 rounded font-mono text-[9px] font-bold text-center", v.appendChild(e)), e.textContent = `⚠ Min readable limit: ${i.floorKb} KB`;
							}
						}
					}
				});
				let m = a > 0 && a > d ? Math.round((a - d) / a * 100) : 0, h = this.lastOutputFolder || (this.activeFolderPath ? `${this.activeFolderPath}/${t}` : `Output/${t}`);
				this.completionSummary = {
					totalFiles: n,
					origTotalBytes: a,
					outTotalBytes: d,
					savedPct: m,
					outFolderPath: h
				}, i && (i.style.overflow = ""), this.files = [], this.updateStats(), this.renderQueue(), r.show("Compression Complete!", `Saved ${n} files directly into ${t}/`, "success"), h && b(h);
			} else if (e === "merge_pdf") {
				let e = this.files.length, a = this.files.reduce((e, t) => e + (t.size || 0), 0), s = (this.mergeOutputFilename || "Merged Document.pdf").trim();
				s ||= "Merged Document.pdf", s = s.replace(/_/g, " ").replace(/\s+/g, " ").trim(), s.toLowerCase().endsWith(".pdf") || (s = `${s}.pdf`), o && (o.style.width = "25%"), u && (u.textContent = "Normalizing document buffers...");
				let c = [], d = 0;
				for (let e = 0; e < this.files.length; e++) {
					let t = this.files[e];
					if (t.bytes && t.bytes.length) {
						if (/\.(jpe?g|png|webp)$/i.test(t.name)) {
							l && (l.textContent = `Converting ${t.name} to A4 PDF...`);
							let e = Jt(await qt(new Blob([t.bytes.slice()], { type: t.name.match(/\.png$/i) ? "image/png" : "image/jpeg" })), 150), n = await Zt(e, .94), r = e.width > e.height, i = await Ot([n], r ? "landscape" : "portrait", t.rotation || 0, { margin: 0 }).arrayBuffer();
							c.push({
								bytes: new Uint8Array(i),
								rotation: 0,
								isImage: !0
							}), d += 1;
						} else c.push({
							bytes: t.bytes,
							rotation: t.rotation || 0,
							isImage: !1
						}), d += t.pageCount || 1;
					}
				}
				o && (o.style.width = "60%"), u && (u.textContent = `Assembling ${d} pages in visual order...`), l && (l.textContent = `Merging into ${s}...`);
				let f = null;
				if (window.PDFLib && window.PDFLib.PDFDocument) try {
					let { PDFDocument: e, degrees: t } = window.PDFLib, n = await e.create();
					for (let r of c) {
						let i = await e.load(r.bytes.slice()), a = i.getPageIndices(), o = await n.copyPages(i, a);
						for (let e of o) {
							if (r.rotation) {
								let n = e.getRotation().angle || 0;
								e.setRotation(t((n + r.rotation) % 360));
							}
							n.addPage(e);
						}
					}
					f = await n.save();
				} catch (e) {
					console.warn("[PDF-STUDIO] PDFLib merge error, using canvas/image fallback:", e);
				}
				if (!f) {
					let e = await Nt(c.map((e) => e.bytes), "portrait").arrayBuffer();
					f = new Uint8Array(e);
				}
				let p = f;
				if (this.mergeAutoCompress) {
					o && (o.style.width = "80%"), u && (u.textContent = `Auto-compressing to target ${this.mergeTargetKb} KB...`), l && (l.textContent = `Compressing ${s}...`);
					try {
						let e = await $t({
							id: `merged_${Date.now()}`,
							name: s,
							path: "",
							bytes: f,
							size: f.length,
							rotation: 0
						}, this.mergeTargetKb);
						e && e.success && e.finalBytes && (p = e.finalBytes);
					} catch (e) {
						console.warn("[PDF-STUDIO] Auto-compress error, keeping uncompressed merged PDF:", e);
					}
				}
				o && (o.style.width = "95%"), u && (u.textContent = "Writing dossier to disk..."), await this.saveOutputFile(t, s, p), n = 1, o && (o.style.width = "100%"), u && (u.textContent = "100% Completed");
				let m = this.lastOutputFolder || (this.activeFolderPath ? `${this.activeFolderPath}/${t}` : `Output/${t}`);
				this.completionSummary = {
					tool: "merge_pdf",
					dossierName: s,
					totalFiles: e,
					totalPages: d,
					origTotalBytes: a,
					outTotalBytes: p.length,
					outFolderPath: m,
					wasAutoCompressed: this.mergeAutoCompress,
					finalBytes: p,
					destPath: `${m}/${s}`
				}, i && (i.style.overflow = ""), this.files = [], this.updateStats(), this.renderQueue();
				let h = this.mergeAutoCompress ? `Merged & compressed into ${t}/${s}` : `Dossier saved directly into ${t}/${s}`;
				r.show("Merge Complete!", h, "success"), m && b(m);
			} else if (e === "split_pdf") {
				for (let e of this.files) {
					if (!e.bytes) continue;
					let r = At(e.bytes);
					r && r.length !== 0 || (r = await Lt(e.bytes, 150, .85));
					let i = r.length || e.pageCount || 1, a = It(this.splitPageRange, i), o = Mt(e.bytes, e.name, a, r);
					for (let e of o) await this.saveOutputFile(t, e.fileName, e.blob), n++;
				}
				r.show("Split Complete!", `Extracted ${n} pages into ${t}/`, "success");
			} else if (e === "pdf_to_jpg") {
				for (let e of this.files) {
					if (!e.bytes) continue;
					let r = [], i = At(e.bytes);
					i && i.length !== 0 || (r = await Lt(e.bytes, this.jpgDpi, .85));
					let a = jt(e.bytes, e.name, r);
					for (let e of a) await this.saveOutputFile(t, e.fileName, e.blob || e.bytes), n++;
				}
				r.show("Conversion Complete!", `Saved ${n} high-res JPGs to ${t}/`, "success");
			} else if (e === "jpg_to_pdf") {
				let e = [];
				for (let t of this.files) t.bytes && e.push({ bytes: t.bytes });
				if (e.length > 0) {
					let i = Ot(e, "portrait"), a = this.activeFolderName ? `Compiled_Documents_${this.activeFolderName}.pdf` : "Compiled_Document.pdf";
					await this.saveOutputFile(t, a, i), n = 1, r.show("Compilation Complete!", `Compiled ${e.length} images into ${t}/${a}`, "success");
				}
			} else if (e === "rotate_pdf") {
				for (let e of this.files) {
					if (!e.bytes) continue;
					let r = Pt(e.bytes, e.rotation || 90);
					await this.saveOutputFile(t, e.name, r), n++;
				}
				r.show("Rotation Complete!", `Saved ${n} rotated PDFs to ${t}/`, "success");
			} else {
				for (let e of this.files) {
					if (!e.bytes) continue;
					let r = Ot(At(e.bytes), "portrait");
					await this.saveOutputFile(t, e.name, r), n++;
				}
				r.show("Enhancement Complete!", `Saved ${n} clean PDFs to ${t}/`, "success");
			}
		} catch (e) {
			console.error("[PDF-STUDIO] Process failed:", e), r.show("Operation Failed", e.message, "error"), i && (i.style.overflow = ""), this.renderQueue();
		} finally {
			this.isProcessing = !1, i && (i.style.overflow = ""), n && (n.disabled = !1, n.classList.remove("opacity-50", "cursor-not-allowed")), this._updateProcessButtonLabel();
		}
	}
};
function nn() {
	let e = new tn();
	return e.init(), typeof window < "u" && (window.pdfStudioUI = e), e;
}
// src/modules/image-studio.js
function rn(e, t, n, r = "magic_color") {
	if (!e || r === "none" || r === "original") return;
	let i = e.getImageData(0, 0, t, n), a = i.data;
	for (let e = 0; e < a.length; e += 4) {
		let t = a[e], n = a[e + 1], i = a[e + 2], o = .299 * t + .587 * n + .114 * i;
		if (r === "magic_color" || r === "enhanced") o > 165 ? (t = Math.min(255, t * 1.18 + 15), n = Math.min(255, n * 1.18 + 15), i = Math.min(255, i * 1.18 + 15)) : o < 115 && (t = Math.max(0, t * .82), n = Math.max(0, n * .82), i = Math.max(0, i * .82)), a[e] = t, a[e + 1] = n, a[e + 2] = i;
		else if (r === "bw_scan") {
			let t = o > 140 ? 255 : 0;
			a[e] = t, a[e + 1] = t, a[e + 2] = t;
		} else if (r === "brighten") a[e] = Math.min(255, t * 1.25 + 20), a[e + 1] = Math.min(255, n * 1.25 + 20), a[e + 2] = Math.min(255, i * 1.25 + 20);
		else if (r === "sharp_contrast") {
			let r = 1.35;
			a[e] = Math.min(255, Math.max(0, ((t / 255 - .5) * r + .5) * 255)), a[e + 1] = Math.min(255, Math.max(0, ((n / 255 - .5) * r + .5) * 255)), a[e + 2] = Math.min(255, Math.max(0, ((i / 255 - .5) * r + .5) * 255));
		} else r === "grayscale" && (a[e] = o, a[e + 1] = o, a[e + 2] = o);
	}
	e.putImageData(i, 0, 0);
}
function an(e, t = 0) {
	let n = document.createElement("canvas"), r = (t % 360 + 360) % 360, i = r === 90 || r === 270, a = i ? e.height : e.width, o = i ? e.width : e.height;
	n.width = a, n.height = o;
	let s = n.getContext("2d");
	return s.save(), s.translate(n.width / 2, n.height / 2), s.rotate(r * Math.PI / 180), s.drawImage(e, -e.width / 2, -e.height / 2), s.restore(), n;
}
async function on(e, t = 250, n = {}) {
	let { rotation: r = 0, filterMode: i = "none", outputMime: a = "image/jpeg", maxDimension: o = 2400 } = n;
	return new Promise((n, s) => {
		let c = new Image(), l = URL.createObjectURL(e);
		c.onload = async () => {
			URL.revokeObjectURL(l);
			try {
				let e = c.width, s = c.height;
				if (Math.max(e, s) > o) {
					let t = o / Math.max(e, s);
					e = Math.round(e * t), s = Math.round(s * t);
				}
				let l;
				if (r === 0 ? (l = document.createElement("canvas"), l.width = e, l.height = s, l.getContext("2d").drawImage(c, 0, 0, e, s)) : l = an(c, r), i && i !== "none" && rn(l.getContext("2d"), l.width, l.height, i), !t || t <= 0) {
					let e = await new Promise((e) => l.toBlob(e, a, .9));
					return n({
						blob: e,
						size: e.size,
						targetHit: !0,
						width: l.width,
						height: l.height,
						quality: .9
					});
				}
				let u = t * 1024, d = .08, f = .96, p = null, m = .85;
				for (let e = 0; e < 6; e++) {
					let e = (d + f) / 2, t = await new Promise((t) => l.toBlob(t, a, e));
					if (p = t, m = e, t.size > u) f = e;
					else if (d = e, t.size >= u * .92) break;
				}
				if (p && p.size > u) {
					let e = l, t = p, n = 0;
					for (; t && t.size > u && n < 8 && e.width > 250;) {
						n++;
						let r = t.size, i = Math.min(.88, Math.max(.2, Math.sqrt(u / r) * .95)), o = Math.max(250, Math.round(e.width * i)), s = Math.max(300, Math.round(e.height * i)), c = document.createElement("canvas");
						c.width = o, c.height = s;
						let l = c.getContext("2d");
						if (l && (l.imageSmoothingEnabled = !0, l.imageSmoothingQuality = "high", l.drawImage(e, 0, 0, o, s)), t = await new Promise((e) => c.toBlob(e, a, m)), e = c, t && t.size <= u) break;
					}
					t && (p = t, l = e);
				}
				n({
					blob: p,
					size: p ? p.size : 0,
					targetHit: p ? p.size <= u * 1.05 : !1,
					width: l.width,
					height: l.height,
					quality: Math.round(m * 100)
				});
			} catch (e) {
				s(e);
			}
		}, c.onerror = () => {
			URL.revokeObjectURL(l), s(/* @__PURE__ */ Error("Failed to load image file for compression"));
		}, c.src = l;
	});
}
async function sn(e, t = "image/png") {
	return new Promise((n, r) => {
		let i = new Image(), a = URL.createObjectURL(e);
		i.onload = () => {
			URL.revokeObjectURL(a);
			try {
				let e = document.createElement("canvas");
				e.width = i.width, e.height = i.height, e.getContext("2d").drawImage(i, 0, 0), e.toBlob((i) => {
					if (!i) return r(/* @__PURE__ */ Error("Canvas format conversion failed"));
					n({
						blob: i,
						size: i.size,
						mime: t,
						width: e.width,
						height: e.height
					});
				}, t, .92);
			} catch (e) {
				r(e);
			}
		}, i.onerror = () => {
			URL.revokeObjectURL(a), r(/* @__PURE__ */ Error("Failed to load image for format conversion"));
		}, i.src = a;
	});
}
// src/ui/image-studio-ui.js
var cn = class {
	constructor() {
		this.activeTool = "compress_photo_sign", this.files = [], this.isProcessing = !1;
	}
	init() {
		this._bindRibbonTools(), this._bindActions(), this._bindDropzone(), this.renderQueue(), console.info("[DocMitra Image Studio] Image Studio UI manager initialized.");
	}
	_bindRibbonTools() {
		let e = document.querySelectorAll("#view-image-studio .tool-ribbon-btn"), t = [
			"compress_photo_sign",
			"passport_crop",
			"sign_clean_invert",
			"image_to_pdf",
			"magic_color",
			"resize_convert"
		];
		e.forEach((e, n) => {
			e.addEventListener("click", (r) => {
				r.preventDefault();
				let i = t[n] || "compress_photo_sign";
				this.setTool(i, e);
			});
		});
	}
	setTool(e, t = null) {
		if (this.activeTool = e, document.querySelectorAll("#view-image-studio .tool-ribbon-btn").forEach((e) => {
			e.classList.remove("bg-primary-container", "text-on-primary", "font-semibold", "shadow-sm"), e.classList.add("text-on-surface-variant", "hover:bg-surface-container-low", "hover:text-on-surface");
			let t = e.querySelector(".bg-primary\\/60");
			t && t.remove();
		}), t) {
			t.classList.remove("text-on-surface-variant", "hover:bg-surface-container-low", "hover:text-on-surface"), t.classList.add("bg-primary-container", "text-on-primary", "font-semibold", "shadow-sm");
			let e = document.createElement("span");
			e.className = "bg-primary/60 text-on-primary text-[10px] font-mono-code px-1.5 py-0.5 rounded font-bold uppercase tracking-tight", e.textContent = "Active", t.appendChild(e);
		}
		this._updateProcessButtonLabel(), r.show("Tool Selected", this._getToolDisplayName(e), "info");
	}
	_getToolDisplayName(e) {
		switch (e) {
			case "compress_photo_sign": return "Compress Photo (<50KB) & Sign (<20KB)";
			case "passport_crop": return "Passport Crop (3.5 × 4.5 cm)";
			case "sign_clean_invert": return "Signature Clean & Invert";
			case "image_to_pdf": return "Image to PDF (A4)";
			case "magic_color": return "CamScanner Magic Color";
			case "resize_convert": return "Resize & Convert (JPG/PNG)";
			default: return "Image Processing";
		}
	}
	_updateProcessButtonLabel() {
		let e = document.getElementById("startImageProcessBtn");
		if (!e) return;
		let t = e.querySelector("span:nth-of-type(2)");
		if (t) {
			let e = this.files.length, n = "Start Process";
			this.activeTool === "compress_photo_sign" ? n = "Compress" : this.activeTool === "passport_crop" ? n = "Passport Crop" : this.activeTool === "sign_clean_invert" ? n = "Clean Signature" : this.activeTool === "image_to_pdf" ? n = "Convert to PDF" : this.activeTool === "magic_color" ? n = "Apply Magic Color" : this.activeTool === "resize_convert" && (n = "Convert Format"), t.textContent = `${n} (${e} Files)`;
		}
	}
	_bindActions() {
		let e = document.getElementById("btnBrowseImageDir");
		e && e.addEventListener("click", () => this.handleBrowseFolder());
		let t = document.getElementById("btnAddImageFiles");
		t && t.addEventListener("click", () => this.handleAddFiles());
		let n = document.getElementById("btnRotateAllImages");
		n && n.addEventListener("click", () => this.handleRotateAll());
		let r = document.getElementById("btnClearImageQueue");
		r && r.addEventListener("click", () => this.handleClearQueue());
		let i = document.getElementById("btnFilterOversizedImages");
		i && i.addEventListener("click", () => this.handleFilterOversized());
		let a = document.getElementById("startImageProcessBtn");
		a && a.addEventListener("click", () => this.handleStartProcess());
	}
	_bindDropzone() {
		let e = document.getElementById("view-image-studio");
		e && (e.addEventListener("dragover", (e) => {
			e.preventDefault(), e.stopPropagation();
		}), e.addEventListener("drop", async (e) => {
			e.preventDefault(), e.stopPropagation();
			let t = Array.from(e.dataTransfer?.files || []).filter((e) => /\.(jpe?g|png|webp|bmp|gif)$/i.test(e.name));
			t.length === 0 ? r.show("Invalid Files", "Please drop image files (JPG, PNG, WebP) only.", "warning") : await this.loadDroppedFiles(t);
		}));
	}
	async handleBrowseFolder() {
		r.show("Opening Folder Picker", "Navigating Windows Explorer...", "info");
		try {
			let e = await d();
			if (!e.success) {
				e.cancelled || r.show("Folder Select Error", e.error || "Failed to select folder", "error");
				return;
			}
			let t = (e.files || []).filter((e) => /\.(jpe?g|png|webp|bmp|gif)$/i.test(e.name));
			if (t.length === 0) {
				r.show("No Images Found", "Selected directory contains 0 image files.", "warning");
				return;
			}
			await this.loadNativeFiles(t), r.show("Images Loaded", `${t.length} photos added to execution queue.`, "success");
		} catch (e) {
			r.show("Folder Error", e.message, "error");
		}
	}
	async handleAddFiles() {
		let e = document.createElement("input");
		e.type = "file", e.accept = "image/*,.jpg,.jpeg,.png,.webp,.bmp", e.multiple = !0, e.style.display = "none", e.addEventListener("change", async (t) => {
			let n = Array.from(t.target.files || []);
			n.length > 0 && await this.loadDroppedFiles(n), document.body.removeChild(e);
		}), document.body.appendChild(e), e.click();
	}
	async loadNativeFiles(e) {
		for (let t of e) {
			let e = t.url || (t.path ? `http://localhost:3000/api/serve-file?path=${encodeURIComponent(t.path)}` : null);
			this.files.push({
				id: `img_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
				name: t.name,
				path: t.path,
				size: t.size || 0,
				url: e,
				fileOrBlob: null,
				width: 0,
				height: 0,
				status: "ready"
			});
		}
		this.renderQueue();
	}
	async loadDroppedFiles(e) {
		for (let t of e) {
			let e = URL.createObjectURL(t);
			this.files.push({
				id: `img_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
				name: t.name,
				path: t.name,
				size: t.size,
				url: e,
				fileOrBlob: t,
				width: 0,
				height: 0,
				status: "ready"
			});
		}
		this.renderQueue(), r.show("Images Added", `${e.length} photos added to queue.`, "success");
	}
	renderQueue() {
		let e = document.getElementById("imageCardsGrid");
		if (e) {
			for (; e.firstChild;) e.removeChild(e.firstChild);
			if (this.files.length === 0) {
				let t = document.createElement("div");
				t.className = "col-span-full p-8 text-center bg-surface-container-lowest rounded-xl border border-surface-container-high/80 flex flex-col items-center gap-2";
				let n = document.createElement("span");
				n.className = "material-symbols-outlined text-[40px] text-primary opacity-60", n.textContent = "image", t.appendChild(n);
				let r = document.createElement("div");
				r.className = "font-headline-sm font-bold text-on-surface", r.textContent = "No Images in Studio Queue", t.appendChild(r);
				let i = document.createElement("div");
				i.className = "text-body-sm text-secondary", i.textContent = "Drag & drop student photos or signatures here or click \"Browse Directory\".", t.appendChild(i), e.appendChild(t), this._updateProcessButtonLabel();
			} else this.files.forEach((t, n) => {
				let r = document.createElement("div");
				r.className = "bg-surface-container-lowest rounded-xl border border-surface-container-high/80 p-2.5 flex flex-col justify-between hover:shadow-md transition-shadow group relative";
				let i = document.createElement("div");
				i.className = "absolute top-1.5 right-1.5 z-10 flex items-center gap-1";
				let a = document.createElement("button");
				a.type = "button", a.className = "w-5 h-5 rounded flex items-center justify-center bg-surface-container-lowest/90 text-outline hover:text-primary transition-colors shadow-xs cursor-pointer", a.title = "Rotate 90°";
				let o = document.createElement("span");
				o.className = "material-symbols-outlined text-[13px]", o.textContent = "rotate_right", a.appendChild(o), a.addEventListener("click", (e) => {
					e.stopPropagation(), this.rotateSingleFile(n);
				}), i.appendChild(a);
				let s = document.createElement("button");
				s.type = "button", s.className = "w-5 h-5 rounded flex items-center justify-center bg-surface-container-lowest/90 text-outline hover:text-error transition-colors shadow-xs cursor-pointer", s.title = "Remove";
				let c = document.createElement("span");
				c.className = "material-symbols-outlined text-[13px]", c.textContent = "close", s.appendChild(c), s.addEventListener("click", (e) => {
					e.stopPropagation(), this.removeFile(n);
				}), i.appendChild(s), r.appendChild(i);
				let l = document.createElement("div");
				if (l.className = "relative w-full h-24 rounded-lg bg-surface-container-low overflow-hidden mb-2 border border-surface-container-high/60 flex items-center justify-center", t.url) {
					let e = document.createElement("img");
					e.src = t.url, e.alt = t.name, e.className = "w-full h-full object-contain", l.appendChild(e);
				}
				r.appendChild(l);
				let u = document.createElement("div");
				u.className = "font-headline-sm text-[12px] font-bold text-on-surface truncate mb-1", u.title = t.name, u.textContent = t.name, r.appendChild(u);
				let d = /sign|signature|स्वाक्षरी/i.test(t.name), f = /photo|pic|passport|फोटो/i.test(t.name), p = d ? 20 : f ? 50 : 256, m = document.createElement("div");
				m.className = "bg-surface-container-low border border-surface-container-high/60 rounded-lg p-1.5 flex flex-col gap-0.5 font-mono-code text-[10px]";
				let h = document.createElement("div");
				h.className = "flex items-center justify-between text-outline";
				let g = Math.round(t.size / 1024);
				h.appendChild(document.createTextNode(`Size: ${g} KB`));
				let _ = document.createElement("span");
				_.className = d ? "text-amber-700 font-bold" : "text-primary font-bold", _.textContent = d ? "Sign" : f ? "Photo" : "Doc", h.appendChild(_), m.appendChild(h);
				let v = document.createElement("div");
				v.className = "flex items-center justify-between font-bold text-on-surface", v.appendChild(document.createTextNode("Target:"));
				let y = document.createElement("span");
				y.className = "text-primary font-bold", y.textContent = `< ${p} KB`, v.appendChild(y), m.appendChild(v), r.appendChild(m), e.appendChild(r);
			}), this._updateProcessButtonLabel();
		}
	}
	rotateSingleFile(e) {
		let t = this.files[e];
		if (!t || !t.url) return;
		let n = new Image();
		n.crossOrigin = "anonymous", n.onload = () => {
			an(n, 90).toBlob((e) => {
				t.url = URL.createObjectURL(e), t.size = e.size, t.fileOrBlob = e, this.renderQueue(), r.show("Image Rotated", `${t.name} rotated 90° clockwise.`, "info");
			}, "image/jpeg", .92);
		}, n.src = t.url;
	}
	removeFile(e) {
		this.files.splice(e, 1), this.renderQueue();
	}
	handleRotateAll() {
		this.files.forEach((e, t) => this.rotateSingleFile(t));
	}
	handleClearQueue() {
		this.files = [], this.renderQueue(), r.show("Queue Cleared", "Image workstation reset.", "info");
	}
	handleFilterOversized() {
		let e = this.files.length;
		this.files = this.files.filter((e) => e.size > 51200), this.renderQueue(), r.show("Filter Applied", `Kept ${this.files.length} oversized files (>50 KB) from ${e}.`, "info");
	}
	async handleStartProcess() {
		if (this.files.length === 0) {
			r.show("No Images", "Please add image files to process.", "warning");
			return;
		}
		if (this.isProcessing) return;
		this.isProcessing = !0;
		let e = this.activeTool;
		r.show("Processing Images", `Executing ${this._getToolDisplayName(e)} on ${this.files.length} files...`, "info");
		try {
			let t = 0;
			for (let n of this.files) {
				let r = n.fileOrBlob;
				if (!r && n.url && (r = await (await fetch(n.url)).blob()), r) {
					if (e === "compress_photo_sign") {
						let e = /sign|signature|स्वाक्षरी/i.test(n.name) ? 18 : 45, i = await on(r, e);
						this._downloadBlob(i.blob, `Compressed_${n.name}`), t++;
					} else if (e === "passport_crop") {
						let e = await on(await this._cropPassport(r), 48);
						this._downloadBlob(e.blob, `Passport_${n.name}`), t++;
					} else if (e === "sign_clean_invert") {
						let e = await on(r, 18, { filterMode: "sharp_contrast" });
						this._downloadBlob(e.blob, `Clean_Sign_${n.name}`), t++;
					} else if (e === "image_to_pdf") {
						let e = await r.arrayBuffer(), i = Ot([{
							bytes: new Uint8Array(e),
							width: 0,
							height: 0
						}], "portrait"), a = n.name.replace(/\.[a-zA-Z0-9]+$/, "") + ".pdf";
						this._downloadBlob(i, a), t++;
					} else if (e === "magic_color") {
						let e = await on(r, 240, { filterMode: "enhanced" });
						this._downloadBlob(e.blob, `Magic_${n.name}`), t++;
					} else {
						let e = await sn(r, "image/jpeg");
						this._downloadBlob(e.blob, `Converted_${n.name.replace(/\.[a-zA-Z0-9]+$/, ".jpg")}`), t++;
					}
				}
			}
			r.show("Process Complete!", `Successfully processed and saved ${t} files.`, "success");
		} catch (e) {
			r.show("Processing Error", e.message, "error");
		} finally {
			this.isProcessing = !1;
		}
	}
	async _cropPassport(e) {
		return new Promise((t, n) => {
			let r = new Image(), i = URL.createObjectURL(e);
			r.onload = () => {
				URL.revokeObjectURL(i);
				let e = document.createElement("canvas");
				e.width = 350, e.height = 450;
				let n = e.getContext("2d"), a = r.width / r.height, o = 350 / 450, s, c, l, u;
				a > o ? (u = r.height, l = r.height * o, s = (r.width - l) / 2, c = 0) : (l = r.width, u = r.width / o, s = 0, c = (r.height - u) / 2), n.drawImage(r, s, c, l, u, 0, 0, 350, 450), e.toBlob(t, "image/jpeg", .95);
			}, r.onerror = () => {
				URL.revokeObjectURL(i), n(/* @__PURE__ */ Error("Failed to load image for passport cropping"));
			}, r.src = i;
		});
	}
	_downloadBlob(e, t) {
		let n = URL.createObjectURL(e), r = document.createElement("a");
		r.href = n, r.download = t, r.style.display = "none", document.body.appendChild(r), r.click(), setTimeout(() => {
			document.body.removeChild(r), URL.revokeObjectURL(n);
		}, 1e3);
	}
};
function ln() {
	let e = new cn();
	return e.init(), e;
}
// src/libraries/document-matcher.js
var un = [
	{
		id: "12th-marksheet-passing-combined",
		outputName: "12TH MARKSHEET AND PASSING",
		shortcut: "12MP",
		patterns: [
			/\b12mp\b/i,
			/\b12tmp\b/i,
			/\b12(th)?\s*(mark|marksheet|मार्क|मार्कशीट).*(pass|passing|पास)\b/i,
			/\b12(th)?\s*(pass|passing|पास).*(mark|marksheet|मार्क|मार्कशीट)\b/i,
			/\b12(th)?\s*combined\b/i
		]
	},
	{
		id: "10th-marksheet-passing-combined",
		outputName: "10TH MARKSHEET AND PASSING",
		shortcut: "10MP",
		patterns: [
			/\b10mp\b/i,
			/\b10tmp\b/i,
			/\b10(th)?\s*(mark|marksheet|मार्क|मार्कशीट).*(pass|passing|पास)\b/i,
			/\b10(th)?\s*(pass|passing|पास).*(mark|marksheet|मार्क|मार्कशीट)\b/i,
			/\b10(th)?\s*combined\b/i
		]
	},
	{
		id: "12th-lc",
		outputName: "12TH LC",
		shortcut: "12LC",
		patterns: [
			/\b12lc\b/i,
			/\b12(th)?\s*lc\b/i,
			/\b12(th)?\s*leaving\b/i,
			/\b12(th)?\s*tc\b/i,
			/\bhsc\s*lc\b/i,
			/\bhsc\s*leaving\b/i,
			/12.*(एलसी|दाखला|tc)/i
		]
	},
	{
		id: "12th-marksheet",
		outputName: "12TH MARKSHEET",
		shortcut: "12M",
		patterns: [
			/\b12m\b/i,
			/\b12(th)?\s*(mark|marksheet|marskheet)\b/i,
			/\bhsc\s*(mark|marksheet)\b/i,
			/12.*(मार्क|मार्कशीट)/i
		]
	},
	{
		id: "12th-passing",
		outputName: "12TH PASSING CERTIFICATE",
		shortcut: "12P",
		patterns: [
			/\b12p\b/i,
			/\b12(th)?\s*(pass|passing|pasing)\b/i,
			/\bhsc\s*(pass|passing)\b/i,
			/12.*(पास|पासिंग)/i
		]
	},
	{
		id: "10th-lc",
		outputName: "10TH LC",
		shortcut: "10LC",
		patterns: [
			/\b10lc\b/i,
			/\b10l\b/i,
			/\b10(th)?\s*lc\b/i,
			/\b10(th)?\s*leaving\b/i,
			/\b10(th)?\s*tc\b/i,
			/\bssc\s*(lc|leaving|tc)\b/i,
			/10.*(एलसी|दाखला|tc)/i
		]
	},
	{
		id: "10th-marksheet",
		outputName: "10TH MARKSHEET",
		shortcut: "10M",
		patterns: [
			/\b10m\b/i,
			/\b10(th)?\s*(mark|marksheet|marskheet)\b/i,
			/\bssc\s*(mark|marksheet)\b/i,
			/10.*(मार्क|मार्कशीट)/i
		]
	},
	{
		id: "10th-passing",
		outputName: "10TH PASSING CERTIFICATE",
		shortcut: "10P",
		patterns: [
			/\b10p\b/i,
			/\b10(th)?\s*(pass|passing|pasing)\b/i,
			/\bssc\s*(pass|passing)\b/i,
			/10.*(पास|पासिंग)/i
		]
	},
	{
		id: "aadhaar-card",
		outputName: "AADHAAR CARD",
		shortcut: "ADR",
		patterns: [
			/\badr\b/i,
			/\b(aadhaar|aadhar|adhar|aadhhar)\b/i,
			/\buid\b/i,
			/आधार/i
		]
	},
	{
		id: "pan-card",
		outputName: "PAN CARD",
		shortcut: "PAN",
		patterns: [
			/\bpan\b/i,
			/\bpan\s*card\b/i,
			/पॅन/i
		]
	},
	{
		id: "photo",
		outputName: "PHOTO",
		shortcut: "PIC",
		patterns: [
			/\bpic\b/i,
			/\b(photo|photograph|picture)\b/i,
			/\bstudent\s*photo\b/i,
			/\bpassport\s*photo\b/i,
			/फोटो/i
		]
	},
	{
		id: "caste-certificate",
		outputName: "CASTE CERTIFICATE",
		shortcut: "CST",
		patterns: [
			/\bcst\b/i,
			/\bcast\b/i,
			/\bcaste\b/i,
			/\bjati\b/i,
			/जात/i
		]
	},
	{
		id: "validity-certificate",
		outputName: "VALIDITY CERTIFICATE",
		shortcut: "VLD",
		patterns: [
			/\bvld\b/i,
			/\bvalidity\b/i,
			/\bcaste\s*validity\b/i,
			/वैधता/i
		]
	},
	{
		id: "domicile-certificate",
		outputName: "DOMICILE CERTIFICATE",
		shortcut: "DOM",
		patterns: [
			/\bdom\b/i,
			/\bdomi\b/i,
			/\b(domicile|domocile|adhivas)\b/i,
			/अधिवास|रहिवासी/i
		]
	},
	{
		id: "nationality-certificate",
		outputName: "NATIONALITY CERTIFICATE",
		shortcut: "NAT",
		patterns: [
			/\bnat\b/i,
			/\bnati\b/i,
			/\bnationality\b/i,
			/राष्ट्रीयत्व/i
		]
	},
	{
		id: "income-certificate",
		outputName: "INCOME CERTIFICATE",
		shortcut: "INC",
		patterns: [
			/\binc\b/i,
			/\binco\b/i,
			/\b(income|incom|utpanna)\b/i,
			/उत्पन्न/i
		]
	},
	{
		id: "bank-passbook",
		outputName: "PASSBOOK BANK",
		shortcut: "BNK",
		patterns: [
			/\bbnk\b/i,
			/\bpass\b/i,
			/\b(passbook|pasbook|bank\s*passbook)\b/i,
			/पासबुक|बँक/i
		]
	},
	{
		id: "attempt-certificate",
		outputName: "ATTEMPT CERTIFICATE",
		shortcut: "ATM",
		patterns: [
			/\batm\b/i,
			/\b(attempt|atempt|attmpt)\b/i,
			/अटेम्प्ट|प्रयत्न/i
		]
	},
	{
		id: "birth-certificate",
		outputName: "BIRTH CERTIFICATE",
		shortcut: "BRT",
		patterns: [
			/\bbrt\b/i,
			/\bbir\b/i,
			/\b(birth|janma)\b/i,
			/जन्म/i
		]
	},
	{
		id: "bonafide-certificate",
		outputName: "BONAFIDE CERTIFICATE",
		shortcut: "BNF",
		patterns: [
			/\bbnf\b/i,
			/\bbona\b/i,
			/\b(bonafide|bonafied|bonafidee)\b/i,
			/बोनाफाईड|बोनाफाइड/i
		]
	},
	{
		id: "gap-certificate",
		outputName: "GAP CERTIFICATE",
		shortcut: "GAP",
		patterns: [
			/\bgap\b/i,
			/\bgap\s*certificate\b/i,
			/\bgap\s*affidavit\b/i,
			/गॅप/i
		]
	},
	{
		id: "self-declaration",
		outputName: "SELF DECLARATION",
		shortcut: "SLF",
		patterns: [
			/\bslf\b/i,
			/\bself\b/i,
			/\bself\s*declaration\b/i,
			/\bsvataha\b/i,
			/स्वयं/i
		]
	},
	{
		id: "parent-declaration",
		outputName: "PARENT DECLARATION",
		shortcut: "PAR",
		patterns: [
			/\bpar\b/i,
			/\bpart\b/i,
			/\b(parent|palak)\b/i,
			/\bparent\s*declaration\b/i,
			/पालक/i
		]
	},
	{
		id: "apaar-id",
		outputName: "APAAR ID",
		shortcut: "APAAR",
		patterns: [
			/\bapaar\b/i,
			/\bapaar\s*id\b/i,
			/\babc\s*id\b/i,
			/\babc\b/i,
			/अपार/i
		]
	},
	{
		id: "degree-certificate",
		outputName: "DEGREE CERTIFICATE",
		shortcut: "DEG",
		patterns: [
			/\bdeg\b/i,
			/\bdegree\b/i,
			/\bdegree\s*certificate\b/i,
			/पदवी/i
		]
	},
	{
		id: "registration-certificate",
		outputName: "REGISTRATION CERTIFICATE",
		shortcut: "REG",
		patterns: [
			/\breg\b/i,
			/\bregistration\b/i,
			/\bregistration\s*certificate\b/i,
			/नोंदणी/i
		]
	},
	{
		id: "ration-card",
		outputName: "RATION CARD",
		shortcut: "RAT",
		patterns: [
			/\brat\b/i,
			/\bration\b/i,
			/\bration\s*card\b/i,
			/रेशन/i
		]
	}
];
function dn(e, t = null) {
	if (!e || typeof e != "string") return {
		docType: null,
		percentage: 0,
		badgeText: "Needs Input ✏️",
		badgeClass: "matchNeutral",
		status: "none"
	};
	let n = e.trim().toLowerCase(), r = n.replace(/[-_.]+/g, " ");
	for (let e of un) if (n === e.shortcut.toLowerCase() || r.trim() === e.shortcut.toLowerCase()) return {
		docType: e.outputName,
		percentage: 100,
		badgeText: `100% Match: ${e.outputName}`,
		badgeClass: "matchGreen",
		status: "exact"
	};
	if (t) {
		for (let [e, r] of Object.entries(t)) if (Array.isArray(r)) {
			for (let t of r) if (n === t.toLowerCase().trim()) return {
				docType: e,
				percentage: 100,
				badgeText: `100% Match: ${e}`,
				badgeClass: "matchGreen",
				status: "exact"
			};
		}
	}
	for (let e of un) for (let t of e.patterns) if (t.test(n) || t.test(r)) return {
		docType: e.outputName,
		percentage: 100,
		badgeText: `100% Match: ${e.outputName}`,
		badgeClass: "matchGreen",
		status: "pattern"
	};
	if (t) {
		for (let [e, r] of Object.entries(t)) if (Array.isArray(r)) for (let t of r) {
			let r = t.toLowerCase().trim();
			if (r.length > 2 && n.includes(r)) return {
				docType: e,
				percentage: 90,
				badgeText: `90% Match: ${e}`,
				badgeClass: "matchYellow",
				status: "custom"
			};
		}
	}
	return {
		docType: null,
		percentage: 0,
		badgeText: "Needs Input ✏️",
		badgeClass: "matchNeutral",
		status: "none"
	};
}
({ ...Ae });
function fn(e) {
	if (!e || typeof e != "string") return "";
	let t = dn(e);
	if (t && t.docType) return t.docType;
	let n = e.replace(/\.[^/.]+$/, "");
	return n = n.replace(/\s*\(p\.\d+\)/i, ""), n.trim().toUpperCase();
}
function pn(e) {
	if (!e || typeof e != "string") return "";
	let t = e.replace(/\.[^/.]+$/, "").trim(), n = dn(t);
	if (n && n.docType) {
		let e = n.docType, r = t, i = RegExp(`^${e}\\b`, "i");
		if (i.test(r) ? r = r.replace(i, "").trim() : e.split(/\s+/).forEach((e) => {
			if (e.length > 2) {
				let t = RegExp(`\\b${e}\\b`, "gi");
				r = r.replace(t, "").trim();
			}
		}), r = r.replace(/^[-_.\s]+|[-_.\s]+$/g, "").trim(), r.length >= 3) return r;
	}
	return t;
}
function mn(e, t = []) {
	return !Array.isArray(e) || e.length === 0 ? [] : !Array.isArray(t) || t.length === 0 ? [...e] : [...e].sort((e, n) => {
		let r = e.docType || fn(e.label || e.name), i = n.docType || fn(n.label || n.name), a = t.findIndex((e) => {
			let t = e.toUpperCase(), n = r.toUpperCase();
			return t === n || n.includes(t) || t.includes(n);
		}), o = t.findIndex((e) => {
			let t = e.toUpperCase(), n = i.toUpperCase();
			return t === n || n.includes(t) || t.includes(n);
		});
		return a === -1 && (a = 9999), o === -1 && (o = 9999), a === o ? (e.pageNumber || 1) - (n.pageNumber || 1) : a - o;
	});
}
// src/ui/print-studio-ui.js
var hn = class {
	constructor() {
		this.presets = { ...Ae }, this.activePresetKey = "MAHA DBT FORM", this.documents = [], this.activeDocIndex = 0, this.zoomLevel = 100;
	}
	init() {
		this._seedDemoDocumentsIfEmpty(), this._bindControls(), this.renderPresetSelector(), this.renderDocumentList(), this.renderActivePreview(), this.renderThumbnails(), console.info("[DocMitra Print Studio] Print Studio UI manager initialized.");
	}
	_seedDemoDocumentsIfEmpty() {
		if (this.documents.length === 0) {
			let e = [
				{
					name: "10TH MARKSHEET Vijay Ramesh Yadav.pdf",
					docType: "10TH MARKSHEET",
					studentName: "VIJAY RAMESH YADAV",
					authority: "MAHARASHTRA STATE BOARD",
					docId: "MSB-2024-098231",
					date: "12-JUNE-2024"
				},
				{
					name: "12TH MARKSHEET Vijay Ramesh Yadav.pdf",
					docType: "12TH MARKSHEET",
					studentName: "VIJAY RAMESH YADAV",
					authority: "MAHARASHTRA STATE BOARD",
					docId: "MSB-2026-114920",
					date: "21-MAY-2026"
				},
				{
					name: "12TH LC Vijay Ramesh Yadav.pdf",
					docType: "12TH LC",
					studentName: "VIJAY RAMESH YADAV",
					authority: "KIRTI M. DOONGURSEE COLLEGE",
					docId: "LC-2026-8831",
					date: "04-JUNE-2026"
				},
				{
					name: "AADHAAR CARD Vijay Ramesh Yadav.pdf",
					docType: "AADHAAR CARD",
					studentName: "VIJAY RAMESH YADAV",
					authority: "UNIQUE IDENTIFICATION AUTHORITY OF INDIA",
					docId: "UID-XXXX-XXXX-9021",
					date: "VERIFIED"
				},
				{
					name: "DOMICILE CERTIFICATE Vijay Ramesh Yadav.pdf",
					docType: "DOMICILE CERTIFICATE",
					studentName: "VIJAY RAMESH YADAV",
					authority: "TAHSILDAR OFFICE MUMBAI",
					docId: "REV-MAHA-2025-4412",
					date: "14-AUG-2025"
				},
				{
					name: "INCOME CERTIFICATE Vijay Ramesh Yadav.pdf",
					docType: "INCOME CERTIFICATE",
					studentName: "VIJAY RAMESH YADAV",
					authority: "TAHSILDAR OFFICE MUMBAI",
					docId: "INC-2026-098214",
					date: "02-APR-2026"
				},
				{
					name: "CASTE CERTIFICATE Vijay Ramesh Yadav.pdf",
					docType: "CASTE CERTIFICATE",
					studentName: "VIJAY RAMESH YADAV",
					authority: "SUB DIVISIONAL OFFICER (SDO)",
					docId: "CST-MAHA-2022-771",
					date: "19-OCT-2022"
				},
				{
					name: "PASSBOOK BANK Vijay Ramesh Yadav.pdf",
					docType: "PASSBOOK BANK",
					studentName: "VIJAY RAMESH YADAV",
					authority: "STATE BANK OF INDIA",
					docId: "SBI-A/C-XXXX9812",
					date: "ACTIVE"
				}
			];
			this.documents = e.map((e, t) => ({
				id: `print_doc_${t + 1}`,
				name: e.name,
				path: e.name,
				docType: e.docType,
				studentName: e.studentName,
				authority: e.authority,
				docId: e.docId,
				date: e.date,
				pageNumber: 1,
				totalPages: 1,
				rotation: 0,
				status: "queued"
			}));
		}
	}
	_bindControls() {
		let e = document.getElementById("sequencePresetSelect");
		e && e.addEventListener("change", (e) => {
			this.activePresetKey = e.target.value;
			let t = document.getElementById("activeSeqLabel");
			t && (t.textContent = this.activePresetKey), r.show("Preset Selected", this.activePresetKey, "info");
		});
		let t = document.getElementById("browseBtn");
		t && t.addEventListener("click", () => this.handleBrowseFolder());
		let n = document.getElementById("addAutoSeqBtn");
		n && n.addEventListener("click", () => this.handleAutoOrder());
		let i = document.getElementById("addAsIsBtn");
		i && i.addEventListener("click", () => {
			r.show("Natural Order Kept", "Queue preserved as loaded.", "info");
		});
		let a = document.getElementById("btnSavePreset");
		a && a.addEventListener("click", () => {
			r.show("Preset Saved", `Saved order for ${this.activePresetKey}`, "success");
		}), [document.getElementById("clearQueueBtn"), document.getElementById("dockClearBtn")].forEach((e) => {
			e && e.addEventListener("click", () => this.handleClearQueue());
		});
		let o = document.getElementById("zoomInBtn"), s = document.getElementById("zoomOutBtn"), c = document.getElementById("fitScreenBtn");
		o && o.addEventListener("click", () => {
			this.zoomLevel = Math.min(200, this.zoomLevel + 10), this._updateZoom();
		}), s && s.addEventListener("click", () => {
			this.zoomLevel = Math.max(50, this.zoomLevel - 10), this._updateZoom();
		}), c && c.addEventListener("click", () => {
			this.zoomLevel = 100, this._updateZoom();
		});
		let l = document.getElementById("prevPageBtn"), u = document.getElementById("nextPageBtn");
		l && l.addEventListener("click", () => {
			this.activeDocIndex > 0 && (this.activeDocIndex--, this.renderActivePreview(), this.renderThumbnails());
		}), u && u.addEventListener("click", () => {
			this.activeDocIndex < this.documents.length - 1 && (this.activeDocIndex++, this.renderActivePreview(), this.renderThumbnails());
		});
		let d = document.getElementById("primaryPrintBtn");
		d && d.addEventListener("click", () => this.handlePrint());
	}
	_updateZoom() {
		let e = document.getElementById("zoomLevelDisplay");
		e && (e.textContent = `${this.zoomLevel}%`);
		let t = document.getElementById("a4Sheet");
		t && (t.style.transform = `scale(${this.zoomLevel / 100})`, t.style.transformOrigin = "top center", t.style.transition = "transform 0.2s ease-out");
	}
	renderPresetSelector() {
		let e = document.getElementById("sequencePresetSelect");
		if (e) {
			for (; e.firstChild;) e.removeChild(e.firstChild);
			Object.keys(this.presets).forEach((t) => {
				let n = document.createElement("option");
				n.value = t, n.textContent = t, t === this.activePresetKey && (n.selected = !0), e.appendChild(n);
			});
		}
	}
	handleAutoOrder() {
		let e = this.presets[this.activePresetKey] || [];
		this.documents = mn(this.documents, e), this.activeDocIndex = 0, this.renderDocumentList(), this.renderActivePreview(), this.renderThumbnails(), r.show("Sequence Applied", `Ordered according to ${this.activePresetKey} criteria.`, "success");
	}
	async handleBrowseFolder() {
		r.show("Opening Folder Picker", "Navigating Windows Explorer...", "info");
		try {
			let e = await d();
			if (!e.success) {
				e.cancelled || r.show("Folder Select Error", e.error || "Failed to select folder", "error");
				return;
			}
			let t = e.files || [];
			if (t.length === 0) {
				r.show("No Files Found", "Selected directory contains 0 files.", "warning");
				return;
			}
			this.documents = t.map((e, t) => {
				let n = fn(e.name), r = pn(e.name);
				return {
					id: `print_doc_${Date.now()}_${t}`,
					name: e.name,
					path: e.path,
					docType: n || e.name,
					studentName: r || "Student",
					authority: "VERIFIED ISSUING AUTHORITY",
					docId: `DOC-${Date.now().toString().slice(-6)}`,
					date: "ACTIVE",
					pageNumber: 1,
					totalPages: 1,
					rotation: 0,
					status: "queued"
				};
			}), this.activeDocIndex = 0, this.renderDocumentList(), this.renderActivePreview(), this.renderThumbnails(), r.show("Documents Loaded", `${this.documents.length} files added to Print Studio.`, "success");
		} catch (e) {
			r.show("Folder Error", e.message, "error");
		}
	}
	handleClearQueue() {
		this.documents = [], this.activeDocIndex = 0, this.renderDocumentList(), this.renderActivePreview(), this.renderThumbnails(), r.show("Queue Reset", "Print queue cleared.", "info");
	}
	handlePrint() {
		this.documents.length === 0 ? r.show("Print Queue Empty", "Please load documents first.", "warning") : (r.show("Spooling Documents", `Sending ${this.documents.length} pages to Windows Print Spooler...`, "info"), setTimeout(() => {
			window.print();
		}, 500));
	}
	renderDocumentList() {
		let e = document.getElementById("documentList"), t = document.getElementById("queueCounterBadge");
		if (t && (t.textContent = `${this.documents.length} Documents`), e) {
			for (; e.firstChild;) e.removeChild(e.firstChild);
			this.documents.forEach((t, n) => {
				let i = n === this.activeDocIndex, a = document.createElement("div");
				a.className = `p-3 rounded-lg border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${i ? "bg-surface-container-high border-primary ring-1 ring-primary/40 shadow-xs" : "bg-surface-container-lowest border-outline-variant/30 hover:bg-surface-container-low"}`, a.addEventListener("click", () => {
					this.activeDocIndex = n, this.renderDocumentList(), this.renderActivePreview(), this.renderThumbnails();
				});
				let o = document.createElement("div");
				o.className = "flex items-center gap-2.5 min-w-0 flex-1";
				let s = document.createElement("span");
				s.className = i ? "w-6 h-6 rounded bg-primary text-on-primary font-mono-code text-[11px] font-bold flex items-center justify-center shrink-0" : "w-6 h-6 rounded bg-surface-container text-secondary font-mono-code text-[11px] font-medium flex items-center justify-center shrink-0", s.textContent = String(n + 1), o.appendChild(s);
				let c = document.createElement("div");
				c.className = "flex flex-col min-w-0";
				let l = document.createElement("span");
				l.className = "font-label-md font-bold text-on-surface truncate", l.textContent = t.docType, c.appendChild(l);
				let u = document.createElement("span");
				u.className = "text-[10px] font-mono-code text-secondary truncate", u.textContent = t.name, c.appendChild(u), o.appendChild(c), a.appendChild(o);
				let d = document.createElement("div");
				d.className = "flex items-center gap-1 shrink-0";
				let f = document.createElement("button");
				f.type = "button", f.className = "p-1 text-secondary hover:text-primary rounded hover:bg-surface-container transition-colors cursor-pointer", f.title = "Rotate 90°";
				let p = document.createElement("span");
				p.className = "material-symbols-outlined text-[15px]", p.textContent = "rotate_right", f.appendChild(p), f.addEventListener("click", (e) => {
					e.stopPropagation(), t.rotation = (t.rotation + 90) % 360, this.renderActivePreview(), r.show("Rotated", `${t.docType} rotated 90°.`, "info");
				}), d.appendChild(f);
				let m = document.createElement("button");
				m.type = "button", m.className = "p-1 text-secondary hover:text-error rounded hover:bg-error-container/40 transition-colors cursor-pointer", m.title = "Remove";
				let h = document.createElement("span");
				h.className = "material-symbols-outlined text-[15px]", h.textContent = "close", m.appendChild(h), m.addEventListener("click", (e) => {
					e.stopPropagation(), this.documents.splice(n, 1), this.activeDocIndex >= this.documents.length && (this.activeDocIndex = Math.max(0, this.documents.length - 1)), this.renderDocumentList(), this.renderActivePreview(), this.renderThumbnails();
				}), d.appendChild(m), a.appendChild(d), e.appendChild(a);
			});
		}
	}
	renderActivePreview() {
		let e = this.documents[this.activeDocIndex], t = this.documents.length, n = document.getElementById("pageStepLabel"), r = document.getElementById("previewPageIndicator");
		if (n && (n.textContent = `PAGE ${this.activeDocIndex + 1} OF ${Math.max(1, t)}`), r && (r.textContent = `Page ${this.activeDocIndex + 1} of ${Math.max(1, t)}`), !e) return;
		let i = document.getElementById("sheetMainTitle"), a = document.getElementById("sheetSubTitle"), o = document.getElementById("docCodeDisplay"), s = document.getElementById("paramAuthority"), c = document.getElementById("paramDocId"), l = document.getElementById("paramIssueDate");
		i && (i.textContent = e.docType), a && (a.textContent = `${e.studentName} • ADMISSION DOSSIER`), o && (o.textContent = `DM-CERT-${String(this.activeDocIndex + 1).padStart(3, "0")}`), s && (s.textContent = e.authority || "GOVERNMENT OF MAHARASHTRA"), c && (c.textContent = e.docId || "DOC-VERIFIED-01"), l && (l.textContent = e.date || "ACTIVE");
		let u = document.getElementById("a4Sheet");
		u && (u.style.transform = `scale(${this.zoomLevel / 100}) rotate(${e.rotation || 0}deg)`);
	}
	renderThumbnails() {
		let e = document.getElementById("thumbStrip");
		if (e) {
			for (; e.firstChild;) e.removeChild(e.firstChild);
			this.documents.forEach((t, n) => {
				let r = n === this.activeDocIndex, i = document.createElement("button");
				i.type = "button", i.className = `thumb-btn flex flex-col items-center gap-1 p-1 rounded-lg transition-all shrink-0 cursor-pointer ${r ? "bg-primary-container text-on-primary ring-2 ring-primary shadow-xs" : "bg-surface-container-low hover:bg-surface-container text-on-surface"}`, i.addEventListener("click", () => {
					this.activeDocIndex = n, this.renderDocumentList(), this.renderActivePreview(), this.renderThumbnails();
				});
				let a = document.createElement("div");
				a.className = "w-10 h-14 bg-surface-container-lowest rounded border border-outline-variant/40 flex items-center justify-center";
				let o = document.createElement("span");
				o.className = "material-symbols-outlined text-[18px] text-primary", o.textContent = "description", a.appendChild(o), i.appendChild(a);
				let s = document.createElement("span");
				s.className = "font-mono-code text-[10px] font-bold", s.textContent = `p.${n + 1}`, i.appendChild(s), e.appendChild(i);
			});
		}
	}
};
function gn() {
	let e = new hn();
	return e.init(), e;
}
// src/ui/followup-ui.js
var _n = class {
	constructor() {
		this.items = [], this.searchQuery = "";
	}
	init() {
		this._seedDemoDataIfEmpty(), this.items = Qe(), this._bindControls(), this.renderTable(), console.info("[DocMitra Follow-up Desk] Follow-up UI manager initialized.");
	}
	_seedDemoDataIfEmpty() {
		if (Qe().length === 0) {
			let e = at(), t = ot(2);
			$e([
				{
					id: "fu_demo_1",
					folderName: "Vijay_Ramesh_Yadav",
					studentName: "Vijay Ramesh Yadav",
					rollNo: "FYJC-2026-084",
					phone: "+91 98231 44510",
					documentName: "12TH LEAVING CERTIFICATE (LC)",
					promisedDate: "2026-11-18",
					folderPath: "E:\\College\\Admission_2026\\FYJC\\Vijay_Ramesh_Yadav",
					note: "Original LC submitted at junior college, requested 3 days grace period.",
					status: "pending",
					createdAt: Date.now() - 432e6
				},
				{
					id: "fu_demo_2",
					folderName: "Aarti_Suresh_Patil",
					studentName: "Aarti Suresh Patil",
					rollNo: "ENGG-2026-102",
					phone: "+91 98192 33419",
					documentName: "DOMICILE CERTIFICATE",
					promisedDate: e,
					folderPath: "E:\\College\\Admission_2026\\Degree\\Aarti_Suresh_Patil",
					note: "MahaOnline application token attached, awaiting digital signature.",
					status: "pending",
					createdAt: Date.now() - 1728e5
				},
				{
					id: "fu_demo_3",
					folderName: "Rahul_Shinde",
					studentName: "Rahul Tanaji Shinde",
					rollNo: "DSE-2026-045",
					phone: "+91 97654 22108",
					documentName: "CASTE VALIDITY CERTIFICATE",
					promisedDate: t,
					folderPath: "E:\\College\\Admission_2026\\DSE\\Rahul_Shinde",
					note: "Scrutiny committee hearing scheduled this week.",
					status: "pending",
					createdAt: Date.now() - 864e5
				},
				{
					id: "fu_demo_4",
					folderName: "Sneha_Anand_More",
					studentName: "Sneha Anand More",
					rollNo: "FYJC-2026-192",
					phone: "+91 94220 88192",
					documentName: "INCOME CERTIFICATE (TAHSILDAR)",
					promisedDate: t,
					folderPath: "E:\\College\\Admission_2026\\FYJC\\Sneha_Anand_More",
					note: "Tahsildar verification pending.",
					status: "pending",
					createdAt: Date.now()
				}
			]);
		}
	}
	_bindControls() {
		let e = document.getElementById("inputFollowupSearch");
		e && e.addEventListener("input", (e) => {
			this.searchQuery = (e.target.value || "").trim().toLowerCase(), this.renderTable();
		});
		let t = document.getElementById("btnOpenBatchDirFollowup");
		t && t.addEventListener("click", () => this.handleOpenBatchDirectory());
	}
	async handleOpenBatchDirectory() {
		r.show("Opening Folder Picker", "Navigating Windows Explorer...", "info");
		try {
			let e = await d();
			if (!e.success) {
				e.cancelled || r.show("Folder Select Error", e.error || "Failed to select folder", "error");
				return;
			}
			r.show("Batch Directory Loaded", e.path || "Directory opened", "success");
		} catch (e) {
			r.show("Folder Error", e.message, "error");
		}
	}
	renderTable() {
		let e = document.getElementById("followupTableBody");
		if (!e) return;
		for (; e.firstChild;) e.removeChild(e.firstChild);
		let t = this.items.filter((e) => {
			if (e.status === "resolved") return !1;
			if (!this.searchQuery) return !0;
			let t = this.searchQuery;
			return e.studentName?.toLowerCase().includes(t) || e.rollNo?.toLowerCase().includes(t) || e.phone?.includes(t) || e.documentName?.toLowerCase().includes(t) || e.folderName?.toLowerCase().includes(t);
		});
		if (t.length === 0) {
			let t = document.createElement("tr"), n = document.createElement("td");
			n.colSpan = 5, n.className = "py-8 text-center text-secondary", n.textContent = "No pending follow-up records found matching criteria.", t.appendChild(n), e.appendChild(t);
		} else t.forEach((t) => {
			let n = document.createElement("tr");
			n.className = "hover:bg-surface-container-low transition-colors";
			let i = document.createElement("td");
			i.className = "py-3.5 px-space-md";
			let a = document.createElement("div");
			a.className = "font-headline-sm text-headline-sm font-bold text-on-surface", a.textContent = t.studentName, i.appendChild(a);
			let o = document.createElement("div");
			o.className = "font-mono-code text-label-sm text-secondary font-medium", o.textContent = `${t.rollNo || "REG-2026"} • ${t.phone || "+91 98XXX XXXXX"}`, i.appendChild(o), n.appendChild(i);
			let s = document.createElement("td");
			s.className = "py-3.5 px-space-md";
			let c = document.createElement("span");
			c.className = "inline-flex items-center gap-1 px-2.5 py-1 rounded bg-error-container text-on-error-container font-label-sm text-label-sm font-bold";
			let l = document.createElement("span");
			l.className = "material-symbols-outlined text-[15px]", l.textContent = "error", c.appendChild(l);
			let u = document.createTextNode(` ${t.documentName}`);
			c.appendChild(u), s.appendChild(c), n.appendChild(s);
			let d = document.createElement("td");
			d.className = "py-3.5 px-space-md";
			let f = rt(t.promisedDate), p = document.createElement("div");
			p.className = f === "overdue" ? "font-mono-code font-bold text-error" : f === "today" ? "font-mono-code font-bold text-amber-700" : "font-mono-code font-bold text-emerald-700", p.textContent = it(t.promisedDate), d.appendChild(p);
			let m = document.createElement("span");
			f === "overdue" ? (m.className = "text-[10px] font-bold uppercase tracking-wider text-error bg-error-container/40 px-1.5 py-0.5 rounded", m.textContent = "OVERDUE") : f === "today" ? (m.className = "text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded", m.textContent = "DUE TODAY") : (m.className = "text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded", m.textContent = "UPCOMING"), d.appendChild(m), n.appendChild(d);
			let h = document.createElement("td");
			h.className = "py-3.5 px-space-md";
			let g = document.createElement("div");
			g.className = "flex items-center gap-1.5 text-secondary font-mono-code text-[11px]";
			let _ = document.createElement("span");
			_.className = "material-symbols-outlined text-[15px] text-primary shrink-0", _.textContent = "folder", g.appendChild(_);
			let v = document.createElement("span");
			v.className = "truncate max-w-[200px] text-on-surface font-semibold", v.textContent = t.folderPath || t.folderName, v.title = t.folderPath || t.folderName, g.appendChild(v);
			let y = document.createElement("button");
			y.type = "button", y.className = "ml-1 text-primary hover:text-primary-container inline-flex items-center cursor-pointer", y.title = "Open Folder";
			let b = document.createElement("span");
			b.className = "material-symbols-outlined text-[15px]", b.textContent = "open_in_new", y.appendChild(b), y.addEventListener("click", async () => {
				try {
					t.folderPath && (await fetch(`http://localhost:3000/api/open-folder?path=${encodeURIComponent(t.folderPath)}`), r.show("Folder Opened", t.folderPath, "info"));
				} catch {
					r.show("Open Folder", t.folderName, "info");
				}
			}), g.appendChild(y), h.appendChild(g), n.appendChild(h);
			let x = document.createElement("td");
			x.className = "py-3.5 px-space-md text-right";
			let S = document.createElement("div");
			S.className = "flex items-center justify-end gap-1.5";
			let C = document.createElement("button");
			C.type = "button", C.className = "h-8 px-space-sm rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-label-sm font-semibold flex items-center gap-1 shadow-xs cursor-pointer", C.title = "Send WhatsApp Notification";
			let w = document.createElement("span");
			w.className = "material-symbols-outlined text-[14px]", w.textContent = "chat", C.appendChild(w), C.appendChild(document.createTextNode("WhatsApp")), C.addEventListener("click", () => {
				this.sendWhatsApp(t);
			}), S.appendChild(C);
			let T = document.createElement("button");
			T.type = "button", T.className = "h-8 px-space-sm rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-sm font-semibold flex items-center gap-1 transition-colors cursor-pointer", T.title = "Copy Marathi Admission Notice";
			let E = document.createElement("span");
			E.className = "material-symbols-outlined text-[14px] text-secondary", E.textContent = "content_copy", T.appendChild(E), T.appendChild(document.createTextNode("Copy Notice")), T.addEventListener("click", () => {
				this.copyNoticeToClipboard(t);
			}), S.appendChild(T);
			let D = document.createElement("button");
			D.type = "button", D.className = "h-8 px-space-sm rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-on-primary font-label-sm font-semibold flex items-center gap-1 transition-colors cursor-pointer", D.title = "Mark Document Received";
			let O = document.createElement("span");
			O.className = "material-symbols-outlined text-[14px]", O.textContent = "check_circle", D.appendChild(O), D.appendChild(document.createTextNode("Received")), D.addEventListener("click", () => {
				this.markItemResolved(t);
			}), S.appendChild(D), x.appendChild(S), n.appendChild(x), e.appendChild(n);
		});
	}
	generateMarathiNotice(e) {
		let t = it(e.promisedDate);
		return `सस्नेह नमस्कार,
विद्यार्थी नाव: ${e.studentName} (${e.rollNo || "Admission 2026"})

आपल्या महाराष्ट्र शैक्षणिक प्रवेश प्रक्रियेसाठी खालील आवश्यक कागदपत्र अद्याप महाविद्यालयात प्रलंबित आहे:
📄 कागदपत्र: *${e.documentName}*
📅 अंतिम मुदत: *${t}*

कृपया सदर मूळ अथवा साक्षांकित प्रत दिलेल्या मुदतीपूर्वी प्रवेश विभागाकडे सादर करावी, जेणेकरून आपला प्रवेश अंतिम निश्चित होईल.

- प्रवेश विभाग (Admission Office)
(DocMitra Administrative Workstation)`;
	}
	copyNoticeToClipboard(e) {
		let t = this.generateMarathiNotice(e);
		navigator.clipboard.writeText(t), r.show("सूचना कॉपी झाली", `Notification for ${e.studentName} copied to clipboard.`, "success");
	}
	sendWhatsApp(e) {
		let t = this.generateMarathiNotice(e), n = (e.phone || "").replace(/[^0-9]/g, ""), i = n.length >= 10 ? `https://wa.me/${n}?text=${encodeURIComponent(t)}` : `https://wa.me/?text=${encodeURIComponent(t)}`;
		window.open(i, "_blank"), r.show("WhatsApp उघडत आहे", `Opening WhatsApp for ${e.studentName}...`, "info");
	}
	markItemResolved(e) {
		tt(e.folderName, e.documentName), e.status = "resolved", this.renderTable(), r.show("कागदपत्र प्राप्त!", `${e.documentName} for ${e.studentName} marked as received.`, "success");
	}
};
function vn() {
	let e = new _n();
	return e.init(), e;
}
// node_modules/write-excel-file/modules/export/convertFileContentToUint8ArrayUniversal.js
function yn(e) {
	if (e instanceof Blob) return bn(e);
	throw Error("Unsupported file content type. Expected a `Blob`");
}
function bn(e) {
	return e.arrayBuffer().then(function(e) {
		return new Uint8Array(e);
	});
}
// node_modules/fflate/esm/browser.js
var xn = {}, Sn = (function(e, t, n, r, i) {
	var a = new Worker(xn[t] || (xn[t] = URL.createObjectURL(new Blob([e + ";addEventListener(\"error\",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})"], { type: "text/javascript" }))));
	return a.onmessage = function(e) {
		var t = e.data, n = t.$e$;
		if (n) {
			var r = Error(n[0]);
			r.code = n[1], r.stack = n[2], i(r, null);
		} else i(null, t);
	}, a.postMessage(n, r), a;
}), J = Uint8Array, Cn = Uint16Array, wn = Int32Array, Tn = new J([
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	1,
	1,
	1,
	1,
	2,
	2,
	2,
	2,
	3,
	3,
	3,
	3,
	4,
	4,
	4,
	4,
	5,
	5,
	5,
	5,
	0,
	0,
	0,
	0
]), En = new J([
	0,
	0,
	0,
	0,
	1,
	1,
	2,
	2,
	3,
	3,
	4,
	4,
	5,
	5,
	6,
	6,
	7,
	7,
	8,
	8,
	9,
	9,
	10,
	10,
	11,
	11,
	12,
	12,
	13,
	13,
	0,
	0
]), Dn = new J([
	16,
	17,
	18,
	0,
	8,
	7,
	9,
	6,
	10,
	5,
	11,
	4,
	12,
	3,
	13,
	2,
	14,
	1,
	15
]), On = function(e, t) {
	for (var n = new Cn(31), r = 0; r < 31; ++r) n[r] = t += 1 << e[r - 1];
	for (var i = new wn(n[30]), r = 1; r < 30; ++r) for (var a = n[r]; a < n[r + 1]; ++a) i[a] = a - n[r] << 5 | r;
	return {
		b: n,
		r: i
	};
}, kn = On(Tn, 2), An = kn.b, jn = kn.r;
An[28] = 258, jn[258] = 28;
for (var Mn = On(En, 0), Nn = Mn.b, Pn = Mn.r, Fn = new Cn(32768), Y = 0; Y < 32768; ++Y) {
	var In = (Y & 43690) >> 1 | (Y & 21845) << 1;
	In = (In & 52428) >> 2 | (In & 13107) << 2, In = (In & 61680) >> 4 | (In & 3855) << 4, Fn[Y] = ((In & 65280) >> 8 | (In & 255) << 8) >> 1;
}
for (var Ln = (function(e, t, n) {
	for (var r = e.length, i = 0, a = new Cn(t); i < r; ++i) e[i] && ++a[e[i] - 1];
	var o = new Cn(t);
	for (i = 1; i < t; ++i) o[i] = o[i - 1] + a[i - 1] << 1;
	var s;
	if (n) {
		s = new Cn(1 << t);
		var c = 15 - t;
		for (i = 0; i < r; ++i) if (e[i]) for (var l = i << 4 | e[i], u = t - e[i], d = o[e[i] - 1]++ << u, f = d | (1 << u) - 1; d <= f; ++d) s[Fn[d] >> c] = l;
	} else for (s = new Cn(r), i = 0; i < r; ++i) e[i] && (s[i] = Fn[o[e[i] - 1]++] >> 15 - e[i]);
	return s;
}), Rn = new J(288), Y = 0; Y < 144; ++Y) Rn[Y] = 8;
for (var Y = 144; Y < 256; ++Y) Rn[Y] = 9;
for (var Y = 256; Y < 280; ++Y) Rn[Y] = 7;
for (var Y = 280; Y < 288; ++Y) Rn[Y] = 8;
for (var zn = new J(32), Y = 0; Y < 32; ++Y) zn[Y] = 5;
var Bn = /*#__PURE__*/ Ln(Rn, 9, 0), Vn = /*#__PURE__*/ Ln(Rn, 9, 1), Hn = /*#__PURE__*/ Ln(zn, 5, 0), Un = /*#__PURE__*/ Ln(zn, 5, 1), Wn = function(e) {
	for (var t = e[0], n = 1; n < e.length; ++n) e[n] > t && (t = e[n]);
	return t;
}, Gn = function(e, t, n) {
	var r = t / 8 | 0;
	return (e[r] | e[r + 1] << 8) >> (t & 7) & n;
}, Kn = function(e, t) {
	var n = t / 8 | 0;
	return (e[n] | e[n + 1] << 8 | e[n + 2] << 16) >> (t & 7);
}, qn = function(e) {
	return (e + 7) / 8 | 0;
}, Jn = function(e, t, n) {
	return (t == null || t < 0) && (t = 0), (n == null || n > e.length) && (n = e.length), new J(e.subarray(t, n));
}, Yn = [
	"unexpected EOF",
	"invalid block type",
	"invalid length/literal",
	"invalid distance",
	"stream finished",
	"no stream handler",
	,
	"no callback",
	"invalid UTF-8 data",
	"extra field too long",
	"date not in range 1980-2099",
	"filename too long",
	"stream finishing",
	"invalid zip data"
], X = function(e, t, n) {
	var r = Error(t || Yn[e]);
	if (r.code = e, Error.captureStackTrace && Error.captureStackTrace(r, X), !n) throw r;
	return r;
}, Xn = function(e, t, n, r) {
	var i = e.length, a = r ? r.length : 0;
	if (!i || t.f && !t.l) return n || new J(0);
	var o = !n, s = o || t.i != 2, c = t.i;
	o && (n = new J(i * 3));
	var l = function(e) {
		var t = n.length;
		if (e > t) {
			var r = new J(Math.max(t * 2, e));
			r.set(n), n = r;
		}
	}, u = t.f || 0, d = t.p || 0, f = t.b || 0, p = t.l, m = t.d, h = t.m, g = t.n, _ = i * 8;
	do {
		if (!p) {
			u = Gn(e, d, 1);
			var v = Gn(e, d + 1, 3);
			if (d += 3, !v) {
				var y = qn(d) + 4, b = e[y - 4] | e[y - 3] << 8, x = y + b;
				if (x > i) {
					c && X(0);
					break;
				}
				s && l(f + b), n.set(e.subarray(y, x), f), t.b = f += b, t.p = d = x * 8, t.f = u;
				continue;
			}
			if (v == 1) p = Vn, m = Un, h = 9, g = 5;
			else if (v == 2) {
				var S = Gn(e, d, 31) + 257, C = Gn(e, d + 10, 15) + 4, w = S + Gn(e, d + 5, 31) + 1;
				d += 14;
				for (var T = new J(w), E = new J(19), D = 0; D < C; ++D) E[Dn[D]] = Gn(e, d + D * 3, 7);
				d += C * 3;
				for (var O = Wn(E), k = (1 << O) - 1, A = Ln(E, O, 1), D = 0; D < w;) {
					var j = A[Gn(e, d, k)];
					d += j & 15;
					var y = j >> 4;
					if (y < 16) T[D++] = y;
					else {
						var M = 0, N = 0;
						for (y == 16 ? (N = 3 + Gn(e, d, 3), d += 2, M = T[D - 1]) : y == 17 ? (N = 3 + Gn(e, d, 7), d += 3) : y == 18 && (N = 11 + Gn(e, d, 127), d += 7); N--;) T[D++] = M;
					}
				}
				var P = T.subarray(0, S), F = T.subarray(S);
				h = Wn(P), g = Wn(F), p = Ln(P, h, 1), m = Ln(F, g, 1);
			} else X(1);
			if (d > _) {
				c && X(0);
				break;
			}
		}
		s && l(f + 131072);
		for (var I = (1 << h) - 1, L = (1 << g) - 1, R = d;; R = d) {
			var M = p[Kn(e, d) & I], z = M >> 4;
			if (d += M & 15, d > _) {
				c && X(0);
				break;
			}
			if (M || X(2), z < 256) n[f++] = z;
			else if (z == 256) {
				R = d, p = null;
				break;
			} else {
				var B = z - 254;
				if (z > 264) {
					var D = z - 257, V = Tn[D];
					B = Gn(e, d, (1 << V) - 1) + An[D], d += V;
				}
				var H = m[Kn(e, d) & L], ee = H >> 4;
				H || X(3), d += H & 15;
				var F = Nn[ee];
				if (ee > 3) {
					var V = En[ee];
					F += Kn(e, d) & (1 << V) - 1, d += V;
				}
				if (d > _) {
					c && X(0);
					break;
				}
				s && l(f + 131072);
				var U = f + B;
				if (f < F) {
					var W = a - F, G = Math.min(F, U);
					for (W + f < 0 && X(3); f < G; ++f) n[f] = r[W + f];
				}
				for (; f < U; ++f) n[f] = n[f - F];
			}
		}
		t.l = p, t.p = R, t.b = f, t.f = u, p && (u = 1, t.m = h, t.d = m, t.n = g);
	} while (!u);
	return f != n.length && o ? Jn(n, 0, f) : n.subarray(0, f);
}, Zn = function(e, t, n) {
	n <<= t & 7;
	var r = t / 8 | 0;
	e[r] |= n, e[r + 1] |= n >> 8;
}, Qn = function(e, t, n) {
	n <<= t & 7;
	var r = t / 8 | 0;
	e[r] |= n, e[r + 1] |= n >> 8, e[r + 2] |= n >> 16;
}, $n = function(e, t) {
	for (var n = [], r = 0; r < e.length; ++r) e[r] && n.push({
		s: r,
		f: e[r]
	});
	var i = n.length, a = n.slice();
	if (!i) return {
		t: or,
		l: 0
	};
	if (i == 1) {
		var o = new J(n[0].s + 1);
		return o[n[0].s] = 1, {
			t: o,
			l: 1
		};
	}
	n.sort(function(e, t) {
		return e.f - t.f;
	}), n.push({
		s: -1,
		f: 25001
	});
	var s = n[0], c = n[1], l = 0, u = 1, d = 2;
	for (n[0] = {
		s: -1,
		f: s.f + c.f,
		l: s,
		r: c
	}; u != i - 1;) s = n[n[l].f < n[d].f ? l++ : d++], c = n[l != u && n[l].f < n[d].f ? l++ : d++], n[u++] = {
		s: -1,
		f: s.f + c.f,
		l: s,
		r: c
	};
	for (var f = a[0].s, r = 1; r < i; ++r) a[r].s > f && (f = a[r].s);
	var p = new Cn(f + 1), m = er(n[u - 1], p, 0);
	if (m > t) {
		var r = 0, h = 0, g = m - t, _ = 1 << g;
		for (a.sort(function(e, t) {
			return p[t.s] - p[e.s] || e.f - t.f;
		}); r < i; ++r) {
			var v = a[r].s;
			if (p[v] > t) h += _ - (1 << m - p[v]), p[v] = t;
			else break;
		}
		for (h >>= g; h > 0;) {
			var y = a[r].s;
			p[y] < t ? h -= 1 << t - p[y]++ - 1 : ++r;
		}
		for (; r >= 0 && h; --r) {
			var b = a[r].s;
			p[b] == t && (--p[b], ++h);
		}
		m = t;
	}
	return {
		t: new J(p),
		l: m
	};
}, er = function(e, t, n) {
	return e.s == -1 ? Math.max(er(e.l, t, n + 1), er(e.r, t, n + 1)) : t[e.s] = n;
}, tr = function(e) {
	for (var t = e.length; t && !e[--t];);
	for (var n = new Cn(++t), r = 0, i = e[0], a = 1, o = function(e) {
		n[r++] = e;
	}, s = 1; s <= t; ++s) if (e[s] == i && s != t) ++a;
	else {
		if (!i && a > 2) {
			for (; a > 138; a -= 138) o(32754);
			a > 2 && (o(a > 10 ? a - 11 << 5 | 28690 : a - 3 << 5 | 12305), a = 0);
		} else if (a > 3) {
			for (o(i), --a; a > 6; a -= 6) o(8304);
			a > 2 && (o(a - 3 << 5 | 8208), a = 0);
		}
		for (; a--;) o(i);
		a = 1, i = e[s];
	}
	return {
		c: n.subarray(0, r),
		n: t
	};
}, nr = function(e, t) {
	for (var n = 0, r = 0; r < t.length; ++r) n += e[r] * t[r];
	return n;
}, rr = function(e, t, n) {
	var r = n.length, i = qn(t + 2);
	e[i] = r & 255, e[i + 1] = r >> 8, e[i + 2] = e[i] ^ 255, e[i + 3] = e[i + 1] ^ 255;
	for (var a = 0; a < r; ++a) e[i + a + 4] = n[a];
	return (i + 4 + r) * 8;
}, ir = function(e, t, n, r, i, a, o, s, c, l, u) {
	Zn(t, u++, n), ++i[256];
	for (var d = $n(i, 15), f = d.t, p = d.l, m = $n(a, 15), h = m.t, g = m.l, _ = tr(f), v = _.c, y = _.n, b = tr(h), x = b.c, S = b.n, C = new Cn(19), w = 0; w < v.length; ++w) ++C[v[w] & 31];
	for (var w = 0; w < x.length; ++w) ++C[x[w] & 31];
	for (var T = $n(C, 7), E = T.t, D = T.l, O = 19; O > 4 && !E[Dn[O - 1]]; --O);
	var k = l + 5 << 3, A = nr(i, Rn) + nr(a, zn) + o, j = nr(i, f) + nr(a, h) + o + 14 + 3 * O + nr(C, E) + 2 * C[16] + 3 * C[17] + 7 * C[18];
	if (c >= 0 && k <= A && k <= j) return rr(t, u, e.subarray(c, c + l));
	var M, N, P, F;
	if (Zn(t, u, 1 + (j < A)), u += 2, j < A) {
		M = Ln(f, p, 0), N = f, P = Ln(h, g, 0), F = h;
		var I = Ln(E, D, 0);
		Zn(t, u, y - 257), Zn(t, u + 5, S - 1), Zn(t, u + 10, O - 4), u += 14;
		for (var w = 0; w < O; ++w) Zn(t, u + 3 * w, E[Dn[w]]);
		u += 3 * O;
		for (var L = [v, x], R = 0; R < 2; ++R) for (var z = L[R], w = 0; w < z.length; ++w) {
			var B = z[w] & 31;
			Zn(t, u, I[B]), u += E[B], B > 15 && (Zn(t, u, z[w] >> 5 & 127), u += z[w] >> 12);
		}
	} else M = Bn, N = Rn, P = Hn, F = zn;
	for (var w = 0; w < s; ++w) {
		var V = r[w];
		if (V > 255) {
			var B = V >> 18 & 31;
			Qn(t, u, M[B + 257]), u += N[B + 257], B > 7 && (Zn(t, u, V >> 23 & 31), u += Tn[B]);
			var H = V & 31;
			Qn(t, u, P[H]), u += F[H], H > 3 && (Qn(t, u, V >> 5 & 8191), u += En[H]);
		} else Qn(t, u, M[V]), u += N[V];
	}
	return Qn(t, u, M[256]), u + N[256];
}, ar = /*#__PURE__*/ new wn([
	65540,
	131080,
	131088,
	131104,
	262176,
	1048704,
	1048832,
	2114560,
	2117632
]), or = /*#__PURE__*/ new J(0), sr = function(e, t, n, r, i, a) {
	var o = a.z || e.length, s = new J(r + o + 5 * (1 + Math.ceil(o / 7e3)) + i), c = s.subarray(r, s.length - i), l = a.l, u = (a.r || 0) & 7;
	if (t) {
		u && (c[0] = a.r >> 3);
		for (var d = ar[t - 1], f = d >> 13, p = d & 8191, m = (1 << n) - 1, h = a.p || new Cn(32768), g = a.h || new Cn(m + 1), _ = Math.ceil(n / 3), v = 2 * _, y = function(t) {
			return (e[t] ^ e[t + 1] << _ ^ e[t + 2] << v) & m;
		}, b = new wn(25e3), x = new Cn(288), S = new Cn(32), C = 0, w = 0, T = a.i || 0, E = 0, D = a.w || 0, O = 0; T + 2 < o; ++T) {
			var k = y(T), A = T & 32767, j = g[k];
			if (h[A] = j, g[k] = A, D <= T) {
				var M = o - T;
				if ((C > 7e3 || E > 24576) && (M > 423 || !l)) {
					u = ir(e, c, 0, b, x, S, w, E, O, T - O, u), E = C = w = 0, O = T;
					for (var N = 0; N < 286; ++N) x[N] = 0;
					for (var N = 0; N < 30; ++N) S[N] = 0;
				}
				var P = 2, F = 0, I = p, L = A - j & 32767;
				if (M > 2 && k == y(T - L)) for (var R = Math.min(f, M) - 1, z = Math.min(32767, T), B = Math.min(258, M); L <= z && --I && A != j;) {
					if (e[T + P] == e[T + P - L]) {
						for (var V = 0; V < B && e[T + V] == e[T + V - L]; ++V);
						if (V > P) {
							if (P = V, F = L, V > R) break;
							for (var H = Math.min(L, V - 2), ee = 0, N = 0; N < H; ++N) {
								var U = T - L + N & 32767, W = U - h[U] & 32767;
								W > ee && (ee = W, j = U);
							}
						}
					}
					A = j, j = h[A], L += A - j & 32767;
				}
				if (F) {
					b[E++] = 268435456 | jn[P] << 18 | Pn[F];
					var G = jn[P] & 31, te = Pn[F] & 31;
					w += Tn[G] + En[te], ++x[257 + G], ++S[te], D = T + P, ++C;
				} else b[E++] = e[T], ++x[e[T]];
			}
		}
		for (T = Math.max(T, D); T < o; ++T) b[E++] = e[T], ++x[e[T]];
		u = ir(e, c, l, b, x, S, w, E, O, T - O, u), l || (a.r = u & 7 | c[u / 8 | 0] << 3, u -= 7, a.h = g, a.p = h, a.i = T, a.w = D);
	} else {
		for (var T = a.w || 0; T < o + l; T += 65535) {
			var ne = T + 65535;
			ne >= o && (c[u / 8 | 0] = l, ne = o), u = rr(c, u + 1, e.subarray(T, ne));
		}
		a.i = o;
	}
	return Jn(s, 0, r + qn(u) + i);
}, cr = /*#__PURE__*/ (function() {
	for (var e = /* @__PURE__ */ new Int32Array(256), t = 0; t < 256; ++t) {
		for (var n = t, r = 9; --r;) n = (n & 1 && -306674912) ^ n >>> 1;
		e[t] = n;
	}
	return e;
})(), lr = function() {
	var e = -1;
	return {
		p: function(t) {
			for (var n = e, r = 0; r < t.length; ++r) n = cr[n & 255 ^ t[r]] ^ n >>> 8;
			e = n;
		},
		d: function() {
			return ~e;
		}
	};
}, ur = function(e, t, n, r, i) {
	if (!i && (i = { l: 1 }, t.dictionary)) {
		var a = t.dictionary.subarray(-32768), o = new J(a.length + e.length);
		o.set(a), o.set(e, a.length), e = o, i.w = a.length;
	}
	return sr(e, t.level == null ? 6 : t.level, t.mem == null ? i.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(e.length))) * 1.5) : 20 : 12 + t.mem, n, r, i);
}, dr = function(e, t) {
	var n = {};
	for (var r in e) n[r] = e[r];
	for (var r in t) n[r] = t[r];
	return n;
}, fr = function(e, t, n) {
	for (var r = e(), i = e.toString(), a = i.slice(i.indexOf("[") + 1, i.lastIndexOf("]")).replace(/\s+/g, "").split(","), o = 0; o < r.length; ++o) {
		var s = r[o], c = a[o];
		if (typeof s == "function") {
			t += ";" + c + "=";
			var l = s.toString();
			if (s.prototype) {
				if (l.indexOf("[native code]") != -1) {
					var u = l.indexOf(" ", 8) + 1;
					t += l.slice(u, l.indexOf("(", u));
				} else for (var d in t += l, s.prototype) t += ";" + c + ".prototype." + d + "=" + s.prototype[d].toString();
			} else t += l;
		} else n[c] = s;
	}
	return t;
}, pr = [], mr = function(e) {
	var t = [];
	for (var n in e) e[n].buffer && t.push((e[n] = new e[n].constructor(e[n])).buffer);
	return t;
}, hr = function(e, t, n, r) {
	if (!pr[n]) {
		for (var i = "", a = {}, o = e.length - 1, s = 0; s < o; ++s) i = fr(e[s], i, a);
		pr[n] = {
			c: fr(e[o], i, a),
			e: a
		};
	}
	var c = dr({}, pr[n].e);
	return Sn(pr[n].c + ";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];onmessage=" + t.toString() + "}", n, c, mr(c), r);
}, gr = function() {
	return [
		J,
		Cn,
		wn,
		Tn,
		En,
		Dn,
		An,
		Nn,
		Vn,
		Un,
		Fn,
		Yn,
		Ln,
		Wn,
		Gn,
		Kn,
		qn,
		Jn,
		X,
		Xn,
		Dr,
		vr,
		yr
	];
}, _r = function() {
	return [
		J,
		Cn,
		wn,
		Tn,
		En,
		Dn,
		jn,
		Pn,
		Bn,
		Rn,
		Hn,
		zn,
		Fn,
		ar,
		or,
		Ln,
		Zn,
		Qn,
		$n,
		er,
		tr,
		nr,
		rr,
		ir,
		qn,
		Jn,
		sr,
		ur,
		Tr,
		vr
	];
}, vr = function(e) {
	return postMessage(e, [e.buffer]);
}, yr = function(e) {
	return e && {
		out: e.size && new J(e.size),
		dictionary: e.dictionary
	};
}, br = function(e, t, n, r, i, a) {
	var o = hr(n, r, i, function(e, t) {
		o.terminate(), a(e, t);
	});
	return o.postMessage([e, t], t.consume ? [e.buffer] : []), function() {
		o.terminate();
	};
}, xr = function(e, t) {
	return e[t] | e[t + 1] << 8;
}, Sr = function(e, t) {
	return (e[t] | e[t + 1] << 8 | e[t + 2] << 16 | e[t + 3] << 24) >>> 0;
}, Cr = function(e, t) {
	return Sr(e, t) + Sr(e, t + 4) * 4294967296;
}, Z = function(e, t, n) {
	for (; n; ++t) e[t] = n, n >>>= 8;
};
function wr(e, t, n) {
	return n || (n = t, t = {}), typeof n != "function" && X(7), br(e, t, [_r], function(e) {
		return vr(Tr(e.data[0], e.data[1]));
	}, 0, n);
}
function Tr(e, t) {
	return ur(e, t || {}, 0, 0);
}
function Er(e, t, n) {
	return n || (n = t, t = {}), typeof n != "function" && X(7), br(e, t, [gr], function(e) {
		return vr(Dr(e.data[0], yr(e.data[1])));
	}, 1, n);
}
function Dr(e, t) {
	return Xn(e, { i: 2 }, t && t.out, t && t.dictionary);
}
var Or = function(e, t, n, r) {
	for (var i in e) {
		var a = e[i], o = t + i, s = r;
		Array.isArray(a) && (s = dr(r, a[1]), a = a[0]), ArrayBuffer.isView(a) ? n[o] = [a, s] : (n[o += "/"] = [new J(0), s], Or(a, o, n, r));
	}
}, kr = typeof TextEncoder < "u" && /*#__PURE__*/ new TextEncoder(), Ar = typeof TextDecoder < "u" && /*#__PURE__*/ new TextDecoder();
try {
	Ar.decode(or, { stream: !0 });
} catch {}
var jr = function(e) {
	for (var t = "", n = 0;;) {
		var r = e[n++], i = (r > 127) + (r > 223) + (r > 239);
		if (n + i > e.length) return {
			s: t,
			r: Jn(e, n - 1)
		};
		i ? i == 3 ? (r = ((r & 15) << 18 | (e[n++] & 63) << 12 | (e[n++] & 63) << 6 | e[n++] & 63) - 65536, t += String.fromCharCode(55296 | r >> 10, 56320 | r & 1023)) : i & 1 ? t += String.fromCharCode((r & 31) << 6 | e[n++] & 63) : t += String.fromCharCode((r & 15) << 12 | (e[n++] & 63) << 6 | e[n++] & 63) : t += String.fromCharCode(r);
	}
};
function Mr(e, t) {
	if (t) {
		for (var n = new J(e.length), r = 0; r < e.length; ++r) n[r] = e.charCodeAt(r);
		return n;
	}
	if (kr) return kr.encode(e);
	for (var i = e.length, a = new J(e.length + (e.length >> 1)), o = 0, s = function(e) {
		a[o++] = e;
	}, r = 0; r < i; ++r) {
		if (o + 5 > a.length) {
			var c = new J(o + 8 + (i - r << 1));
			c.set(a), a = c;
		}
		var l = e.charCodeAt(r);
		l < 128 || t ? s(l) : l < 2048 ? (s(192 | l >> 6), s(128 | l & 63)) : l > 55295 && l < 57344 ? (l = 65536 + (l & 1047552) | e.charCodeAt(++r) & 1023, s(240 | l >> 18), s(128 | l >> 12 & 63), s(128 | l >> 6 & 63), s(128 | l & 63)) : (s(224 | l >> 12), s(128 | l >> 6 & 63), s(128 | l & 63));
	}
	return Jn(a, 0, o);
}
function Nr(e, t) {
	if (t) {
		for (var n = "", r = 0; r < e.length; r += 16384) n += String.fromCharCode.apply(null, e.subarray(r, r + 16384));
		return n;
	}
	if (Ar) return Ar.decode(e);
	var i = jr(e), a = i.s, n = i.r;
	return n.length && X(8), a;
}
var Pr = function(e, t) {
	return t + 30 + xr(e, t + 26) + xr(e, t + 28);
}, Fr = function(e, t, n) {
	var r = xr(e, t + 28), i = xr(e, t + 30), a = Nr(e.subarray(t + 46, t + 46 + r), !(xr(e, t + 8) & 2048)), o = t + 46 + r, s = Ir(e, o, i, n, Sr(e, t + 20), Sr(e, t + 24), Sr(e, t + 42)), c = s[0], l = s[1], u = s[2];
	return [
		xr(e, t + 10),
		c,
		l,
		a,
		o + i + xr(e, t + 32),
		u
	];
}, Ir = function(e, t, n, r, i, a, o) {
	var s = i == 4294967295, c = a == 4294967295, l = o == 4294967295, u = t + n, d = s + c + l;
	if (r && d) {
		for (; t + 4 < u; t += 4 + xr(e, t + 2)) if (xr(e, t) == 1) return [
			s ? Cr(e, t + 4 + 8 * c) : i,
			c ? Cr(e, t + 4) : a,
			l ? Cr(e, t + 4 + 8 * (c + s)) : o,
			1
		];
		r < 2 && X(13);
	}
	return [
		i,
		a,
		o,
		0
	];
}, Lr = function(e) {
	var t = 0;
	if (e) for (var n in e) {
		var r = e[n].length;
		r > 65535 && X(9), t += r + 4;
	}
	return t;
}, Rr = function(e, t, n, r, i, a, o, s) {
	var c = r.length, l = n.extra, u = s && s.length, d = Lr(l);
	Z(e, t, o == null ? 67324752 : 33639248), t += 4, o != null && (e[t++] = 20, e[t++] = n.os), e[t] = 20, t += 2, e[t++] = n.flag << 1 | (a < 0 && 8), e[t++] = i && 8, e[t++] = n.compression & 255, e[t++] = n.compression >> 8;
	var f = new Date(n.mtime == null ? Date.now() : n.mtime), p = f.getFullYear() - 1980;
	if ((p < 0 || p > 119) && X(10), Z(e, t, p << 25 | f.getMonth() + 1 << 21 | f.getDate() << 16 | f.getHours() << 11 | f.getMinutes() << 5 | f.getSeconds() >> 1), t += 4, a != -1 && (Z(e, t, n.crc), Z(e, t + 4, a < 0 ? -a - 2 : a), Z(e, t + 8, n.size)), Z(e, t + 12, c), Z(e, t + 14, d), t += 16, o != null && (Z(e, t, u), Z(e, t + 6, n.attrs), Z(e, t + 10, o), t += 14), e.set(r, t), t += c, d) for (var m in l) {
		var h = l[m], g = h.length;
		Z(e, t, +m), Z(e, t + 2, g), e.set(h, t + 4), t += 4 + g;
	}
	return u && (e.set(s, t), t += u), t;
}, zr = function(e, t, n, r, i) {
	Z(e, t, 101010256), Z(e, t + 8, n), Z(e, t + 10, n), Z(e, t + 12, r), Z(e, t + 16, i);
};
function Br(e, t, n) {
	n || (n = t, t = {}), typeof n != "function" && X(7);
	var r = {};
	Or(e, "", r, t);
	var i = Object.keys(r), a = i.length, o = 0, s = 0, c = a, l = Array(a), u = [], d = function() {
		for (var e = 0; e < u.length; ++e) u[e]();
	}, f = function(e, t) {
		Vr(function() {
			n(e, t);
		});
	};
	Vr(function() {
		f = n;
	});
	var p = function() {
		var e = new J(s + 22), t = o, n = s - o;
		s = 0;
		for (var r = 0; r < c; ++r) {
			var i = l[r];
			try {
				var a = i.c.length;
				Rr(e, s, i, i.f, i.u, a);
				var u = 30 + i.f.length + Lr(i.extra), d = s + u;
				e.set(i.c, d), Rr(e, o, i, i.f, i.u, a, s, i.m), o += 16 + u + (i.m ? i.m.length : 0), s = d + a;
			} catch (e) {
				return f(e, null);
			}
		}
		zr(e, o, l.length, n, t), f(null, e);
	};
	a || p();
	for (var m = function(e) {
		var t = i[e], n = r[t], c = n[0], m = n[1], h = lr(), g = c.length;
		h.p(c);
		var _ = Mr(t), v = _.length, y = m.comment, b = y && Mr(y), x = b && b.length, S = Lr(m.extra), C = m.level == 0 ? 0 : 8, w = function(n, r) {
			if (n) d(), f(n, null);
			else {
				var i = r.length;
				l[e] = dr(m, {
					size: g,
					crc: h.d(),
					c: r,
					f: _,
					m: b,
					u: v != t.length || b && y.length != x,
					compression: C
				}), o += 30 + v + S + i, s += 76 + 2 * (v + S) + (x || 0) + i, --a || p();
			}
		};
		if (v > 65535 && w(X(11, 0, 1), null), !C) w(null, c);
		else if (g < 16e4) try {
			w(null, Tr(c, m));
		} catch (e) {
			w(e, null);
		}
		else u.push(wr(c, m, w));
	}, h = 0; h < c; ++h) m(h);
	return d;
}
var Vr = typeof queueMicrotask == "function" ? queueMicrotask : typeof setTimeout == "function" ? setTimeout : function(e) {
	e();
};
function Hr(e, t, n) {
	n || (n = t, t = {}), typeof n != "function" && X(7);
	var r = [], i = function() {
		for (var e = 0; e < r.length; ++e) r[e]();
	}, a = {}, o = function(e, t) {
		Vr(function() {
			n(e, t);
		});
	};
	Vr(function() {
		o = n;
	});
	for (var s = e.length - 22; Sr(e, s) != 101010256; --s) if (!s || e.length - s > 65558) return o(X(13, 0, 1), null), i;
	var c = xr(e, s + 8);
	if (c) {
		var l = c, u = Sr(e, s + 16), d = Sr(e, s - 20) == 117853008;
		if (d) {
			var f = Sr(e, s - 12);
			d = Sr(e, f) == 101075792, d && (l = c = Sr(e, f + 32), u = Sr(e, f + 48));
		}
		for (var p = t && t.filter, m = function(t) {
			var n = Fr(e, u, d), s = n[0], l = n[1], f = n[2], m = n[3], h = n[4], g = n[5], _ = Pr(e, g);
			u = h;
			var v = function(e, t) {
				e ? (i(), o(e, null)) : (t && (a[m] = t), --c || o(null, a));
			};
			if (!p || p({
				name: m,
				size: l,
				originalSize: f,
				compression: s
			})) {
				if (!s) v(null, Jn(e, _, _ + l));
				else if (s == 8) {
					var y = e.subarray(_, _ + l);
					if (f < 524288 || l > .8 * f) try {
						v(null, Dr(y, { out: new J(f) }));
					} catch (e) {
						v(e, null);
					}
					else r.push(Er(y, { size: f }, v));
				} else v(X(14, "unknown compression type " + s, 1), null);
			} else v(null, null);
		}, h = 0; h < l; ++h) m(h);
	} else o(null, {});
	return i;
}
// node_modules/write-excel-file/modules/zip/zipToArrayBuffer.js
function Ur(e) {
	return Wr(e).then(function(e) {
		return e.buffer;
	});
}
function Wr(e) {
	return new Promise(function(t, n) {
		Br(e, function(e, r) {
			e ? n(e) : t(r);
		});
	});
}
// node_modules/write-excel-file/modules/export/convertFilesContentToUint8Arrays.js
function Gr(e, t) {
	var n = {};
	return Promise.all(Object.keys(e).map(function(r) {
		if (e[r] instanceof Uint8Array) n[r] = e[r];
		else if (typeof e[r] == "string") n[r] = Kr(e[r]);
		else return t(e[r]).then(function(e) {
			n[r] = e;
		});
	})).then(function() {
		return n;
	});
}
function Kr(e) {
	return Mr(e);
}
// node_modules/write-excel-file/modules/xlsx/helpers/features/getAdditionalContent.js
function qr(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = Jr(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Jr(e, t) {
	if (e) {
		if (typeof e == "string") return Yr(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? Yr(e, t) : void 0;
	}
}
function Yr(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function Xr(e, t, n, r) {
	for (var i = "", a = qr(t), o; !(o = a()).done;) {
		var s = o.value, c = s.files && s.files.transform && s.files.transform[e];
		if (c && c.insert) {
			var l = c.insert(n, r);
			l && (i += l);
		}
	}
	return i;
}
// node_modules/write-excel-file/modules/xlsx/helpers/features/transformContent.js
function Zr(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = Qr(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Qr(e, t) {
	if (e) {
		if (typeof e == "string") return $r(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? $r(e, t) : void 0;
	}
}
function $r(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function ei(e, t, n, r, i) {
	for (var a = Zr(n), o; !(o = a()).done;) {
		var s = o.value, c = s.files && s.files.transform && s.files.transform[t];
		c && c.transform && (e = c.transform(e, r, i));
	}
	return e;
}
// node_modules/write-excel-file/modules/xml/escapeXmlSpecialCharacters.js
function ti(e, t) {
	var n = t.isAttributeValue;
	return e = ni(e, "&", "&amp;"), e = ni(e, ">", "&gt;"), e = ni(e, "<", "&lt;"), n && (e = ni(e, "'", "&apos;"), e = ni(e, "\"", "&quot;")), e;
}
function ni(e, t, n) {
	return e.replaceAll ? e.replaceAll(t, n) : e.replace(new RegExp(t, "g"), n);
}
// node_modules/write-excel-file/modules/xml/removeInvalidXmlCharacters.js
var ri = /((?:[\0-\x08\x0B\f\x0E-\x1F\uFFFD\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]))/g, ii = /* @__PURE__ */ RegExp("([\\x7F-\\x84]|[\\x86-\\x9F]|[\\uFDD0-\\uFDEF]|(?:\\uD83F[\\uDFFE\\uDFFF])|(?:\\uD87F[\\uDFFE\\uDFFF])|(?:\\uD8BF[\\uDFFE\\uDFFF])|(?:\\uD8FF[\\uDFFE\\uDFFF])|(?:\\uD93F[\\uDFFE\\uDFFF])|(?:\\uD97F[\\uDFFE\\uDFFF])|(?:\\uD9BF[\\uDFFE\\uDFFF])|(?:\\uD9FF[\\uDFFE\\uDFFF])|(?:\\uDA3F[\\uDFFE\\uDFFF])|(?:\\uDA7F[\\uDFFE\\uDFFF])|(?:\\uDABF[\\uDFFE\\uDFFF])|(?:\\uDAFF[\\uDFFE\\uDFFF])|(?:\\uDB3F[\\uDFFE\\uDFFF])|(?:\\uDB7F[\\uDFFE\\uDFFF])|(?:\\uDBBF[\\uDFFE\\uDFFF])|(?:\\uDBFF[\\uDFFE\\uDFFF])(?:[\\0-\\t\\x0B\\f\\x0E-\\u2027\\u202A-\\uD7FF\\uE000-\\uFFFF]|[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]|[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])|(?:[^\\uD800-\\uDBFF]|^)[\\uDC00-\\uDFFF]))", "g");
function ai(e) {
	return e = e.replace(ri, ""), e = e.replace(ii, ""), e;
}
// node_modules/write-excel-file/modules/xml/sanitizeAttributeValue.js
function oi(e) {
	if (typeof e != "string") throw TypeError("Argument must be a string");
	return e = ai(e), ti(e, { isAttributeValue: !0 });
}
// node_modules/write-excel-file/modules/xml/sanitizeAttributeName.js
function si(e) {
	if (typeof e != "string") throw TypeError("Argument must be a string");
	return e = ai(e), e.replace(/[^a-zA-Z_0-9-.:]/g, "").replace(/^[^a-zA-Z_]+/, "");
}
// node_modules/write-excel-file/modules/xml/getAttributesString.js
function ci(e) {
	return Object.keys(e).map(function(t) {
		return `${si(t)}="${oi(String(e[t]))}"`;
	}).reduce(function(e, t) {
		return e + " " + t;
	}, "");
}
// node_modules/write-excel-file/modules/xml/getOpeningTagMarkup.js
function li(e, t) {
	return "<" + e + (t ? ci(t) : "") + ">";
}
// node_modules/write-excel-file/modules/xml/getClosingTagMarkup.js
function ui(e) {
	return "</" + e + ">";
}
// node_modules/write-excel-file/modules/xml/getSelfClosingTagMarkup.js
function di(e, t) {
	return li(e, t).slice(0, -1) + "/>";
}
// node_modules/write-excel-file/modules/xlsx/helpers/features/getElementXml.js
function fi(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = pi(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function pi(e, t) {
	if (e) {
		if (typeof e == "string") return mi(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? mi(e, t) : void 0;
	}
}
function mi(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function hi(e, t, n, r, i, a, o, s) {
	for (var c = fi(s), l; !(l = c()).done;) {
		var u = l.value, d = u.files && u.files.transform && u.files.transform[e];
		d && d.transformElementAttributes && (n = d.transformElementAttributes(t, n || gi, i, o, a));
	}
	return r ? li(t, n) + r + ui(t) : di(t, n);
}
var gi = {};
// node_modules/write-excel-file/modules/xlsx/files/workbook.xml.js
function _i(e) {
	var t = e.sheetIdsAndNames, n = e.features, r = e.sheetsOptions, i = function(e, t, i, a) {
		return hi("xl/workbook.xml", e, t, i, a, vi, r, n);
	}, a = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" xmlns:mx=\"http://schemas.microsoft.com/office/mac/excel/2008/main\" xmlns:mc=\"http://schemas.openxmlformats.org/markup-compatibility/2006\" xmlns:mv=\"urn:schemas-microsoft-com:mac:vml\" xmlns:x14=\"http://schemas.microsoft.com/office/spreadsheetml/2009/9/main\" xmlns:x14ac=\"http://schemas.microsoft.com/office/spreadsheetml/2009/9/ac\" xmlns:xm=\"http://schemas.microsoft.com/office/excel/2006/main\">" + i("workbookPr") + i("bookViews", null, i("workbookView", null, null, 0)) + i("sheets", null, t.map(function(e, t) {
		var n = e.sheetId, r = e.sheetName;
		return i("sheet", {
			"r:id": `rId${n}`,
			sheetId: n,
			name: r
		}, null, t);
	}).join("")) + i("definedNames") + i("calcPr") + Xr("xl/workbook.xml", n, r) + "</workbook>";
	return a = ei(a, "xl/workbook.xml", n, r), a;
}
var vi = {};
// node_modules/write-excel-file/modules/xlsx/files/workbook.xml.rels.js
function yi(e) {
	var t = e.sheetIds, n = e.features, r = e.sheetsOptions, i = "<?xml version=\"1.0\" ?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">" + t.map(function(e) {
		return `<Relationship Id="rId${e}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${e}.xml"/>`;
	}).join("") + `<Relationship Id="rId${t.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId${t.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` + Xr("xl/_rels/workbook.xml.rels", n, r) + "</Relationships>";
	return i = ei(i, "xl/_rels/workbook.xml.rels", n, r), i;
}
// node_modules/write-excel-file/modules/xlsx/files/rels.js
function bi(e) {
	var t = e.features, n = e.sheetsOptions, r = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId-workbook-1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>" + Xr("_rels/.rels", t, n) + "</Relationships>";
	return r = ei(r, "_rels/.rels", t, n), r;
}
// node_modules/write-excel-file/modules/xlsx/files/[Content_Types].xml.js
function xi(e) {
	var t = e.sheetIds, n = e.features, r = e.sheetsOptions, i = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default ContentType=\"application/xml\" Extension=\"xml\"/><Default ContentType=\"application/vnd.openxmlformats-package.relationships+xml\" Extension=\"rels\"/><Override ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\" PartName=\"/xl/workbook.xml\"/><Override ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml\" PartName=\"/xl/sharedStrings.xml\"/><Override ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\" PartName=\"/xl/styles.xml\"/>" + t.map(function(e) {
		return `<Override ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml" PartName="/xl/worksheets/sheet${e}.xml"/>`;
	}).join("") + t.map(function(e) {
		return Si(e);
	}).join("") + Xr("[Content_Types].xml", n, r) + "</Types>";
	return i = ei(i, "[Content_Types].xml", n, r), i;
}
function Si(e) {
	return `<Override ContentType="application/vnd.openxmlformats-officedocument.drawing+xml" PartName="/xl/drawings/drawing${e}.xml"/>`;
}
// node_modules/write-excel-file/modules/xlsx/files/drawing.xml.js
function Ci(e) {
	var t = e.sheetIndex, n = e.sheetId, r = e.sheetOptions, i = e.features, a = wi + Xr("xl/drawings/drawing{id}.xml", i, r, {
		sheetIndex: t,
		sheetId: n
	}) + Ti;
	return a = ei(a, "xl/drawings/drawing{id}.xml", i, r, {
		sheetIndex: t,
		sheetId: n
	}), a;
}
var wi = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><xdr:wsDr xmlns:xdr=\"http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\">", Ti = "</xdr:wsDr>";
// node_modules/write-excel-file/modules/xlsx/files/drawing.xml.rels.js
function Ei(e) {
	var t = e.sheetIndex, n = e.sheetId, r = e.sheetOptions, i = e.features, a = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">" + Xr("xl/drawings/_rels/drawing{id}.xml.rels", i, r, {
		sheetIndex: t,
		sheetId: n
	}) + "</Relationships>";
	return a = ei(a, "xl/drawings/_rels/drawing{id}.xml.rels", i, r, {
		sheetIndex: t,
		sheetId: n
	}), a;
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/sheetViews.js
function Di(e, t, n) {
	if (!Oi(t)) return "";
	var r = t.showGridLines, i = t.rightToLeft, a = t.zoomScale, o = {
		tabSelected: +(n === 0),
		workbookViewId: 0
	};
	return r === !1 && (o.showGridLines = !1), i && (o.rightToLeft = 1), typeof a == "number" && (o.zoomScale = Math.round(a * 100)), e("sheetViews", null, e("sheetView", o, null, 0));
}
function Oi(e) {
	var t = e.showGridLines, n = e.rightToLeft, r = e.zoomScale;
	return t === !1 || n || typeof r == "number";
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/column.js
function ki(e, t, n) {
	if (!t) return "";
	var r = t.width;
	if (!r) return "";
	var i = n + 1;
	return e("col", {
		min: i,
		max: i,
		width: r,
		customWidth: 1
	}, null, n);
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/columns.js
function Ai(e, t) {
	if (t) {
		var n = t.map(function(t, n) {
			return ki(e, t, n);
		}).join("");
		if (n) return e("cols", null, n);
	}
	return "";
}
// node_modules/write-excel-file/modules/xml/sanitizeTextContent.js
function ji(e) {
	if (typeof e != "string") throw TypeError("Argument must be a string");
	return e = ai(e), ti(e, { isAttributeValue: !1 });
}
// node_modules/write-excel-file/modules/xlsx/helpers/getCellAddress.js
function Mi(e, t) {
	return `${Pi(t)}${e + 1}`;
}
var Ni = 26;
function Pi(e) {
	if (typeof e != "number") return "";
	var t = Math.floor(e / Ni), n = String.fromCharCode(97 + e % Ni).toUpperCase();
	return t === 0 ? n : Pi(t - 1) + n;
}
// node_modules/write-excel-file/modules/xlsx/helpers/convertDateToSerialNumber.js
var Fi = 25569, Ii = 864e5;
function Li(e) {
	return e.getTime() / Ii + Fi;
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/cell.js
function Ri(e, t) {
	return Ui(e) || Hi(e, t) || Bi(e, t) || zi();
}
function zi() {
	throw TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Bi(e, t) {
	if (e) {
		if (typeof e == "string") return Vi(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? Vi(e, t) : void 0;
	}
}
function Vi(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function Hi(e, t) {
	var n = e == null ? null : typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n != null) {
		var r, i, a, o, s = [], c = !0, l = !1;
		try {
			if (a = (n = n.call(e)).next, t === 0) {
				if (Object(n) !== n) return;
				c = !1;
			} else for (; !(c = (r = a.call(n)).done) && (s.push(r.value), s.length !== t); c = !0);
		} catch (e) {
			l = !0, i = e;
		} finally {
			try {
				if (!c && n.return != null && (o = n.return(), Object(o) !== o)) return;
			} finally {
				if (l) throw i;
			}
		}
		return s;
	}
}
function Ui(e) {
	if (Array.isArray(e)) return e;
}
function Wi(e, t, n, r) {
	var i = t.value, a = t.type, o = t.cellStyleId, s = t.findOrCreateSharedString;
	if (i === null && o === void 0) return "";
	var c = { r: Mi(r, n) };
	if (o !== void 0 && (c.s = String(o)), i === null) return e("c", c, null, n);
	if (a === Date && o === void 0) throw Error(`No \`format\` was specified for a \`Date\` value in a cell in row ${r + 1} column ${n + 1}. Either specify a \`format\` for this cell or specify a default global one by passing \`dateFormat\` option to \`writeXlsxFile()\` function`);
	var l = Ki(a, i, s), u = Gi(a);
	u && (c.t = u);
	var d = Ri(Ji(a), 2), f = d[0], p = d[1];
	return e("c", c, f + l + p, n);
}
function Gi(e) {
	switch (e) {
		case String: return "s";
		case Number: return;
		case Date: return;
		case Boolean: return "b";
		case "Formula": return;
		default: throw Error(`Unknown type: ${e && e.name || e}`);
	}
}
function Ki(e, t, n) {
	switch (e) {
		case String:
			if (typeof t != "string") throw Error(`Invalid cell value: ${t}. Expected a string`);
			return n(t);
		case Number:
			if (typeof t != "number") throw Error(`Invalid cell value: ${t}. Expected a number`);
			return String(t);
		case Date:
			if (!(t instanceof Date)) throw Error(`Invalid cell value: ${t}. Expected a Date`);
			return String(Li(t));
		case Boolean:
			if (typeof t != "boolean") throw Error(`Invalid cell value: ${t}. Expected a boolean`);
			return t ? "1" : "0";
		case "Formula":
			if (typeof t != "string") throw Error(`Invalid cell value: ${t}. Expected a string`);
			return ji(t);
		default: throw Error(`Unknown type: ${e && e.name || e}`);
	}
}
var qi = /</g;
function Ji(e) {
	var t = Yi(e);
	return [t, t.replace(qi, "</")];
}
function Yi(e) {
	switch (e) {
		case "Formula": return "<f>";
		default: return "<v>";
	}
}
// node_modules/write-excel-file/modules/xlsx/helpers/hasAlignment.js
function Xi(e) {
	var t = e.align, n = e.alignVertical, r = e.textRotation, i = e.indent, a = e.wrap;
	return !!(t || n || typeof r == "number" || i || a);
}
// node_modules/write-excel-file/modules/xlsx/helpers/hasBorder.js
function Zi(e) {
	var t = e.borderColor, n = e.borderStyle, r = e.leftBorderColor, i = e.leftBorderStyle, a = e.rightBorderColor, o = e.rightBorderStyle, s = e.topBorderColor, c = e.topBorderStyle, l = e.bottomBorderColor, u = e.bottomBorderStyle;
	return !!(t || n || r || i || a || o || s || c || l || u);
}
// node_modules/write-excel-file/modules/xlsx/helpers/hasFill.js
function Qi(e) {
	var t = e.backgroundColor, n = e.fillPatternStyle, r = e.fillPatternColor;
	return !!(t || n && r);
}
// node_modules/write-excel-file/modules/xlsx/helpers/hasFont.js
function $i(e) {
	var t = e.fontFamily, n = e.fontSize, r = e.fontWeight, i = e.fontStyle, a = e.textDecoration, o = e.textColor;
	return !!(t || typeof n == "number" || r || i || a && Object.keys(a).length > 0 || o);
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/helpers/getCellStyleProperties.js
function ea(e, t) {
	var n = e.align, r = e.alignVertical, i = e.textRotation, a = e.indent, o = e.wrap, s = e.fontFamily, c = e.fontSize, l = e.fontWeight, u = e.fontStyle, d = e.textDecoration, f = e.textColor, p = e.backgroundColor, m = e.fillPatternStyle, h = e.fillPatternColor, g = e.borderColor, _ = e.borderStyle, v = e.leftBorderColor, y = e.leftBorderStyle, b = e.rightBorderColor, x = e.rightBorderStyle, S = e.topBorderColor, C = e.topBorderStyle, w = e.bottomBorderColor, T = e.bottomBorderStyle;
	if (Xi({
		align: n,
		alignVertical: r,
		textRotation: i,
		indent: a,
		wrap: o
	}) || $i({
		fontFamily: s,
		fontSize: c,
		fontWeight: l,
		fontStyle: u,
		textDecoration: d,
		textColor: f
	}) || Qi({
		backgroundColor: p,
		fillPatternStyle: m,
		fillPatternColor: h
	}) || Zi({
		borderColor: g,
		borderStyle: _,
		leftBorderColor: v,
		leftBorderStyle: y,
		rightBorderColor: b,
		rightBorderStyle: x,
		topBorderColor: S,
		topBorderStyle: C,
		bottomBorderColor: w,
		bottomBorderStyle: T
	})) return ta({
		align: n,
		alignVertical: r,
		textRotation: i,
		indent: a,
		wrap: o,
		fontFamily: s,
		fontSize: c,
		fontWeight: l,
		fontStyle: u,
		textDecoration: d,
		textColor: f,
		backgroundColor: p,
		fillPatternStyle: m,
		fillPatternColor: h,
		borderColor: g,
		borderStyle: _,
		leftBorderColor: v,
		leftBorderStyle: y,
		rightBorderColor: b,
		rightBorderStyle: x,
		topBorderColor: S,
		topBorderStyle: C,
		bottomBorderColor: w,
		bottomBorderStyle: T
	});
}
function ta(e) {
	var t = {};
	for (var n in e) e[n] !== void 0 && (t[n] = e[n]);
	return t;
}
// node_modules/write-excel-file/modules/xlsx/helpers/isObject.js
var na = {}.constructor;
function ra(e) {
	return e != null && e.constructor === na;
}
// node_modules/write-excel-file/modules/xlsx/helpers/isCellObject.js
function ia(e) {
	return ra(e);
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/row.js
function aa(e) {
	"@babel/helpers - typeof";
	return aa = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, aa(e);
}
function oa(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function sa(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? oa(Object(n), !0).forEach(function(t) {
			ca(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : oa(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function ca(e, t, n) {
	return (t = la(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function la(e) {
	var t = ua(e, "string");
	return aa(t) == "symbol" ? t : t + "";
}
function ua(e, t) {
	if (aa(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (aa(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function da(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = fa(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function fa(e, t) {
	if (e) {
		if (typeof e == "string") return pa(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? pa(e, t) : void 0;
	}
}
function pa(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function ma(e, t, n, r) {
	for (var i, a = da(t), o; !(o = a()).done;) {
		var s = o.value;
		ia(s) && s.height && (i === void 0 || i < s.height) && (i = s.height);
	}
	var c = n, l = t.map(function(t, n) {
		return ha(e, t, n, c, r);
	}).join(""), u = { r: n + 1 };
	return i && (u.ht = i, u.customHeight = 1), e("row", u, l, n);
}
function ha(e, t, n, r, i) {
	var a = i.findOrCreateCellStyle, o = i.findOrCreateSharedString, s = i.hasDefaultFont, c = i.dateFormat, l = i.features;
	if (t == null) return "";
	var u = ia(t) ? t : { value: t }, d = ea(u, l), f = u.type, p = u.value, m = u.format;
	if (ga(p) ? p = null : f === void 0 && (f = _a(p), f === void 0 && (f = String, p = String(p))), m) {
		if (f !== Date && f !== Number && f !== String && f !== "Formula") throw Error(`\`format\` "${m}" was specified on a cell of type \`${f}\`. \`format\` could only be specified on a cell of type \`Date\`, \`Number\`, \`String\` or \`"Formula"\`.`);
		if (f === String && m !== "@") throw Error(`\`format\` "${m}" was specified on a cell of type \`String\`. The only supported \`format\` for a cell of type \`String\` is "@".`);
	} else f === Date && (m = c);
	var h = !!m, g = !!d, _;
	return (s || h || g) && (_ = a(sa({ format: m }, d))), Wi(e, {
		value: p,
		type: f,
		cellStyleId: _,
		findOrCreateSharedString: o
	}, n, r);
}
function ga(e) {
	return e == null || e === "";
}
function _a(e) {
	switch (aa(e)) {
		case "string": return String;
		case "number": return Number;
		case "boolean": return Boolean;
		default: if (e instanceof Date) return Date;
	}
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/sheetData.js
function va(e, t, n) {
	return e("sheetData", null, t.map(function(t, r) {
		return ma(e, t, r, n);
	}).join(""));
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/processMergedCells.js
function ya(e, t) {
	for (var n = [], r = function() {
		e = e.slice();
		for (var t = 0; t < e.length;) e[t] = e[t].slice(), t++;
		return r = function() {
			return e;
		}, e;
	}, i = 0; i < e.length;) {
		for (var a = e[i], o = 0; o < a.length;) {
			var s = a[o];
			if (s) {
				var c = s.rowSpan, l = c === void 0 ? 1 : c, u = typeof s.span == "number" ? s.span : s.columnSpan;
				typeof u != "number" && (u = 1), (u > 1 || l > 1) && (ba(e, i, o, u, l, r, t), n.push([[i, o], [i + (l ? l - 1 : 0), o + (u ? u - 1 : 0)]]));
			}
			o++;
		}
		i++;
	}
	return {
		sheetData: e,
		mergedCells: n
	};
}
function ba(e, t, n, r, i, a, o) {
	var s = ea(e[t][n], o);
	s && (e = a());
	for (var c = t; c <= t + (i - 1);) {
		for (var l = n; l <= n + (r - 1);) {
			var u = e[c][l];
			if (c > t || l > n) {
				if (u != null) throw Error(`[write-excel-file] When using \`columnSpan\` or \`rowSpan\` parameters, all hidden overlapped cells should be represented by \`null\`s or \`undefined\`s. Cell at row ${t + 1} and column ${n + 1} is configured with \`columnSpan\` ${r} and \`rowSpan\` ${i}. Cell at row ${c + 1} and column ${l + 1} is neither \`null\` nor \`undefined\`: ${JSON.stringify(u)}`);
				s && (e[c][l] = s);
			}
			l++;
		}
		c++;
	}
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/mergedCellsDescription.js
function xa(e, t) {
	return Ea(e) || Ta(e, t) || Ca(e, t) || Sa();
}
function Sa() {
	throw TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Ca(e, t) {
	if (e) {
		if (typeof e == "string") return wa(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? wa(e, t) : void 0;
	}
}
function wa(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function Ta(e, t) {
	var n = e == null ? null : typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n != null) {
		var r, i, a, o, s = [], c = !0, l = !1;
		try {
			if (a = (n = n.call(e)).next, t === 0) {
				if (Object(n) !== n) return;
				c = !1;
			} else for (; !(c = (r = a.call(n)).done) && (s.push(r.value), s.length !== t); c = !0);
		} catch (e) {
			l = !0, i = e;
		} finally {
			try {
				if (!c && n.return != null && (o = n.return(), Object(o) !== o)) return;
			} finally {
				if (l) throw i;
			}
		}
		return s;
	}
}
function Ea(e) {
	if (Array.isArray(e)) return e;
}
function Da(e, t) {
	if (t.length === 0) return "";
	var n = t.map(function(t, n) {
		var r = xa(t, 2), i = r[0], a = r[1];
		return e("mergeCell", { ref: Mi(i[0], i[1]) + ":" + Mi(a[0], a[1]) }, null, n);
	}).join("");
	return e("mergeCells", { count: t.length }, n);
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/pageMargins.js
function Oa(e, t) {
	return t.orientation ? e("pageMargins", {
		left: .7,
		right: .7,
		top: .75,
		bottom: .75,
		header: .3,
		footer: .3
	}) : "";
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/pageSetup.js
function ka(e, t) {
	var n = t.orientation;
	return n ? e("pageSetup", {
		paperSize: 9,
		orientation: oi(n)
	}) : "";
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/drawingReference.js
function Aa(e) {
	return e("drawing", { "r:id": "rId-drawing-1" });
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml/sheet.xml.js
function ja(e, t) {
	var n = e.sheetData, r = e.sheetOptions, i = e.sheetIndex, a = e.sheetId, o = e.hasDefaultFont, s = e.findOrCreateCellStyle, c = e.findOrCreateSharedString, l = r.columns, u = r.dateFormat, d = r.orientation, f = r.showGridLines, p = r.rightToLeft, m = r.zoomScale, h = ya(n, { features: t }), g = h.sheetData, _ = h.mergedCells, v = {
		sheetIndex: i,
		sheetId: a
	}, y = function(e, n, i, a) {
		return hi("xl/worksheets/sheet{id}.xml", e, n, i, a, v, r, t);
	}, b = "<?xml version=\"1.0\" ?><worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:mc=\"http://schemas.openxmlformats.org/markup-compatibility/2006\" xmlns:mv=\"urn:schemas-microsoft-com:mac:vml\" xmlns:mx=\"http://schemas.microsoft.com/office/mac/excel/2008/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" xmlns:x14=\"http://schemas.microsoft.com/office/spreadsheetml/2009/9/main\" xmlns:x14ac=\"http://schemas.microsoft.com/office/spreadsheetml/2009/9/ac\" xmlns:xm=\"http://schemas.microsoft.com/office/excel/2006/main\">" + Di(y, {
		showGridLines: f,
		rightToLeft: p,
		zoomScale: m
	}, i) + Ai(y, l) + va(y, g, {
		findOrCreateCellStyle: s,
		findOrCreateSharedString: c,
		hasDefaultFont: o,
		dateFormat: u,
		features: t
	}) + Da(y, _) + Oa(y, { orientation: d }) + ka(y, { orientation: d }) + Aa(y) + Xr("xl/worksheets/sheet{id}.xml", t, r, {
		sheetIndex: i,
		sheetId: a
	}) + "</worksheet>";
	return b = ei(b, "xl/worksheets/sheet{id}.xml", t, r, {
		sheetIndex: i,
		sheetId: a
	}), b;
}
// node_modules/write-excel-file/modules/xlsx/files/sheet.xml.rels.js
function Ma(e) {
	var t = e.sheetIndex, n = e.sheetId, r = e.sheetOptions, i = e.features, a = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">" + Na(n) + Xr("xl/worksheets/_rels/sheet{id}.xml.rels", i, r, {
		sheetIndex: t,
		sheetId: n
	}) + "</Relationships>";
	return a = ei(a, "xl/worksheets/_rels/sheet{id}.xml.rels", i, r, {
		sheetIndex: t,
		sheetId: n
	}), a;
}
function Na(e) {
	return `<Relationship Id="rId-drawing-1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${e}.xml"/>`;
}
// node_modules/write-excel-file/modules/xlsx/files/sharedStrings.xml.js
function Pa(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = Fa(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Fa(e, t) {
	if (e) {
		if (typeof e == "string") return Ia(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? Ia(e, t) : void 0;
	}
}
function Ia(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function La(e) {
	var t = "<?xml version=\"1.0\"?>";
	t += "<sst xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">";
	for (var n = Pa(e), r; !(r = n()).done;) {
		var i = r.value, a = i.trim().length === i.length ? "" : " xml:space=\"preserve\"";
		t += `<si><t${a}>`, t += ji(i), t += "</t></si>";
	}
	return t += "</sst>", t;
}
// node_modules/write-excel-file/modules/xlsx/helpers/getXlsxColorForHexColor.js
function Ra(e) {
	if (e[0] !== "#") throw Error(`Color "${e}" must start with a "#"`);
	return `FF${e.slice(1).toUpperCase()}`;
}
// node_modules/write-excel-file/modules/xlsx/helpers/getFillXml.js
function za(e) {
	var t = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).conditionalFormatting, n = e.backgroundColor, r = e.fillPatternStyle, i = e.fillPatternColor, a = !r || r === "solid";
	if (!Qi(e)) return "<fill><patternFill patternType=\"none\"/></fill>";
	var o = "<fill>";
	return o += `<patternFill patternType="${a ? "solid" : r}">`, o += `<fgColor rgb="${oi(Ra(a ? n : i))}"/>`, o += `<bgColor ${a && !t ? "indexed=\"64\"" : "rgb=\"" + oi(Ra(n)) + "\""}/>`, o += "</patternFill>", o += "</fill>", o;
}
// node_modules/write-excel-file/modules/xlsx/helpers/getBorderXml.js
function Ba(e) {
	var t = e.borderColor, n = e.borderStyle, r = e.leftBorderColor, i = e.leftBorderStyle, a = e.rightBorderColor, o = e.rightBorderStyle, s = e.topBorderColor, c = e.topBorderStyle, l = e.bottomBorderColor, u = e.bottomBorderStyle, d = {
		style: i || n,
		color: r || t
	}, f = {
		style: o || n,
		color: a || t
	}, p = {
		style: c || n,
		color: s || t
	}, m = {
		style: u || n,
		color: l || t
	}, h = "<border>";
	return h += Va("left", d), h += Va("right", f), h += Va("top", p), h += Va("bottom", m), h += "<diagonal/>", h += "</border>", h;
}
function Va(e, t) {
	var n = t.style, r = t.color;
	r && !n && (n = "thin");
	var i = !!r;
	return `<${e}` + (n ? ` style="${oi(n)}"` : "") + (i ? ">" : "/>") + (r ? `<color rgb="${oi(Ra(r))}"/>` : "") + (i ? `</${e}>` : "");
}
// node_modules/write-excel-file/modules/xlsx/helpers/getFontXml.js
function Ha(e) {
	(arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).isDefaultGenericFont;
	var t = e.fontFamily, n = e.fontSize, r = e.fontWeight, i = e.fontStyle, a = e.textDecoration, o = e.textColor, s = "<font>";
	return t && (s += `<name val="${oi(t)}"/>`), typeof n == "number" && (s += `<sz val="${n}"/>`), s += "<family val=\"2\"/>", t || typeof n == "number" || (s += "<scheme val=\"minor\"/>"), r === "bold" && (s += "<b/>"), i === "italic" && (s += "<i/>"), a && (a.strikethrough && (s += "<strike/>"), a.underline ? s += "<u/>" : a.doubleUnderline && (s += "<u val=\"double\"/>")), s += o ? `<color rgb="${oi(Ra(o))}"/>` : "<color theme=\"1\"/>", s += "</font>", s;
}
// node_modules/write-excel-file/modules/xlsx/helpers/getAlignmentXml.js
function Ua(e) {
	var t = e.align, n = e.alignVertical, r = e.textRotation, i = e.indent, a = e.wrap;
	return "<alignment" + (t ? ` horizontal="${oi(t)}"` : "") + (n ? ` vertical="${oi(n)}"` : "") + (r ? ` textRotation="${Ga(Wa(r))}"` : "") + (i ? ` indent="${oi(String(i))}"` : "") + (a ? " wrapText=\"1\"" : "") + "/>";
}
function Wa(e) {
	if (!(e >= -90 && e <= 90)) throw Error(`Unsupported text rotation angle: ${e}. Values from -90 to 90 are supported.`);
	return e;
}
function Ga(e) {
	return e < 0 ? 90 - e : e;
}
// node_modules/write-excel-file/modules/xlsx/initializeStyles.js
function Ka(e) {
	"@babel/helpers - typeof";
	return Ka = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Ka(e);
}
function qa(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function Ja(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? qa(Object(n), !0).forEach(function(t) {
			Ya(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : qa(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function Ya(e, t, n) {
	return (t = Xa(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function Xa(e) {
	var t = Za(e, "string");
	return Ka(t) == "symbol" ? t : t + "";
}
function Za(e, t) {
	if (Ka(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Ka(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function Qa(e) {
	var t = [], n = {}, r = [], i = {}, a = [], o = {}, s = [], c = {}, l = [], u = {}, d = a.length;
	o[$a(e)] = d, a.push(e || {});
	var f = {};
	c[$a(f)] = s.length, s.push(f);
	var p = {};
	u[$a(p)] = l.length, l.push(p), s.push({ gray125: !0 });
	function m(f) {
		var p = f.format, m = f.align, h = f.alignVertical, g = f.textRotation, _ = f.indent, v = f.wrap, y = f.fontFamily, b = f.fontSize, x = f.fontWeight, S = f.fontStyle, C = f.textDecoration, w = f.textColor, T = f.backgroundColor, E = f.fillPatternStyle, D = f.fillPatternColor, O = f.borderColor, k = f.borderStyle, A = f.leftBorderColor, j = f.leftBorderStyle, M = f.rightBorderColor, N = f.rightBorderStyle, P = f.topBorderColor, F = f.topBorderStyle, I = f.bottomBorderColor, L = f.bottomBorderStyle, R = {
			fontFamily: y,
			fontSize: b,
			fontWeight: x,
			fontStyle: S,
			textDecoration: C,
			textColor: w
		}, z = {
			backgroundColor: T,
			fillPatternStyle: E,
			fillPatternColor: D
		}, B = {
			borderColor: O,
			borderStyle: k,
			leftBorderColor: A,
			leftBorderStyle: j,
			rightBorderColor: M,
			rightBorderStyle: N,
			topBorderColor: P,
			topBorderStyle: F,
			bottomBorderColor: I,
			bottomBorderStyle: L
		}, V = {
			align: m,
			alignVertical: h,
			textRotation: g,
			indent: _,
			wrap: v
		}, H = $a(p), ee = $a(R), U = $a(z), W = $a(B), G = $a(f);
		return i[G] === void 0 ? function() {
			var f;
			p && (f = n[H], f === void 0 && (f = 100 + t.length, n[H] = f, t.push(p)));
			var m;
			$i(R) ? (m = o[ee], m === void 0 && (m = a.length, o[ee] = m, a.push(Ja(Ja({}, R), {}, {
				fontSize: R.fontSize || e && e.fontSize,
				fontFamily: R.fontFamily || e && e.fontFamily
			})))) : e && (m = d);
			var h;
			Qi(z) && (h = c[U], h === void 0 && (h = s.length, c[U] = h, s.push({
				backgroundColor: T,
				fillPatternStyle: E,
				fillPatternColor: D
			})));
			var g;
			Zi(B) && (g = u[W], g === void 0 && (g = l.length, u[W] = g, l.push(B)));
			var _ = r.length;
			return i[G] = _, r.push({
				formatId: f,
				fontId: m,
				fillId: h,
				borderId: g,
				alignment: V
			}), _;
		}() : i[G];
	}
	return m({}), {
		getCellStyles: function() {
			return {
				formats: t,
				styles: r,
				fonts: a,
				fills: s,
				borders: l
			};
		},
		findOrCreateCellStyle: m
	};
}
function $a(e) {
	return JSON.stringify(e);
}
// node_modules/write-excel-file/modules/xlsx/files/styles.xml.js
function eo(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = to(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function to(e, t) {
	if (e) {
		if (typeof e == "string") return no(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? no(e, t) : void 0;
	}
}
function no(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function ro(e, t, n) {
	var r = e.formats, i = e.styles, a = e.fonts, o = e.fills, s = e.borders, c = "<?xml version=\"1.0\" ?>";
	if (c += "<styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">", r.length > 0) {
		c += `<numFmts count="${r.length}">`;
		for (var l = 0; l < r.length; l++) c += `<numFmt numFmtId="${100 + l}" formatCode="${oi(r[l])}"/>`;
		c += "</numFmts>";
	}
	c += `<fonts count="${a.length}">`;
	for (var u = eo(a), d; !(d = u()).done;) {
		var f = d.value;
		c += Ha(f);
	}
	c += "</fonts>", c += `<fills count="${o.length}">`;
	for (var p = eo(o), m; !(m = p()).done;) {
		var h = m.value;
		h.gray125 ? (c += "<fill>", c += "<patternFill patternType=\"gray125\"/>", c += "</fill>") : c += za(h);
	}
	c += "</fills>", c += `<borders count="${s.length}">`;
	for (var g = eo(s), _; !(_ = g()).done;) {
		var v = _.value;
		c += Ba(v);
	}
	c += "</borders>", c += `<cellXfs count="${i.length}">`;
	for (var y = eo(i), b; !(b = y()).done;) {
		var x = b.value, S = x.fontId, C = x.fillId, w = x.borderId, T = x.alignment, E = x.formatId;
		c += "<xf " + [
			E === void 0 ? void 0 : `numFmtId="${E}" applyNumberFormat="1"`,
			S === void 0 ? void 0 : `fontId="${S}" applyFont="1"`,
			C === void 0 ? void 0 : `fillId="${C}" applyFill="1"`,
			w === void 0 ? void 0 : `borderId="${w}" applyBorder="1"`,
			Xi(T) ? "applyAlignment=\"1\"" : void 0
		].filter(function(e) {
			return e;
		}).join(" ") + ">" + (Xi(T) ? Ua(T) : "") + "</xf>";
	}
	return c += "</cellXfs>", c += Xr("xl/styles.xml", n, t), c += "</styleSheet>", c = ei(c, "xl/styles.xml", n, t), c;
}
// node_modules/write-excel-file/modules/xml/findElementsNonRecursive_.js
function io(e) {
	for (var t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}, n = t.tagName, r = t.stopAfterFirstMatch, i = new RegExp(oo(n), r ? void 0 : "g"), a = [], o; (o = i.exec(e)) !== null;) {
		for (var s = o[0], c = n || o[1], l = {}, u = /* @__PURE__ */ RegExp("\\s+([^\\s=>]+)(?:=\"([^\\s=>]+)\")", "g"), d = void 0; (d = u.exec(s)) !== null;) l[d[1]] = d[2];
		var f = {
			tagName: c,
			openingTagStartIndex: o.index,
			openingTagEndIndex: o.index + s.length - 1,
			openingTagAttributes: l,
			selfClosingTag: !1,
			closingTagStartIndex: void 0,
			closingTagEndIndex: void 0
		};
		if (s[s.length - 2] === "/") f.selfClosingTag = !0;
		else {
			var p = ao(e, f.openingTagEndIndex + 1, c);
			if (!p) throw Error(`Invalid XML: opening tag was found but closing tag was not: </${c}>`);
			f.closingTagStartIndex = p[0], f.closingTagEndIndex = p[1];
		}
		if (a.push(f), r) break;
		i.lastIndex = f.selfClosingTag ? f.openingTagEndIndex + 1 : f.closingTagEndIndex + 1;
	}
	return a;
}
function ao(e, t, n) {
	var r = RegExp("<(/)?" + n + "(?:\\s+[^>]+|/)?>", "g");
	r.lastIndex = t;
	for (var i = 0, a; (a = r.exec(e)) !== null;) {
		var o = a[0];
		if (a[1]) {
			if (i > 0) i--;
			else return [a.index, a.index + o.length - 1];
		} else i++;
	}
}
function oo(e) {
	return "<" + (e || "([^\\s/>]+)") + "(?:\\s+[^>]+|/)?>";
}
// node_modules/write-excel-file/modules/xml/findElement.js
function so(e, t) {
	return io(e, {
		tagName: t,
		stopAfterFirstMatch: !0
	})[0];
}
// node_modules/write-excel-file/modules/xml/setMarkupInsideElement.js
function co(e, t, n) {
	return n ? t.selfClosingTag ? e.slice(0, t.openingTagEndIndex - 1) + ">" + n + "</" + t.tagName + ">" + e.slice(t.openingTagEndIndex + 1) : e.slice(0, t.openingTagEndIndex + 1) + n + e.slice(t.closingTagStartIndex) : t.selfClosingTag ? e : e.slice(0, t.openingTagEndIndex) + "/>" + e.slice(t.closingTagEndIndex + 1);
}
// node_modules/write-excel-file/modules/xml/appendMarkupInsideElement.js
function lo(e, t, n) {
	return t.selfClosingTag ? co(e, t, n) : e.slice(0, t.closingTagStartIndex) + n + e.slice(t.closingTagStartIndex);
}
// node_modules/write-excel-file/modules/xml/getMarkupInsideElement.js
function uo(e, t) {
	return t.selfClosingTag ? "" : e.substring(t.openingTagEndIndex + 1, t.closingTagStartIndex);
}
// node_modules/write-excel-file/modules/xml/applyEnclosingElementOffset.js
function fo(e, t) {
	var n = t.openingTagEndIndex + 1;
	e.openingTagStartIndex += n, e.openingTagEndIndex += n, e.selfClosingTag || (e.closingTagStartIndex += n, e.closingTagEndIndex += n);
}
// node_modules/write-excel-file/modules/xml/getChildElements.js
function po(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = mo(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function mo(e, t) {
	if (e) {
		if (typeof e == "string") return ho(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? ho(e, t) : void 0;
	}
}
function ho(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function go(e, t) {
	for (var n = io(uo(e, t)), r = po(n), i; !(i = r()).done;) {
		var a = i.value;
		fo(a, t);
	}
	return n;
}
// node_modules/write-excel-file/modules/xml/prependMarkupInsideElement.js
function _o(e, t, n) {
	return t.selfClosingTag ? co(e, t, n) : e.slice(0, t.openingTagEndIndex + 1) + n + e.slice(t.openingTagEndIndex + 1);
}
// node_modules/write-excel-file/modules/xml/insertElementMarkupAccordingToOrderOfSiblings.js
function vo(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = yo(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function yo(e, t) {
	if (e) {
		if (typeof e == "string") return bo(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? bo(e, t) : void 0;
	}
}
function bo(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function xo(e, t, n) {
	var r = [...arguments].slice(3);
	if (r.length === 0) throw Error("At least one parent element tag name is required");
	r = r.slice().reverse();
	for (var i, a = function() {
		var t = s.value;
		if (i = i ? go(e, i).find(function(e) {
			return e.tagName === t;
		}) : so(e, t), !i) throw Error(`Element not found: <${t}>`);
	}, o = vo(r), s; !(s = o()).done;) a();
	var c = t.match(So);
	if (!c) throw Error(`Couldn't extract tag name from markup: ${t}`);
	var l = c[1];
	if (!n || n.length < 2) return lo(e, i, t);
	var u = go(e, i);
	if (u.length === 0) return lo(e, i, t);
	var d = n.indexOf(l);
	if (d < 0) return lo(e, i, t);
	for (var f = n.slice(0, d).reverse(), p = function() {
		var n = g.value, r = u.find(function(e) {
			return e.tagName === n;
		});
		if (r) return { v: e.slice(0, r.selfClosingTag ? r.openingTagEndIndex + 1 : r.closingTagEndIndex + 1) + t + e.slice(r.selfClosingTag ? r.openingTagEndIndex + 1 : r.closingTagEndIndex + 1) };
	}, m, h = vo(f), g; !(g = h()).done;) if (m = p(), m) return m.v;
	return _o(e, i, t);
}
var So = new RegExp(oo()), Co = {
	"xl/workbook.xml": [["workbook", [
		"workbookPr",
		"bookViews",
		"sheets",
		"pivotCaches",
		"definedNames",
		"calcPr"
	]]],
	"xl/styles.xml": [["styleSheet", [
		"numFmts",
		"fonts",
		"fills",
		"borders",
		"cellStyleXfs",
		"cellXfs",
		"cellStyles",
		"dxfs",
		"tableStyles"
	]]],
	"xl/worksheets/sheet{id}.xml": [["worksheet", /* @__PURE__ */ "sheetPr.dimension.sheetViews.sheetFormatPr.cols.sheetData.sheetCalcPr.sheetProtection.protectedRanges.scenarios.autoFilter.sortState.dataConsolidate.customSheetViews.mergeCells.phoneticPr.conditionalFormatting.dataValidations.hyperlinks.printOptions.pageMargins.pageSetup.headerFooter.rowBreaks.colBreaks.drawing.legacyDrawing.picture.oleObjects.controls.tableParts.extLst".split(".")]]
};
// node_modules/write-excel-file/modules/xlsx/helpers/getOrderOfSiblings.js
function wo(e) {
	var t = Co[e];
	if (t) {
		var n = [...arguments].slice(1);
		if (n.length === 0) throw Error("At least one parent element tag name is required");
		for (var r = function() {
			var e = o[a], n = t.find(function(t) {
				return Array.isArray(t) ? t[0] === e : t === e;
			});
			if (!n) return { v: void 0 };
			if (Array.isArray(n)) t = n[1];
			else return { v: void 0 };
		}, i, a = 0, o = n; a < o.length; a++) if (i = r(), i) return i.v;
		if (t) return t.map(function(e) {
			return Array.isArray(e) ? e[0] : e;
		});
	}
}
// node_modules/write-excel-file/modules/xlsx/features/conditionalFormatting.js
function To(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = Eo(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Eo(e, t) {
	if (e) {
		if (typeof e == "string") return Do(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? Do(e, t) : void 0;
	}
}
function Do(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
var Oo = { files: { transform: {
	"xl/worksheets/sheet{id}.xml": { transform: function(e, t, n) {
		n.sheetIndex, n.sheetId;
		var r = t.conditionalFormatting;
		return r ? xo(e, ko(r), wo("xl/worksheets/sheet{id}.xml", "worksheet"), "worksheet") : e;
	} },
	"xl/styles.xml": { insert: function(e) {
		var t = e.map(function(e) {
			return e.conditionalFormatting;
		});
		if (t.some(Boolean)) return Mo(t);
	} }
} } };
function ko(e) {
	for (var t = "", n = 0, r = To(e), i; !(i = r()).done;) {
		var a = i.value, o = a.cellRange, s = o.from, c = o.to, l = a.condition, u = l.formula, d = l.operator, f = l.value, p = l.value2, m = Mi(s.row - 1, s.column - 1) + ":" + Mi(c.row - 1, c.column - 1);
		t += `<conditionalFormatting sqref="${m}">`;
		var h = n + 1, g = a._globalIndex;
		if (u) t += `<cfRule type="expression" dxfId="${g}" priority="${h}">`, t += `<formula>${ji(u)}</formula>`, t += "</cfRule>";
		else if (d) t += `<cfRule type="cellIs" operator="${jo(d)}" dxfId="${g}" priority="${h}">`, t += `<formula>${ji(Ao(f))}</formula>`, jo(d) === "between" && (t += `<formula>${ji(Ao(p))}</formula>`), t += "</cfRule>";
		else throw Error(`Invalid conditional formatting rule:
${JSON.stringify(a, null, 2)}`);
		t += "</conditionalFormatting>", n++;
	}
	return t;
}
function Ao(e) {
	return typeof e == "string" ? "\"" + e + "\"" : String(e);
}
function jo(e) {
	switch (e) {
		case "<": return "lessThan";
		case ">": return "greaterThan";
		case "<=": return "lessThanOrEqual";
		case ">=": return "greaterThanOrEqual";
		case "=": return "equal";
		case "!=": return "notEqual";
		case "...": return "between";
		default: throw Error(`Unknown conditional formatting operator: ${e}`);
	}
}
function Mo(e) {
	for (var t = 0, n = To(e), r; !(r = n()).done;) {
		var i = r.value;
		i && (t += i.length);
	}
	var a = "";
	a += `<dxfs count="${t}">`;
	for (var o = To(e), s; !(s = o()).done;) {
		var c = s.value;
		if (c) for (var l = To(c), u; !(u = l()).done;) {
			var d = u.value.style, f = d.fontFamily, p = d.fontSize, m = d.fontWeight, h = d.fontStyle, g = d.textDecoration, _ = d.textColor, v = d.backgroundColor, y = d.fillPatternStyle, b = d.fillPatternColor, x = d.borderColor, S = d.borderStyle, C = d.leftBorderColor, w = d.leftBorderStyle, T = d.rightBorderColor, E = d.rightBorderStyle, D = d.topBorderColor, O = d.topBorderStyle, k = d.bottomBorderColor, A = d.bottomBorderStyle;
			a += "<dxf>";
			var j = {
				fontFamily: f,
				fontSize: p,
				fontWeight: m,
				fontStyle: h,
				textDecoration: g,
				textColor: _
			};
			if ($i(j)) {
				if (f) throw Error("Conditional formatting can't be used to override font family");
				if (typeof p == "number") throw Error("Conditional formatting can't be used to override font size");
				a += Ha(j);
			}
			var M = {
				backgroundColor: v,
				fillPatternStyle: y,
				fillPatternColor: b
			};
			Qi(M) && (a += za(M, { conditionalFormatting: !0 }));
			var N = {
				borderColor: x,
				borderStyle: S,
				leftBorderColor: C,
				leftBorderStyle: w,
				rightBorderColor: T,
				rightBorderStyle: E,
				topBorderColor: D,
				topBorderStyle: O,
				bottomBorderColor: k,
				bottomBorderStyle: A
			};
			Zi(N) && (a += Ba(N)), a += "</dxf>";
		}
	}
	return a += "</dxfs>", a;
}
// node_modules/write-excel-file/modules/xlsx/helpers/getFileExtensionForContentType.js
function No(e) {
	if (!e) throw Error("`contentType` is required");
	var t = e.toLowerCase().replace(/.*\//, "");
	if (!t) throw Error("Unsupported `contentType`: " + e);
	return t;
}
// node_modules/write-excel-file/modules/xlsx/features/images.js
function Po(e) {
	"@babel/helpers - typeof";
	return Po = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Po(e);
}
function Fo(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = Ro(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Io(e) {
	return Bo(e) || zo(e) || Ro(e) || Lo();
}
function Lo() {
	throw TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Ro(e, t) {
	if (e) {
		if (typeof e == "string") return Vo(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? Vo(e, t) : void 0;
	}
}
function zo(e) {
	if (typeof Symbol < "u" && e[Symbol.iterator] != null || e["@@iterator"] != null) return Array.from(e);
}
function Bo(e) {
	if (Array.isArray(e)) return Vo(e);
}
function Vo(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function Ho(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function Uo(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? Ho(Object(n), !0).forEach(function(t) {
			Wo(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : Ho(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function Wo(e, t, n) {
	return (t = Go(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function Go(e) {
	var t = Ko(e, "string");
	return Po(t) == "symbol" ? t : t + "";
}
function Ko(e, t) {
	if (Po(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Po(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
var qo = { files: {
	transform: {
		"[Content_Types].xml": { insert: function(e) {
			var t = e.map(function(e) {
				return e.images;
			});
			if (t.some(Boolean)) return Jo(t);
		} },
		"xl/drawings/drawing{id}.xml": { insert: function(e, t) {
			t.sheetIndex, t.sheetId;
			var n = e.images;
			if (n) return Zo({ images: n });
		} },
		"xl/drawings/_rels/drawing{id}.xml.rels": { insert: function(e, t) {
			var n = t.sheetIndex;
			t.sheetId;
			var r = e.images;
			if (r) return Qo({
				images: r,
				sheetIndex: n
			});
		} }
	},
	write: { files: function(e, t) {
		t.read;
		var n = e.map(function(e) {
			return e.images;
		});
		if (n.some(Boolean)) return n.map(function(e, t) {
			return e ? e.reduce(function(e, n, r) {
				return Uo(Uo({}, e), {}, Wo({}, `xl/media/${Xo(n, {
					sheetIndex: t,
					imageIndex: r
				})}`, n.content));
			}, {}) : {};
		}).reduce(function(e, t) {
			return Uo(Uo({}, e), t);
		}, {});
	} }
} };
function Jo(e) {
	for (var t = e.reduce(function(e, t) {
		return [].concat(Io(e), Io(t || []));
	}, []), n = "", r = Fo(Yo(t)), i; !(i = r()).done;) {
		var a = i.value, o = a.fileExtension, s = a.contentType;
		n += `<Default Extension="${o}" ContentType="${s}"/>`;
	}
	return n;
}
function Yo(e) {
	for (var t = [], n = function(e) {
		var n = No(e.contentType);
		t.find(function(e) {
			return e.fileExtension === n;
		}) || t.push({
			fileExtension: n,
			contentType: e.contentType
		});
	}, r = Fo(e), i; !(i = r()).done;) {
		var a = i.value;
		n(a);
	}
	return t;
}
function Xo(e, t) {
	var n = t.sheetIndex, r = t.imageIndex;
	return `sheet${n + 1}-image${r + 1}.${No(e.contentType)}`;
}
function Zo(e) {
	for (var t = e.images, n = "", r = 0, i = function() {
		var e = o.value, t = r + 1, i = function(t) {
			return ts(t, e.dpi);
		};
		n += "<xdr:oneCellAnchor>", n += "<xdr:from>", n += `<xdr:col>${e.anchor.column - 1}</xdr:col>`, n += `<xdr:colOff>${typeof e.offsetX == "number" ? i(e.offsetX) : 0}</xdr:colOff>`, n += `<xdr:row>${e.anchor.row - 1}</xdr:row>`, n += `<xdr:rowOff>${typeof e.offsetY == "number" ? i(e.offsetY) : 0}</xdr:rowOff>`, n += "</xdr:from>", n += `<xdr:ext cx="${i(e.width)}" cy="${i(e.height)}"/>`, n += "<xdr:pic>", n += "<xdr:nvPicPr>", n += `<xdr:cNvPr id="${t}" name="${e.title ? oi(e.title) : "Picture " + t}" descr="${e.description ? oi(e.description) : ""}"/>`, n += "<xdr:cNvPicPr>", n += "<a:picLocks noChangeAspect=\"1\"/>", n += "</xdr:cNvPicPr>", n += "</xdr:nvPicPr>", n += "<xdr:blipFill>", n += `<a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId-image-${t}" cstate="print"/>`, n += "<a:stretch>", n += "<a:fillRect/>", n += "</a:stretch>", n += "</xdr:blipFill>", n += "<xdr:spPr>", n += "<a:prstGeom prst=\"rect\">", n += "<a:avLst/>", n += "</a:prstGeom>", n += "</xdr:spPr>", n += "</xdr:pic>", n += "<xdr:clientData/>", n += "</xdr:oneCellAnchor>", r++;
	}, a = Fo(t), o; !(o = a()).done;) i();
	return n;
}
function Qo(e) {
	var t = e.images, n = e.sheetIndex;
	return t.map(function(e, t) {
		return `<Relationship Id="rId-image-${t + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${Xo(e, {
			sheetIndex: n,
			imageIndex: t
		})}"/>`;
	}).join("");
}
var $o = 96, es = 96;
function ts(e, t) {
	var n = $o;
	return Math.round(e * 9525 * ($o / n) * (es / t));
}
// node_modules/write-excel-file/modules/xml/replaceElement.js
function ns(e, t, n) {
	return t.selfClosingTag ? e.slice(0, t.openingTagStartIndex) + n + e.slice(t.openingTagEndIndex + 1) : e.slice(0, t.openingTagStartIndex) + n + e.slice(t.closingTagEndIndex + 1);
}
// node_modules/write-excel-file/modules/xml/findElementInsideElement.js
function rs(e, t, n) {
	var r = so(uo(e, n), t);
	if (r) return fo(r, n), r;
}
// node_modules/write-excel-file/modules/xlsx/features/stickyRowsOrColumns.js
var is = { files: { transform: {
	"xl/worksheets/sheet{id}.xml": { transform: function(e, t, n) {
		var r = n.sheetIndex, i = n.sheetId;
		if (as(t)) {
			var a = t.stickyRowsCount, o = t.stickyColumnsCount, s = {
				ySplit: a || 0,
				xSplit: o || 0,
				topLeftCell: Mi(a || 0, o || 0),
				activePane: "bottomRight",
				state: "frozen"
			}, c = so(e, "sheetView");
			if (c) {
				var l = rs(e, "pane", c), u = di("pane", s);
				e = l ? ns(e, l, u) : lo(e, c, u);
			} else {
				if (so(e, "sheetViews")) throw Error(`xl/worksheets/sheet${i}.xml: <sheetViews/> element exists but it doesn't contain any <sheetView/> elements`);
				var d = {
					tabSelected: +(r === 0),
					workbookViewId: 0
				}, f = li("sheetViews") + li("sheetView", d) + di("pane", s) + ui("sheetView", d) + ui("sheetViews"), p = so(e, "worksheet");
				e = _o(e, p, f);
			}
		}
		return e;
	} },
	"xl/workbook.xml": { transform: function(e, t) {
		if (t.some(as) && !so(e, "workbookView")) {
			if (so(e, "bookViews")) throw Error("xl/workbook.xml: <bookViews/> element exists but it doesn't contain any <workbookView/> elements");
			return xo(e, "<bookViews><workbookView/></bookViews>", wo("xl/workbook.xml", "workbook"), "workbook");
		}
		return e;
	} }
} } };
function as(e) {
	return !!e.stickyRowsCount || !!e.stickyColumnsCount;
}
// node_modules/write-excel-file/modules/xlsx/getFeatures.js
function os(e) {
	var t = [];
	return t.push(Oo), t.push(qo), t.push(is), e && (e.forEach(cs), t = t.concat(e)), t;
}
var ss = [
	"[Content_Types].xml",
	"_rels/.rels",
	"xl/styles.xml",
	"xl/workbook.xml",
	"xl/_rels/workbook.xml.rels",
	"xl/worksheets/sheet{id}.xml",
	"xl/worksheets/_rels/sheet{id}.xml.rels",
	"xl/drawings/drawing{id}.xml",
	"xl/drawings/_rels/drawing{id}.xml.rels"
];
function cs(e) {
	if (e.files && e.files.transform) for (var t = 0, n = Object.keys(e.files.transform); t < n.length; t++) {
		var r = n[t];
		if (ss.indexOf(r) < 0) throw Error(`Unknown file to transform: ${r}`);
	}
}
// node_modules/write-excel-file/modules/xlsx/validateSheetData.js
function ls(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = us(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function us(e, t) {
	if (e) {
		if (typeof e == "string") return ds(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? ds(e, t) : void 0;
	}
}
function ds(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function fs(e) {
	if (!Array.isArray(e)) throw TypeError("Expected sheet data to be an array of rows");
	for (var t = ls(e), n; !(n = t()).done;) {
		var r = n.value;
		if (Array.isArray(r)) return;
		throw Error("Expected each sheet data row to be an array");
	}
}
// node_modules/write-excel-file/modules/xlsx/initializeSharedStrings.js
function ps() {
	var e = [], t = {};
	return {
		getSharedStrings: function() {
			return e;
		},
		findOrCreateSharedString: function(n) {
			var r = t[n];
			return r === void 0 && (r = e.length, t[n] = r, e.push(n)), r;
		}
	};
}
// node_modules/write-excel-file/modules/xlsx/validateSheetName.js
var ms = /[\[\]\/\\:*?]+/;
function hs(e) {
	if (!e) throw Error("Sheet name can't be empty");
	if (e.length > 31) throw Error(`Sheet name "${e}" can't be longer than 31 characters`);
	if (ms.test(e)) throw Error(`Sheet name "${e}" contains illegal characters: []/\\:*?`);
}
// node_modules/write-excel-file/modules/xlsx/initializeSheets.js
function gs(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = _s(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _s(e, t) {
	if (e) {
		if (typeof e == "string") return vs(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? vs(e, t) : void 0;
	}
}
function vs(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function ys(e, t, n) {
	for (var r = ps(), i = r.getSharedStrings, a = r.findOrCreateSharedString, o = xs(n), s = Qa(o), c = s.getCellStyles, l = s.findOrCreateCellStyle, u = t.map(function(e) {
		return e.sheet;
	}), d = gs(u), f; !(f = d()).done;) {
		var p = f.value;
		hs(p);
	}
	for (var m = [], h = 0; h < u.length;) m.push({
		sheetData: e[h],
		sheetOptions: t[h],
		sheetIndex: h,
		sheetId: bs(h),
		hasDefaultFont: !!o,
		findOrCreateCellStyle: l,
		findOrCreateSharedString: a
	}), h++;
	return {
		sheets: u.map(function(e, t) {
			var n = t;
			return {
				sheetId: bs(n),
				sheetName: e,
				sheetXmlParameters: m[n]
			};
		}),
		getSharedStrings: i,
		getCellStyles: c
	};
}
function bs(e) {
	return String(e + 1);
}
function xs(e) {
	var t = e.fontFamily, n = e.fontSize;
	if (t || typeof n == "number") return {
		fontFamily: t,
		fontSize: n
	};
}
// node_modules/write-excel-file/modules/getSheetData/getSheetData.js
function Ss(e, t) {
	var n;
	return t.some(function(e) {
		return e.header;
	}) && (n = t.map(function(e) {
		return e.header || null;
	})), (n ? [n] : []).concat(e.map(function(e, n) {
		return t.map(function(t) {
			var r = t.cell;
			return r(e, n);
		});
	}));
}
// node_modules/write-excel-file/modules/xlsx/helpers/features/getWrittenFiles.js
function Cs(e) {
	"@babel/helpers - typeof";
	return Cs = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Cs(e);
}
function ws(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function Ts(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? ws(Object(n), !0).forEach(function(t) {
			Es(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : ws(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function Es(e, t, n) {
	return (t = Ds(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function Ds(e) {
	var t = Os(e, "string");
	return Cs(t) == "symbol" ? t : t + "";
}
function Os(e, t) {
	if (Cs(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Cs(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function ks(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = As(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function As(e, t) {
	if (e) {
		if (typeof e == "string") return js(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? js(e, t) : void 0;
	}
}
function js(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function Ms(e, t, n) {
	for (var r = n.read, i = {}, a = ks(e), o; !(o = a()).done;) {
		var s = o.value;
		if (s.files && s.files.write && s.files.write.files) {
			var c = s.files.write.files(t, { read: r });
			c && (i = Ts(Ts({}, i), c));
		}
	}
	return i;
}
// node_modules/write-excel-file/modules/xlsx/generateXlsxFileContents.js
function Ns(e) {
	"@babel/helpers - typeof";
	return Ns = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Ns(e);
}
var Ps = ["data"];
function Fs(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function Is(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? Fs(Object(n), !0).forEach(function(t) {
			Ls(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : Fs(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function Ls(e, t, n) {
	return (t = Rs(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function Rs(e) {
	var t = zs(e, "string");
	return Ns(t) == "symbol" ? t : t + "";
}
function zs(e, t) {
	if (Ns(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Ns(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function Bs(e, t) {
	if (e == null) return {};
	var n, r, i = Vs(e, t);
	if (Object.getOwnPropertySymbols) {
		var a = Object.getOwnPropertySymbols(e);
		for (r = 0; r < a.length; r++) n = a[r], t.indexOf(n) === -1 && {}.propertyIsEnumerable.call(e, n) && (i[n] = e[n]);
	}
	return i;
}
function Vs(e, t) {
	if (e == null) return {};
	var n = {};
	for (var r in e) if ({}.hasOwnProperty.call(e, r)) {
		if (t.indexOf(r) !== -1) continue;
		n[r] = e[r];
	}
	return n;
}
function Hs(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = Us(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Us(e, t) {
	if (e) {
		if (typeof e == "string") return Ws(e, t);
		var n = {}.toString.call(e).slice(8, -1);
		return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? Ws(e, t) : void 0;
	}
}
function Ws(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function Gs(e, t, n) {
	var r = Zs(e, t, n), i = r.sheets, a = r.options, o = i.map(function(e) {
		return e.data;
	}), s = i.map(function(e) {
		return e.options;
	});
	s = Qs(s), s = $s(s);
	var c = os(a.features), l = {}, u = function(e) {
		return l[e];
	}, d = function(e) {
		for (var t = 0, n = Object.keys(e); t < n.length; t++) {
			var r = n[t];
			Ys(r), Xs(r, e[r]), l[r] = e[r];
		}
	}, f = ys(o, s, a), p = f.sheets, m = f.getSharedStrings, h = f.getCellStyles;
	l["[Content_Types].xml"] = xi({
		sheetIds: p.map(function(e) {
			return e.sheetId;
		}),
		features: c,
		sheetsOptions: s
	}), l["_rels/.rels"] = bi({
		features: c,
		sheetsOptions: s
	}), l["xl/_rels/workbook.xml.rels"] = yi({
		sheetIds: p.map(function(e) {
			return e.sheetId;
		}),
		features: c,
		sheetsOptions: s
	}), l["xl/workbook.xml"] = _i({
		sheetIdsAndNames: p.map(function(e) {
			return {
				sheetId: e.sheetId,
				sheetName: e.sheetName
			};
		}),
		features: c,
		sheetsOptions: s
	});
	for (var g = 0, _ = Hs(p), v; !(v = _()).done;) {
		var y = v.value, b = y.sheetId, x = y.sheetXmlParameters, S = s[g];
		l[`xl/worksheets/sheet${b}.xml`] = ja(x, c), l[`xl/worksheets/_rels/sheet${b}.xml.rels`] = Ma({
			sheetIndex: g,
			sheetId: b,
			sheetOptions: S,
			features: c
		}), l[`xl/drawings/drawing${b}.xml`] = Ci({
			sheetIndex: g,
			sheetId: b,
			sheetOptions: S,
			features: c
		}), l[`xl/drawings/_rels/drawing${b}.xml.rels`] = Ei({
			sheetIndex: g,
			sheetId: b,
			sheetOptions: S,
			features: c
		}), g++;
	}
	return d(Ms(c, s, { read: u })), l["xl/styles.xml"] = ro(h(), s, c), l["xl/sharedStrings.xml"] = La(m()), Ks(l, p), l;
}
function Ks(e, t) {
	for (var n = Hs(t), r; !(r = n()).done;) {
		var i = r.value.sheetId;
		if (e[`xl/drawings/drawing${i}.xml`] === "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><xdr:wsDr xmlns:xdr=\"http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\"></xdr:wsDr>") {
			if (delete e[`xl/drawings/drawing${i}.xml`], delete e[`xl/drawings/_rels/drawing${i}.xml.rels`], !Js(e, `xl/worksheets/sheet${i}.xml`, Aa(di))) throw Error(qs);
			Js(e, `xl/worksheets/_rels/sheet${i}.xml.rels`, Na(i)), Js(e, "[Content_Types].xml", Si(i));
		}
	}
}
var qs = "Couldn't remove unused drawings";
function Js(e, t, n) {
	if (!e[t]) throw Error(`File not found: ${t}`);
	if (e[t].indexOf(n) < 0) throw Error(`Substring "${n}" not found in "${t}"`);
	var r = e[t], i = r.replace(n, "");
	return e[t] = i, r !== i;
}
function Ys(e) {
	if (e[0] === "/") throw Error("File path must not start with a slash (/)");
}
function Xs(e, t) {
	if (!t) throw Error(`File \`content\` not specified: ${e}`);
}
function Zs(e, t, n) {
	if (Array.isArray(e)) {
		if (e.length === 0 || Array.isArray(e[0])) {
			if (fs(e), Array.isArray(e[0]) && e.length > 0 && Array.isArray(e[0][0])) throw Error("In order to write multiple sheets, pass an array of sheet objects");
			return {
				sheets: [{
					data: e,
					options: t || {}
				}],
				options: n || {}
			};
		}
		if (ra(e[0])) {
			if (ra(t) && Array.isArray(t.schema)) throw Error("`schema` parameter was removed, use `columns` parameter instead");
			return ra(t) && Array.isArray(t.columns) ? Zs(Ss(e, t.columns), t, n) : {
				sheets: e.map(function(e) {
					var t = e.data, n = Bs(e, Ps);
					if (!t) throw Error("`data` property is required for each sheet");
					return fs(t), {
						data: t,
						options: n || {}
					};
				}),
				options: t || {}
			};
		}
		throw Error("Invalid first argument: must be either sheet data — an array of arrays — or an array of sheet objects");
	}
	throw Error("Invalid first argument: must be an array");
}
function Qs(e) {
	return e.map(function(e, t) {
		return Is(Is({}, e), {}, { sheet: e.sheet || `Sheet${t + 1}` });
	});
}
function $s(e) {
	var t = 0;
	return e.map(function(e) {
		return Is(Is({}, e), {}, { conditionalFormatting: e.conditionalFormatting && e.conditionalFormatting.map(function(e) {
			return Is(Is({}, e), {}, { _globalIndex: t++ });
		}) });
	});
}
// node_modules/write-excel-file/modules/export/writeXlsxFileUniversal.js
function ec(e, t, n) {
	return { toBlob: function() {
		return rc(e, t, n, yn);
	} };
}
function tc(e, t, n, r, i, a) {
	return Gr(Gs(e, t, n), r).then(function(e) {
		var t = i(e);
		return a ? t.then(function(e) {
			return nc(e);
		}) : nc(t);
	});
}
function nc(e) {
	return new Blob([e], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function rc(e, t, n, r) {
	return tc(e, t, n, r, Ur, !0);
}
// node_modules/read-excel-file/modules/saxen/parser.js
function ic(e) {
	"@babel/helpers - typeof";
	return ic = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, ic(e);
}
function ac(e) {
	var t = String.fromCharCode, n = Object.prototype.hasOwnProperty, r = /&#(\d+);|&#x([0-9a-f]+);|&(\w+);/gi, i = {
		amp: "&",
		apos: "'",
		gt: ">",
		lt: "<",
		quot: "\""
	};
	Object.keys(i).forEach(function(e) {
		i[e.toUpperCase()] = i[e];
	});
	function a(e, r, a, o) {
		return o ? n.call(i, o) ? i[o] : "&" + o + ";" : t(r || parseInt(a, 16));
	}
	function o(e) {
		return e.length > 3 && e.indexOf("&") !== -1 ? e.replace(r, a) : e;
	}
	var s = "non-whitespace outside of root node";
	function c(e) {
		return Error(e);
	}
	function l(e) {
		return "missing namespace for prefix <" + e + ">";
	}
	function u(e) {
		return {
			get: e,
			enumerable: !0
		};
	}
	function d(e) {
		var t = {}, n;
		for (n in e) t[n] = e[n];
		return t;
	}
	var f = Symbol("nameCache");
	function p(e) {
		return e + "$uri";
	}
	function m(e) {
		var t = {}, n, r;
		for (n in e) r = e[n], t[r] = r, t[p(r)] = n;
		return t;
	}
	function h() {
		return {
			line: 0,
			column: 0
		};
	}
	function g(e) {
		throw e;
	}
	function _(e) {
		if (!this) return new _(e);
		var t = e && e.proxy, n, r, i, a, v = g, y, b, x, S, C = h, w = !1, T = !1, E = "", D = !1, O = !1, k = null, A = !1, j, M, N, P;
		function F(e) {
			e instanceof Error || (e = c(e)), k = e, v(e, C);
		}
		function I(e) {
			y && (e instanceof Error || (e = c(e)), y(e, C));
		}
		this.on = function(e, t) {
			if (typeof t != "function") throw c("required args <name, cb>");
			switch (e) {
				case "openTag":
					r = t;
					break;
				case "text":
					n = t;
					break;
				case "closeTag":
					i = t;
					break;
				case "error":
					v = t;
					break;
				case "warn":
					y = t;
					break;
				case "cdata":
					a = t;
					break;
				case "attention":
					S = t;
					break;
				case "question":
					x = t;
					break;
				case "comment":
					b = t;
					break;
				default: throw c("unsupported event: " + e);
			}
			return this;
		}, this.ns = function(e) {
			if (e === void 0 && (e = {}), ic(e) !== "object") throw c("required args <nsMap={}>");
			var t = {}, n;
			for (n in e) t[n] = e[n];
			return O = !0, P = t, this;
		};
		function L() {
			j = O ? [] : null, M = O ? m(P) : null, N = [], C = h, A = !1, k = null, T = !1, E = "";
		}
		this.parse = function(e) {
			if (typeof e != "string") throw c("required args <xml=string>");
			if (w) throw c("parse during stream; call end() first");
			return L(), R(e), C = h, A = !1, k;
		}, this.write = function(e) {
			if (typeof e != "string") throw c("required args <xml=string>");
			return w ||= (L(), !0), k || (E = R(E + e, !0) || ""), this;
		}, this.end = function() {
			return w || L(), w = !1, k || R(E), E = "", C = h, A = !1, k;
		}, this.stop = function() {
			A = !0;
		};
		function R(e) {
			var c = arguments.length > 1 && arguments[1] !== void 0 && arguments[1], m = null, h = null, g, _ = 0, v = !1, y = !1, w = 0, E = 0, k, L, R, z, B, V, H, ee, U, W = "", G = 0, te;
			function ne(e, t) {
				var n = e.indexOf(":");
				if (n === -1) return e;
				var r = M[e.substring(0, n)];
				return r ? t === r ? e.substr(n + 1) : r + e.substr(n) : (I(l(e.substring(0, n))), null);
			}
			function re() {
				if (te !== null) return te;
				var e, t, n = O && M.xmlns, r = O && D ? [] : null, i = G, a = W, s = a.length, c, l, u, f, m, h = {}, g = /* @__PURE__ */ new Set(), v, y, b;
				parseAttr: for (; i < s; i++) if (v = !1, y = a.charCodeAt(i), !(y === 32 || y < 14 && y > 8)) {
					for ((y < 65 || y > 122 || y > 90 && y < 97) && y !== 95 && y !== 58 && (I("illegal first char attribute name"), v = !0), b = i + 1; b < s; b++) if (y = a.charCodeAt(b), !(y > 96 && y < 123 || y > 64 && y < 91 || y > 47 && y < 59 || y === 46 || y === 45 || y === 95)) {
						if (y === 32 || y < 14 && y > 8) {
							I("missing attribute value"), i = b;
							continue parseAttr;
						}
						if (y === 61) break;
						I("illegal attribute name char"), v = !0;
					}
					if (m = a.substring(i, b), m === "xmlns:xmlns" && (I("illegal declaration of xmlns"), v = !0), y = a.charCodeAt(b + 1), y === 34) b = a.indexOf("\"", i = b + 2), b === -1 && (b = a.indexOf("'", i), b !== -1 && (I("attribute value quote missmatch"), v = !0));
					else if (y === 39) b = a.indexOf("'", i = b + 2), b === -1 && (b = a.indexOf("\"", i), b !== -1 && (I("attribute value quote missmatch"), v = !0));
					else for (I("missing attribute value quotes"), v = !0, b += 1; b < s && (y = a.charCodeAt(b + 1), !(y === 32 || y < 14 && y > 8)); b++);
					for (b === -1 && (I("missing closing quotes"), b = s, v = !0), v || (u = a.substring(i, b)), i = b; b + 1 < s && (y = a.charCodeAt(b + 1), !(y === 32 || y < 14 && y > 8)); b++) i === b && (I("illegal character after attribute end"), v = !0);
					if (i = b + 1, v) continue parseAttr;
					if (g.has(m)) I("attribute <" + m + "> already defined");
					else if (g.add(m), !O) h[m] = u;
					else if (D) {
						if (l = m === "xmlns" ? "xmlns" : m.charCodeAt(0) === 120 && m.substr(0, 6) === "xmlns:" ? m.substr(6) : null, l !== null) {
							if (e = o(u), t = p(l), f = P[e], !f) {
								if (l === "xmlns" || t in M && M[t] !== e) do
									f = "ns" + _++;
								while (M[f] !== void 0);
								else f = l;
								P[e] = f;
							}
							M[l] !== f && (c ||= (M = d(M), !0), M[l] = f, l === "xmlns" && (M[p(f)] = e, n = f), M[t] = e), h[m] = u;
							continue;
						}
						r.push(m, u);
					} else m = ne(m, n), m !== null && (h[m] = u);
				}
				if (D) for (i = 0, s = r.length; i < s; i++) m = ne(r[i++], n), u = r[i], m !== null && (h[m] = u);
				return te = h;
			}
			function ie() {
				for (var t = /(\r\n|\r|\n)/g, n = 0, r = 0, i = 0, a = E, o, s; w >= i && (o = t.exec(e), !(!o || (a = o[0].length + o.index, a > w)));) n += 1, i = a;
				return w == -1 ? (r = a, s = e.substring(E)) : E === 0 ? s = e.substring(E, w) : (r = w - i, s = E == -1 ? e.substring(w) : e.substring(w, E + 1)), {
					data: s,
					line: n,
					column: r
				};
			}
			for (C = ie, t && (U = Object.create({}, {
				name: u(function() {
					return H;
				}),
				originalName: u(function() {
					return ee;
				}),
				attrs: u(re),
				ns: u(function() {
					return M;
				})
			})); E !== -1;) {
				if (w = e.charCodeAt(E) === 60 ? E : e.indexOf("<", E), w === -1) {
					if (c) return e.substring(E);
					if (N.length) return F("unexpected end of file");
					if (!T) return F("missing start tag");
					E < e.length && e.substring(E).trim() && I(s);
					return;
				}
				if (T ||= !0, E !== w) {
					if (N.length) {
						if (n && (n(e.substring(E, w), o, C), A)) return;
					} else if (e.substring(E, w).trim() && (I(s), A)) return;
				}
				if (z = e.charCodeAt(w + 1), z === 33) {
					if (R = e.charCodeAt(w + 2), R === 91 && e.substr(w + 3, 6) === "CDATA[") {
						if (E = e.indexOf("]]>", w), E === -1) return c ? e.substring(w) : F("unclosed cdata");
						if (a && (a(e.substring(w + 9, E), C), A)) return;
						E += 3;
						continue;
					}
					if (R === 45 && e.charCodeAt(w + 3) === 45) {
						if (E = e.indexOf("-->", w), E === -1) return c ? e.substring(w) : F("unclosed comment");
						if (b && (b(e.substring(w + 4, E), o, C), A)) return;
						E += 3;
						continue;
					}
				}
				if (z === 63) {
					if (E = e.indexOf("?>", w), E === -1) return c ? e.substring(w) : F("unclosed question");
					if (x && (x(e.substring(w, E + 2), C), A)) return;
					E += 2;
				} else {
					for (k = w + 1;; k++) {
						if (B = e.charCodeAt(k), isNaN(B)) return c ? e.substring(w) : (E = -1, F("unclosed tag"));
						if (B === 34) R = e.indexOf("\"", k + 1), k = R === -1 ? k : R;
						else if (B === 39) R = e.indexOf("'", k + 1), k = R === -1 ? k : R;
						else if (B === 62) {
							E = k;
							break;
						}
					}
					if (z === 33) {
						if (S && (S(e.substring(w, E + 1), o, C), A)) return;
						E += 1;
					} else {
						if (te = {}, z === 47) {
							if (v = !1, y = !0, !N.length) return F("missing open tag");
							if (k = H = N.pop(), R = w + 2 + k.length, e.substring(w + 2, R) !== k) return F("closing tag mismatch");
							for (; R < E; R++) if (z = e.charCodeAt(R), !(z === 32 || z > 8 && z < 14)) return F("close tag");
						} else {
							if (e.charCodeAt(E - 1) === 47 ? (k = H = e.substring(w + 1, E - 1), v = !0, y = !0) : (k = H = e.substring(w + 1, E), v = !0, y = !1), !(z > 96 && z < 123 || z > 64 && z < 91 || z === 95 || z === 58)) return F("illegal first char nodeName");
							for (R = 1, L = k.length; R < L; R++) if (z = k.charCodeAt(R), !(z > 96 && z < 123 || z > 64 && z < 91 || z > 47 && z < 59 || z === 45 || z === 95 || z == 46)) {
								if (z === 32 || z < 14 && z > 8) {
									H = k.substring(0, R), te = null;
									break;
								}
								return F("invalid nodeName");
							}
							y || N.push(H);
						}
						if (O) {
							g = M, v && (y || j.push(g), te === null && (D = k.indexOf("xmlns", R) !== -1) && (G = R, W = k, re(), D = !1)), ee = H, h !== M && (m = M[f], m === void 0 && (m = M[f] = {}), h = M);
							var ae = m[H];
							if (ae !== void 0) H = ae;
							else {
								if (z = H.indexOf(":"), z !== -1) {
									if (V = M[H.substring(0, z)], !V) return F("missing namespace on <" + ee + ">");
									H = H.substr(z + 1);
								} else V = M.xmlns;
								V && (H = V + ":" + H), m[ee] = H;
							}
						}
						if (v && (G = R, W = k, r && (t ? r(U, o, y, C) : r(H, re, o, y, C), A))) return;
						if (y) {
							if (i && (i(t ? U : H, o, v, C), A)) return;
							O && (M = v ? g : j.pop());
						}
						E += 1;
					}
				}
			}
		}
	}
	return new _(e);
}
// node_modules/read-excel-file/modules/xml/parseXmlStream.saxen.js
function oc(e, t, n, r) {
	var i = !1, a = function() {
		if (i) throw Error("Errored");
	}, o, s = new ac();
	return {
		promise: new Promise(function(a, c) {
			o = a, s.on("error", function(e) {
				throw i = !0, e;
			}), s.on("text", function(t, n) {
				r && r(n(t), e);
			}), s.on("openTag", function(n, r, i, a, o) {
				if (t) {
					var s = r();
					for (var c in s) s[sc(c, !0)] = i(s[c]);
					t(sc(n), s, e);
				}
			}), s.on("closeTag", function(t) {
				n && n(sc(t), e);
			});
		}),
		write: function(e) {
			a(), s.write(e);
		},
		end: function() {
			a(), s.end(), o();
		}
	};
}
function sc(e, t) {
	for (var n = 0; n < e.length;) {
		if (e[n] === ":" && !(t && n === 5 && e.slice(0, 5) === "xmlns")) return e.slice(n + 1);
		n++;
	}
	return e;
}
// node_modules/read-excel-file/modules/xlsx/InvalidSpreadsheetError.js
function cc(e) {
	"@babel/helpers - typeof";
	return cc = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, cc(e);
}
function lc(e, t) {
	for (var n = 0; n < t.length; n++) {
		var r = t[n];
		r.enumerable = r.enumerable || !1, r.configurable = !0, "value" in r && (r.writable = !0), Object.defineProperty(e, dc(r.key), r);
	}
}
function uc(e, t, n) {
	return t && lc(e.prototype, t), n && lc(e, n), Object.defineProperty(e, "prototype", { writable: !1 }), e;
}
function dc(e) {
	var t = fc(e, "string");
	return cc(t) === "symbol" ? t : String(t);
}
function fc(e, t) {
	if (cc(e) !== "object" || e === null) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (cc(r) !== "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function pc(e, t) {
	if (!(e instanceof t)) throw TypeError("Cannot call a class as a function");
}
function mc(e, t) {
	if (typeof t != "function" && t !== null) throw TypeError("Super expression must either be null or a function");
	e.prototype = Object.create(t && t.prototype, { constructor: {
		value: e,
		writable: !0,
		configurable: !0
	} }), Object.defineProperty(e, "prototype", { writable: !1 }), t && Sc(e, t);
}
function hc(e) {
	var t = bc();
	return function() {
		var n = Cc(e), r;
		if (t) {
			var i = Cc(this).constructor;
			r = Reflect.construct(n, arguments, i);
		} else r = n.apply(this, arguments);
		return gc(this, r);
	};
}
function gc(e, t) {
	if (t && (cc(t) === "object" || typeof t == "function")) return t;
	if (t !== void 0) throw TypeError("Derived constructors may only return object or undefined");
	return _c(e);
}
function _c(e) {
	if (e === void 0) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
	return e;
}
function vc(e) {
	var t = typeof Map == "function" ? /* @__PURE__ */ new Map() : void 0;
	return vc = function(e) {
		if (e === null || !xc(e)) return e;
		if (typeof e != "function") throw TypeError("Super expression must either be null or a function");
		if (t !== void 0) {
			if (t.has(e)) return t.get(e);
			t.set(e, n);
		}
		function n() {
			return yc(e, arguments, Cc(this).constructor);
		}
		return n.prototype = Object.create(e.prototype, { constructor: {
			value: n,
			enumerable: !1,
			writable: !0,
			configurable: !0
		} }), Sc(n, e);
	}, vc(e);
}
function yc(e, t, n) {
	return yc = bc() ? Reflect.construct.bind() : function(e, t, n) {
		var r = [null];
		r.push.apply(r, t);
		var i = new (Function.bind.apply(e, r))();
		return n && Sc(i, n.prototype), i;
	}, yc.apply(null, arguments);
}
function bc() {
	if (typeof Reflect > "u" || !Reflect.construct || Reflect.construct.sham) return !1;
	if (typeof Proxy == "function") return !0;
	try {
		return Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {})), !0;
	} catch {
		return !1;
	}
}
function xc(e) {
	return Function.toString.call(e).indexOf("[native code]") !== -1;
}
function Sc(e, t) {
	return Sc = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(e, t) {
		return e.__proto__ = t, e;
	}, Sc(e, t);
}
function Cc(e) {
	return Cc = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(e) {
		return e.__proto__ || Object.getPrototypeOf(e);
	}, Cc(e);
}
var wc = /*#__PURE__*/ function(e) {
	mc(n, e);
	var t = hc(n);
	function n(e) {
		var r;
		return pc(this, n), r = t.call(this, e), r.name = "InvalidSpreadsheetError", r;
	}
	return uc(n);
}(/*#__PURE__*/ vc(Error));
// node_modules/read-excel-file/modules/xml/parseXml.js
function Tc(e, t, n, r, i, a) {
	var o = oc(t, n, r, i);
	return a ? s(o, e, a) : (o.write(e), o.end()), o.promise.then(function(e) {
		return e;
	}, function(e) {
		var t = new wc(e.message);
		throw t.stack = e.stack, t.cause = e, t;
	});
	function s(e, t, n, r) {
		var i = 65536, a = 0, o = i, s = function() {
			a++;
			var r = Date.now();
			if (t.length > o) {
				e.write(t.slice(0, o)), n && n(!1), t = t.slice(o);
				var i = Date.now() - r;
				return i < 3.5 ? o *= 2 : i > 7 && (o /= 2), !0;
			}
			return e.write(t), e.end(), n && n(!0), !1;
		};
		(function e() {
			s() && (r ? typeof setImmediate < "u" ? setImmediate(e) : setTimeout(e, 0) : e());
		})();
	}
}
// node_modules/read-excel-file/modules/zip/UnzipError.js
function Ec(e) {
	"@babel/helpers - typeof";
	return Ec = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Ec(e);
}
function Dc(e, t) {
	for (var n = 0; n < t.length; n++) {
		var r = t[n];
		r.enumerable = r.enumerable || !1, r.configurable = !0, "value" in r && (r.writable = !0), Object.defineProperty(e, kc(r.key), r);
	}
}
function Oc(e, t, n) {
	return t && Dc(e.prototype, t), n && Dc(e, n), Object.defineProperty(e, "prototype", { writable: !1 }), e;
}
function kc(e) {
	var t = Ac(e, "string");
	return Ec(t) === "symbol" ? t : String(t);
}
function Ac(e, t) {
	if (Ec(e) !== "object" || e === null) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Ec(r) !== "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function jc(e, t) {
	if (!(e instanceof t)) throw TypeError("Cannot call a class as a function");
}
function Mc(e, t) {
	if (typeof t != "function" && t !== null) throw TypeError("Super expression must either be null or a function");
	e.prototype = Object.create(t && t.prototype, { constructor: {
		value: e,
		writable: !0,
		configurable: !0
	} }), Object.defineProperty(e, "prototype", { writable: !1 }), t && Bc(e, t);
}
function Nc(e) {
	var t = Rc();
	return function() {
		var n = Vc(e), r;
		if (t) {
			var i = Vc(this).constructor;
			r = Reflect.construct(n, arguments, i);
		} else r = n.apply(this, arguments);
		return Pc(this, r);
	};
}
function Pc(e, t) {
	if (t && (Ec(t) === "object" || typeof t == "function")) return t;
	if (t !== void 0) throw TypeError("Derived constructors may only return object or undefined");
	return Fc(e);
}
function Fc(e) {
	if (e === void 0) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
	return e;
}
function Ic(e) {
	var t = typeof Map == "function" ? /* @__PURE__ */ new Map() : void 0;
	return Ic = function(e) {
		if (e === null || !zc(e)) return e;
		if (typeof e != "function") throw TypeError("Super expression must either be null or a function");
		if (t !== void 0) {
			if (t.has(e)) return t.get(e);
			t.set(e, n);
		}
		function n() {
			return Lc(e, arguments, Vc(this).constructor);
		}
		return n.prototype = Object.create(e.prototype, { constructor: {
			value: n,
			enumerable: !1,
			writable: !0,
			configurable: !0
		} }), Bc(n, e);
	}, Ic(e);
}
function Lc(e, t, n) {
	return Lc = Rc() ? Reflect.construct.bind() : function(e, t, n) {
		var r = [null];
		r.push.apply(r, t);
		var i = new (Function.bind.apply(e, r))();
		return n && Bc(i, n.prototype), i;
	}, Lc.apply(null, arguments);
}
function Rc() {
	if (typeof Reflect > "u" || !Reflect.construct || Reflect.construct.sham) return !1;
	if (typeof Proxy == "function") return !0;
	try {
		return Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {})), !0;
	} catch {
		return !1;
	}
}
function zc(e) {
	return Function.toString.call(e).indexOf("[native code]") !== -1;
}
function Bc(e, t) {
	return Bc = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(e, t) {
		return e.__proto__ = t, e;
	}, Bc(e, t);
}
function Vc(e) {
	return Vc = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(e) {
		return e.__proto__ || Object.getPrototypeOf(e);
	}, Vc(e);
}
var Hc = /*#__PURE__*/ function(e) {
	Mc(n, e);
	var t = Nc(n);
	function n() {
		return jc(this, n), t.apply(this, arguments);
	}
	return Oc(n);
}(/*#__PURE__*/ Ic(Error));
function Uc(e) {
	var t = new Hc(e.message);
	return e.stack && (t.stack = e.stack), Error.captureStackTrace && Error.captureStackTrace(t, Uc), t.cause = e, t;
}
// node_modules/read-excel-file/modules/zip/unzipFromUint8Array.js
function Wc(e, t) {
	return Gc(e, t, Kc, !0);
}
function Gc(e) {
	var t = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).filter, n = arguments.length > 2 ? arguments[2] : void 0;
	return arguments.length > 3 && arguments[3], n(e, { filter: function(e) {
		return !t || t({ path: e.name });
	} }).then(function(e) {
		return e;
	}, function(e) {
		throw qc(e) ? Uc(e) : e;
	});
}
function Kc(e) {
	return new Promise(function(t, n) {
		Hr(e, function(e, r) {
			e ? n(e) : t(r);
		});
	});
}
function qc(e) {
	return typeof e.code == "number";
}
// node_modules/read-excel-file/modules/xlsx/file/InvalidInputError.js
function Jc(e) {
	"@babel/helpers - typeof";
	return Jc = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Jc(e);
}
function Yc(e, t) {
	for (var n = 0; n < t.length; n++) {
		var r = t[n];
		r.enumerable = r.enumerable || !1, r.configurable = !0, "value" in r && (r.writable = !0), Object.defineProperty(e, Zc(r.key), r);
	}
}
function Xc(e, t, n) {
	return t && Yc(e.prototype, t), n && Yc(e, n), Object.defineProperty(e, "prototype", { writable: !1 }), e;
}
function Zc(e) {
	var t = Qc(e, "string");
	return Jc(t) === "symbol" ? t : String(t);
}
function Qc(e, t) {
	if (Jc(e) !== "object" || e === null) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Jc(r) !== "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function $c(e, t) {
	if (!(e instanceof t)) throw TypeError("Cannot call a class as a function");
}
function el(e, t) {
	if (typeof t != "function" && t !== null) throw TypeError("Super expression must either be null or a function");
	e.prototype = Object.create(t && t.prototype, { constructor: {
		value: e,
		writable: !0,
		configurable: !0
	} }), Object.defineProperty(e, "prototype", { writable: !1 }), t && cl(e, t);
}
function tl(e) {
	var t = ol();
	return function() {
		var n = ll(e), r;
		if (t) {
			var i = ll(this).constructor;
			r = Reflect.construct(n, arguments, i);
		} else r = n.apply(this, arguments);
		return nl(this, r);
	};
}
function nl(e, t) {
	if (t && (Jc(t) === "object" || typeof t == "function")) return t;
	if (t !== void 0) throw TypeError("Derived constructors may only return object or undefined");
	return rl(e);
}
function rl(e) {
	if (e === void 0) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
	return e;
}
function il(e) {
	var t = typeof Map == "function" ? /* @__PURE__ */ new Map() : void 0;
	return il = function(e) {
		if (e === null || !sl(e)) return e;
		if (typeof e != "function") throw TypeError("Super expression must either be null or a function");
		if (t !== void 0) {
			if (t.has(e)) return t.get(e);
			t.set(e, n);
		}
		function n() {
			return al(e, arguments, ll(this).constructor);
		}
		return n.prototype = Object.create(e.prototype, { constructor: {
			value: n,
			enumerable: !1,
			writable: !0,
			configurable: !0
		} }), cl(n, e);
	}, il(e);
}
function al(e, t, n) {
	return al = ol() ? Reflect.construct.bind() : function(e, t, n) {
		var r = [null];
		r.push.apply(r, t);
		var i = new (Function.bind.apply(e, r))();
		return n && cl(i, n.prototype), i;
	}, al.apply(null, arguments);
}
function ol() {
	if (typeof Reflect > "u" || !Reflect.construct || Reflect.construct.sham) return !1;
	if (typeof Proxy == "function") return !0;
	try {
		return Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {})), !0;
	} catch {
		return !1;
	}
}
function sl(e) {
	return Function.toString.call(e).indexOf("[native code]") !== -1;
}
function cl(e, t) {
	return cl = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(e, t) {
		return e.__proto__ = t, e;
	}, cl(e, t);
}
function ll(e) {
	return ll = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(e) {
		return e.__proto__ || Object.getPrototypeOf(e);
	}, ll(e);
}
var ul = {
	XLS_FILE_NOT_SUPPORTED: "You passed a legacy `.xls` file. Only `.xlsx` files are supported",
	FILE_NOT_SUPPORTED: "Doesn't look like an `.xlsx` file",
	INVALID_ZIP: "Couldn't unzip `.xlsx` file contents",
	NO_DATA: "No data"
}, dl = /*#__PURE__*/ function(e) {
	el(n, e);
	var t = tl(n);
	function n(e, r) {
		var i;
		return $c(this, n), i = t.call(this, ul[e] || e), i.code = e, i.name = "InvalidInputError", i.cause = r, i;
	}
	return Xc(n);
}(/*#__PURE__*/ il(Error));
// node_modules/read-excel-file/modules/export/filterZipArchiveEntry.js
function fl(e) {
	var t = e.path;
	return t.endsWith(".xml") || t.endsWith(".xml.rels");
}
// node_modules/read-excel-file/modules/xlsx/file/createFileTypeDetector.js
var pl = [80, 75], ml = [
	208,
	207,
	17,
	224
], hl = [pl, ml];
hl.indexOf(pl);
var gl = hl.indexOf(ml);
function _l() {
	var e, t = vl(hl), n = 0;
	return function(r) {
		if (isNaN(e)) {
			var i;
			t = t.filter(function(e) {
				if (r === hl[e][n]) return hl[e].length === n + 1 && (i = e), !0;
			}), t.length === 1 ? e = i : t.length === 0 && (e = -1);
		}
		return n++, e;
	};
}
function vl(e) {
	for (var t = [], n = 0; n < e.length;) t.push(n), n++;
	return t;
}
// node_modules/read-excel-file/modules/xlsx/file/validateLeadingBytes.js
function yl(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = bl(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function bl(e, t) {
	if (e) {
		if (typeof e == "string") return xl(e, t);
		var n = Object.prototype.toString.call(e).slice(8, -1);
		if (n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set") return Array.from(e);
		if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return xl(e, t);
	}
}
function xl(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function Sl(e) {
	for (var t = _l(), n = yl(e), r; !(r = n()).done;) {
		var i = r.value;
		if (Cl(i, t)) return;
	}
	wl(e.length);
}
function Cl(e, t) {
	var n = t(e);
	if (n !== void 0) {
		if (n === gl) throw new dl("XLS_FILE_NOT_SUPPORTED");
		if (n < 0) throw new dl("FILE_NOT_SUPPORTED");
		return !0;
	}
}
function wl(e) {
	throw new dl(e === 0 ? "NO_DATA" : "FILE_NOT_SUPPORTED");
}
// node_modules/read-excel-file/modules/utility/convertArrayBufferOrArrayBufferViewToUint8Array.js
function Tl(e) {
	return ArrayBuffer.isView(e) ? new Uint8Array(e.buffer, e.byteOffset, e.byteLength) : new Uint8Array(e);
}
// node_modules/read-excel-file/modules/utility/checkpoint.js
var El;
function Dl(e) {
	var t = Date.now();
	(typeof global < "u" ? global.READ_EXCEL_FILE_CHECKPOINTS : typeof window < "u" && window.READ_EXCEL_FILE_CHECKPOINTS) && (El && console.log("  -", t - El, "ms"), console.log("*", e)), El = t;
}
function Ol() {
	El = void 0;
}
// node_modules/read-excel-file/modules/export/unpackXlsxFileUniversal.js
function kl(e) {
	return Ol(), Dl("unpack files"), Al(e).then(function(e) {
		return Sl(e), Wc(e, { filter: fl }).then(function(e) {
			return e;
		}, function(e) {
			throw e instanceof Hc ? new dl("INVALID_ZIP", e.cause) : e;
		});
	});
}
function Al(e) {
	return e instanceof Blob ? e.arrayBuffer().then(Tl) : e instanceof ArrayBuffer || ArrayBuffer.isView(e) ? Promise.resolve(Tl(e)) : Promise.reject(new dl("INPUT_TYPE_NOT_SUPPORTED"));
}
// node_modules/read-excel-file/modules/xlsx/unescapeXlsxString.js
function jl(e) {
	return e.indexOf("_x") < 0 ? e : e.replace(/_x([0-9A-Fa-f]{4})_/g, function(e, t) {
		return String.fromCharCode(parseInt(t, 16));
	});
}
// node_modules/read-excel-file/modules/xlsx/parseSpreadsheetInfo.js
function Ml(e, t) {
	var n = r();
	return t(e, n, a, null, null).then(function() {
		return i(n);
	});
	function r() {
		return {
			workbookPr: void 0,
			sheets: []
		};
	}
	function i(e) {
		return {
			epoch1904: e.workbookPr ? e.workbookPr.epoch1904 : !1,
			sheets: e.sheets
		};
	}
	function a(e, t, n) {
		e === "workbookPr" ? n.workbookPr ||= { epoch1904: t.date1904 === "1" } : e === "sheet" && t.name && n.sheets.push({
			id: Number(t.sheetId),
			name: jl(t.name),
			relationId: t.id
		});
	}
}
// node_modules/read-excel-file/modules/xlsx/parseFilePaths.js
function Nl(e, t) {
	var n = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/", r = "http://purl.oclc.org/ooxml/officeDocument/relationships/", i = a();
	return t(e, i, s, null, null).then(function() {
		return o(i);
	});
	function a() {
		return {
			sheets: {},
			sharedStrings: void 0,
			styles: void 0
		};
	}
	function o(e) {
		return e;
	}
	function s(e, t, n) {
		e === "Relationship" && c(n, t.Id, t.Type, t.Target);
	}
	function c(e, t, i, a) {
		switch (i) {
			case n + "styles":
			case r + "styles":
				e.styles = l(a);
				break;
			case n + "sharedStrings":
			case r + "sharedStrings":
				e.sharedStrings = l(a);
				break;
			case n + "worksheet":
			case r + "worksheet": e.sheets[t] = l(a);
		}
	}
	function l(e) {
		return e[0] === "/" ? e.slice(1) : "xl/" + e;
	}
}
// node_modules/read-excel-file/modules/xlsx/parseStyles.js
function Pl(e) {
	"@babel/helpers - typeof";
	return Pl = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Pl(e);
}
var Fl = ["xfId"];
function Il(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function Ll(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? Il(Object(n), !0).forEach(function(t) {
			Rl(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : Il(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function Rl(e, t, n) {
	return t = zl(t), t in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function zl(e) {
	var t = Bl(e, "string");
	return Pl(t) === "symbol" ? t : String(t);
}
function Bl(e, t) {
	if (Pl(e) !== "object" || e === null) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Pl(r) !== "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function Vl(e, t) {
	if (e == null) return {};
	var n = Hl(e, t), r, i;
	if (Object.getOwnPropertySymbols) {
		var a = Object.getOwnPropertySymbols(e);
		for (i = 0; i < a.length; i++) r = a[i], t.indexOf(r) >= 0 || Object.prototype.propertyIsEnumerable.call(e, r) && (n[r] = e[r]);
	}
	return n;
}
function Hl(e, t) {
	if (e == null) return {};
	for (var n = {}, r = Object.keys(e), i, a = 0; a < r.length; a++) i = r[a], t.indexOf(i) >= 0 || (n[i] = e[i]);
	return n;
}
function Ul(e, t) {
	var n = r();
	return t(e, n, a, o, null).then(function() {
		return i(n);
	});
	function r() {
		return {
			numberFormats: [],
			baseStyles: [],
			styles: [],
			cellStyleXfs: !1,
			cellXfs: !1
		};
	}
	function i(e) {
		return e.styles.map(function(t) {
			if (t.xfId) {
				var n = t.xfId, r = Vl(t, Fl);
				return Ll(Ll({}, e.baseStyles[n]), r);
			}
			return t;
		});
	}
	function a(e, t, n) {
		if (e === "numFmt") {
			var r = Number(t.numFmtId), i = { id: r };
			r >= 100 && (i.template = jl(t.formatCode)), n.numberFormats[r] = i;
		} else if (e === "cellStyleXfs") n.cellStyleXfs = !0;
		else if (e === "cellXfs") n.cellXfs = !0;
		else if (e === "xf") {
			if (n.cellStyleXfs) n.baseStyles.push(s(t));
			else if (n.cellXfs) {
				var a = s(t, n.numberFormats);
				t.xfId && (a.xfId = Number(t.xfId)), n.styles.push(a);
			}
		}
	}
	function o(e, t) {
		e === "cellStyleXfs" ? t.cellStyleXfs = !1 : e === "cellXfs" && (t.cellXfs = !1);
	}
	function s(e, t) {
		var n = {};
		if (e.numFmtId) {
			var r = Number(e.numFmtId);
			n.numberFormat = t && t[r] ? t[r] : { id: r };
		}
		return n;
	}
}
// node_modules/read-excel-file/modules/xlsx/parseSharedStrings.js
function Wl(e, t) {
	var n = r();
	return t(e, n, a, o, s).then(function() {
		return i(n);
	});
	function r() {
		return {
			si: void 0,
			strings: []
		};
	}
	function i(e) {
		return e.strings;
	}
	function a(e, t, n) {
		e === "si" ? n.si = c() : n.si && l(e, t, n.si);
	}
	function o(e, t) {
		e === "si" ? (t.strings.push(jl(t.si.string)), t.si = void 0) : t.si && u(e, t.si);
	}
	function s(e, t) {
		t.si && d(e, t.si);
	}
	function c() {
		return {
			t: !1,
			r: !1,
			rPh: !1,
			string: ""
		};
	}
	function l(e, t, n) {
		e === "t" ? n.t = !0 : e === "r" ? n.r = !0 : e === "rPh" && (n.rPh = !0);
	}
	function u(e, t) {
		e === "t" ? t.t = !1 : e === "r" ? t.r = !1 : e === "rPh" && (t.rPh = !1);
	}
	function d(e, t) {
		t.rPh || t.t && (t.r ? t.string += e : t.string = e);
	}
}
// node_modules/read-excel-file/modules/xlsx/parseExcelTimestamp.js
function Gl(e, t) {
	var n = 17, r = 1, i = 1, a = 864e5, o = 365;
	t && (e += 4 * o + r + i);
	var s = r + i + 70 * o + n;
	return Math.floor((e - s) * a);
}
// node_modules/read-excel-file/modules/xlsx/isDateFormat.js
var Kl = /;@$/, ql = /[^a-z0#\?%]+/;
function Jl(e, t, n) {
	var r = n[e];
	return r === void 0 ? n[e] = Yl(t) : r;
}
function Yl(e) {
	return e = e.toLowerCase(), e = e.replace(Kl, ""), e = e.replace(/\\./g, " "), e.split(";").some(t);
	function t(e) {
		e = e.replace(/"[^"]*"/g, " "), e = e.replace(/(\[?[smhd]{1,2}\]?)[\.\,]00?0?/g, "$1"), e = e.replace(/\[([smhd]{1,2})\]/g, "$1"), e = e.replace(/\[[^\]]*\]/g, "");
		var t = e.split(ql).filter(function(e) {
			return e;
		});
		return t.length !== 0 && t.every(function(e) {
			return Xl.indexOf(e) >= 0;
		});
	}
}
var Xl = /* @__PURE__ */ "s.ss.m.mm.h.hh.am.pm.a.p.d.dd.ddd.dddd.aaa.aaaa.aaaaa.m.mm.mmm.mmmm.mmmmm.y.yy.yyyy.e.ee.eeee".split(".");
// node_modules/read-excel-file/modules/xlsx/isDateFormatStyle.js
function Zl(e, t, n, r) {
	return e.numberFormat ? !!(tu.indexOf(e.numberFormat.id) >= 0 || t && e.numberFormat.template === t || n && e.numberFormat.template && Jl(e.numberFormat.id, e.numberFormat.template, r)) : !1;
}
var Ql = [
	14,
	15,
	16,
	17,
	18,
	19,
	20,
	21,
	22,
	45,
	46,
	47
], $l = [
	27,
	28,
	29,
	30,
	31,
	32,
	33,
	34,
	35,
	36,
	50,
	51,
	52,
	53,
	54,
	55,
	56,
	57,
	58
], eu = [
	27,
	28,
	29,
	30,
	31,
	32,
	33,
	34,
	35,
	36,
	50,
	51,
	52,
	53,
	54,
	55,
	56,
	57,
	58
], tu = Ql.concat($l).concat(eu.filter(function(e) {
	return $l.indexOf(e) < 0;
})).concat([
	71,
	72,
	73,
	74,
	75,
	76,
	77,
	78,
	79,
	80,
	81
].filter(function(e) {
	return $l.indexOf(e) < 0;
}).filter(function(e) {
	return eu.indexOf(e) < 0;
}));
// node_modules/read-excel-file/modules/xlsx/parseCell.js
function nu(e, t) {
	return su(e) || ou(e, t) || iu(e, t) || ru();
}
function ru() {
	throw TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function iu(e, t) {
	if (e) {
		if (typeof e == "string") return au(e, t);
		var n = Object.prototype.toString.call(e).slice(8, -1);
		if (n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set") return Array.from(e);
		if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return au(e, t);
	}
}
function au(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function ou(e, t) {
	var n = e == null ? null : typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n != null) {
		var r, i, a, o, s = [], c = !0, l = !1;
		try {
			if (a = (n = n.call(e)).next, t === 0) {
				if (Object(n) !== n) return;
				c = !1;
			} else for (; !(c = (r = a.call(n)).done) && (s.push(r.value), s.length !== t); c = !0);
		} catch (e) {
			l = !0, i = e;
		} finally {
			try {
				if (!c && n.return != null && (o = n.return(), Object(o) !== o)) return;
			} finally {
				if (l) throw i;
			}
		}
		return s;
	}
}
function su(e) {
	if (Array.isArray(e)) return e;
}
var cu = [null, null];
function lu(e, t, n, r, i) {
	var a = nu(i, 7), o = a[0], s = a[1], c = a[2], l = a[3], u = a[4], d = a[5], f = a[6];
	switch (e || "n") {
		case "str": return n === void 0 ? "VALUE_MISSING" : n ? ["s", n] : cu;
		case "inlineStr": return r === void 0 ? "VALUE_MISSING" : ["s", r];
		case "s":
			if (!n) return "VALUE_MISSING";
			var p = Number(n);
			return isNaN(p) || o[p] === void 0 ? "VALUE_INVALID" : ["s", o[p]];
		case "b": return n ? n === "1" ? ["b", !0] : n === "0" ? ["b", !1] : "VALUE_INVALID" : "VALUE_MISSING";
		case "e": return n ? ["e", n] : "VALUE_MISSING";
		case "d":
			if (!n) return cu;
			var m = new Date(n);
			return isNaN(m.valueOf()) ? "VALUE_INVALID" : ["d", m.getTime()];
		case "n":
			if (!n) return cu;
			if (t) {
				var h = Number(t);
				if (isNaN(h) || s[h] === void 0) return "FORMAT_INVALID";
				if (Zl(s[h], u, d, l)) {
					var g = Number(n);
					return isNaN(g) ? "VALUE_INVALID" : ["d", Gl(g, c)];
				}
			}
			if (f) return ["n", n];
			var _ = Number(n);
			return isNaN(_) ? "VALUE_INVALID" : ["n", _];
		default: return "TYPE_INVALID";
	}
}
// node_modules/read-excel-file/modules/xlsx/parseCellAddress.js
function uu(e) {
	for (var t = 0, n = 0; n < e.length;) {
		var r = e.charCodeAt(n);
		if (r >= 48 && r <= 57) {
			var i = Number(e.slice(n));
			return isNaN(i) && du(e), [i, t];
		}
		t *= 26, t += e.charCodeAt(n) - 64, n++;
	}
	du(e);
}
function du(e) {
	throw Error(`<c r="${e}">`);
}
// node_modules/read-excel-file/modules/xlsx/parseSheet.js
function fu(e, t) {
	return hu(e) || mu(e, t) || _u(e, t) || pu();
}
function pu() {
	throw TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function mu(e, t) {
	var n = e == null ? null : typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n != null) {
		var r, i, a, o, s = [], c = !0, l = !1;
		try {
			if (a = (n = n.call(e)).next, t === 0) {
				if (Object(n) !== n) return;
				c = !1;
			} else for (; !(c = (r = a.call(n)).done) && (s.push(r.value), s.length !== t); c = !0);
		} catch (e) {
			l = !0, i = e;
		} finally {
			try {
				if (!c && n.return != null && (o = n.return(), Object(o) !== o)) return;
			} finally {
				if (l) throw i;
			}
		}
		return s;
	}
}
function hu(e) {
	if (Array.isArray(e)) return e;
}
function gu(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = _u(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _u(e, t) {
	if (e) {
		if (typeof e == "string") return vu(e, t);
		var n = Object.prototype.toString.call(e).slice(8, -1);
		if (n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set") return Array.from(e);
		if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return vu(e, t);
	}
}
function vu(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
var yu = null;
function bu(e, t, n) {
	var r = n.sharedStrings, i = n.styles, a = n.epoch1904, o = n.dateFormatDetectionCache, s = n.options, c = [
		r,
		i,
		a,
		o,
		s.dateFormat,
		s.smartDateParser !== !1,
		s.parseNumber
	], l = [], u = [], d = f();
	return t(e, d, y, b, x, v).then(function() {
		var e = d.sheetData, t = e.rowCount, n = e.columnCount, r = e.dataRowCount, i = e.dataColumnCount;
		if (r < t && (l = l.slice(0, r)), i < n) for (var a = 0; a < l.length;) l[a].length > i && (l[a] = l[a].slice(0, i)), a++;
		for (var o = gu(l), s; !(s = o()).done;) for (var c = s.value; c.length < i;) c.push(yu);
		return l;
	});
	function f() {
		return {
			dimension: void 0,
			sheetData: void 0
		};
	}
	function p(e) {
		return e.sheetData.rows;
	}
	function m(e, t) {
		e.sheetData.rowIndexShift += e.sheetData.rows.length - t.length, e.sheetData.rows = t;
	}
	function h(e) {
		return e.sheetData.errors;
	}
	function g(e, t) {
		e.sheetData.errors = t;
	}
	function _(e) {
		var t = e.row, n = e.column, r = e.error;
		throw new wc(`<c/> at row ${t}, col ${n}: ${r}`);
	}
	function v(e) {
		if (d.sheetData) {
			var t = p(d), n = h(d);
			if (e) l = l.concat(t), u = u.concat(n), u.length > 0 && _(u[0]);
			else if (t.length > 1) {
				var r = t.slice(0, -1);
				l = l.concat(r), u = u.concat(n), m(d, t.slice(-1)), g(d, []);
			}
		}
	}
	function y(e, t, n) {
		e === "dimension" ? n.dimension = S(t.ref) : e === "sheetData" ? n.sheetData = C() : n.sheetData && w(e, t, n.sheetData);
	}
	function b(e, t) {
		t.sheetData && T(e, t.sheetData);
	}
	function x(e, t) {
		t.sheetData && E(e, t.sheetData);
	}
	function S(e) {
		var t = e.split(":").map(uu);
		return t.length === 1 && (t = [t[0], t[0]]), t;
	}
	function C() {
		return {
			c: void 0,
			rows: [],
			row: void 0,
			rowNumber: void 0,
			rowIndexShift: 0,
			cursor: [0, 0],
			rowCount: 0,
			columnCount: 0,
			dataRowCount: 0,
			dataColumnCount: 0,
			errors: []
		};
	}
	function w(e, t, n) {
		e === "row" ? (t.r && (n.rowNumber = Number(t.r)), n.row = []) : e === "c" ? (n.c = j(), n.c.attributes = t) : n.c && M(e, t, n.c);
	}
	function T(e, t) {
		if (e === "row") {
			if (t.rowNumber) {
				var n = t.rowIndexShift + t.rows.length;
				if (t.rowNumber <= n) throw new wc(`Out-of-place <row/> number ${t.rowNumber} follows <row/> number ${n}`);
				for (; t.rowNumber > t.rowIndexShift + t.rows.length + 1;) t.rows.push([]);
			}
			t.rows.push(t.row), t.row.length > 0 && (t.dataRowCount = t.rowNumber), t.rowNumber > t.rowCount && (t.rowCount = t.rowNumber), t.row = void 0, t.rowNumber = void 0;
		} else if (e === "c") {
			var r = D(t.c);
			if (r.row < t.cursor[0] || r.row === t.cursor[0] && r.column <= t.cursor[1]) throw new wc(`Out-of-place <c/> at row ${r.row} col ${r.column} follows <c/> at row ${t.cursor[0]} col ${t.cursor[1]}`);
			if (t.cursor[0] = r.row, t.cursor[1] = r.column, t.rowNumber ||= r.row, r.error) F && _(r), t.errors.push(r);
			else if (r.value !== yu) {
				for (; r.column > t.row.length + 1;) t.row.push(yu);
				t.row.push(r.value), r.column > t.dataColumnCount && (t.dataColumnCount = r.column);
			}
			r.column > t.columnCount && (t.columnCount = r.column), t.c = void 0;
		} else t.c && N(e, t.c);
	}
	function E(e, t) {
		t.c && P(e, t.c);
	}
	function D(e) {
		var t = e.attributes, n = e.inlineString, r = e.vText, i = fu(uu(t.r), 2), a = i[0], o = i[1], l = O(t.t, t.s, r, n, c, s.trim !== !1);
		return typeof l == "string" ? {
			row: a,
			column: o,
			error: l
		} : {
			row: a,
			column: o,
			value: A(l[1], l[0])
		};
	}
	function O(e, t, n, r, i, a) {
		var o = k(e, t, n, r, i);
		return Array.isArray(o) && o[0] === "s" && (a && (o[1] = o[1].trim()), o[1] === "") ? cu : o;
	}
	function k(e, t, n, r, i) {
		var a = lu(e, t, n, r, i);
		if (a === "VALUE_MISSING") switch (e || "n") {
			case "str":
			case "inlineStr":
			case "s":
			case "b": return cu;
		}
		return e === "e" ? cu : a;
	}
	function A(e, t) {
		return t === "n" ? s.parseNumber ? s.parseNumber(e) : e : t === "d" ? new Date(e) : e;
	}
	function j() {
		return {
			v: !1,
			is: !1,
			t: !1,
			r: !1,
			rPh: !1,
			vText: void 0,
			inlineString: void 0,
			attributes: void 0
		};
	}
	function M(e, t, n) {
		e === "v" ? n.v = !0 : e === "is" ? (n.is = !0, n.inlineString = "") : e === "t" ? n.t = !0 : e === "r" ? n.r = !0 : e === "rPh" && (n.rPh = !0);
	}
	function N(e, t) {
		e === "v" ? (t.v = !1, t.vText ||= "", t.attributes.t === "str" && (t.vText = jl(t.vText))) : e === "is" ? (t.is = !1, t.inlineString = jl(t.inlineString)) : e === "t" ? t.t = !1 : e === "r" ? t.r = !1 : e === "rPh" && (t.rPh = !1);
	}
	function P(e, t) {
		t.v ? t.vText = e : t.is && (t.rPh || t.t && (t.r ? t.inlineString += e : t.inlineString = e));
	}
	var F;
}
// node_modules/read-excel-file/modules/utility/convertValuesFromUint8ArraysToStrings.js
function xu(e) {
	Dl("convert files to strings");
	for (var t = {}, n = 0, r = Object.keys(e); n < r.length; n++) {
		var i = r[n];
		t[i] = Su(e[i]);
	}
	return t;
}
function Su(e) {
	return typeof TextDecoder < "u" ? new TextDecoder().decode(e) : Nr(e);
}
// node_modules/read-excel-file/modules/utility/isPromise.js
function Cu(e) {
	"@babel/helpers - typeof";
	return Cu = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Cu(e);
}
function wu(e) {
	return Cu(e) === "object" && typeof e.then == "function";
}
// node_modules/read-excel-file/modules/xlsx/SheetNotFoundError.js
function Tu(e) {
	"@babel/helpers - typeof";
	return Tu = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Tu(e);
}
function Eu(e, t) {
	for (var n = 0; n < t.length; n++) {
		var r = t[n];
		r.enumerable = r.enumerable || !1, r.configurable = !0, "value" in r && (r.writable = !0), Object.defineProperty(e, Ou(r.key), r);
	}
}
function Du(e, t, n) {
	return t && Eu(e.prototype, t), n && Eu(e, n), Object.defineProperty(e, "prototype", { writable: !1 }), e;
}
function Ou(e) {
	var t = ku(e, "string");
	return Tu(t) === "symbol" ? t : String(t);
}
function ku(e, t) {
	if (Tu(e) !== "object" || e === null) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Tu(r) !== "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function Au(e, t) {
	if (!(e instanceof t)) throw TypeError("Cannot call a class as a function");
}
function ju(e, t) {
	if (typeof t != "function" && t !== null) throw TypeError("Super expression must either be null or a function");
	e.prototype = Object.create(t && t.prototype, { constructor: {
		value: e,
		writable: !0,
		configurable: !0
	} }), Object.defineProperty(e, "prototype", { writable: !1 }), t && zu(e, t);
}
function Mu(e) {
	var t = Lu();
	return function() {
		var n = Bu(e), r;
		if (t) {
			var i = Bu(this).constructor;
			r = Reflect.construct(n, arguments, i);
		} else r = n.apply(this, arguments);
		return Nu(this, r);
	};
}
function Nu(e, t) {
	if (t && (Tu(t) === "object" || typeof t == "function")) return t;
	if (t !== void 0) throw TypeError("Derived constructors may only return object or undefined");
	return Pu(e);
}
function Pu(e) {
	if (e === void 0) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
	return e;
}
function Fu(e) {
	var t = typeof Map == "function" ? /* @__PURE__ */ new Map() : void 0;
	return Fu = function(e) {
		if (e === null || !Ru(e)) return e;
		if (typeof e != "function") throw TypeError("Super expression must either be null or a function");
		if (t !== void 0) {
			if (t.has(e)) return t.get(e);
			t.set(e, n);
		}
		function n() {
			return Iu(e, arguments, Bu(this).constructor);
		}
		return n.prototype = Object.create(e.prototype, { constructor: {
			value: n,
			enumerable: !1,
			writable: !0,
			configurable: !0
		} }), zu(n, e);
	}, Fu(e);
}
function Iu(e, t, n) {
	return Iu = Lu() ? Reflect.construct.bind() : function(e, t, n) {
		var r = [null];
		r.push.apply(r, t);
		var i = new (Function.bind.apply(e, r))();
		return n && zu(i, n.prototype), i;
	}, Iu.apply(null, arguments);
}
function Lu() {
	if (typeof Reflect > "u" || !Reflect.construct || Reflect.construct.sham) return !1;
	if (typeof Proxy == "function") return !0;
	try {
		return Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {})), !0;
	} catch {
		return !1;
	}
}
function Ru(e) {
	return Function.toString.call(e).indexOf("[native code]") !== -1;
}
function zu(e, t) {
	return zu = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(e, t) {
		return e.__proto__ = t, e;
	}, zu(e, t);
}
function Bu(e) {
	return Bu = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(e) {
		return e.__proto__ || Object.getPrototypeOf(e);
	}, Bu(e);
}
var Vu = /*#__PURE__*/ function(e) {
	ju(n, e);
	var t = Mu(n);
	function n(e, r) {
		var i;
		return Au(this, n), i = t.call(this, `Sheet not found: ${typeof e == "number" ? e + ". Sheet count: " + r.length : e + ". Available sheets: " + r.join(", ")}`), i.name = "SheetNotFoundError", i.sheet = e, i.sheets = r, i;
	}
	return Du(n);
}(/*#__PURE__*/ Fu(Error));
// node_modules/read-excel-file/modules/xlsx/parseSpreadsheetContents.js
function Hu(e) {
	"@babel/helpers - typeof";
	return Hu = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Hu(e);
}
function Uu(e, t) {
	var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
	if (n) return (n = n.call(e)).next.bind(n);
	if (Array.isArray(e) || (n = Wu(e)) || t && e && typeof e.length == "number") {
		n && (e = n);
		var r = 0;
		return function() {
			return r >= e.length ? { done: !0 } : {
				done: !1,
				value: e[r++]
			};
		};
	}
	throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function Wu(e, t) {
	if (e) {
		if (typeof e == "string") return Gu(e, t);
		var n = Object.prototype.toString.call(e).slice(8, -1);
		if (n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set") return Array.from(e);
		if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return Gu(e, t);
	}
}
function Gu(e, t) {
	(t == null || t > e.length) && (t = e.length);
	for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
	return r;
}
function Ku(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function qu(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? Ku(Object(n), !0).forEach(function(t) {
			Ju(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : Ku(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function Ju(e, t, n) {
	return t = Yu(t), t in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function Yu(e) {
	var t = Xu(e, "string");
	return Hu(t) === "symbol" ? t : String(t);
}
function Xu(e, t) {
	if (Hu(e) !== "object" || e === null) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Hu(r) !== "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function Zu(e, t) {
	var n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}, r = xu(t);
	return Dl("parse spreadsheet info and file paths"), id(td(), r, e).then(function(t) {
		var i = t.spreadsheetInfo, a = t.filePaths;
		return Dl("parse \"shared strings\" and \"styles\""), id(nd(a), r, e).then(function(t) {
			var o = t.sharedStrings, s = t.styles, c = n.sheets ? n.sheets.map(function(e) {
				return $u(e, i.sheets);
			}) : i.sheets.map(function(e) {
				return e.relationId;
			});
			return Dl(`parse sheet${c.length === 1 ? "" : "s"} data`), id(rd(a, c, {
				sharedStrings: o,
				styles: s,
				epoch1904: i.epoch1904,
				dateFormatDetectionCache: [],
				options: n
			}), r, e).then(function(e) {
				return Dl("end"), c.map(function(t) {
					return {
						sheet: ed(t, i.sheets),
						data: e[t]
					};
				});
			});
		});
	});
}
function Qu(e, t, n, r) {
	return r && r.parseNumber || (r = qu(qu({}, r), {}, { parseNumber: null })), Zu(t, n, r);
}
function $u(e, t) {
	if (typeof e == "string") for (var n = Uu(t), r; !(r = n()).done;) {
		var i = r.value;
		if (i.name === e) return i.relationId;
	}
	else if (e <= t.length) return t[e - 1].relationId;
	throw new Vu(e, t.map(function(e) {
		return e.name;
	}));
}
function ed(e, t) {
	for (var n = Uu(t), r; !(r = n()).done;) {
		var i = r.value;
		if (i.relationId === e) return i.name;
	}
	throw Error(`Sheet relation ID not found: ${e}`);
}
function td() {
	return {
		"xl/_rels/workbook.xml.rels": {
			name: "filePaths",
			parse: Nl
		},
		"xl/workbook.xml": {
			name: "spreadsheetInfo",
			parse: Ml
		}
	};
}
function nd(e) {
	var t = {};
	return Ju(t, e.sharedStrings || "xl/sharedStrings.xml", {
		name: "sharedStrings",
		parse: Wl,
		fallback: Promise.resolve([])
	}), Ju(t, e.styles || "xl/styles.xml", {
		name: "styles",
		parse: Ul,
		fallback: {}
	}), t;
}
function rd(e, t, n) {
	return Object.keys(e.sheets).filter(function(e) {
		return t.includes(e);
	}).reduce(function(t, r) {
		return qu(qu({}, t), {}, Ju({}, e.sheets[r], {
			name: r,
			parse: function(e, t) {
				return bu(e, t, n);
			}
		}));
	}, {});
}
function id(e, t, n) {
	for (var r = {}, i = function() {
		var i = o[a], s = e[i];
		r[s.name] = t[i] === void 0 ? s.fallback === void 0 ? function() {
			throw new wc(`"${i}" file not found inside the \`.xlsx\` file`);
		}() : s.fallback : s.parse(t[i], n);
	}, a = 0, o = Object.keys(e); a < o.length; a++) i();
	for (var s = [], c = function() {
		var e = u[l];
		wu(r[e]) && s.push(r[e].then(function(t) {
			r[e] = t;
		}));
	}, l = 0, u = Object.keys(r); l < u.length; l++) c();
	return s.length > 0 ? Promise.all(s).then(function() {
		return r;
	}) : r;
}
// node_modules/read-excel-file/modules/export/readXlsxFileUniversal.js
var ad = void 0;
function od(e, t) {
	return kl(e).then(function(e) {
		return Qu(ad, Tc, e, t);
	});
}
// tools/document_register/document_register_logic.js
var Q = {
	STUDENTS: "docmitra_docreg_students",
	SETTINGS: "docmitra_docreg_settings",
	PRESETS: "docmitra_docreg_presets",
	RECORDS: "docmitra_docreg_records",
	ACTIVE_STUDENT_ID: "docmitra_docreg_active_student_id",
	ACTIVE_PRESET: "docmitra_docreg_active_preset",
	SCHOOL_NO: "docmitra_docreg_school_no",
	ACADEMIC_YEAR: "docmitra_docreg_academic_year"
}, sd = {
	"DEOMOGRA NURSING": [
		[
			"AADHAAR CARD",
			"✓",
			""
		],
		[
			"PAN CARD",
			"",
			""
		],
		[
			"BIRTH CERTIFICATE",
			"",
			""
		],
		[
			"10TH MARK SHEET",
			"✓",
			""
		],
		[
			"10TH PASSING CERTIFICATE",
			"✓",
			""
		],
		[
			"10TH LEAVING CERTIFICATE XEROX",
			"✓",
			""
		],
		[
			"11TH MARK SHEET",
			"",
			""
		],
		[
			"12TH MARK SHEET CUM CERTIFICATE",
			"✓",
			""
		],
		[
			"12TH LEAVING CERTIFICATE",
			"✓",
			""
		],
		[
			"CASTE CERTIFICATE",
			"",
			""
		],
		[
			"VALIDITY CERTIFICATE",
			"",
			""
		],
		[
			"INCOME CERTIFICATE",
			"✓",
			""
		],
		[
			"NATIONALITY & DOMICILE CERTIFICATE",
			"✓",
			""
		],
		[
			"RESIDENCE CERTIFICATE",
			"",
			""
		],
		[
			"RATION CARD XEROX",
			"✓",
			""
		],
		[
			"MEDICAL CERTIFICATE",
			"",
			""
		],
		[
			"ATTEMPT CERTIFICATE",
			"",
			""
		],
		[
			"STAMP PAPER 2",
			"✓",
			"DONE BY FATHER"
		]
	].map((e) => e[0]),
	"MAHA DBT": [
		"PHOTO",
		"SIGNATURE",
		"AADHAAR CARD",
		"10TH MARKSHEET",
		"10TH PASSING CERTIFICATE",
		"12TH MARKSHEET",
		"12TH PASSING CERTIFICATE",
		"12TH LC",
		"CASTE CERTIFICATE",
		"CASTE VALIDITY CERTIFICATE",
		"NON CREAMY LAYER CERTIFICATE",
		"INCOME CERTIFICATE",
		"DOMICILE AND NATIONALITY CERTIFICATE",
		"RATION CARD",
		"BANK PASSBOOK",
		"CAP ALLOTMENT LETTER",
		"BONAFIDE CERTIFICATE",
		"FEE RECEIPT",
		"ATTENDANCE CERTIFICATE",
		"SELF DECLARATION"
	],
	"SWAYAM DEENDAYAL YOJANA": [
		"PHOTO",
		"SIGNATURE",
		"AADHAAR CARD",
		"10TH MARKSHEET",
		"12TH MARKSHEET",
		"12TH LC",
		"CASTE CERTIFICATE",
		"CASTE VALIDITY CERTIFICATE",
		"DOMICILE AND NATIONALITY CERTIFICATE",
		"HOSTEL CERTIFICATE",
		"BANK PASSBOOK",
		"CAP ALLOTMENT LETTER",
		"BONAFIDE CERTIFICATE",
		"FEE RECEIPT",
		"SELF DECLARATION"
	],
	"CET CELL ADMISSION": [
		"CAP ALLOTMENT LETTER",
		"CET SCORE CARD",
		"CET ADMIT CARD",
		"10TH MARKSHEET",
		"10TH PASSING CERTIFICATE",
		"12TH MARKSHEET",
		"12TH LC",
		"DOMICILE AND NATIONALITY CERTIFICATE",
		"CASTE CERTIFICATE",
		"CASTE VALIDITY CERTIFICATE",
		"NON CREAMY LAYER CERTIFICATE",
		"INCOME CERTIFICATE",
		"AADHAAR CARD",
		"PASSPORT SIZE PHOTO",
		"GAP CERTIFICATE"
	],
	"ST CATEGORY": [
		"PHOTO",
		"SIGNATURE",
		"AADHAAR CARD",
		"10TH MARKSHEET",
		"12TH MARKSHEET",
		"12TH LC",
		"CASTE CERTIFICATE",
		"TRIBE VALIDITY CERTIFICATE",
		"INCOME CERTIFICATE",
		"DOMICILE AND NATIONALITY CERTIFICATE",
		"RATION CARD",
		"BANK PASSBOOK",
		"CAP ALLOTMENT LETTER",
		"FEE RECEIPT"
	],
	"OBC CATEGORY": [
		"PHOTO",
		"SIGNATURE",
		"AADHAAR CARD",
		"10TH MARKSHEET",
		"12TH MARKSHEET",
		"12TH LC",
		"CASTE CERTIFICATE",
		"CASTE VALIDITY CERTIFICATE",
		"NON CREAMY LAYER CERTIFICATE",
		"INCOME CERTIFICATE",
		"DOMICILE AND NATIONALITY CERTIFICATE",
		"RATION CARD",
		"BANK PASSBOOK",
		"CAP ALLOTMENT LETTER",
		"FEE RECEIPT"
	],
	"OPEN CATEGORY": [
		"PHOTO",
		"SIGNATURE",
		"AADHAAR CARD",
		"10TH MARKSHEET",
		"12TH MARKSHEET",
		"12TH LC",
		"EWS CERTIFICATE",
		"INCOME CERTIFICATE",
		"DOMICILE AND NATIONALITY CERTIFICATE",
		"RATION CARD",
		"BANK PASSBOOK",
		"CAP ALLOTMENT LETTER",
		"FEE RECEIPT"
	],
	"GNM BATCH 2026": [
		"10TH MARKSHEET",
		"10TH PASSING CERTIFICATE",
		"12TH MARKSHEET",
		"12TH LC",
		"DOMICILE AND NATIONALITY CERTIFICATE",
		"CASTE CERTIFICATE",
		"CASTE VALIDITY CERTIFICATE",
		"NON CREAMY LAYER CERTIFICATE",
		"MEDICAL FITNESS CERTIFICATE",
		"AADHAAR CARD",
		"PASSPORT PHOTO (5 COPIES)",
		"UNDERTAKING FORM"
	]
}, cd = {
	logo: {
		id: "logo",
		label: "College Logo",
		xMm: 12,
		yMm: 10,
		wMm: 24,
		hMm: 24,
		fontSize: 10,
		bold: !0,
		italic: !1,
		color: "#64748b",
		align: "center"
	},
	collegeName: {
		id: "collegeName",
		label: "College Name",
		xMm: 38,
		yMm: 11,
		wMm: 132,
		fontSize: 17,
		bold: !0,
		italic: !1,
		color: "#0d3859",
		align: "center"
	},
	headerSubtitles: {
		id: "headerSubtitles",
		label: "Header Subtitles",
		xMm: 38,
		yMm: 20,
		wMm: 132,
		fontSize: 14,
		bold: !0,
		italic: !1,
		color: "#111111",
		align: "center"
	},
	badge: {
		id: "badge",
		label: "Number Badge",
		xMm: 182,
		yMm: 11,
		wMm: 16,
		hMm: 16,
		fontSize: 14,
		bold: !0,
		italic: !1,
		color: "#111111",
		align: "center"
	},
	photo: {
		id: "photo",
		label: "Student Photo",
		xMm: 174,
		yMm: 36,
		wMm: 24,
		hMm: 28,
		fontSize: 9,
		bold: !0,
		italic: !1,
		color: "#64748b",
		align: "center"
	},
	field_name: {
		id: "field_name",
		label: "{Student Name}",
		xMm: 12,
		yMm: 37,
		wMm: 158,
		fontSize: 12,
		bold: !0,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	field_course: {
		id: "field_course",
		label: "{Course}",
		xMm: 12,
		yMm: 44,
		wMm: 82,
		fontSize: 11,
		bold: !1,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	field_rollNo: {
		id: "field_rollNo",
		label: "{Roll No}",
		xMm: 96,
		yMm: 44,
		wMm: 74,
		fontSize: 11,
		bold: !1,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	field_aadhaarNo: {
		id: "field_aadhaarNo",
		label: "{Aadhaar No}",
		xMm: 12,
		yMm: 51,
		wMm: 82,
		fontSize: 11,
		bold: !1,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	field_dob: {
		id: "field_dob",
		label: "{DOB}",
		xMm: 96,
		yMm: 51,
		wMm: 74,
		fontSize: 11,
		bold: !1,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	field_admissionNo: {
		id: "field_admissionNo",
		label: "{Admission No}",
		xMm: 12,
		yMm: 58,
		wMm: 82,
		fontSize: 11,
		bold: !1,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	field_category: {
		id: "field_category",
		label: "{Category}",
		xMm: 96,
		yMm: 58,
		wMm: 74,
		fontSize: 11,
		bold: !1,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	field_year: {
		id: "field_year",
		label: "{Year}",
		xMm: 12,
		yMm: 64,
		wMm: 82,
		fontSize: 11,
		bold: !1,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	docTable: {
		id: "docTable",
		label: "Document Table",
		xMm: 12,
		yMm: 70,
		wMm: 186,
		fontSize: 11,
		bold: !1,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	dateRow: {
		id: "dateRow",
		label: "Admission Date Row",
		xMm: 14,
		yMm: 244,
		wMm: 85,
		fontSize: 11,
		bold: !0,
		italic: !1,
		color: "#111111",
		align: "left"
	},
	sigClerk: {
		id: "sigClerk",
		label: "Clerk Signature",
		xMm: 14,
		yMm: 264,
		wMm: 52,
		fontSize: 11,
		bold: !0,
		italic: !1,
		color: "#111111",
		align: "center"
	},
	sigStudent: {
		id: "sigStudent",
		label: "Candidate Signature",
		xMm: 79,
		yMm: 264,
		wMm: 52,
		fontSize: 11,
		bold: !0,
		italic: !1,
		color: "#111111",
		align: "center"
	},
	sigPrincipal: {
		id: "sigPrincipal",
		label: "Principal Signature",
		xMm: 144,
		yMm: 264,
		wMm: 52,
		fontSize: 11,
		bold: !0,
		italic: !1,
		color: "#111111",
		align: "center"
	}
}, $ = {
	collegeName: "DEOMOGRA SCHOOL OF NURSING, NANDURBAR",
	docTitle: "LIST OF DOCUMENT (ORIGNAL)",
	batchTitle: "BATCH YEAR",
	academicYear: "2026-27",
	showBatchLine: !0,
	schoolNo: "45",
	badgeShape: "circle",
	badgeLabel: "NO.",
	studentLabel: "NAME OF STUDENT",
	rollLabel: "ROLL NO.",
	aadharLabel: "AADHAAR CARD NO.",
	clerkLabel: "CLERK NAME",
	dateLabel: "DATE OF ADMISSION :",
	showRoll: !0,
	showAadhar: !0,
	showPhoto: !0,
	showUnderline: !0,
	underlineStyle: "dotted",
	labels: {
		name: "NAME OF STUDENT",
		studentName: "NAME OF STUDENT",
		admissionNo: "ADMISSION NO.",
		rollNo: "ROLL NO.",
		aadhaarNo: "AADHAAR CARD NO.",
		dob: "DATE OF BIRTH",
		course: "COURSE",
		category: "CATEGORY",
		year: "ACADEMIC YEAR",
		batch: "BATCH YEAR"
	},
	customColumns: [],
	visibleReceiptFields: {
		name: !0,
		course: !0,
		aadhaarNo: !0,
		rollNo: !0,
		admissionNo: !1,
		dob: !0,
		category: !1,
		year: !1,
		photo: !0
	},
	headerFontScale: 1,
	studentFontScale: 1,
	photoPosition: "right",
	logoPosition: "left",
	tableStyle: "academic",
	tableSide: 6,
	rowHeight: 7,
	tableFontSize: 11,
	headerSpacing: 2,
	signatureGap: 45,
	studentFieldsLayout: "1-col",
	logoDataUrl: "",
	layoutMode: "single",
	headerLines: [
		{
			id: "1",
			text: "DEOMOGRA SCHOOL OF NURSING, NANDURBAR",
			size: 17,
			bold: !0,
			color: "#0d3859",
			enabled: !0
		},
		{
			id: "2",
			text: "LIST OF DOCUMENT (ORIGNAL)",
			size: 16,
			bold: !0,
			color: "#111111",
			enabled: !0
		},
		{
			id: "3",
			text: "BATCH YEAR 2026-27",
			size: 15,
			bold: !0,
			color: "#334155",
			enabled: !0
		}
	],
	enabledFields: [
		{
			key: "admissionNo",
			label: "Admission No",
			enabled: !0,
			required: !0
		},
		{
			key: "rollNo",
			label: "Roll No",
			enabled: !1,
			required: !1
		},
		{
			key: "name",
			label: "Student Full Name",
			enabled: !0,
			required: !0
		},
		{
			key: "year",
			label: "Academic Year (1st/2nd/3rd)",
			enabled: !0,
			required: !1
		},
		{
			key: "category",
			label: "Category / Caste",
			enabled: !0,
			required: !1
		},
		{
			key: "dob",
			label: "Date of Birth",
			enabled: !0,
			required: !1
		},
		{
			key: "aadhaarNo",
			label: "Aadhaar Card No",
			enabled: !0,
			required: !1
		},
		{
			key: "panNo",
			label: "PAN Card No",
			enabled: !1,
			required: !1
		},
		{
			key: "mobile",
			label: "Mobile / Contact",
			enabled: !0,
			required: !1
		},
		{
			key: "course",
			label: "Course / Branch",
			enabled: !0,
			required: !1
		}
	],
	signatures: {
		clerk: {
			enabled: !0,
			title: "Dealing Clerk / Receiver",
			label: "Dealing Clerk / Receiver",
			clerkName: "VIJAY YADAV",
			subtitle: "Administrative Desk Officer"
		},
		student: {
			enabled: !0,
			title: "Candidate's Signature",
			label: "Candidate's Signature",
			subtitle: "",
			autoSyncName: !0
		},
		principal: {
			enabled: !1,
			title: "Principal / Competent Authority",
			label: "Principal / Competent Authority",
			subtitle: "SEAL & SIGN"
		}
	},
	dateBlock: {
		enabled: !0,
		label: "DATE OF ADMISSION :"
	},
	canvasTemplate: {
		useCustomLayout: !1,
		unlocked: !1,
		activeMasterTemplateName: "Deomogra Classic Flow",
		elements: JSON.parse(JSON.stringify(cd))
	},
	savedTemplatePresets: {},
	showSealBox: !1,
	defaultPresetName: "DEOMOGRA NURSING",
	acknowledgementText: "Received the above original / attested photocopies of documents from the candidate for verification and institutional admission record."
}, ld = [
	"1st Year",
	"2nd Year",
	"3rd Year"
], ud = [
	{
		name: "RAHUL RAMESH PATIL",
		admissionNo: "ADM-2026-0001",
		rollNo: "101",
		year: "1st Year",
		aadhaarNo: "9876 5432 1001",
		category: "ST",
		course: "GNM Nursing",
		dob: "2005-06-15",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "SNEHA SURESH DESHMUKH",
		admissionNo: "ADM-2026-0002",
		rollNo: "102",
		year: "1st Year",
		aadhaarNo: "9876 5432 1002",
		category: "OBC",
		course: "GNM Nursing",
		dob: "2005-08-22",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "VIJAY PUNVASI YADAV",
		admissionNo: "ADM-2026-0003",
		rollNo: "103",
		year: "1st Year",
		aadhaarNo: "9876 5432 1003",
		category: "OPEN",
		course: "GNM Nursing",
		dob: "2004-12-10",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "POOJA SANTOSH SHINDE",
		admissionNo: "ADM-2026-0004",
		rollNo: "104",
		year: "1st Year",
		aadhaarNo: "9876 5432 1004",
		category: "ST",
		course: "GNM Nursing",
		dob: "2005-03-18",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "AMIT KUMAR SHARMA",
		admissionNo: "ADM-2026-0005",
		rollNo: "105",
		year: "2nd Year",
		aadhaarNo: "9876 5432 1005",
		category: "OPEN",
		course: "GNM Nursing",
		dob: "2005-01-25",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "KIRAN DILIP JADHAV",
		admissionNo: "ADM-2026-0006",
		rollNo: "106",
		year: "2nd Year",
		aadhaarNo: "9876 5432 1006",
		category: "OBC",
		course: "GNM Nursing",
		dob: "2005-07-30",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "MANISH MOHAN KALE",
		admissionNo: "ADM-2026-0007",
		rollNo: "107",
		year: "2nd Year",
		aadhaarNo: "9876 5432 1007",
		category: "SC",
		course: "GNM Nursing",
		dob: "2004-11-05",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "ANJALI SURESH PADVI",
		admissionNo: "ADM-2026-0008",
		rollNo: "108",
		year: "3rd Year",
		aadhaarNo: "5076 0835 5179",
		category: "ST",
		course: "GNM Nursing",
		dob: "2005-09-12",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "ROHAN SUNITA GAIKWAD",
		admissionNo: "ADM-2026-0009",
		rollNo: "109",
		year: "3rd Year",
		aadhaarNo: "9876 5432 1009",
		category: "SC",
		course: "GNM Nursing",
		dob: "2005-04-03",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	},
	{
		name: "KAVITA SANJAY SHINDE",
		admissionNo: "ADM-2026-0010",
		rollNo: "110",
		year: "3rd Year",
		aadhaarNo: "9876 5432 1010",
		category: "NT / VJ",
		course: "GNM Nursing",
		dob: "2005-10-20",
		admissionDate: "16/07/2026",
		clerkName: "VIJAY YADAV",
		photoDataUrl: ""
	}
];
function dd() {
	return typeof crypto < "u" && crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(e) {
		let t = Math.random() * 16 | 0;
		return (e === "x" ? t : t & 3 | 8).toString(16);
	});
}
function fd() {
	let e = /* @__PURE__ */ new Date();
	return `${String(e.getDate()).padStart(2, "0")}/${String(e.getMonth() + 1).padStart(2, "0")}/${e.getFullYear()}`;
}
function pd() {
	let e = /* @__PURE__ */ new Date();
	return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`;
}
function md(e) {
	if (!e) return "";
	if (e.includes("/")) return e;
	let t = e.split("-");
	return t.length === 3 ? `${t[2]}/${t[1]}/${t[0]}` : e;
}
var hd = class {
	constructor() {
		this.students = [], this.settings = { ...$ }, this.presets = { ...sd }, this.records = {}, this.activeStudentId = null, this.activePreset = "DEOMOGRA NURSING", this.schoolNo = "45", this.academicYear = "2026-27";
	}
	init() {
		this.loadSettings(), this.loadPresets(), this.loadStudents(), this.loadRecords();
		let e = localStorage.getItem(Q.SCHOOL_NO);
		e && (this.schoolNo = e);
		let t = localStorage.getItem(Q.ACADEMIC_YEAR);
		t && (this.academicYear = t);
		let n = localStorage.getItem(Q.ACTIVE_STUDENT_ID);
		n && this.students.some((e) => e.id === n) ? this.activeStudentId = n : this.students.length > 0 && (this.activeStudentId = this.students[0].id);
		let r = localStorage.getItem(Q.ACTIVE_PRESET);
		r && this.presets[r] ? this.activePreset = r : this.settings.defaultPresetName && this.presets[this.settings.defaultPresetName] && (this.activePreset = this.settings.defaultPresetName);
	}
	loadSettings() {
		try {
			let e = localStorage.getItem(Q.SETTINGS);
			if (e) {
				let t = JSON.parse(e);
				this.settings = {
					...$,
					...t,
					defaultPresetName: t.defaultPresetName || $.defaultPresetName,
					labels: {
						...$.labels,
						...t.labels || {}
					},
					visibleReceiptFields: {
						...$.visibleReceiptFields,
						...t.visibleReceiptFields || {}
					},
					dateBlock: {
						...$.dateBlock,
						...t.dateBlock || {}
					},
					customColumns: Array.isArray(t.customColumns) ? t.customColumns : [],
					savedTemplatePresets: t.savedTemplatePresets || {},
					signatures: {
						clerk: {
							...$.signatures.clerk,
							...t.signatures?.clerk || {}
						},
						student: {
							...$.signatures.student,
							...t.signatures?.student || {}
						},
						principal: {
							...$.signatures.principal,
							...t.signatures?.principal || {}
						}
					},
					canvasTemplate: {
						...$.canvasTemplate,
						...t.canvasTemplate || {},
						elements: {
							...JSON.parse(JSON.stringify(cd)),
							...t.canvasTemplate?.elements || {}
						}
					}
				}, [
					"clerk",
					"student",
					"principal"
				].forEach((e) => {
					let t = this.settings.signatures[e];
					t.title ||= t.label || $.signatures[e].title, t.label ||= t.title;
				}), Array.isArray(this.settings.enabledFields) && (this.settings.enabledFields.some((e) => e.key === "year") || this.settings.enabledFields.splice(3, 0, {
					key: "year",
					label: "Academic Year (1st/2nd/3rd)",
					enabled: !0,
					required: !1
				}));
			} else this.settings = JSON.parse(JSON.stringify($));
		} catch (e) {
			console.warn("[DocRegister] Failed to load settings:", e), this.settings = JSON.parse(JSON.stringify($));
		}
	}
	saveSettings(e) {
		e ||= {}, e.collegeName && e.collegeName !== this.settings.collegeName && this.settings.headerLines && this.settings.headerLines[0] && (this.settings.headerLines[0].text = e.collegeName), e.headerLines && e.headerLines[0] && e.headerLines[0].text && (e.collegeName = e.headerLines[0].text), this.settings = {
			...this.settings,
			...e
		}, this.settings.headerLines && this.settings.headerLines[0] && (this.settings.headerLines[0].text = this.settings.collegeName);
		try {
			localStorage.setItem(Q.SETTINGS, JSON.stringify(this.settings));
		} catch (e) {
			console.error("[DocRegister] Failed to save settings:", e);
		}
		return this.settings;
	}
	setSchoolNo(e) {
		this.schoolNo = String(e || "45").trim(), localStorage.setItem(Q.SCHOOL_NO, this.schoolNo);
	}
	setAcademicYear(e) {
		this.academicYear = String(e || "2026-27").trim(), localStorage.setItem(Q.ACADEMIC_YEAR, this.academicYear);
	}
	addCustomColumn(e) {
		let t = String(e || "").trim();
		if (!t) return null;
		let n = `custom_${t.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "field"}`, r = Array.isArray(this.settings.customColumns) ? [...this.settings.customColumns] : [], i = r.find((e) => e.key === n || e.label.toLowerCase() === t.toLowerCase());
		if (i) return i;
		let a = {
			id: dd(),
			key: n,
			label: t
		};
		r.push(a);
		let o = r.length - 1, s = { ...this.settings.canvasTemplate?.elements || {} };
		s[`field_${n}`] = {
			id: `field_${n}`,
			label: `{${t}}`,
			xMm: o % 2 == 0 ? 12 : 96,
			yMm: 64 + Math.floor(o / 2) * 7,
			wMm: 78,
			fontSize: 11,
			bold: !1,
			italic: !1,
			color: "#111111",
			align: "left"
		};
		let c = { ...this.settings.visibleReceiptFields || {} };
		return c[n] === void 0 && (c[n] = !0), this.saveSettings({
			customColumns: r,
			visibleReceiptFields: c,
			canvasTemplate: {
				...this.settings.canvasTemplate || $.canvasTemplate,
				elements: s
			}
		}), a;
	}
	deleteCustomColumn(e) {
		let t = Array.isArray(this.settings.customColumns) ? this.settings.customColumns : [], n = t.find((t) => t.id === e || t.key === e);
		if (!n) return !1;
		let r = t.filter((e) => e.id !== n.id), i = { ...this.settings.visibleReceiptFields || {} };
		delete i[n.key];
		let a = { ...this.settings.canvasTemplate?.elements || {} };
		return delete a[`field_${n.key}`], this.saveSettings({
			customColumns: r,
			visibleReceiptFields: i,
			canvasTemplate: {
				...this.settings.canvasTemplate || $.canvasTemplate,
				elements: a
			}
		}), this.students.forEach((e) => {
			e.customFields && n.key in e.customFields && delete e.customFields[n.key];
		}), this.saveStudents(), !0;
	}
	toggleReceiptField(e, t) {
		let n = { visibleReceiptFields: {
			...this.settings.visibleReceiptFields || {},
			[e]: !!t
		} };
		return e === "photo" && (n.showPhoto = !!t, n.photoPosition = t ? this.settings.photoPosition === "none" ? "right" : this.settings.photoPosition : "none"), e === "rollNo" && (n.showRoll = !!t), e === "aadhaarNo" && (n.showAadhar = !!t), this.saveSettings(n);
	}
	updateCanvasElement(e, t) {
		let n = this.settings.canvasTemplate || JSON.parse(JSON.stringify($.canvasTemplate)), r = n.elements?.[e] || {
			id: e,
			xMm: 12,
			yMm: 40,
			wMm: 80,
			fontSize: 11,
			bold: !1,
			italic: !1,
			color: "#111111",
			align: "left"
		}, i = {
			...n.elements || {},
			[e]: {
				...r,
				...t
			}
		};
		return this.saveSettings({ canvasTemplate: {
			...n,
			useCustomLayout: !0,
			elements: i
		} });
	}
	setCanvasUnlocked(e) {
		let t = this.settings.canvasTemplate || JSON.parse(JSON.stringify($.canvasTemplate));
		return this.saveSettings({ canvasTemplate: {
			...t,
			unlocked: !!e
		} });
	}
	saveMasterTemplate(e = "Custom Master Template") {
		let t = String(e || "Custom Master Template").trim(), n = this.settings, r = n.canvasTemplate || JSON.parse(JSON.stringify($.canvasTemplate)), i = {
			name: t,
			savedAt: (/* @__PURE__ */ new Date()).toISOString(),
			elements: JSON.parse(JSON.stringify(r.elements || cd)),
			visibleReceiptFields: { ...n.visibleReceiptFields || {} },
			signatures: JSON.parse(JSON.stringify(n.signatures || $.signatures)),
			dateBlock: { ...n.dateBlock || $.dateBlock },
			tableStyle: n.tableStyle,
			rowHeight: n.rowHeight,
			tableFontSize: n.tableFontSize,
			signatureGap: n.signatureGap,
			showUnderline: n.showUnderline,
			underlineStyle: n.underlineStyle,
			badgeShape: n.badgeShape,
			badgeLabel: n.badgeLabel
		}, a = {
			...n.savedTemplatePresets || {},
			[t]: i
		};
		return this.saveSettings({
			savedTemplatePresets: a,
			canvasTemplate: {
				...r,
				useCustomLayout: !0,
				unlocked: !1,
				activeMasterTemplateName: t
			}
		});
	}
	applyMasterTemplatePreset(e) {
		if (!e || e === "Deomogra Classic Flow") return this.resetCanvasLayout();
		let t = (this.settings.savedTemplatePresets || {})[e];
		return t ? this.saveSettings({
			visibleReceiptFields: { ...t.visibleReceiptFields || this.settings.visibleReceiptFields },
			signatures: JSON.parse(JSON.stringify(t.signatures || this.settings.signatures)),
			dateBlock: { ...t.dateBlock || this.settings.dateBlock },
			tableStyle: t.tableStyle || this.settings.tableStyle,
			rowHeight: t.rowHeight || this.settings.rowHeight,
			tableFontSize: t.tableFontSize || this.settings.tableFontSize,
			signatureGap: t.signatureGap || this.settings.signatureGap,
			showUnderline: t.showUnderline === void 0 ? this.settings.showUnderline : t.showUnderline,
			underlineStyle: t.underlineStyle || this.settings.underlineStyle,
			badgeShape: t.badgeShape || this.settings.badgeShape,
			badgeLabel: t.badgeLabel || this.settings.badgeLabel,
			canvasTemplate: {
				useCustomLayout: !0,
				unlocked: !1,
				activeMasterTemplateName: e,
				elements: JSON.parse(JSON.stringify(t.elements || cd))
			}
		}) : null;
	}
	resetCanvasLayout() {
		let e = {};
		return (this.settings.customColumns || []).forEach((t, n) => {
			e[`field_${t.key}`] = {
				id: `field_${t.key}`,
				label: `{${t.label}}`,
				xMm: n % 2 == 0 ? 12 : 96,
				yMm: 64 + Math.floor(n / 2) * 7,
				wMm: 78,
				fontSize: 11,
				bold: !1,
				italic: !1,
				color: "#111111",
				align: "left"
			};
		}), this.saveSettings({ canvasTemplate: {
			useCustomLayout: !1,
			unlocked: !1,
			activeMasterTemplateName: "Deomogra Classic Flow",
			elements: {
				...JSON.parse(JSON.stringify(cd)),
				...e
			}
		} });
	}
	loadPresets() {
		try {
			let e = localStorage.getItem(Q.PRESETS);
			this.presets = e ? {
				...sd,
				...JSON.parse(e)
			} : { ...sd };
		} catch (e) {
			console.warn("[DocRegister] Failed to load presets:", e), this.presets = { ...sd };
		}
	}
	savePresets() {
		try {
			localStorage.setItem(Q.PRESETS, JSON.stringify(this.presets));
		} catch (e) {
			console.error("[DocRegister] Failed to save presets:", e);
		}
	}
	addCustomPreset(e, t) {
		return !e || !Array.isArray(t) ? !1 : (this.presets[e.trim()] = t.map((e) => String(e).trim()).filter(Boolean), this.savePresets(), !0);
	}
	setActivePreset(e) {
		let t = String(e || "").trim();
		return !t || !this.presets[t] ? !1 : (this.activePreset = t, localStorage.setItem(Q.ACTIVE_PRESET, t), !0);
	}
	getDefaultPresetName() {
		let e = this.settings.defaultPresetName;
		return e && this.presets[e] ? e : Object.keys(this.presets)[0] || "DEOMOGRA NURSING";
	}
	setDefaultPreset(e) {
		let t = String(e || "").trim();
		return !t || !this.presets[t] ? !1 : (this.saveSettings({ defaultPresetName: t }), !0);
	}
	saveTableAsPreset(e, t = [], n = !1) {
		let r = String(e || "").trim();
		if (!r) return !1;
		let i = (Array.isArray(t) ? t : []).map((e) => typeof e == "string" ? e : e?.name).map((e) => String(e || "").trim().toUpperCase()).filter(Boolean);
		return this.presets[r] = i, this.savePresets(), this.setActivePreset(r), n && this.setDefaultPreset(r), {
			presetName: r,
			docCount: i.length,
			isDefault: !!n
		};
	}
	renamePreset(e, t) {
		let n = String(e || "").trim(), r = String(t || "").trim();
		if (!n || !r || !this.presets[n] || n === r) return !1;
		let i = [...this.presets[n]];
		return delete this.presets[n], this.presets[r] = i, this.savePresets(), this.activePreset === n && this.setActivePreset(r), this.settings.defaultPresetName === n && this.setDefaultPreset(r), !0;
	}
	_syncUnsavedRecordsForPreset(e) {
		let t = String(e || "").trim(), n = this.presets[t];
		t && Array.isArray(n) && (Object.keys(this.records).forEach((e) => {
			let n = this.records[e];
			n && n.presetName === t && !n.isSaved && (n.revision || 0) === 0 && delete this.records[e];
		}), this.saveRecords());
	}
	addDocumentToPreset(e, t) {
		let n = String(e || "").trim(), r = String(t || "").trim().toUpperCase();
		return !n || !r ? !1 : (Array.isArray(this.presets[n]) || (this.presets[n] = []), this.presets[n].push(r), this.savePresets(), this._syncUnsavedRecordsForPreset(n), !0);
	}
	updateDocumentInPreset(e, t, n) {
		let r = String(e || "").trim(), i = String(n || "").trim().toUpperCase(), a = this.presets[r];
		return !Array.isArray(a) || t < 0 || t >= a.length || !i ? !1 : (a[t] = i, this.savePresets(), this._syncUnsavedRecordsForPreset(r), !0);
	}
	deleteDocumentFromPreset(e, t) {
		let n = String(e || "").trim(), r = this.presets[n];
		return !Array.isArray(r) || t < 0 || t >= r.length ? !1 : (r.splice(t, 1), this.savePresets(), this._syncUnsavedRecordsForPreset(n), !0);
	}
	reorderDocumentInPreset(e, t, n) {
		let r = String(e || "").trim(), i = this.presets[r];
		if (!Array.isArray(i) || t < 0 || n < 0 || t >= i.length || n >= i.length) return !1;
		let [a] = i.splice(t, 1);
		return i.splice(n, 0, a), this.savePresets(), this._syncUnsavedRecordsForPreset(r), !0;
	}
	deletePreset(e) {
		return this.presets[e] ? (delete this.presets[e], this.savePresets(), this.activePreset === e && (this.activePreset = Object.keys(this.presets)[0] || "DEOMOGRA NURSING", localStorage.setItem(Q.ACTIVE_PRESET, this.activePreset)), this.settings.defaultPresetName === e && this.saveSettings({ defaultPresetName: this.activePreset }), !0) : !1;
	}
	importRenameToolPresets() {
		let e = 0;
		if (typeof A == "object" && A) {
			for (let [t, n] of Object.entries(A)) if (!this.presets[t]) {
				let r = n.map((e) => Array.isArray(e) ? e[0] : e).filter(Boolean);
				this.presets[t] = r, e++;
			}
			this.savePresets();
		}
		return e;
	}
	normalizeYear(e) {
		let t = String(e || "").trim().toLowerCase();
		return t ? t.includes("3") || t.includes("third") || t === "ty" ? "3rd Year" : t.includes("2") || t.includes("second") || t === "sy" ? "2nd Year" : (t.includes("1") || t.includes("first"), "1st Year") : "1st Year";
	}
	loadStudents() {
		try {
			let e = localStorage.getItem(Q.STUDENTS);
			if (e) {
				let t = JSON.parse(e);
				if (Array.isArray(t) && t.length > 0) {
					this.students = t.map((e) => ({
						...e,
						year: this.normalizeYear(e.year || "1st Year"),
						customFields: { ...e.customFields || {} }
					}));
					return;
				}
			}
			this.resetStudentsToDefault();
		} catch (e) {
			console.warn("[DocRegister] Failed to load students, resetting to default:", e), this.resetStudentsToDefault();
		}
	}
	resetStudentsToDefault() {
		this.students = ud.map((e) => ({
			...e,
			year: this.normalizeYear(e.year),
			customFields: { ...e.customFields || {} },
			id: dd(),
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		})), this.saveStudents();
	}
	updateStudentPhoto(e, t) {
		return this.updateStudent(e, { photoDataUrl: t || "" });
	}
	saveStudents() {
		try {
			localStorage.setItem(Q.STUDENTS, JSON.stringify(this.students));
		} catch (e) {
			console.error("[DocRegister] Failed to save students:", e);
		}
	}
	addStudent(e) {
		let t = {
			id: dd(),
			admissionNo: e.admissionNo || "",
			rollNo: e.rollNo || "",
			year: this.normalizeYear(e.year || "1st Year"),
			name: (e.name || "").trim().toUpperCase(),
			category: e.category || "OPEN",
			dob: e.dob || "",
			aadhaarNo: e.aadhaarNo || "",
			panNo: e.panNo || "",
			mobile: e.mobile || "",
			course: e.course || "GNM Nursing",
			admissionDate: e.admissionDate || fd(),
			clerkName: e.clerkName || this.settings.signatures.clerk.clerkName || "VIJAY YADAV",
			photoDataUrl: e.photoDataUrl || "",
			customFields: { ...e.customFields || {} },
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		return this.students.push(t), this.saveStudents(), t;
	}
	updateStudent(e, t) {
		let n = this.students.findIndex((t) => t.id === e);
		if (n !== -1) {
			let e = { ...t };
			return e.year !== void 0 && (e.year = this.normalizeYear(e.year)), e.customFields &&= {
				...this.students[n].customFields || {},
				...e.customFields
			}, this.students[n] = {
				...this.students[n],
				...e
			}, this.saveStudents(), this.students[n];
		}
		return null;
	}
	deleteStudent(e) {
		return this.students = this.students.filter((t) => t.id !== e), Object.keys(this.records).forEach((t) => {
			t.startsWith(`${e}_`) && delete this.records[t];
		}), this.saveStudents(), this.saveRecords(), this.activeStudentId === e && (this.activeStudentId = this.students[0]?.id || null, this.activeStudentId ? localStorage.setItem(Q.ACTIVE_STUDENT_ID, this.activeStudentId) : localStorage.removeItem(Q.ACTIVE_STUDENT_ID)), !0;
	}
	getActiveStudent() {
		return this.activeStudentId && this.students.find((e) => e.id === this.activeStudentId) || null;
	}
	setActiveStudent(e) {
		return this.students.some((t) => t.id === e) ? (this.activeStudentId = e, localStorage.setItem(Q.ACTIVE_STUDENT_ID, e), !0) : !1;
	}
	parseQuickPasteNames(e, t = "OPEN", n = "GNM Nursing", r = "1st Year") {
		if (!e) return 0;
		let i = e.split(/\r?\n/).map((e) => e.trim()).filter(Boolean), a = 0, o = (/* @__PURE__ */ new Date()).getFullYear(), s = this.students.length;
		for (let e = 0; e < i.length; e++) {
			let c = i[e].replace(/^\d+[\.\)\-\s]+/, "").trim().toUpperCase();
			if (c.length > 0) {
				let e = `ADM-${o}-${String(s + a + 1).padStart(4, "0")}`;
				this.addStudent({
					name: c,
					admissionNo: e,
					rollNo: "",
					year: r,
					category: t,
					course: n
				}), a++;
			}
		}
		return a;
	}
	loadRecords() {
		try {
			let e = localStorage.getItem(Q.RECORDS);
			if (e) {
				let t = JSON.parse(e), n = {}, r = !1;
				Object.entries(t || {}).forEach(([e, t]) => {
					t && !t.isSaved && (t.revision || 0) === 0 && t.schemaVersion !== 2 ? r = !0 : n[e] = t;
				}), this.records = n, r && this.saveRecords();
			} else this.records = {};
		} catch (e) {
			console.warn("[DocRegister] Failed to load records:", e), this.records = {};
		}
	}
	saveRecords() {
		try {
			localStorage.setItem(Q.RECORDS, JSON.stringify(this.records));
		} catch (e) {
			console.error("[DocRegister] Failed to save records:", e);
		}
	}
	getOrCreateStudentReceipt(e, t = this.activePreset) {
		if (!e) return null;
		let n = `${e}_${t}`, r = this.records[n];
		return r || (r = {
			studentId: e,
			presetName: t,
			documents: (this.presets[t] || this.presets[this.getDefaultPresetName()] || sd["DEOMOGRA NURSING"] || []).map((e, t) => ({
				id: dd(),
				name: String(e || "").trim(),
				submitted: !1,
				status: "",
				date: "",
				remarks: "",
				order: t + 1
			})),
			revision: 0,
			isSaved: !1,
			schemaVersion: 2,
			lastSaved: (/* @__PURE__ */ new Date()).toISOString()
		}, this.records[n] = r, this.saveRecords()), r;
	}
	getLatestGeneratedReceiptForStudent(e, t = this.activePreset) {
		if (!e) return null;
		let n = `${e}_${t}`, r = this.records[n];
		if (r && (r.isSaved === !0 || (r.revision || 0) >= 1)) return r;
		let i = Object.values(this.records).filter((t) => t && t.studentId === e && (t.isSaved === !0 || (t.revision || 0) >= 1));
		return i.length === 0 ? null : (i.sort((e, t) => new Date(t.lastSaved || 0) - new Date(e.lastSaved || 0)), i[0]);
	}
	deleteStudentReceipt(e, t = this.activePreset) {
		if (!e) return !1;
		let n = `${e}_${t}`, r = !1;
		return this.records[n] && (delete this.records[n], r = !0), r || Object.keys(this.records).forEach((t) => {
			t.startsWith(`${e}_`) && (this.records[t]?.isSaved || (this.records[t]?.revision || 0) >= 1) && (delete this.records[t], r = !0);
		}), r && this.saveRecords(), r;
	}
	getStudentReceiptStatus(e, t = this.activePreset) {
		let n = this.presets[t] || this.presets[this.getDefaultPresetName()] || sd["MAHA DBT"], r = n ? n.length : 0;
		if (!e) return {
			state: "pending",
			label: "Pending",
			submittedCount: 0,
			totalCount: r,
			revision: 0,
			isGenerated: !1,
			lastSaved: null,
			presetName: t
		};
		let i = `${e}_${t}`, a = this.records[i];
		if (!(a && (a.isSaved === !0 || (a.revision || 0) >= 1))) {
			let t = Object.values(this.records).find((t) => t && t.studentId === e && (t.isSaved === !0 || (t.revision || 0) >= 1));
			t && (a = t);
		}
		if (!(a && (a.isSaved === !0 || (a.revision || 0) >= 1))) return {
			state: "pending",
			label: "Pending",
			submittedCount: 0,
			totalCount: r,
			revision: 0,
			isGenerated: !1,
			lastSaved: null,
			presetName: t
		};
		let o = Array.isArray(a.documents) ? a.documents : [], s = o.length, c = o.filter((e) => e && e.submitted).length, l = a.revision || 0, u = a.lastSaved || null;
		return s > 0 && c === s ? {
			state: "done",
			label: `${c}/${s} Done`,
			submittedCount: c,
			totalCount: s,
			revision: l,
			isGenerated: !0,
			lastSaved: u,
			presetName: a.presetName || t
		} : {
			state: "partial",
			label: `${c}/${s} • ${l > 0 ? `Rev #${l}` : "Saved"}`,
			submittedCount: c,
			totalCount: s,
			revision: l,
			isGenerated: !0,
			lastSaved: u,
			presetName: a.presetName || t
		};
	}
	generatePendingReceipts(e = null, t = this.activePreset) {
		let n = Array.isArray(e) && e.length > 0 ? e : this.students.map((e) => e.id), r = 0, i = 0;
		return n.forEach((e) => {
			if (!e) return;
			if (this.getStudentReceiptStatus(e, t).isGenerated) {
				i++;
				return;
			}
			let n = this.getOrCreateStudentReceipt(e, t), a = `${e}_${t}`;
			this.records[a] = {
				studentId: e,
				presetName: t,
				documents: n.documents,
				revision: n.revision || 0,
				isSaved: !0,
				schemaVersion: 2,
				lastSaved: (/* @__PURE__ */ new Date()).toISOString()
			}, r++;
		}), r > 0 && this.saveRecords(), {
			initializedCount: r,
			skippedCount: i
		};
	}
	saveStudentReceipt(e, t, n, r = !1, i = !1) {
		let a = `${e}_${t}`, o = this.records[a] || {
			revision: 0,
			isSaved: !1
		}, s = {
			studentId: e,
			presetName: t,
			documents: n,
			revision: r ? (o.revision || 0) + 1 : o.revision || 0,
			isSaved: !!(o.isSaved || r || i),
			schemaVersion: 2,
			lastSaved: (/* @__PURE__ */ new Date()).toISOString()
		};
		return this.records[a] = s, this.saveRecords(), s;
	}
	toggleDocumentStatus(e, t, n) {
		let r = this.getOrCreateStudentReceipt(e, t);
		if (!r || !r.documents[n]) return null;
		let i = r.documents[n], a = !i.submitted;
		return i.submitted = a, i.status = a ? "✓" : "", a ? (i.date && i.date.trim() !== "" || (i.date = pd()), i.remarks && i.remarks.trim() !== "" || (i.remarks = "SUBMITTED")) : (i.date = "", i.remarks === "SUBMITTED" && (i.remarks = "")), this.saveStudentReceipt(e, t, r.documents, !1), i;
	}
	updateDocumentDate(e, t, n, r) {
		let i = this.getOrCreateStudentReceipt(e, t);
		return !i || !i.documents[n] ? null : (i.documents[n].date = String(r || "").trim(), this.saveStudentReceipt(e, t, i.documents, !1), i.documents[n]);
	}
	insertDocumentAt(e, t, n, r = "NEW DOCUMENT") {
		let i = this.getOrCreateStudentReceipt(e, t);
		if (!i) return null;
		let a = "NEW DOCUMENT", o = !1, s = "", c = "", l = "";
		typeof r == "string" ? a = r || "NEW DOCUMENT" : typeof r == "object" && r && (a = r.name || "NEW DOCUMENT", o = !!r.submitted, s = r.remarks || "", c = r.status || "", l = r.date || "");
		let u = {
			id: dd(),
			name: String(a).trim().toUpperCase(),
			submitted: o,
			status: c,
			date: l,
			remarks: s,
			order: n + 2
		};
		return i.documents.splice(n + 1, 0, u), i.documents.forEach((e, t) => e.order = t + 1), this.saveStudentReceipt(e, t, i.documents, !1), {
			newDoc: u,
			newIdx: n + 1
		};
	}
	deleteDocumentAt(e, t, n) {
		let r = this.getOrCreateStudentReceipt(e, t);
		return !r || !r.documents[n] ? null : (r.documents.splice(n, 1), r.documents.forEach((e, t) => e.order = t + 1), this.saveStudentReceipt(e, t, r.documents, !1), r.documents);
	}
	reorderDocument(e, t, n, r) {
		let i = this.getOrCreateStudentReceipt(e, t);
		if (!i || n < 0 || r < 0 || n >= i.documents.length || r >= i.documents.length) return null;
		let a = i.documents.splice(n, 1)[0];
		return i.documents.splice(r, 0, a), i.documents.forEach((e, t) => e.order = t + 1), this.saveStudentReceipt(e, t, i.documents, !1), i.documents;
	}
	calculate1PageFit(e) {
		let t = 7, n = 11, r = 45;
		return e <= 18 ? (t = 7, n = 11, r = Math.max(35, Math.min(55, Math.round(198 - e * t)))) : e <= 24 ? (t = 6, n = 10, r = Math.max(25, Math.min(42, Math.round(198 - e * t)))) : e <= 30 ? (t = 5.2, n = 9.5, r = Math.max(18, Math.min(30, Math.round(198 - e * t)))) : (t = 4.7, n = 8.5, r = 15), {
			rowHeight: Math.round(t * 10) / 10,
			tableFontSize: Math.round(n * 10) / 10,
			signatureGap: r
		};
	}
	exportDatabaseToJson() {
		let e = {
			version: "2.0",
			app: "DocMitra Document Register",
			exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
			schoolNo: this.schoolNo,
			academicYear: this.academicYear,
			activePreset: this.activePreset,
			settings: this.settings,
			presets: this.presets,
			students: this.students,
			records: this.records
		};
		return JSON.stringify(e, null, 2);
	}
	importDatabaseFromJson(e) {
		if (!e) return {
			success: !1,
			error: "Empty file"
		};
		try {
			let t = JSON.parse(e);
			return !t.students || !Array.isArray(t.students) ? {
				success: !1,
				error: "Invalid backup format: students array missing"
			} : (t.settings && (this.settings = {
				...$,
				...t.settings
			}), t.presets && (this.presets = {
				...sd,
				...t.presets
			}), t.students && (this.students = t.students), t.records && (this.records = t.records), t.schoolNo && (this.schoolNo = t.schoolNo), t.academicYear && (this.academicYear = t.academicYear), t.activePreset && (this.activePreset = t.activePreset), this.saveSettings(this.settings), this.savePresets(), this.saveStudents(), this.saveRecords(), localStorage.setItem(Q.SCHOOL_NO, this.schoolNo), localStorage.setItem(Q.ACADEMIC_YEAR, this.academicYear), localStorage.setItem(Q.ACTIVE_PRESET, this.activePreset), this.students.length > 0 && (this.activeStudentId = this.students[0].id, localStorage.setItem(Q.ACTIVE_STUDENT_ID, this.activeStudentId)), {
				success: !0,
				studentCount: this.students.length,
				presetCount: Object.keys(this.presets).length
			});
		} catch (e) {
			return console.error("Failed to import database JSON:", e), {
				success: !1,
				error: e.message
			};
		}
	}
	_getExcelColumnsSchema(e = !1) {
		let t = /* @__PURE__ */ new Set([
			"name",
			"admissionNo",
			"rollNo",
			"year",
			"category",
			"course",
			"dob",
			"aadhaarNo",
			"mobile"
		]), n = (this.settings.enabledFields || []).filter((e) => e.enabled || t.has(e.key)), r = this.settings.customColumns || [], i = [...n.map((e) => ({
			kind: "builtin",
			key: e.key,
			label: e.label,
			width: e.key === "name" ? 30 : e.key === "year" ? 24 : e.key === "aadhaarNo" || e.key === "admissionNo" ? 20 : 18
		})), ...r.map((e) => ({
			kind: "custom",
			key: e.key,
			label: e.label,
			width: Math.max(18, Math.min(32, String(e.label || "").length + 6))
		}))];
		return e && i.push({
			kind: "status",
			key: "_receiptStatus",
			label: "Receipt Status",
			width: 20
		}, {
			kind: "status",
			key: "_docsSubmitted",
			label: "Documents Submitted",
			width: 20
		}), i;
	}
	_sanitizeSheetTitle(e, t = /* @__PURE__ */ new Set()) {
		let n = String(e || "Sheet").replace(/[\[\]:*?\/\\]/g, " ").replace(/\s+/g, " ").trim();
		n ||= "Sheet", n = n.slice(0, 31);
		let r = n, i = 2;
		for (; t.has(r.toLowerCase());) {
			let e = ` ${i}`;
			r = n.slice(0, 31 - e.length) + e, i++;
		}
		return t.add(r.toLowerCase()), r;
	}
	_buildStyledHeaderRow(e) {
		return e.map((e) => ({
			value: String(e.label),
			type: String,
			fontWeight: "bold",
			backgroundColor: "#1e3a8a",
			color: "#ffffff",
			align: "center",
			alignVertical: "center",
			height: 24,
			borderColor: "#cbd5e1",
			borderStyle: "thin"
		}));
	}
	async _workbookToBytes(e) {
		let t = await ec(e).toBlob(), n = await t.arrayBuffer();
		return {
			blob: t,
			bytes: new Uint8Array(n),
			sheetNames: e.map((e) => e.sheet)
		};
	}
	async generateTemplateXlsxBytes() {
		let e = this._getExcelColumnsSchema(!1), t = this._buildStyledHeaderRow(e), n = {
			admissionNo: "ADM-2026-0001",
			rollNo: "101",
			name: "ANJALI SURESH PADVI",
			year: "1st Year",
			category: "ST",
			dob: "2006-05-15",
			aadhaarNo: "5076 0835 5179",
			panNo: "ABCDE1234F",
			mobile: "9876543210",
			course: "GNM Nursing"
		}, r = {
			sheet: "Student Import Template",
			data: [t, e.map((e) => ({
				value: e.kind === "custom" ? `Sample ${e.label}` : n[e.key] || "",
				type: String,
				color: "#475569",
				fontStyle: "italic",
				borderColor: "#e2e8f0",
				borderStyle: "thin"
			}))],
			columns: e.map((e) => ({ width: e.width })),
			stickyRowsCount: 1
		};
		return {
			...await this._workbookToBytes([r]),
			headers: e.map((e) => e.label),
			customColumnsCount: (this.settings.customColumns || []).length
		};
	}
	async exportRosterToXlsxBytes() {
		let e = this._getExcelColumnsSchema(!0), t = this._buildStyledHeaderRow(e), n = this.students || [], r = /* @__PURE__ */ new Map();
		n.forEach((e) => {
			let t = e.year ? this.normalizeYear(e.year) : "1st Year";
			r.has(t) || r.set(t, []), r.get(t).push(e);
		}), r.size === 0 && r.set("1st Year", []);
		let i = [...ld.filter((e) => r.has(e)), ...Array.from(r.keys()).filter((e) => !ld.includes(e)).sort((e, t) => e.localeCompare(t, void 0, { numeric: !0 }))], a = /* @__PURE__ */ new Set(), o = i.map((n) => {
			let i = this._sanitizeSheetTitle(n, a), o = (r.get(n) || []).map((t, n) => {
				let r = this.getStudentReceiptStatus(t.id, this.activePreset), i = n % 2 == 1 ? "#f8fafc" : "#ffffff";
				return e.map((e) => {
					let n = "";
					return n = e.kind === "custom" ? t.customFields?.[e.key] ?? "" : e.kind === "status" ? e.key === "_receiptStatus" ? r.isGenerated ? "✓ Generated" : "Not Generated" : r.isGenerated ? `${r.submittedCount}/${r.totalCount}` : `0/${r.totalCount}` : t[e.key] ?? "", {
						value: String(n),
						type: String,
						backgroundColor: i,
						borderColor: "#e2e8f0",
						borderStyle: "thin"
					};
				});
			});
			return {
				sheet: i,
				data: [t, ...o],
				columns: e.map((e) => ({ width: e.width })),
				stickyRowsCount: 1
			};
		});
		return {
			...await this._workbookToBytes(o),
			totalStudents: n.length,
			headers: e.map((e) => e.label),
			customColumnsCount: (this.settings.customColumns || []).length
		};
	}
	_formatCellValue(e) {
		return e == null ? "" : e instanceof Date && !Number.isNaN(e.getTime()) ? `${e.getUTCFullYear()}-${String(e.getUTCMonth() + 1).padStart(2, "0")}-${String(e.getUTCDate()).padStart(2, "0")}` : String(e).trim();
	}
	_parseTabularRowsToStudents(e, t = "") {
		if (!Array.isArray(e) || e.length < 2) return [];
		let n = e[0].map((e) => this._formatCellValue(e).toLowerCase());
		if (n.every((e) => !e)) return [];
		let r = {}, i = {}, a = /* @__PURE__ */ new Set(), o = this.settings.enabledFields || [], s = this.settings.customColumns || [], c = [
			"receipt status",
			"documents submitted",
			"sr.no",
			"sr no",
			"serial no"
		];
		n.forEach((e, t) => {
			if (!e || c.includes(e)) a.add(t);
			else {
				for (let n of s) if (e === n.label.toLowerCase() || e === n.key.toLowerCase()) {
					i[t] = n.key;
					return;
				}
				for (let n of o) {
					let i = n.label.toLowerCase(), a = n.key.toLowerCase();
					if (e === i || e === a || e.includes(a) || i.includes(e)) {
						r[t] = n.key;
						break;
					}
				}
				r[t] || (e.includes("name") || e.includes("student") ? r[t] = "name" : e.includes("adm") || e.includes("reg") ? r[t] = "admissionNo" : e.includes("roll") ? r[t] = "rollNo" : e.includes("year") || e === "yr" ? r[t] = "year" : e.includes("cat") || e.includes("caste") ? r[t] = "category" : e.includes("birth") || e.includes("dob") ? r[t] = "dob" : e.includes("aadhaar") || e.includes("aadhar") || e.includes("uid") ? r[t] = "aadhaarNo" : e.includes("pan") ? r[t] = "panNo" : e.includes("mobile") || e.includes("phone") || e.includes("contact") ? r[t] = "mobile" : (e.includes("course") || e.includes("branch") || e.includes("class")) && (r[t] = "course"));
			}
		});
		let l = String(t || "").toLowerCase(), u = /(1st|2nd|3rd|first|second|third|fy|sy|ty|year)/i.test(l) ? this.normalizeYear(t) : "1st Year", d = [];
		for (let t = 1; t < e.length; t++) {
			let n = e[t];
			if (!Array.isArray(n) || n.length === 0) continue;
			let o = {
				name: "",
				admissionNo: "",
				rollNo: "",
				year: u,
				category: "OPEN",
				dob: "",
				aadhaarNo: "",
				panNo: "",
				mobile: "",
				course: "GNM Nursing",
				customFields: {}
			}, s = !1;
			n.forEach((e, t) => {
				if (a.has(t)) return;
				let n = this._formatCellValue(e);
				if (i[t]) o.customFields[i[t]] = n;
				else {
					let e = r[t];
					e && (e === "year" && n ? (s = !0, o.year = this.normalizeYear(n)) : (e !== "year" || n) && (o[e] = n));
				}
			}), s || (o.year = u), o.name && d.push(o);
		}
		return d;
	}
	async parseXlsxData(e) {
		if (!e) return {
			students: [],
			sheetNames: []
		};
		let t = await od(e), n = [], r = [];
		for (let e of t) {
			r.push(e.sheet);
			let t = this._parseTabularRowsToStudents(e.data, e.sheet);
			n.push(...t);
		}
		return {
			students: n,
			sheetNames: r
		};
	}
	generateCsvTemplate() {
		let e = this._getExcelColumnsSchema(!1), t = e.map((e) => `"${e.label.replace(/"/g, "\"\"")}"`), n = e.map((e) => {
			if (e.kind === "custom") return "\"\"";
			switch (e.key) {
				case "admissionNo": return "\"ADM-2026-0001\"";
				case "rollNo": return "\"101\"";
				case "name": return "\"ANJALI SURESH PADVI\"";
				case "year": return "\"1st Year\"";
				case "category": return "\"ST\"";
				case "dob": return "\"2006-05-15\"";
				case "aadhaarNo": return "\"5076 0835 5179\"";
				case "panNo": return "\"ABCDE1234F\"";
				case "mobile": return "\"9876543210\"";
				case "course": return "\"GNM Nursing\"";
				default: return "\"\"";
			}
		});
		return "﻿" + t.join(",") + "\r\n" + n.join(",") + "\r\n";
	}
	exportRosterToCsv() {
		let e = this._getExcelColumnsSchema(!1), t = e.map((e) => `"${e.label.replace(/"/g, "\"\"")}"`), n = this.students.map((t) => e.map((e) => {
			let n = e.kind === "custom" ? t.customFields?.[e.key] || "" : t[e.key] || "";
			return `"${String(n).replace(/"/g, "\"\"")}"`;
		}).join(","));
		return "﻿" + t.join(",") + "\r\n" + n.join("\r\n") + "\r\n";
	}
	parseCsvData(e) {
		if (!e) return [];
		let t = e.replace(/^\uFEFF/, "").trim().split(/\r?\n/).filter((e) => e.trim().length > 0);
		if (t.length < 2) return [];
		let n = t.map((e) => this._parseCsvLine(e));
		return this._parseTabularRowsToStudents(n, "");
	}
	_parseCsvLine(e) {
		let t = [], n = "", r = !1;
		for (let i = 0; i < e.length; i++) {
			let a = e[i];
			a === "\"" ? r && e[i + 1] === "\"" ? (n += "\"", i++) : r = !r : a === "," && !r ? (t.push(n), n = "") : n += a;
		}
		return t.push(n), t;
	}
	importStudentsDetailed(e) {
		let t = 0, n = 0, r = (/* @__PURE__ */ new Date()).getFullYear();
		return (e || []).forEach((e) => {
			let i = String(e?.name || "").trim().toUpperCase();
			if (!i) return;
			let a = this.normalizeYear(e.year || "1st Year"), o = String(e.admissionNo || "").trim(), s = this.students.find((e) => o && String(e.admissionNo || "").trim().toUpperCase() === o.toUpperCase() || String(e.name || "").trim().toUpperCase() === i && this.normalizeYear(e.year || "1st Year") === a);
			if (s) {
				let t = {
					name: i,
					year: a,
					customFields: {
						...s.customFields || {},
						...e.customFields || {}
					}
				};
				o && (t.admissionNo = o), e.rollNo && (t.rollNo = e.rollNo), e.category && (t.category = e.category), e.dob && (t.dob = e.dob), e.aadhaarNo && (t.aadhaarNo = e.aadhaarNo), e.panNo && (t.panNo = e.panNo), e.mobile && (t.mobile = e.mobile), e.course && (t.course = e.course), this.updateStudent(s.id, t), n++;
			} else {
				let n = o || `ADM-${r}-${String(this.students.length + 1).padStart(4, "0")}`;
				this.addStudent({
					name: i,
					admissionNo: n,
					rollNo: e.rollNo || "",
					year: a,
					category: e.category || "OPEN",
					dob: e.dob || "",
					aadhaarNo: e.aadhaarNo || "",
					panNo: e.panNo || "",
					mobile: e.mobile || "",
					course: e.course || "GNM Nursing",
					customFields: { ...e.customFields || {} }
				}), t++;
			}
		}), {
			addedCount: t,
			updatedCount: n,
			totalProcessed: t + n
		};
	}
	importStudents(e) {
		return this.importStudentsDetailed(e).totalProcessed;
	}
	async compressImage(e, t = 300, n = 360, r = .85) {
		return new Promise((i, a) => {
			let o = new FileReader();
			o.onload = (e) => {
				let o = new Image();
				o.onload = () => {
					let e = o.width, a = o.height;
					if (e > t || a > n) {
						let r = Math.min(t / e, n / a);
						e = Math.round(e * r), a = Math.round(a * r);
					}
					let s = document.createElement("canvas");
					s.width = e, s.height = a, s.getContext("2d").drawImage(o, 0, 0, e, a), i(s.toDataURL("image/jpeg", r));
				}, o.onerror = () => a(/* @__PURE__ */ Error("Failed to load image for compression")), o.src = e.target.result;
			}, o.onerror = () => a(/* @__PURE__ */ Error("Failed to read file")), o.readAsDataURL(e);
		});
	}
}, gd = 96 / 25.4, _d = class {
	constructor() {
		this.engine = new hd(), this.currentZoom = .72, this.isFitZoomMode = !0, this.sidebarSearchQuery = "", this.sidebarYearFilter = "all", this.activePhotoUploadStudentId = null, this.editingStudentId = null, this.editingStudentTempPhoto = "", this.editingMasterDocIdx = null, this.activeDateEditIndex = null, this.selectedCanvasElementId = "field_name", this._isBatchPrinting = !1, this._isSystemPrinting = !1, this.masterEditPresetName = null, this.draggedDocIndex = -1, this.selectedStudentIds = /* @__PURE__ */ new Set();
	}
	init() {
		this.engine.init(), this.masterEditPresetName = this.engine.activePreset, this._bindElements(), this._bindEvents(), this._renderAll(), requestAnimationFrame(() => this._applyAutoResponsiveZoom()), console.info("[DocMitra] Document Register Master Workstation V4 initialized successfully.");
	}
	_bindElements() {
		this.elActiveStudentPill = document.getElementById("docregActiveStudentPill"), this.elStudentAvatarMini = document.getElementById("docregStudentAvatarMini"), this.elActiveStudentName = document.getElementById("docregActiveStudentName"), this.elActiveStudentBadge = document.getElementById("docregActiveStudentBadge"), this.elActiveStudentMeta = document.getElementById("docregActiveStudentMeta"), this.elBtnPrevStudent = document.getElementById("docregBtnPrevStudent"), this.elNavPositionLabel = document.getElementById("docregNavPositionLabel"), this.elBtnNextStudent = document.getElementById("docregBtnNextStudent"), this.elStudentDropdownSelect = document.getElementById("docregStudentDropdownSelect"), this.elInputSchoolNo = document.getElementById("docregInputSchoolNo"), this.elInputAcademicYear = document.getElementById("docregInputAcademicYear"), this.elBtnPresetDropdown = document.getElementById("docregBtnPresetDropdown"), this.elCurrentPresetLabel = document.getElementById("docregCurrentPresetLabel"), this.elCurrentPresetDefaultStar = document.getElementById("docregCurrentPresetDefaultStar"), this.elBtnOpenSavePresetModal = document.getElementById("docregBtnOpenSavePresetModal"), this.elBtnMenuSaveAsPreset = document.getElementById("docregBtnMenuSaveAsPreset"), this.elPresetFloatingMenu = document.getElementById("docregPresetFloatingMenu"), this.elPresetMenuItems = document.getElementById("docregPresetMenuItems"), this.elBtnImportRenameToolPresets = document.getElementById("docregBtnImportRenameToolPresets"), this.elBtnLayoutSingle = document.getElementById("docregBtnLayoutSingle"), this.elBtnLayoutDual = document.getElementById("docregBtnLayoutDual"), this.elBtnZoomIn = document.getElementById("docregBtnZoomIn"), this.elBtnZoomOut = document.getElementById("docregBtnZoomOut"), this.elBtnZoomFit = document.getElementById("docregBtnZoomFit"), this.elZoomLabel = document.getElementById("docregZoomLabel"), this.elLeftSidebar = document.getElementById("docregLeftSidebar"), this.elSidebarTotalCount = document.getElementById("docregSidebarTotalCount"), this.elBtnSidebarAddStudent = document.getElementById("docregBtnSidebarAddStudent"), this.elSidebarSearchInput = document.getElementById("docregSidebarSearchInput"), this.elBtnSidebarClearSearch = document.getElementById("docregBtnSidebarClearSearch"), this.elSidebarYearFilters = document.getElementById("docregSidebarYearFilters"), this.elChkSelectAllVisible = document.getElementById("docregChkSelectAllVisible"), this.elSidebarSelectedCount = document.getElementById("docregSidebarSelectedCount"), this.elBtnSelectGenerated = document.getElementById("docregBtnSelectGenerated"), this.elBtnGeneratePending = document.getElementById("docregBtnGeneratePending"), this.elSidebarStudentList = document.getElementById("docregSidebarStudentList"), this.elBtnToggleUnlockLayout = document.getElementById("docregBtnToggleUnlockLayout"), this.elBtnOpenMasterSettings = document.getElementById("docregBtnOpenMasterSettings"), this.elCanvasToolbar = document.getElementById("docregCanvasToolbar"), this.elSelectedElBadge = document.getElementById("docregSelectedElBadge"), this.elElFontSize = document.getElementById("docregElFontSize"), this.elElColor = document.getElementById("docregElColor"), this.elElBtnBold = document.getElementById("docregElBtnBold"), this.elElBtnItalic = document.getElementById("docregElBtnItalic"), this.elAlignBtns = document.querySelectorAll(".docreg-el-align-btn"), this.elElWidthMm = document.getElementById("docregElWidthMm"), this.elBtnCanvasFit1Page = document.getElementById("docregBtnCanvasFit1Page"), this.elBtnCanvasResetLayout = document.getElementById("docregBtnCanvasResetLayout"), this.elBtnCanvasSaveMaster = document.getElementById("docregBtnCanvasSaveMaster"), this.elMainStage = document.getElementById("docregMainStage"), this.elPreviewViewport = document.getElementById("docregPreviewViewport"), this.elA4Page = document.getElementById("docregA4Page"), this.elPrintPreviewModal = document.getElementById("docregPrintPreviewModal"), this.elPrintPreviewTitle = document.getElementById("docregPrintPreviewTitle"), this.elPrintPreviewBody = document.getElementById("docregPrintPreviewBody"), this.elBtnTriggerSystemPrint = document.getElementById("docregBtnTriggerSystemPrint"), this.elBtnClosePrintPreview = document.getElementById("docregBtnClosePrintPreview"), this.previewZoomBtns = document.querySelectorAll(".docreg-preview-zoom-btn"), this.elBatchPrintContainer = document.getElementById("docregBatchPrintContainer"), this.elStageDocCountBadge = document.getElementById("docregStageDocCountBadge"), this.elChecklistStatsBadge = document.getElementById("docregChecklistStatsBadge"), this.elTableStyleBadge = document.getElementById("docregTableStyleBadge"), this.elBottomBar = document.getElementById("docregBottomBar"), this.elFooterStudentName = document.getElementById("docregFooterStudentName"), this.elFooterDocsStatus = document.getElementById("docregFooterDocsStatus"), this.elFooterRevisionText = document.getElementById("docregFooterRevisionText"), this.elGeneratedStatusGroup = document.getElementById("docregGeneratedStatusGroup"), this.elGeneratedDateBadge = document.getElementById("docregGeneratedDateBadge"), this.elBtnDeleteActiveReceipt = document.getElementById("docregBtnDeleteActiveReceipt"), this.elBtnSaveDraft = document.getElementById("docregBtnSaveDraft"), this.elBtnBackupMenuToggle = document.getElementById("docregBtnBackupMenuToggle"), this.elBackupFloatingMenu = document.getElementById("docregBackupFloatingMenu"), this.elBtnExportBackupJson = document.getElementById("docregBtnExportBackupJson"), this.elBtnImportBackupJson = document.getElementById("docregBtnImportBackupJson"), this.elFileInputBackupJson = document.getElementById("docregFileInputBackupJson"), this.elBtnPrintSelected = document.getElementById("docregBtnPrintSelected"), this.elBtnPrintSelectedLabel = document.getElementById("docregBtnPrintSelectedLabel"), this.elBtnSaveAndPrint = document.getElementById("docregBtnSaveAndPrint"), this.elMasterSettingsModal = document.getElementById("docregMasterSettingsModal"), this.elBtnCloseMasterSettingsModalTop = document.getElementById("docregBtnCloseMasterSettingsModalTop"), this.elBtnCloseMasterSettingsModalFooter = document.getElementById("docregBtnCloseMasterSettingsModalFooter"), this.masterTabBtns = document.querySelectorAll(".master-tab-btn"), this.elCustomColInput = document.getElementById("docregCustomColInput"), this.elBtnAddCustomCol = document.getElementById("docregBtnAddCustomCol"), this.elCustomColsPills = document.getElementById("docregCustomColsPills"), this.elSpreadsheetTableHead = document.getElementById("docregSpreadsheetTableHead"), this.elSpreadsheetTableBody = document.getElementById("docregSpreadsheetTableBody"), this.elMasterRosterCountBadge = document.getElementById("docregMasterRosterCountBadge"), this.elBtnAddStudentRow = document.getElementById("docregBtnAddStudentRow"), this.elBtnToggleQuickPaste = document.getElementById("docregBtnToggleQuickPaste"), this.elQuickPasteDrawer = document.getElementById("docregQuickPasteDrawer"), this.elBtnCloseQuickPasteDrawer = document.getElementById("docregBtnCloseQuickPasteDrawer"), this.elQuickPasteDrawerTextarea = document.getElementById("docregQuickPasteDrawerTextarea"), this.elBtnProcessDrawerPaste = document.getElementById("docregBtnProcessDrawerPaste"), this.elBtnReset10Dummies = document.getElementById("docregBtnReset10Dummies"), this.elBtnDownloadDefaultTemplate = document.getElementById("docregBtnDownloadDefaultTemplate"), this.elBtnExportYearWiseExcel = document.getElementById("docregBtnExportYearWiseExcel"), this.elBtnTriggerRosterCsvImport = document.getElementById("docregBtnTriggerRosterCsvImport"), this.elFileInputRosterCsv = document.getElementById("docregFileInputRosterCsv"), this.elHiddenRosterPhotoInput = document.getElementById("docregHiddenRosterPhotoInput"), this.elEditStudentModal = document.getElementById("docregEditStudentModal"), this.elBtnCloseEditStudentModalTop = document.getElementById("docregBtnCloseEditStudentModalTop"), this.elBtnCancelEditStudent = document.getElementById("docregBtnCancelEditStudent"), this.elBtnSaveEditStudent = document.getElementById("docregBtnSaveEditStudent"), this.elEditStudentPhotoPreview = document.getElementById("editStudentPhotoPreview"), this.elEditStudentInputName = document.getElementById("editStudentInputName"), this.elBtnEditStudentUploadPhoto = document.getElementById("docregBtnEditStudentUploadPhoto"), this.elBtnEditStudentClearPhoto = document.getElementById("docregBtnEditStudentClearPhoto"), this.elEditStudentInputYear = document.getElementById("editStudentInputYear"), this.elEditStudentInputCategory = document.getElementById("editStudentInputCategory"), this.elEditStudentInputAdmNo = document.getElementById("editStudentInputAdmNo"), this.elEditStudentInputRollNo = document.getElementById("editStudentInputRollNo"), this.elEditStudentInputCourse = document.getElementById("editStudentInputCourse"), this.elEditStudentInputAadhaar = document.getElementById("editStudentInputAadhaar"), this.elEditStudentInputDob = document.getElementById("editStudentInputDob"), this.elEditStudentInputMobile = document.getElementById("editStudentInputMobile"), this.elEditStudentCustomFieldsSection = document.getElementById("docregEditStudentCustomFieldsSection"), this.elEditStudentCustomFieldsContainer = document.getElementById("docregEditStudentCustomFieldsContainer"), this.elMasterPresetSelect = document.getElementById("docregMasterPresetSelect"), this.elBtnMasterSetDefaultPreset = document.getElementById("docregBtnMasterSetDefaultPreset"), this.elBtnMasterNewPreset = document.getElementById("docregBtnMasterNewPreset"), this.elBtnMasterSaveCurrentTable = document.getElementById("docregBtnMasterSaveCurrentTable"), this.elBtnMasterDeletePreset = document.getElementById("docregBtnMasterDeletePreset"), this.elMasterDocListTableBody = document.getElementById("docregMasterDocListTableBody"), this.elMasterNewDocInput = document.getElementById("docregMasterNewDocInput"), this.elBtnAddMasterDoc = document.getElementById("docregBtnAddMasterDoc"), this.elBtnSyncRenameMasterTab = document.getElementById("docregBtnSyncRenameMasterTab"), this.elSavePresetModal = document.getElementById("docregSavePresetModal"), this.elSavePresetDocCount = document.getElementById("docregSavePresetDocCount"), this.elSavePresetNameInput = document.getElementById("docregSavePresetNameInput"), this.elChkSetAsDefaultTemplate = document.getElementById("docregChkSetAsDefaultTemplate"), this.elBtnCloseSavePresetTop = document.getElementById("docregBtnCloseSavePresetTop"), this.elBtnCancelSavePreset = document.getElementById("docregBtnCancelSavePreset"), this.elBtnConfirmSavePreset = document.getElementById("docregBtnConfirmSavePreset"), this.elDeleteReceiptModal = document.getElementById("docregDeleteReceiptModal"), this.elDeleteReceiptMeta = document.getElementById("docregDeleteReceiptMeta"), this.elBtnCloseDeleteReceiptTop = document.getElementById("docregBtnCloseDeleteReceiptTop"), this.elBtnCancelDeleteReceipt = document.getElementById("docregBtnCancelDeleteReceipt"), this.elBtnConfirmDeleteReceipt = document.getElementById("docregBtnConfirmDeleteReceipt"), this.elMasterCollegeNameInput = document.getElementById("docregMasterCollegeNameInput"), this.elChkShowBatchLine = document.getElementById("chkShowBatchLine"), this.elMasterBatchYearInput = document.getElementById("docregMasterBatchYearInput"), this.elMasterLogoPreview = document.getElementById("docregMasterLogoPreview"), this.elBtnMasterUploadLogo = document.getElementById("docregBtnMasterUploadLogo"), this.elBtnMasterRemoveLogo = document.getElementById("docregBtnMasterRemoveLogo"), this.elHiddenLogoInput = document.getElementById("docregHiddenLogoInput"), this.badgeShapeBtns = document.querySelectorAll(".badge-shape-btn"), this.elMasterBadgeLabel = document.getElementById("docregMasterBadgeLabel"), this.elBtnMasterAddHeaderLine = document.getElementById("docregBtnMasterAddHeaderLine"), this.elMasterHeaderLinesList = document.getElementById("docregMasterHeaderLinesList"), this.elReceiptFieldCheckboxes = document.getElementById("docregReceiptFieldCheckboxes"), this.elSelectAddFieldToReceipt = document.getElementById("docregSelectAddFieldToReceipt"), this.elBtnAddFieldToReceipt = document.getElementById("docregBtnAddFieldToReceipt"), this.chkFooterClerkEnabled = document.getElementById("chkFooterClerkEnabled"), this.inputFooterClerkTitle = document.getElementById("inputFooterClerkTitle"), this.inputFooterClerkName = document.getElementById("inputFooterClerkName"), this.inputFooterClerkSubtitle = document.getElementById("inputFooterClerkSubtitle"), this.chkFooterStudentEnabled = document.getElementById("chkFooterStudentEnabled"), this.inputFooterStudentTitle = document.getElementById("inputFooterStudentTitle"), this.chkFooterStudentAutoName = document.getElementById("chkFooterStudentAutoName"), this.inputFooterStudentSubtitle = document.getElementById("inputFooterStudentSubtitle"), this.chkFooterPrincipalEnabled = document.getElementById("chkFooterPrincipalEnabled"), this.inputFooterPrincipalTitle = document.getElementById("inputFooterPrincipalTitle"), this.inputFooterPrincipalSubtitle = document.getElementById("inputFooterPrincipalSubtitle"), this.chkFooterDateEnabled = document.getElementById("chkFooterDateEnabled"), this.inputFooterDateLabel = document.getElementById("inputFooterDateLabel"), this.elModalActiveTemplateBadge = document.getElementById("docregModalActiveTemplateBadge"), this.elBtnModalUnlockDesigner = document.getElementById("docregBtnModalUnlockDesigner"), this.elBtnModalSaveMasterTpl = document.getElementById("docregBtnModalSaveMasterTpl"), this.elBtnModalResetCanvas = document.getElementById("docregBtnModalResetCanvas"), this.elMasterTemplateSelect = document.getElementById("docregMasterTemplateSelect"), this.labelInputs = {
			studentName: document.getElementById("labelInput_studentName"),
			admissionNo: document.getElementById("labelInput_admissionNo"),
			rollNo: document.getElementById("labelInput_rollNo"),
			aadhaarNo: document.getElementById("labelInput_aadhaarNo"),
			dob: document.getElementById("labelInput_dob"),
			course: document.getElementById("labelInput_course"),
			category: document.getElementById("labelInput_category"),
			year: document.getElementById("labelInput_year")
		}, this.chkShowUnderline = document.getElementById("chkShowUnderline"), this.underlineRadios = document.querySelectorAll("input[name=\"underlineStyleRadio\"]"), this.elPhotoPositionSelect = document.getElementById("docregPhotoPositionSelect"), this.elBtnModalFit1Page = document.getElementById("docregBtnModalFit1Page"), this.modalTableStyleOptions = document.querySelectorAll(".table-style-option"), this.modalTableStyleRadios = document.querySelectorAll("input[name=\"modalTableStyleRadio\"]"), this.sliderRowHeightModal = document.getElementById("sliderRowHeightModal"), this.labelRowHeightModal = document.getElementById("labelRowHeightModal"), this.sliderFontSizeModal = document.getElementById("sliderFontSizeModal"), this.labelFontSizeModal = document.getElementById("labelFontSizeModal"), this.sliderSigGapModal = document.getElementById("sliderSigGapModal"), this.labelSigGapModal = document.getElementById("labelSigGapModal"), this.sliderSideMarginModal = document.getElementById("sliderSideMarginModal"), this.labelSideMarginModal = document.getElementById("labelSideMarginModal"), this.elHiddenDatePickerInput = document.getElementById("docregHiddenDatePickerInput");
	}
	_bindEvents() {
		this.elStudentDropdownSelect?.addEventListener("change", (e) => {
			e.target.value && this._selectStudent(e.target.value);
		}), this.elBtnPrevStudent?.addEventListener("click", () => this._navigateStudent(-1)), this.elBtnNextStudent?.addEventListener("click", () => this._navigateStudent(1)), this.elActiveStudentPill?.addEventListener("click", () => {
			this._openMasterSettingsModal("docregPanelStudents");
		}), this.elBtnOpenSavePresetModal?.addEventListener("click", () => this._openSavePresetModal()), this.elBtnMenuSaveAsPreset?.addEventListener("click", () => {
			this.elPresetFloatingMenu?.classList.add("hidden"), this._openSavePresetModal();
		}), this.elBtnCloseSavePresetTop?.addEventListener("click", () => this._closeSavePresetModal()), this.elBtnCancelSavePreset?.addEventListener("click", () => this._closeSavePresetModal()), this.elBtnConfirmSavePreset?.addEventListener("click", () => this._confirmSavePreset()), this.elSavePresetNameInput?.addEventListener("keydown", (e) => {
			e.key === "Enter" && (e.preventDefault(), this._confirmSavePreset());
		}), this.elBtnDeleteActiveReceipt?.addEventListener("click", () => this._openDeleteReceiptModal()), this.elBtnCloseDeleteReceiptTop?.addEventListener("click", () => this._closeDeleteReceiptModal()), this.elBtnCancelDeleteReceipt?.addEventListener("click", () => this._closeDeleteReceiptModal()), this.elBtnConfirmDeleteReceipt?.addEventListener("click", () => this._confirmDeleteReceipt()), this.elInputSchoolNo?.addEventListener("input", (e) => {
			this.engine.setSchoolNo(e.target.value), this._renderLiveReceiptPreview();
		}), this.elInputAcademicYear?.addEventListener("input", (e) => {
			this.engine.setAcademicYear(e.target.value), this.elMasterBatchYearInput && (this.elMasterBatchYearInput.value = e.target.value), this._renderLiveReceiptPreview();
		}), this.elBtnPresetDropdown?.addEventListener("click", (e) => {
			e.stopPropagation(), this.elPresetFloatingMenu?.classList.toggle("hidden");
		}), document.addEventListener("click", (e) => {
			!this.elPresetFloatingMenu?.contains(e.target) && !this.elBtnPresetDropdown?.contains(e.target) && this.elPresetFloatingMenu?.classList.add("hidden"), !this.elBackupFloatingMenu?.contains(e.target) && !this.elBtnBackupMenuToggle?.contains(e.target) && this.elBackupFloatingMenu?.classList.add("hidden");
		}), this.elBtnImportRenameToolPresets?.addEventListener("click", (e) => {
			e.stopPropagation();
			let t = this.engine.importRenameToolPresets();
			this._renderPresetsDropdown(), r.success(`Synced ${t} checklists from Rename Tool!`);
		}), this.elBtnSyncRenameMasterTab?.addEventListener("click", () => {
			let e = this.engine.importRenameToolPresets();
			this._renderPresetsDropdown(), this._renderMasterDocList(), r.success(`Synced ${e} checklists from Rename Tool!`);
		}), this.elBtnLayoutSingle?.addEventListener("click", () => {
			this.engine.saveSettings({ layoutMode: "single" }), this._updateLayoutButtons(), this._renderLiveReceiptPreview();
		}), this.elBtnLayoutDual?.addEventListener("click", () => {
			this.engine.saveSettings({ layoutMode: "dual" }), this._updateLayoutButtons(), this._renderLiveReceiptPreview();
		}), this.elBtnZoomIn?.addEventListener("click", () => {
			this.isFitZoomMode = !1, this._setZoom(this.currentZoom + .05);
		}), this.elBtnZoomOut?.addEventListener("click", () => {
			this.isFitZoomMode = !1, this._setZoom(this.currentZoom - .05);
		}), this.elBtnZoomFit?.addEventListener("click", () => {
			this.isFitZoomMode = !0, this._fitZoomToWindow();
		}), window.addEventListener("resize", () => {
			this.isFitZoomMode && this._applyAutoResponsiveZoom();
		}), typeof ResizeObserver < "u" && this.elPreviewViewport && (this._viewportObserver = new ResizeObserver(() => {
			this.isFitZoomMode && this._applyAutoResponsiveZoom();
		}), this._viewportObserver.observe(this.elPreviewViewport)), this.elBtnSidebarAddStudent?.addEventListener("click", () => {
			let e = this.sidebarYearFilter === "all" ? "1st Year" : this.sidebarYearFilter, t = String(this.engine.students.length + 1).padStart(4, "0"), n = (/* @__PURE__ */ new Date()).getFullYear(), r = this.engine.addStudent({
				name: "NEW STUDENT",
				admissionNo: `ADM-${n}-${t}`,
				rollNo: "",
				year: e,
				course: "GNM Nursing",
				category: "OPEN"
			});
			this.sidebarSearchQuery = "", this.elSidebarSearchInput && (this.elSidebarSearchInput.value = ""), this.elBtnSidebarClearSearch?.classList.add("hidden"), this.engine.setActiveStudent(r.id), this._renderAll(), this._openEditStudentModal(r.id);
		}), this.elSidebarSearchInput?.addEventListener("input", (e) => {
			this.sidebarSearchQuery = e.target.value || "", this.sidebarSearchQuery.trim() ? this.elBtnSidebarClearSearch?.classList.remove("hidden") : this.elBtnSidebarClearSearch?.classList.add("hidden"), this._renderLeftSidebar();
		}), this.elBtnSidebarClearSearch?.addEventListener("click", () => {
			this.sidebarSearchQuery = "", this.elSidebarSearchInput && (this.elSidebarSearchInput.value = ""), this.elBtnSidebarClearSearch?.classList.add("hidden"), this._renderLeftSidebar(), this.elSidebarSearchInput?.focus();
		}), this.elSidebarYearFilters?.addEventListener("click", (e) => {
			let t = e.target.closest(".docreg-year-pill");
			t && (this.sidebarYearFilter = t.dataset.year || "all", this._renderLeftSidebar());
		}), this.elSidebarStudentList?.addEventListener("change", (e) => {
			let t = e.target.closest(".docreg-student-checkbox");
			if (!t) return;
			let n = t.dataset.id;
			n && (t.checked ? this.selectedStudentIds.add(n) : this.selectedStudentIds.delete(n), this._syncSelectionControls());
		}), this.elSidebarStudentList?.addEventListener("click", (e) => {
			if (e.target.closest(".docreg-checkbox-wrap") || e.target.closest(".docreg-student-checkbox")) return;
			let t = e.target.closest(".docreg-sidebar-row");
			if (!t) return;
			let n = t.dataset.id;
			n && n !== this.engine.activeStudentId && this._selectStudent(n);
		}), this.elChkSelectAllVisible?.addEventListener("change", (e) => {
			let t = this._getFilteredSidebarStudents();
			this._updateNavPositionControls(t), e.target.checked ? t.forEach((e) => this.selectedStudentIds.add(e.id)) : t.forEach((e) => this.selectedStudentIds.delete(e.id)), this._renderLeftSidebar();
		}), this.elBtnSelectGenerated?.addEventListener("click", () => {
			let e = this._getFilteredSidebarStudents();
			this._updateNavPositionControls(e), e.forEach((e) => this.selectedStudentIds.delete(e.id));
			let t = 0;
			e.forEach((e) => {
				this.engine.getStudentReceiptStatus(e.id, this.engine.activePreset).isGenerated && (this.selectedStudentIds.add(e.id), t++);
			}), this._renderLeftSidebar(), r.info(`Selected ${t} generated student receipt(s) in current filter.`);
		}), this.elBtnGeneratePending?.addEventListener("click", () => {
			let e = this._getFilteredSidebarStudents();
			this._updateNavPositionControls(e);
			let t = e.map((e) => e.id), n = this.engine.generatePendingReceipts(t, this.engine.activePreset);
			this._renderAll(), n.initializedCount > 0 ? r.success(`Generated ${n.initializedCount} pending receipt(s) with preset "${this.engine.activePreset}".`) : r.info("All students in the current filter already have generated receipts.");
		}), this.elBtnOpenMasterSettings?.addEventListener("click", () => this._openMasterSettingsModal("docregPanelStudents")), this.elBtnCloseMasterSettingsModalTop?.addEventListener("click", () => this._closeMasterSettingsModal()), this.elBtnCloseMasterSettingsModalFooter?.addEventListener("click", () => this._closeMasterSettingsModal()), this.elBtnToggleUnlockLayout?.addEventListener("click", () => {
			let e = !!this.engine.settings.canvasTemplate?.unlocked;
			this._setCanvasUnlockedState(!e);
		}), this.masterTabBtns.forEach((e) => {
			e.addEventListener("click", () => {
				let t = e.id.replace("docregTabBtn", "docregPanel");
				this._switchMasterTab(t);
			});
		}), this.elBtnAddCustomCol?.addEventListener("click", () => this._handleAddCustomColumn()), this.elCustomColInput?.addEventListener("keydown", (e) => {
			e.key === "Enter" && (e.preventDefault(), this._handleAddCustomColumn());
		}), this.elBtnAddStudentRow?.addEventListener("click", () => {
			let e = this.engine.addStudent({
				name: "NEW CANDIDATE",
				course: "GNM Nursing",
				category: "OPEN"
			});
			this.engine.setActiveStudent(e.id), this._renderAll(), this._openEditStudentModal(e.id);
		}), this.elBtnToggleQuickPaste?.addEventListener("click", () => this.elQuickPasteDrawer?.classList.toggle("hidden")), this.elBtnCloseQuickPasteDrawer?.addEventListener("click", () => this.elQuickPasteDrawer?.classList.add("hidden")), this.elBtnProcessDrawerPaste?.addEventListener("click", () => {
			let e = this.elQuickPasteDrawerTextarea?.value || "";
			if (!e.trim()) {
				r.warning("Please paste student names first");
				return;
			}
			let t = this.engine.parseQuickPasteNames(e, "ST", "GNM Nursing");
			this.elQuickPasteDrawerTextarea.value = "", this.elQuickPasteDrawer.classList.add("hidden"), this._renderAll(), r.success(`Added ${t} students to Student List!`);
		}), this.elBtnReset10Dummies?.addEventListener("click", () => {
			this.engine.resetStudentsToDefault(), this.engine.setActiveStudent(this.engine.students[0]?.id), this._renderAll(), r.success("Reset Student List to 10 default records!");
		}), this.elHiddenRosterPhotoInput?.addEventListener("change", (e) => {
			let t = e.target.files?.[0];
			t && (this._compressPhoto(t, (e) => {
				this.editingStudentId && this.elEditStudentModal && !this.elEditStudentModal.classList.contains("hidden") ? (this.editingStudentTempPhoto = e, this._renderEditModalPhotoPreview(e), r.info("Photo ready — click Save Student Details to apply")) : this.activePhotoUploadStudentId && (this.engine.updateStudentPhoto(this.activePhotoUploadStudentId, e), this._renderAll(), r.success("Student photo updated!"));
			}), e.target.value = "");
		}), this.elBtnDownloadDefaultTemplate?.addEventListener("click", async () => {
			try {
				let e = await this.engine.generateTemplateXlsxBytes(), t = `DocMitra_Default_Template_${this.engine.academicYear || "2026-27"}.xlsx`;
				if ((await this._saveBinaryFileWithDialog(e.bytes, t, "xlsx", "Excel Workbook (*.xlsx)", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).cancelled) return;
				r.success(`Default Excel Template saved (${e.headers.length} columns incl. ${e.customColumnsCount} custom)!`);
			} catch (e) {
				console.error("[DocRegister] Default Excel template export failed:", e), r.error(`Failed to export Default Excel Template: ${e.message}`);
			}
		}), this.elBtnExportYearWiseExcel?.addEventListener("click", async () => {
			try {
				let e = await this.engine.exportRosterToXlsxBytes(), t = `DocMitra_Students_YearWise_${this.engine.academicYear || "2026-27"}.xlsx`;
				if ((await this._saveBinaryFileWithDialog(e.bytes, t, "xlsx", "Excel Workbook (*.xlsx)", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).cancelled) return;
				r.success(`Exported ${e.totalStudents} students across ${e.sheetNames.length} year sheet(s): ${e.sheetNames.join(", ")}`);
			} catch (e) {
				console.error("[DocRegister] Year-wise Excel export failed:", e), r.error(`Failed to export Excel data: ${e.message}`);
			}
		}), this.elBtnTriggerRosterCsvImport?.addEventListener("click", () => this.elFileInputRosterCsv?.click()), this.elFileInputRosterCsv?.addEventListener("change", async (e) => {
			let t = e.target.files?.[0];
			if (t) {
				try {
					let n = /\.xlsx?$/i.test(t.name), i = [], a = 1;
					if (n) {
						let e = await t.arrayBuffer(), n = await this.engine.parseXlsxData(e);
						i = n.students || [], a = n.sheetNames?.length || 1;
					} else {
						let e = await t.text();
						i = this.engine.parseCsvData(e);
					}
					if (i.length === 0) {
						r.error("No valid student rows found in the selected Excel / CSV file."), e.target.value = "";
						return;
					}
					let o = this.engine.importStudentsDetailed(i);
					this._renderAll();
					let s = n ? ` across ${a} sheet(s)` : "";
					r.success(`Excel/CSV Import complete${s}: ${o.addedCount} added, ${o.updatedCount} updated.`);
				} catch (e) {
					console.error("[DocRegister] Excel/CSV import failed:", e), r.error(`Failed to import file: ${e.message}`);
				}
				e.target.value = "";
			}
		}), this.elBtnCloseEditStudentModalTop?.addEventListener("click", () => this._closeEditStudentModal()), this.elBtnCancelEditStudent?.addEventListener("click", () => this._closeEditStudentModal()), this.elBtnSaveEditStudent?.addEventListener("click", () => this._saveEditStudentModal()), this.elBtnEditStudentUploadPhoto?.addEventListener("click", () => this.elHiddenRosterPhotoInput?.click()), this.elBtnEditStudentClearPhoto?.addEventListener("click", () => {
			this.editingStudentTempPhoto = "", this._renderEditModalPhotoPreview("");
		}), this.elMasterPresetSelect?.addEventListener("change", (e) => {
			this.masterEditPresetName = e.target.value, this.editingMasterDocIdx = null, this._renderMasterDocList();
		}), this.elBtnMasterSetDefaultPreset?.addEventListener("click", () => {
			let e = this.masterEditPresetName || this.engine.activePreset;
			this.engine.setDefaultPreset(e) && (this._renderPresetsDropdown(), this._renderMasterDocList(), r.success(`Set "${e}" as Default Template for new students!`));
		}), this.elBtnMasterNewPreset?.addEventListener("click", () => {
			this._openSavePresetModal("");
		}), this.elBtnMasterSaveCurrentTable?.addEventListener("click", () => {
			let e = this.masterEditPresetName || this.engine.activePreset, t = this.engine.getActiveStudent(), n = (t ? this.engine.getOrCreateStudentReceipt(t.id, this.engine.activePreset) : null)?.documents || [];
			this.engine.saveTableAsPreset(e, n, !1), this._renderAll(), r.success(`Saved active table (${n.length} docs) into preset "${e}"!`);
		}), this.elBtnMasterDeletePreset?.addEventListener("click", () => {
			if (Object.keys(this.engine.presets || {}).length <= 1) {
				r.warning("Cannot delete the last remaining preset.");
				return;
			}
			let e = this.masterEditPresetName || this.engine.activePreset;
			this.engine.deletePreset(e) && (this.masterEditPresetName = this.engine.activePreset, this._renderAll(), r.info(`Deleted preset "${e}"`));
		}), this.elBtnAddMasterDoc?.addEventListener("click", () => this._handleAddMasterDoc()), this.elMasterNewDocInput?.addEventListener("keydown", (e) => {
			e.key === "Enter" && (e.preventDefault(), this._handleAddMasterDoc());
		}), this.elMasterCollegeNameInput?.addEventListener("input", (e) => {
			this.engine.saveSettings({ collegeName: e.target.value }), this._renderHeaderLinesRepeater(), this._renderLiveReceiptPreview();
		}), this.elChkShowBatchLine?.addEventListener("change", (e) => {
			this.engine.saveSettings({ showBatchLine: e.target.checked }), this._renderLiveReceiptPreview();
		}), this.elMasterBatchYearInput?.addEventListener("input", (e) => {
			this.engine.setAcademicYear(e.target.value), this.elInputAcademicYear && (this.elInputAcademicYear.value = e.target.value), this._renderLiveReceiptPreview();
		}), this.elBtnMasterUploadLogo?.addEventListener("click", () => this.elHiddenLogoInput?.click()), this.elHiddenLogoInput?.addEventListener("change", (e) => {
			let t = e.target.files?.[0];
			t && (this._compressPhoto(t, (e) => {
				this.engine.saveSettings({ logoDataUrl: e }), this._renderLogoPreviews(), this._renderLiveReceiptPreview(), r.success("College logo uploaded!");
			}), e.target.value = "");
		}), this.elBtnMasterRemoveLogo?.addEventListener("click", () => {
			this.engine.saveSettings({ logoDataUrl: "" }), this._renderLogoPreviews(), this._renderLiveReceiptPreview(), r.info("College logo removed");
		}), this.badgeShapeBtns.forEach((e) => {
			e.addEventListener("click", () => {
				let t = e.id.replace("badgeShape", "").toLowerCase();
				this.engine.saveSettings({ badgeShape: t }), this._renderHeaderAndFooterTab(), this._renderLiveReceiptPreview();
			});
		}), this.elMasterBadgeLabel?.addEventListener("input", (e) => {
			this.engine.saveSettings({ badgeLabel: e.target.value.trim().toUpperCase() }), this._renderLiveReceiptPreview();
		}), this.elBtnMasterAddHeaderLine?.addEventListener("click", () => {
			let e = [...this.engine.settings.headerLines || []];
			e.push({
				id: String(Date.now()),
				text: "NEW HEADER SUB-TITLE",
				size: 13,
				bold: !1,
				color: "#334155",
				enabled: !0
			}), this.engine.saveSettings({ headerLines: e }), this._renderHeaderLinesRepeater(), this._renderLiveReceiptPreview();
		}), this.elBtnAddFieldToReceipt?.addEventListener("click", () => {
			let e = this.elSelectAddFieldToReceipt?.value;
			e ? (this.engine.toggleReceiptField(e, !0), this._renderReceiptFieldToggles(), this._renderLiveReceiptPreview(), r.success("Added field to Receipt & Mail-Merge Canvas!")) : r.info("All available fields are already active or add a Custom Column in Student List first");
		});
		let e = () => {
			let e = this.engine.settings, t = {
				clerk: {
					...e.signatures.clerk,
					enabled: this.chkFooterClerkEnabled?.checked ?? !0,
					title: this.inputFooterClerkTitle?.value || "Dealing Clerk / Receiver",
					label: this.inputFooterClerkTitle?.value || "Dealing Clerk / Receiver",
					clerkName: this.inputFooterClerkName?.value || "VIJAY YADAV",
					subtitle: this.inputFooterClerkSubtitle?.value ?? ""
				},
				student: {
					...e.signatures.student,
					enabled: this.chkFooterStudentEnabled?.checked ?? !0,
					title: this.inputFooterStudentTitle?.value || "Candidate's Signature",
					label: this.inputFooterStudentTitle?.value || "Candidate's Signature",
					autoSyncName: this.chkFooterStudentAutoName?.checked ?? !0,
					subtitle: this.inputFooterStudentSubtitle?.value ?? ""
				},
				principal: {
					...e.signatures.principal,
					enabled: this.chkFooterPrincipalEnabled?.checked ?? !1,
					title: this.inputFooterPrincipalTitle?.value || "Principal / Competent Authority",
					label: this.inputFooterPrincipalTitle?.value || "Principal / Competent Authority",
					subtitle: this.inputFooterPrincipalSubtitle?.value ?? ""
				}
			}, n = {
				enabled: this.chkFooterDateEnabled?.checked ?? !0,
				label: this.inputFooterDateLabel?.value || "DATE OF ADMISSION :"
			};
			this.engine.saveSettings({
				signatures: t,
				dateBlock: n
			}), this._renderLiveReceiptPreview();
		};
		[
			this.chkFooterClerkEnabled,
			this.inputFooterClerkTitle,
			this.inputFooterClerkName,
			this.inputFooterClerkSubtitle,
			this.chkFooterStudentEnabled,
			this.inputFooterStudentTitle,
			this.chkFooterStudentAutoName,
			this.inputFooterStudentSubtitle,
			this.chkFooterPrincipalEnabled,
			this.inputFooterPrincipalTitle,
			this.inputFooterPrincipalSubtitle,
			this.chkFooterDateEnabled,
			this.inputFooterDateLabel
		].forEach((t) => {
			if (!t) return;
			let n = t.type === "checkbox" ? "change" : "input";
			t.addEventListener(n, e);
		}), this.elBtnModalUnlockDesigner?.addEventListener("click", () => {
			this._closeMasterSettingsModal(), this._setCanvasUnlockedState(!0);
		}), this.elBtnModalSaveMasterTpl?.addEventListener("click", () => this._handleSaveMasterTemplate()), this.elBtnCanvasSaveMaster?.addEventListener("click", () => this._handleSaveMasterTemplate()), this.elBtnModalResetCanvas?.addEventListener("click", () => {
			this.engine.resetCanvasLayout(), this._renderDesignerTab(), this._renderLiveReceiptPreview(), r.info("Reset layout to Deomogra Classic Flow");
		}), this.elBtnCanvasResetLayout?.addEventListener("click", () => {
			this.engine.resetCanvasLayout(), this._renderCanvasToolbarState(), this._renderLiveReceiptPreview(), r.info("Layout positions reset to default");
		}), this.elMasterTemplateSelect?.addEventListener("change", (e) => {
			let t = e.target.value;
			this.engine.applyMasterTemplatePreset(t), this._renderAll(), r.success(`Applied template: ${t}`);
		}), this.elElFontSize?.addEventListener("input", (e) => {
			this.selectedCanvasElementId && (this.engine.updateCanvasElement(this.selectedCanvasElementId, { fontSize: parseFloat(e.target.value) || 11 }), this._renderLiveReceiptPreview());
		}), this.elElColor?.addEventListener("input", (e) => {
			this.selectedCanvasElementId && (this.engine.updateCanvasElement(this.selectedCanvasElementId, { color: e.target.value }), this._renderLiveReceiptPreview());
		}), this.elElBtnBold?.addEventListener("click", () => {
			if (!this.selectedCanvasElementId) return;
			let e = this.engine.settings.canvasTemplate?.elements?.[this.selectedCanvasElementId];
			this.engine.updateCanvasElement(this.selectedCanvasElementId, { bold: !e?.bold }), this._renderCanvasToolbarState(), this._renderLiveReceiptPreview();
		}), this.elElBtnItalic?.addEventListener("click", () => {
			if (!this.selectedCanvasElementId) return;
			let e = this.engine.settings.canvasTemplate?.elements?.[this.selectedCanvasElementId];
			this.engine.updateCanvasElement(this.selectedCanvasElementId, { italic: !e?.italic }), this._renderCanvasToolbarState(), this._renderLiveReceiptPreview();
		}), this.elAlignBtns.forEach((e) => {
			e.addEventListener("click", () => {
				this.selectedCanvasElementId && (this.engine.updateCanvasElement(this.selectedCanvasElementId, { align: e.dataset.align }), this._renderCanvasToolbarState(), this._renderLiveReceiptPreview());
			});
		}), this.elElWidthMm?.addEventListener("input", (e) => {
			if (!this.selectedCanvasElementId) return;
			let t = Math.max(10, Math.min(200, parseFloat(e.target.value) || 60));
			this.engine.updateCanvasElement(this.selectedCanvasElementId, { wMm: t }), this._renderLiveReceiptPreview();
		}), this.elBtnCanvasFit1Page?.addEventListener("click", () => this._handleFit1Page()), this.elBtnModalFit1Page?.addEventListener("click", () => this._handleFit1Page()), Object.entries(this.labelInputs).forEach(([e, t]) => {
			t?.addEventListener("input", (t) => {
				let n = {
					...this.engine.settings.labels || {},
					[e]: t.target.value
				};
				e === "studentName" && (n.name = t.target.value), this.engine.saveSettings({ labels: n }), this._renderLiveReceiptPreview();
			});
		}), this.chkShowUnderline?.addEventListener("change", (e) => {
			this.engine.saveSettings({ showUnderline: e.target.checked }), this._renderLiveReceiptPreview();
		}), this.underlineRadios.forEach((e) => {
			e.addEventListener("change", () => {
				e.checked && (this.engine.saveSettings({ underlineStyle: e.value }), this._renderLiveReceiptPreview());
			});
		}), this.elPhotoPositionSelect?.addEventListener("change", (e) => {
			let t = e.target.value, n = {
				...this.engine.settings.visibleReceiptFields || {},
				photo: t !== "none"
			};
			this.engine.saveSettings({
				photoPosition: t,
				showPhoto: t !== "none",
				visibleReceiptFields: n
			}), this._renderReceiptFieldToggles(), this._renderLiveReceiptPreview();
		}), this.modalTableStyleRadios.forEach((e) => {
			e.addEventListener("change", () => {
				if (e.checked) {
					let t = e.value;
					this.engine.saveSettings({ tableStyle: t }), this._renderDesignerTab(), this._renderLiveReceiptPreview();
				}
			});
		}), this.sliderRowHeightModal?.addEventListener("input", (e) => {
			let t = parseFloat(e.target.value);
			this.labelRowHeightModal.textContent = `${t.toFixed(1)} mm`, this.engine.saveSettings({ rowHeight: t }), this._applyTableStyleToSheet();
		}), this.sliderFontSizeModal?.addEventListener("input", (e) => {
			let t = parseFloat(e.target.value);
			this.labelFontSizeModal.textContent = `${t.toFixed(1)} px`, this.engine.saveSettings({ tableFontSize: t }), this._applyTableStyleToSheet();
		}), this.sliderSigGapModal?.addEventListener("input", (e) => {
			let t = parseInt(e.target.value, 10);
			this.labelSigGapModal.textContent = `${t} mm`, this.engine.saveSettings({ signatureGap: t }), this._applyTableStyleToSheet();
		}), this.sliderSideMarginModal?.addEventListener("input", (e) => {
			let t = parseInt(e.target.value, 10);
			this.labelSideMarginModal.textContent = `${t} mm`, this.engine.saveSettings({ tableSide: t }), this._applyTableStyleToSheet();
		}), this.elHiddenDatePickerInput?.addEventListener("change", (e) => {
			let t = e.target.value;
			if (t && this.activeDateEditIndex !== null) {
				let e = this.engine.getActiveStudent();
				e && (this.engine.updateDocumentDate(e.id, this.engine.activePreset, this.activeDateEditIndex, t), this._renderLiveReceiptPreview(), r.success(`Submission date updated: ${md(t)}`));
			}
			this.activeDateEditIndex = null;
		}), this.elBtnSaveDraft?.addEventListener("click", () => {
			let e = this.engine.getActiveStudent();
			if (!e) return;
			let t = this.engine.getOrCreateStudentReceipt(e.id, this.engine.activePreset);
			this.engine.saveStudentReceipt(e.id, this.engine.activePreset, t.documents, !1, !0), this._updateFooterTelemetry(), this._renderLeftSidebar(), r.success("Draft saved locally!");
		}), this.elBtnBackupMenuToggle?.addEventListener("click", (e) => {
			e.stopPropagation(), this.elBackupFloatingMenu?.classList.toggle("hidden");
		}), this.elBtnExportBackupJson?.addEventListener("click", async () => {
			let e = this.engine.exportDatabaseToJson(), t = new TextEncoder().encode(e), n = `DocMitra_Document_Register_Backup_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
			this.elBackupFloatingMenu?.classList.add("hidden"), (await this._saveBinaryFileWithDialog(t, n, "json", "JSON Backup (*.json)", "application/json")).cancelled || r.success("Exported complete JSON database backup!");
		}), this.elBtnImportBackupJson?.addEventListener("click", () => {
			this.elFileInputBackupJson?.click(), this.elBackupFloatingMenu?.classList.add("hidden");
		}), this.elFileInputBackupJson?.addEventListener("change", (e) => {
			let t = e.target.files?.[0];
			if (!t) return;
			let n = new FileReader();
			n.onload = (e) => {
				let t = this.engine.importDatabaseFromJson(e.target.result);
				t.success ? (this._renderAll(), r.success("Database backup restored successfully!")) : r.error(`Restore failed: ${t.error}`);
			}, n.readAsText(t), e.target.value = "";
		}), this.elBtnSaveAndPrint?.addEventListener("click", () => this._executeSaveAndPrint()), this.elBtnPrintSelected?.addEventListener("click", () => this._executeBatchPrintSelected()), this.elBtnClosePrintPreview?.addEventListener("click", () => this._closePrintPreviewModal()), this.elBtnTriggerSystemPrint?.addEventListener("click", () => this._triggerSystemPrint()), this.previewZoomBtns?.forEach((e) => {
			e.addEventListener("click", () => {
				let t = parseFloat(e.dataset.zoom || "0.82");
				this._setPrintPreviewZoom(t);
			});
		}), window.addEventListener("keydown", (e) => {
			if (e.key === "Escape") {
				if (this.elSavePresetModal && !this.elSavePresetModal.classList.contains("hidden")) {
					e.preventDefault(), this._closeSavePresetModal();
					return;
				}
				if (this.elDeleteReceiptModal && !this.elDeleteReceiptModal.classList.contains("hidden")) {
					e.preventDefault(), this._closeDeleteReceiptModal();
					return;
				}
				if (this.elPrintPreviewModal && !this.elPrintPreviewModal.classList.contains("hidden")) {
					e.preventDefault(), this._closePrintPreviewModal();
					return;
				}
			}
			if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
				let t = document.getElementById("view-document-register");
				if (!t || t.classList.contains("hidden") || t.offsetParent === null || [
					this.elMasterSettingsModal,
					this.elEditStudentModal,
					this.elPrintPreviewModal,
					this.elSavePresetModal,
					this.elDeleteReceiptModal
				].some((e) => e && !e.classList.contains("hidden"))) return;
				let n = document.activeElement;
				if (n && (n.matches("input, textarea, select") || n.isContentEditable)) return;
				e.preventDefault(), this._navigateStudent(e.key === "ArrowRight" ? 1 : -1);
			}
		}), typeof window < "u" && window.__TAURI__?.event?.listen && window.__TAURI__.event.listen("docmitra-close-print-preview", () => {
			this._closePrintPreviewModal();
		});
	}
	_selectStudent(e) {
		if (!e) return;
		this.engine.setActiveStudent(e);
		let t = this.engine.getLatestGeneratedReceiptForStudent(e, this.engine.activePreset);
		t && t.presetName && this.engine.presets[t.presetName] && this.engine.setActivePreset(t.presetName), this._renderAll();
	}
	_navigateStudent(e) {
		let t = this._getFilteredSidebarStudents();
		if (!t || t.length === 0) return;
		let n = this.engine.activeStudentId, r = t.findIndex((e) => e.id === n);
		if (r === -1) r = e > 0 ? 0 : t.length - 1;
		else {
			let n = r + e;
			if (n < 0 || n >= t.length) return;
			r = n;
		}
		let i = t[r];
		i && (this._selectStudent(i.id), (this.elSidebarStudentList?.querySelector(`.docreg-sidebar-row[data-id="${i.id}"]`))?.scrollIntoView({
			block: "nearest",
			behavior: "smooth"
		}));
	}
	_updateNavPositionControls(e = null) {
		let t = e || this._getFilteredSidebarStudents(), n = t.length, r = this.engine.activeStudentId, i = t.findIndex((e) => e.id === r);
		this.elNavPositionLabel && (this.elNavPositionLabel.textContent = n === 0 ? "0/0" : `${i === -1 ? "-" : i + 1}/${n}`), this.elBtnPrevStudent && (this.elBtnPrevStudent.disabled = n <= 1 || i <= 0), this.elBtnNextStudent && (this.elBtnNextStudent.disabled = n <= 1 || i !== -1 && i >= n - 1);
	}
	_openSavePresetModal(e = null) {
		let t = this.engine.getActiveStudent(), n = (t ? this.engine.getOrCreateStudentReceipt(t.id, this.engine.activePreset) : null)?.documents?.length || this.engine.presets[this.engine.activePreset]?.length || 0;
		this.elSavePresetDocCount && (this.elSavePresetDocCount.textContent = String(n)), this.elSavePresetNameInput && (this.elSavePresetNameInput.value = e === null ? "" : e), this.elChkSetAsDefaultTemplate && (this.elChkSetAsDefaultTemplate.checked = !1), this.elSavePresetModal?.classList.remove("hidden"), requestAnimationFrame(() => this.elSavePresetNameInput?.focus());
	}
	_closeSavePresetModal() {
		this.elSavePresetModal?.classList.add("hidden");
	}
	_confirmSavePreset() {
		let e = (this.elSavePresetNameInput?.value || "").trim();
		if (!e) {
			r.warning("Enter a Preset Name (e.g. ANM Document Student)"), this.elSavePresetNameInput?.focus();
			return;
		}
		let t = !!this.elChkSetAsDefaultTemplate?.checked, n = this.engine.getActiveStudent(), i = (n ? this.engine.getOrCreateStudentReceipt(n.id, this.engine.activePreset) : null)?.documents || this.engine.presets[this.engine.activePreset] || [], a = this.engine.saveTableAsPreset(e, i, t);
		a && (this.masterEditPresetName = a.presetName, this._closeSavePresetModal(), this._renderAll(), r.success(`Saved preset "${a.presetName}" (${a.docCount} docs)${t ? " & Set as Default Template ★" : ""}`));
	}
	_openDeleteReceiptModal() {
		let e = this.engine.getActiveStudent();
		if (!e) return;
		let t = this.engine.getStudentReceiptStatus(e.id, this.engine.activePreset);
		if (!t.isGenerated) {
			r.info("This student does not have a generated receipt yet.");
			return;
		}
		let n = t.lastSaved ? md(t.lastSaved.slice(0, 10)) : "Today", i = t.presetName || this.engine.activePreset;
		this.elDeleteReceiptMeta && (this.elDeleteReceiptMeta.textContent = `${e.name} • ${i} • Generated: ${n} (Rev #${t.revision || 0})`), this.elDeleteReceiptModal?.classList.remove("hidden");
	}
	_closeDeleteReceiptModal() {
		this.elDeleteReceiptModal?.classList.add("hidden");
	}
	_confirmDeleteReceipt() {
		let e = this.engine.getActiveStudent();
		if (!e) return;
		let t = this.engine.getStudentReceiptStatus(e.id, this.engine.activePreset).presetName || this.engine.activePreset;
		this.engine.deleteStudentReceipt(e.id, t), this._closeDeleteReceiptModal(), this._renderAll(), r.info(`Deleted generated receipt for ${e.name}. Checklist reset to empty.`);
	}
	_handleAddCustomColumn() {
		let e = this.elCustomColInput?.value.trim();
		if (!e) {
			r.warning("Enter a custom column name (e.g. Blood Group)");
			return;
		}
		let t = this.engine.addCustomColumn(e);
		this.elCustomColInput && (this.elCustomColInput.value = ""), this._renderAll(), r.success(`Added custom column "${t.label}" (synced with CSV & Mail-Merge)`);
	}
	_handleAddMasterDoc() {
		let e = this.elMasterNewDocInput?.value.trim();
		if (!e) return;
		let t = this.masterEditPresetName || this.engine.activePreset;
		this.engine.addDocumentToPreset(t, e), this.elMasterNewDocInput && (this.elMasterNewDocInput.value = ""), this._renderPresetsDropdown(), this._renderMasterDocList(), this._renderLiveReceiptPreview(), this._updateFooterTelemetry(), r.success(`Added "${e.toUpperCase()}" to ${t}`);
	}
	_handleFit1Page() {
		let e = this.engine.getActiveStudent(), t = this.engine.getOrCreateStudentReceipt(e?.id, this.engine.activePreset)?.documents?.length || 18, n = this.engine.calculate1PageFit(t);
		this.engine.saveSettings({
			rowHeight: n.rowHeight,
			tableFontSize: n.tableFontSize,
			signatureGap: n.signatureGap
		}), this._renderDesignerTab(), this._applyTableStyleToSheet(), this._renderLiveReceiptPreview(), r.success(`1-Page Fit applied! Rows: ${n.rowHeight}mm, Font: ${n.tableFontSize}px`);
	}
	_setCanvasUnlockedState(e) {
		this.engine.setCanvasUnlocked(e), this._renderCanvasToolbarState(), this._renderLiveReceiptPreview(), e ? r.info("Free-Style Layout Unlocked! Drag or click any element on A4 to style.") : r.info("Layout Designer Locked.");
	}
	_handleSaveMasterTemplate() {
		let e = this.engine.settings.canvasTemplate?.activeMasterTemplateName, t = !e || e === "Deomogra Classic Flow" ? "Custom Master Template" : e;
		this.engine.saveMasterTemplate(t), this._renderCanvasToolbarState(), this._renderDesignerTab(), this._renderLiveReceiptPreview(), r.success(`Saved & Applied Master Template "${t}" to all students!`);
	}
	_renderAll() {
		this._renderActiveStudentPill(), this._renderStudentDropdown(), this._renderLeftSidebar(), this._renderPresetsDropdown(), this._updateLayoutButtons(), this._renderCustomColumnsPills(), this._renderSpreadsheetRoster(), this._renderMasterDocList(), this._renderHeaderAndFooterTab(), this._renderDesignerTab(), this._renderCanvasToolbarState(), this._renderLiveReceiptPreview(), this._updateFooterTelemetry();
	}
	_getInitials(e) {
		let t = String(e || "S").trim().split(/\s+/).filter(Boolean);
		return t.length === 0 ? "ST" : t.length === 1 ? t[0].slice(0, 2).toUpperCase() : (t[0][0] + t[t.length - 1][0]).toUpperCase();
	}
	_getFilteredSidebarStudents() {
		let e = this.engine.students || [], t = (this.sidebarSearchQuery || "").trim().toLowerCase();
		return e.filter((e) => this.sidebarYearFilter !== "all" && (e.year || "1st Year") !== this.sidebarYearFilter ? !1 : !t || (e.name || "").toLowerCase().includes(t) || (e.rollNo || "").toLowerCase().includes(t) || (e.admissionNo || "").toLowerCase().includes(t));
	}
	_syncSelectionControls(e = null) {
		let t = this.engine.students || [], n = new Set(t.map((e) => e.id));
		for (let e of Array.from(this.selectedStudentIds)) n.has(e) || this.selectedStudentIds.delete(e);
		let r = e || this._getFilteredSidebarStudents(), i = r.filter((e) => this.selectedStudentIds.has(e.id)).length, a = this.selectedStudentIds.size;
		this.elChkSelectAllVisible && (this.elChkSelectAllVisible.checked = r.length > 0 && i === r.length, this.elChkSelectAllVisible.indeterminate = i > 0 && i < r.length), this.elSidebarSelectedCount && (this.elSidebarSelectedCount.textContent = String(a), this.elSidebarSelectedCount.classList.toggle("hidden", a === 0)), this.elBtnPrintSelected && (this.elBtnPrintSelected.classList.toggle("hidden", a === 0), this.elBtnPrintSelectedLabel && (this.elBtnPrintSelectedLabel.textContent = `Print Selected (${a})`));
	}
	_renderLeftSidebar() {
		let e = this.engine.students || [], t = this.engine.getActiveStudent()?.id || null;
		this.elSidebarTotalCount && (this.elSidebarTotalCount.textContent = String(e.length));
		let n = {
			all: e.length,
			"1st Year": 0,
			"2nd Year": 0,
			"3rd Year": 0
		};
		if (e.forEach((e) => {
			let t = e.year || "1st Year";
			n[t] !== void 0 && n[t]++;
		}), this.elSidebarYearFilters && this.elSidebarYearFilters.querySelectorAll(".docreg-year-pill").forEach((e) => {
			let t = e.dataset.year, r = e.querySelector(`[data-year-count="${t}"]`);
			r && (r.textContent = `(${n[t] ?? 0})`), e.className = t === this.sidebarYearFilter ? "docreg-year-pill active px-2 py-1 rounded-lg text-[10px] font-bold border border-primary bg-primary text-white flex items-center justify-between cursor-pointer transition-all" : "docreg-year-pill px-2 py-1 rounded-lg text-[10px] font-semibold border border-outline-variant/40 bg-surface-container-low text-on-surface-variant hover:bg-surface-container flex items-center justify-between cursor-pointer transition-all";
		}), !this.elSidebarStudentList) return;
		let r = this._getFilteredSidebarStudents();
		this._updateNavPositionControls(r), r.length === 0 ? (this.elSidebarStudentList.innerHTML = "\n        <div class=\"py-10 px-3 text-center text-secondary text-[11px] space-y-1.5\">\n          <span class=\"material-symbols-outlined text-[28px] opacity-40 block mx-auto\">person_search</span>\n          <p class=\"font-semibold\">No matching students</p>\n          <p class=\"text-[10px] opacity-75\">Try another search or Academic Year filter</p>\n        </div>\n      ", this._syncSelectionControls(r)) : (this.elSidebarStudentList.innerHTML = r.map((e) => {
			let n = e.id === t, r = this.selectedStudentIds.has(e.id), i = this.engine.getStudentReceiptStatus(e.id, this.engine.activePreset), a = "is-pending", o = "Not Generated";
			i.state === "done" ? (a = "is-done", o = `✓ Generated • ${i.submittedCount}/${i.totalCount}`) : i.state === "partial" && (a = "is-partial", o = `✓ Generated • ${i.submittedCount}/${i.totalCount}`);
			let s = e.photoDataUrl ? `<img src="${e.photoDataUrl}" alt="" class="w-8 h-8 rounded-lg object-cover border border-outline-variant/40 shrink-0">` : `<div class="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-primary dark:text-blue-300 font-bold text-[11px] flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800">${this._escapeHtml(this._getInitials(e.name))}</div>`, c = e.rollNo ? `${e.year || "1st Year"} • Roll: ${e.rollNo}` : `${e.year || "1st Year"} • Adm: ${e.admissionNo || "N/A"}`;
			return `
        <div class="docreg-sidebar-row ${n ? "is-active" : ""}" role="button" tabindex="0" data-id="${e.id}">
          <label class="docreg-checkbox-wrap shrink-0 flex items-center justify-center p-0.5 cursor-pointer" title="Select for batch printing">
            <input type="checkbox" class="docreg-student-checkbox w-3.5 h-3.5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer" data-id="${e.id}" ${r ? "checked" : ""}>
          </label>
          ${s}
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1">
              <span class="text-[11.5px] font-bold text-on-surface truncate">${this._escapeHtml(e.name || "UNNAMED")}</span>
            </div>
            <div class="flex items-center justify-between gap-1 mt-0.5">
              <span class="text-[10px] text-secondary font-mono-code truncate">${this._escapeHtml(c)}</span>
              <span class="docreg-status-pill ${a}">${this._escapeHtml(o)}</span>
            </div>
          </div>
        </div>
      `;
		}).join(""), this._syncSelectionControls(r));
	}
	_renderActiveStudentPill() {
		let e = this.engine.getActiveStudent();
		e ? (this.elActiveStudentName && (this.elActiveStudentName.textContent = e.name || "UNNAMED"), this.elActiveStudentBadge && (this.elActiveStudentBadge.textContent = e.category || "ST"), this.elActiveStudentMeta && (this.elActiveStudentMeta.textContent = `${e.year || "1st Year"} • Roll: ${e.rollNo || "N/A"}`), this.elStudentAvatarMini && (e.photoDataUrl ? this.elStudentAvatarMini.innerHTML = `<img src="${e.photoDataUrl}" class="w-full h-full object-cover">` : this.elStudentAvatarMini.innerHTML = "<span class=\"material-symbols-outlined text-[18px] text-amber-400\">person</span>")) : (this.elActiveStudentName && (this.elActiveStudentName.textContent = "No Student Selected"), this.elActiveStudentBadge && (this.elActiveStudentBadge.textContent = "EMPTY"), this.elActiveStudentMeta && (this.elActiveStudentMeta.textContent = "Add student to start"));
	}
	_renderStudentDropdown() {
		if (!this.elStudentDropdownSelect) return;
		let e = this.engine.students || [], t = this.engine.getActiveStudent();
		this.elStudentDropdownSelect.innerHTML = e.map((e, n) => {
			let r = t && e.id === t.id;
			return `<option value="${e.id}" ${r ? "selected" : ""}>${n + 1}. ${e.name} (${e.admissionNo || "No ID"})</option>`;
		}).join("");
	}
	_renderPresetsDropdown() {
		let e = this.engine.presets || {}, t = this.engine.activePreset, n = this.engine.getDefaultPresetName();
		this.elCurrentPresetLabel && (this.elCurrentPresetLabel.textContent = t), this.elCurrentPresetDefaultStar && this.elCurrentPresetDefaultStar.classList.toggle("hidden", t !== n), this.elPresetMenuItems && (this.elPresetMenuItems.innerHTML = Object.keys(e).map((r) => {
			let i = r === t, a = r === n, o = this._escapeHtml(r);
			return `
          <div class="docreg-preset-row flex items-center justify-between px-2.5 py-1.5 hover:bg-surface-container ${i ? "bg-primary/10" : ""}">
            <button type="button" class="docreg-preset-item flex-1 min-w-0 text-left flex items-center justify-between gap-2 text-[11px] font-bold ${i ? "text-primary" : "text-on-surface"} cursor-pointer" data-preset="${o}">
              <span class="truncate">${o}</span>
              <span class="text-[10px] font-mono-code text-secondary shrink-0">(${e[r]?.length || 0})</span>
            </button>
            <button type="button" class="docreg-preset-star-btn ml-1.5 px-1.5 py-0.5 rounded text-[12px] cursor-pointer shrink-0 ${a ? "text-amber-500 bg-amber-500/15 font-extrabold" : "text-slate-400 hover:text-amber-500"}" data-preset="${o}" title="${a ? "Active Default Template for new students" : "Set as Default Template"}">
              ${a ? "★" : "☆"}
            </button>
          </div>
        `;
		}).join(""), this.elPresetMenuItems.querySelectorAll(".docreg-preset-item").forEach((e) => {
			e.addEventListener("click", () => {
				let t = e.dataset.preset;
				this.engine.setActivePreset(t), this.masterEditPresetName = t, this.elPresetFloatingMenu?.classList.add("hidden"), this._renderAll(), r.info(`Switched document list to preset: ${t} (student details preserved)`);
			});
		}), this.elPresetMenuItems.querySelectorAll(".docreg-preset-star-btn").forEach((e) => {
			e.addEventListener("click", (t) => {
				t.stopPropagation();
				let n = e.dataset.preset;
				this.engine.setDefaultPreset(n) && (this._renderPresetsDropdown(), this._renderMasterDocList(), r.success(`"${n}" set as Default Template ★`));
			});
		}));
	}
	_updateLayoutButtons() {
		let e = this.engine.settings.layoutMode === "dual";
		this.elBtnLayoutSingle && this.elBtnLayoutDual && (this.elBtnLayoutDual.className = e ? "px-2 py-0.5 rounded bg-primary text-white cursor-pointer shadow-xs" : "px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer", this.elBtnLayoutSingle.className = e ? "px-2 py-0.5 rounded text-secondary hover:text-on-surface cursor-pointer" : "px-2 py-0.5 rounded bg-primary text-white cursor-pointer shadow-xs");
	}
	_renderCustomColumnsPills() {
		if (!this.elCustomColsPills) return;
		let e = this.engine.settings.customColumns || [];
		e.length === 0 ? this.elCustomColsPills.innerHTML = "<span class=\"text-[10px] text-secondary italic\">No custom columns added yet. Add e.g. \"Mother Name\", \"Blood Group\", or \"Mobile No.\"</span>" : (this.elCustomColsPills.innerHTML = e.map((e) => `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-[11px] font-bold">
        <span>${this._escapeHtml(e.label)}</span>
        <button type="button" class="btn-delete-custom-col text-rose-600 hover:text-rose-800 font-bold cursor-pointer" data-id="${e.id}" title="Delete Custom Column">✕</button>
      </span>
    `).join(""), this.elCustomColsPills.querySelectorAll(".btn-delete-custom-col").forEach((e) => {
			e.addEventListener("click", () => {
				this.engine.deleteCustomColumn(e.dataset.id), this._renderAll(), r.info("Custom column deleted");
			});
		}));
	}
	_renderSpreadsheetRoster() {
		if (!this.elSpreadsheetTableHead || !this.elSpreadsheetTableBody) return;
		let e = this.engine.students || [], t = this.engine.settings.customColumns || [], n = this.engine.getActiveStudent();
		this.elMasterRosterCountBadge && (this.elMasterRosterCountBadge.textContent = String(e.length)), this.elSpreadsheetTableHead.innerHTML = `
      <tr>
        <th class="py-2.5 px-2 text-center w-10">Sr.</th>
        <th class="py-2.5 px-2 text-center w-14">Photo</th>
        <th class="py-2.5 px-2 min-w-[200px]">Student Full Name</th>
        <th class="py-2.5 px-2 min-w-[100px]">Year</th>
        <th class="py-2.5 px-2 min-w-[140px]">Admission / Form No</th>
        <th class="py-2.5 px-2 min-w-[85px]">Roll / PRN</th>
        <th class="py-2.5 px-2 min-w-[120px]">Course</th>
        <th class="py-2.5 px-2 min-w-[140px]">Aadhaar Card No</th>
        <th class="py-2.5 px-2 min-w-[125px]">DOB</th>
        <th class="py-2.5 px-2 min-w-[95px]">Category</th>
        ${t.map((e) => `<th class="py-2.5 px-2 min-w-[130px] text-primary">${this._escapeHtml(e.label)}</th>`).join("")}
        <th class="py-2.5 px-2 text-center min-w-[115px]">Actions</th>
      </tr>
    `, e.length === 0 ? this.elSpreadsheetTableBody.innerHTML = `
        <tr>
          <td colspan="${11 + t.length}" class="py-8 text-center text-slate-400">
            No students found in Student List. Click <strong>+ Add Student</strong> or <strong>Reset 10 Dummies</strong>.
          </td>
        </tr>
      ` : (this.elSpreadsheetTableBody.innerHTML = e.map((e, r) => {
			let i = n && e.id === n.id, a = e.photoDataUrl ? `<div class="relative group w-9 h-9 mx-auto">
             <img src="${e.photoDataUrl}" class="w-9 h-9 rounded-md object-cover border border-slate-300 shadow-2xs">
             <button type="button" class="btn-clear-roster-photo absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white rounded-full text-[9px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" data-id="${e.id}" title="Remove Photo">✕</button>
           </div>` : `<button type="button" class="btn-pick-roster-photo px-1.5 py-1 bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 rounded text-[10px] font-bold text-secondary flex items-center justify-center gap-0.5 mx-auto cursor-pointer" data-id="${e.id}" title="Upload Passport Photo">
             <span class="material-symbols-outlined text-[13px]">add_a_photo</span>
           </button>`, o = t.map((t) => {
				let n = e.customFields?.[t.key] || "";
				return `
          <td class="py-2 px-2">
            <input class="cell-custom-grid-input text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${e.id}" data-custom-key="${t.key}" value="${this._escapeHtml(n)}" placeholder="—">
          </td>
        `;
			}).join("");
			return `
        <tr class="roster-grid-row ${i ? "bg-blue-50/70 dark:bg-blue-950/40 font-semibold" : "hover:bg-surface-container-low"} transition-colors" data-id="${e.id}">
          <td class="py-2 px-2 text-center font-mono-code text-secondary text-[11px]">${r + 1}</td>
          <td class="py-2 px-1 text-center">${a}</td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-bold text-on-surface uppercase w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${e.id}" data-field="name" value="${this._escapeHtml(e.name)}">
          </td>
          <td class="py-2 px-2">
            <select class="cell-grid-select text-[11px] font-bold bg-transparent border border-outline-variant/30 rounded px-1 py-0.5 w-full" data-id="${e.id}" data-field="year">
              <option value="1st Year" ${(e.year || "1st Year") === "1st Year" ? "selected" : ""}>1st Year</option>
              <option value="2nd Year" ${e.year === "2nd Year" ? "selected" : ""}>2nd Year</option>
              <option value="3rd Year" ${e.year === "3rd Year" ? "selected" : ""}>3rd Year</option>
            </select>
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-mono-code text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${e.id}" data-field="admissionNo" value="${this._escapeHtml(e.admissionNo || "")}">
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-mono-code text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${e.id}" data-field="rollNo" value="${this._escapeHtml(e.rollNo || "")}">
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${e.id}" data-field="course" value="${this._escapeHtml(e.course || "GNM Nursing")}">
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-mono-code text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${e.id}" data-field="aadhaarNo" value="${this._escapeHtml(e.aadhaarNo || "")}">
          </td>
          <td class="py-2 px-2">
            <input class="cell-grid-input font-mono-code text-[11px] w-full bg-transparent border-b border-transparent focus:border-primary outline-none" data-id="${e.id}" data-field="dob" value="${this._escapeHtml(e.dob || "")}">
          </td>
          <td class="py-2 px-2">
            <select class="cell-grid-select text-[11px] font-bold bg-transparent border border-outline-variant/30 rounded px-1 py-0.5 w-full" data-id="${e.id}" data-field="category">
              <option value="OPEN" ${e.category === "OPEN" ? "selected" : ""}>OPEN</option>
              <option value="OBC" ${e.category === "OBC" ? "selected" : ""}>OBC</option>
              <option value="SC" ${e.category === "SC" ? "selected" : ""}>SC</option>
              <option value="ST" ${e.category === "ST" ? "selected" : ""}>ST</option>
              <option value="NT / VJ" ${e.category === "NT / VJ" ? "selected" : ""}>NT / VJ</option>
              <option value="EWS" ${e.category === "EWS" ? "selected" : ""}>EWS</option>
            </select>
          </td>
          ${o}
          <td class="py-2 px-2 text-center">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="btn-edit-roster-student p-1 text-amber-600 hover:bg-amber-100 rounded cursor-pointer" data-id="${e.id}" title="Edit Student Details">
                <span class="material-symbols-outlined text-[15px]">edit</span>
              </button>
              <button type="button" class="btn-select-roster-student p-1 text-blue-600 hover:bg-blue-100 rounded cursor-pointer" data-id="${e.id}" title="Load Receipt">
                <span class="material-symbols-outlined text-[15px]">check_circle</span>
              </button>
              <button type="button" class="btn-del-roster-student p-1 text-rose-600 hover:bg-rose-100 rounded cursor-pointer" data-id="${e.id}" title="Delete student">
                <span class="material-symbols-outlined text-[15px]">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `;
		}).join(""), this._bindSpreadsheetEvents());
	}
	_bindSpreadsheetEvents() {
		this.elSpreadsheetTableBody.querySelectorAll(".cell-grid-input").forEach((e) => {
			e.addEventListener("change", () => {
				let t = e.dataset.id, n = e.dataset.field, r = e.value.trim();
				this.engine.updateStudent(t, { [n]: n === "name" ? r.toUpperCase() : r }), this._renderActiveStudentPill(), this._renderLeftSidebar(), this._renderLiveReceiptPreview();
			});
		}), this.elSpreadsheetTableBody.querySelectorAll(".cell-custom-grid-input").forEach((e) => {
			e.addEventListener("change", () => {
				let t = e.dataset.id, n = e.dataset.customKey, r = e.value.trim();
				this.engine.updateStudent(t, { customFields: { [n]: r } }), this._renderLiveReceiptPreview();
			});
		}), this.elSpreadsheetTableBody.querySelectorAll(".cell-grid-select").forEach((e) => {
			e.addEventListener("change", () => {
				let t = e.dataset.id, n = e.dataset.field || "category";
				this.engine.updateStudent(t, { [n]: e.value }), this._renderActiveStudentPill(), this._renderLeftSidebar(), this._renderLiveReceiptPreview();
			});
		}), this.elSpreadsheetTableBody.querySelectorAll(".btn-pick-roster-photo").forEach((e) => {
			e.addEventListener("click", () => {
				this.activePhotoUploadStudentId = e.dataset.id, this.elHiddenRosterPhotoInput?.click();
			});
		}), this.elSpreadsheetTableBody.querySelectorAll(".btn-clear-roster-photo").forEach((e) => {
			e.addEventListener("click", (t) => {
				t.stopPropagation(), this.engine.updateStudentPhoto(e.dataset.id, ""), this._renderAll(), r.info("Student photo cleared");
			});
		}), this.elSpreadsheetTableBody.querySelectorAll(".btn-edit-roster-student").forEach((e) => {
			e.addEventListener("click", () => {
				this._openEditStudentModal(e.dataset.id);
			});
		}), this.elSpreadsheetTableBody.querySelectorAll(".btn-select-roster-student").forEach((e) => {
			e.addEventListener("click", () => {
				this.engine.setActiveStudent(e.dataset.id), this._renderAll(), r.info(`Selected: ${this.engine.getActiveStudent()?.name}`);
			});
		}), this.elSpreadsheetTableBody.querySelectorAll(".btn-del-roster-student").forEach((e) => {
			e.addEventListener("click", () => {
				this.engine.deleteStudent(e.dataset.id), this._renderAll(), r.info("Student removed from Student List");
			});
		});
	}
	_openEditStudentModal(e) {
		let t = this.engine.students.find((t) => t.id === e);
		if (!t || !this.elEditStudentModal) return;
		this.editingStudentId = e, this.editingStudentTempPhoto = t.photoDataUrl || "", this._renderEditModalPhotoPreview(this.editingStudentTempPhoto), this.elEditStudentInputName && (this.elEditStudentInputName.value = t.name || ""), this.elEditStudentInputYear && (this.elEditStudentInputYear.value = t.year || "1st Year"), this.elEditStudentInputCategory && (this.elEditStudentInputCategory.value = t.category || "OPEN"), this.elEditStudentInputAdmNo && (this.elEditStudentInputAdmNo.value = t.admissionNo || ""), this.elEditStudentInputRollNo && (this.elEditStudentInputRollNo.value = t.rollNo || ""), this.elEditStudentInputCourse && (this.elEditStudentInputCourse.value = t.course || "GNM Nursing"), this.elEditStudentInputAadhaar && (this.elEditStudentInputAadhaar.value = t.aadhaarNo || ""), this.elEditStudentInputDob && (this.elEditStudentInputDob.value = t.dob || ""), this.elEditStudentInputMobile && (this.elEditStudentInputMobile.value = t.mobile || "");
		let n = this.engine.settings.customColumns || [];
		this.elEditStudentCustomFieldsSection && this.elEditStudentCustomFieldsContainer && (n.length > 0 ? (this.elEditStudentCustomFieldsSection.classList.remove("hidden"), this.elEditStudentCustomFieldsContainer.innerHTML = n.map((e) => {
			let n = t.customFields?.[e.key] || "";
			return `
            <div>
              <label class="block text-[11px] font-bold text-secondary mb-0.5">${this._escapeHtml(e.label)}</label>
              <input type="text" class="edit-student-custom-input w-full px-3 py-1.5 font-semibold rounded-lg bg-surface border border-outline-variant/50" data-custom-key="${e.key}" value="${this._escapeHtml(n)}">
            </div>
          `;
		}).join("")) : (this.elEditStudentCustomFieldsSection.classList.add("hidden"), this.elEditStudentCustomFieldsContainer.innerHTML = "")), this.elEditStudentModal.classList.remove("hidden"), this.elEditStudentInputName?.focus();
	}
	_renderEditModalPhotoPreview(e) {
		this.elEditStudentPhotoPreview && (e ? this.elEditStudentPhotoPreview.innerHTML = `<img src="${e}" class="w-full h-full object-cover">` : this.elEditStudentPhotoPreview.innerHTML = "PHOTO");
	}
	_closeEditStudentModal() {
		this.editingStudentId = null, this.elEditStudentModal?.classList.add("hidden");
	}
	_saveEditStudentModal() {
		if (!this.editingStudentId) return;
		let e = {};
		this.elEditStudentCustomFieldsContainer?.querySelectorAll(".edit-student-custom-input").forEach((t) => {
			e[t.dataset.customKey] = t.value.trim();
		}), this.engine.updateStudent(this.editingStudentId, {
			name: (this.elEditStudentInputName?.value || "").trim().toUpperCase(),
			year: this.elEditStudentInputYear?.value || "1st Year",
			category: this.elEditStudentInputCategory?.value || "OPEN",
			admissionNo: (this.elEditStudentInputAdmNo?.value || "").trim(),
			rollNo: (this.elEditStudentInputRollNo?.value || "").trim(),
			course: (this.elEditStudentInputCourse?.value || "").trim(),
			aadhaarNo: (this.elEditStudentInputAadhaar?.value || "").trim(),
			dob: (this.elEditStudentInputDob?.value || "").trim(),
			mobile: (this.elEditStudentInputMobile?.value || "").trim(),
			photoDataUrl: this.editingStudentTempPhoto || "",
			customFields: e
		}), this._closeEditStudentModal(), this._renderAll(), r.success("Student details saved successfully!");
	}
	_renderMasterDocList() {
		if (!this.elMasterDocListTableBody) return;
		let e = this.engine.presets || {}, t = Object.keys(e);
		this.masterEditPresetName && e[this.masterEditPresetName] || (this.masterEditPresetName = this.engine.activePreset);
		let n = this.masterEditPresetName, i = this.engine.getDefaultPresetName();
		if (this.elMasterPresetSelect && (this.elMasterPresetSelect.innerHTML = t.map((t) => {
			let r = t === i;
			return `<option value="${this._escapeHtml(t)}" ${t === n ? "selected" : ""}>${this._escapeHtml(t)}${r ? " ★ Default" : ""} (${e[t]?.length || 0})</option>`;
		}).join("")), this.elBtnMasterSetDefaultPreset) {
			let e = n === i;
			this.elBtnMasterSetDefaultPreset.className = e ? "px-2.5 py-1 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold cursor-pointer flex items-center gap-1" : "px-2.5 py-1 rounded-lg border border-outline-variant/50 bg-surface-container text-secondary hover:text-amber-600 text-[11px] font-bold cursor-pointer flex items-center gap-1", this.elBtnMasterSetDefaultPreset.innerHTML = e ? "<span>★ Default Active</span>" : "<span>☆ Set Default</span>";
		}
		let a = e[n] || [];
		if (a.length === 0) {
			this.elMasterDocListTableBody.innerHTML = `
        <tr>
          <td colspan="4" class="py-8 text-center text-secondary text-[12px]">No documents in "${this._escapeHtml(n)}" yet. Add documents above!</td>
        </tr>
      `;
			return;
		}
		if (this.elMasterDocListTableBody.innerHTML = a.map((e, t) => {
			let n = this.editingMasterDocIdx === t ? `<div class="flex items-center gap-1.5">
             <input id="docregMasterInlineEditInput_${t}" class="master-doc-inline-edit-input flex-1 px-2 py-1 font-bold text-on-surface bg-amber-50/70 dark:bg-slate-800 border border-primary rounded outline-none" data-idx="${t}" value="${this._escapeHtml(e)}">
             <button type="button" class="btn-master-save-doc px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold cursor-pointer" data-idx="${t}" title="Save">✓</button>
             <button type="button" class="btn-master-cancel-doc px-2 py-1 bg-surface-container text-secondary rounded text-[11px] font-bold cursor-pointer" data-idx="${t}" title="Cancel">×</button>
           </div>` : `<span class="font-bold text-on-surface">${this._escapeHtml(e)}</span>`;
			return `
        <tr class="hover:bg-surface-container-low" data-idx="${t}">
          <td class="py-2 px-3 text-center font-mono-code text-[11px] text-secondary">${t + 1}</td>
          <td class="py-2 px-3">${n}</td>
          <td class="py-2 px-3 text-center">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="btn-master-move-up p-1 hover:bg-surface-container rounded text-secondary ${t === 0 ? "opacity-30 pointer-events-none" : "cursor-pointer"}" data-idx="${t}" title="Move Up">▲</button>
              <button type="button" class="btn-master-move-down p-1 hover:bg-surface-container rounded text-secondary ${t === a.length - 1 ? "opacity-30 pointer-events-none" : "cursor-pointer"}" data-idx="${t}" title="Move Down">▼</button>
            </div>
          </td>
          <td class="py-2 px-3 text-center">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="btn-master-edit-doc p-1 text-amber-600 hover:bg-amber-50 rounded cursor-pointer" data-idx="${t}" title="Edit Document Title">
                <span class="material-symbols-outlined text-[16px]">edit</span>
              </button>
              <button type="button" class="btn-master-del-doc p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer" data-idx="${t}" title="Delete document">
                <span class="material-symbols-outlined text-[16px]">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `;
		}).join(""), this.editingMasterDocIdx !== null) {
			let e = this.elMasterDocListTableBody.querySelector(`#docregMasterInlineEditInput_${this.editingMasterDocIdx}`);
			e && (e.focus(), e.select());
		}
		let o = (e) => {
			let t = this.elMasterDocListTableBody.querySelector(`#docregMasterInlineEditInput_${e}`);
			t && t.value.trim() && (this.engine.updateDocumentInPreset(n, e, t.value.trim()), r.success(`Updated document: ${t.value.trim().toUpperCase()}`)), this.editingMasterDocIdx = null, this._renderPresetsDropdown(), this._renderMasterDocList(), this._renderLiveReceiptPreview();
		};
		this.elMasterDocListTableBody.querySelectorAll(".btn-master-edit-doc").forEach((e) => {
			e.addEventListener("click", () => {
				this.editingMasterDocIdx = parseInt(e.dataset.idx, 10), this._renderMasterDocList();
			});
		}), this.elMasterDocListTableBody.querySelectorAll(".btn-master-save-doc").forEach((e) => {
			e.addEventListener("click", () => o(parseInt(e.dataset.idx, 10)));
		}), this.elMasterDocListTableBody.querySelectorAll(".btn-master-cancel-doc").forEach((e) => {
			e.addEventListener("click", () => {
				this.editingMasterDocIdx = null, this._renderMasterDocList();
			});
		}), this.elMasterDocListTableBody.querySelectorAll(".master-doc-inline-edit-input").forEach((e) => {
			e.addEventListener("keydown", (t) => {
				t.key === "Enter" ? (t.preventDefault(), o(parseInt(e.dataset.idx, 10))) : t.key === "Escape" && (t.preventDefault(), this.editingMasterDocIdx = null, this._renderMasterDocList());
			});
		}), this.elMasterDocListTableBody.querySelectorAll(".btn-master-move-up").forEach((e) => {
			e.addEventListener("click", () => {
				let t = parseInt(e.dataset.idx, 10);
				t > 0 && (this.editingMasterDocIdx = null, this.engine.reorderDocumentInPreset(n, t, t - 1), this._renderPresetsDropdown(), this._renderMasterDocList(), this._renderLiveReceiptPreview());
			});
		}), this.elMasterDocListTableBody.querySelectorAll(".btn-master-move-down").forEach((e) => {
			e.addEventListener("click", () => {
				let t = parseInt(e.dataset.idx, 10);
				t < a.length - 1 && (this.editingMasterDocIdx = null, this.engine.reorderDocumentInPreset(n, t, t + 1), this._renderPresetsDropdown(), this._renderMasterDocList(), this._renderLiveReceiptPreview());
			});
		}), this.elMasterDocListTableBody.querySelectorAll(".btn-master-del-doc").forEach((e) => {
			e.addEventListener("click", () => {
				this.editingMasterDocIdx = null;
				let t = parseInt(e.dataset.idx, 10);
				this.engine.deleteDocumentFromPreset(n, t), this._renderPresetsDropdown(), this._renderMasterDocList(), this._renderLiveReceiptPreview(), r.info(`Removed document from ${n}`);
			});
		});
	}
	_renderHeaderAndFooterTab() {
		let e = this.engine.settings;
		this.elMasterCollegeNameInput && (this.elMasterCollegeNameInput.value = e.collegeName || "DEOMOGRA SCHOOL OF NURSING, NANDURBAR"), this.elChkShowBatchLine && (this.elChkShowBatchLine.checked = e.showBatchLine !== !1), this.elMasterBatchYearInput && (this.elMasterBatchYearInput.value = this.engine.academicYear || "2026-27"), this.elMasterBadgeLabel && (this.elMasterBadgeLabel.value = e.badgeLabel || "NO.");
		let t = e.badgeShape || "circle";
		this.badgeShapeBtns.forEach((e) => {
			e.className = e.id.replace("badgeShape", "").toLowerCase() === t ? "badge-shape-btn py-1.5 px-2 rounded border border-primary bg-primary/10 text-primary text-[11px] font-bold text-center cursor-pointer" : "badge-shape-btn py-1.5 px-2 rounded border border-outline-variant/40 hover:bg-surface-container text-secondary text-[11px] font-bold text-center cursor-pointer";
		}), this._renderLogoPreviews(), this._renderHeaderLinesRepeater(), this._renderReceiptFieldToggles(), this._renderFooterControls();
	}
	_renderLogoPreviews() {
		let e = this.engine.settings.logoDataUrl;
		this.elMasterLogoPreview && (this.elMasterLogoPreview.innerHTML = e ? `<img src="${e}" class="w-full h-full object-contain">` : "SEAL");
	}
	_renderHeaderLinesRepeater() {
		if (!this.elMasterHeaderLinesList) return;
		let e = this.engine.settings.headerLines || [];
		this.elMasterHeaderLinesList.innerHTML = e.map((e, t) => `
      <div class="flex items-center gap-2 p-2 bg-surface rounded-lg border border-outline-variant/40 text-[11px]" data-idx="${t}">
        <input type="checkbox" class="chk-line-enabled rounded text-primary" ${e.enabled === !1 ? "" : "checked"} title="Toggle Line">
        <input type="text" class="input-line-text flex-1 px-2 py-1 font-bold rounded bg-surface-container border border-outline-variant/40 outline-none" value="${this._escapeHtml(e.text)}">
        <input type="number" class="input-line-size w-14 px-1 py-1 text-center rounded bg-surface-container border border-outline-variant/40 font-mono-code" value="${e.size || 14}" min="9" max="28">
        <input type="color" class="input-line-color w-7 h-7 p-0 rounded border border-outline-variant/40 cursor-pointer" value="${e.color || "#111111"}">
        <button type="button" class="btn-remove-line p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer" title="Delete Line">
          <span class="material-symbols-outlined text-[15px]">delete</span>
        </button>
      </div>
    `).join(""), this.elMasterHeaderLinesList.querySelectorAll(".flex").forEach((t) => {
			let n = parseInt(t.dataset.idx, 10);
			t.querySelector(".input-line-text")?.addEventListener("input", (t) => {
				e[n].text = t.target.value, n === 0 && (this.engine.settings.collegeName = t.target.value, this.elMasterCollegeNameInput && (this.elMasterCollegeNameInput.value = t.target.value)), this.engine.saveSettings({ headerLines: e }), this._renderLiveReceiptPreview();
			}), t.querySelector(".input-line-size")?.addEventListener("change", (t) => {
				e[n].size = parseInt(t.target.value, 10), this.engine.saveSettings({ headerLines: e }), this._renderLiveReceiptPreview();
			}), t.querySelector(".input-line-color")?.addEventListener("change", (t) => {
				e[n].color = t.target.value, this.engine.saveSettings({ headerLines: e }), this._renderLiveReceiptPreview();
			}), t.querySelector(".chk-line-enabled")?.addEventListener("change", (t) => {
				e[n].enabled = t.target.checked, this.engine.saveSettings({ headerLines: e }), this._renderLiveReceiptPreview();
			}), t.querySelector(".btn-remove-line")?.addEventListener("click", () => {
				e.splice(n, 1), this.engine.saveSettings({ headerLines: e }), this._renderHeaderLinesRepeater(), this._renderLiveReceiptPreview();
			});
		});
	}
	_getAllReceiptFieldDefinitions() {
		let e = [
			{
				key: "name",
				label: "Student Name",
				isCustom: !1
			},
			{
				key: "course",
				label: "Course",
				isCustom: !1
			},
			{
				key: "aadhaarNo",
				label: "Aadhaar Card No.",
				isCustom: !1
			},
			{
				key: "rollNo",
				label: "Roll No.",
				isCustom: !1
			},
			{
				key: "admissionNo",
				label: "Admission No.",
				isCustom: !1
			},
			{
				key: "dob",
				label: "Date of Birth",
				isCustom: !1
			},
			{
				key: "category",
				label: "Category",
				isCustom: !1
			},
			{
				key: "year",
				label: "Academic Year",
				isCustom: !1
			},
			{
				key: "photo",
				label: "Student Photo",
				isCustom: !1
			}
		], t = (this.engine.settings.customColumns || []).map((e) => ({
			key: e.key,
			label: e.label,
			isCustom: !0
		}));
		return [...e, ...t];
	}
	_renderReceiptFieldToggles() {
		let e = this.engine.settings.visibleReceiptFields || {}, t = this._getAllReceiptFieldDefinitions();
		if (this.elReceiptFieldCheckboxes && (this.elReceiptFieldCheckboxes.innerHTML = t.map((t) => {
			let n = e[t.key] !== !1 && e[t.key] !== void 0 && !!e[t.key];
			return `
          <label class="flex items-center gap-2 p-2 rounded-lg border ${n ? "border-primary/40 bg-primary/5" : "border-outline-variant/30 bg-surface-container-low"} cursor-pointer transition-colors">
            <input type="checkbox" class="chk-receipt-field-toggle rounded text-primary" data-field-key="${t.key}" ${n ? "checked" : ""}>
            <span class="font-semibold text-on-surface truncate">${this._escapeHtml(t.label)}</span>
            ${t.isCustom ? "<span class=\"text-[9px] px-1 rounded bg-blue-100 text-blue-700 font-mono-code\">Custom</span>" : ""}
          </label>
        `;
		}).join(""), this.elReceiptFieldCheckboxes.querySelectorAll(".chk-receipt-field-toggle").forEach((e) => {
			e.addEventListener("change", () => {
				this.engine.toggleReceiptField(e.dataset.fieldKey, e.checked), this._renderReceiptFieldToggles(), this._renderLiveReceiptPreview();
			});
		})), this.elSelectAddFieldToReceipt) {
			let n = t.filter((t) => !e[t.key]);
			n.length === 0 ? this.elSelectAddFieldToReceipt.innerHTML = "<option value=\"\">(All fields enabled)</option>" : this.elSelectAddFieldToReceipt.innerHTML = n.map((e) => `<option value="${e.key}">${this._escapeHtml(e.label)}${e.isCustom ? " [Custom]" : ""}</option>`).join("");
		}
	}
	_renderFooterControls() {
		let e = this.engine.settings.signatures || {}, t = this.engine.settings.dateBlock || {
			enabled: !0,
			label: "DATE OF ADMISSION :"
		};
		this.chkFooterClerkEnabled && (this.chkFooterClerkEnabled.checked = e.clerk?.enabled !== !1), this.inputFooterClerkTitle && (this.inputFooterClerkTitle.value = e.clerk?.title || e.clerk?.label || "Dealing Clerk / Receiver"), this.inputFooterClerkName && (this.inputFooterClerkName.value = e.clerk?.clerkName || "VIJAY YADAV"), this.inputFooterClerkSubtitle && (this.inputFooterClerkSubtitle.value = e.clerk?.subtitle ?? "Administrative Desk Officer"), this.chkFooterStudentEnabled && (this.chkFooterStudentEnabled.checked = e.student?.enabled !== !1), this.inputFooterStudentTitle && (this.inputFooterStudentTitle.value = e.student?.title || e.student?.label || "Candidate's Signature"), this.chkFooterStudentAutoName && (this.chkFooterStudentAutoName.checked = e.student?.autoSyncName !== !1), this.inputFooterStudentSubtitle && (this.inputFooterStudentSubtitle.value = e.student?.subtitle || ""), this.chkFooterPrincipalEnabled && (this.chkFooterPrincipalEnabled.checked = !!e.principal?.enabled), this.inputFooterPrincipalTitle && (this.inputFooterPrincipalTitle.value = e.principal?.title || e.principal?.label || "Principal / Competent Authority"), this.inputFooterPrincipalSubtitle && (this.inputFooterPrincipalSubtitle.value = e.principal?.subtitle ?? "SEAL & SIGN"), this.chkFooterDateEnabled && (this.chkFooterDateEnabled.checked = t.enabled !== !1), this.inputFooterDateLabel && (this.inputFooterDateLabel.value = t.label || "DATE OF ADMISSION :");
	}
	_renderDesignerTab() {
		let e = this.engine.settings, t = e.labels || {}, n = e.canvasTemplate || {};
		if (this.elModalActiveTemplateBadge && (this.elModalActiveTemplateBadge.textContent = `Active: ${n.activeMasterTemplateName || "Deomogra Classic Flow"}`), this.elMasterTemplateSelect) {
			let t = ["Deomogra Classic Flow", ...Object.keys(e.savedTemplatePresets || {})];
			this.elMasterTemplateSelect.innerHTML = t.map((e) => `
        <option value="${this._escapeHtml(e)}" ${e === n.activeMasterTemplateName ? "selected" : ""}>${this._escapeHtml(e)}</option>
      `).join("");
		}
		Object.entries(this.labelInputs).forEach(([e, n]) => {
			n && (n.value = t[e] || "");
		}), this.chkShowUnderline && (this.chkShowUnderline.checked = e.showUnderline !== !1);
		let r = e.underlineStyle || "dotted";
		this.underlineRadios.forEach((e) => {
			e.checked = e.value === r;
		}), this.elPhotoPositionSelect && (this.elPhotoPositionSelect.value = e.photoPosition || "right");
		let i = e.tableStyle || "academic";
		this.modalTableStyleOptions.forEach((e) => {
			let t = e.dataset.style === i, n = e.querySelector("input[type=\"radio\"]");
			n && (n.checked = t), e.className = t ? "table-style-option flex items-center justify-between p-2 rounded-lg border border-primary bg-primary/5 cursor-pointer" : "table-style-option flex items-center justify-between p-2 rounded-lg border border-outline-variant/40 hover:bg-surface-container cursor-pointer";
		}), this.sliderRowHeightModal && (this.sliderRowHeightModal.value = e.rowHeight || 7), this.labelRowHeightModal && (this.labelRowHeightModal.textContent = `${(e.rowHeight || 7).toFixed(1)} mm`), this.sliderFontSizeModal && (this.sliderFontSizeModal.value = e.tableFontSize || 11), this.labelFontSizeModal && (this.labelFontSizeModal.textContent = `${(e.tableFontSize || 11).toFixed(1)} px`), this.sliderSigGapModal && (this.sliderSigGapModal.value = e.signatureGap || 45), this.labelSigGapModal && (this.labelSigGapModal.textContent = `${e.signatureGap || 45} mm`), this.sliderSideMarginModal && (this.sliderSideMarginModal.value = e.tableSide || 6), this.labelSideMarginModal && (this.labelSideMarginModal.textContent = `${e.tableSide || 6} mm`);
	}
	_renderCanvasToolbarState() {
		let e = this.engine.settings.canvasTemplate || {}, t = !!e.unlocked;
		if (this.elBtnToggleUnlockLayout && (this.elBtnToggleUnlockLayout.className = t ? "px-2.5 py-1 bg-amber-500 text-slate-950 border border-amber-600 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer shadow-xs" : "px-2.5 py-1 bg-surface-container hover:bg-amber-50 text-on-surface border border-outline-variant/50 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all", this.elBtnToggleUnlockLayout.innerHTML = t ? "<span class=\"material-symbols-outlined text-[14px]\">lock</span><span>Lock Layout</span>" : "<span class=\"material-symbols-outlined text-[14px]\">lock_open</span><span>Unlock Layout</span>"), this.elCanvasToolbar && (t ? this.elCanvasToolbar.classList.remove("hidden") : this.elCanvasToolbar.classList.add("hidden")), !t) return;
		let n = e.elements?.[this.selectedCanvasElementId];
		this.elSelectedElBadge && (this.elSelectedElBadge.textContent = n ? `Selected: ${n.label}` : "Click any element on A4 to select"), n && (this.elElFontSize && (this.elElFontSize.value = n.fontSize || 11), this.elElColor && (this.elElColor.value = n.color || "#111111"), this.elElWidthMm && (this.elElWidthMm.value = Math.round(n.wMm || 80)), this.elElBtnBold && (this.elElBtnBold.className = n.bold ? "w-6 h-6 rounded bg-blue-600 text-white border border-blue-400 font-extrabold text-[11px] cursor-pointer" : "w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-extrabold text-[11px] cursor-pointer"), this.elElBtnItalic && (this.elElBtnItalic.className = n.italic ? "w-6 h-6 rounded bg-blue-600 text-white border border-blue-400 italic font-serif text-[11px] cursor-pointer" : "w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 italic font-serif text-[11px] cursor-pointer"), this.elAlignBtns.forEach((e) => {
			e.className = (n.align || "left") === e.dataset.align ? "docreg-el-align-btn px-1.5 py-0.5 bg-blue-600 text-white font-bold cursor-pointer" : "docreg-el-align-btn px-1.5 py-0.5 hover:bg-slate-700 cursor-pointer";
		}));
	}
	_applyTableStyleToSheet(e = this.elA4Page) {
		if (!e) return;
		let t = this.engine.settings, n = t.tableStyle || "academic";
		e === this.elA4Page && (e.classList.remove("style-academic", "style-bento", "style-minimalist", "style-compact", "style-ledger"), e.classList.add(`style-${n}`));
		let r = Math.max(8, Math.min(20, Math.round((t.signatureGap || 45) * .32))), i = Math.max(0, Math.min(8, Number(t.tableSide ?? 2)));
		e.style.setProperty("--row-height", `${t.rowHeight || 7}mm`), e.style.setProperty("--table-font-size", `${t.tableFontSize || 11}px`), e.style.setProperty("--sig-gap", `${r}mm`), e.style.setProperty("--table-side", `${i}mm`), e === this.elA4Page && this.elTableStyleBadge && (this.elTableStyleBadge.textContent = `STYLE: ${n.toUpperCase()}`);
	}
	_renderLiveReceiptPreview() {
		if (!this.elA4Page || this._isBatchPrinting) return;
		let e = this.engine.getActiveStudent(), t = this.engine.settings, n = t.layoutMode === "dual", r = t.canvasTemplate || {}, i = !!(r.unlocked || r.useCustomLayout);
		if (this.elA4Page.classList.toggle("is-canvas-mode", i && !n), this.elA4Page.classList.toggle("is-canvas-unlocked", !!r.unlocked && !n), this.elA4Page.classList.toggle("is-single-flow", !i && !n), !e) {
			this.elA4Page.innerHTML = "\n        <div class=\"sheet-frame h-full flex flex-col items-center justify-center py-24 text-center text-slate-400\">\n          <span class=\"material-symbols-outlined text-[48px] text-slate-300 mb-2\">receipt_long</span>\n          <p class=\"font-bold text-[16px] text-slate-700\">Receipt Preview Standby</p>\n          <p class=\"text-[12px] max-w-sm mt-1\">Select or add a candidate from Student List to generate the official A4 Document Checklist.</p>\n        </div>\n      ";
			return;
		}
		let a = this.engine.getOrCreateStudentReceipt(e.id, this.engine.activePreset), o = a.documents;
		n ? this.elA4Page.innerHTML = `
        <div class="sheet-frame">
          <div class="dual-copy-half">${this._buildClassicReceiptHtml(e, a, o, t, "COLLEGE OFFICE COPY")}</div>
          <div class="dual-split-divider"></div>
          <div class="dual-copy-half">${this._buildClassicReceiptHtml(e, a, o, t, "CANDIDATE ACKNOWLEDGEMENT COPY")}</div>
        </div>
      ` : i ? (this.elA4Page.innerHTML = this._buildCanvasReceiptHtml(e, a, o, t), this._bindCanvasDragEvents()) : this.elA4Page.innerHTML = `
        <div class="sheet-frame">
          ${this._buildClassicReceiptHtml(e, a, o, t, "LIST OF DOCUMENT (ORIGNAL)")}
        </div>
      `, this._applyTableStyleToSheet(this.elA4Page), this._bindInSheetEvents(e, a), this.elStageDocCountBadge && (this.elStageDocCountBadge.textContent = `${o.length} Documents`);
	}
	_getStudentFieldDisplayValue(e, t) {
		return t.startsWith("custom_") ? e.customFields?.[t] || "" : t === "name" ? e.name || "" : t === "course" ? e.course || "GNM Nursing" : t === "rollNo" ? e.rollNo || "N/A" : t === "aadhaarNo" ? e.aadhaarNo || "" : t === "admissionNo" ? e.admissionNo || "" : t === "dob" ? e.dob || "" : t === "category" ? e.category || "" : t === "year" && e.year || "";
	}
	_buildTableMarkup(e, t) {
		return `
      <table class="doc-table">
        <thead>
          <tr>
            <th class="col-sr">SR.NO</th>
            <th class="col-name">NAME OF DOCUMENT</th>
            <th class="col-ok">OK</th>
            <th class="col-date">DATE</th>
            <th class="col-remark">Remark</th>
            <th class="col-action action-col remove-col no-print">Action</th>
          </tr>
        </thead>
        <tbody>
          ${e.map((e, t) => {
			let n = e.submitted, r = e.date ? md(e.date) : "";
			return `
        <tr draggable="true" data-idx="${t}" class="doc-item-row">
          <td class="col-sr cell-sr" style="font-weight: bold;">
            <span>${t + 1}</span>
          </td>
          <td class="col-name">
            <input class="cell-input in-sheet-doc-name" data-idx="${t}" value="${this._escapeHtml(e.name)}" style="font-weight: bold;">
          </td>
          <td class="col-ok">
            <button type="button" class="btn-ok-toggle ${n ? "is-ok" : "is-pending"}" data-idx="${t}" title="Click to toggle Submitted (✓ / ✗)">
              ${n ? "✓" : "✗"}
            </button>
          </td>
          <td class="col-date" style="white-space: nowrap;">
            <span class="in-sheet-doc-date font-mono-code text-[11px]">${r}</span>
            <button type="button" class="btn-row-date-picker no-print" data-idx="${t}" title="Change Submission Date">📅</button>
          </td>
          <td class="col-remark">
            <input class="cell-input in-sheet-doc-remark" data-idx="${t}" value="${this._escapeHtml(e.remarks || "")}" placeholder="">
          </td>
          <td class="col-action action-col remove-col no-print">
            <div class="flex items-center justify-center gap-1">
              <button type="button" class="row-action-btn btn-insert-row" data-idx="${t}" title="Insert new document row below">＋</button>
              <button type="button" class="row-action-btn btn-del-row" data-idx="${t}" title="Delete this document row">🗑</button>
            </div>
          </td>
        </tr>
      `;
		}).join("")}
          ${`
      <tr class="add-row no-print">
        <td class="col-sr" style="font-weight: bold; color: #64748b;">${e.length + 1}</td>
        <td class="col-name">
          <input id="quickAddDocName" class="cell-input" placeholder="＋ Type new document title here & press Enter...">
        </td>
        <td class="col-ok">
          <input id="quickAddDocOk" class="cell-input ok-input" placeholder="✓ / ✗" style="width: 24px; text-align: center; margin: 0 auto;">
        </td>
        <td class="col-date" style="color: #94a3b8; font-size: 10px;">Auto Today</td>
        <td class="col-remark">
          <input id="quickAddDocRemark" class="cell-input" placeholder="Remark...">
        </td>
        <td class="col-action action-col remove-col no-print">
          <button id="btnQuickAddSubmit" type="button" class="row-action-btn btn-insert-row font-bold px-2" title="Add document">＋ Add</button>
        </td>
      </tr>
    `}
        </tbody>
      </table>
    `;
	}
	_buildCanvasReceiptHtml(e, t, n, r) {
		let i = {
			...cd,
			...r.canvasTemplate?.elements || {}
		}, a = r.visibleReceiptFields || {}, o = r.labels || {}, s = r.signatures || {}, c = r.dateBlock || {
			enabled: !0,
			label: "DATE OF ADMISSION :"
		}, l = r.showUnderline === !1 ? "" : `has-underline underline-${r.underlineStyle || "dotted"}`, u = this.engine.schoolNo || "45", d = r.badgeShape || "circle", f = r.badgeLabel || "NO.", p = this.selectedCanvasElementId, m = (e, t, n = "") => {
			let r = i[e] || {
				xMm: 12,
				yMm: 40,
				wMm: 80,
				fontSize: 11,
				color: "#111111",
				bold: !1,
				italic: !1,
				align: "left"
			};
			return `<div class="docreg-canvas-el ${p === e ? "is-selected" : ""}" data-el-id="${e}" style="${`left: ${r.xMm}mm; top: ${r.yMm}mm; width: ${r.wMm}mm; font-size: ${r.fontSize || 11}px; color: ${r.color || "#111111"}; font-weight: ${r.bold ? "bold" : "normal"}; font-style: ${r.italic ? "italic" : "normal"}; text-align: ${r.align || "left"}; ${n}`}">${t}</div>`;
		}, h = [], g = r.logoDataUrl ? `<img src="${r.logoDataUrl}" class="logo" style="width: 24mm; height: 24mm; object-fit: contain;" alt="Logo">` : "<div class=\"logo flex items-center justify-center bg-slate-100 border border-slate-300 rounded text-slate-500 font-bold text-[10px]\" style=\"width: 24mm; height: 24mm;\">SEAL</div>";
		h.push(m("logo", g)), h.push(m("collegeName", `<div>${this._escapeHtml(r.collegeName || "DEOMOGRA SCHOOL OF NURSING")}</div>`));
		let _ = (r.headerLines || []).slice(1).filter((e) => !(e.enabled === !1 || r.showBatchLine === !1 && String(e.text || "").toUpperCase().includes("BATCH"))), v = _.map((e) => `<div>${this._escapeHtml(e.text)}</div>`).join("") + (r.showBatchLine !== !1 && !_.some((e) => String(e.text || "").toUpperCase().includes("BATCH")) ? `<div>BATCH YEAR ${this._escapeHtml(this.engine.academicYear)}</div>` : "");
		if (h.push(m("headerSubtitles", v)), h.push(m("badge", `
      <div class="serial badge-shape-${d}">
        <span class="badge-lbl">${this._escapeHtml(f)}</span>
        <span class="badge-num">${this._escapeHtml(u)}</span>
      </div>
    `)), a.photo !== !1 && r.photoPosition !== "none") {
			let t = e.photoDataUrl ? `<div class="student-photo-box"><img src="${e.photoDataUrl}" alt=""></div>` : "<div class=\"student-photo-box\"><span style=\"font-size: 9px; font-weight: bold; color: #64748b; text-align: center;\">STUDENT<br>PHOTO</span></div>";
			h.push(m("photo", t));
		}
		if (this._getAllReceiptFieldDefinitions().filter((e) => e.key !== "photo").forEach((t) => {
			if (!a[t.key]) return;
			let n = `field_${t.key}`, r = o[t.key] || (t.key === "name" ? o.studentName || "NAME OF STUDENT" : t.label.toUpperCase()), i = this._getStudentFieldDisplayValue(e, t.key);
			h.push(m(n, `
        <div class="whitespace-nowrap overflow-hidden">
          <span class="tag">&bull; ${this._escapeHtml(r)} :-</span>
          <span class="student-val ${l}" style="min-width: 22mm;">${this._escapeHtml(i)}</span>
        </div>
      `));
		}), h.push(m("docTable", this._buildTableMarkup(n, r))), c.enabled !== !1) {
			let t = e.admissionDate || md(pd());
			h.push(m("dateRow", `<div>${this._escapeHtml(c.label || "DATE OF ADMISSION :")} ${this._escapeHtml(t)}</div>`));
		}
		if (s.clerk?.enabled !== !1) {
			let e = s.clerk?.title || s.clerk?.label || "Dealing Clerk / Receiver", t = s.clerk?.clerkName || "", n = s.clerk?.subtitle || "";
			h.push(m("sigClerk", `
        <div class="sig-line" style="border-bottom: 1px solid #111; margin-bottom: 3px;"></div>
        <div style="font-weight: bold;">${this._escapeHtml(e)}</div>
        ${t ? `<div style="font-size: 10px; color: #444;">(${this._escapeHtml(t)})</div>` : ""}
        ${n ? `<div style="font-size: 9px; color: #666;">${this._escapeHtml(n)}</div>` : ""}
      `));
		}
		if (s.student?.enabled !== !1) {
			let t = s.student?.title || s.student?.label || "Candidate's Signature", n = s.student?.autoSyncName === !1 ? s.student?.subtitle || "" : e.name || "";
			h.push(m("sigStudent", `
        <div class="sig-line" style="border-bottom: 1px solid #111; margin-bottom: 3px;"></div>
        <div style="font-weight: bold;">${this._escapeHtml(t)}</div>
        ${n ? `<div style="font-size: 10px; color: #444; font-weight: bold; text-transform: uppercase;">(${this._escapeHtml(n)})</div>` : ""}
      `));
		}
		if (s.principal?.enabled) {
			let e = s.principal?.title || s.principal?.label || "Principal / Competent Authority", t = s.principal?.subtitle || "SEAL & SIGN";
			h.push(m("sigPrincipal", `
        <div class="sig-line" style="border-bottom: 1px solid #111; margin-bottom: 3px;"></div>
        <div style="font-weight: bold;">${this._escapeHtml(e)}</div>
        ${t ? `<div style="font-size: 9.5px; color: #555;">(${this._escapeHtml(t)})</div>` : ""}
      `));
		}
		return h.join("");
	}
	_bindCanvasDragEvents() {
		this.engine.settings.canvasTemplate?.unlocked && this.elA4Page && this.elA4Page.querySelectorAll(".docreg-canvas-el").forEach((e) => {
			e.addEventListener("pointerdown", (t) => {
				t.preventDefault(), t.stopPropagation();
				let n = e.dataset.elId;
				this.selectedCanvasElementId = n, this.elA4Page.querySelectorAll(".docreg-canvas-el").forEach((e) => e.classList.remove("is-selected")), e.classList.add("is-selected"), this._renderCanvasToolbarState();
				let r = t.clientX, i = t.clientY, a = parseFloat(e.style.left) || 12, o = parseFloat(e.style.top) || 12, s = a, c = o, l = (this.currentZoom || 1) * gd, u = (t) => {
					let n = (t.clientX - r) / l, u = (t.clientY - i) / l;
					s = Math.round(Math.max(4, Math.min(198, a + n)) * 2) / 2, c = Math.round(Math.max(4, Math.min(285, o + u)) * 2) / 2, e.style.left = `${s}mm`, e.style.top = `${c}mm`;
				}, d = () => {
					window.removeEventListener("pointermove", u), window.removeEventListener("pointerup", d), (s !== a || c !== o) && this.engine.updateCanvasElement(n, {
						xMm: s,
						yMm: c
					});
				};
				window.addEventListener("pointermove", u), window.addEventListener("pointerup", d);
			});
		});
	}
	_buildClassicReceiptHtml(e, t, n, r, i) {
		let a = this.engine.schoolNo || "45", o = r.badgeShape || "circle", s = r.badgeLabel || "NO.", c = r.labels || {}, l = r.visibleReceiptFields || {}, u = r.signatures || {}, d = r.dateBlock || {
			enabled: !0,
			label: "DATE OF ADMISSION :"
		}, f = r.showUnderline === !1 ? "" : `has-underline underline-${r.underlineStyle || "dotted"}`, p = r.logoDataUrl ? `<img src="${r.logoDataUrl}" class="logo" alt="Logo">` : "<div class=\"logo flex items-center justify-center bg-slate-100 border border-slate-300 rounded text-slate-500 font-bold text-[10px]\" style=\"width: 24mm; height: 24mm;\">SEAL</div>", m = `
      <div class="serial badge-shape-${o}" title="School Form No.">
        <span class="badge-lbl">${this._escapeHtml(s)}</span>
        <span class="badge-num">${this._escapeHtml(a)}</span>
      </div>
    `, h = (r.headerLines || []).filter((e) => !(e.enabled === !1 || r.showBatchLine === !1 && String(e.text || "").toUpperCase().includes("BATCH"))).map((e, t) => {
			let n = t === 0 && r.collegeName || e.text;
			return `<div class="header-line" style="font-size: ${e.size || 14}px; font-weight: ${e.bold ? "bold" : "normal"}; color: ${e.color || "#111"};">${this._escapeHtml(n)}</div>`;
		}).join("");
		h ||= `<div class="header-line" style="font-size: 17px; font-weight: bold; color: #0d3859;">${this._escapeHtml(r.collegeName)}</div>`;
		let g = l.photo !== !1 && r.photoPosition !== "none", _ = "";
		g && (_ = e.photoDataUrl ? `<div class="student-photo-box"><img src="${e.photoDataUrl}" alt=""></div>` : "<div class=\"student-photo-box\"><span class=\"placeholder-text\" style=\"font-size: 9px; font-weight: bold; color: #64748b; text-align: center;\">STUDENT<br>PHOTO</span></div>");
		let v = r.photoPosition === "left" ? "photo-left" : "", y = this._getAllReceiptFieldDefinitions().filter((e) => e.key !== "photo" && l[e.key]).map((t) => {
			let n = c[t.key] || (t.key === "name" ? c.studentName || "NAME OF STUDENT" : t.label.toUpperCase()), r = this._getStudentFieldDisplayValue(e, t.key);
			return `
        <div class="inline-flex items-baseline gap-1 mr-4 mb-1.5">
          <span class="tag">&bull; ${this._escapeHtml(n)} :-</span>
          <span class="student-val ${f} ${t.key === "name" ? "font-bold uppercase" : "font-semibold"}" style="min-width: ${t.key === "name" ? "52mm" : "24mm"};">${this._escapeHtml(r)}</span>
        </div>
      `;
		}).join(""), b = [];
		if (u.clerk?.enabled !== !1) {
			let e = u.clerk?.title || u.clerk?.label || "Dealing Clerk / Receiver", t = u.clerk?.clerkName || "", n = u.clerk?.subtitle || "";
			b.push(`
        <div class="sig">
          <div class="sig-line"></div>
          <div>${this._escapeHtml(e)}</div>
          ${t ? `<div style="font-size: 10px; color: #444; font-weight: normal;">(${this._escapeHtml(t)})</div>` : ""}
          ${n ? `<div style="font-size: 9px; color: #666; font-weight: normal;">${this._escapeHtml(n)}</div>` : ""}
        </div>
      `);
		}
		if (u.student?.enabled !== !1) {
			let t = u.student?.title || u.student?.label || "Candidate's Signature", n = u.student?.autoSyncName === !1 ? u.student?.subtitle || "" : e.name || "";
			b.push(`
        <div class="sig">
          <div class="sig-line"></div>
          <div>${this._escapeHtml(t)}</div>
          ${n ? `<div style="font-size: 10px; color: #444; font-weight: bold; text-transform: uppercase;">(${this._escapeHtml(n)})</div>` : ""}
        </div>
      `);
		}
		if (u.principal?.enabled) {
			let e = u.principal?.title || u.principal?.label || "Principal / Competent Authority", t = u.principal?.subtitle || "SEAL & SIGN";
			b.push(`
        <div class="sig">
          <div class="sig-line"></div>
          <div>${this._escapeHtml(e)}</div>
          ${t ? `<div style="font-size: 9.5px; color: #555; font-weight: normal;">(${this._escapeHtml(t)})</div>` : ""}
        </div>
      `);
		}
		let x = e.admissionDate || md(pd()), S = d.enabled === !1 ? "" : `<div class="date-row">${this._escapeHtml(d.label || "DATE OF ADMISSION :")} ${this._escapeHtml(x)}</div>`;
		return `
      <div class="header">
        ${p}
        ${m}
        ${h}
      </div>
      <div class="student-info-band ${v}">
        <div class="details">${y}</div>
        ${g ? `<div class="student-photo-slot">${_}</div>` : ""}
      </div>
      ${this._buildTableMarkup(n, r)}
      <div class="receipt-footer-anchor">
        ${S}
        ${b.length > 0 ? `<div class="bottom">${b.join("")}</div>` : ""}
      </div>
    `;
	}
	_bindInSheetEvents(e, t) {
		if (!this.elA4Page || this.engine.settings.canvasTemplate?.unlocked) return;
		this.elA4Page.querySelectorAll(".btn-ok-toggle").forEach((t) => {
			t.addEventListener("click", (n) => {
				n.stopPropagation();
				let r = parseInt(t.dataset.idx, 10);
				this.engine.toggleDocumentStatus(e.id, this.engine.activePreset, r), this._renderLiveReceiptPreview(), this._renderLeftSidebar(), this._updateFooterTelemetry();
			});
		}), this.elA4Page.querySelectorAll(".btn-row-date-picker").forEach((e) => {
			e.addEventListener("click", (n) => {
				n.stopPropagation();
				let r = parseInt(e.dataset.idx, 10);
				this.activeDateEditIndex = r;
				let i = t.documents[r];
				this.elHiddenDatePickerInput && (this.elHiddenDatePickerInput.value = i.date || pd(), this.elHiddenDatePickerInput.showPicker?.() || this.elHiddenDatePickerInput.click());
			});
		}), this.elA4Page.querySelectorAll(".in-sheet-doc-name").forEach((n) => {
			n.addEventListener("change", () => {
				let r = parseInt(n.dataset.idx, 10);
				t.documents[r].name = n.value.trim().toUpperCase(), this.engine.saveStudentReceipt(e.id, this.engine.activePreset, t.documents, !1);
			});
		}), this.elA4Page.querySelectorAll(".in-sheet-doc-remark").forEach((n) => {
			n.addEventListener("change", () => {
				let r = parseInt(n.dataset.idx, 10);
				t.documents[r].remarks = n.value.trim(), this.engine.saveStudentReceipt(e.id, this.engine.activePreset, t.documents, !1);
			});
		}), this.elA4Page.querySelectorAll(".btn-insert-row").forEach((t) => {
			t.addEventListener("click", (n) => {
				n.stopPropagation();
				let r = parseInt(t.dataset.idx, 10), i = this.engine.insertDocumentAt(e.id, this.engine.activePreset, r, "NEW DOCUMENT");
				if (this._renderLiveReceiptPreview(), i) {
					let e = this.elA4Page.querySelector(`.in-sheet-doc-name[data-idx="${i.newIdx}"]`);
					e && (e.focus(), e.select());
				}
			});
		}), this.elA4Page.querySelectorAll(".btn-del-row").forEach((t) => {
			t.addEventListener("click", (n) => {
				n.stopPropagation();
				let r = parseInt(t.dataset.idx, 10);
				this.engine.deleteDocumentAt(e.id, this.engine.activePreset, r), this._renderLiveReceiptPreview(), this._renderLeftSidebar(), this._updateFooterTelemetry();
			});
		}), this.elA4Page.querySelectorAll("tr.doc-item-row").forEach((t) => {
			t.addEventListener("dragstart", (e) => {
				this.draggedDocIndex = parseInt(t.dataset.idx, 10), e.dataTransfer.effectAllowed = "move", t.classList.add("opacity-50");
			}), t.addEventListener("dragend", () => {
				t.classList.remove("opacity-50"), this.draggedDocIndex = -1;
			}), t.addEventListener("dragover", (e) => {
				e.preventDefault(), e.dataTransfer.dropEffect = "move";
			}), t.addEventListener("drop", (n) => {
				n.preventDefault();
				let r = parseInt(t.dataset.idx, 10);
				this.draggedDocIndex !== -1 && this.draggedDocIndex !== r && (this.engine.reorderDocument(e.id, this.engine.activePreset, this.draggedDocIndex, r), this._renderLiveReceiptPreview());
			});
		});
		let n = this.elA4Page.querySelector("#quickAddDocName"), r = this.elA4Page.querySelector("#quickAddDocRemark"), i = this.elA4Page.querySelector("#btnQuickAddSubmit"), a = () => {
			let i = n?.value.trim();
			if (!i) return;
			let a = r?.value.trim() || "";
			this.engine.insertDocumentAt(e.id, this.engine.activePreset, t.documents.length - 1, {
				name: i,
				submitted: !1,
				remarks: a
			}), this._renderLiveReceiptPreview();
			let o = this.elA4Page.querySelector("#quickAddDocName");
			o && o.focus();
		};
		n?.addEventListener("keydown", (e) => {
			e.key === "Enter" && (e.preventDefault(), a());
		}), i?.addEventListener("click", a);
	}
	_openMasterSettingsModal(e = "docregPanelStudents") {
		this.elMasterSettingsModal && (this.elMasterSettingsModal.classList.remove("hidden"), this._switchMasterTab(e));
	}
	_closeMasterSettingsModal() {
		this.elMasterSettingsModal && (this.editingMasterDocIdx = null, this.elMasterSettingsModal.classList.add("hidden"), this._renderAll());
	}
	_switchMasterTab(e) {
		[
			{
				id: "docregPanelStudents",
				tab: "docregTabBtnStudents"
			},
			{
				id: "docregPanelPresets",
				tab: "docregTabBtnPresets"
			},
			{
				id: "docregPanelHeader",
				tab: "docregTabBtnHeader"
			},
			{
				id: "docregPanelDesigner",
				tab: "docregTabBtnDesigner"
			}
		].forEach((t) => {
			let n = document.getElementById(t.id), r = document.getElementById(t.tab), i = t.id === e;
			n && (i ? n.classList.remove("hidden") : n.classList.add("hidden")), r && (r.className = i ? "master-tab-btn active px-3.5 py-2 text-[12px] font-bold flex items-center gap-1.5 border-b-2 border-primary text-primary cursor-pointer transition-colors" : "master-tab-btn px-3.5 py-2 text-[12px] font-semibold text-secondary hover:text-on-surface flex items-center gap-1.5 border-b-2 border-transparent cursor-pointer transition-colors");
		}), e === "docregPanelStudents" && (this._renderCustomColumnsPills(), this._renderSpreadsheetRoster()), e === "docregPanelPresets" && this._renderMasterDocList(), e === "docregPanelHeader" && this._renderHeaderAndFooterTab(), e === "docregPanelDesigner" && this._renderDesignerTab();
	}
	_setZoom(e) {
		if (this.currentZoom = Math.max(.4, Math.min(1.4, e)), this.elA4Page) {
			this.elA4Page.style.transform = `scale(${this.currentZoom})`;
			let e = this.currentZoom < 1 ? -Math.round(1122 * (1 - this.currentZoom)) : 0;
			this.elA4Page.style.marginBottom = `${e}px`;
		}
		this.elZoomLabel && (this.elZoomLabel.textContent = this.isFitZoomMode ? "Fit" : `${Math.round(this.currentZoom * 100)}%`);
	}
	_applyAutoResponsiveZoom() {
		if (!this.elPreviewViewport || !this.elA4Page) return;
		let e = this.elPreviewViewport.clientWidth, t = this.elPreviewViewport.clientHeight;
		if (e <= 0 || t <= 0) return;
		let n = (e - 36) / 794, r = (t - 32) / 1122, i = Math.max(.48, Math.min(1.05, Math.min(n, r)));
		this._setZoom(i);
	}
	_fitZoomToWindow() {
		this.isFitZoomMode = !0, this._applyAutoResponsiveZoom();
	}
	_updateFooterTelemetry() {
		let e = this.engine.getActiveStudent();
		if (!e) return;
		let t = this.engine.getOrCreateStudentReceipt(e.id, this.engine.activePreset), n = t.documents || [], r = n.filter((e) => e.submitted).length;
		this.elFooterStudentName && (this.elFooterStudentName.textContent = e.name || "UNNAMED"), this.elFooterDocsStatus && (this.elFooterDocsStatus.textContent = `${r} / ${n.length} Received`), this.elFooterRevisionText && (this.elFooterRevisionText.textContent = `Revision #${t.revision || 0}`), this.elChecklistStatsBadge && (this.elChecklistStatsBadge.textContent = `${r} / ${n.length} Received`);
		let i = this.engine.getStudentReceiptStatus(e.id, this.engine.activePreset);
		if (this.elGeneratedStatusGroup) {
			if (i.isGenerated) {
				this.elGeneratedStatusGroup.classList.remove("hidden"), this.elGeneratedStatusGroup.classList.add("flex");
				let e = i.lastSaved ? md(i.lastSaved.slice(0, 10)) : md(pd());
				this.elGeneratedDateBadge && (this.elGeneratedDateBadge.textContent = `✓ Generated: ${e}`);
			} else this.elGeneratedStatusGroup.classList.add("hidden"), this.elGeneratedStatusGroup.classList.remove("flex");
		}
	}
	_compressPhoto(e, t) {
		let n = new FileReader();
		n.onload = (e) => {
			let n = new Image();
			n.onload = () => {
				let e = document.createElement("canvas"), r = n.width, i = n.height;
				r > i ? r > 320 && (i = Math.round(i * 320 / r), r = 320) : i > 320 && (r = Math.round(r * 320 / i), i = 320), e.width = r, e.height = i, e.getContext("2d").drawImage(n, 0, 0, r, i), t(e.toDataURL("image/jpeg", .85));
			}, n.src = e.target.result;
		}, n.readAsDataURL(e);
	}
	async _saveBinaryFileWithDialog(e, t, n, r, i) {
		let a = typeof window < "u" ? window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke : null;
		if (typeof a == "function") {
			let i = await a("pick_native_save_file", {
				defaultName: t,
				extension: n,
				filterName: r
			});
			if (!i) return {
				success: !1,
				cancelled: !0
			};
			let o = `.${n.replace(/^\./, "")}`, s = i.toLowerCase().endsWith(o.toLowerCase()) ? i : `${i}${o}`;
			await a("write_binary_file", {
				path: s,
				bytes: Array.from(e)
			});
			let c = s.replace(/[\\/][^\\/]+$/, "");
			return c && a("open_in_explorer", { path: c }).catch(() => {}), {
				success: !0,
				cancelled: !1,
				path: s
			};
		}
		let o = new Blob([e], { type: i }), s = URL.createObjectURL(o), c = document.createElement("a");
		return c.href = s, c.download = t, document.body.appendChild(c), c.click(), c.remove(), setTimeout(() => URL.revokeObjectURL(s), 1e3), {
			success: !0,
			cancelled: !1,
			path: t,
			isBrowserDownload: !0
		};
	}
	_setNativePrintPreviewGuard(e) {
		try {
			let t = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
			typeof t == "function" && t("set_print_preview_open", { open: !!e }).catch(() => {});
		} catch {}
	}
	_setNativeSystemPrintGuard(e) {
		try {
			let t = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
			typeof t == "function" && t("set_system_printing_active", { active: !!e }).catch(() => {});
		} catch {}
	}
	_setPrintPreviewZoom(e = .82) {
		let t = Math.max(.5, Math.min(1.2, Number(e) || .82));
		this.elBatchPrintContainer && this.elBatchPrintContainer.style.setProperty("--preview-zoom", String(t)), this.previewZoomBtns?.forEach((e) => {
			let n = parseFloat(e.dataset.zoom || "0.82");
			e.className = Math.abs(n - t) < .02 ? "docreg-preview-zoom-btn px-2 py-1 rounded bg-blue-600 text-white cursor-pointer" : "docreg-preview-zoom-btn px-2 py-1 rounded hover:bg-slate-700 cursor-pointer";
		});
	}
	_openPrintPreviewModal(e, t = "") {
		if (!Array.isArray(e) || e.length === 0) return;
		this.engine.settings.canvasTemplate?.unlocked && this.engine.setCanvasUnlocked(!1);
		let n = this.engine.settings, r = n.layoutMode === "dual", i = !!n.canvasTemplate?.useCustomLayout && !r, a = e.map((e) => {
			let t = this.engine.getOrCreateStudentReceipt(e.id, this.engine.activePreset), a = "";
			a = r ? `
          <div class="sheet-frame">
            <div class="dual-copy-half">${this._buildClassicReceiptHtml(e, t, t.documents, n, "COLLEGE OFFICE COPY")}</div>
            <div class="dual-split-divider"></div>
            <div class="dual-copy-half">${this._buildClassicReceiptHtml(e, t, t.documents, n, "CANDIDATE ACKNOWLEDGEMENT COPY")}</div>
          </div>
        ` : i ? this._buildCanvasReceiptHtml(e, t, t.documents, n) : `
          <div class="sheet-frame">
            ${this._buildClassicReceiptHtml(e, t, t.documents, n, "LIST OF DOCUMENT (ORIGNAL)")}
          </div>
        `;
			let o = i ? "is-canvas-mode" : r ? "" : "is-single-flow";
			return `
        <div class="sheet style-${n.tableStyle || "academic"} ${o} is-print-clean batch-page">
          ${a}
        </div>
      `;
		}).join("");
		this.elBatchPrintContainer && (this.elBatchPrintContainer.innerHTML = a, this._applyTableStyleToSheet(this.elBatchPrintContainer), !r && !i && this.elBatchPrintContainer.querySelectorAll(".sheet.is-print-clean").forEach((t, r) => {
			let i = e[r], a = (i ? this.engine.getOrCreateStudentReceipt(i.id, this.engine.activePreset) : null)?.documents?.length || 18;
			if (a > 18) {
				let e = this.engine.calculate1PageFit(a), r = Math.min(Number(n.rowHeight || 7), e.rowHeight), i = Math.min(Number(n.tableFontSize || 11), e.tableFontSize), o = Math.min(Number(n.signatureGap || 45), e.signatureGap);
				t.style.setProperty("--row-height", `${r}mm`), t.style.setProperty("--table-font-size", `${i}px`), t.style.setProperty("--sig-gap", `${o}mm`);
			}
		})), this.elPrintPreviewTitle && (this.elPrintPreviewTitle.textContent = t || `A4 Print Preview — ${e.length} Page${e.length > 1 ? "s" : ""}`), this._setPrintPreviewZoom(.82), this.elPrintPreviewModal?.classList.remove("hidden"), this.elPrintPreviewBody && (this.elPrintPreviewBody.scrollTop = 0), this._setNativePrintPreviewGuard(!0);
	}
	_closePrintPreviewModal() {
		this._isBatchPrinting = !1, this._isSystemPrinting = !1, document.body.classList.remove("docreg-is-batch-printing"), this.elPrintPreviewModal?.classList.add("hidden"), this.elBatchPrintContainer && (this.elBatchPrintContainer.innerHTML = ""), this._setNativeSystemPrintGuard(!1), this._setNativePrintPreviewGuard(!1);
	}
	_triggerSystemPrint() {
		if (!this.elBatchPrintContainer || this.elBatchPrintContainer.children.length === 0) return;
		this._isBatchPrinting = !0, this._isSystemPrinting = !0, this._setNativePrintPreviewGuard(!0), this._setNativeSystemPrintGuard(!0), document.body.classList.add("docreg-is-batch-printing");
		let e = !1, t = () => {
			if (e) return;
			e = !0, document.body.classList.remove("docreg-is-batch-printing"), this._isBatchPrinting = !1, this._isSystemPrinting = !1, this._setNativeSystemPrintGuard(!1);
			let t = !(!this.elPrintPreviewModal || this.elPrintPreviewModal.classList.contains("hidden"));
			this._setNativePrintPreviewGuard(t);
		}, n = window.onafterprint;
		window.onafterprint = (e) => {
			t(), window.onafterprint = n || null, typeof n == "function" && n(e);
		};
		let r = () => {
			setTimeout(t, 200), window.removeEventListener("focus", r);
		};
		window.addEventListener("focus", r, { once: !0 }), requestAnimationFrame(() => {
			window.print();
		});
	}
	_executeSaveAndPrint() {
		let e = this.engine.getActiveStudent();
		if (!e) {
			r.warning("No student selected to print");
			return;
		}
		this.engine.settings.canvasTemplate?.unlocked && this.engine.setCanvasUnlocked(!1);
		let t = this.engine.getOrCreateStudentReceipt(e.id, this.engine.activePreset), n = this.engine.saveStudentReceipt(e.id, this.engine.activePreset, t.documents, !0, !0);
		this._renderAll(), r.success(`Saved revision #${n.revision} — Opening A4 Print Preview...`), this._openPrintPreviewModal([e], `A4 Print Preview — ${e.name} (Rev #${n.revision})`);
	}
	_executeBatchPrintSelected(e = null) {
		let t = Array.isArray(e) && e.length > 0 ? e : (this.engine.students || []).filter((e) => this.selectedStudentIds.has(e.id));
		t.length === 0 ? r.warning("Select at least one student from the sidebar to print") : (r.info(`Prepared ${t.length} A4 page(s) in Print Preview.`), this._openPrintPreviewModal(t, `Batch A4 Print Preview — ${t.length} Student${t.length > 1 ? "s" : ""}`));
	}
	_escapeHtml(e) {
		return e == null ? "" : String(e).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
	}
};
function vd() {
	let e = new _d();
	return e.init(), e;
}
// src/ui/index.js
function yd() {
	let e = new n();
	e.init(), new a().init(), Tt();
	let t = xt();
	typeof window < "u" && (window.renamerUI = t, window.location.search.includes("test_loaded=1") && setTimeout(() => {
		t.state.folder = {
			name: "Vijay_Ramesh_Yadav",
			path: "E:/Students/Vijay_Ramesh_Yadav"
		}, t.state.studentName = "Vijay Ramesh Yadav", t.state.files = [
			{
				name: "10th_marksheet.pdf",
				size: 184320,
				ext: ".pdf",
				status: "pending",
				targetName: "10TH MARKSHEET VIJAY RAMESH YADAV.pdf",
				isRenamed: !1,
				matchConfidence: 95
			},
			{
				name: "adhar_card.pdf",
				size: 215040,
				ext: ".pdf",
				status: "pending",
				targetName: "AADHAAR CARD VIJAY RAMESH YADAV.pdf",
				isRenamed: !1,
				matchConfidence: 90
			},
			{
				name: "photo_scan.jpg",
				size: 95400,
				ext: ".jpg",
				status: "pending",
				targetName: "PHOTO VIJAY RAMESH YADAV.jpg",
				isRenamed: !1,
				matchConfidence: 95
			}
		], t.state.currentIndex = 0, t.renderQueue();
	}, 200)), e.onViewChange = (e, n) => {
		n === "bulk-renamer" && e !== "bulk-renamer" && t.handleClearQueue(!0);
	}, nn(), ln(), gn(), vn();
	let i = vd();
	typeof window < "u" && (window.documentRegisterUI = i), o();
	let s = document.getElementById("themeToggleBtn");
	s && s.addEventListener("click", () => {
		document.documentElement.classList.toggle("dark");
		let e = document.documentElement.classList.contains("dark");
		r.show(e ? "Dark Theme Enabled" : "Light Theme Enabled", "UI Preference Updated", "info");
	}), console.info("[DocMitra] UI Shell & Modules initialized successfully.");
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", yd) : yd();
export { yd as initAppShell };
