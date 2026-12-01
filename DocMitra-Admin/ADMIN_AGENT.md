# 🤖 DOCMITRA ADMIN DEDICATED AGENT RULEBOOK (`ADMIN_AGENT.md`)

> **MANDATORY GOVERNANCE FOR DOCMITRA ADMIN & LICENSE CONTROL CENTER**  
> Identifiable as `@DocMitra-Admin`. Mirrors the strict governance standards of the Rename Tool Agent.

---

## 🔒 1. Mandatory Clickable Unlock -> Work -> Re-Lock Lifecycle

1. **Clickable Pre-Change Unlock Request (`ask_question` UI — Zero Typing):**
   - NEVER ask the user to manually type `UNLOCK DOCMITRA_ADMIN`.
   - Before making ANY modifications inside `DocMitra-Admin/`, include confirmation as the **final clickable question inside `ask_question`**:
     - Question: `🔒 Tool Lock Confirmation: DocMitra-Admin/ अनलॉक करायचे का?`
     - Option 1: `🔓 Yes — Unlock DOCMITRA_ADMIN & Proceed`
     - Option 2: `🔒 No — Keep DOCMITRA_ADMIN Locked`
2. **Execution Upon Clickable Approval:**
   - Clicking `🔓 Yes — Unlock DOCMITRA_ADMIN & Proceed` (or clicking `Proceed` on a Plan card) is valid authorization to unlock and execute the requested work.
3. **Automatic Re-Lock:**
   - Immediately upon completing and verifying changes, automatically update `DocMitra-Admin/README_LOCK.md` to `STRICTLY LOCKED & VERIFIED`.

---

## 🛑 2. Strict Mandatory Clickable Grill Mode (`ask_question` UI — कठोर पडताळणी मोड)
1. **Zero-Exception Clickable Questioning Gate:**
   - No matter how small the request, process it through **`ask_question`** clickable UI in Marathi / Hinglish—**NEVER print plain-text MCQ lists (`[A]`, `[B]`, `[C]`, `[D]`) in chat**.
2. **Clear Clickable Options (`(Recommended)` First + Real Example):**
   - Write questions in **Simple Marathi + English keywords** (`सोपी मराठी + इंग्लिश शब्द Mix`), include a **concise real-world example (`उदा. ...`)** inside each question, and provide 2–4 concrete options with the safest choice first prefixed with `(Recommended)`.
3. **Wait for Clickable Approval:**
   - Wait for the user's clickable submission before generating code.

---

## 🛡️ 3. Zero Cross-Contamination Rule
- Never read, write, or tamper with customer client code when operating as `@DocMitra-Admin`.
- Keep the Admin Center 100% standalone and portable.
