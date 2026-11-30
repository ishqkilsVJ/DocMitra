# 🔒 LOCKED TOOL: Document Register (`tools/document_register/`)

> [!IMPORTANT]
> **PRODUCTION SEALED & FROZEN (CP-076 Verified 100%)**  
> **Status:** `LOCKED`  
> **Milestone Tag:** `CP-076` (Deomogra Nursing School Document Checklist Adaptation, 4mm Inset Double Border A4 Sheet, Circular Serial Badge #45, Student Photo Box, 4-Column Table, Dual In-Sheet 2-Way Sync, Fast Student Dropdown, Batch Print All Students)  
> **Verification Gate:** 100% Dual-MCP Automated QA (Playwright MCP E2E + Chrome DevTools MCP 0 Console Errors)  
> **Lock Lifecycle:** Enforced under `AGENTS.md` (RULE 3 & RULE 4).  
> No edits or modifications may be made to any file in `tools/document_register/` without explicit authorization (`UNLOCK DOCUMENT_REGISTER`).

---

## 1. Tool Status & Boundary
- **Status:** **STRICTLY LOCKED & SEALED (CP-076 Complete)**
- **Boundary:** Self-contained module folder containing logic, UI controllers, styles, markup, and PRD.
- **Dependencies:** Consumes only common utilities from `shared/` (`toast.js`, `native-bridge.js`) and inherits default presets from `tools/rename_tool/`.
- **Style Isolation:** All styles in `document_register.css` are strictly scoped under `.document-register-scope` to prevent stylesheet leakage into other DocMitra tools.

---

## 2. File Manifest
| File | Role | Description |
| :--- | :--- | :--- |
| `document_register_logic.js` | Business Logic | Roster management, persistence, dynamic CSV/Excel engine, category presets, Deomogra defaults, revision tracking |
| `document_register_ui.js` | UI Manager | Workstation controller, checklist table, Deomogra live A4 preview, in-sheet 2-way sync, batch printing |
| `document_register.css` | Scoped Stylesheet | Strict `.document-register-scope` styles, Deomogra A4 sheet geometry, double border, and `@media print` engine |
| `document_register.html` | DOM Template | Workstation markup, fast dropdown, batch printing actions, and modals (0 dummy data, 100% English admin UI) |
| `DOCUMENT_REGISTER_PRD.md` | Specification | Product requirements, workflows, and data schemas |
| `README_LOCK.md` | Governance | Isolation boundaries, verification status, and lock lifecycle |

---

## 3. Verified Working Features
- [x] **Authentic Deomogra A4 Sheet Layout (Choice 1-B):** 4mm inset double border, top-left logo (24mm), top-right circular School/Serial badge `#45` (14mm circle), 3-line header (school name, document title, batch year), student photo box (22mm x 26mm), bullet details block.
- [x] **4-Column Document Table:** `SR.NO | NAME OF DOCUMENT | OK | Remark` with fixed columns, bold document titles, centered checkmarks, and editable remarks.
- [x] **Dual In-Sheet 2-Way Real-Time Sync (Choice 2-A):** Direct editing on the A4 page updates student name, roll number, Aadhaar number, admission date, document titles, OK status, and remarks with instantaneous two-way sync to the Bento workstation checklist and LocalStorage.
- [x] **Batch Print All Students (Choice 3-A):** 1-click batch printing sending all enrolled students' A4 sheets to `window.print()` sequentially with `page-break-after: always;` and zero application chrome.
- [x] **Fast Student Dropdown & Controls:** Instant dropdown switcher in workstation ribbon, plus inline School No. (`#45`) and Academic Batch Year (`2026-27`) inputs.
- [x] **Student Roster Modal & Bulk Intake:** Quick copy-paste multi-line student intake with auto-prefix stripping and sequential admission numbering.
- [x] **Dynamic Excel / CSV Export & Import:** Dynamic RFC 4180 UTF-8 BOM CSV template generation matching active enabled receipt fields; resilient header mapping import.
- [x] **Save & Print Engine:** Saves persistent records to storage, increments revision number, and triggers native print dialog with scoped `@media print` CSS.
- [x] **100% Dual-MCP Automated QA:** Playwright MCP E2E verified + Chrome DevTools MCP 0 console errors verified.
