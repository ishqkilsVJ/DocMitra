# DocMitra — As-Built System Blueprint & Health Snapshot

> **Snapshot Date:** 2026-12-04 08:15 AM IST | **Latest Checkpoint:** `CP-113` (`9a9a838`) | **Code Modified:** None (Read-Only Snapshot)

---

## 1. Workspace & Size Snapshot

- **Active Source Footprint** *(excl. `.git`, `node_modules`, `src-tauri/target`)*: **14,051,509 bytes (13.40 MB)**
- **Heavy / Ignored Directories:** `src-tauri/target/` (**10,608.03 MB** / 10.36 GB), `node_modules/` (**133.58 MB**), `.git/` (**54.63 MB**)
- **Total Disk Footprint:** **~10.80 GB**

### Directory Tree (Depth ≤ 3)
```text
e:/DocMitra/
├── .agents/ (4.7 KB) -> skills/ -> docmitra-tool-workflow/ (4.7 KB)
├── .github/ (1.1 KB) -> workflows/ (1.1 KB)
├── app/ (8,566.1 KB) -> assets/ (8,160.2 KB) -> css/ (224.4 KB), fonts/ (4,425.6 KB), icons/ (492.5 KB), js/ (3,017.7 KB)
├── config/ (18.4 KB)                  [FLAG: legacy document_presets.json]
├── cypress/ (35.8 KB)                 [FLAG: obsolete Cypress specs]
│   ├── e2e/rename_tool/ (32.7 KB)
│   ├── fixtures/rename_tool/ (0.8 KB)
│   └── support/ (2.4 KB)
├── docs/ (193.3 KB)                   [FLAG: legacy RENAME_TOOL_MASTER_PLAN.md + 2 PNGs]
├── scripts/ (92.8 KB)                 [publish-release.mjs, 7 test_*.js/*.mjs files]
├── shared/ (36.9 KB)                  [dm_dropdown, pdf-rotation, native-bridge, toast]
├── src/ (279.4 KB) -> core/ (69.0 KB), libraries/ (29.1 KB), modules/ (10.7 KB), services/ (53.5 KB), ui/ (117.0 KB)
├── src-tauri/ (1,266.8 KB) -> capabilities/ (0.2 KB), gen/schemas/ (296.4 KB), icons/ (819.7 KB; android/ 170.7 KB, ios/ 193.6 KB), src/ (34.7 KB)
└── tools/ (2,887.6 KB)
    ├── document_register/ (619.3 KB) -> tests/ (51.1 KB)
    ├── pdf_studio/ (338.1 KB)        -> tests/ (106.2 KB)
    ├── print_studio/ (141.1 KB)
    └── rename_tool/ (1,789.0 KB)     -> docs/ (952.4 KB), tests/ (208.9 KB)
```

### Unexpected / Orphan / Duplicate Flags
- **Stale Artifacts / Configs:** `cypress/` + `cypress.config.js` (349 B), `vite.config.js` (185 B, unused since `build-ui.js` sets `configFile: false`), `config/document_presets.json` (18.4 KB), `docs/` (193.3 KB), `src-tauri/icons/{android,ios}/` (desktop-only app).
- **Duplicate Assets / Shims:** `icon.icns` duplicated in `app/assets/icons/` & `src-tauri/icons/` (`259.3 KB` each); `shared/toast.js` re-exports `src/ui/toast.js`; `src/modules/pdf-studio.js` (473 B) exists solely as forwarder shim for out-of-scope `image-studio-ui.js`; `src/ui/settings-ui.js` only binds JSON backup/restore after rule tabs were removed; `src/ui/placeholders.js` binds `#selectAllCheckbox` & `.pan-grab-active`.
- **Legacy Runtime Debt:** Hardcoded `DM-SYS-D83E-714F-3E56-D773` in `#licenseStatusText` (`app/index.html:273`) & `CM-SYS-...` in `analytics-service.js:100`; HTTP `/api/serve-file` URL builders in `rename_tool_ui.js`, `rename_tool_logic.js`, & `image-studio-ui.js`; `window.documentRegisterUI?.engine` coupling in `src/ui/master-hub-ui.js:300,323,349`.
- **Unrestricted Dev Bypass:** `?test_mode=1` (`app/index.html:147,5639`) and `?test_loaded=1` (`src/ui/index.js:44`) are not restricted from production Tauri origins yet.

### Files > 100 KB (23 Verified Files, Excl. `target`/`node_modules`/`.git`)
| Size (KB) | Path | Size (KB) | Path |
| :---: | :--- | :---: | :--- |
| 3,934.7 | `app/assets/fonts/material-symbols-outlined-21.woff2` | 128.6 | `tools/pdf_studio/pdf_studio_ui.js` |
| 1,130.7 | `app/assets/js/app.js` *(Vite bundle)* | 124.2 | `tools/document_register/document_register_logic.js` |
| 1,061.7 | `app/assets/js/libs/pdf.worker.min.js` | 122.3 | `CHECKPOINT_LOG.md` |
| 512.8 | `app/assets/js/libs/pdf-lib.min.js` | 117.2 | `app/assets/fonts/font-14.woff2` *(Devanagari)* |
| 373.9 | `app/index.html` | 115.3 | `src-tauri/gen/schemas/desktop-schema.json` |
| 345.8 | `tools/rename_tool/docs/DOCMITRA_RENAME_TOOL_AUDIT_REPORT.pdf` | 115.3 | `src-tauri/gen/schemas/windows-schema.json` |
| 312.5 | `app/assets/js/libs/pdf.min.js` | 113.9 | `src-tauri/Cargo.lock` |
| 287.0 | `tools/document_register/document_register_ui.js` | 110.8 | `src-tauri/icons/ios/AppIcon-512@2x.png` |
| 259.3 | `app/assets/icons/icon.icns` & `src-tauri/icons/icon.icns` | 106.2 | `tools/document_register/document_register.html` |
| 249.0 | `tools/rename_tool/rename_tool_ui.js` | 104.2 | `app/assets/css/tailwind.css` |
| 156.1 | `tools/rename_tool/rename_tool_logic.js` | 136.2 | `package-lock.json` |

---

## 2. Build, Version & Offline Verification

### Version Alignment Matrix
| Source File | Field / Element | Current Value | Status |
| :--- | :--- | :--- | :---: |
| `src/core/build-info.js` | `DOCMITRA_BUILD_INFO.version` / `checkpoint` | `2.0.2` / `CP-113` | Aligned |
| `src-tauri/tauri.conf.json` | `version` | `2.0.2` | Aligned |
| `src-tauri/Cargo.toml` | `[package].version` | **`0.1.0`** | **MISMATCH** |
| `app/index.html` | `#splashVersionBadge`, `#appHeaderVersionPill`, About Us | `v2.0.2` / `CP-113 (v2.0.2)` | Aligned |

### Offline & External URL Audit (`app/index.html`)
- **CDN Scripts / CSS / Fonts:** **0 matches** (`cdn.tailwindcss.com`, Google Fonts, `cdnjs`, `unpkg`, `jsdelivr` completely absent; all 21 `.woff2` fonts + `tailwind.css` local).
- **Static Out-of-Scope Images:** **6 external URLs** (`https://lh3.googleusercontent.com/aida-public/...`) remain as hardcoded placeholder `<img>` thumbnails inside hidden pending `#view-image-studio`.
- **Update API:** `src/services/updater-service.js` queries `api.github.com/repos/ishqkilsVJ/DocMitra/releases` on demand / 3s after boot.

### Exact Output of `node build-ui.js`
```text
vite v8.3.8 building client environment for production...
transforming...
✓ 163 modules transformed.
rendering chunks...
computing gzip size...
app/assets/js/app.js  1,157.81 kB │ gzip: 258.91 kB

✓ built in 2.41s
[DocMitra] Compiled offline Tailwind CSS -> app/assets/css/tailwind.css (104 KB)
[DocMitra] UI bundle built successfully -> app/assets/js/app.js
```

---

## 3. Shared Architecture & Wiring Map

### Shared, Core & Service Modules
- **`shared/`**: `dm_dropdown.js` + `.css` (global portal select enhancer), `pdf-rotation.js` (unified `PDFLib` PDF + Canvas image physical rotation), `native-bridge.js` (re-export shim), `toast.js` (re-export shim).
- **`src/core/`**: `build-info.js` (version/checkpoint metadata), `constants.js` (spelling/shortcut defaults), `master-registry.js` (single source of truth for 32 Docs, Presets, Linked Rules, Students, Custom Columns).
- **`src/services/`**: `native-bridge-service.js` (Tauri IPC + localhost:3000 fallback), `storage-service.js` (LocalStorage/IDB settings), `export-import-service.js` (JSON settings export/import; Master Hub Excel currently coupled to `window.documentRegisterUI?.engine`), `followup-service.js`, `updater-service.js` (GitHub checkpoint sync), `analytics-service.js` (stats + legacy license display helper).
- **`src/libraries/`**: `document-matcher.js` *(used by `print_studio_logic.js`)*, `shortcut-keyword-library.js` *(used by `storage-service.js`)*, `checklist-library.js` *(used by `storage-service.js`)*.

### Rust IPC Commands (`src-tauri/src/lib.rs` — 17 Commands)
`pick_native_folder`, `pick_native_save_file`, `pick_native_files`, `list_native_directory`, `rename_native_folder`, `rename_native_file`, `move_native_file`, `import_native_file`, `open_in_explorer`, `open_file_external`, `get_machine_hardware_id`, `read_binary_file`, `write_binary_file`, `fetch_latest_github_release`, `download_and_install_app_update`, `resolve_docmitra_downloads_dir`, `set_print_preview_active`.

### `localStorage` Keys, Global Events & Keyboard Shortcuts
- **`localStorage` Keys:** `dm_offline_activation`, `docmitra_theme`, `docmitra_settings`, `docmitra_master_{version,docs,presets,linked_rules,students,custom_columns,active_preset,active_student_id}`, `docmitra_rename_{presets,linked_rules,seq_prefix}`, `docmitra_{active_preset,custom_shortcuts,deleted_shortcuts,casing_style,include_folder_name,last_batch}`, `docmitra_print_{presets,active_preset,doc_pool,set_configs}`, `docmitra_docreg_{students,settings,presets,records,recycle_bin,active_student_id,active_preset,school_no,academic_year}`, `cm_user_display_name`.
- **Global Custom Event:** `docmitra:master-changed` (dispatched on `window` by `master-hub-ui.js` / `master-registry.js`; subscribed by Rename Tool, Print Studio, Document Register).
- **Active Global & Tool Shortcuts:**
  - **Shell (`navigation.js`, `modal.js`):** `Alt+1` (or `Alt+0`)..`Alt+6` switch tabs; `Ctrl+,` opens Settings; `Escape` closes Settings / Master Hub / active modals.
  - **Bulk Renamer (`rename_tool_ui.js`):** `F2` (select folder), `F4` (batch action), `F5` (rescan), `F8` (execute batch), `Delete` (**active file → `Duplicate Files`**, `L659` & `L2027` in `#inputRenameTarget`), `Ctrl+Z` (undo), `Ctrl+S`, `Ctrl+ArrowLeft/Right`, `r/R` (rotate), `PageUp/Down`, `Ctrl +/-/0`.
  - **PDF Studio (`pdf_studio_ui.js`):** `F2` (select files), `F8` (start compress/merge), `Alt+M` (merge mode), Modal `Escape`/`ArrowLeft`/`ArrowRight`/`PageUp`/`PageDown`/`r/R`/`Ctrl +/-/0`.
  - **Print Studio (`print_studio_ui.js`):** `Ctrl+P` / `F8` (print preview/dispatch), `Alt+D` (browse folder), `Escape` (modals).
  - **Document Register (`document_register_ui.js`):** `ArrowLeft/Right` (prev/next student when no modal open), `Enter`/`Escape` (modals), `Ctrl+...` canvas nudges.

---

## 4. Module Status & Lock Registry

| Module | Folder / Entry File | `README_LOCK.md` Status | Active Features & Scope |
| :--- | :--- | :---: | :--- |
| **Bulk Renamer** | `tools/rename_tool/rename_tool_ui.js` | `LOCKED` (`CP-113`) | 3-Layer phonetic/fuzzy matcher, Master Hub synced 32 codes, `Student Found + ✓ OK` folder rename, Document Desk modal, Cross-Check modal, `Delete`→`Duplicate Files` safe move, physical PDF/IMG rotation via `shared/pdf-rotation.js`. |
| **PDF Studio** *(Audit Scope: Compress & Merge only)* | `tools/pdf_studio/pdf_studio_ui.js` | `LOCKED` (`CP-113`) | Compress PDF (`PDFLib` + canvas target-KB optimizer, unified `shared/pdf-rotation.js`, image modal zoom/rotate, zero-overwrite suffixing) & Merge PDF (pointer drag reorder, auto-compress). *(Sub-tools Split/PDF↔JPG/Rotate/Clean remain pending).* |
| **Print Studio** | `tools/print_studio/print_studio_ui.js` | `LOCKED` (`CP-113`) | Auto & manual batch queue, drag reorder, missing-doc panel + blink alert, `Save as New Set Preset...` (never overwrites `ADMISSION`), 1–10 Multi-Set matrix + corner dot separator, 1:1 A4 preview & `window.print()`. *(Markup also duplicated inline in `app/index.html`).* |
| **Document Register** | `tools/document_register/document_register_ui.js` | `LOCKED` (`CP-113`) | Left student directory & batch ticks, `LIST OF DOCUMENTS (ORIGINAL)` A4 live preview, Read-Only Missing Watch sidebar, Visual A4 Layout Studio (14 themes), `DocMitraDropdown` selectors, CSV/XLSX import/export, 1:1 print dispatch. |
| **Image Studio** *(Pending)* | `src/ui/image-studio-ui.js` | — *(No lock file)* | Pending tab (6 external placeholder `<img>` URLs in `app/index.html`, calls `/api/serve-file` at `:221`). |
| **Follow-up Desk** *(Pending)* | `src/ui/followup-ui.js` | — *(No lock file)* | Pending tab wired to `followup-service.js` + `placeholders.js` (`#selectAllCheckbox`). |

---

## 5. Automated Test & Runtime Health Check

### Automated Test Suites (Run 2026-12-04)
| Suite / Script | Result | Notes |
| :--- | :---: | :--- |
| `scripts/test_dm_dropdown.js` | **6/6 PASS** | Portal flip, edge guards, Rule 8 contract |
| `scripts/test_master_registry.js` | **7/7 PASS** | Migration, cascade rename, fuzzy matching, linking |
| `scripts/test_print_studio.js` | **10/10 PASS** | Preset CRUD, standard guard, Multi-Set matrix, linking |
| `tools/document_register/tests/test_document_register.js` | **34/34 PASS** | Presets, Excel/CSV round-trips, Layout Studio, linking |
| `tools/pdf_studio/tests/test_pdf_studio_logic.js` | **4/4 PASS** | Suffixing, subfolder, page ranges, conversion naming |
| `scripts/test_updater.mjs` | **100% PASS** | Checkpoint comparison & updater logic |
| `tools/pdf_studio/tests/test_pdf_studio_cp066/067/072/073/074_qa.js` | **135/135 PASS** | `41/41` + `24/24` + `20/20` + `19/19` + `31/31` across moved QA suites |
| `scripts/test_rename_settings_and_fuzzy.js` | **6/7 PASS (1 FAIL)** | Stale expectation: asserts removed `#btnRenameSettings` |
| `scripts/test_rename_tool_33_e2e_matrix.js` & `test_rename_tool_master_suite.js` | **FAIL (Stale)** | Expect deleted `tools/rename_tool/rename_tool.py` & `test_python_disk_ops.py` |
| `tools/rename_tool/tests/test_*.js` *(16 non-CDP scripts)* | **4 PASS / 12 FAIL** | Stale pre-Master-Hub assumptions (`modalRenameSettings`, 28-doc `MAHA DBT`, deleted `.html` relative path) |

### Live Dual-MCP Smoke Check (`127.0.0.1:4173` — Playwright & Chrome DevTools)
- **Uncaught `pageerror` Exceptions:** **0** across `/` normal boot, `?test_mode=1`, Dark Mode toggle (`html.dark` verified `true`), and switching all 4 active tabs.
- **Root Boot (`/` Without Test Mode):** `activationVisible: true`, `splashBadge: v2.0.2`; **6 `net::ERR_FAILED`** console errors caused solely by Playwright route-aborting the 6 external `lh3.googleusercontent.com` `<img>` URLs inside hidden `#view-image-studio`.
- **`?test_mode=1` Run (Playwright + Chrome DevTools):** All 8 UI modules initialized cleanly; **1× HTTP `404` Error** on `GET /api/serve-file?path=E:/College/Admission_2026/FYJC/Vijay_Ramesh_Yadav/10th_marksheet.pdf` triggering `[warn] PDF render error: InvalidPDFException`, plus **1× log** `Deprecated API usage: No "GlobalWorkerOptions.workerSrc" specified` in `pdf.min.js`. Chrome DevTools also flagged DevTools Issues: `19` missing form `<label>`s & `43` fields missing `id`/`name`.
- **Unique Orphan `document.getElementById(...)` IDs Still Present in JS (Missing in `app/index.html`):**
  - `tools/rename_tool/rename_tool_ui.js`: **13** (`btnCloseAddDocModal`, `btnClearQueue`, `activeFolderPath`, `telemetryTotalFiles`, `settingsPresetContainer`, etc.)
  - `tools/pdf_studio/pdf_studio_ui.js`: **12** (`sidebarOutputSubfolderText`, `btnBrowsePdfDir`, `btnRotateAllPdf`, `displayPdfFolderName`, `pdfQueueCount`, etc.)
  - `tools/print_studio/print_studio_ui.js`: **9** (`browseBtn`, `dockClearBtn`, `activeSeqLabel`, `queueSummaryText`, `thumbStrip`, etc.)
  - `tools/document_register/document_register_ui.js`: **95** (leftover refs from removed MasterSettings/Roster/Tab2 drawers & floating preset menu)
