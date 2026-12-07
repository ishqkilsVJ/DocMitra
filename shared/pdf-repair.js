/**
 * shared/pdf-repair.js
 * DocMitra Suite — Universal Govt-Portal PDF Sanitizer, Protection Remover & Repair Engine
 *
 * Root-causes solved across ALL tools (Bulk Renamer, PDF Studio, Print Studio & future modules):
 *   1. Strips portal-rejected active/script/signature tags (/JavaScript, /JS, /OpenAction, /AA,
 *      /Launch, /URI, /GoToR, /GoToE, /SubmitForm, /ImportData, /ResetForm, /RichMedia,
 *      /EmbeddedFile, /Filespec, /AcroForm, /XFA, /Sig, /SigFlags, /ByteRange, /ObjStm).
 *   2. Removes owner-password / permission locks (/Encrypt) and DigiLocker/XFA wrappers via
 *      Chrome-Save-as-PDF equivalent flat ISO-32000 %PDF-1.4 distillation (fixing Windows Explorer
 *      Preview Pane + curing "Malicious or invalid PDF file" on Swayam / MahaDBT / MahaOnline).
 *   3. Fixes leading junk bytes before %PDF-, trailing garbage after %%EOF, incremental multiple
 *      %%EOF appends, and image files mistakenly saved with a .pdf extension.
 */

const REJECTED_PDF_TOKENS = [
  { tag: '/Encrypt', regex: /\/Encrypt\b/ },
  { tag: '/JavaScript', regex: /\/JavaScript\b/ },
  { tag: '/JS', regex: /\/JS(?![A-Za-z0-9_])/ },
  { tag: '/OpenAction', regex: /\/OpenAction\b/ },
  { tag: '/AA', regex: /\/AA(?![A-Za-z0-9_])/ },
  { tag: '/Launch', regex: /\/Launch\b/ },
  { tag: '/SubmitForm', regex: /\/SubmitForm\b/ },
  { tag: '/ImportData', regex: /\/ImportData\b/ },
  { tag: '/ResetForm', regex: /\/ResetForm\b/ },
  { tag: '/GoToR', regex: /\/GoToR\b/ },
  { tag: '/GoToE', regex: /\/GoToE\b/ },
  { tag: '/URI', regex: /\/URI\b/ },
  { tag: '/RichMedia', regex: /\/RichMedia\b/ },
  { tag: '/Sound', regex: /\/Sound\b/ },
  { tag: '/Movie', regex: /\/Movie\b/ },
  { tag: '/EmbeddedFile', regex: /\/EmbeddedFile\b/ },
  { tag: '/Filespec', regex: /\/Filespec\b/ },
  { tag: '/AcroForm', regex: /\/AcroForm\b/ },
  { tag: '/XFA', regex: /\/XFA\b/ },
  { tag: '/Sig', regex: /\/Sig(?![A-Za-z0-9_])/ },
  { tag: '/SigFlags', regex: /\/SigFlags\b/ },
  { tag: '/ByteRange', regex: /\/ByteRange\b/ },
  { tag: '/ObjStm', regex: /\/ObjStm\b/ }
];

const HARD_FLATTEN_TAGS = new Set([
  '/Encrypt',
  '/XFA',
  '/Sig',
  '/SigFlags',
  '/ByteRange',
  '/JavaScript',
  '/JS',
  '/RichMedia',
  '/EmbeddedFile',
  '/Filespec',
  '/Launch'
]);

const activeDiskRepairs = new Map();

function toUint8(input) {
  if (!input) return new Uint8Array(0);
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  if (Array.isArray(input)) return new Uint8Array(input);
  return new Uint8Array(0);
}

function bytesToLatin1String(bytes) {
  const chunk = 32768;
  let out = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    const sub = bytes.subarray(i, Math.min(i + chunk, bytes.length));
    out += String.fromCharCode.apply(null, sub);
  }
  return out;
}

function detectSpoofedImageMime(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return 'image/png';
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function findPdfHeaderOffset(bytes) {
  const limit = Math.min(bytes.length - 5, 4096);
  for (let i = 0; i <= limit; i++) {
    if (
      bytes[i] === 0x25 &&
      bytes[i + 1] === 0x50 &&
      bytes[i + 2] === 0x44 &&
      bytes[i + 3] === 0x46 &&
      bytes[i + 4] === 0x2D
    ) {
      return i;
    }
  }
  return -1;
}

/**
 * Inspects raw PDF bytes in ~1-2ms for any portal rejection hazards, encryption locks,
 * incremental updates, broken headers, or spoofed image extensions.
 * @param {Uint8Array|ArrayBuffer} rawInput
 * @returns {{
 *   validPdfHeader: boolean,
 *   headerOffset: number,
 *   spoofedType: string|null,
 *   encrypted: boolean,
 *   threats: string[],
 *   eofCount: number,
 *   reasons: string[],
 *   needsRepair: boolean
 * }}
 */
export function inspectPdfHealth(rawInput) {
  const bytes = toUint8(rawInput);
  const reasons = [];
  const threats = [];

  if (!bytes.length || bytes.length < 16) {
    return {
      validPdfHeader: false,
      headerOffset: -1,
      spoofedType: null,
      encrypted: false,
      threats: [],
      eofCount: 0,
      reasons: ['empty-or-truncated'],
      needsRepair: true
    };
  }

  const spoofedType = detectSpoofedImageMime(bytes);
  if (spoofedType) {
    return {
      validPdfHeader: false,
      headerOffset: -1,
      spoofedType,
      encrypted: false,
      threats: [],
      eofCount: 0,
      reasons: [`spoofed-${spoofedType}`],
      needsRepair: true
    };
  }

  const headerOffset = findPdfHeaderOffset(bytes);
  const validPdfHeader = headerOffset === 0;
  let pdfVersion = null;
  if (headerOffset >= 0 && headerOffset + 8 <= bytes.length) {
    const verStr = bytesToLatin1String(bytes.subarray(headerOffset, headerOffset + 8));
    const mVer = verStr.match(/^%PDF-(\d\.\d)/);
    if (mVer) pdfVersion = mVer[1];
  }
  if (headerOffset < 0) {
    reasons.push('missing-pdf-header');
  } else if (headerOffset > 0) {
    reasons.push('leading-junk-bytes');
  }

  const latin = bytesToLatin1String(bytes);
  // Strip binary stream payloads when scanning PDF dictionaries so random JPEG/PNG entropy bytes
  // (e.g. accidental 0x2F 0x41 0x41) never trigger false positives, while keeping /ObjStm headers intact.
  const dictText = latin.replace(/stream(?:\r\n|\r|\n)[\s\S]*?(?:\r\n|\r|\n)?endstream/g, 'stream\nendstream');
  for (const rule of REJECTED_PDF_TOKENS) {
    if (rule.regex.test(dictText)) {
      threats.push(rule.tag);
    }
  }

  const encrypted = threats.includes('/Encrypt');
  if (threats.length > 0) {
    reasons.push(`threats:${threats.join(',')}`);
  }

  const structureTags = [];
  if (pdfVersion && pdfVersion !== '1.3' && pdfVersion !== '1.4') {
    structureTags.push(`%PDF-${pdfVersion}`);
  }
  if (/\/Font\b|\/FontDescriptor\b|\/ToUnicode\b/.test(dictText)) structureTags.push('/Font');
  if (/\/FlateDecode\b/.test(dictText)) structureTags.push('/FlateDecode');
  if (/\/ICCBased\b/.test(dictText)) structureTags.push('/ICCBased');
  if (/\/StructTreeRoot\b/.test(dictText)) structureTags.push('/StructTreeRoot');

  const eofMatches = latin.match(/%%EOF/g);
  const eofCount = eofMatches ? eofMatches.length : 0;
  if (eofCount === 0) {
    reasons.push('missing-eof');
  } else if (eofCount > 1) {
    reasons.push('multiple-eof-incremental');
  }

  const lastEofIdx = latin.lastIndexOf('%%EOF');
  if (lastEofIdx !== -1 && (latin.length - (lastEofIdx + 5)) > 16) {
    reasons.push('trailing-junk-after-eof');
  }

  const needsRepair = !validPdfHeader || threats.length > 0 || eofCount !== 1 || reasons.includes('trailing-junk-after-eof');
  const isPureImagePdf14 = !needsRepair && (pdfVersion === '1.3' || pdfVersion === '1.4') && structureTags.length === 0;

  return {
    validPdfHeader,
    pdfVersion,
    headerOffset,
    spoofedType: null,
    encrypted,
    threats,
    structureTags,
    eofCount,
    reasons,
    needsRepair,
    isPureImagePdf14
  };
}

/**
 * Strips junk bytes before `%PDF-` and trailing garbage past the final `%%EOF`.
 */
export function trimPdfHeaderAndTrailer(rawInput) {
  let bytes = toUint8(rawInput);
  if (!bytes.length) return bytes;

  const offset = findPdfHeaderOffset(bytes);
  if (offset > 0) {
    bytes = bytes.slice(offset);
  }

  const tailWindowStart = Math.max(0, bytes.length - 4096);
  const tailStr = bytesToLatin1String(bytes.subarray(tailWindowStart));
  const relEof = tailStr.lastIndexOf('%%EOF');
  if (relEof !== -1) {
    const absEnd = tailWindowStart + relEof + 5;
    let extra = 0;
    while (absEnd + extra < bytes.length && extra < 4 && (bytes[absEnd + extra] === 0x0D || bytes[absEnd + extra] === 0x0A)) {
      extra++;
    }
    if (bytes.length - (absEnd + extra) > 12) {
      bytes = bytes.slice(0, absEnd + extra);
    }
  }
  return bytes;
}

function readJpegSize(bytes) {
  if (!bytes || bytes.length < 4) return { width: 1240, height: 1754 };
  let offset = 2;
  const len = bytes.length;
  while (offset < len) {
    if (bytes[offset] !== 0xFF) break;
    const marker = bytes[offset + 1];
    offset += 2;
    const isSOF = (marker >= 0xC0 && marker <= 0xC3) ||
      (marker >= 0xC5 && marker <= 0xC7) ||
      (marker >= 0xC9 && marker <= 0xCB) ||
      (marker >= 0xCD && marker <= 0xCF);
    if (offset + 1 >= len) break;
    const blockLen = (bytes[offset] << 8) | bytes[offset + 1];
    if (isSOF && offset + 6 < len) {
      return {
        height: (bytes[offset + 3] << 8) | bytes[offset + 4],
        width: (bytes[offset + 5] << 8) | bytes[offset + 6]
      };
    }
    offset += blockLen;
  }
  return { width: 1240, height: 1754 };
}

/**
 * Pure zero-dependency ISO-32000 %PDF-1.4 builder producing clean flat PDFs with single %%EOF,
 * exact xref offsets, zero /Encrypt, zero /AcroForm, zero /JavaScript, zero /ObjStm, zero /URI.
 * Accepted universally by Swayam / MahaDBT / MahaOnline / NIC & Windows Explorer Preview Pane.
 *
 * @param {Array<{ bytes: Uint8Array, width?: number, height?: number, pageWidthPt?: number, pageHeightPt?: number }>} pageJpegs
 * @returns {Uint8Array}
 */
export function buildCleanIsoPdfFromJpegs(pageJpegs = []) {
  if (!Array.isArray(pageJpegs) || pageJpegs.length === 0) {
    throw new Error('No page images provided to build clean PDF.');
  }

  const encoder = new TextEncoder();
  const chunks = [];
  const xref = [];
  let offset = 0;

  const writeRaw = (u8) => {
    chunks.push(u8);
    offset += u8.length;
  };
  const writeAscii = (str) => writeRaw(encoder.encode(str));

  // Header + standard binary comment bytes (>128)
  writeRaw(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

  // Obj 1: Catalog
  xref.push(offset);
  writeAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const pageCount = pageJpegs.length;
  const kids = [];
  for (let i = 0; i < pageCount; i++) {
    kids.push(`${3 + i * 3} 0 R`);
  }

  // Obj 2: Pages root
  xref.push(offset);
  writeAscii(`2 0 obj\n<< /Type /Pages /Kids [ ${kids.join(' ')} ] /Count ${pageCount} >>\nendobj\n`);

  for (let i = 0; i < pageCount; i++) {
    const item = pageJpegs[i];
    const jpgBytes = toUint8(item?.bytes || item);
    const dims = (item?.width && item?.height) ? { width: item.width, height: item.height } : readJpegSize(jpgBytes);
    const imgW = Math.max(1, Math.round(dims.width));
    const imgH = Math.max(1, Math.round(dims.height));

    const pageW = item?.pageWidthPt || (imgW > imgH ? 841.89 : 595.28);
    const pageH = item?.pageHeightPt || (imgW > imgH ? 595.28 : 841.89);

    const scale = Math.min(pageW / imgW, pageH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;

    xref.push(offset);
    writeAscii(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] ` +
      `/Contents ${contentId} 0 R /Resources << /XObject << /Im${i + 1} ${imageId} 0 R >> >> >>\nendobj\n`
    );

    const streamContent = `q ${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${drawX.toFixed(2)} ${drawY.toFixed(2)} cm /Im${i + 1} Do Q\n`;
    xref.push(offset);
    writeAscii(`${contentId} 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`);

    xref.push(offset);
    writeAscii(
      `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpgBytes.length} >>\nstream\n`
    );
    writeRaw(jpgBytes);
    writeAscii('\nendstream\nendobj\n');
  }

  const startXref = offset;
  const totalObjs = 3 + pageCount * 3;
  writeAscii(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (const off of xref) {
    writeAscii(`${String(off).padStart(10, '0')} 00000 n \n`);
  }
  writeAscii(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`);

  const merged = new Uint8Array(offset);
  let cursor = 0;
  for (const c of chunks) {
    merged.set(c, cursor);
    cursor += c.length;
  }
  return merged;
}

async function ensurePdfJsReady() {
  if (typeof window === 'undefined') return null;
  if (window.pdfjsLib && window.pdfjsLib.getDocument) {
    if (window.pdfjsLib.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/libs/pdf.worker.min.js';
    }
    return window.pdfjsLib;
  }
  if (!window.document) return null;

  await new Promise((resolve) => {
    const existing = document.querySelector('script[data-docmitra-pdfjs="1"]');
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', resolve, { once: true });
      setTimeout(resolve, 1500);
      return;
    }
    const script = document.createElement('script');
    script.src = 'assets/js/libs/pdf.min.js';
    script.dataset.docmitraPdfjs = '1';
    script.onload = resolve;
    script.onerror = resolve;
    document.head.appendChild(script);
  });

  if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/libs/pdf.worker.min.js';
  }
  return window.pdfjsLib || null;
}

async function ensurePdfLibReady() {
  if (typeof window === 'undefined') return null;
  if (window.PDFLib && window.PDFLib.PDFDocument) return window.PDFLib;
  if (!window.document) return null;

  await new Promise((resolve) => {
    const existing = document.querySelector('script[data-docmitra-pdflib="1"]');
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', resolve, { once: true });
      setTimeout(resolve, 1500);
      return;
    }
    const script = document.createElement('script');
    script.src = 'assets/js/libs/pdf-lib.min.js';
    script.dataset.docmitraPdflib = '1';
    script.onload = resolve;
    script.onerror = resolve;
    document.head.appendChild(script);
  });
  return window.PDFLib || null;
}

async function canvasToJpegUint8(canvas, quality = 0.90) {
  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob) {
      return new Uint8Array(await blob.arrayBuffer());
    }
  }
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const b64 = dataUrl.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function convertSpoofedImageToCleanPdf(bytes, mime) {
  if (typeof window === 'undefined' || !window.document) return null;
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = url;
    });
    const w = img.naturalWidth || img.width || 1240;
    const h = img.naturalHeight || img.height || 1754;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const jpg = await canvasToJpegUint8(canvas, 0.92);
    return buildCleanIsoPdfFromJpegs([{ bytes: jpg, width: w, height: h }]);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Tier 2A: Lossless vector structural rebuild via PDFLib (preserves sharp selectable text).
 * Strips /Annots, /AcroForm, /OpenAction, /AA, /Names, /JavaScript, /URI, /Metadata & /ObjStm.
 */
async function sanitizePdfVectorWithPdfLib(bytes) {
  const pdfLib = await ensurePdfLibReady();
  if (!pdfLib || !pdfLib.PDFDocument || !pdfLib.PDFName) return null;

  try {
    const { PDFDocument, PDFName } = pdfLib;
    const srcDoc = await PDFDocument.load(bytes.slice(), { ignoreEncryption: false });
    const outDoc = await PDFDocument.create();
    const copiedPages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());

    for (const page of copiedPages) {
      outDoc.addPage(page);
      try {
        page.node.delete(PDFName.of('Annots'));
        page.node.delete(PDFName.of('AA'));
        page.node.delete(PDFName.of('Metadata'));
        page.node.delete(PDFName.of('PieceInfo'));
        page.node.delete(PDFName.of('Thumb'));
        page.node.delete(PDFName.of('B'));
      } catch (_) { }
    }

    const catalogKeys = [
      'OpenAction', 'AA', 'Names', 'JavaScript', 'JS', 'AcroForm',
      'Metadata', 'PieceInfo', 'StructTreeRoot', 'MarkInfo', 'Outlines',
      'Threads', 'PageLabels', 'URI', 'Extensions', 'ViewerPreferences'
    ];
    for (const key of catalogKeys) {
      try { outDoc.catalog.delete(PDFName.of(key)); } catch (_) { }
    }

    const rebuilt = await outDoc.save({ useObjectStreams: false, updateFieldAppearances: false });
    const postHealth = inspectPdfHealth(rebuilt);
    if (!postHealth.needsRepair) {
      return toUint8(rebuilt);
    }
    return null;
  } catch (_) {
    return null;
  }
}

/**
 * Tier 2B: Universal Chrome Save-as-PDF Equivalent Re-Distiller (PDF.js -> clean %PDF-1.4).
 * Strips ALL encryption locks (/Encrypt), digital signatures (/Sig), XFA forms, JS & URLs,
 * and fixes Windows Explorer Preview Pane + Swayam / MahaDBT "Malicious or invalid PDF file".
 */
async function distillPdfWithPdfJs(bytes, options = {}) {
  const pdfjsLib = await ensurePdfJsReady();
  if (!pdfjsLib) return null;

  let pdf;
  try {
    const params = { data: bytes.slice() };
    if (options.password) params.password = options.password;
    pdf = await pdfjsLib.getDocument(params).promise;
  } catch (err) {
    if (err?.name === 'PasswordException') {
      return { needsPassword: true, passwordCode: err.code || 1, error: err.message || 'Open password required' };
    }
    throw err;
  }

  const numPages = pdf.numPages || 1;
  const maxBytes = options.maxBytes || (bytes.length <= 250 * 1024 ? 245 * 1024 : null);
  const attempts = [
    { dpi: options.dpi || 200, quality: options.quality || 0.90 },
    { dpi: 165, quality: 0.80 },
    { dpi: 145, quality: 0.70 }
  ];

  let lastBuilt = null;
  for (let a = 0; a < attempts.length; a++) {
    const { dpi, quality } = attempts[a];
    const scale = dpi / 72;
    const pageJpegs = [];

    for (let p = 1; p <= numPages; p++) {
      const page = await pdf.getPage(p);
      const vp72 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const jpg = await canvasToJpegUint8(canvas, quality);
      pageJpegs.push({
        bytes: jpg,
        width: canvas.width,
        height: canvas.height,
        pageWidthPt: vp72.width,
        pageHeightPt: vp72.height
      });
    }

    lastBuilt = buildCleanIsoPdfFromJpegs(pageJpegs);
    if (!maxBytes || lastBuilt.length <= maxBytes || a === attempts.length - 1) {
      break;
    }
  }

  try { await pdf.destroy?.(); } catch (_) { }
  return { bytes: lastBuilt, needsPassword: false };
}

/**
 * Main Universal PDF Sanitizer & Protection Remover.
 * @param {Uint8Array|ArrayBuffer} rawInput
 * @param {{ forceRepair?: boolean, forceFlatten?: boolean, dpi?: number, quality?: number, maxBytes?: number, password?: string }} [options]
 * @returns {Promise<{ bytes: Uint8Array, repaired: boolean, method: string, threatsFound: string[], needsPassword?: boolean, error?: string }>}
 */
export async function sanitizeAndRepairPdfBytes(rawInput, options = {}) {
  const original = toUint8(rawInput);
  if (!original.length) {
    return { bytes: original, repaired: false, method: 'empty', threatsFound: [] };
  }

  const health = inspectPdfHealth(original);
  if (!health.needsRepair && !options.forceRepair && !options.forceFlatten) {
    return {
      bytes: original,
      repaired: false,
      method: 'already-clean',
      threatsFound: []
    };
  }

  // Case 1: Image saved with fake .pdf extension
  if (health.spoofedType) {
    try {
      const converted = await convertSpoofedImageToCleanPdf(original, health.spoofedType);
      if (converted && !inspectPdfHealth(converted).needsRepair) {
        return {
          bytes: converted,
          repaired: true,
          method: 'spoofed-image-to-pdf',
          threatsFound: health.reasons
        };
      }
    } catch (_) { }
  }

  const trimmed = trimPdfHeaderAndTrailer(original);
  const trimmedHealth = inspectPdfHealth(trimmed);
  if (!trimmedHealth.needsRepair && !options.forceFlatten) {
    return {
      bytes: trimmed,
      repaired: trimmed.length !== original.length,
      method: 'header-trailer-trim',
      threatsFound: health.reasons
    };
  }

  // Case 2: Fast Vector Rebuild via PDFLib (keeps crisp vector text when unencrypted & safe)
  const hasHardThreat = trimmedHealth.threats.some(t => HARD_FLATTEN_TAGS.has(t));
  if (!options.forceFlatten && !trimmedHealth.encrypted && !hasHardThreat && trimmedHealth.validPdfHeader) {
    const vectorBytes = await sanitizePdfVectorWithPdfLib(trimmed);
    if (vectorBytes && !inspectPdfHealth(vectorBytes).needsRepair) {
      return {
        bytes: vectorBytes,
        repaired: true,
        method: 'vector-sanitize',
        threatsFound: health.threats.length ? health.threats : health.reasons
      };
    }
  }

  // Case 3: Universal Flat %PDF-1.4 Distillation (unlocks protected/DigiLocker/XFA/Sig PDFs)
  try {
    const distilled = await distillPdfWithPdfJs(trimmed, options);
    if (distilled?.needsPassword) {
      return {
        bytes: original,
        repaired: false,
        needsPassword: true,
        method: 'password-required',
        threatsFound: health.threats,
        error: distilled.error
      };
    }
    if (distilled?.bytes && !inspectPdfHealth(distilled.bytes).needsRepair) {
      return {
        bytes: distilled.bytes,
        repaired: true,
        method: 'flat-distill',
        threatsFound: health.threats.length ? health.threats : health.reasons
      };
    }
  } catch (err) {
    return {
      bytes: original,
      repaired: false,
      method: 'failed',
      threatsFound: health.threats,
      error: err?.message || String(err)
    };
  }

  return {
    bytes: original,
    repaired: false,
    method: 'unmodified',
    threatsFound: health.threats
  };
}

/**
 * Inspects a PDF file on disk and atomically overwrites it with repaired/unprotected bytes
 * ONLY when threats, encryption locks, or structural defects are found.
 * Deduplicated per path so concurrent Preview + Rename triggers never race.
 *
 * @param {string} filePath
 * @param {Uint8Array|null} [knownBytes=null]
 * @param {object} [options={}]
 * @returns {Promise<{ repaired: boolean, bytes?: Uint8Array, method?: string, threatsFound?: string[], needsPassword?: boolean, error?: string }>}
 */
export async function repairPdfFileOnDiskIfNeeded(filePath, knownBytes = null, options = {}) {
  if (!filePath || !/\.pdf$/i.test(filePath)) {
    return { repaired: false, method: 'non-pdf' };
  }
  const key = String(filePath).replace(/\\/g, '/').toLowerCase();
  if (activeDiskRepairs.has(key)) {
    return activeDiskRepairs.get(key);
  }

  const job = (async () => {
    try {
      const isTestMode = typeof window !== 'undefined' && (window.location?.search?.includes('test_mode=1') || window.__DOCMITRA_TEST_MODE__);
      const tauriInvoke = typeof window !== 'undefined'
        ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
        : null;
      const readFn = options.readBinaryFile || (async (p) => {
        if (!tauriInvoke) return null;
        const arr = await tauriInvoke('read_binary_file', { path: p });
        return arr ? new Uint8Array(arr) : null;
      });
      const writeFn = options.writeBinaryFile || (async (p, u8) => {
        if (!tauriInvoke) return { success: false };
        await tauriInvoke('write_binary_file', { path: p, bytes: Array.from(toUint8(u8)) });
        return { success: true };
      });

      let sourceBytes = knownBytes ? toUint8(knownBytes) : null;
      if (!sourceBytes || !sourceBytes.length) {
        if (!tauriInvoke && !options.readBinaryFile) return { repaired: false, method: 'no-native-runtime' };
        sourceBytes = await readFn(filePath);
      }
      if (!sourceBytes || !sourceBytes.length) {
        return { repaired: false, method: 'empty' };
      }

      const res = await sanitizeAndRepairPdfBytes(sourceBytes, options);
      if (res.repaired && res.bytes && res.bytes.length && !isTestMode && (tauriInvoke || options.writeBinaryFile)) {
        const wr = await writeFn(filePath, res.bytes);
        if (wr && wr.success === false) {
          return { repaired: false, bytes: sourceBytes, error: wr.error || 'Disk write failed' };
        }
      }
      return res;
    } catch (err) {
      return { repaired: false, error: err?.message || String(err) };
    } finally {
      activeDiskRepairs.delete(key);
    }
  })();

  activeDiskRepairs.set(key, job);
  return job;
}

function detectCanvasQrLikeDensity(ctx, width, height) {
  try {
    const sampleSize = Math.min(260, width, height);
    if (sampleSize < 48) return false;
    const x0 = Math.max(0, Math.floor((width - sampleSize) / 2));
    const y0 = Math.max(0, Math.floor((height - sampleSize) / 2));
    const data = ctx.getImageData(x0, y0, sampleSize, sampleSize).data;
    let transitions = 0;
    for (let i = 0; i < data.length - 8; i += 8) {
      const l1 = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
      const l2 = data[i + 4] * 0.3 + data[i + 5] * 0.59 + data[i + 6] * 0.11;
      if ((l1 < 110 && l2 > 180) || (l1 > 180 && l2 < 110)) transitions++;
    }
    return transitions > sampleSize * 1.4;
  } catch (_) {
    return false;
  }
}

function applyMicroSharpenCanvas(ctx, width, height) {
  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;
    const blackFloor = 10;
    const whiteCeil = 247;
    const mult = 255 / (whiteCeil - blackFloor);
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.min(255, Math.max(0, (d[i] - blackFloor) * mult));
      d[i + 1] = Math.min(255, Math.max(0, (d[i + 1] - blackFloor) * mult));
      d[i + 2] = Math.min(255, Math.max(0, (d[i + 2] - blackFloor) * mult));
    }
    ctx.putImageData(imgData, 0, 0);
  } catch (_) { }
}

function scaleCanvasDown(srcCanvas, factor) {
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(srcCanvas.width * factor));
  out.height = Math.max(1, Math.round(srcCanvas.height * factor));
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(srcCanvas, 0, 0, out.width, out.height);
  return out;
}

/**
 * Dedicated Pure %PDF-1.4 Repair & Portal-Safe Distiller Engine (for PDF Studio Repair Tool).
 * Converts any PDF (or spoofed image .pdf) into Compress-Tool-grade Pure %PDF-1.4:
 *   0 Fonts, 0 FlateDecode, 0 JavaScript, 0 Encrypt, 0 AcroForm, 0 XFA, 0 URI, 1 %%EOF.
 * Supports 180/240 DPI, Micro-Sharpen, Optional Portal Size Ceiling (250/300/500 KB), and Password Unlock.
 */
export async function repairPdfToPure14(rawInput, options = {}) {
  const original = toUint8(rawInput);
  if (!original.length) {
    return { success: false, bytes: original, error: 'Empty PDF buffer' };
  }

  const targetKb = Number(options.targetKb || 0);
  const targetBytes = targetKb > 0 ? targetKb * 1024 : 0;
  const dpi = Number(options.dpi || 180);
  const sharpen = options.sharpen !== false;
  const health = inspectPdfHealth(original);

  if (options.skipIfPure14 && health.isPureImagePdf14 && (!targetBytes || original.length <= targetBytes)) {
    return {
      success: true,
      repaired: false,
      bytes: original,
      size: original.length,
      method: 'already-pure-14',
      health
    };
  }

  if (health.spoofedType) {
    try {
      const converted = await convertSpoofedImageToCleanPdf(original, health.spoofedType);
      if (converted && (!targetBytes || converted.length <= targetBytes)) {
        return {
          success: true,
          repaired: true,
          bytes: converted,
          size: converted.length,
          pageCount: 1,
          method: 'spoofed-image-to-pure-14',
          health: inspectPdfHealth(converted)
        };
      }
    } catch (_) { }
  }

  const trimmed = trimPdfHeaderAndTrailer(original);
  const pdfjsLib = await ensurePdfJsReady();
  if (!pdfjsLib) {
    return { success: false, bytes: original, error: 'PDF.js engine unavailable' };
  }

  let pdf;
  try {
    const loadParams = { data: trimmed.slice() };
    if (options.password) loadParams.password = options.password;
    pdf = await pdfjsLib.getDocument(loadParams).promise;
  } catch (err) {
    if (err?.name === 'PasswordException') {
      return {
        success: false,
        repaired: false,
        needsPassword: true,
        passwordCode: err.code || 1,
        bytes: original,
        error: err.message || 'Open password required'
      };
    }
    return { success: false, bytes: original, error: err?.message || String(err) };
  }

  const numPages = pdf.numPages || 1;
  const canvases = [];
  const pagePts = [];
  let hasQr = false;
  const scale = dpi / 72;

  for (let p = 1; p <= numPages; p++) {
    const page = await pdf.getPage(p);
    const vp72 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale });
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.floor(vp.width));
    cv.height = Math.max(1, Math.floor(vp.height));
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;

    if (sharpen) {
      if (!hasQr) hasQr = detectCanvasQrLikeDensity(ctx, cv.width, cv.height);
      applyMicroSharpenCanvas(ctx, cv.width, cv.height);
    }
    canvases.push(cv);
    pagePts.push({ w: vp72.width, h: vp72.height });
  }
  try { await pdf.destroy?.(); } catch (_) { }

  const compileWithQuality = async (cvs, quality) => {
    const entries = [];
    for (let i = 0; i < cvs.length; i++) {
      const jpg = await canvasToJpegUint8(cvs[i], quality);
      entries.push({
        bytes: jpg,
        width: cvs[i].width,
        height: cvs[i].height,
        pageWidthPt: pagePts[i].w,
        pageHeightPt: pagePts[i].h
      });
    }
    return buildCleanIsoPdfFromJpegs(entries);
  };

  let bestBytes = null;
  if (!targetBytes) {
    bestBytes = await compileWithQuality(canvases, 0.88);
  } else {
    let qLow = hasQr ? 0.45 : 0.28;
    let qHigh = 0.92;
    const lowerBand = targetBytes * 0.90;
    for (let pass = 0; pass < 4; pass++) {
      const qMid = (qLow + qHigh) / 2;
      const candidate = await compileWithQuality(canvases, qMid);
      if (!bestBytes || candidate.length <= targetBytes || (candidate.length < bestBytes.length && bestBytes.length > targetBytes)) {
        bestBytes = candidate;
      }
      if (candidate.length >= lowerBand && candidate.length <= targetBytes) break;
      if (candidate.length > targetBytes) qHigh = qMid;
      else qLow = qMid;
    }

    if (bestBytes && bestBytes.length > targetBytes) {
      const extraQuals = hasQr ? [0.38] : [0.22, 0.16];
      for (const q of extraQuals) {
        const candidate = await compileWithQuality(canvases, q);
        if (candidate.length < bestBytes.length) bestBytes = candidate;
        if (candidate.length <= targetBytes) break;
      }
    }

    if (bestBytes && bestBytes.length > targetBytes) {
      for (const factor of [0.80, 0.65, 0.50]) {
        const scaledCvs = canvases.map(c => scaleCanvasDown(c, factor));
        const candidate = await compileWithQuality(scaledCvs, 0.58);
        if (candidate.length < bestBytes.length) bestBytes = candidate;
        if (candidate.length <= targetBytes) break;
      }
    }
  }

  return {
    success: true,
    repaired: true,
    bytes: bestBytes,
    size: bestBytes.length,
    pageCount: numPages,
    method: 'pure-14-distill',
    health: inspectPdfHealth(bestBytes),
    needsPassword: false
  };
}
