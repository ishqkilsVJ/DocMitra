# 🔍 DocMitra Suite — संपूर्ण Read-Only System, QA, Architecture & UI/UX Audit Report

**Audit Date:** 2026-12-03 | **Audited Build:** `v2.0.2` (`CP-112`, Git HEAD `6feebec`)  
**Scope:** Bulk Renamer, PDF Studio (**फक्त Compress PDF आणि Merge PDF**), Print Studio, Document Register, आणि Global / Shared Architecture.  
*(नोट: Out-of-scope modules — Image Studio, Follow-up Desk, आणि PDF Studio मधील pending sub-tools जसे की Split/PDF-to-JPG/JPG-to-PDF/Rotate/Clean & Enhance — या audit मधून पूर्णपणे वगळले आहेत.)*

---

## 📌 Executive Summary (थोडक्यात मुख्य निष्कर्ष)

1. **Core Business Logic & Baseline Tests (`100% PASS`):**  
   सध्याच्या active modules मधील core logic मजबूत आहे. Audit दरम्यान चालवलेल्या सर्व 5 baseline unit test suites 100% pass झाल्या:
   - `node scripts/test_dm_dropdown.js` → **6/6 passed**
   - `node scripts/test_master_registry.js` → **7/7 passed**
   - `node scripts/test_print_studio.js` → **10/10 passed**
   - `node tools/document_register/tests/test_document_register.js` → **34/34 passed**
   - `node tools/pdf_studio/tests/test_pdf_studio_logic.js` → **4/4 passed**

2. **सगळ्यात मोठे Critical Bugs (तात्काळ दुरुस्ती गरजेची):**
   - **CRITICAL-1 — Offline Mode मध्ये संपूर्ण UI तुटते (`cdn.tailwindcss.com` + Google Fonts CDN):** Desktop app च्या [app/index.html](file:///e:/DocMitra/app/index.html#L20-L45) मध्ये अजूनही internet CDN वरून Tailwind (`cdn.tailwindcss.com`) आणि Google Fonts / Material Symbols load केले जातात. जर PC पूर्ण offline असेल तर `Uncaught ReferenceError: tailwind is not defined` येतो, `2,675+` utility classes काम करत नाहीत, layout कोसळतो आणि icons च्या जागी फक्त इंग्रजी शब्द दिसतात.
   - **CRITICAL-2 — PDF Studio मधील `180°` Double Rotation, Image Preview Modal तुटणे, `xref` Corruption & Overwrite:**  
     - `rotateSingleFile()` डिस्कवरील bytes rotate करतो आणि `file.rotation` सुद्धा +90° वाढवतो; पुढे Compress आणि Merge मध्ये पुन्हा rotation लावल्यामुळे **180° (उलटे) Double Rotation** होते.  
     - Preview Modal मध्ये JPG/PNG image साठी Zoom आणि Rotate बटणे अजिबात काम करत नाहीत (`renderModalImage()` त्यांना ignore करते).  
     - `stripPdfBloatLossless()` आणि दोन्ही `rotation_engine.js` regex ने PDF bytes बदलतात पण `xref` table rebuild करत नाहीत, तसेच PDF 1.5+ (`/ObjStm`) फाईल्सवर fail होतात.  
     - `saveOutputFile()` zero-overwrite न करता थेट फाईल overwrite करतो आणि Rust मध्ये अस्तित्वात नसलेला `strip_windows_file_locks` command invoke करतो.  
     - `placeholders.js` अजूनही `Compress PDF` / `Merge PDF` क्लिकवर खोटा `"Ready to connect"` toast दाखवतो (live UI मध्ये verified).
   - **CRITICAL-3 — Bulk Renamer `Delete` Key Trap, Ghost Presets, Silent Tab Wipe & Document Desk Mismatch:**  
     - `#inputRenameTarget` textbox मध्ये नाव edit करताना `Delete` key दाबली तर अक्षर delete होण्याऐवजी ती अख्खी फाईल **`Duplicate Files` फोल्डरमध्ये हलवली जाते!**  
     - Preset menu मध्ये जुने purged ghost presets (`MAHA DBT`, `CET CELL`, `SWAYAM DEENDAYAL YOJANA`, `EDUCATIONAL DOCUMENTS`) अजूनही दिसतात, पण निवडल्यावर काहीच होत नाही.  
     - दुसऱ्या tab वर switch केल्यास (`Alt+2..6`) Renamer मधील loaded queue कोणतीही warning न देता silently clear केला जातो.  
     - Zoom toolbar मध्ये दोन वेळा `Fit` आणि सारखेच भिंगाचे icons (`[🔍] [Fit] [🔍] [Fit] [↺]`) दिसतात; आणि `STUDENT FOUND: — ✓ OK` असा रिकामा dash दाखवला जातो.
   - **CRITICAL-4 — Print Studio `Save Preset` ने Master Preset Overwrite होणे:**  
     - `Save Preset` क्लिक केल्यावर नवीन नाव विचारण्याऐवजी थेट active Master Preset (`ADMISSION` 13 docs) queue मधील थोड्या फाईल्सने overwrite केला जातो.
   - **CRITICAL-5 — Document Register `(ORIGNAL)` Typo, `Sync Rename` Re-Pollution & Modal Key Leaks:**  
     - प्रत्येक A4 Receipt वर **`LIST OF DOCUMENT (ORIGNAL)`** अशी spelling चूक छापली जात आहे.  
     - `Sync Rename` बटण जुने 9 legacy presets परत `masterRegistry` मध्ये import करून cleanup खराब करते.  
     - Print Preview / Editor / Prompt modals उघडे असताना `ArrowLeft` / `ArrowRight` दाबल्यास मागचा student बदलतो, आणि `Printed Rev #` toast print होण्याआधीच दिसतो.
   - **CRITICAL-6 — Global Settings Dead Footer & Dark Mode तुटणे:**  
     - `System Rules & Configuration` modal मधील 3 rule tabs लपवले (`hidden`) आहेत, तरीही खालचे `Reset to Factory Defaults`, `Esc Discard Changes`, `Save Rules & Apply` बटणे `About Us` आणि `Backup & Restore` वरही दिसतात आणि त्यांचे dummy handlers आहेत.  
     - Dark Mode ON केल्यावर `#app-header` आणि `Document Register` / `Master Data Hub` चे sidebars/cards पांढरेच (`rgb(255,255,255)`) राहतात, तर आतील dropdowns काळे होतात — त्यामुळे contrast पूर्ण तुटतो.

3. **Workspace Clutter (~295+ MB Junk & Dead Code):**  
   Repository मध्ये `DocMitra-Admin/` (`224.39 MB`), `releases/` (`30.02 MB`), `recycle_bin/` (`9.31 MB` — **महत्त्वाची ताकीद: या आत `ANJALI SANTOSH GAVIT_SAFE_BACKUP/` मधील 31 खऱ्या student scan files आहेत!**), `testsprite_tests/` (`7.78 MB`), `_archive/` (`7.59 MB`), `_recycle_bin/` (`3.53 MB`), `_design_ref/` (`2.90 MB`), duplicate `src/js/` (`1.84 MB`), dead monoliths `app-core.js` (`76 KB`) व `suite-hub.js` (`159 KB`), आणि ~3,500+ lines चे unreachable modals पडून आहेत.

---

## 1. Complete Feature & Logic Map ("What Actually Exists")

ही संपूर्ण यंत्रणा नेमकी कशी बनवली आहे, कोणती बटणे/नियम/रंग/शॉर्टकट आहेत, याचा module-wise master reference खालीलप्रमाणे:

### 1.1 Global Shell, Navigation, Master Data Hub & Shared Layer
- **Application Shell & Navigation ([app/index.html](file:///e:/DocMitra/app/index.html), [src/ui/index.js](file:///e:/DocMitra/src/ui/index.js), [src/ui/navigation.js](file:///e:/DocMitra/src/ui/navigation.js)):**
  - **View Tabs & Shortcuts:** `Alt+1` (Bulk Renamer), `Alt+2` (PDF Studio), `Alt+3` (Image Studio), `Alt+4` (Print Studio), `Alt+5` (Follow-up Desk), `Alt+6` (Doc Register).
  - **Top Header Controls:** Version badge (`#appHeaderVersionPill` runtime वर `v2.0.2` दाखवते), **Master Data** button (`#btnOpenMasterHub`), hardcoded License pill (`Lifetime License | DM-SYS-D83E-714F-3E56-D773`), Theme Toggle (`#themeToggleBtn`), आणि Settings (`#openSettingsBtn` किंवा `Ctrl+,`).
  - **Hardware Activation Lock & QA Bypass:** `#activationGateOverlay` ([app/index.html](file:///e:/DocMitra/app/index.html#L6804-L6918)) — URL मध्ये `?test_mode=1` असल्यास हा gate bypass होतो; `?test_loaded=1` असल्यास Bulk Renamer मध्ये 3 mock files load होतात.
  - **GitHub Self-Updater ([src/services/updater-service.js](file:///e:/DocMitra/src/services/updater-service.js)):** `Settings -> About Us` मधील `Check for Updates` बटण Rust IPC (`fetch_latest_github_release` / `download_and_install_app_update`) वापरून GitHub releases वरून नवीन `DocMitra-app.exe` तपासते व install करते.
  - **Native Rust Backend ([src-tauri/src/lib.rs](file:///e:/DocMitra/src-tauri/src/lib.rs)):** 17 Tauri v2 commands expose केलेले आहेत (जसे की folder picker, read/write binary files, rename, move to subfolder, open external file, GitHub release update इ.).

- **Unified Master Data Hub ([src/core/master-registry.js](file:///e:/DocMitra/src/core/master-registry.js), [src/ui/master-hub-ui.js](file:///e:/DocMitra/src/ui/master-hub-ui.js)):**
  - हा संपूर्ण DocMitra चा मध्यवर्ती data brain आहे (Schema `v2.0.0`, key: `docmitra_master_registry_v1`). कोणताही बदल झाल्यावर `docmitra:master-changed` हा event सर्व tools कडे पाठवला जातो.
  - **5 मुख्य Tabs:**
    1. **Student List:** Search (नाव, Adm No, Roll No, Batch, Course), `All Years` / `All Courses` / `Sort` dropdowns, Custom Student Columns (`AIR NO.`, `CET APP.` + नवीन column add/delete), `Quick Paste` (bulk text paste करून एका क्लिकवर students add करणे), `Recycle Bin` (soft delete झालेले students restore/delete करणे), `Default Template (.xlsx)`, `Export Excel (.xlsx)`, `Import Excel / CSV`, आणि `+ Add Student`.
    2. **Document List:** एकूण **32 canonical documents** (`13 ADMISSION` + `19 EXTRA`) त्यांचे ShortCodes (`ADR`, `10M`, `10P`, `12M`, `12P`, `12L`, `CST`, `VLD`, `ND`, `INC`, `CET`, `APR`, `ALT` इ.) व `NECESSARY` / `OPTIONAL` badges.
    3. **Preset List:** `ADMISSION` (13 docs) आणि `EXTRA` (19 docs) तसेच user ने तयार केलेले custom presets.
    4. **Print Sets:** Print Studio साठी saved presets/sets व्यवस्थापन.
    5. **Document Linking:** 3 default bi-directional linking rules (उदा. Combined document असल्यास दोन्ही भाग आपोआप satisfied मानले जातात).

- **Global Shared Components:**
  - **`DocMitraDropdown` ([shared/dm_dropdown.js](file:///e:/DocMitra/shared/dm_dropdown.js), [shared/dm_dropdown.css](file:///e:/DocMitra/shared/dm_dropdown.css)):** सर्व `<select>` elements वर `MutationObserver` द्वारे आपोआप लागतो. Body portal (`z-index: 99999`), smart flip (स्क्रीन खाली जागा नसल्यास वर उघडणे), keyboard navigation (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), आणि 8 पेक्षा जास्त options असल्यास sticky live search box.
  - **Toast System ([shared/toast.js](file:///e:/DocMitra/shared/toast.js), [src/ui/toast.js](file:///e:/DocMitra/src/ui/toast.js)):** एका वेळी जास्तीत जास्त **1** toast दाखवतो (`anti-stacking`), आणि तेच-तेच alerts सलग आल्यास `×2`, `×3` असे merge करतो.

### 1.2 Bulk Renamer ([tools/rename_tool/](file:///e:/DocMitra/tools/rename_tool/))
- **Folder Intake & Student Recognition:** `Select Folder (F2)` ने folder निवडल्यावर folder मधील PDF/JPG/PNG/JPEG फाईल्स वाचल्या जातात आणि folder च्या नावाचे `masterRegistry` मधील student शी spelling-tolerant fuzzy matching होते. मॅच झाल्यावर हिरव्या रंगात `STUDENT FOUND: <नाव> | ✓ OK` badge येतो. सोबत inline folder rename (पेन्सिल आयकॉन) आणि `Add folder name in file` checkbox आहे.
- **Left Queue & Hero Rename Card:**
  - `ALL LOADED DOCUMENTS` यादीत प्रत्येक फाईलची match confidence (हिरवा pill `95%`/`100%` किंवा लाल `UNMATCH`) दिसते.
  - `#inputRenameTarget` textbox मध्ये 32 canonical shortcodes (उदा. `adr` -> `AADHAAR CARD`, `10m` -> `10TH MARKSHEET CERTIFICATE`) आणि spelling typo auto-correct चालतात.
  - `Case: UPPER | Title | lower` toggle pills आहेत. `Tab` किंवा `Enter` दाबून नाव save करून पुढच्या फाईलवर जाता येते.
- **Center Preview & Physical Disk Rotation:**
  - PDF.js (multi-page `< >` navigation सह) आणि Image preview, Zoom controls (`Fit` / zoom in-out), आणि `-90°` / `+90°` / `180° Flip` बटणे (`rotation_engine.js` द्वारे थेट डिस्कवर rotate करतात).
- **Right Missing Docs Panel & Document Desk ([missing_documents_modal.js](file:///e:/DocMitra/tools/rename_tool/missing_documents_modal.js)):**
  - Preset selector, `COMPLETED` (हिरवा) व `MISSING` (लाल) counters, clickable missing chips (`ADR`, `10M`, `10P`, ...), आणि `↗ Document Desk` बटण.
  - Document Desk मध्ये student च्या folder मधील Present vs Missing documents बाजू-बाजूला दिसतात, Missing समोर `Import` बटण आणि तळाशी `Report (Notepad)` व `Back to Renamer (Esc)` आहेत.
- **Bottom Action Bar:** `Undo Rename`, `Move Duplicates` (किंवा `Delete` key), `Undo Move`, `Re-Scan (F5)`, `Sort A–Z`, `Sort by Preset`, आणि हिरवे मुख्य बटण **`Bulk Rename`**.

### 1.3 PDF Studio — Compress PDF आणि Merge PDF ([tools/pdf_studio/](file:///e:/DocMitra/tools/pdf_studio/))
- **Compress PDF (`compress_pro_engine.js` + `pdf_studio_ui.js`):**
  - **Intake:** `Add Files (F2)` किंवा Drag & Drop (`PDF`, `JPG`, `PNG` supported). वरच्या header वर `Formats`, `LOADED: N Docs`, `CURRENT: MB`, `OUTPUT: ~MB`, `Clear Queue` (`Esc`).
  - **Target Size Bar:** `KB Mode` (active) मध्ये `100 KB`, `200 KB`, `300 KB`, `400 KB`, `500 KB` quick pills, `50–1000 KB` slider, आणि manual KB input box. `MB Mode` सध्या लॉक केलेला आहे (`MB Locked` overlay).
  - **Card Controls:** प्रत्येक फाईल कार्डवर thumbnail, original size, preview modal उघडण्याची सोय, 90° Rotate बटण, आणि Remove (`×`) बटण.
  - **12-Pass Compression Engine:** प्रथम metadata/bloat strip -> नंतर target KB नुसार adaptive binary search (JPEG quality & DPI scale) -> QR/Barcode असल्यास high-frequency safeguard -> floor guard -> output च्या नावात size suffix जोडून (`F8` दाबल्यावर) subfolder मध्ये `writeBinaryFile` ने save करणे.
- **Merge PDF (`Alt+M`):**
  - Left ribbon मधून `Merge PDF` निवडल्यास cards drag-and-drop ने क्रम (order) बदलता येतो, Page count & total MB दिसतो.
  - Top bar मध्ये `OUTPUT FILE` नाव (`Merged Document.pdf`), `Auto-Name` toggle, आणि `Compress Output` toggle (ON केल्यास target size options: `500 KB` / `1 MB` / `2 MB` / custom).
  - `Merge PDF (F8)` दाबल्यावर `PDFLib.PDFDocument` वापरून सर्व PDFs व Images एकत्र merge होतात.

### 1.4 Print Studio ([src/modules/print-studio.js](file:///e:/DocMitra/src/modules/print-studio.js), [src/ui/print-studio-ui.js](file:///e:/DocMitra/src/ui/print-studio-ui.js))
- **Left Column (`Print Queue`):**
  - `PRESET` (`DocMitraDropdown` — `ADMISSION (13 Docs)`, `EXTRA`, इ.), `Auto Add Files` (folder निवडून preset नुसार matching files auto-load व exact preset क्रमाने sort करणे), `Manual Add Files` (`PDF`/`JPG`/`PNG`).
  - प्रत्येक queue row मध्ये नाव, **Copies Stepper (`1–5`)**, drag-to-reorder, delete (`×`), आणि missing असलेले slots **लाल border असलेल्या `MISSING` placeholder** मध्ये दिसतात. तळाशी `Save Preset` व `Clear Queue`.
- **Center Column (`A4 Sheet Preview`):**
  - `< 0 / 0 >` शीट stepper, बहु-पानी PDF चे inner page controls, `- 100% + Fit` zoom, `Rotate` (फक्त preview/print साठी 90° फिरवणे), आणि पांढरा A4 कागद preview.
- **Right Column (`MISSING DOCS`):**
  - `LOADED` (हिरवा) व `MISSING` (लाल) counters, `Rescan` बटण, Linked rule द्वारे पूर्ण झाल्यास `LINKED OK` badge, आणि तळाशी काळे `Add Missing File` बटण.
- **Bottom Action Bar & Multi-Set Matrix:**
  - `Sets: N` बटण (`1–10 Sets` matrix modal उघडते — यात कोणत्या set मध्ये कोणती फाईल skip करायची, आणि set separator page वर छोटा dot लावायचा का हे ठरवता येते).
  - `Print Documents (F8)` → In-App Print Preview modal → `window.print()`.

### 1.5 Document Register ([tools/document_register/](file:///e:/DocMitra/tools/document_register/))
- **Top Ribbon:** `NO.` (Serial No), `BATCH` (`2026-27`), custom floating `DOCUMENT PRESET` dropdown (`ADMISSION ★` + `Sync Rename` + `+ Save Current Table as Preset`), हिरवे `Save Preset`, `Full Page` / `Split 2-in-1` layout toggle, आणि `- Fit + Fit` zoom controls.
- **Left Sidebar (`Students`):** `+ Add` बटण, Search input, Year filter pills (`All`, `1st Year`, `2nd Year`, `3rd Year`), `Select All` checkbox + `Generated` / `Pending` quick-select pills, आणि प्रत्येक student कार्डवर `Pending` / `Rev #N` / `Done` status badge.
- **Center Live A4 Receipt Stage:**
  - वरची पट्टी: `13 Documents`, `0 / 13 Received`, `< Prev | 1/1 | Next >` (`ArrowLeft`/`ArrowRight`), `Date Col: OFF/ON`, `STUDENT COPY` / `COLLEGE COPY` checkboxes (colored pills), आणि `Settings` बटण.
  - थेट A4 पानावर editing: College Header, Student info fields, `Student Photo` click-to-upload, `Date of Admission` inline edit, प्रत्येक रांगेसमोर `OK` (`✓`/`✗` — linked rule नुसार auto-OK होते), `Remark`, inline Date, Row `+`/`Delete`/drag reorder, आणि तळाशी `+ Select from Master Document List...` dropdown.
- **Right Sidebar (`MISSING DOCS`):** मुख्य table मधील `✓/✗` स्थितीनुसार live read-only यादी (`[SHORTCODE] • NECESSARY/OPTIONAL • NOT RECEIVED`).
- **Visual A4 Layout Studio (`#docregLayoutStudioModal`):** 45/55 split screen ज्यात 6 accordions (`Themes & Saved Presets` — 14 White-Paper Themes, `Header Lines`, `Logo, Badge & Copy Badges`, `Table, Colors & Page Frame`, `Student Info, Photo & Grid Fields`, `Footer Signatures & Date`) आणि उजवीकडे drag-to-position live A4 preview आहे.
- **Print Flow:** एका किंवा अनेक selected विद्यार्थ्यांसाठी `Print Selected (N)` / `Print / Save PDF` → `1:1 A4 Print Preview` modal → Native `window.print()`.

---

## 2. Timeline & Superseded Logic Audit (Exact Git Date & Time)

Git commit history आणि file timestamps तपासल्यावर खालील **12 जुने/बदललेले (Superseded) code blocks व files** आढळले, ज्यांची जागा आता नवीन प्रणालीने घेतली आहे:

| # | जुनी फाइल / Logic | Add केल्याची Exact Date & Time (Git) | पूर्वीचा उद्देश (Purpose) | कशाने Replace केले (Exact Date & Time) | आता Dead / Redundant का आहे? |
|---|---|---|---|---|---|
| 1 | `src/core/app-core.js` (`76,273` Bytes) | `2026-11-21 02:36:36 +0530` (`d1a315b`) | App सुरुवातीचा v1 monolith controller | `src/ui/index.js` + isolated `tools/` (`2026-11-21 16:00:04 +0530`, `20697db`) | 0 imports; कुठूनही call होत नाही |
| 2 | `src/modules/suite-hub.js` (`158,929` Bytes) | `2026-11-21 02:36:36 +0530` (`d1a315b`) | सर्व tools एकाच v1 Hub मध्ये चालवणे | स्वतंत्र views + `navigation.js` (`2026-11-21`) | 0 imports; 159 KB चे पूर्ण dead code |
| 3 | `_archive/server.py` & `server.exe` (`7.15 MB` folder) | `2026-11-21 02:36:36 +0530` (archived `2026-11-26 06:56:56 +0530`, `0f70fa1`) | `localhost:3000` Python HTTP bridge | Tauri v2 IPC (`2026-11-21 09:22:31` `b34246c` & Zero-Port `2026-11-26 07:13:05` `4a48ece`) | App पूर्ण Zero-Port आहे; पण `"Localhost"` नाव UI मध्ये शिल्लक आहे |
| 4 | `tools/rename_tool/rename_tool.py` (`19,760` Bytes) | `2026-11-21 16:00:04 +0530` (`20697db`, शेवटचा बदल `2026-11-25 19:42:37`, `8ff3639`) | Renamer चे Python disk/rotate backend | Pure JS + Rust IPC (`CP-042`, `2026-11-26 06:56:56 +0530`, `0f70fa1`) | Desktop app मध्ये Python वापरला जात नाही |
| 5 | `tools/pdf_studio/pdf_studio.py` (`~19 KB`) + `__pycache__` | `2026-11-21 22:13:59 +0530` (`d61dcb7`) | PDF Studio चे Python backend | Zero-Port Rust IPC + Client JS (`2026-11-26 07:13:05 +0530`, `4a48ece`) | वापरला न जाणारा Python script |
| 6 | `#settingsModal` चे 3 Rule Tabs + `settings-ui.js` & `modal.js` bindings | `2026-11-21 02:50:37 +0530` (`082eec8`, शेवटचा बदल `2026-11-21 20:47:18`, `38a88cf`) | Canonical Rename, Keywords & Checklists UI | Unified Master Data Hub (`1dcb647` `2026-12-03 14:14:11` -> `a02df9c` `2026-12-03 20:33:43`) | 3 tabs `hidden` केले आहेत, पण footer buttons व दुहेरी JS listeners जिवंत आहेत |
| 7 | Renamer मधील `#modalRenameSettings`, `#modalAddLinkRule`, `#modalAddDocument` | `2026-11-25 00:34:13 +0530` (`f7fa746`, `CP-018`) | Renamer चे अंतर्गत preset/doc/link modals | Master Data Hub (`b78f3f5` `2026-12-03 18:59:35 +0530`, `CP-108`) | Settings बटण आता थेट Master Hub उघडते; हे modals कधीच उघडत नाहीत |
| 8 | Print Studio V1 मराठी `ClerkMaster` कोड (`src/modules/print-studio.js:61-1007`) | `2026-11-21 02:36:36 +0530` (`d1a315b`) | जुने मराठी Print Studio आणि `DEOMOGRA NURSING` presets | Print Studio V2/V3 (`7b19b63` `2026-12-02 20:54:47` -> `73c7cc9` `2026-12-03 07:13:29`) | ~946 lines जुना कोड अजिबात call होत नाही |
| 9 | `#printStudioSettingsModal` & `#printDocEditorModal` | `2026-12-02 20:54:47 +0530` (`7b19b63`, `CP-097`) | Print Studio मधला local Preset/Pool editor | Master Data Hub (`b78f3f5` `2026-12-03 18:59:35 +0530`, `CP-108`) | UI मध्ये यांना उघडणारे बटणच नाही; dead HTML/JS |
| 10 | Doc Register `#docregPanelStudents`, `#docregPanelPresets`, & `_generateAndSaveA4Pdf` | `2026-12-01 17:40:10 +0530` (`5abaf14`) -> `2026-12-02 21:34:20 +0530` (`ee09bbf`) | Modal मधील Student/Doc tabs आणि direct PDF blob export | 2-Column Visual Studio (`2d098d4` `2026-12-03 19:30:13`) + Master Hub + Native `window.print()` | Hidden tabs, 45 missing DOM IDs, आणि unreachable PDF completion modal |
| 11 | `src/js/` (`1.84 MB`) व न वापरलेले `src/libraries/*` | `2026-11-21 02:36:36 +0530` (`d1a315b`) | Pre-isolation PDF libs आणि जुन्या libraries | `app/assets/js/libs/` आणि `tools/rename_tool/rename_tool_logic.js` | `src/js/` मध्ये `app/assets/js/libs/` च्या exact duplicate copies आहेत |
| 12 | हाताने बनवलेले Preset Menus (`#customPresetMenu`, `#modalPresetMenu`, `#docregPresetFloatingMenu`) | `2026-11-25 19:42:37 +0530` (`8ff3639`, `CP-027`) | Custom floating preset dropdowns | `DocMitraDropdown` (`6feebec` `2026-12-03 21:44:44 +0530`, `CP-112`) | Rule 8 च्या विरोधात आहेत; Renamer मधील menus मध्ये जुने purged presets अजून येतात |

---

## 3. Button-by-Button & Live Interaction Testing (With Visual Verification)

Playwright MCP वापरून `http://127.0.0.1:4173/index.html?test_mode=1` (`1440×900`) वर प्रत्येक in-scope view, modal, dark mode आणि blocked-CDN offline mode तपासले.

### 3.1 Dead / Hollow Buttons आणि Missing DOM IDs
1. **Global Shell & Settings (`src/ui/modal.js`, `src/ui/settings-ui.js`, `src/ui/placeholders.js`):**
   - `#addNewRuleBtn`, `#saveRulesBtn`, `#resetRulesBtn`: हे तिन्ही बटणे `About Us` आणि `Backup & Restore` उघडलेले असतानाही तळाशी दिसतात (screenshot verified). क्लिक केल्यास `modal.js:110-139` वरून खोटे `"Ready to connect rule restoration engine"` सारखे toasts येतात, आणि `settings-ui.js:492` वरून hidden rules वर `window.confirm()` उघडतो — यांचा खऱ्या `masterRegistry` वर **शून्य परिणाम** होतो.
   - `modal.js:134` मधील `exportConfigBtn` हा ID HTML मध्ये अस्तित्वातच नाही (HTML मध्ये `btnExportSettingsJSON` वापरला आहे).
   - `placeholders.js:43-100` अजूनही Print Studio च्या जुन्या `btnZoomIn`, `btnZoomOut`, `btnZoomReset`, `btnPrevPage`, `btnNextPage` ला dead code bind करतो.
2. **Bulk Renamer (`tools/rename_tool/rename_tool_ui.js`):**
   - **9 Missing DOM IDs + 6 Missing `querySelector` Controls:** `btnResetPresetsDefault`, `btnClearQueue`, `btnEmptySelectFolder`, `btnEmptyAddFiles`, `activeFolderPath`, `folderCounterPill`, `telemetryTotalFiles`, `telemetryReadyFiles`, `telemetryUnmatchedFiles`, तसेच `zoomSlider`, `btnFitA4`, `btnPan`, `btnRenameAll`, `btnSmartScanBatch`, `btnSaveBatch`.
   - **Unreachable Modals:** `#modalRenameSettings`, `#modalAddLinkRule`, `#modalAddDocument`.
3. **PDF Studio (`tools/pdf_studio/pdf_studio_ui.js`):**
   - **12 Missing DOM IDs:** `btnBrowsePdfDir`, `btnRotateAllPdf`, `btnFilterOversizedPdf`, `btnPdfScrollLeft`/`Right`, `btnPdfSortSize`/`Docket`, `displayPdfFolderName`, `pdfQueueCount`, `pdfQueueStats`, `sidebarOutputSubfolderText`, `footerSubfolderOutputText`.
   - **`MB Mode` Locked:** `#overlayLockMb` UI मध्ये visible आहे.
   - **Preview Modal मध्ये Images साठी Rotate & Zoom Dead (`pdf_studio_ui.js:2313-2389`):** `modalRotate()` फक्त memory मध्ये `file.rotation` बदलतो (डिस्कवर rotate करत नाही), आणि `renderModalImage()` मध्ये `modalRotation` व `modalZoom` अजिबात वापरले जात नाहीत; तर `renderModalPage()` `!this.modalPdfDoc` असेल तर लगेच return होतो. त्यामुळे JPG/PNG Preview Modal मध्ये Rotate आणि Zoom बटणे काहीच करत नाहीत!
4. **Print Studio (`src/ui/print-studio-ui.js`):**
   - **10 Missing DOM IDs:** `browseBtn`, `dockClearBtn`, `activeSeqLabel`, `queueSummaryText`, `dockQueueSummaryText`, `seqStatusBadge`, `previewPageIndicator`, `thumbStrip`, `thumbCountBadge`, `printAddPoolDocSelect`, तसेच `Alt+D` shortcut.
   - **Unreachable Modals:** `#printStudioSettingsModal` आणि `#printDocEditorModal`.
5. **Document Register (`tools/document_register/document_register_ui.js`):**
   - **45 Missing DOM IDs (`:88-472`) + `elBtnSyncRenameMasterTab` (`:542`):** जुन्या Tab-based UI चे dead `getElementById` bindings.
   - **Unreachable PDF Path:** `_generateAndSaveA4Pdf()` (`:5651`) व `#docregPdfCompletionModal` (`document_register.html:1128`).
   - **अनावश्यक Intermediate Modal (`#docregMasterSettingsModal`):** `Settings` दाबल्यावर थेट Visual Layout Studio उघडण्याऐवजी 85% रिकामा असलेला फक्त 1 card चा launcher modal उघडतो (live screenshot verified).

### 3.2 Duplicate / Triplicate Controls
1. **PDF Studio `.tool-ribbon-btn` Double Trigger (Live Screenshot Verified):** `placeholders.js:34-40` आणि `pdf_studio_ui.js` दोन्ही एकाच बटणावर bind आहेत. live टेस्टमध्ये `Compress PDF` दाबताच तळाच्या काळ्या पट्टीत **`Compress PDF Ready to connect`** आणि `Merge PDF` दाबल्यावर **`Tool Selected ×2 Ready to connect`** असे खोटे toast दिसले!
2. **Global Settings Dual Listeners:** `#saveRulesBtn`, `#resetRulesBtn`, `#addNewRuleBtn` वर `modal.js` आणि `settings-ui.js` असे दोघेही listeners लावून बसले आहेत.
3. **Document Register Duplicate Triggers:** `Save Preset` modal उघडण्यासाठी `#docregBtnOpenSavePresetModal` आणि `#docregBtnMenuSaveAsPreset` अशी 2 बटणे आहेत; तसेच `Fit Checklist to 1 A4 Page` आणि `Reset to Default Layout` हे `#docregMasterSettingsModal` व `#docregLayoutStudioModal` दोन्हीकडे आहेत.
4. **Duplicate Visual Toolbar Icons (Live Screenshot Verified):**
   - Bulk Renamer preview वर `[🔍] [Fit] [🔍] [Fit] [↺]` — दोन वेळा `Fit` आणि झूम +/- न कळणारे सारखेच icons.
   - Document Register top-right वर `- Fit + Fit` — zoom readout आणि Fit बटण बाजूबाजूला सारखे दिसतात.

### 3.3 Conflicting Triggers & Side-Effect Bugs (Live + Code Verified)
1. **PDF Studio `180°` Double Rotation Bug ([pdf_studio_ui.js:2048-2093](file:///e:/DocMitra/tools/pdf_studio/pdf_studio_ui.js#L2048-L2093), [compress_pro_engine.js:584,603-608](file:///e:/DocMitra/tools/pdf_studio/compress_pro_engine.js#L584-L608)):**  
   `rotateSingleFile()` डिस्कवरील bytes rotate करतो आणि `file.rotation` सुद्धा +90° करतो. पुढे:
   - Compress मध्ये `page.getViewport({ scale, rotation: file.rotation })` (1x 90°) + `createPdfFromJpegs(..., rotation: file.rotation)` (2x `/Rotate 90`) → **180° Double Rotation**. (Merge आणि Image मध्येही 180° Double Rotation).
   - तसेच `rotateSingleFile` line `2093` वर thumbnail render करताना `rotation: 0` पास करतो, त्यामुळे PDF चा नवीन `/Rotate` thumbnail वर तात्काळ दिसत नाही.
2. **PDF `xref` Corruption & `/ObjStm` Failure ([compress_pro_engine.js:292-315](file:///e:/DocMitra/tools/pdf_studio/compress_pro_engine.js#L292-L315), [tools/pdf_studio/rotation_engine.js:18-75](file:///e:/DocMitra/tools/pdf_studio/rotation_engine.js#L18-L75)):**  
   Regex ने PDF string बदलल्याने byte offsets सरकतात, पण `xref` table व `startxref` rebuild होत नाहीत. शिवाय PDF 1.5+ (`/ObjStm`) compressed PDFs वर `rotation_engine.js` एकतर `null` (`rename_tool`) किंवा unchanged bytes (`pdf_studio`) परत देतो.
3. **PDF Studio Overwrite, Dead Rust Command & Broken Button Label ([pdf_studio_ui.js:2419-2458](file:///e:/DocMitra/tools/pdf_studio/pdf_studio_ui.js#L2419-L2458)):**  
   - `saveOutputFile()` मध्ये `"Zero-Overwrite collision avoidance"` अशी comment आहे, पण खाली थेट `writeBinaryFile(destPath, bytes)` करून जुनी फाईल overwrite केली जाते!  
   - त्यानंतर `strip_windows_file_locks` हा Rust मध्ये नसलेला command call होतो.  
   - Line `2456` वर `btnStart.querySelector('span:last-child')` लिहिले आहे, पण HTML मध्ये शेवटचा child `<kbd>F8</kbd>` असल्यामुळे `#startCompressBtnText` कधीच `"Compressing..."` होत नाही.  
   - `Escape` दाबल्यास कोणतीही confirmation न विचारता queue clear होतो.
4. **Bulk Renamer `Delete` Key Trap ([rename_tool_ui.js:792-804](file:///e:/DocMitra/tools/rename_tool/rename_tool_ui.js#L792-L804)):**  
   `e.target.id !== 'inputRenameTarget'` असा अपवाद घातल्यामुळे, नाव type/edit करताना चुकून `Delete` key दाबली तर अक्षर delete होत नाही — ती संपूर्ण document file `Duplicate Files` फोल्डरमध्ये move होते!
5. **Bulk Renamer Silent Queue Wipe on Tab Switch ([src/ui/index.js:60-64](file:///e:/DocMitra/src/ui/index.js#L60-L64)):**  
   Renamer मधून दुसऱ्या tab वर (`Alt+2..6`) जाताच `renamerUI.handleClearQueue(true)` चालतो आणि सर्व loaded work न विचारता गायब होते.
6. **Bulk Renamer Ghost Presets & Document Desk Count Mismatch ([rename_tool_ui.js:2534-2535,7916-7928](file:///e:/DocMitra/tools/rename_tool/rename_tool_ui.js#L2534-L2535)):**  
   Live UI मध्ये `#customPresetMenu` मध्ये `['ADMISSION', 'EXTRA', 'MAHA DBT', 'SWAYAM DEENDAYAL YOJANA', 'CET CELL', 'EDUCATIONAL DOCUMENTS']` हे 4 deleted ghost presets अजून दिसतात; क्लिक केल्यास `handleSwitchActivePreset` silently return होतो. तसेच `updateMissingModal()` मध्ये `pending` फाईल्सचे `targetName` न तपासल्याने व `DOMICILE_CERTIFICATE` च्या नावामुळे `7 Present` असूनही `8 Missing (of 13)` किंवा `3 Present + 13 Missing` अशी विसंगती दिसते.
7. **Print Studio `Save Preset` Overwrite ([print-studio-ui.js:486-501](file:///e:/DocMitra/src/ui/print-studio-ui.js#L486-L501)):**  
   नवीन नाव विचारण्याऐवजी थेट active Master Preset (`ADMISSION`) queue मधील काही docs ने overwrite करतो.
8. **Document Register `Sync Rename`, Modal Arrow Leak & Premature Toast ([document_register_ui.js:535,1803-1845,6007-6011](file:///e:/DocMitra/tools/document_register/document_register_ui.js#L535-L540)):**  
   - `Sync Rename` जुने 9 legacy presets परत `masterRegistry` मध्ये घुसडतो.  
   - `PrintPreview`, `PdfCompletion`, `DocEditor`, किंवा `CustomPrompt` modal उघडा असताना `ArrowLeft/Right` ने मागचा student बदलतो, आणि या modals ला `Esc` close नाही.  
   - `Print / Save PDF` वर `Printed Rev #` toast Preview modal उघडण्याआधीच fire होतो (जर user ने Print Cancel केले तरी revision वाढलेले असते).

### 3.4 Sync Verification & Stray / Useless Text
- **Live Sync:** `Master Data Hub` (`masterRegistry`) मध्ये Student, Document, Preset किंवा Linking rule बदलल्यास `Bulk Renamer`, `Print Studio`, आणि `Document Register` मध्ये त्वरित live sync होते (`7/7` tests pass). पण `#settingsModal` चा मुख्य app शी **0% sync** आहे. तसेच `master-hub-ui.js` Excel export साठी थेट `window.documentRegisterUI?.engine` वर अवलंबून आहे (coupling).
- **Stray Text / Typos / Console Warnings (Live Verified):**
  - Document Register A4 पानावर **`LIST OF DOCUMENT (ORIGNAL)`** (`ORIGNAL` spelling चूक — live screenshot verified).
  - Top Header, Splash आणि About Us मध्ये **`100% Offline Localhost`** असा जुना मजकूर (आता Zero-Port Native Tauri app आहे, localhost server नाही).
  - Splash screen वर hardcoded **`v1.8.1`** (live app `v2.0.2` आहे) आणि `src-tauri/tauri.conf.json:4` मध्ये **`0.1.0`**.
  - Top Nav वर `PDF Studio` आणि `Image Studio` समोर **`🔒 Locked`** पिवळा tag दिसतो, जरी PDF Studio (Compress/Merge) चालू आहे.
  - `Settings -> About Us` मधील Keyboard Shortcuts मध्ये dead **`F9 Export Audit`** व **`Ctrl+S Save Batch`** दाखवले आहेत.
  - Bulk Renamer top bar मध्ये mock folder साठी **`STUDENT FOUND: — ✓ OK`** असे रिकाम्या नावासमोर हिरवा OK pill दिसतो.
  - `?test_mode=1` console मध्ये `cdn.tailwindcss.com` warning, missing `GlobalWorkerOptions.workerSrc` log, आणि `/api/serve-file` `404` + `InvalidPDFException` येतो.

---

## 4. UI / UX & Theme Consistency Audit

| घटक / नियम | सध्याची स्थिती व विसंगती | पुरावा (File / Live Check) |
|---|---|---|
| **Offline Tailwind CSS & Fonts (`CRITICAL`)** | Production desktop app अजूनही `https://cdn.tailwindcss.com` आणि Google Fonts CDN वापरते. Offline PC वर `ReferenceError: tailwind is not defined` येऊन संपूर्ण design व Material icons तुटतात. | `app/index.html:20-45` + Blocked-CDN test |
| **Dark Mode Contrast Break (`CRITICAL`)** | `tokens.css` मध्ये `html.dark` variables नाहीत आणि HTML मध्ये hardcoded `bg-white` वापरले आहे. Dark Mode ON करताच stage काळा होतो पण `#app-header`, sidebars व Master Hub पांढरेच राहतात, तर आतील `DocMitraDropdown` काळे होतात! | `tokens.css:6-103` + `11_dark_mode.png` |
| **Toast Placement Policy Mismatch** | `AGENTS.md` Rule 4.7 आणि `components.css:6-18` **Top-Right** toast सांगतात, पण `src/ui/toast.js:6-39` सर्व toasts **Bottom Black Bar** मध्ये दाखवतो. | `src/ui/toast.js` vs `AGENTS.md` |
| **Rule 8 Custom Dropdown Compliance** | Print Studio आणि Master Hub मध्ये `DocMitraDropdown` वापरला आहे, पण Bulk Renamer (`#customPresetBtn`), Missing Desk (`#modalPresetBtn`), आणि Doc Register (`#docregBtnPresetDropdown`) अजूनही जुने custom floating menus वापरतात. | `rename_tool_ui.js:2530`, `document_register.html:31` |
| **CSS Scoping & `build-ui.js` Gaps** | `print_studio.css` मध्ये `.print-studio-scope` नाही आणि `build-ui.js` ते mirror करत नाही; `document_register.css:1566-1807` मधील `@media print` नियम scope बाहेर असल्याने `header`, `footer`, `nav` globally लपवतात. | `build-ui.js`, `document_register.css:1651-1653` |
| **PDF Studio `Ready to connect` Contrast** | `Merge PDF` वर काळ्या bottom bar मध्ये `Tool Selected ×2 Ready to connect` चा गडद मजकूर पार्श्वभूमीत मिसळून अस्पष्ट दिसतो. | `04_pdf_merge.png` |

---

## 5. Strict Folder Separation & Clutter Audit ("Right Room for Right Item")

### 5.1 Mixed Responsibilities (चुकीच्या खोलीतील Files)
1. **Print Studio विखुरलेला आहे:** HTML `app/index.html` मध्ये, CSS `app/assets/css/print_studio.css` मध्ये, logic `src/modules/print-studio.js` मध्ये, आणि UI `src/ui/print-studio-ui.js` मध्ये आहे — हे सर्व एकत्र `tools/print_studio/` मध्ये असायला हवे.
2. **`tools/pdf_studio/` च्या root मध्ये 9 test scripts:** `test_pdf_studio_*.js/cjs` या सर्व फाईल्स `tools/pdf_studio/tests/` ऐवजी मुख्य folder मध्ये पडल्या आहेत.
3. **Cross-Tool Dependency (Rule 4.1 भंग):** `tools/document_register/document_register_logic.js:10` थेट `../rename_tool/rename_tool_logic.js` import करतो.
4. **Duplicate `rotation_engine.js`:** `tools/rename_tool/rotation_engine.js` आणि `tools/pdf_studio/rotation_engine.js` जवळपास एकसारखेच आहेत — हे `shared/` मध्ये हवे होते.
5. **Duplicate `src/js/` (`1.84 MB`):** `src/js/` मधील PDF.js आणि PDF-Lib फाईल्स `app/assets/js/libs/` शी SHA-256 byte-for-byte identical आहेत.

### 5.2 संपूर्ण Workspace Clutter & Bloat Inventory (`~295+ MB`)

| Folder / File | Files | Size (MB) | नेमके काय आहे व स्थिती |
|---|---|---|---|
| `DocMitra-Admin/` | 30 | **224.39 MB** | वेगळे Python Admin Keygen app व PyInstaller `build/` (`DocMitra` चा भाग नाही) |
| `releases/` | 5 | **30.02 MB** | जुने `2026-11-21` चे `v0.1.0` installers |
| `recycle_bin/` | 44 | **9.31 MB** | **⚠️ अतिशय महत्त्वाची ताकीद:** यात 13 जुन्या test scripts सोबत **`ANJALI SANTOSH GAVIT_SAFE_BACKUP/` (31 खऱ्या student scan JPG/PDF files)** आहेत! |
| `testsprite_tests/` | 52 | **7.78 MB** | 0-byte test stubs आणि मोठे `mcp.log` |
| `_archive/` | 22 | **7.59 MB** | जुने `server.exe`, `server.py`, `.bak` files आणि 17 duplicate `RENAME_TOOL_*` reports |
| `_recycle_bin/` | 67 | **3.53 MB** | Nov 21–22 चे जुने `backup_rename_tool_*` backups |
| `_design_ref/` | 11 | **2.90 MB** | सुरुवातीचे Stitch UI design mockups |
| `src/js/` | 3 | **1.84 MB** | `app/assets/js/libs/` मधील PDF libs च्या duplicate copies |
| `mockups/` | 15 | **0.54 MB** | जुने HTML/PNG mockups |
| `docs/` | 16 | **0.32 MB** | 13 जुने audit/test reports + `docs/reports/` |
| `scripts/` | 47 | **0.24 MB** | `publish-release.mjs` व 5 active tests सोडून ~40 Nov 20–21 चे one-off scripts |
| `_backup/` | 9 | **0.05 MB** | जुने backups |
| `cypress/` & `scratch/` | 12 | **0.05 MB** | न वापरलेले Cypress setup व तात्पुरती scratch फाईल |
| Dead `src/` & Python files | ~18 | **~0.35 MB** | `app-core.js`, `suite-hub.js`, न वापरलेले `src/libraries/*`, `error-codes.js`, `licensing-service.js`, `*/index.js`, `src/ui/{pdf-studio-ui,renamer-ui}.js`, `rename_tool.py`, `pdf_studio.py`, `__pycache__/` |
| Root & Asset Clutter | ~14+ | **~0.25 MB** | `TEST.md`, `RENAME_TOOL_PENDING_TASKS.md`, `GLOBAL_TOOL_COMPLETION_AGENTS.md`, `TOOL_FREEZE_REGISTRY.md`, `TOOL_PROTECTION_RULES.md`, `DocMitra_Master_Docs_And_Presets.xlsx`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `SYNC_GITHUB.bat`, `app/design_samples.html`, `app/assets/icons/{android,ios}/`, `config/document_presets.json` |

---

## 6. Clean Target Architecture & Naming Recommendations

Cleanup आणि refactoring नंतरची स्वच्छ, हलकी व modular रचना अशी असावी:

```text
DocMitra/
├── AGENTS.md                         # एकच master governance file (इतर duplicate rule .md एकत्र करून)
├── CHECKPOINT_LOG.md
├── package.json & package-lock.json  # फक्त npm वापरा (pnpm-lock.yaml काढा)
├── build-ui.js                       # src/ui/index.js + local Tailwind CSS + सर्व tools चे CSS mirror करणे
├── src-tauri/                        # Rust Tauri v2 backend (version build-info.js शी sync ठेवा)
├── shared/                           # फक्त cross-tool neutral utilities:
│   ├── dm_dropdown.js / .css
│   ├── native-bridge.js
│   ├── toast.js
│   └── pdf-rotation.js               # दोन्ही duplicate rotation_engine.js एकत्र करून PDFLib वर आधारित
├── src/
│   ├── core/                         # build-info.js, master-registry.js
│   ├── services/                     # native-bridge-service.js, updater-service.js, analytics-service.js, export-import-service.js
│   └── ui/                           # App Shell ONLY (index.js, navigation.js, modal.js, master-hub-ui.js, toast.js)
├── tools/
│   ├── rename_tool/                  # html, css, _logic.js, _ui.js, missing_documents_modal.js, tests/, README_LOCK.md
│   ├── pdf_studio/                   # html, css, _logic.js, _ui.js, compress_pro_engine.js, tests/, README_LOCK.md
│   ├── print_studio/                 # [MOVED FROM src/] html, css (.print-studio-scope), _logic.js, _ui.js, tests/, README_LOCK.md
│   └── document_register/            # html, css, _logic.js, _ui.js, tests/, README_LOCK.md
├── app/                              # फक्त production assets (local compiled Tailwind + Material Icons; no android/ios icons, no design_samples.html)
└── scripts/                          # publish-release.mjs + active integration tests फक्त
```

### नाव आणि मजकूर सुधारणा (Naming & Label Recommendations)
1. **Print Studio `Save Preset`** → **`Save as New Set Preset...`** (क्लिकवर नवीन नाव विचारणारा prompt उघडावा, थेट `ADMISSION` overwrite नको).
2. **Document Register `'LIST OF DOCUMENT (ORIGNAL)'`** → **`'LIST OF DOCUMENTS (ORIGINAL)'`**.
3. **Document Register `Settings`** → **`Layout Studio`** (थेट `#docregLayoutStudioModal` उघडावा; रिकामा `#docregMasterSettingsModal` काढा).
4. **Document Register `Sync Rename`** → हे बटण काढून टाका (सर्व काही आता Master Hub मधून auto-sync आहे).
5. **Header / Splash / About Us `"100% Offline Localhost"`** → **`"100% Offline Desktop Workstation"`**.
6. **Top Nav मधील `PDF Studio 🔒 Locked`** → निदान active sub-tools साठी `🔒 Locked` हा गोंधळात टाकणारा badge काढा.
7. **Bulk Renamer & Doc Register Zoom Bar (`- Fit + Fit`)** → zoom readout वर `100%` (किंवा `Fit` फक्त बटणावर आणि readout वर `%`) दाखवा जेणेकरून दोन वेळा `Fit` दिसणार नाही.

---

## 7. Final Decision Matrix (Actionable Keep / Fix / Remove Table)

| # | Item / Component | Decision | कारण व कृती (Marathi + English Explanation) | Risk Level |
|---|---|---|---|---|
| 1 | `src/core/master-registry.js`, `src/ui/master-hub-ui.js`, `shared/dm_dropdown.*`, `src-tauri/src/lib.rs` | **KEEP** | संपूर्ण App चा v2.0.0 single-source data brain (`7/7` pass), portal dropdown (`6/6` pass) आणि 17 Rust IPC commands व्यवस्थित चालू आहेत. | Low |
| 2 | `app/index.html` मधील `cdn.tailwindcss.com` व Google Fonts CDN | **FIX / MERGE** | **CRITICAL:** Offline PC वर संपूर्ण layout व icons तुटतात (`ReferenceError: tailwind is not defined`). Local compiled Tailwind CSS व local Material Symbols font bundle करा. | **High** |
| 3 | `tools/pdf_studio/compress_pro_engine.js` & `pdf_studio_ui.js` (Rotation + Image Modal) | **FIX / MERGE** | **180° Double Rotation + Image Modal Bug:** Disk rotation केल्यास `file.rotation` `0` ठेवा (किंवा एकच source ठेवा); `renderModalImage()` ला zoom/rotate जोडा; `rotateSingleFile:2093` वर `rotation: 0` काढा. | **High** |
| 4 | `compress_pro_engine.js:292-315` व दोन्ही `rotation_engine.js` | **FIX / MERGE** | **PDF `xref` Corruption + `/ObjStm` Failure + Duplicate File:** Regex byte replacement काढून `PDFLib` वापरा आणि दोन्ही `rotation_engine.js` एकत्र करून `shared/pdf-rotation.js` करा. | **High** |
| 5 | `src/ui/placeholders.js:33-50` & `pdf_studio_ui.js:2419-2458` | **FIX / MERGE** | `.tool-ribbon-btn` व जुने Print zoom listeners काढा (`Ready to connect` बंद होईल); `saveOutputFile()` मध्ये collision suffix check जोडा; dead `strip_windows_file_locks` काढा; `#startCompressBtnText` selector सुधारा; `Esc` clear ला confirm लावा. | **Medium** |
| 6 | `tools/rename_tool/rename_tool_ui.js:792-804` & `src/ui/index.js:60-64` | **FIX / MERGE** | `#inputRenameTarget` focused असताना `Delete` दाबल्यास अक्षर delete होऊ द्या (फाईल move करू नका); tab बदलल्यावर Renamer queue silently clear करू नका. | **High** |
| 7 | `rename_tool_ui.js:2534,7916` & `missing_documents_modal.js:27,629` | **FIX / MERGE** | 4 जुने ghost presets काढून `DocMitraDropdown` वापरा; `presentDocsSet` मध्ये `f.targetName` / canonical match सुधारा (Document Desk count mismatch fix होईल); Renamer zoom icons वेगळे करा. | **Medium** |
| 8 | `src/ui/print-studio-ui.js:486-501` (`Save Preset`) | **FIX / MERGE** | Active Master Preset (`ADMISSION`) overwrite करण्याऐवजी नवीन preset name विचारणारा prompt उघडा. | **High** |
| 9 | `tools/document_register/document_register_ui.js:4609,5606,5785` | **FIX / MERGE** | `'LIST OF DOCUMENT (ORIGNAL)'` -> `'LIST OF DOCUMENTS (ORIGINAL)'` typo सुधारा. | **Low** |
| 10 | `document_register_ui.js:535,1803-1845,6007` & `logic.js:10,2125` | **FIX / MERGE** | `Sync Rename` बटण व cross-tool import काढा; सर्व modals मध्ये `ArrowLeft/Right` थांबवा व `Esc` जोडा; `Printed Rev #` toast print preview नंतर दाखवा. | **Medium** |
| 11 | `document_register.html:31-68` & `Settings` button | **FIX / MERGE** | Custom preset menu ऐवजी `DocMitraDropdown` लावा; `Settings` वरून थेट `#docregLayoutStudioModal` उघडा. | **Medium** |
| 12 | `app/index.html` (`v1.8.1`, `"Localhost"`), `src/ui/modal.js`, `src/ui/settings-ui.js` | **FIX / MERGE** | Splash `v1.8.1`, `tauri.conf.json` `0.1.0`, व `"Localhost"` मजकूर सुधारा; 3 hidden rule tabs, duplicate listeners, `exportConfigBtn`, आणि `About Us`/`Backup` वरील dead footer बटणे काढा. | **Medium** |
| 13 | `app/assets/css/tokens.css`, `src/ui/toast.js`, `AGENTS.md` Rule 4.7 | **FIX / MERGE** | `html.dark` CSS variables जोडून Dark Mode contrast दुरुस्त करा; Toast Top-Right हवा की Bottom Bar ते Rule 4.7 शी align करा; `document_register.css` @media print scope करा. | **Medium** |
| 14 | Print Studio (`src/modules/print-studio.js`, `src/ui/print-studio-ui.js`, `app/assets/css/print_studio.css`) | **MOVE** | इतर tools प्रमाणे `tools/print_studio/` मध्ये एकत्र आणा, `.print-studio-scope` जोडा, `build-ui.js` मध्ये mirror करा, आणि जुना V1 मराठी कोड (`:61-1007`) delete करा. | **Medium** |
| 15 | `tools/pdf_studio/test_pdf_studio_*.js/cjs` (9 root scripts) | **MOVE** | Root मधून हलवून `tools/pdf_studio/tests/` मध्ये ठेवा. | **Low** |
| 16 | `recycle_bin/ANJALI SANTOSH GAVIT_SAFE_BACKUP/` (31 student scan files) | **MOVE** | **अत्यंत महत्त्वाचे:** `recycle_bin/` delete करण्यापूर्वी या 31 खऱ्या student scan files तुमच्या वैयक्तिक backup folder मध्ये सुरक्षित हलवा! | **High (if deleted)** |
| 17 | `DocMitra-Admin/` (`224.39 MB`) | **MOVE** | हे वेगळे Python Admin app असल्यामुळे वेगळ्या Git repository मध्ये हलवा. | **Low** |
| 18 | Unreachable Modals & Dead JS (`#modalRenameSettings`, `#modalAddLinkRule`, `#modalAddDocument`, `#printStudioSettingsModal`, `#printDocEditorModal`, `#docregPanelStudents`, `#docregPanelPresets`, `_generateAndSaveA4Pdf`, `#docregPdfCompletionModal`, 75+ dead DOM bindings) | **SAFE TO DELETE** | Master Hub व Native Print मुळे निरुपयोगी झालेले ~3,500+ dead HTML/JS lines काढून टाका. | **Low** |
| 19 | `src/core/app-core.js`, `src/modules/suite-hub.js`, न वापरलेले `src/libraries/*`, `error-codes.js`, `error-code-service.js`, `licensing-service.js`, `*/index.js`, `src/ui/{pdf-studio-ui,renamer-ui}.js`, `src/js/` (`1.84 MB`) | **SAFE TO DELETE** | 0 imports असलेल्या जुन्या v1 files आणि `app/assets/js/libs/` च्या duplicate copies. (`rename_tool_ui.js:7606` fallback path तपासून काढा). | **Low** |
| 20 | `tools/rename_tool/rename_tool.py`, `tools/pdf_studio/pdf_studio.py`, `_archive/`, `_backup/`, `_recycle_bin/`, non-student `recycle_bin/`, `releases/`, `testsprite_tests/`, `mockups/`, `_design_ref/`, `scratch/`, `docs/reports/`, जुने Nov 20–21 `scripts/`, `pnpm-lock.yaml`, `app/design_samples.html`, `app/assets/icons/{android,ios}/`, root मधील duplicate `.md` files | **SAFE TO DELETE** | ~60+ MB जुना कचरा, जुने installers व duplicate reports स्वच्छ करा (**फक्त `ANJALI SANTOSH GAVIT_SAFE_BACKUP/` बाहेर काढल्यानंतरच `recycle_bin/` delete करा**). | **Low** |
