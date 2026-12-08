/**
 * tools/extra_tools/tests/test_vault_crypto_and_store_qa.mjs
 * Automated Unit & Security QA for ID-Password Credential Vault:
 * - AES-256-GCM encrypt/decrypt & wrong password rejection
 * - RFC 6238 TOTP & offline QR SVG generation
 * - 500-student multi-portal import & filter performance
 * - 2-field (Swayam) & 3-field (MSBNPE) Smart Paste sequence builder
 */

import assert from 'node:assert';
import {
  generateTotpSecret,
  computeTotpCode,
  verifyTotpCode,
  buildOtpAuthUri,
  generateRecoveryCode
} from '../vault_crypto.js';
import { generateQrSvg, generateQrMatrix } from '../qr_svg.js';
import {
  setupNewEncryptedVault,
  unlockEncryptedVault,
  saveEncryptedVaultPayload,
  loadVaultAuditLog,
  importRowsIntoVault,
  parseXlsxFileToRows,
  flattenAndFilterVaultRecords,
  buildPasteSequenceSteps,
  upsertPortalCredential,
  addVaultBatch,
  renameVaultBatch,
  addVaultCategory,
  renameVaultCategory,
  upsertVaultPortalConfig,
  buildVaultTemplateXlsxBlob,
  getAllBatchYears,
  getAllCategories
} from '../vault_store.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

let passed = 0;
let total = 0;
function check(cond, msg) {
  total++;
  if (!cond) {
    console.error(`  ❌ [FAIL] ${msg}`);
    process.exitCode = 1;
  } else {
    passed++;
    console.log(`  ✓ [PASS] ${msg}`);
  }
}

console.log('====================================================');
console.log('🧪 ID-Password Vault Crypto, 2FA & Store QA Suite');
console.log('====================================================');

// 1. TOTP & QR SVG verification (16-char 80-bit Google Authenticator standard + ISO/IEC 18004 format bits)
const secret = generateTotpSecret();
const uri = buildOtpAuthUri(secret, 'Vault');
const qrMat = generateQrMatrix(uri);
const svg = generateQrSvg(uri, 200);
const EXPECTED_M_FMT = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];
let unsetCells = 0;
for (let r = 0; r < qrMat.size; r++) for (let c = 0; c < qrMat.size; c++) if (qrMat.matrix[r][c] === -1) unsetCells++;
let f1 = 0, f2 = 0;
for (let i = 0; i <= 5; i++) f1 |= (qrMat.matrix[i][8] << i);
f1 |= (qrMat.matrix[7][8] << 6) | (qrMat.matrix[8][8] << 7) | (qrMat.matrix[8][7] << 8);
for (let i = 9; i < 15; i++) f1 |= (qrMat.matrix[8][14 - i] << i);
for (let i = 0; i < 8; i++) f2 |= (qrMat.matrix[8][qrMat.size - 1 - i] << i);
for (let i = 8; i < 15; i++) f2 |= (qrMat.matrix[qrMat.size - 15 + i][8] << i);

check(secret.length === 16 && /^[A-Z2-7]+$/.test(secret), 'TOTP Base32 16-char byte-aligned secret generated cleanly');
check(unsetCells === 0 && f1 === f2 && EXPECTED_M_FMT.includes(f1), `QR Matrix matches ISO/IEC 18004 Format Word (0x${f1.toString(16)}) with 0 unset cells`);
check(svg.startsWith('<svg') && svg.includes('<path d="M') && svg.includes('</svg>'), 'Offline QR code SVG rendered cleanly');

const nowMs = Date.now();
const liveOtp = await computeTotpCode(secret, nowMs);
check(/^\d{6}$/.test(liveOtp), `RFC 6238 TOTP generated 6-digit OTP (${liveOtp})`);
check(await verifyTotpCode(secret, liveOtp, nowMs), 'TOTP verifies valid OTP');
check(!(await verifyTotpCode(secret, '000000', nowMs + 600000)) || liveOtp === '000000', 'TOTP rejects wrong OTP');

// 2. Setup, Lock/Unlock, Intrusion Audit & Recovery Code
const storage = createMemoryStorage();
const recCode = generateRecoveryCode();
const setupRes = await setupNewEncryptedVault({
  masterPassword: 'ClerkMaster@2026',
  totpSecret: secret,
  otpCode: liveOtp,
  recoveryCode: recCode,
  storage
});
check(Boolean(setupRes.payload) && setupRes.recoveryCode === recCode, 'Encrypted Vault setup succeeded');

// Wrong password logged
let pwdErr = '';
try {
  await unlockEncryptedVault({ masterPassword: 'WrongPassword', otpCode: liveOtp, storage });
} catch (e) { pwdErr = e.message; }
check(pwdErr.includes('Incorrect Master Password'), 'Wrong Master Password rejected cleanly');

// Wrong OTP logged
let otpErr = '';
try {
  await unlockEncryptedVault({ masterPassword: 'ClerkMaster@2026', otpCode: '999999', storage });
} catch (e) { otpErr = e.message; }
check(otpErr.includes('Invalid 6-digit Authenticator OTP') || liveOtp === '999999', 'Wrong 2FA OTP rejected even with correct password');

// Valid 2-step unlock
const unlocked = await unlockEncryptedVault({
  masterPassword: 'ClerkMaster@2026',
  otpCode: await computeTotpCode(secret, Date.now()),
  storage
});
check(Array.isArray(unlocked.records), 'Valid Master Password + 2FA OTP unlocked Vault');

const audit = loadVaultAuditLog(storage);
check(audit.some(a => a.event === 'UNLOCK_FAILED_PASSWORD') && audit.some(a => a.event === 'UNLOCK_SUCCESS'), 'Audit Log records both failed intrusion attempts and successful unlocks');

// Emergency recovery unlock
const recUnlocked = await unlockEncryptedVault({ recoveryCode: recCode, storage });
check(Array.isArray(recUnlocked.records), 'Emergency Recovery Code unlocks Vault offline');

// 3. 500-Student Multi-Portal Import & Smart Sequence Verification
let payload = unlocked;
const excelRows = [['Student Name', 'Batch Year', 'Portal', 'UID', 'Username', 'Password']];
for (let i = 1; i <= 500; i++) {
  excelRows.push([`Student ${i}`, i <= 250 ? '2019-20' : '2025-26', 'Swayam', '', `702031${String(i).padStart(4, '0')}`, `Sw@${i}`]);
  excelRows.push([`Student ${i}`, i <= 250 ? '2019-20' : '2025-26', 'MSBNPE', `UID${i}`, `202513${String(i).padStart(4, '0')}`, `Ms@${i}`]);
}

const t0 = Date.now();
const imp = importRowsIntoVault(payload, excelRows);
payload = imp.payload;
payload = upsertPortalCredential(payload, { category: 'staff', name: 'Prof. Kulkarni', batchYear: 'Staff', portal: 'College Portal', username: 'staff_k', password: 'St@99' }).payload;
payload = upsertPortalCredential(payload, { category: 'college', name: 'Principal Desk', batchYear: 'Admin', portal: 'MahaDBT', username: 'prin_inst', password: 'Pr@88' }).payload;
const msElapsed = Date.now() - t0;

check(imp.added === 500 && imp.updated === 500 && payload.records.length === 502, `Merged 1,000 Excel rows into 500 students + Staff + College in ${msElapsed}ms`);

await saveEncryptedVaultPayload({ payload, masterPassword: 'ClerkMaster@2026', storage });
const reDecrypted = await unlockEncryptedVault({ masterPassword: 'ClerkMaster@2026', otpCode: await computeTotpCode(secret, Date.now()), storage });
check(reDecrypted.records.length === 502, 'All 502 encrypted records survive save & re-unlock round-trip');

const msbnpeStudent1 = flattenAndFilterVaultRecords(reDecrypted, { portal: 'MSBNPE', query: 'Student 1', batchYear: '2019-20' });
check(msbnpeStudent1.length >= 1, 'Filtered MSBNPE 2019-20 student login cleanly');
const steps3 = buildPasteSequenceSteps(msbnpeStudent1[0].portalEntry);
assert.strictEqual(steps3.length, 3);
check(steps3[0].label === 'UID' && steps3[1].label === 'Username' && steps3[2].label === 'Password', '3-Field MSBNPE Smart Paste builds [UID -> Username -> Password]');

const swayamStudent1 = flattenAndFilterVaultRecords(reDecrypted, { portal: 'Swayam', query: 'Student 1', batchYear: '2019-20' });
const steps2 = buildPasteSequenceSteps(swayamStudent1[0].portalEntry, reDecrypted);
assert.strictEqual(steps2.length, 2);
check(steps2[0].label === 'Username' && steps2[1].label === 'Password', '2-Field Swayam Smart Paste builds [Username -> Password]');

// 4. Dynamic 4-Field Portal Config, Batch/Category CRUD & Strict Portal Excel Template
let cfgPayload = addVaultBatch(reDecrypted, '2026-27');
cfgPayload = renameVaultBatch(cfgPayload, '2026-27', '2026-27 First Year');
check(getAllBatchYears(cfgPayload).includes('2026-27 First Year'), 'Batch Year add & rename reflected immediately');

cfgPayload = addVaultCategory(cfgPayload, 'Hostel');
cfgPayload = renameVaultCategory(cfgPayload, 'Hostel', 'HostelDesk');
check(getAllCategories(cfgPayload).includes('HostelDesk'), 'Category add & rename reflected immediately');

cfgPayload = upsertVaultPortalConfig(cfgPayload, {
  name: 'Custom4Field',
  fields: [
    { key: 'uid', label: 'UID', enabled: true },
    { key: 'username', label: 'User ID', enabled: true },
    { key: 'password', label: 'Password', enabled: true },
    { key: 'extra', label: 'Security PIN', enabled: true }
  ]
});
cfgPayload = upsertPortalCredential(cfgPayload, {
  name: 'Neha Gotiram',
  category: 'HostelDesk',
  batchYear: '2026-27 First Year',
  portal: 'Custom4Field',
  uid: 'U101',
  username: 'neha99',
  password: 'Pw!',
  extra: '4455'
}).payload;
const customHit = flattenAndFilterVaultRecords(cfgPayload, { portal: 'Custom4Field' })[0];
const steps4 = buildPasteSequenceSteps(customHit.portalEntry, cfgPayload);
check(steps4.length === 4 && steps4[3].label === 'Security PIN' && steps4[3].value === '4455', 'Dynamic 4-Field Portal Config generates ordered 4-step Smart Paste');

let strictErr = '';
try {
  importRowsIntoVault(cfgPayload, [
    ['Student Name', 'Portal', 'Username', 'Password'],
    ['Test User', 'NonExistentPortal', 'u1', 'p1']
  ], { strictPortalMatch: true });
} catch (e) { strictErr = e.message; }
check(strictErr.includes('Portal mismatch'), 'Strict Portal Match rejects unrecognized portal rows cleanly');

const tplBlob = await buildVaultTemplateXlsxBlob({ category: 'student', batchYear: '2025-26', portal: 'MSBNPE' });
check(tplBlob && (tplBlob.size > 500 || tplBlob.byteLength > 500), 'Batch-specific .xlsx Template generated cleanly');
const roundTripRows = await parseXlsxFileToRows(Buffer.from(await tplBlob.arrayBuffer()));
const roundTripImp = importRowsIntoVault(cfgPayload, roundTripRows, { strictPortalMatch: true });
check(roundTripImp.added === 2 && roundTripImp.affectedProfiles === 2, 'Excel Template -> read-excel-file v9 -> Strict Import round-trip passes');

console.log(`\nSummary: ${passed}/${total} checks passed.`);
if (passed !== total) {
  process.exit(1);
}
