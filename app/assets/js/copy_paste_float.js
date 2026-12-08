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
// tools/extra_tools/vault_store.js
function d(e, { category: t = "all", batchYear: n = "all", portal: r = "all", query: i = "" } = {}) {
	let a = String(i || "").trim().toLowerCase(), o = [];
	for (let i of e?.records || []) if ((t === "all" || i.category === t) && (n === "all" || i.batchYear === n)) for (let e of i.portals || []) r !== "all" && e.portal.toLowerCase() !== r.toLowerCase() || a && !`${i.name} ${i.batchYear} ${i.category} ${e.portal} ${e.uid} ${e.username}`.toLowerCase().includes(a) || o.push({
		record: i,
		portalEntry: e
	});
	return o;
}
function f(e) {
	if (!e) return [];
	let t = [];
	return e.uid && String(e.uid).trim() && t.push({
		label: "UID",
		value: String(e.uid).trim()
	}), e.username && String(e.username).trim() && t.push({
		label: "Username",
		value: String(e.username).trim()
	}), e.password && String(e.password).length > 0 && t.push({
		label: "Password",
		value: String(e.password)
	}), t;
}
// tools/extra_tools/copy_paste_float_ui.js
var p = class {
	constructor() {
		this.state = r(), this.activeTab = this.state.floatTab || "history", this.searchQuery = "", this.copiedFlashId = null, this.revealedIds = /* @__PURE__ */ new Set(), this.vaultSnapshot = null, this.vaultPortalFilter = "all", this.pasteStatus = null;
	}
	async init() {
		this._bindControls(), await this._setupSync(), await this._refreshVaultSnapshot(), this.render();
	}
	_bindControls() {
		document.getElementById("btnFloatBackToApp")?.addEventListener("click", async () => {
			let e = l();
			e && await e("restore_main_from_float_window").catch(() => {});
		});
		let e = (e) => {
			this.activeTab = e, this.state = {
				...this.state,
				floatTab: e
			}, i(this.state), this.render();
		};
		document.getElementById("btnFloatTabHistory")?.addEventListener("click", () => e("history")), document.getElementById("btnFloatTabPresets")?.addEventListener("click", () => e("presets")), document.getElementById("btnFloatTabVault")?.addEventListener("click", async () => {
			await this._refreshVaultSnapshot(), e("vault");
		}), document.getElementById("inputFloatSearch")?.addEventListener("input", (e) => {
			this.searchQuery = e.target.value || "", this.renderList();
		}), document.getElementById("btnFloatSmartNext")?.addEventListener("click", async () => {
			let e = l();
			e && await e("advance_smart_paste_sequence").catch(() => {});
		}), document.getElementById("btnFloatSmartCancel")?.addEventListener("click", async () => {
			let e = l();
			e && await e("cancel_smart_paste_sequence").catch(() => {}), this.pasteStatus = null, this._renderSmartBanner();
		}), window.addEventListener("keydown", (e) => {
			if (document.activeElement?.tagName !== "INPUT" && this.activeTab !== "vault" && !e.ctrlKey && !e.altKey && /^[1-7]$/.test(e.key)) {
				let t = parseInt(e.key, 10) - 1, n = this._getVisibleEntries();
				n[t] && (e.preventDefault(), this._copyEntry(n[t].copyText, n[t].id));
			}
		});
	}
	async _refreshVaultSnapshot() {
		let e = l();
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
			e.key === "docmitra_copy_paste_state_v1" && (this.state = r(), this.activeTab = this.state.floatTab || this.activeTab, this.render());
		});
		let e = window.__TAURI__?.event?.listen;
		if (typeof e == "function") try {
			await e("docmitra-clipboard-captured", (e) => {
				if (!this.state.autoCapture) return;
				let t = e?.payload;
				if (!t || !String(t).trim()) return;
				let n = a(this.state, String(t));
				n.added && (this.state = n.state, i(this.state), this.render());
			}), await e("docmitra-vault-sync", async () => {
				await this._refreshVaultSnapshot(), this.render();
			}), await e("docmitra-paste-step-changed", (e) => {
				this.pasteStatus = e?.payload || null, this._renderSmartBanner();
			});
		} catch {}
	}
	async _copyEntry(e, t, n = "") {
		if (await u(e)) {
			this.copiedFlashId = t;
			let e = document.getElementById("floatCopyStatus");
			e && (e.textContent = n ? `✓ ${n} copied!` : "✓ Copied! Paste anywhere (Ctrl+V)"), this.renderList(), setTimeout(() => {
				this.copiedFlashId === t && (this.copiedFlashId = null, e && (e.textContent = "Click any item to copy • Always on Top"), this.renderList());
			}, 950);
		}
	}
	async _startVaultSmartPaste(e, t) {
		let n = f(t);
		if (!n.length) return;
		let r = l(), i = `${e.name} (${t.portal})`;
		if (r) try {
			this.pasteStatus = await r("start_smart_paste_sequence", {
				steps: n,
				recordLabel: i
			}), this._renderSmartBanner();
			let e = document.getElementById("floatCopyStatus");
			e && (e.textContent = `✓ ${n[0].label} ready — Press Ctrl+V!`);
			return;
		} catch {}
		await this._copyEntry(n[0].value, t.id, n[0].label);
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
	_renderSmartBanner() {
		let e = document.getElementById("floatSmartPasteBanner"), t = document.getElementById("floatSmartPasteRecord"), n = document.getElementById("floatSmartPasteStepInfo");
		if (e) {
			if (!this.pasteStatus || !this.pasteStatus.active) e.classList.add("hidden");
			else if (e.classList.remove("hidden"), t && (t.textContent = this.pasteStatus.recordLabel), n) {
				let e = this.pasteStatus.nextLabel ? ` ➔ ${this.pasteStatus.nextLabel}` : "";
				n.textContent = `Step ${this.pasteStatus.index + 1}/${this.pasteStatus.total}: ${this.pasteStatus.currentLabel} (Ctrl+V)${e}`;
			}
		}
	}
	render() {
		let e = document.getElementById("btnFloatTabHistory"), t = document.getElementById("btnFloatTabPresets"), n = document.getElementById("btnFloatTabVault"), r = document.getElementById("floatPresetPillsBar"), a = document.getElementById("floatVaultFiltersBar"), o = "flex-1 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer shadow-2xs", s = "flex-1 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer";
		e && (e.className = this.activeTab === "history" ? o : s), t && (t.className = this.activeTab === "presets" ? o : s), n && (n.className = this.activeTab === "vault" ? o : s), r && (r.classList.toggle("hidden", this.activeTab !== "presets"), r.innerHTML = "", this.activeTab === "presets" && this.state.presets.forEach((e) => {
			let t = e.id === this.state.activePresetId, n = document.createElement("button");
			n.type = "button", n.className = t ? "px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10.5px] font-bold shrink-0 cursor-pointer" : "px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold shrink-0 cursor-pointer", n.textContent = e.name, n.addEventListener("click", () => {
				this.state = {
					...this.state,
					activePresetId: e.id
				}, i(this.state), this.render();
			}), r.appendChild(n);
		})), a && (a.classList.toggle("hidden", this.activeTab !== "vault" || !this.vaultSnapshot), a.innerHTML = "", this.activeTab === "vault" && this.vaultSnapshot && ["all", ...this.vaultSnapshot.portals || []].forEach((e) => {
			let t = this.vaultPortalFilter.toLowerCase() === e.toLowerCase(), n = document.createElement("button");
			n.type = "button", n.className = t ? "px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-bold shrink-0 cursor-pointer" : "px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold shrink-0 cursor-pointer", n.textContent = e === "all" ? "All Portals" : e, n.addEventListener("click", () => {
				this.vaultPortalFilter = e, this.render();
			}), a.appendChild(n);
		})), this._renderSmartBanner(), this.renderList();
	}
	renderList() {
		let e = document.getElementById("floatItemsList");
		if (!e) return;
		if (e.innerHTML = "", this.activeTab === "vault") {
			if (!this.vaultSnapshot) {
				let t = document.createElement("div");
				t.className = "p-4 text-center rounded-xl border border-amber-200 bg-amber-50 text-amber-900 space-y-1", t.innerHTML = "\n          <span class=\"material-symbols-outlined text-[24px] text-amber-600\">lock</span>\n          <div class=\"text-xs font-extrabold\">Vault is Locked</div>\n          <div class=\"text-[10.5px] text-amber-800\">Click \"Back to App\" and unlock Credential Vault with Password + 2FA OTP.</div>\n        ", e.appendChild(t);
				return;
			}
			let t = d(this.vaultSnapshot, {
				portal: this.vaultPortalFilter,
				query: this.searchQuery
			}).slice(0, 60);
			if (t.length === 0) {
				let t = document.createElement("div");
				t.className = "p-4 text-center rounded-xl border border-dashed border-slate-200 bg-white text-[11px] text-slate-500", t.textContent = "No matching credentials found.", e.appendChild(t);
				return;
			}
			t.forEach(({ record: t, portalEntry: n }) => {
				let r = document.createElement("div");
				r.className = "cp-float-row rounded-xl border border-slate-200 bg-white px-2.5 py-2 space-y-1.5";
				let i = document.createElement("div");
				i.className = "flex items-center justify-between gap-1.5";
				let a = document.createElement("div");
				a.className = "text-[11.5px] font-extrabold text-slate-900 truncate", a.textContent = t.name;
				let o = document.createElement("span");
				o.className = "px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 text-[9.5px] font-bold shrink-0", o.textContent = `${n.portal} • ${t.batchYear}`, i.appendChild(a), i.appendChild(o);
				let s = document.createElement("div");
				s.className = "flex items-center flex-wrap gap-1";
				let c = document.createElement("button");
				c.type = "button", c.className = "px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-0.5 cursor-pointer", c.innerHTML = "<span class=\"material-symbols-outlined text-[12px]\">bolt</span><span>Smart Paste</span>", c.addEventListener("click", () => this._startVaultSmartPaste(t, n)), s.appendChild(c);
				let l = (e, t) => {
					if (!t) return;
					let r = document.createElement("button");
					r.type = "button", r.className = "px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-slate-700 border border-slate-200 text-[10px] font-mono font-bold cursor-pointer", r.textContent = e, r.addEventListener("click", () => this._copyEntry(t, `${n.id}_${e}`, e)), s.appendChild(r);
				};
				l("UID", n.uid), l("User", n.username), l("Pass", n.password), r.appendChild(i), r.appendChild(s), e.appendChild(r);
			});
			return;
		}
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
	let e = new p();
	e.init(), window.copyPasteFloatUI = e;
});
