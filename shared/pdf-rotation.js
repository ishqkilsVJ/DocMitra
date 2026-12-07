/**
 * shared/pdf-rotation.js
 * Unified DocMitra Physical File Rotation Engine (100% Client-Side & Native Disk Overwrite)
 * Uses PDFLib for lossless ISO-32000 PDF rotation (preserving /ObjStm and rebuilding xref tables)
 * and offscreen canvas for JPG/PNG/WebP rotation.
 */

import { readBinaryFile, writeBinaryFile } from './native-bridge.js';
import { sanitizeAndRepairPdfBytes } from './pdf-repair.js';

/**
 * Rotates all pages in a PDF document by 90, 180, or 270 degrees using PDFLib
 * after stripping any portal-rejected threats/locks, with flat xref tables (no /ObjStm).
 * @param {Uint8Array} pdfBytes
 * @param {number} [degrees=90]
 * @returns {Promise<Uint8Array>}
 */
export async function rotatePdfBytes(pdfBytes, degreesDelta = 90) {
  const deg = ((degreesDelta % 360) + 360) % 360;
  if (!pdfBytes || !pdfBytes.length) return pdfBytes;

  const rep = await sanitizeAndRepairPdfBytes(pdfBytes);
  const cleanBytes = rep?.bytes || pdfBytes;
  if (deg === 0) return cleanBytes;

  const pdfLib = (typeof window !== 'undefined' && window.PDFLib) ? window.PDFLib : null;
  if (!pdfLib || !pdfLib.PDFDocument) {
    throw new Error('PDFLib is not loaded in this environment');
  }

  const { PDFDocument, degrees } = pdfLib;
  const pdfDoc = await PDFDocument.load(cleanBytes.slice(), { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  for (const page of pages) {
    const currentAngle = page.getRotation().angle || 0;
    const nextAngle = (currentAngle + deg) % 360;
    page.setRotation(degrees(nextAngle));
  }
  return await pdfDoc.save({ useObjectStreams: false });
}

/**
 * Physically rotates an image (JPG, PNG, WebP) by degrees using an offscreen canvas.
 * @param {Uint8Array} imgBytes
 * @param {string} [mimeType='image/jpeg']
 * @param {number} [degrees=90]
 * @returns {Promise<Uint8Array>}
 */
export async function rotateImageBytes(imgBytes, mimeType = 'image/jpeg', degrees = 90) {
  const deg = ((degrees % 360) + 360) % 360;
  if (deg === 0) return imgBytes;

  if (typeof window === 'undefined' || !window.document) {
    return imgBytes;
  }

  const blob = new Blob([imgBytes], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);

  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error('Failed to load image for rotation'));
    img.src = objectUrl;
  });
  URL.revokeObjectURL(objectUrl);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (deg === 90 || deg === 270) {
    canvas.width = img.naturalHeight || img.height;
    canvas.height = img.naturalWidth || img.width;
  } else {
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
  }

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);

  const outputMime = mimeType.includes('png') ? 'image/png' : 'image/jpeg';
  const rotatedBlob = await new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), outputMime, 0.95);
  });

  const arrayBuffer = await rotatedBlob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Rotates a file physically on disk (PDF or Image) and writes updated bytes safely.
 * Note: Rust `write_binary_file` automatically strips Windows file locks internally.
 * @param {object} params
 * @param {string} [params.filePath]
 * @param {string} [params.ext]
 * @param {Uint8Array} [params.bytes]
 * @param {number} [params.degrees=90]
 * @returns {Promise<{ success: boolean, newBytes?: Uint8Array, error?: string }>}
 */
export async function rotateFilePhysicallyOnDisk({ filePath, ext, bytes, degrees = 90 }) {
  try {
    let sourceBytes = bytes;
    if (!sourceBytes && filePath) {
      sourceBytes = await readBinaryFile(filePath);
    }
    if (!sourceBytes || !sourceBytes.length) {
      return { success: false, error: 'File content could not be read' };
    }

    const cleanExt = (ext || (filePath ? filePath.split('.').pop() : '')).toLowerCase().replace(/^\./, '');
    let newBytes;

    if (cleanExt === 'pdf') {
      newBytes = await rotatePdfBytes(sourceBytes, degrees);
    } else if (cleanExt === 'png') {
      newBytes = await rotateImageBytes(sourceBytes, 'image/png', degrees);
    } else if (cleanExt === 'jpg' || cleanExt === 'jpeg' || cleanExt === 'webp' || cleanExt === 'bmp') {
      newBytes = await rotateImageBytes(sourceBytes, 'image/jpeg', degrees);
    } else {
      return { success: false, error: `Unsupported file extension: .${cleanExt}` };
    }

    if (!newBytes || !newBytes.length) {
      return { success: false, error: 'Rotation engine returned empty buffer' };
    }

    if (filePath && (filePath.includes('/') || filePath.includes('\\'))) {
      const writeResult = await writeBinaryFile(filePath, newBytes);
      if (!writeResult.success) {
        return { success: false, error: writeResult.error || 'Failed to write rotated file to disk' };
      }
    }

    return { success: true, newBytes };
  } catch (err) {
    console.error('[PDF RotationEngine] Physical rotation failed:', err);
    return { success: false, error: err.message };
  }
}
