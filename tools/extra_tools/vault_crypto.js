/**
 * tools/extra_tools/vault_crypto.js
 * DocMitra Credential Vault — Offline AES-256-GCM Encryption & RFC 6238 TOTP Authenticator
 * 100% Client-Side, Zero Network Dependency, Compatible with Google & Microsoft Authenticator.
 */

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function getSubtle() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    return globalThis.crypto.subtle;
  }
  throw new Error('WebCrypto SubtleCrypto is unavailable');
}

function getRandomBytes(len) {
  const arr = new Uint8Array(len);
  globalThis.crypto.getRandomValues(arr);
  return arr;
}

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Standard 16-character Base32 secret (80 bits = 10 exact bytes)
// Accepted natively by Google Authenticator & Microsoft Authenticator without padding/alignment issues.
export function generateTotpSecret(length = 16) {
  const rand = getRandomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += BASE32_ALPHABET[rand[i] % 32];
  }
  return out;
}

export function base32Decode(base32Str) {
  const clean = String(base32Str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function formatTotpSecretReadable(secret) {
  return String(secret || '').toUpperCase().replace(/[^A-Z2-7]/g, '').replace(/(.{4})/g, '$1 ').trim();
}

export function buildOtpAuthUri(secretBase32, accountLabel = 'DocMitra Vault', issuer = 'DocMitra') {
  const sec = String(secretBase32 || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  const label = encodeURIComponent(`${issuer}:${accountLabel}`);
  return `otpauth://totp/${label}?secret=${sec}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export async function computeTotpCode(secretBase32, timestampMs = Date.now(), stepOffset = 0) {
  const subtle = getSubtle();
  const keyBytes = base32Decode(secretBase32);
  if (!keyBytes.length) throw new Error('Invalid TOTP secret');

  const counter = Math.floor(timestampMs / 1000 / 30) + stepOffset;
  const msg = new Uint8Array(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    msg[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }

  const cryptoKey = await subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sigBuf = await subtle.sign('HMAC', cryptoKey, msg);
  const hmac = new Uint8Array(sigBuf);
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binCode % 1_000_000).padStart(6, '0');
}

export async function verifyTotpCode(secretBase32, inputCode, timestampMs = Date.now()) {
  const clean = String(inputCode || '').replace(/\D/g, '');
  if (clean.length !== 6) return false;
  for (const offset of [0, -1, 1]) {
    const expected = await computeTotpCode(secretBase32, timestampMs, offset);
    if (expected === clean) return true;
  }
  return false;
}

export async function sha256Hex(text) {
  const subtle = getSubtle();
  const buf = await subtle.digest('SHA-256', new TextEncoder().encode(String(text || '')));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function generateRecoveryCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = getRandomBytes(12);
  let out = '';
  for (let i = 0; i < 12; i++) {
    if (i > 0 && i % 4 === 0) out += '-';
    out += chars[rand[i] % chars.length];
  }
  return `DMV-${out}`;
}

async function deriveAesKey(password, saltBytes, iterations = 120000) {
  const subtle = getSubtle();
  const baseKey = await subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password || '')),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptVaultData(plainObj, masterPassword) {
  const subtle = getSubtle();
  const salt = getRandomBytes(16);
  const iv = getRandomBytes(12);
  const key = await deriveAesKey(masterPassword, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(plainObj));
  const cipherBuf = await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  return {
    v: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iter: 120000,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(cipherBuf))
  };
}

export async function decryptVaultData(envelope, masterPassword) {
  if (!envelope || !envelope.salt || !envelope.iv || !envelope.ct) {
    throw new Error('Corrupted vault envelope');
  }
  const subtle = getSubtle();
  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ct = base64ToBytes(envelope.ct);
  const key = await deriveAesKey(masterPassword, salt, envelope.iter || 120000);
  const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(plainBuf));
}
