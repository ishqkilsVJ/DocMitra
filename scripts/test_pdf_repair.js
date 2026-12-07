/**
 * Unit & Contract Tests for Universal Govt-Portal PDF Sanitizer, Protection Remover & Repair Engine (CP-143)
 * Verifies:
 *   1. Threat & corruption detection (/Encrypt, /JavaScript, /OpenAction, /URI, /AcroForm, /XFA, /Sig, /ObjStm, leading junk, multi-%%EOF, spoofed image)
 *   2. Zero false positives on clean JPEG-stream PDFs (even when binary JPEG contains '/JS' or '/AA' bytes)
 *   3. Pure ISO %PDF-1.4 builder & header/trailer repair
 *   4. Native bridge auto-sanitization on renameNativeFile, moveNativeFile & writeBinaryFile
 *   5. Bulk Renamer & PDF Studio integration contracts (incl. <= Target KB sanitization)
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import {
  inspectPdfHealth,
  trimPdfHeaderAndTrailer,
  buildCleanIsoPdfFromJpegs,
  sanitizeAndRepairPdfBytes,
  repairPdfToPure14
} from '../shared/pdf-repair.js';
import {
  renameNativeFile,
  writeBinaryFile
} from '../src/services/native-bridge-service.js';

const ROOT = process.cwd();
const enc = new TextEncoder();

console.log('🧪 Starting Universal PDF Repair & Protection Removal Tests (CP-143)...\n');

// Test 1: Threat Detection for Malicious/Protected Portal Rejection Cases
console.log('Test 1: Threat, Protection & Structural Defect Detection');
const maliciousPdf = enc.encode(
  'GARBAGE_PREFIX%PDF-1.6\n1 0 obj\n<< /Type /Catalog /OpenAction 2 0 R /AcroForm << /XFA 3 0 R >> >>\nendobj\n' +
  '2 0 obj\n<< /S /JavaScript /JS (app.alert(1)) /URI (http://evil) >>\nendobj\n' +
  '3 0 obj\n<< /Encrypt 4 0 R /Type /Sig /ByteRange [0 1 2 3] >>\nendobj\n%%EOF\n%%EOF\nTRAILING_BYTES_HERE'
);
const h1 = inspectPdfHealth(maliciousPdf);
assert.strictEqual(h1.needsRepair, true, 'PDF with junk prefix, threats, encryption & multi-EOF MUST require repair');
assert.strictEqual(h1.encrypted, true, 'Must detect /Encrypt protection');
assert(h1.threats.includes('/JavaScript') && h1.threats.includes('/JS'), 'Must detect /JavaScript & /JS');
assert(h1.threats.includes('/OpenAction') && h1.threats.includes('/URI'), 'Must detect /OpenAction & /URI');
assert(h1.threats.includes('/AcroForm') && h1.threats.includes('/XFA'), 'Must detect /AcroForm & /XFA');
assert(h1.threats.includes('/Sig') && h1.threats.includes('/ByteRange'), 'Must detect digital signature tags');
assert(h1.reasons.includes('leading-junk-bytes'), 'Must detect leading junk before %PDF-');
assert(h1.reasons.includes('multiple-eof-incremental'), 'Must detect incremental multiple %%EOF');

// Spoofed JPEG saved as .pdf
const spoofedJpg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0xFF, 0xD9, 0x00, 0x00]);
const hSpoof = inspectPdfHealth(spoofedJpg);
assert.strictEqual(hSpoof.needsRepair, true);
assert.strictEqual(hSpoof.spoofedType, 'image/jpeg', 'Must detect JPEG disguised with .pdf extension');
console.log('  ✓ Malicious tags, /Encrypt, multi-%%EOF, leading junk & spoofed JPEG detected accurately.');

// Test 2: Clean ISO %PDF-1.4 Builder & Zero False Positives on Binary JPEG Entropy
console.log('\nTest 2: Clean ISO %PDF-1.4 Builder & Binary Stream False-Positive Guard');
// Craft JPEG bytes whose entropy payload deliberately contains '/JS' (2F 4A 53) & '/AA' (2F 41 41)
const fakeJpegPayload = new Uint8Array([
  0xFF, 0xD8, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x64, 0x00, 0x64, 0x03,
  0x2F, 0x4A, 0x53, 0x2F, 0x41, 0x41, 0x2F, 0x55, 0x52, 0x49, 0xFF, 0xD9
]);
const cleanBuilt = buildCleanIsoPdfFromJpegs([{ bytes: fakeJpegPayload, width: 100, height: 100 }]);
const cleanHealth = inspectPdfHealth(cleanBuilt);
assert.strictEqual(cleanHealth.validPdfHeader, true, 'Built PDF must start at byte 0 with %PDF-1.');
assert.strictEqual(cleanHealth.eofCount, 1, 'Built PDF must have exactly 1 %%EOF');
assert.strictEqual(cleanHealth.threats.length, 0, 'Binary JPEG entropy must NOT trigger dictionary threat false positives');
assert.strictEqual(cleanHealth.needsRepair, false, 'Clean built PDF must pass with needsRepair === false');
console.log('  ✓ Clean %PDF-1.4 output & binary JPEG false-positive guard verified.');

// Test 3: Header/Trailer Auto-Trim Repairs Wrapped PDF
console.log('\nTest 3: Leading Junk & Trailing Garbage Trimming');
const junkLead = enc.encode('JUNK_HDR');
const junkTrail = enc.encode('EXTRA_TRAILING_JUNK_DATA');
const wrappedClean = new Uint8Array(junkLead.length + cleanBuilt.length + junkTrail.length);
wrappedClean.set(junkLead, 0);
wrappedClean.set(cleanBuilt, junkLead.length);
wrappedClean.set(junkTrail, junkLead.length + cleanBuilt.length);
const trimmedRes = await sanitizeAndRepairPdfBytes(wrappedClean);
assert.strictEqual(trimmedRes.repaired, true, 'Wrapped PDF must be repaired');
assert.strictEqual(inspectPdfHealth(trimmedRes.bytes).needsRepair, false, 'Repaired PDF must be 100% portal-clean');
console.log('  ✓ Header/trailer repair produces valid zero-threat PDF.');

// Test 4: Native Bridge Auto-Sanitize on Rename & WriteBinaryFile
console.log('\nTest 4: Native Bridge Write & Rename Automatic PDF Sanitization');
const writes = [];
const origWindow = global.window;
global.window = {
  location: { search: '' },
  __TAURI__: {
    core: {
      invoke: async (cmd, args) => {
        if (cmd === 'write_binary_file') {
          writes.push({ path: args.path, bytes: new Uint8Array(args.bytes) });
          return true;
        }
        if (cmd === 'read_binary_file') {
          return Array.from(wrappedClean);
        }
        if (cmd === 'rename_native_file') {
          return {
            success: true,
            oldPath: args.oldPath,
            path: args.oldPath.replace(/[^\\/]+$/, args.newName),
            newName: args.newName
          };
        }
        return null;
      }
    }
  }
};

// writeBinaryFile on a wrapped/dirty PDF must auto-clean before invoking Rust write
const wrRes = await writeBinaryFile('E:/Test/student_doc.pdf', wrappedClean);
assert.strictEqual(wrRes.success, true);
assert.strictEqual(writes.length, 1);
assert.strictEqual(inspectPdfHealth(writes[0].bytes).needsRepair, false, 'writeBinaryFile must write sanitized clean PDF bytes');

// renameNativeFile on a .pdf must auto-repair disk bytes if threats/junk found
writes.length = 0;
const rnRes = await renameNativeFile('E:/Test/raw.pdf', 'AADHAAR CARD STUDENT.pdf');
assert.strictEqual(rnRes.success, true);
assert.strictEqual(rnRes.repaired, true, 'renameNativeFile must auto-repair defective PDF on disk');
assert.strictEqual(writes.length, 1, 'Repaired PDF must overwrite destination path cleanly');
assert.strictEqual(inspectPdfHealth(writes[0].bytes).needsRepair, false, 'Renamed PDF on disk must pass 0-threat check');
global.window = origWindow;
console.log('  ✓ Native bridge writeBinaryFile & renameNativeFile automatic PDF repair verified.');

// Test 5: Tool Integration Contract Verification (Bulk Renamer & PDF Studio)
console.log('\nTest 5: Bulk Renamer & PDF Studio Universal Wiring Contracts');
const renamerUi = fs.readFileSync(path.join(ROOT, 'tools/rename_tool/rename_tool_ui.js'), 'utf8');
assert(renamerUi.includes('repairPdfFileOnDiskIfNeeded'), 'Bulk Renamer must wire repairPdfFileOnDiskIfNeeded');
assert(renamerUi.includes('inspectPdfHealth') && renamerUi.includes('sanitizeAndRepairPdfBytes'), 'Bulk Renamer preview must auto-repair & unlock PDFs live');

const compEngine = fs.readFileSync(path.join(ROOT, 'tools/pdf_studio/compress_pro_engine.js'), 'utf8');
assert(compEngine.includes('sanitizeAndRepairPdfBytes'), 'Compress engine must sanitize even <= targetKb PDFs');

const pdfStudioUi = fs.readFileSync(path.join(ROOT, 'tools/pdf_studio/pdf_studio_ui.js'), 'utf8');
assert(pdfStudioUi.includes('sanitizeAndRepairPdfBytes'), 'PDF Studio merge, rotate & clean tools must sanitize output');
console.log('  ✓ Bulk Renamer & PDF Studio integration contracts verified.');

// Test 6: Dedicated Repair PDF Tool & Pure %PDF-1.4 Certification (CP-144)
console.log('\nTest 6: Dedicated Repair PDF Tool, isPureImagePdf14 & HTML Parity');
assert.strictEqual(typeof repairPdfToPure14, 'function', 'repairPdfToPure14 must be exported from shared/pdf-repair.js');
assert.strictEqual(cleanHealth.isPureImagePdf14, true, 'buildCleanIsoPdfFromJpegs output MUST satisfy isPureImagePdf14 === true');

// Chrome Save-as-PDF / PDF-1.7 with /Font & /FlateDecode must NOT be marked isPureImagePdf14
const complexPdf17 = enc.encode(
  '%PDF-1.7\n1 0 obj\n<< /Type /Catalog /StructTreeRoot 2 0 R >>\nendobj\n' +
  '2 0 obj\n<< /Type /Font /Subtype /Type0 /Filter /FlateDecode /ColorSpace /ICCBased >>\nendobj\n%%EOF'
);
const hComplex = inspectPdfHealth(complexPdf17);
assert.strictEqual(hComplex.pdfVersion, '1.7');
assert.strictEqual(hComplex.isPureImagePdf14, false, '%PDF-1.7 with /Font and /FlateDecode must fail isPureImagePdf14 check');
assert(hComplex.structureTags.includes('%PDF-1.7') && hComplex.structureTags.includes('/Font') && hComplex.structureTags.includes('/FlateDecode'));

// HTML Parity & UI Contracts
const appHtml = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
const studioHtml = fs.readFileSync(path.join(ROOT, 'tools/pdf_studio/pdf_studio.html'), 'utf8');
for (const token of [
  'data-tool="repair_pdf"',
  'id="repairControlBar"',
  'id="btnRepairModeInPlace"',
  'id="btnRepairModeCopy"',
  'id="repairSizeCapGroup"',
  'id="btnRepairDpi180"',
  'id="btnRepairDpi240"',
  'id="chkRepairSharpen"',
  'id="chkRepairSelectAll"',
  'id="btnRepairSelectFlagged"',
  'id="pdfRepairPasswordModal"',
  'id="inputRepairPdfPassword"'
]) {
  assert(studioHtml.includes(token), `tools/pdf_studio/pdf_studio.html missing ${token}`);
  assert(appHtml.includes(token), `app/index.html missing ${token}`);
}

assert(pdfStudioUi.includes('repairPdfToPure14') && pdfStudioUi.includes('_saveRepairedFile'), 'PDF Studio UI must wire repairPdfToPure14 and _saveRepairedFile');
assert(pdfStudioUi.includes("skipPdfSanitize: true"), 'In-place Pure %PDF-1.4 save should avoid redundant double sanitization');
console.log('  ✓ Dedicated Repair PDF Tool, isPureImagePdf14 diagnostics & HTML parity verified.');

console.log('\n🎉 ALL 6 UNIVERSAL PDF REPAIR TEST SUITES PASSED 100%!\n');
