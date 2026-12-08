/**
 * tools/pdf_studio/tests/test_pdf_studio_three_tools_qa.mjs
 * Automated QA Suite verifying:
 * 1. PDF to JPG: No manual DPI dropdown, PDF-only intake, optimal conversion & Converted_JPG subfolder
 * 2. JPG to PDF: JPG/PNG-only intake, 1:1 individual conversion, PNG-safe DCTDecode compilation & Converted_PDF subfolder
 * 3. Rotate PDF: PDF/JPG/PNG intake, non-destructive preview rotation, Rotated_PDF subfolder
 * 4. Unified Center Progress Card, Completion Summary, Auto-Clear Queue, and Auto-Open Output Folder across all tools
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createPdfFromJpegs,
  convertPdfToJpg,
  getConvertedFilename,
  getSubfolderName
} from '../pdf_studio_logic.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let passed = 0;
let total = 0;

function check(cond, label) {
  total++;
  if (!cond) {
    console.error(`  ❌ [FAIL] ${label}`);
    process.exitCode = 1;
  } else {
    passed++;
    console.log(`  ✓ [PASS] ${label}`);
  }
}

console.log('====================================================');
console.log('🧪 PDF Studio Three-Tools & Unified Execution QA');
console.log('====================================================');

const html = fs.readFileSync(path.resolve(__dirname, '../pdf_studio.html'), 'utf8');
const shellHtml = fs.readFileSync(path.resolve(__dirname, '../../../app/index.html'), 'utf8');
const ui = fs.readFileSync(path.resolve(__dirname, '../pdf_studio_ui.js'), 'utf8');
const logic = fs.readFileSync(path.resolve(__dirname, '../pdf_studio_logic.js'), 'utf8');

// 1. HTML cleanup & dynamic format pill checks
check(!html.includes('pdfJpgDpiSelect') && !html.includes('bentoJpgDpiWrapper'), 'pdf_studio.html removes manual PDF-to-JPG DPI dropdown');
check(!shellHtml.includes('pdfJpgDpiSelect') && !shellHtml.includes('bentoJpgDpiWrapper'), 'app/index.html removes manual PDF-to-JPG DPI dropdown');
check(html.includes('id="fmtBadgePdf"') && html.includes('id="fmtBadgeJpg"') && html.includes('id="fmtBadgePng"'), 'pdf_studio.html adds dynamic format badges (#fmtBadgePdf, #fmtBadgeJpg, #fmtBadgePng)');
check(shellHtml.includes('id="fmtBadgePdf"') && shellHtml.includes('id="fmtBadgeJpg"') && shellHtml.includes('id="fmtBadgePng"'), 'app/index.html adds dynamic format badges (#fmtBadgePdf, #fmtBadgeJpg, #fmtBadgePng)');
check(!/[\u0900-\u097F]/.test(html), 'pdf_studio.html contains zero Marathi characters (100% English production UI)');

// 2. Intake specs & format pill sync in UI
check(ui.includes("const isRotateMode = this.activeTool === 'rotate_pdf';"), '_getToolIntakeSpec enables rotate_pdf mixed intake');
check(ui.includes("filterRegex = /\\.(jpe?g|png)$/i;"), '_getToolIntakeSpec restricts jpg_to_pdf strictly to JPG and PNG');
check(ui.includes("filterRegex = /\\.(pdf|jpe?g|png)$/i;"), '_getToolIntakeSpec allows PDF, JPG, PNG in rotate_pdf');
check(ui.includes("if (fmtPdf) fmtPdf.classList.toggle('hidden', !spec.allowPdf);"), 'setTool syncs #fmtBadgePdf visibility');
check(ui.includes("if (fmtJpg) fmtJpg.classList.toggle('hidden', !spec.allowImage);"), 'setTool syncs #fmtBadgeJpg visibility');
check(ui.includes("if (fmtPng) fmtPng.classList.toggle('hidden', !spec.allowImage);"), 'setTool syncs #fmtBadgePng visibility');
check(!ui.includes("const isMixedMode = this.activeTool === 'compress_pdf' || this.activeTool === 'merge_pdf';"), 'Dropzone uses unified _getToolIntakeSpec() instead of hardcoded tool list');

// 3. Non-destructive rotation preview & Rotated_PDF execution
check(ui.includes("if (['rotate_pdf', 'pdf_to_jpg', 'jpg_to_pdf'].includes(this.activeTool))"), 'rotateSingleFile & modalRotate use non-destructive preview rotation');
check(ui.includes("rotateImageBytes(f.bytes, 'image/png', rotDeg)") && ui.includes("rotateImageBytes(f.bytes, 'image/jpeg', rotDeg)") && ui.includes("rotatePdfBytes(f.bytes, rotDeg)"), 'rotate_pdf execution supports PDF, JPG, and PNG rotation cleanly');

// 4. JPG to PDF 1:1 Single Mode + Smart Optimal Compilation
check(ui.includes("compileA4CanvasToOptimalPdf") && ui.includes("getConvertedFilename(f.name, '.pdf')"), 'jpg_to_pdf uses 1:1 individual conversion & smart optimal compilation');
check(!ui.includes("Compiled_Documents_"), 'jpg_to_pdf no longer merges all images into Compiled_Documents_*.pdf');
check(logic.includes("export async function compileA4CanvasToOptimalPdf"), 'pdf_studio_logic.js exports compileA4CanvasToOptimalPdf');
check(logic.includes("export function encodeCanvasToOptimalJpeg"), 'pdf_studio_logic.js exports encodeCanvasToOptimalJpeg');

// 5. Unified Progress Card, Completion Summary, Auto-Clear & Auto-Open Folder
check(ui.includes("_renderCenterProgressCard(") && ui.includes("_finalizeStandardBatch("), 'Unified _renderCenterProgressCard and _finalizeStandardBatch helpers exist');
check(ui.includes("opName: 'split_pdf'") && ui.includes("opName: 'pdf_to_jpg'") && ui.includes("opName: 'jpg_to_pdf'") && ui.includes("opName: 'rotate_pdf'") && ui.includes("opName: 'clean_pdf'"), 'All 5 additional tools invoke _finalizeStandardBatch (completionSummary + auto-clear + openFolderInExplorer)');

// 6. Pure logic verification
check(getSubfolderName('pdf_to_jpg') === 'Converted_JPG', 'Subfolder for pdf_to_jpg is Converted_JPG');
check(getSubfolderName('jpg_to_pdf') === 'Converted_PDF', 'Subfolder for jpg_to_pdf is Converted_PDF');
check(getSubfolderName('rotate_pdf') === 'Rotated_PDF', 'Subfolder for rotate_pdf is Rotated_PDF');
check(getConvertedFilename('Aadhar_Card.png', '.pdf') === 'Aadhar_Card.pdf', '1:1 PNG to PDF filename preserves base name');
check(getConvertedFilename('Photo.jpg', '.pdf') === 'Photo.pdf', '1:1 JPG to PDF filename preserves base name');

// Verify convertPdfToJpg prefers renderedImages when provided
const dummyRendered = [{ bytes: new Uint8Array([0xFF, 0xD8, 0xFF, 0xD9]), width: 100, height: 140, pageIndex: 1 }];
const jpgOut = convertPdfToJpg(new Uint8Array(0), 'Sample.pdf', dummyRendered);
check(jpgOut.length === 1 && jpgOut[0].fileName === 'Sample.jpg', 'convertPdfToJpg uses renderedImages and canonical 1-page naming');

// Verify createPdfFromJpegs produces valid %PDF-1.4
const tinyJpeg = new Uint8Array([
  0xFF, 0xD8, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x64, 0x00, 0x64, 0x03,
  0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xFF, 0xD9
]);
const pdfBlob = createPdfFromJpegs([{ bytes: tinyJpeg, width: 100, height: 100 }], 'portrait', 0, { margin: 0 });
const pdfStr = Buffer.from(await pdfBlob.arrayBuffer()).toString('latin1');
check(pdfStr.startsWith('%PDF-1.4') && pdfStr.includes('/DCTDecode') && pdfStr.includes('%%EOF'), 'createPdfFromJpegs produces valid %PDF-1.4 document');

console.log(`\nSummary: ${passed}/${total} checks passed.`);
if (passed !== total) {
  process.exit(1);
}
