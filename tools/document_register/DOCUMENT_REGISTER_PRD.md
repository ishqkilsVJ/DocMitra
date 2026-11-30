# 📄 Product Requirements Document: Document Register (`tools/document_register/`)

## 1. Overview
The **Document Register** (Document Submission & Acknowledgement Receipt System) is a dedicated administrative module within the DocMitra Suite designed for college admission desks, verification officers, and clerk workstations across Maharashtra.

It provides a unified workstation to:
1. Maintain a persistent student intake roster with quick copy-paste intake and dynamic CSV/Excel import/export.
2. Select or customize document checklists based on category presets (MAHA DBT, SWAYAM, ST, OBC, OPEN, GNM 2026), inheriting standard checklists from the Bulk Document Renamer.
3. Manage checklist states with instant tickmarks, automatic date stamps, inline renaming, and remarks.
4. Customize college letterheads, logos, student fields, and signature blocks.
5. Render a real-time live preview of the official A4 receipt and execute `Save & Print` in 1 click.

---

## 2. Core Functional Requirements

### A. Student Roster & Bulk Intake
- **Quick Copy-Paste Intake:** Clerks can paste a multi-line list of student names. The engine strips leading serial numbers and generates sequential admission numbers.
- **Dynamic Excel / CSV Export & Import:**
  - **Export Template:** Generates an RFC 4180 UTF-8 BOM CSV matching the fields enabled in Template Designer.
  - **Import CSV:** Maps incoming headers dynamically to student fields and populates the roster.
- **Photo Picker:** Per-student photo upload compressed to Base64 (≤ 80 KB) for 100% offline portability.
- **Persistent State:** Per-student checklist state, revision number, and submission dates are retained in local storage.

### B. Category Presets & Document Checklist
- **Presets Available:** `MAHA DBT`, `SWAYAM DEENDAYAL YOJANA`, `CET CELL ADMISSION`, `ST CATEGORY`, `OBC CATEGORY`, `OPEN CATEGORY`, `GNM BATCH 2026`.
- **Rename Tool Sync:** 1-click import of presets from `DEFAULT_CHECKLISTS_DATA` in `tools/rename_tool/`.
- **Interactive Checklist:**
  - Ticking a checkbox auto-stamps today's date (`YYYY-MM-DD`).
  - Inline rename for document titles.
  - Up (`▲`) and Down (`▼`) reordering controls.
  - Status select: `Original`, `Attested Copy`, `Self Attested`, `Pending`.
  - Date input and Remarks field.
  - Delete row and `+ Add Document` bar.
  - `Edit All Documents` bulk modal.

### C. Template Designer & Settings
- **College Header:** Editable College Name, Subtitle/Affiliation, Address, Academic Year.
- **College Logo:** Upload image, delete, and choose alignment (`Left`, `Center`, `Right`).
- **Dynamic Student Fields:** Toggles for Admission No, Roll No, Student Name, Category, Date of Birth, Aadhaar No, PAN No, Mobile, Course.
- **Signature Blocks:** Toggles and labels for Candidate's Signature, Clerk / Receiver Signature (with custom clerk name), and Principal / Authority Signature.
- **Layout Mode:** Single Full A4 Copy vs Dual Split 2-in-1 Copy (with cutting guide line).

### D. Live A4 Receipt Preview & Print Engine
- Live reactive rendering updating on every user action.
- Dedicated `@media print` CSS enforcing clean A4 portrait layout, hiding all application chrome and toolbar elements, and guaranteeing crisp 300 DPI printer output.
- `Save & Print`: Persists student submission record, increments revision number, and triggers `window.print()`.

---

## 3. Data Schema & Storage Keys
- `docmitra_docreg_students`: Array of student objects (`id`, `name`, `admissionNo`, `rollNo`, `category`, `dob`, `aadhaarNo`, `mobile`, `course`, `photoDataUrl`).
- `docmitra_docreg_settings`: Template and letterhead configuration.
- `docmitra_docreg_presets`: Category preset definitions mapping preset names to string arrays of document titles.
- `docmitra_docreg_records`: Submission records keyed by `${studentId}_${presetName}` containing documents array and revision number.
- `docmitra_docreg_active_student_id`: ID of currently selected student.
- `docmitra_docreg_active_preset`: Name of currently selected preset.
