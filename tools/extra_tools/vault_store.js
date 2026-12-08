/**
 * tools/extra_tools/vault_store.js
 * DocMitra Credential Vault — Encrypted Multi-Portal ID/Password Data Engine
 * Supports 400-500+ Student (multi-year batches), Staff & College records,
 * Configurable Categories, Batch Years, Dynamic Portal Field Schemas (1-4 fields),
 * Strict Smart Excel (.xlsx) Import/Template Export, Access Audit Log & Smart Paste sequencing.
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
export const DEFAULT_CATEGORIES = ['student', 'staff', 'college'];
export const DEFAULT_BATCHES = ['2025-26', '2024-25', '2023-24'];
export const DEFAULT_PORTALS = ['Swayam', 'MSBNPE', 'MahaDBT', 'CET Cell', 'College Portal'];

export const FIELD_SLOT_DEFS = [
  { key: 'uid', defaultLabel: 'UID / Reg ID' },
  { key: 'username', defaultLabel: 'Username' },
  { key: 'password', defaultLabel: 'Password' },
  { key: 'extra', defaultLabel: 'Security PIN / 4th Field' }
];

export const DEFAULT_PORTAL_CONFIGS = [
  {
    name: 'Swayam',
    fields: [
      { key: 'uid', label: 'UID', enabled: false },
      { key: 'username', label: 'Username', enabled: true },
      { key: 'password', label: 'Password', enabled: true },
      { key: 'extra', label: '4th Field', enabled: false }
    ]
  },
  {
    name: 'MSBNPE',
    fields: [
      { key: 'uid', label: 'UID', enabled: true },
      { key: 'username', label: 'Username', enabled: true },
      { key: 'password', label: 'Password', enabled: true },
      { key: 'extra', label: '4th Field', enabled: false }
    ]
  },
  {
    name: 'MahaDBT',
    fields: [
      { key: 'uid', label: 'UID', enabled: false },
      { key: 'username', label: 'Username', enabled: true },
      { key: 'password', label: 'Password', enabled: true },
      { key: 'extra', label: '4th Field', enabled: false }
    ]
  },
  {
    name: 'CET Cell',
    fields: [
      { key: 'uid', label: 'UID', enabled: false },
      { key: 'username', label: 'Username', enabled: true },
      { key: 'password', label: 'Password', enabled: true },
      { key: 'extra', label: '4th Field', enabled: false }
    ]
  },
  {
    name: 'College Portal',
    fields: [
      { key: 'uid', label: 'UID', enabled: true },
      { key: 'username', label: 'Username', enabled: true },
      { key: 'password', label: 'Password', enabled: true },
      { key: 'extra', label: '4th Field', enabled: false }
    ]
  }
];

function uid(prefix = 'v') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function cloneFields(fields) {
  const byKey = new Map();
  (fields || []).forEach(f => {
    if (f?.key) {
      byKey.set(f.key, {
        key: f.key,
        label: String(f.label || '').trim() || FIELD_SLOT_DEFS.find(d => d.key === f.key)?.defaultLabel || f.key,
        enabled: Boolean(f.enabled)
      });
    }
  });
  return FIELD_SLOT_DEFS.map(def => {
    if (byKey.has(def.key)) return byKey.get(def.key);
    return {
      key: def.key,
      label: def.defaultLabel,
      enabled: def.key === 'username' || def.key === 'password'
    };
  });
}

export function ensureVaultSettings(payload) {
  const p = payload || {};
  const existing = p.settings || {};

  const catList = Array.isArray(existing.categories) && existing.categories.length
    ? [...existing.categories]
    : [...DEFAULT_CATEGORIES];
  const catSet = new Set(catList.map(c => String(c || '').trim()).filter(Boolean));
  (p.records || []).forEach(r => {
    if (r?.category) catSet.add(String(r.category).trim());
  });

  const batchList = Array.isArray(existing.batches) && existing.batches.length
    ? [...existing.batches]
    : [...DEFAULT_BATCHES];
  const batchSet = new Set(batchList.map(b => String(b || '').trim()).filter(Boolean));
  (p.records || []).forEach(r => {
    if (r?.batchYear) batchSet.add(String(r.batchYear).trim());
  });

  const portalList = Array.isArray(existing.portalConfigs) && existing.portalConfigs.length
    ? existing.portalConfigs.map(pc => ({
        name: String(pc?.name || '').trim(),
        fields: cloneFields(pc?.fields)
      })).filter(pc => pc.name)
    : DEFAULT_PORTAL_CONFIGS.map(pc => ({ name: pc.name, fields: cloneFields(pc.fields) }));

  const hasPortal = (name) => portalList.some(pc => pc.name.toLowerCase() === name.toLowerCase());
  (p.customPortals || []).forEach(name => {
    const clean = String(name || '').trim();
    if (clean && !hasPortal(clean)) {
      portalList.push({ name: clean, fields: cloneFields(DEFAULT_PORTAL_CONFIGS[0].fields) });
    }
  });
  (p.records || []).forEach(r => {
    (r.portals || []).forEach(pe => {
      const clean = String(pe?.portal || '').trim();
      if (clean && !hasPortal(clean)) {
        const hasUid = Boolean(pe.uid && String(pe.uid).trim());
        const hasExtra = Boolean(pe.extra && String(pe.extra).trim());
        portalList.push({
          name: clean,
          fields: [
            { key: 'uid', label: 'UID', enabled: hasUid },
            { key: 'username', label: 'Username', enabled: true },
            { key: 'password', label: 'Password', enabled: true },
            { key: 'extra', label: '4th Field', enabled: hasExtra }
          ]
        });
      }
    });
  });

  return {
    categories: Array.from(catSet),
    batches: Array.from(batchSet),
    portalConfigs: portalList
  };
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
    version: 2,
    totpSecret,
    recoveryHash,
    records: [],
    customPortals: [],
    settings: ensureVaultSettings({ records: [], customPortals: [] })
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

  if (recoveryCode && recoveryCode.trim()) {
    const cleanRec = recoveryCode.trim().toUpperCase();
    try {
      const payload = await decryptVaultData(stored.recoveryEnvelope, cleanRec);
      payload.settings = ensureVaultSettings(payload);
      appendVaultAuditEntry('RECOVERY_UNLOCK_SUCCESS', 'Vault unlocked via Emergency Recovery Code', storage);
      return payload;
    } catch (_) {
      appendVaultAuditEntry('RECOVERY_UNLOCK_FAILED', 'Invalid Emergency Recovery Code attempt', storage);
      throw new Error('Invalid Emergency Recovery Code.');
    }
  }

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

  payload.settings = ensureVaultSettings(payload);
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

export function normalizeCategory(val, existingCategories = []) {
  const raw = String(val || '').trim();
  if (!raw) return existingCategories[0] || 'student';
  const matched = existingCategories.find(c => c.toLowerCase() === raw.toLowerCase());
  if (matched) return matched;
  const s = raw.toLowerCase();
  if (s === 'students' || s === 'student') return 'student';
  if (s === 'staff' || s.includes('teacher') || s.includes('faculty') || s.includes('clerk')) return 'staff';
  if (s === 'college' || s.includes('principal') || s.includes('institute') || s.includes('admin')) return 'college';
  return raw;
}

export function getAllCategories(payload) {
  return ensureVaultSettings(payload).categories;
}

export function getAllBatchYears(payload) {
  const batches = ensureVaultSettings(payload).batches;
  return [...batches].sort((a, b) => b.localeCompare(a));
}

export function getAllPortalConfigs(payload) {
  return ensureVaultSettings(payload).portalConfigs;
}

export function getAllPortalNames(payload) {
  return ensureVaultSettings(payload).portalConfigs.map(pc => pc.name);
}

export function getPortalConfig(payload, portalName) {
  const configs = getAllPortalConfigs(payload);
  const clean = String(portalName || '').trim().toLowerCase();
  const found = configs.find(pc => pc.name.toLowerCase() === clean);
  if (found) return found;
  return {
    name: String(portalName || 'Portal').trim() || 'Portal',
    fields: cloneFields(DEFAULT_PORTAL_CONFIGS[1].fields) // default includes UID/User/Pass fallback
  };
}

// --- Settings CRUD: Categories, Batches, Portal Field Schemas & Profiles ---

export function addVaultCategory(payload, name) {
  const clean = String(name || '').trim();
  if (!clean) throw new Error('Category name is required.');
  const settings = ensureVaultSettings(payload);
  if (settings.categories.some(c => c.toLowerCase() === clean.toLowerCase())) {
    return { ...payload, settings };
  }
  settings.categories = [...settings.categories, clean];
  return { ...payload, settings };
}

export function renameVaultCategory(payload, oldName, newName) {
  const cleanOld = String(oldName || '').trim();
  const cleanNew = String(newName || '').trim();
  if (!cleanOld || !cleanNew) throw new Error('Category name cannot be empty.');
  const settings = ensureVaultSettings(payload);
  settings.categories = Array.from(new Set(
    settings.categories.map(c => (c.toLowerCase() === cleanOld.toLowerCase() ? cleanNew : c))
  ));
  const records = (payload.records || []).map(r =>
    r.category?.toLowerCase() === cleanOld.toLowerCase() ? { ...r, category: cleanNew } : r
  );
  return { ...payload, records, settings };
}

export function deleteVaultCategory(payload, name) {
  const clean = String(name || '').trim();
  const settings = ensureVaultSettings(payload);
  const remaining = settings.categories.filter(c => c.toLowerCase() !== clean.toLowerCase());
  if (remaining.length === 0) throw new Error('At least 1 category must remain.');
  settings.categories = remaining;
  const fallback = remaining[0];
  const records = (payload.records || []).map(r =>
    r.category?.toLowerCase() === clean.toLowerCase() ? { ...r, category: fallback } : r
  );
  return { ...payload, records, settings };
}

export function addVaultBatch(payload, batchYear) {
  const clean = String(batchYear || '').trim();
  if (!clean) throw new Error('Batch / Year is required.');
  const settings = ensureVaultSettings(payload);
  if (settings.batches.some(b => b.toLowerCase() === clean.toLowerCase())) {
    return { ...payload, settings };
  }
  settings.batches = [clean, ...settings.batches];
  return { ...payload, settings };
}

export function renameVaultBatch(payload, oldBatch, newBatch) {
  const cleanOld = String(oldBatch || '').trim();
  const cleanNew = String(newBatch || '').trim();
  if (!cleanOld || !cleanNew) throw new Error('Batch / Year cannot be empty.');
  const settings = ensureVaultSettings(payload);
  settings.batches = Array.from(new Set(
    settings.batches.map(b => (b.toLowerCase() === cleanOld.toLowerCase() ? cleanNew : b))
  ));
  const records = (payload.records || []).map(r =>
    r.batchYear?.toLowerCase() === cleanOld.toLowerCase() ? { ...r, batchYear: cleanNew } : r
  );
  return { ...payload, records, settings };
}

export function deleteVaultBatch(payload, batchYear) {
  const clean = String(batchYear || '').trim();
  const settings = ensureVaultSettings(payload);
  const remaining = settings.batches.filter(b => b.toLowerCase() !== clean.toLowerCase());
  settings.batches = remaining.length ? remaining : ['General'];
  const fallback = settings.batches[0];
  const records = (payload.records || []).map(r =>
    r.batchYear?.toLowerCase() === clean.toLowerCase() ? { ...r, batchYear: fallback } : r
  );
  return { ...payload, records, settings };
}

export function upsertVaultPortalConfig(payload, { prevName = '', name, fields }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Portal name is required.');
  const cleanFields = cloneFields(fields);
  if (!cleanFields.some(f => f.enabled)) {
    throw new Error('Select at least 1 field for this Portal.');
  }

  const settings = ensureVaultSettings(payload);
  const targetLookup = String(prevName || cleanName).trim().toLowerCase();
  const idx = settings.portalConfigs.findIndex(pc => pc.name.toLowerCase() === targetLookup);
  const nextConfigs = [...settings.portalConfigs];

  if (idx !== -1) {
    nextConfigs[idx] = { name: cleanName, fields: cleanFields };
  } else {
    nextConfigs.push({ name: cleanName, fields: cleanFields });
  }
  settings.portalConfigs = nextConfigs;

  let records = payload.records || [];
  if (prevName && prevName.toLowerCase() !== cleanName.toLowerCase()) {
    records = records.map(rec => ({
      ...rec,
      portals: (rec.portals || []).map(pe =>
        pe.portal?.toLowerCase() === prevName.toLowerCase() ? { ...pe, portal: cleanName } : pe
      )
    }));
  }

  return { ...payload, records, settings };
}

export function deleteVaultPortalConfig(payload, name) {
  const clean = String(name || '').trim();
  const settings = ensureVaultSettings(payload);
  const remaining = settings.portalConfigs.filter(pc => pc.name.toLowerCase() !== clean.toLowerCase());
  if (remaining.length === 0) throw new Error('At least 1 Portal configuration is required.');
  settings.portalConfigs = remaining;
  return { ...payload, settings };
}

export function renameVaultProfile(payload, recordId, { name, category, batchYear }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Profile name cannot be empty.');
  const settings = ensureVaultSettings(payload);
  const records = (payload.records || []).map(rec => {
    if (rec.id !== recordId) return rec;
    return {
      ...rec,
      name: cleanName,
      category: category ? normalizeCategory(category, settings.categories) : rec.category,
      batchYear: String(batchYear || rec.batchYear || 'General').trim()
    };
  });
  return { ...payload, records, settings };
}

export function deleteVaultProfile(payload, recordId) {
  const records = (payload.records || []).filter(rec => rec.id !== recordId);
  return { ...payload, records };
}

// --- Credential Upsert & Delete ---

export function upsertPortalCredential(payload, entryInput) {
  const settings = ensureVaultSettings(payload);
  const name = String(entryInput.name || '').trim();
  const batchYear = String(entryInput.batchYear || '').trim() || 'General';
  const category = normalizeCategory(entryInput.category, settings.categories);
  const portal = String(entryInput.portal || '').trim() || 'Swayam';
  const portalUid = String(entryInput.uid || '').trim();
  const username = String(entryInput.username || '').trim();
  const password = String(entryInput.password ?? '');
  const extra = String(entryInput.extra || '').trim();
  const note = String(entryInput.note || '').trim();

  if (!name) throw new Error('Profile / Student Name is required.');
  if (!portalUid && !username && !password && !extra) {
    throw new Error('At least one credential field is required.');
  }

  // Register newly added category/batch/portal automatically in settings dropdowns
  if (!settings.categories.some(c => c.toLowerCase() === category.toLowerCase())) {
    settings.categories = [...settings.categories, category];
  }
  if (!settings.batches.some(b => b.toLowerCase() === batchYear.toLowerCase())) {
    settings.batches = [batchYear, ...settings.batches];
  }
  if (!settings.portalConfigs.some(pc => pc.name.toLowerCase() === portal.toLowerCase())) {
    settings.portalConfigs = [
      ...settings.portalConfigs,
      {
        name: portal,
        fields: [
          { key: 'uid', label: 'UID', enabled: Boolean(portalUid) },
          { key: 'username', label: 'Username', enabled: true },
          { key: 'password', label: 'Password', enabled: true },
          { key: 'extra', label: '4th Field', enabled: Boolean(extra) }
        ]
      }
    ];
  }

  const records = [...(payload.records || [])];
  const portalItem = {
    id: entryInput.portalEntryId || uid('pe'),
    portal,
    uid: portalUid,
    username,
    password,
    extra,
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
      r.category.toLowerCase() === category.toLowerCase()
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
      payload: { ...payload, records, settings },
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
    payload: { ...payload, records, settings },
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

export function flattenAndFilterVaultRecords(payload, { category = 'all', batchYear = 'all', portal = 'all', query = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const out = [];

  for (const rec of (payload?.records || [])) {
    if (category !== 'all' && String(rec.category || '').toLowerCase() !== category.toLowerCase()) continue;
    if (batchYear !== 'all' && String(rec.batchYear || '').toLowerCase() !== batchYear.toLowerCase()) continue;

    for (const pe of (rec.portals || [])) {
      if (portal !== 'all' && pe.portal.toLowerCase() !== portal.toLowerCase()) continue;
      if (q) {
        const haystack = `${rec.name} ${rec.batchYear} ${rec.category} ${pe.portal} ${pe.uid} ${pe.username} ${pe.extra || ''}`.toLowerCase();
        if (!haystack.includes(q)) continue;
      }
      out.push({ record: rec, portalEntry: pe });
    }
  }
  return out;
}

/**
 * Builds ordered steps for Smart Ctrl+V Auto-Step Multi-Field Paste using Portal Config (1-4 fields).
 */
export function buildPasteSequenceSteps(portalEntry, payload = null) {
  if (!portalEntry) return [];
  const config = payload ? getPortalConfig(payload, portalEntry.portal) : null;
  const order = config?.fields?.length
    ? config.fields
    : [
        { key: 'uid', label: 'UID', enabled: true },
        { key: 'username', label: 'Username', enabled: true },
        { key: 'password', label: 'Password', enabled: true },
        { key: 'extra', label: '4th Field', enabled: true }
      ];

  const steps = [];
  for (const fieldDef of order) {
    if (!fieldDef.enabled && config) continue;
    const raw = portalEntry[fieldDef.key];
    if (raw === undefined || raw === null) continue;
    const val = fieldDef.key === 'password' ? String(raw) : String(raw).trim();
    if (val.length > 0) {
      steps.push({ label: fieldDef.label || fieldDef.key.toUpperCase(), value: val });
    }
  }

  // Fallback if Portal Config had disabled a field that explicitly has data on the record
  if (steps.length === 0) {
    if (portalEntry.uid) steps.push({ label: 'UID', value: String(portalEntry.uid).trim() });
    if (portalEntry.username) steps.push({ label: 'Username', value: String(portalEntry.username).trim() });
    if (portalEntry.password) steps.push({ label: 'Password', value: String(portalEntry.password) });
    if (portalEntry.extra) steps.push({ label: '4th Field', value: String(portalEntry.extra).trim() });
  }

  return steps;
}

function detectHeaderColumnMap(headerRow = []) {
  const map = { name: -1, batchYear: -1, category: -1, portal: -1, uid: -1, username: -1, password: -1, extra: -1, note: -1 };
  headerRow.forEach((cell, idx) => {
    const h = String(cell || '').toLowerCase().replace(/[_\-]+/g, ' ').trim();
    if (!h) return;
    if (map.uid === -1 && (h === 'uid' || h.includes('uid') || h.includes('enrollment') || h.includes('enrolment') || h.includes('prn') || h.includes('gr no'))) {
      map.uid = idx;
    } else if (map.password === -1 && (h.includes('password') || h === 'pass' || h === 'pwd')) {
      map.password = idx;
    } else if (map.username === -1 && (h.includes('username') || h.includes('user id') || h === 'userid' || h.includes('login') || h === 'user' || h.includes('mobile') || h === 'id')) {
      map.username = idx;
    } else if (map.extra === -1 && (h.includes('pin') || h.includes('4th') || h.includes('extra') || h.includes('security') || h.includes('dob') || h.includes('code'))) {
      map.extra = idx;
    } else if (map.name === -1 && (h.includes('student') || h.includes('full name') || h === 'name' || h.includes('staff') || h.includes('candidate') || h.includes('profile'))) {
      map.name = idx;
    } else if (map.batchYear === -1 && (h.includes('batch') || h.includes('year') || h.includes('session'))) {
      map.batchYear = idx;
    } else if (map.category === -1 && (h.includes('category') || h.includes('role') || h.includes('type'))) {
      map.category = idx;
    } else if (map.portal === -1 && (h.includes('portal') || h.includes('website') || h.includes('site') || h.includes('preset'))) {
      map.portal = idx;
    } else if (map.note === -1 && (h.includes('note') || h.includes('remark'))) {
      map.note = idx;
    }
  });
  return map;
}

export function importRowsIntoVault(payload, rows, defaults = { category: 'student', batchYear: '2025-26', portal: 'Swayam', strictPortalMatch: false }) {
  if (!Array.isArray(rows) || rows.length < 2) {
    throw new Error('Excel sheet must include a header row and at least 1 data row.');
  }

  const colMap = detectHeaderColumnMap(rows[0]);
  if (colMap.name === -1 && colMap.username === -1 && colMap.uid === -1) {
    throw new Error('Could not recognize Name, UID, or Username columns in Excel header row.');
  }

  const settings = ensureVaultSettings(payload);
  const configuredPortals = settings.portalConfigs.map(pc => pc.name);

  let working = { ...payload, settings };
  let added = 0;
  let updated = 0;
  let skipped = 0;
  const affectedProfileNames = new Set();
  const mismatchedPortals = new Set();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!Array.isArray(r) || r.every(c => c === null || c === undefined || String(c).trim() === '')) {
      continue;
    }
    const readCol = (idx) => (idx >= 0 && r[idx] !== null && r[idx] !== undefined) ? String(r[idx]).trim() : '';

    const rawUid = readCol(colMap.uid);
    const rawUser = readCol(colMap.username);
    const rawPass = (colMap.password >= 0 && r[colMap.password] !== null && r[colMap.password] !== undefined) ? String(r[colMap.password]) : '';
    const rawExtra = readCol(colMap.extra);
    const rawName = readCol(colMap.name) || rawUser || rawUid;
    if (!rawName || (!rawUid && !rawUser && !rawPass && !rawExtra)) {
      skipped++;
      continue;
    }

    const rowPortal = readCol(colMap.portal) || defaults.portal || 'Swayam';
    const matchedPortalObj = settings.portalConfigs.find(pc => pc.name.toLowerCase() === rowPortal.toLowerCase());

    if (defaults.strictPortalMatch && !matchedPortalObj) {
      mismatchedPortals.add(rowPortal);
      skipped++;
      continue;
    }

    const canonicalPortal = matchedPortalObj ? matchedPortalObj.name : rowPortal;
    const res = upsertPortalCredential(working, {
      name: rawName,
      batchYear: readCol(colMap.batchYear) || defaults.batchYear || 'General',
      category: readCol(colMap.category) || defaults.category || 'student',
      portal: canonicalPortal,
      uid: rawUid,
      username: rawUser,
      password: rawPass,
      extra: rawExtra,
      note: readCol(colMap.note)
    });
    working = res.payload;
    affectedProfileNames.add(rawName.toLowerCase());
    if (res.action === 'updated' || res.action === 'portal_added') updated++;
    else added++;
  }

  if (defaults.strictPortalMatch && added === 0 && updated === 0 && mismatchedPortals.size > 0) {
    throw new Error(`Portal mismatch: '${Array.from(mismatchedPortals).join(', ')}' does not match Vault Portal Settings (${configuredPortals.join(', ')}).`);
  }

  return {
    payload: working,
    added,
    updated,
    skipped,
    affectedProfiles: affectedProfileNames.size,
    mismatchedPortals: Array.from(mismatchedPortals)
  };
}

export async function parseXlsxFileToRows(fileOrBytes) {
  const raw = await readXlsxFile(fileOrBytes);
  if (Array.isArray(raw) && raw.length > 0 && raw[0] && !Array.isArray(raw[0]) && Array.isArray(raw[0].data)) {
    const firstNonEmpty = raw.find(s => Array.isArray(s.data) && s.data.length > 0);
    return firstNonEmpty ? firstNonEmpty.data : [];
  }
  return Array.isArray(raw) ? raw : [];
}

export async function buildVaultTemplateXlsxBlob({
  category = 'student',
  batchYear = '2025-26',
  portal = 'MSBNPE',
  portalConfig = null
} = {}) {
  const fields = portalConfig?.fields?.filter(f => f.enabled) || [
    { key: 'uid', label: 'UID' },
    { key: 'username', label: 'Username' },
    { key: 'password', label: 'Password' }
  ];
  const hasKey = (k) => fields.some(f => f.key === k);
  const labelFor = (k, fallback) => fields.find(f => f.key === k)?.label || fallback;

  const headerRow = [
    { value: 'Student Name', fontWeight: 'bold' },
    { value: 'Category', fontWeight: 'bold' },
    { value: 'Batch Year', fontWeight: 'bold' },
    { value: 'Portal', fontWeight: 'bold' }
  ];
  if (hasKey('uid')) headerRow.push({ value: labelFor('uid', 'UID'), fontWeight: 'bold' });
  if (hasKey('username')) headerRow.push({ value: labelFor('username', 'Username'), fontWeight: 'bold' });
  if (hasKey('password')) headerRow.push({ value: labelFor('password', 'Password'), fontWeight: 'bold' });
  if (hasKey('extra')) headerRow.push({ value: labelFor('extra', '4th Field'), fontWeight: 'bold' });
  headerRow.push({ value: 'Note', fontWeight: 'bold' });

  const makeSampleRow = (idx, sampleName) => {
    const r = [
      { value: sampleName, type: String },
      { value: category, type: String },
      { value: batchYear, type: String },
      { value: portal, type: String }
    ];
    if (hasKey('uid')) r.push({ value: `MH${batchYear.slice(0, 4)}00${idx}`, type: String });
    if (hasKey('username')) r.push({ value: `702031363${idx}`, type: String });
    if (hasKey('password')) r.push({ value: `Pass@10${idx}`, type: String });
    if (hasKey('extra')) r.push({ value: `908${idx}`, type: String });
    r.push({ value: `Replace with real ${portal} rows for ${batchYear}`, type: String });
    return r;
  };

  const rows = [
    headerRow,
    makeSampleRow(1, 'Example Student 1'),
    makeSampleRow(2, 'Example Student 2')
  ];
  const out = await writeXlsxFile(rows);
  return typeof out?.toBlob === 'function' ? await out.toBlob() : out;
}

export { generateTotpSecret, generateRecoveryCode };
