# 🔒 LOCKED TOOL: Extra Tools (`tools/extra_tools/`)

> [!IMPORTANT]
> **STRICTLY LOCKED & SEALED (CP-149)**  
> **Status:** **`LOCKED`**  
> **Milestone Tag:** `CP-149`  
> **Scope:** Isolated `Extra Tools` top-level workstation (`Alt+7`), `Copy-Paste` History & Presets engine, `ID-Password Vault` (AES-256-GCM + Offline 2FA TOTP + Smart `Ctrl+V` Multi-Field Paste + Smart Excel Import), and Always-On-Top Slim Floating Dock (`copy_paste_float`).  
> **Lock Lifecycle:** Governed under `AGENTS.md` (RULE 3). Re-locked automatically after Dual-QA / Live Desktop CDP QA passed 100%.

---

## 1. File Manifest
| File | Role | Description |
| :--- | :--- | :--- |
| `copy_paste_store.js` | Pure Logic & Store | Clipboard LIFO deduplicating history, Presets CRUD (`Title + Copy Text + Password Mask + Pin from History`), search filter, and native Windows clipboard read/write helpers |
| `vault_crypto.js` | Security Engine | PBKDF2-SHA256 (`120,000` iter) + AES-256-GCM authenticated encryption, RFC 6238 Authenticator App TOTP generator/verifier, and Emergency Recovery Code utilities |
| `qr_svg.js` | Offline QR Generator | Pure offline ISO/IEC 18004 QR SVG encoder (Versions 1–8 ECC-M) for Authenticator app pairing without external network calls |
| `vault_store.js` | Vault Data & Excel Engine | Encrypted setup/unlock/persistence, Access Audit Log, multi-portal profile grouping (`Students` / `Staff` / `College` + Batch Years), `read-excel-file` smart `.xlsx` multi-portal import & template export, and `Ctrl+V` Smart Paste sequence builder |
| `vault_ui.js` | Vault UI Controller | First-time 2FA QR Setup Wizard, 2-step Unlock screen, 50-row paginated Vault Workstation, live Smart Paste stepper banner, Add/Edit/Import/Audit modals, and Rust RAM floating dock sync |
| `extra_tools.html` | UI Component | PDF Studio-matched Bento layout with `w-60` Extra Tools sidebar (`Copy-Paste Manager` & `ID-Password Vault`), active blue card + green blinking `ACTIVE` pill, workspace panels, modals, and dark slate bottom bar |
| `extra_tools.css` | Scoped Stylesheet | Strictly scoped under `.extra-tools-scope` and `.cp-float-scope` |
| `extra_tools_ui.js` | Main UI Controller | Binds sidebar sub-tool switching, live Tauri clipboard capture listener (`docmitra-clipboard-captured`), History/Preset CRUD, `ID-Password Vault` lifecycle, and floating dock launch |
| `copy_paste_float_ui.js` | Floating Dock Controller | Lightweight Always-On-Top Slim Floating Dock UI (`History`, `Presets`, and `Vault` tabs reading decrypted snapshot from Rust RAM, Smart Paste stepper, Search, Drag bar, `Back to App` restore) |
| `README_LOCK.md` | Governance | Tool boundaries, manifest, and lock status |
