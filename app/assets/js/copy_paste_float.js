// tools/extra_tools/copy_paste_store.js
var e = "docmitra_copy_paste_state_v1";
function t(e = "cp") {
	return `${e}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
function n() {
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
function r(r = typeof localStorage < "u" ? localStorage : null) {
	let i = n();
	if (!r) return i;
	try {
		let n = r.getItem(e);
		if (!n) return i;
		let a = JSON.parse(n);
		if (!a || typeof a != "object") return i;
		let o = Array.isArray(a.presets) && a.presets.length > 0 ? a.presets.map((e) => ({
			id: String(e.id || t("preset")),
			name: String(e.name || "Untitled Preset"),
			items: Array.isArray(e.items) ? e.items.map((e) => ({
				id: String(e.id || t("snip")),
				title: String(e.title || ""),
				value: String(e.value ?? ""),
				isSensitive: !!e.isSensitive,
				createdAt: Number(e.createdAt || Date.now())
			})).filter((e) => e.value.length > 0) : []
		})) : i.presets, s = o.some((e) => e.id === a.activePresetId) ? a.activePresetId : o[0].id, c = Array.isArray(a.history) ? a.history.map((e) => ({
			id: String(e.id || t("hist")),
			text: String(e.text ?? ""),
			copiedAt: Number(e.copiedAt || Date.now()),
			isSensitive: !!e.isSensitive
		})).filter((e) => e.text.trim().length > 0).slice(0, 100) : [];
		return {
			version: 1,
			autoCapture: a.autoCapture !== !1,
			activePresetId: s,
			floatTab: a.floatTab === "presets" ? "presets" : "history",
			history: c,
			presets: o
		};
	} catch (e) {
		return console.warn("[CopyPasteStore] Failed to parse state, using default:", e), i;
	}
}
function i(t, n = typeof localStorage < "u" ? localStorage : null) {
	if (n && t) try {
		n.setItem(e, JSON.stringify(t));
	} catch (e) {
		console.warn("[CopyPasteStore] Failed to save state:", e);
	}
}
function a(e, n, r = 100) {
	let i = String(n ?? "");
	if (!i.trim()) return {
		state: e,
		added: !1
	};
	let a = e.history.findIndex((e) => e.text === i), o = a !== -1 && !!e.history[a].isSensitive, s = a === -1 ? e.history : e.history.filter((e, t) => t !== a), c = {
		id: a === -1 ? t("hist") : e.history[a].id,
		text: i,
		copiedAt: Date.now(),
		isSensitive: o
	}, l = [c, ...s].slice(0, r);
	return {
		state: {
			...e,
			history: l
		},
		added: !0,
		entry: c
	};
}
function o(e) {
	let t = Math.min(12, Math.max(6, String(e || "").length));
	return "•".repeat(t);
}
function s(e, t = "") {
	let n = String(t || "").trim().toLowerCase();
	return n ? e.filter((e) => e.text.toLowerCase().includes(n)) : e;
}
function c(e, t = "") {
	let n = String(t || "").trim().toLowerCase();
	return n ? e.filter((e) => e.title.toLowerCase().includes(n) || e.value.toLowerCase().includes(n)) : e;
}
function l() {
	return typeof window > "u" ? null : window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke || null;
}
async function u(e) {
	let t = String(e ?? "");
	if (!t) return !1;
	let n = l();
	if (n) try {
		if (await n("set_native_clipboard_text", { text: t })) return !0;
	} catch (e) {
		console.warn("[CopyPasteStore] Native clipboard write fallback:", e);
	}
	return typeof navigator < "u" && navigator.clipboard?.writeText ? (await navigator.clipboard.writeText(t), !0) : !1;
}
// tools/extra_tools/copy_paste_float_ui.js
var d = class {
	constructor() {
		this.state = r(), this.activeTab = this.state.floatTab || "history", this.searchQuery = "", this.copiedFlashId = null, this.revealedIds = /* @__PURE__ */ new Set();
	}
	init() {
		this._bindControls(), this._setupSync(), this.render();
	}
	_bindControls() {
		let e = document.getElementById("btnFloatBackToApp");
		e && e.addEventListener("click", async () => {
			let e = l();
			e && await e("restore_main_from_float_window").catch(() => {});
		});
		let t = document.getElementById("btnFloatTabHistory"), n = document.getElementById("btnFloatTabPresets");
		t && t.addEventListener("click", () => {
			this.activeTab = "history", this.state = {
				...this.state,
				floatTab: "history"
			}, i(this.state), this.render();
		}), n && n.addEventListener("click", () => {
			this.activeTab = "presets", this.state = {
				...this.state,
				floatTab: "presets"
			}, i(this.state), this.render();
		});
		let r = document.getElementById("inputFloatSearch");
		r && r.addEventListener("input", (e) => {
			this.searchQuery = e.target.value || "", this.renderList();
		}), window.addEventListener("keydown", (e) => {
			if (document.activeElement?.tagName !== "INPUT" && !e.ctrlKey && !e.altKey && /^[1-7]$/.test(e.key)) {
				let t = parseInt(e.key, 10) - 1, n = this._getVisibleEntries();
				n[t] && (e.preventDefault(), this._copyEntry(n[t].copyText, n[t].id));
			}
		});
	}
	async _setupSync() {
		window.addEventListener("storage", (e) => {
			e.key === "docmitra_copy_paste_state_v1" && (this.state = r(), this.render());
		});
		let e = window.__TAURI__?.event?.listen;
		if (typeof e == "function") try {
			await e("docmitra-clipboard-captured", (e) => {
				if (!this.state.autoCapture) return;
				let t = e?.payload;
				if (!t || !String(t).trim()) return;
				let n = a(this.state, String(t));
				n.added && (this.state = n.state, i(this.state), this.render());
			});
		} catch {}
	}
	async _copyEntry(e, t) {
		if (await u(e)) {
			this.copiedFlashId = t;
			let e = document.getElementById("floatCopyStatus");
			e && (e.textContent = "✓ Copied! Paste anywhere (Ctrl+V)"), this.renderList(), setTimeout(() => {
				this.copiedFlashId === t && (this.copiedFlashId = null, e && (e.textContent = "Click any item to copy • Always on Top"), this.renderList());
			}, 950);
		}
	}
	_getVisibleEntries() {
		if (this.activeTab === "presets") {
			let e = this.state.presets.find((e) => e.id === this.state.activePresetId) || this.state.presets[0];
			return e ? c(e.items, this.searchQuery).map((e) => ({
				id: e.id,
				title: e.title,
				copyText: e.value,
				isSensitive: e.isSensitive
			})) : [];
		}
		return s(this.state.history, this.searchQuery).map((e, t) => ({
			id: e.id,
			title: `#${t + 1}`,
			copyText: e.text,
			isSensitive: e.isSensitive,
			isHistory: !0
		}));
	}
	render() {
		let e = document.getElementById("btnFloatTabHistory"), t = document.getElementById("btnFloatTabPresets"), n = document.getElementById("floatPresetPillsBar");
		if (e && t) {
			let n = "flex-1 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer shadow-2xs", r = "flex-1 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer";
			e.className = this.activeTab === "history" ? n : r, t.className = this.activeTab === "presets" ? n : r;
		}
		n && (n.classList.toggle("hidden", this.activeTab !== "presets"), n.innerHTML = "", this.activeTab === "presets" && this.state.presets.forEach((e) => {
			let t = e.id === this.state.activePresetId, r = document.createElement("button");
			r.type = "button", r.className = t ? "px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10.5px] font-bold shrink-0 cursor-pointer" : "px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold shrink-0 cursor-pointer", r.textContent = e.name, r.addEventListener("click", () => {
				this.state = {
					...this.state,
					activePresetId: e.id
				}, i(this.state), this.render();
			}), n.appendChild(r);
		})), this.renderList();
	}
	renderList() {
		let e = document.getElementById("floatItemsList");
		if (!e) return;
		e.innerHTML = "";
		let t = this._getVisibleEntries();
		if (t.length === 0) {
			let t = document.createElement("div");
			t.className = "p-4 text-center rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500", t.textContent = this.activeTab === "history" ? "No clipboard history yet. Copy (Ctrl+C) anywhere to capture." : "No snippets in this preset yet.", e.appendChild(t);
		} else t.forEach((t, n) => {
			let r = this.copiedFlashId === t.id, i = this.revealedIds.has(t.id), a = t.isSensitive && !i ? o(t.copyText) : t.copyText, s = document.createElement("div");
			s.className = `cp-float-row rounded-xl border border-slate-200 bg-white px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer ${r ? "cp-item-copied" : ""}`;
			let c = document.createElement("div");
			if (c.className = "min-w-0 flex-1", t.isHistory) c.innerHTML = `
          <div class="flex items-center gap-1.5">
            <span class="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold ${n === 0 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}">${t.title}</span>
            <span class="text-[11.5px] font-medium text-slate-800 truncate"></span>
          </div>
        `, c.querySelector("span:last-child").textContent = a;
			else {
				let e = document.createElement("div");
				e.className = "text-[11px] font-extrabold text-slate-900 truncate", e.textContent = t.title;
				let n = document.createElement("div");
				n.className = "text-[11px] font-mono text-slate-600 truncate", n.textContent = a, c.appendChild(e), c.appendChild(n);
			}
			let l = document.createElement("div");
			if (l.className = "flex items-center gap-1 shrink-0", t.isSensitive) {
				let e = document.createElement("button");
				e.type = "button", e.className = "w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer", e.innerHTML = `<span class="material-symbols-outlined text-[13px]">${i ? "visibility_off" : "visibility"}</span>`, e.addEventListener("click", (e) => {
					e.stopPropagation(), i ? this.revealedIds.delete(t.id) : this.revealedIds.add(t.id), this.renderList();
				}), l.appendChild(e);
			}
			let u = document.createElement("span");
			u.className = r ? "px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9.5px] font-bold" : "px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9.5px] font-bold", u.textContent = r ? "✓" : "Copy", l.appendChild(u), s.appendChild(c), s.appendChild(l), s.addEventListener("click", () => this._copyEntry(t.copyText, t.id)), e.appendChild(s);
		});
	}
};
window.addEventListener("DOMContentLoaded", () => {
	let e = new d();
	e.init(), window.copyPasteFloatUI = e;
});
