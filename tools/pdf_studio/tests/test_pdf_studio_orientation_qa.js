/**
 * tools/pdf_studio/tests/test_pdf_studio_orientation_qa.cjs
 * Verifies per-page Portrait/Landscape preservation across Compress, Merge, Split, JPG->PDF, Rotate & Clean
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createPdfFromJpegs } from '../pdf_studio_logic.js';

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
console.log('🧪 PDF Studio Per-Page Portrait/Landscape Orientation QA');
console.log('====================================================');

// Minimal valid JPEG with custom SOF0 width/height
function makeDummyJpeg(w, h) {
  return new Uint8Array([
    0xFF, 0xD8, // SOI
    0xFF, 0xC0, // SOF0
    0x00, 0x11, // length 17
    0x08,       // precision 8
    (h >> 8) & 0xFF, h & 0xFF,
    (w >> 8) & 0xFF, w & 0xFF,
    0x03, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xFF, 0xD9  // EOI
  ]);
}

// Mixed document test: Page 1 Landscape, Page 2 Portrait, Page 3 Portrait, Page 4 Landscape
const mixedBlob = createPdfFromJpegs(
  [
    { bytes: makeDummyJpeg(1600, 1000), width: 1600, height: 1000 }, // Page 1: Landscape
    { bytes: makeDummyJpeg(1000, 1600), width: 1000, height: 1600 }, // Page 2: Portrait
    { bytes: makeDummyJpeg(900, 1400), width: 900, height: 1400 },   // Page 3: Portrait
    { bytes: makeDummyJpeg(1400, 900), width: 1400, height: 900 }    // Page 4: Landscape
  ],
  'fit',
  0,
  { margin: 0 }
);

const pdfText = Buffer.from(await mixedBlob.arrayBuffer()).toString('latin1');
const boxes = [...pdfText.matchAll(/\/MediaBox\s*\[0\s+0\s+([0-9.]+)\s+([0-9.]+)\]/g)].map(m => ({
  w: parseFloat(m[1]),
  h: parseFloat(m[2])
}));

check(boxes.length === 4, 'Mixed PDF contains 4 MediaBox entries');
if (boxes.length === 4) {
  check(boxes[0].w > boxes[0].h, `Page 1 (Bonafide) stays Landscape (${boxes[0].w} x ${boxes[0].h})`);
  check(boxes[1].h > boxes[1].w, `Page 2 (Stamp) stays Portrait (${boxes[1].w} x ${boxes[1].h})`);
  check(boxes[2].h > boxes[2].w, `Page 3 (Agreement) stays Portrait (${boxes[2].w} x ${boxes[2].h})`);
  check(boxes[3].w > boxes[3].h, `Page 4 (Affidavit) stays Landscape (${boxes[3].w} x ${boxes[3].h})`);
}

// Verify engine/logic/ui source invariants
const engine = fs.readFileSync(path.resolve(__dirname, '../compress_pro_engine.js'), 'utf8');
const logic = fs.readFileSync(path.resolve(__dirname, '../pdf_studio_logic.js'), 'utf8');
const ui = fs.readFileSync(path.resolve(__dirname, '../pdf_studio_ui.js'), 'utf8');

check(!engine.includes('canvases[0].width > canvases[0].height'), 'compress_pro_engine.js no longer locks entire PDF to canvases[0]');
check(engine.includes('encodeCanvasesToJpegEntries(') && engine.includes("createPdfFromJpegs(jpegs, 'fit'"), 'optimizeCanvasesToTarget uses per-page fit with canvas dimensions');
check(logic.includes("export function mergePdfDocuments(pdfByteArrayList = [], orientation = 'fit')"), 'mergePdfDocuments defaults to per-page fit');
check(!logic.includes("createPdfFromJpegs([img], 'portrait')") && !logic.includes("createPdfFromJpegs(images, 'portrait', deg)"), 'splitPdfDocument & rotatePdfDocument use per-page fit');
check(!ui.includes("mergePdfDocuments(byteList, 'portrait')") && !ui.includes("createPdfFromJpegs(imageList, 'portrait')") && !ui.includes("createPdfFromJpegs(images, 'portrait')"), 'UI fallback, JPG->PDF & Clean & Enhance use per-page fit');

console.log(`\nSummary: ${passed}/${total} checks passed.`);
if (passed !== total) {
  process.exit(1);
}
