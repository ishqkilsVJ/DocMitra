/* ==========================================================================
   DocMitra — Shared Settings & Student Excel/CSV Export/Import Service
   Standalone (zero UI-instance coupling; safe when Document Register closed)
   ========================================================================== */

import writeXlsxFile from 'write-excel-file/universal';
import readXlsxFile from 'read-excel-file/universal';
import { selectNativeSavePath } from './native-bridge-service.js';

const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year'];

const DEFAULT_STUDENT_EXCEL_FIELDS = [
  { key: 'name', label: 'NAME OF STUDENT', enabled: true },
  { key: 'batchYear', label: 'BATCH', enabled: true },
  { key: 'year', label: 'YEAR', enabled: true },
  { key: 'admissionNo', label: 'ADMISSION NO', enabled: true },
  { key: 'rollNo', label: 'ROLL NO', enabled: true },
  { key: 'course', label: 'COURSE', enabled: true },
  { key: 'aadhaarNo', label: 'AADHAAR NO', enabled: true },
  { key: 'dob', label: 'DOB', enabled: true },
  { key: 'category', label: 'CAT', enabled: true },
  { key: 'panNo', label: 'PAN No.', enabled: false },
  { key: 'mobile', label: 'Mobile No.', enabled: false }
];

export function exportSettingsToFile(state) {
  const payload = {
    format: 'BulkStudentRenamerSettings',
    version: 1,
    exportedAt: new Date().toISOString(),
    groups: state.groups,
    profiles: state.profiles,
    checklists: state.checklists,
    spelling: state.spelling,
    style: state.style
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `student-renamer-settings-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function importSettingsFromFile(file, state) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No backup file selected.'));

    if (file.size > 5 * 1024 * 1024) {
      return reject(new Error('Backup file exceeds maximum allowed size (5 MB).'));
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || typeof data !== 'object') {
          throw new Error('Invalid JSON data.');
        }
        if (data.format !== 'BulkStudentRenamerSettings') {
          throw new Error('Invalid settings backup format. Expected BulkStudentRenamerSettings.');
        }

        if (data.groups && typeof data.groups === 'object') {
          state.groups = JSON.parse(JSON.stringify(data.groups));
        }
        if (data.profiles && typeof data.profiles === 'object') {
          state.profiles = JSON.parse(JSON.stringify(data.profiles));
        }
        if (data.checklists && typeof data.checklists === 'object') {
          state.checklists = JSON.parse(JSON.stringify(data.checklists));
        }
        if (data.spelling && typeof data.spelling === 'object') {
          state.spelling = JSON.parse(JSON.stringify(data.spelling));
        }
        if (['preserve', 'upper', 'lower', 'title'].includes(data.style)) {
          state.style = data.style;
        }

        state.active = Object.keys(state.profiles || {})[0] || 'Default';
        resolve(state);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read the file.'));
    reader.readAsText(file);
  });
}

function readStoredJson(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

export function normalizeAcademicYearLabel(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '1st Year';
  if (/^1|first|\bfy\b/i.test(s)) return '1st Year';
  if (/^2|second|\bsy\b/i.test(s)) return '2nd Year';
  if (/^3|third|\bty\b/i.test(s)) return '3rd Year';
  return s;
}

function getExcelColumnsSchema(options = {}, includeStatusColumns = false) {
  const docregSettings = readStoredJson('docmitra_docreg_settings', {});
  const masterColCfg = readStoredJson('docmitra_master_student_col_config', {});
  const deletedSet = new Set(
    options.deletedBuiltInFields ||
    masterColCfg.deleted ||
    docregSettings.deletedBuiltInFields ||
    []
  );
  const colLabels = {
    ...(docregSettings.fieldColumnLabels || {}),
    ...(masterColCfg.labels || {}),
    ...(options.fieldColumnLabels || {})
  };
  const baseFields = Array.isArray(options.enabledFields) && options.enabledFields.length > 0
    ? [...options.enabledFields]
    : (Array.isArray(docregSettings.enabledFields) && docregSettings.enabledFields.length > 0
      ? [...docregSettings.enabledFields]
      : [...DEFAULT_STUDENT_EXCEL_FIELDS]);

  // Ensure batchYear is always represented alongside name unless explicitly deleted by the operator
  if (!baseFields.some(f => f.key === 'batchYear') && !deletedSet.has('batchYear')) {
    const nameIdx = baseFields.findIndex(f => f.key === 'name');
    const batchDef = { key: 'batchYear', label: 'BATCH', enabled: true };
    if (nameIdx !== -1) baseFields.splice(nameIdx + 1, 0, batchDef);
    else baseFields.unshift(batchDef);
  }

  const coreAlwaysInclude = new Set(['name', 'batchYear', 'admissionNo', 'rollNo', 'year', 'category', 'course', 'dob', 'aadhaarNo']);
  const builtInFields = baseFields.filter(f => !f.isCustom && !deletedSet.has(f.key) && (f.enabled || coreAlwaysInclude.has(f.key)));
  const customColumns = Array.isArray(options.customColumns)
    ? options.customColumns
    : (readStoredJson('docmitra_master_custom_columns', null) || docregSettings.customColumns || []);

  const cols = [
    ...builtInFields.map(f => ({
      kind: 'builtin',
      key: f.key,
      label: colLabels[f.key] || f.label,
      width: f.key === 'name' ? 30 : (f.key === 'year' || f.key === 'batchYear' ? 20 : (f.key === 'aadhaarNo' || f.key === 'admissionNo' ? 20 : 18))
    })),
    ...customColumns.map(c => ({
      kind: 'custom',
      key: c.key,
      label: c.label,
      type: c.type || 'text',
      width: Math.max(18, Math.min(32, String(c.label || '').length + 6))
    }))
  ];

  if (includeStatusColumns) {
    cols.push(
      { kind: 'status', key: '_receiptStatus', label: 'Receipt Status', width: 20 },
      { kind: 'status', key: '_docsSubmitted', label: 'Documents Submitted', width: 20 }
    );
  }
  return { cols, customColumnsCount: customColumns.length, enabledFields: builtInFields, customColumns, colLabels };
}

function sanitizeSheetTitle(rawTitle, usedNames = new Set()) {
  let clean = String(rawTitle || 'Sheet').replace(/[\[\]:*?\/\\]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) clean = 'Sheet';
  clean = clean.slice(0, 31);
  let candidate = clean;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const suffixStr = ` ${suffix}`;
    candidate = clean.slice(0, 31 - suffixStr.length) + suffixStr;
    suffix++;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function buildStyledHeaderRow(cols) {
  return cols.map(c => ({
    value: String(c.label),
    type: String,
    fontWeight: 'bold',
    backgroundColor: '#1e3a8a',
    color: '#ffffff',
    align: 'center',
    alignVertical: 'center',
    height: 24,
    borderColor: '#cbd5e1',
    borderStyle: 'thin'
  }));
}

async function workbookToBytes(sheets) {
  const blob = await writeXlsxFile(sheets).toBlob();
  const arrBuf = await blob.arrayBuffer();
  return {
    blob,
    bytes: new Uint8Array(arrBuf),
    sheetNames: sheets.map(s => s.sheet)
  };
}

export async function generateStudentTemplateXlsxBytes(options = {}) {
  const { cols, customColumnsCount } = getExcelColumnsSchema(options, false);
  const headerRow = buildStyledHeaderRow(cols);

  const sampleMap = {
    admissionNo: 'ADM-2026-0001',
    rollNo: '101',
    name: 'ANJALI SURESH PADVI',
    batchYear: '2026-27',
    year: '1st Year',
    category: 'ST',
    dob: '2006-05-15',
    aadhaarNo: '5076 0835 5179',
    panNo: 'ABCDE1234F',
    mobile: '9876543210',
    course: 'GNM Nursing'
  };

  const sampleRow = cols.map(c => ({
    value: c.kind === 'custom'
      ? (c.type === 'date' ? '2026-06-15' : (c.type === 'number' ? '101' : (c.type === 'photo' ? 'Sample Photo (Upload in App)' : `Sample ${c.label}`)))
      : (sampleMap[c.key] || ''),
    type: String,
    color: '#475569',
    fontStyle: 'italic',
    borderColor: '#e2e8f0',
    borderStyle: 'thin'
  }));

  const sheet = {
    sheet: 'Student Import Template',
    data: [headerRow, sampleRow],
    columns: cols.map(c => ({ width: c.width })),
    stickyRowsCount: 1
  };

  const result = await workbookToBytes([sheet]);
  return {
    ...result,
    headers: cols.map(c => c.label),
    customColumnsCount
  };
}

export async function exportStudentsRosterXlsxBytes(options = {}) {
  const { cols, customColumnsCount } = getExcelColumnsSchema(options, true);
  const headerRow = buildStyledHeaderRow(cols);
  const students = Array.isArray(options.students) ? options.students : [];
  const records = options.records || readStoredJson('docmitra_docreg_records', {});
  const presets = options.presets || readStoredJson('docmitra_docreg_presets', {});
  const activePreset = options.activePreset || (typeof localStorage !== 'undefined' ? localStorage.getItem('docmitra_docreg_active_preset') : null) || 'ADMISSION';

  const grouped = new Map();
  students.forEach(student => {
    const yr = student.year ? normalizeAcademicYearLabel(student.year) : '1st Year';
    if (!grouped.has(yr)) grouped.set(yr, []);
    grouped.get(yr).push(student);
  });
  if (grouped.size === 0) grouped.set('1st Year', []);

  const orderedYears = [
    ...ACADEMIC_YEARS.filter(y => grouped.has(y)),
    ...Array.from(grouped.keys()).filter(y => !ACADEMIC_YEARS.includes(y)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  ];

  const usedNames = new Set();
  const sheets = orderedYears.map(yr => {
    const sheetName = sanitizeSheetTitle(yr, usedNames);
    const yrStudents = grouped.get(yr) || [];

    const dataRows = yrStudents.map((student, rowIdx) => {
      const recKey = `${student.id}_${activePreset}`;
      const rec = records?.[recKey] || records?.[`${student.id}::${activePreset}`] || records?.[student.id]?.[activePreset] || records?.[student.id];
      const docs = Array.isArray(rec?.documents) ? rec.documents : [];
      const defaultTotal = Array.isArray(presets?.[activePreset]) ? presets[activePreset].length : docs.length;
      const submittedCount = docs.filter(d => Boolean(d && (d.submitted || d.status === 'OK'))).length;
      const totalCount = docs.length || defaultTotal;
      const isGenerated = Boolean(rec?.isGenerated || rec?.revision > 0 || submittedCount > 0);
      const bg = rowIdx % 2 === 1 ? '#f8fafc' : '#ffffff';

      return cols.map(c => {
        let val = '';
        if (c.kind === 'custom') {
          if (c.type === 'photo') {
            val = student.customFields?.[c.key] ? '✓ Photo' : '';
          } else {
            val = student.customFields?.[c.key] ?? '';
          }
        } else if (c.kind === 'status') {
          if (c.key === '_receiptStatus') {
            val = isGenerated ? '✓ Generated' : 'Not Generated';
          } else {
            val = isGenerated ? `${submittedCount}/${totalCount}` : `0/${totalCount}`;
          }
        } else {
          val = student[c.key] ?? '';
        }
        return {
          value: String(val),
          type: String,
          backgroundColor: bg,
          borderColor: '#e2e8f0',
          borderStyle: 'thin'
        };
      });
    });

    return {
      sheet: sheetName,
      data: [headerRow, ...dataRows],
      columns: cols.map(c => ({ width: c.width })),
      stickyRowsCount: 1
    };
  });

  const result = await workbookToBytes(sheets);
  return {
    ...result,
    totalStudents: students.length,
    headers: cols.map(c => c.label),
    customColumnsCount
  };
}

function formatCellValue(raw) {
  if (raw === null || raw === undefined) return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getUTCFullYear();
    const m = String(raw.getUTCMonth() + 1).padStart(2, '0');
    const d = String(raw.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(raw).trim();
}

function parseTabularRowsToStudents(rows, sheetName = '', options = {}) {
  if (!Array.isArray(rows) || rows.length < 2) return [];
  const { enabledFields, customColumns, colLabels } = getExcelColumnsSchema(options, false);
  const headers = rows[0].map(h => formatCellValue(h).toLowerCase());
  if (headers.every(h => !h)) return [];

  const fieldMapping = {};
  const customFieldMapping = {};
  const ignoredCols = new Set();
  const readOnlyHeaders = ['receipt status', 'documents submitted', 'sr.no', 'sr no', 'serial no', 'sr.'];

  headers.forEach((hdr, colIdx) => {
    if (!hdr || readOnlyHeaders.includes(hdr)) {
      ignoredCols.add(colIdx);
      return;
    }
    for (const cc of customColumns) {
      if (hdr === String(cc.label || '').toLowerCase() || hdr === String(cc.key || '').toLowerCase()) {
        customFieldMapping[colIdx] = cc.key;
        return;
      }
    }
    for (const f of enabledFields) {
      const effectiveLbl = String(colLabels?.[f.key] || f.label || '').toLowerCase();
      const origLbl = String(f.label || '').toLowerCase();
      const key = f.key.toLowerCase();
      if (hdr === effectiveLbl || hdr === origLbl || hdr === key) {
        fieldMapping[colIdx] = f.key;
        break;
      }
    }
    if (!fieldMapping[colIdx]) {
      for (const f of enabledFields) {
        const effectiveLbl = String(colLabels?.[f.key] || f.label || '').toLowerCase();
        const key = f.key.toLowerCase();
        if (hdr.includes(key) || (effectiveLbl && (hdr === effectiveLbl || effectiveLbl.includes(hdr)))) {
          fieldMapping[colIdx] = f.key;
          break;
        }
      }
    }
    if (!fieldMapping[colIdx]) {
      if (hdr.includes('name') || hdr.includes('student')) fieldMapping[colIdx] = 'name';
      else if (hdr.includes('batch')) fieldMapping[colIdx] = 'batchYear';
      else if (hdr.includes('adm') || hdr.includes('reg')) fieldMapping[colIdx] = 'admissionNo';
      else if (hdr.includes('roll')) fieldMapping[colIdx] = 'rollNo';
      else if (hdr.includes('year') || hdr === 'yr') fieldMapping[colIdx] = 'year';
      else if (hdr.includes('cat') || hdr.includes('caste')) fieldMapping[colIdx] = 'category';
      else if (hdr.includes('birth') || hdr.includes('dob')) fieldMapping[colIdx] = 'dob';
      else if (hdr.includes('aadhaar') || hdr.includes('aadhar') || hdr.includes('uid')) fieldMapping[colIdx] = 'aadhaarNo';
      else if (hdr.includes('pan')) fieldMapping[colIdx] = 'panNo';
      else if (hdr.includes('mobile') || hdr.includes('phone') || hdr.includes('contact')) fieldMapping[colIdx] = 'mobile';
      else if (hdr.includes('course') || hdr.includes('branch') || hdr.includes('class')) fieldMapping[colIdx] = 'course';
    }
  });

  const sheetLower = String(sheetName || '').toLowerCase();
  const inferredYearFromSheet = /(1st|2nd|3rd|first|second|third|fy|sy|ty|year)/i.test(sheetLower)
    ? normalizeAcademicYearLabel(sheetName)
    : '1st Year';

  const yrNow = new Date().getFullYear();
  const defaultBatch = `${yrNow}-${String(yrNow + 1).slice(-2)}`;

  const parsedStudents = [];
  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (!Array.isArray(cols) || cols.length === 0) continue;
    const studentObj = {
      name: '',
      batchYear: defaultBatch,
      admissionNo: '',
      rollNo: '',
      year: inferredYearFromSheet,
      category: 'OPEN',
      dob: '',
      aadhaarNo: '',
      panNo: '',
      mobile: '',
      course: 'GNM Nursing',
      customFields: {}
    };
    let hasYearCell = false;
    cols.forEach((rawVal, colIdx) => {
      if (ignoredCols.has(colIdx)) return;
      const val = formatCellValue(rawVal);
      if (customFieldMapping[colIdx]) {
        const cKey = customFieldMapping[colIdx];
        const ccMeta = customColumns.find(c => c.key === cKey);
        if (ccMeta?.type === 'photo' && (val === '✓ Photo' || val === 'Sample Photo (Upload in App)' || !val.startsWith('data:'))) {
          return;
        }
        studentObj.customFields[cKey] = val;
      } else {
        const fieldKey = fieldMapping[colIdx];
        if (fieldKey) {
          if (fieldKey === 'year' && val) {
            hasYearCell = true;
            studentObj.year = normalizeAcademicYearLabel(val);
          } else if (val || (fieldKey !== 'year' && fieldKey !== 'batchYear')) {
            studentObj[fieldKey] = val;
          }
        }
      }
    });
    if (!hasYearCell) studentObj.year = inferredYearFromSheet;
    if (studentObj.name) parsedStudents.push(studentObj);
  }
  return parsedStudents;
}

export async function parseStudentsXlsxBuffer(input, options = {}) {
  if (!input) return { students: [], sheetNames: [] };
  const sheets = await readXlsxFile(input);
  const allStudents = [];
  const sheetNames = [];
  for (const sh of sheets) {
    sheetNames.push(sh.sheet);
    allStudents.push(...parseTabularRowsToStudents(sh.data, sh.sheet, options));
  }
  return { students: allStudents, sheetNames };
}

function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (c === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  result.push(cur);
  return result;
}

export function parseStudentsCsvText(csvText, options = {}) {
  if (!csvText) return [];
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  const lines = cleanText.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length < 2) return [];
  const rows = lines.map(parseCsvLine);
  return parseTabularRowsToStudents(rows, '', options);
}

export function mergeImportedStudents(existingStudents = [], parsedList = []) {
  const list = Array.isArray(existingStudents) ? existingStudents.map(s => ({ ...s, customFields: { ...(s.customFields || {}) } })) : [];
  let addedCount = 0;
  let updatedCount = 0;
  const yrNow = new Date().getFullYear();

  (parsedList || []).forEach(item => {
    const cleanName = String(item?.name || '').trim().toUpperCase();
    if (!cleanName) return;
    const normYear = normalizeAcademicYearLabel(item.year || '1st Year');
    const cleanAdm = String(item.admissionNo || '').trim();

    const existing = list.find(s =>
      (cleanAdm && String(s.admissionNo || '').trim().toUpperCase() === cleanAdm.toUpperCase()) ||
      (String(s.name || '').trim().toUpperCase() === cleanName && normalizeAcademicYearLabel(s.year || '1st Year') === normYear)
    );

    if (existing) {
      Object.assign(existing, {
        name: cleanName,
        year: normYear,
        admissionNo: cleanAdm || existing.admissionNo,
        rollNo: item.rollNo || existing.rollNo,
        batchYear: item.batchYear || existing.batchYear,
        category: item.category || existing.category,
        dob: item.dob || existing.dob,
        aadhaarNo: item.aadhaarNo || existing.aadhaarNo,
        panNo: item.panNo || existing.panNo,
        mobile: item.mobile || existing.mobile,
        course: item.course || existing.course,
        customFields: { ...(existing.customFields || {}), ...(item.customFields || {}) }
      });
      updatedCount++;
    } else {
      addedCount++;
      list.push({
        id: `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: cleanName,
        admissionNo: cleanAdm || `ADM-${yrNow}-${String(list.length + 1).padStart(4, '0')}`,
        rollNo: item.rollNo || '',
        year: normYear,
        batchYear: item.batchYear || `${yrNow}-${String(yrNow + 1).slice(-2)}`,
        category: item.category || 'OPEN',
        dob: item.dob || '',
        aadhaarNo: item.aadhaarNo || '',
        panNo: item.panNo || '',
        mobile: item.mobile || '',
        course: item.course || 'GNM Nursing',
        photoDataUrl: '',
        customFields: { ...(item.customFields || {}) }
      });
    }
  });

  return { students: list, addedCount, updatedCount, totalProcessed: addedCount + updatedCount };
}

export async function saveBinaryFileWithDialog(bytesUint8, defaultFileName, extension, filterName, mimeType, options = {}) {
  const invoke = typeof window !== 'undefined'
    ? (window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke)
    : null;

  if (typeof invoke === 'function') {
    const chosenPath = await selectNativeSavePath({
      defaultName: defaultFileName,
      extension,
      filterName
    });
    if (!chosenPath) return { success: false, cancelled: true };

    const extSuffix = `.${String(extension || '').replace(/^\./, '')}`;
    const finalPath = chosenPath.toLowerCase().endsWith(extSuffix.toLowerCase())
      ? chosenPath
      : `${chosenPath}${extSuffix}`;

    await invoke('write_binary_file', {
      path: finalPath,
      bytes: Array.from(bytesUint8)
    });

    if (options.openSavedFile) {
      invoke('open_file_external', { path: finalPath }).catch(() => { });
    } else {
      const parentFolder = finalPath.replace(/[\\/][^\\/]+$/, '');
      if (parentFolder) invoke('open_in_explorer', { path: parentFolder }).catch(() => { });
    }
    return { success: true, cancelled: false, path: finalPath };
  }

  const blob = new Blob([bytesUint8], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultFileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { success: true, cancelled: false, path: defaultFileName, isBrowserDownload: true };
}
