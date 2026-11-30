# 🔒 LOCKED TOOL: Document Register (`tools/document_register/`)

> [!IMPORTANT]
> **PRODUCTION SEALED & FROZEN (CP-075 Verified 100%)**  
> **Status:** `LOCKED`  
> **Milestone Tag:** `CP-075` (Document Register Architecture, Student Roster Intake, Dynamic CSV Engine, Live A4 Receipt Preview, Save & Print)  
> **Verification Gate:** 100% Dual-MCP Automated QA (Playwright MCP E2E + Chrome DevTools MCP 0 Console Errors)  
> **Lock Lifecycle:** Enforced under `AGENTS.md` (RULE 3 & RULE 4).  
> No edits or modifications may be made to any file in `tools/document_register/` without explicit authorization (`UNLOCK DOCUMENT_REGISTER`).

---

## 1. Tool Status & Boundary
- **Status:** **STRICTLY LOCKED & SEALED (CP-075 Complete)**
- **Boundary:** Self-contained module folder containing logic, UI controllers, styles, markup, and PRD.
- **Dependencies:** Consumes only common utilities from `shared/` (`toast.js`, `native-bridge.js`) and inherits default presets from `tools/rename_tool/`.
- **Style Isolation:** All styles in `document_register.css` are strictly scoped under `.document-register-scope` to prevent stylesheet leakage into other DocMitra tools.

---

## 2. File Manifest
| File | Role | Description |
| :--- | :--- | :--- |
| `document_register_logic.js` | Business Logic | Roster management, persistence, dynamic CSV/Excel engine, category presets, revision tracking |
| `document_register_ui.js` | UI Manager | Workstation controller, checklist table, live A4 receipt preview, modals, and Save & Print |
| `document_register.css` | Scoped Stylesheet | Strict `.document-register-scope` styles and dedicated `@media print` A4 engine |
| `document_register.html` | DOM Template | Workstation markup, modals, and receipt containers (0 dummy data, 100% English admin UI) |
| `DOCUMENT_REGISTER_PRD.md` | Specification | Product requirements, workflows, and data schemas |
| `README_LOCK.md` | Governance | Isolation boundaries, verification status, and lock lifecycle |

---

## 3. Verified Working Features
- [x] **Student Roster Modal & Bulk Intake:** Quick copy-paste multi-line student intake with auto-prefix stripping and sequential admission numbering.
- [x] **Dynamic Excel / CSV Export & Import:** Dynamic RFC 4180 UTF-8 BOM CSV template generation matching active enabled receipt fields; resilient header mapping import.
- [x] **Student Photo Picker:** Base64 auto-compression (≤ 80 KB) and real-time embedding in candidate profile and live receipt.
- [x] **Document Checklist & Category Presets:** Built-in category presets (`MAHA DBT`, `SWAYAM`, `CET CELL`, `ST`, `OBC`, `OPEN`, `GNM 2026`) plus 1-click Rename Tool checklist synchronization.
- [x] **Interactive Checklist Workstation:** Tickmark auto-dates, inline document rename, up/down reordering, status selection, remarks, and "+ Add Document" inline bar.
- [x] **Template Designer & College Letterhead:** Editable college name, address, academic year, logo upload & positioning (Left, Center, Right), dynamic student field toggles, and signature blocks.
- [x] **Live A4 Receipt Preview:** Real-time reactive rendering supporting both Single Full A4 and Split 2-in-1 Dual Copy (College Copy + Student Copy).
- [x] **Save & Print Engine:** Saves persistent records to storage, increments revision number, and triggers native print dialog with scoped `@media print` CSS.
- [x] **100% Dual-MCP Automated QA:** Playwright MCP E2E verified + Chrome DevTools MCP 0 console errors verified.
