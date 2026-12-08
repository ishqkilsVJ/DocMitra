/**
 * tools/extra_tools/vault_store.js
 * DocMitra Credential Vault — Encrypted Multi-Portal ID/Password Data Engine
 * Supports 400-500+ Student (multi-year batches), Staff & College records,
 * Smart Excel (.xlsx) import/template export, Access Audit Log & Smart Paste sequencing.
 */

import readXlsxFile from 'read-excel-file/universal';
import writeXlsxFile from 'write-excel-file/universal';
import {
  encryptVaultData,
  decryptVaultData,
  generateTotpSecret,
  verifyTotpCode,
  generateRecoveryCode,
  sha256Hex
} from './vault_crypto.js';

export const VAULT_STORAGE_KEY = 'docmitra_credential_vault_enc_v1';
export const VAULT_AUDIT_KEY = 'docmitra_credential_vault_audit_v1';
export const DEFAULT_PORTALS = ['Swayam', 'MSBNPE', 'MahaDBT', 'CET Cell', 'College Portal'];

function uid(prefix = 'v') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isVaultConfigured(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return false;
  return Boolean(storage.getItem(VAULT_STORAGE_KEY));
}

export function loadVaultAuditLog(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(VAULT_AUDIT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 100) : [];
  } catch (_) {
    return [];
  }
}

export function appendVaultAuditEntry(eventType, detail = '', storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const entry = {
    id: uid('aud'),
    at: Date.now(),
    event: String(eventType || 'INFO'),
    detail: String(detail || '')
  };
  const next = [entry, ...loadVaultAuditLog(storage)].slice(0, 100);
  if (storage) {
    try {
      storage.setItem(VAULT_AUDIT_KEY, JSON.stringify(next));
    } catch (_) {}
  }
  return next;
}

export function createEmptyVaultPayload(totpSecret, recoveryHash = '') {
  return {
    version: 1,
    totpSecret,
    recoveryHash,
    records: [],
    customPortals: []
  };
}

export async function setupNewEncryptedVault({
  masterPassword,
  totpSecret,
  otpCode,
  recoveryCode,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
}) {
  if (!masterPassword || masterPassword.length < 6) {
    throw new Error('Master Password must be at least 6 characters.');
  }
  const otpValid = await verifyTotpCode(totpSecret, otpCode);
  if (!otpValid) {
    throw new Error('Invalid 6-digit Authenticator OTP code. Please check your phone clock and try again.');
  }

  const finalRecovery = recoveryCode || generateRecoveryCode();
  const recoveryHash = await sha256Hex(finalRecovery.trim().toUpperCase());
  const payload = createEmptyVaultPayload(totpSecret, recoveryHash);

  const envelope = await encryptVaultData(payload, masterPassword);
  const recoveryEnvelope = await encryptVaultData(payload, finalRecovery.trim().toUpperCase());
  const stored = { version: 1, envelope, recoveryEnvelope };

  if (storage) {
    storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(stored));
  }
  appendVaultAuditEntry('VAULT_CREATED', 'Master password + 2FA Authenticator enabled', storage);
  return { payload, recoveryCode: finalRecovery };
}

export async function unlockEncryptedVault({
  masterPassword,
  otpCode,
  recoveryCode = '',
  storage = typeof localStorage !== 'undefined' ? localStorage : null
}) {
  if (!storage) throw new Error('Storage unavailable');
  const raw = storage.getItem(VAULT_STORAGE_KEY);
  if (!raw) throw new Error('Vault is not configured yet.');

  const stored = JSON.parse(raw);

  // Recovery unlock flow (when phone Authenticator is lost)
  if (recoveryCode && recoveryCode.trim()) {
    const cleanRec = recoveryCode.trim().toUpperCase();
    try {
      const payload = await decryptVaultData(stored.recoveryEnvelope, cleanRec);
      appendVaultAuditEntry('RECOVERY_UNLOCK_SUCCESS', 'Vault unlocked via Emergency Recovery Code', storage);
      return payload;
    } catch (_) {
      appendVaultAuditEntry('RECOVERY_UNLOCK_FAILED', 'Invalid Emergency Recovery Code attempt', storage);
      throw new Error('Invalid Emergency Recovery Code.');
    }
  }

  // Standard 2-Step Unlock: 1) Decrypt via Master Password, 2) Verify 6-digit TOTP OTP
  let payload = null;
  try {
    payload = await decryptVaultData(stored.envelope, masterPassword);
  } catch (_) {
    appendVaultAuditEntry('UNLOCK_FAILED_PASSWORD', 'Incorrect Master Password entered', storage);
    throw new Error('Incorrect Master Password.');
  }

  const otpOk = await verifyTotpCode(payload.totpSecret, otpCode);
  if (!otpOk) {
    appendVaultAuditEntry('UNLOCK_FAILED_OTP', 'Password matched, but 2FA Authenticator OTP failed', storage);
    throw new Error('Invalid 6-digit Authenticator OTP.');
  }

  appendVaultAuditEntry('UNLOCK_SUCCESS', 'Vault unlocked with Password + 2FA OTP', storage);
  return payload;
}

export async function saveEncryptedVaultPayload({
  payload,
  masterPassword,
  recoveryCode = '',
  storage = typeof localStorage !== 'undefined' ? localStorage : null
}) {
  if (!storage || !masterPassword) throw new Error('Cannot save vault without active session password');
  const raw = storage.getItem(VAULT_STORAGE_KEY);
  const prevStored = raw ? JSON.parse(raw) : {};
  const envelope = await encryptVaultData(payload, masterPassword);
  let recoveryEnvelope = prevStored.recoveryEnvelope || null;
  if (recoveryCode && recoveryCode.trim()) {
    recoveryEnvelope = await encryptVaultData(payload, recoveryCode.trim().toUpperCase());
  }
  storage.setItem(VAULT_STORAGE_KEY, JSON.stringify({
    version: 1,
    envelope,
    recoveryEnvelope
  }));
}

export function normalizeCategory(val) {
  const s = String(val || '').toLowerCase().trim();
  if (s.includes('staff') || s.includes('teacher') || s.includes('faculty') || s.includes('clerk')) return 'staff';
  if (s.includes('college') || s.includes('principal') || s.includes('institute') || s.includes('admin')) return 'college';
  return 'student';
}

export function upsertPortalCredential(payload, entryInput) {
  const name = String(entryInput.name || '').trim();
  const batchYear = String(entryInput.batchYear || '').trim() || 'General';
  const category = normalizeCategory(entryInput.category);
  const portal = String(entryInput.portal || '').trim() || 'Swayam';
  const portalUid = String(entryInput.uid || '').trim();
  const username = String(entryInput.username || '').trim();
  const password = String(entryInput.password ?? '');
  const note = String(entryInput.note || '').trim();

  if (!name) throw new Error('Profile / Student Name is required.');
  if (!portalUid && !username && !password) {
    throw new Error('At least UID, Username, or Password is required.');
  }

  const records = [...(payload.records || [])];
  const customPortals = new Set(payload.customPortals || []);
  if (!DEFAULT_PORTALS.some(p => p.toLowerCase() === portal.toLowerCase())) {
    customPortals.add(portal);
  }

  const portalItem = {
    id: entryInput.portalEntryId || uid('pe'),
    portal,
    uid: portalUid,
    username,
    password,
    note,
    updatedAt: Date.now()
  };

  let recIdx = -1;
  if (entryInput.recordId) {
    recIdx = records.findIndex(r => r.id === entryInput.recordId);
  }
  if (recIdx === -1) {
    recIdx = records.findIndex(r =>
      r.name.toLowerCase() === name.toLowerCase() &&
      r.batchYear.toLowerCase() === batchYear.toLowerCase() &&
      r.category === category
    );
  }

  if (recIdx === -1) {
    records.unshift({
      id: uid('rec'),
      category,
      name,
      batchYear,
      portals: [portalItem]
    });
    return {
      payload: { ...payload, records, customPortals: Array.from(customPortals) },
      action: 'added'
    };
  }

  const existing = records[recIdx];
  const existingPortals = [...(existing.portals || [])];
  const pIdx = existingPortals.findIndex(p =>
    (entryInput.portalEntryId && p.id === entryInput.portalEntryId) ||
    p.portal.toLowerCase() === portal.toLowerCase()
  );

  if (pIdx !== -1) {
    existingPortals[pIdx] = { ...existingPortals[pIdx], ...portalItem, id: existingPortals[pIdx].id };
  } else {
    existingPortals.push(portalItem);
  }

  records[recIdx] = {
    ...existing,
    category,
    name,
    batchYear,
    portals: existingPortals
  };

  return {
    payload: { ...payload, records, customPortals: Array.from(customPortals) },
    action: pIdx !== -1 ? 'updated' : 'portal_added'
  };
}

export function deletePortalCredential(payload, recordId, portalEntryId) {
  const nextRecords = [];
  for (const rec of (payload.records || [])) {
    if (rec.id !== recordId) {
      nextRecords.push(rec);
      continue;
    }
    const remainingPortals = (rec.portals || []).filter(p => p.id !== portalEntryId);
    if (remainingPortals.length > 0) {
      nextRecords.push({ ...rec, portals: remainingPortals });
    }
  }
  return { ...payload, records: nextRecords };
}

export function getAllPortalNames(payload) {
  const set = new Set(DEFAULT_PORTALS);
  for (const p of (payload?.customPortals || [])) {
    if (p) set.add(p);
  }
  for (const rec of (payload?.records || [])) {
    for (const pe of (rec.portals || [])) {
      if (pe.portal) set.add(pe.portal);
    }
  }
  return Array.from(set);
}

export function getAllBatchYears(payload) {
  const set = new Set();
  for (const rec of (payload?.records || [])) {
    if (rec.batchYear) set.add(rec.batchYear);
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function flattenAndFilterVaultRecords(payload, { category = 'all', batchYear = 'all', portal = 'all', query = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const out = [];

  for (const rec of (payload?.records || [])) {
    if (category !== 'all' && rec.category !== category) continue;
    if (batchYear !== 'all' && rec.batchYear !== batchYear) continue;

    for (const pe of (rec.portals || [])) {
      if (portal !== 'all' && pe.portal.toLowerCase() !== portal.toLowerCase()) continue;
      if (q) {
        const haystack = `${rec.name} ${rec.batchYear} ${rec.category} ${pe.portal} ${pe.uid} ${pe.username}`.toLowerCase();
        if (!haystack.includes(q)) continue;
      }
      out.push({ record: rec, portalEntry: pe });
    }
  }
  return out;
}

/**
 * Builds ordered steps for Smart Ctrl+V Auto-Step Multi-Field Paste.
 * 2-field portals (e.g. Swayam): [Username, Password]
 * 3-field portals (e.g. MSBNPE): [UID, Username, Password]
 */
export function buildPasteSequenceSteps(portalEntry) {
  if (!portalEntry) return [];
  const steps = [];
  if (portalEntry.uid && String(portalEntry.uid).trim()) {
    steps.push({ label: 'UID', value: String(portalEntry.uid).trim() });
  }
  if (portalEntry.username && String(portalEntry.username).trim()) {
    steps.push({ label: 'Username', value: String(portalEntry.username).trim() });
  }
  if (portalEntry.password && String(portalEntry.password).length > 0) {
    steps.push({ label: 'Password', value: String(portalEntry.password) });
  }
  return steps;
}

function detectHeaderColumnMap(headerRow = []) {
  const map = { name: -1, batchYear: -1, category: -1, portal: -1, uid: -1, username: -1, password: -1, note: -1 };
  headerRow.forEach((cell, idx) => {
    const h = String(cell || '').toLowerCase().replace(/[_\-]+/g, ' ').trim();
    if (!h) return;
    if (map.uid === -1 && (h === 'uid' || h.includes('enrollment') || h.includes('enrolment') || h.includes('prn') || h.includes('gr no'))) {
      map.uid = idx;
    } else if (map.password === -1 && (h.includes('password') || h === 'pass' || h === 'pwd')) {
      map.password = idx;
    } else if (map.username === -1 && (h.includes('username') || h.includes('user id') || h === 'userid' || h.includes('login') || h === 'user' || h.includes('mobile') || h === 'id')) {
      map.username = idx;
    } else if (map.name === -1 && (h.includes('student') || h.includes('full name') || h === 'name' || h.includes('staff') || h.includes('candidate'))) {
      map.name = idx;
    } else if (map.batchYear === -1 && (h.includes('batch') || h.includes('year') || h.includes('session'))) {
      map.batchYear = idx;
    } else if (map.category === -1 && (h.includes('category') || h.includes('role') || h.includes('type'))) {
      map.category = idx;
    } else if (map.portal === -1 && (h.includes('portal') || h.includes('website') || h.includes('site'))) {
      map.portal = idx;
    } else if (map.note === -1 && (h.includes('note') || h.includes('remark'))) {
      map.note = idx;
    }
  });
  return map;
}

export function importRowsIntoVault(payload, rows, defaults = { category: 'student', batchYear: '2025-26', portal: 'Swayam' }) {
  if (!Array.isArray(rows) || rows.length < 2) {
    throw new Error('Excel sheet must include a header row and at least 1 data row.');
  }

  const colMap = detectHeaderColumnMap(rows[0]);
  if (colMap.name === -1 && colMap.username === -1 && colMap.uid === -1) {
    throw new Error('Could not recognize Name, UID, or Username columns in header row.');
  }

  let working = payload;
  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!Array.isArray(r) || r.every(c => c === null || c === undefined || String(c).trim() === '')) {
      continue;
    }
    const readCol = (idx) => (idx >= 0 && r[idx] !== null && r[idx] !== undefined) ? String(r[idx]).trim() : '';

    const rawUid = readCol(colMap.uid);
    const rawUser = readCol(colMap.username);
    const rawPass = (colMap.password >= 0 && r[colMap.password] !== null && r[colMap.password] !== undefined) ? String(r[colMap.password]) : '';
    const rawName = readCol(colMap.name) || rawUser || rawUid;
    if (!rawName || (!rawUid && !rawUser && !rawPass)) {
      skipped++;
      continue;
    }

    const res = upsertPortalCredential(working, {
      name: rawName,
      batchYear: readCol(colMap.batchYear) || defaults.batchYear || 'General',
      category: readCol(colMap.category) || defaults.category || 'student',
      portal: readCol(colMap.portal) || defaults.portal || 'Swayam',
      uid: rawUid,
      username: rawUser,
      password: rawPass,
      note: readCol(colMap.note)
    });
    working = res.payload;
    if (res.action === 'updated' || res.action === 'portal_added') updated++;
    else added++;
  }

  return { payload: working, added, updated, skipped };
}

export async function parseXlsxFileToRows(fileOrBytes) {
  return readXlsxFile(fileOrBytes);
}

export async function buildVaultTemplateXlsxBlob() {
  const rows = [
    [
      { value: 'Student Name', fontWeight: 'bold' },
      { value: 'Category', fontWeight: 'bold' },
      { value: 'Batch Year', fontWeight: 'bold' },
      { value: 'Portal', fontWeight: 'bold' },
      { value: 'UID', fontWeight: 'bold' },
      { value: 'Username', fontWeight: 'bold' },
      { value: 'Password', fontWeight: 'bold' },
      { value: 'Note', fontWeight: 'bold' }
    ],
    [
      { value: 'Example Student Name', type: String },
      { value: 'student', type: String },
      { value: '2025-26', type: String },
      { value: 'MSBNPE', type: String },
      { value: 'MH2025001', type: String },
      { value: '2025138646', type: String },
      { value: 'Pass@123', type: String },
      { value: '3-Field Portal Example (Replace with real rows)', type: String }
    ]
  ];
  return writeXlsxFile(rows);
}

export { generateTotpSecret, generateRecoveryCode };
