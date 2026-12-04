# 🔒 DocMitra Architectural Rulebook (`AGENTS.md`)

> **MANDATORY POLICY FOR ALL AI AGENTS & CONTRIBUTORS**  
> Applies to all modules (`rename_tool`, `pdf_studio`, `image_studio`, `print_studio`, `followup_desk`).  
> For dedicated Rename Tool work, agents MUST ALSO follow [`RENAME_TOOL_AGENT.md`](file:///e:/DocMitra/tools/rename_tool/docs/RENAME_TOOL_AGENT.md).  
> Governed by the DocMitra Master Tool Workflow: [`docmitra-tool-workflow`](file:///e:/DocMitra/.agents/skills/docmitra-tool-workflow/SKILL.md).

---

## 📊 RULE 1 — Mandatory Live Task Tracker (ALWAYS ON)
- For EVERY user request (whether 2 steps or 25 steps), ALWAYS initialize and update Antigravity's built-in **Live Task/Checklist Tracker** (`update_steps`) before writing code or running commands.
- Break the task into clear numbered steps (e.g., `1/5`, `2/5`...) so the user can visually track completed (`✓`) and active steps in real time. Never skip this.

---

## 🎯 RULE 2 — Mandatory Interactive Clickable Grill Mode (`ask_question` UI — Zero-Typing Mode)
- NEVER jump directly into code (unless user explicitly says `"skip grilling"` or `"direct implementation"`).
- **STRICT BAN on Plain-Text MCQ Lists:** NEVER print multiple-choice questions (`1. [A] [B] [C] [D]`) as plain markdown text in chat requiring the user to manually type `"1-A, 2-B"`.
- **Mandatory Built-In Clickable UI (`ask_question`):** Whenever clarification, design choices, or confirmations are needed, ALL agents MUST invoke Antigravity's built-in interactive clickable questionnaire tool **`ask_question`** so the user can simply click choices and click Next/Submit with **zero typing**.
- Format each `ask_question` call cleanly:
  - Write **2–4 focused questions** in **Simple Marathi + important English keywords** (सोपी मराठी + इंग्लिश शब्द Mix — short, clear sentences).
  - Include a **concise real-world example (`उदा. ...`)** inside each question so the impact of the choice is immediately clear.
  - Provide **2–4 concrete unnumbered options** per question in concise Marathi/English mix (the UI adds numbering and an `'Other'` option automatically).
  - Always place the safest/best choice **first**, prefixed with **`(Recommended)`**.
- *(Fallback ONLY if `ask_question` is literally unavailable in the current chat environment: explicitly inform the user about the missing UI tool instead of silently falling back to long plain-text quizzes.)*

---

## 🔒 RULE 3 — Clickable Lock ➔ Unlock ➔ Re-Lock Lifecycle
- Inspect `tools/<tool_name>/README_LOCK.md` before touching any file inside `tools/<tool_name>/`.
- **ZERO Manual Unlock Typing:** NEVER ask the user to manually type commands like `UNLOCK DOCUMENT_REGISTER` or `UNLOCK PDF_STUDIO`.
- If `tools/<tool_name>/README_LOCK.md` is `LOCKED` or `FROZEN`, STOP and ask for unlock authorization via **`ask_question`** — either as the **final clickable question inside the Grill Mode `ask_question` quiz** or as a direct clickable approval step:
  - Question: `🔒 Tool Lock Confirmation: tools/<tool_name>/ अनलॉक करायचे का?`
  - Option 1: `🔓 Yes — Unlock <TOOL_NAME> & Proceed`
  - Option 2: `🔒 No — Keep <TOOL_NAME> Locked`
- Clicking `🔓 Yes — Unlock <TOOL_NAME> & Proceed` (or clicking **`Proceed`** on an executable Plan card) is valid and sufficient unlock authorization—zero manual typing required.
- Immediately after Dual-MCP verification passes, update `README_LOCK.md` back to `LOCKED` and confirm in the final response.

---

## 🏛️ RULE 4 — Strict Single-Tool Isolation & UI Quality
1. **Single Tool Boundary:** Edit ONLY files inside `tools/<target_tool>/`. Zero changes to other frozen tools (`pdf_studio`, etc.) or neutral `shared/` files.
2. **App Shell & Shared Code Guard:** Shared files (`shared/`, `app/index.html`, `src/ui/index.js`) may only have forwarder shims or mounting links added; tool-specific business logic must NEVER be scattered into shared files.
3. **"One Folder Per Tool" Containment:** Any new file, helper script, or test created for a tool MUST be placed strictly inside that tool's folder (`tools/<tool_name>/`).
4. **100% English Production UI:** Production UI must remain 100% professional administrative English. Marathi is strictly reserved for user chat and documentation.
5. **Zero Dummy Student Data:** DOM templates must initialize cleanly with real empty states.
6. **Scoped CSS:** All styling must be strictly scoped under the `.<tool_name>-scope` namespace.
7. **Unified Suite-Wide Toast Policy (Bottom Action Bar):** All tools (`rename_tool`, `pdf_studio`, `print_studio`, `document_register`, Master Data Hub, and any future modules) must strictly route all notifications through `import { toast } from '../../shared/toast.js'` or `window.DocMitraToast`. Toasts must render exclusively inside the dark **Bottom Action Bar** (`.bottom-toast-slot`) with bright high-contrast colors (`#ffffff` / `#e2e8f0` on `#0f172a`) across both Light and Dark mode, anti-stacking (max 1 visible), and smart in-place counter merging (`×N`). Never re-introduce duplicate `src/ui/toast.js` implementations or Top-Right conflicts.

---

## 🚀 RULE 5 — Auto-Deploy, Cleanup & Numbered Checkpoints
1. **Immediate Software Update:** After tool modifications and tests pass 100%, compile UI with `node build-ui.js`, build release with `cargo build --release` (or `cargo tauri build`), and deploy directly to `C:\Users\USER\AppData\Local\DocMitra\app.exe`.
2. **Clean Workspace:** Move any temporary or junk files to Recycle Bin (never leave clutter). Never delete existing project or user files without explicit approval.
3. **Auto-Checkpoint Rule:** Record a sequential Git Checkpoint (`CP-001`, `CP-002`, ...) in [`CHECKPOINT_LOG.md`](file:///e:/DocMitra/CHECKPOINT_LOG.md) with Checkpoint ID, Date/Time, Module Name, Git Commit Hash, and a 1-line clean working summary so any future issue can be rolled back in 1 command.
4. **1-Command Rollback Rule:** If any future change introduces bugs or regressions, upon user request, the agent MUST safely archive broken commits into a backup branch (`rollback-archive/<commit>`), reset `master` to the target checkpoint tag (`git reset --hard CP-XXX`), and verify the restored build.
5. **GitHub Cloud Auto-Backup & Release Sync (`1-Click In-App Update`):** After recording each checkpoint tag, bump `src/core/build-info.js`, immediately sync latest commits and tags to GitHub (`git push origin main --tags`), AND run `node scripts/publish-release.mjs CP-XXX "<summary>"` so `github.com/ishqkilsVJ/DocMitra/releases/latest` always serves the compiled `DocMitra-app.exe` for all remote PCs (`Settings -> About Us -> Check for Updates`).

---

## 🧪 RULE 6 — Mandatory Dual-MCP Automated QA Gate (ALWAYS ON)
After EVERY code change, UI tweak, feature addition, or bug fix across ANY DocMitra module (before building `app.exe`, re-locking, or presenting a completion report):
1. **Run Playwright MCP (Functional & UI E2E Test):**
   - Automatically test all modified user flows, clicks, inputs, modals, and edge cases using **Playwright MCP**.
2. **Run Chrome DevTools MCP (Console, Network & Layout Inspection):**
   - Automatically inspect the live app using **Chrome DevTools MCP** to guarantee **0 console errors**, **0 uncaught runtime exceptions**, **0 broken network/IPC calls**, and clean DOM/layout rendering.
   - Verify 6 QA Layers: (1) Dynamic DOM discovery, (2) Real click/typing/focus + shortcuts, (3) Edge cases/rapid clicks/Escape dismiss, (4) 0 console errors & valid IPC, (5) 0 pixel overlap & proper modal z-index layering, (6) Persistence across reload (or CDP `127.0.0.1:9222` on installed `app.exe` when testing desktop binary).
3. **Strict Pass-Only Approval Gate:**
   - NEVER present a task as "Done", NEVER deploy `app.exe`, and NEVER re-lock a tool until **BOTH Playwright MCP and Chrome DevTools MCP pass 100%**.
   - Always include a short **Dual-MCP Verification Report** (Playwright: PASS/FAIL + Chrome DevTools: 0 Console Errors) in the final Marathi summary.
   - This is a permanent global rule—execute it automatically every time without asking the user.

---

## 🔒 RULE 7 — RENAME_TOOL_LOCKED Governance Policy (Strict Production Freeze)
- The Bulk Document Renamer (`tools/rename_tool/`) is **100% PRODUCTION SEALED & FROZEN** under checkpoint `CP-042`.
- All development on the Rename Tool is strictly terminated; zero modifications, feature additions, or refactors are permitted in `tools/rename_tool/` unless explicitly approved by the user via clickable **`ask_question`** confirmation (`🔓 Yes — Unlock RENAME_TOOL & Proceed`) or clicking **`Proceed`** on a Plan card.
- Active development focus is now permanently transitioned to active tools requested by the user (`pdf_studio`, `document_register`, etc.).

---

## 🎨 RULE 8 — Global Custom Dropdown Standard (`DocMitraDropdown` Mandatory Policy)
- **Raw/unstyled native browser `<select>` UIs are strictly BANNED across the entire DocMitra Suite.**
- Every dropdown across ALL existing and future modules (Presets, Student selectors, Year/Category filters, Print/Table styles, Layout Studio controls, Settings Modals, Master Data Hub, and any upcoming tools) MUST use the unified shared **`DocMitraDropdown`** component (`shared/dm_dropdown.js` + `shared/dm_dropdown.css`) so the entire workstation maintains a crisp, uniform Administrative Bento look.
- `DocMitraDropdown.observe(document.body)` + `enhanceAll()` keeps underlying `<select>` values and native `change` event listeners 100% intact via zero-regression sync, automatically provides portal layering (`z-index: 99999`), viewport smart flip, keyboard navigation (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), and sticky live search whenever options exceed `8`.


