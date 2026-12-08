# 🔒 LOCKED TOOL: Extra Tools (`tools/extra_tools/`)

> [!IMPORTANT]
> **STRICTLY LOCKED & SEALED (`CP-146`)**  
> **Status:** **`LOCKED`**  
> **Milestone Tag:** `CP-146`  
> **Scope:** Isolated `Extra Tools` top-level workstation (`Alt+7`), `Copy-Paste` History & Presets engine, and Always-On-Top Slim Floating Dock (`copy_paste_float`).  
> **Lock Lifecycle:** Governed under `AGENTS.md` (RULE 3). Re-locked automatically after Dual-MCP / Live Desktop QA passes 100%.

---

## 1. File Manifest
| File | Role | Description |
| :--- | :--- | :--- |
| `copy_paste_store.js` | Pure Logic & Store | Clipboard LIFO deduplicating history, Presets CRUD (`Title + Copy Text + Password Mask + Pin from History`), search filter, and native Windows clipboard read/write helpers |
| `extra_tools.html` | UI Component | PDF Studio-matched Bento layout with `w-60` Extra Tools sidebar, active blue card + green blinking `ACTIVE` pill, History & Presets split workspace, `Float Top-On-Screen` trigger, and dark slate bottom bar |
| `extra_tools.css` | Scoped Stylesheet | Strictly scoped under `.extra-tools-scope` and `.cp-float-scope` |
| `extra_tools_ui.js` | Main UI Controller | Binds sidebar sub-tools, live Tauri clipboard capture listener (`docmitra-clipboard-captured`), 1-click re-copy, Preset & Snippet CRUD, and floating dock launch |
| `copy_paste_float_ui.js` | Floating Dock Controller | Lightweight Always-On-Top Slim Floating Dock UI (`5–7` visible items, History/Preset switch, Search, Drag bar, `Back to App` restore) |
| `README_LOCK.md` | Governance | Tool boundaries, manifest, and lock status |
