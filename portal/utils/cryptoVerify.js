/**
 * Nexora Tamper-Evidence, Input Sanitization & Proof-of-Gameplay Engine (v4.0)
 *
 * SECURITY & THREAT MODEL TRANSPARENCY (GEMINI.md Rule 4):
 * NexoraPlay operates as a 100% client-side, $0/month static offline-first PWA.
 * Because JavaScript executes inside the user's browser without an authoritative backend,
 * client-side HMAC signatures provide TAMPER-EVIDENCE (detecting URL corruption, casual
 * parameter editing, replay attempts, temporal staleness, missing/zero telemetry, and
 * implausible score rates) — NOT unbreakable DRM against a local adversary inspecting
 * browser memory/DevTools. Local personal-best seals additionally leverage non-extractable
 * IndexedDB CryptoKeys (`extractable: false`) where supported to prevent script salt theft.
 */

export const EXPIRATION_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 30-Day Expiration Window
export const CHALLENGE_TTL_MS = EXPIRATION_WINDOW_MS;
export const MAX_FUTURE_CLOCK_SKEW_MS = 60 * 1000;            // 60-Second Future Clock Skew Tolerance
export const MAC_TRUNCATION_HEX_LENGTH = 32;                  // 128-Bit MAC (NIST SP 800-107 Section 5.3)
export const MIN_NONZERO_SCORE_DURATION_MS = 16;              // Minimum elapsed frame time (~1 frame @ 60Hz)
export const DEFAULT_MAX_POINTS_PER_SECOND = 25000;           // Max plausible score rate without explicit override
export const EMPTY_INPUT_TRACE_DIGEST = '0'.repeat(32);

const SALT_KEY = 'nexora_client_salt_v2';
const CONSUMED_CHALLENGES_KEY = 'nexora_consumed_challenges_v1';
const PLATFORM_KEY_SEED = 'nexora_core_protocol_v4_platform_domain_2026';
const IDB_KEY_STORE = 'nexora_crypto_vault';
const IDB_KEY_NAME = 'device_attestation_key_v4';
const MAX_CONSUMED_LEDGER = 500;

let cachedPlatformKey = null;
let cachedDeviceCryptoKey = null;
let cachedDeviceLegacyHmacKey = null;
let deviceKeyInitPromise = null;
const memoryConsumedLedger = new Map();

// ─────────────────────────────────────────────────────────────────────────────
// Pure-JS Cryptographic SHA-256 & RFC 2104 HMAC-SHA256 (FIPS 180-4 / RFC 2104)
// Eliminates non-cryptographic Murmur3/FNV fallbacks when WebCrypto is unavailable.
// ─────────────────────────────────────────────────────────────────────────────

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function rotr(x, n) {
  return (x >>> n) | (x << (32 - n));
}

export function utf8ToBytes(str) {
  const s = String(str ?? '');
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(s);
  }
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let code = s.charCodeAt(i);
    if (code < 0x80) {
      out.push(code);
    } else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < s.length) {
      const next = s.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        const cp = 0x10000 + (((code - 0xd800) << 10) | (next - 0xdc00));
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
        i++;
      } else {
        out.push(0xef, 0xbf, 0xbd);
      }
    } else if (code >= 0xd800 && code <= 0xdfff) {
      out.push(0xef, 0xbf, 0xbd);
    } else {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(out);
}

export function bytesToHex(bytes) {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function sha256Bytes(input) {
  const msg = input instanceof Uint8Array ? input : utf8ToBytes(input);
  const msgLen = msg.length;
  const rem = (msgLen + 9) % 64;
  const padZeroLen = rem === 0 ? 0 : 64 - rem;
  const padded = new Uint8Array(msgLen + 1 + padZeroLen + 8);
  padded.set(msg, 0);
  padded[msgLen] = 0x80;

  const totalBits = msgLen * 8;
  const hi = Math.floor(totalBits / 0x100000000);
  const lo = totalBits >>> 0;
  const lenOffset = padded.length - 8;
  padded[lenOffset] = (hi >>> 24) & 0xff;
  padded[lenOffset + 1] = (hi >>> 16) & 0xff;
  padded[lenOffset + 2] = (hi >>> 8) & 0xff;
  padded[lenOffset + 3] = hi & 0xff;
  padded[lenOffset + 4] = (lo >>> 24) & 0xff;
  padded[lenOffset + 5] = (lo >>> 16) & 0xff;
  padded[lenOffset + 6] = (lo >>> 8) & 0xff;
  padded[lenOffset + 7] = lo & 0xff;

  let h0 = 0x6a09e667 | 0;
  let h1 = 0xbb67ae85 | 0;
  let h2 = 0x3c6ef372 | 0;
  let h3 = 0xa54ff53a | 0;
  let h4 = 0x510e527f | 0;
  let h5 = 0x9b05688c | 0;
  let h6 = 0x1f83d9ab | 0;
  let h7 = 0x5be0cd19 | 0;

  const w = new Int32Array(64);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) {
      const idx = offset + i * 4;
      w[i] = (
        (padded[idx] << 24) |
        (padded[idx + 1] << 16) |
        (padded[idx + 2] << 8) |
        padded[idx + 3]
      ) | 0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }

  const out = new Uint8Array(32);
  const words = [h0, h1, h2, h3, h4, h5, h6, h7];
  for (let i = 0; i < 8; i++) {
    out[i * 4] = (words[i] >>> 24) & 0xff;
    out[i * 4 + 1] = (words[i] >>> 16) & 0xff;
    out[i * 4 + 2] = (words[i] >>> 8) & 0xff;
    out[i * 4 + 3] = words[i] & 0xff;
  }
  return out;
}

export function hmacSha256SyncBytes(keyInput, messageInput) {
  let keyBytes = keyInput instanceof Uint8Array ? keyInput : utf8ToBytes(keyInput);
  const msgBytes = messageInput instanceof Uint8Array ? messageInput : utf8ToBytes(messageInput);

  if (keyBytes.length > 64) {
    keyBytes = sha256Bytes(keyBytes);
  }
  const ipad = new Uint8Array(64 + msgBytes.length);
  const opad = new Uint8Array(64 + 32);

  for (let i = 0; i < 64; i++) {
    const kb = i < keyBytes.length ? keyBytes[i] : 0;
    ipad[i] = kb ^ 0x36;
    opad[i] = kb ^ 0x5c;
  }
  ipad.set(msgBytes, 64);
  const innerHash = sha256Bytes(ipad);
  opad.set(innerHash, 64);
  return sha256Bytes(opad);
}

export function hmacSha256SyncHex(message, secret = PLATFORM_KEY_SEED, hexLen = MAC_TRUNCATION_HEX_LENGTH) {
  const bytes = hmacSha256SyncBytes(secret, message);
  return bytesToHex(bytes).slice(0, hexLen);
}

// ─────────────────────────────────────────────────────────────────────────────
// Constant-Time Comparisons
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Constant-time byte array equality check to eliminate timing side-channels.
 * @param {Uint8Array} a
 * @param {Uint8Array} b
 * @returns {boolean}
 */
export function timingSafeEqualBuffers(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array)) return false;
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a[i] ^ b[i];
  }
  return result === 0;
}

/**
 * Constant-time string equality check to prevent timing side-channel attacks.
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// Input Sanitization & Plausibility Validators
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Drops unpaired UTF-16 surrogates so surrogate slicing never injects corrupted U+FFFD characters.
 */
export function toWellFormedUnicode(str) {
  const raw = String(str ?? '');
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < raw.length ? raw.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += raw[i] + raw[i + 1];
        i++;
      }
      // Drop unpaired high surrogate cleanly (unlike String.prototype.toWellFormed which injects U+FFFD)
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      // Drop unpaired low surrogate
    } else {
      out += raw[i];
    }
  }
  return out;
}

/**
 * Removes ASCII control characters, BiDi overrides, and invisible formatting spoof characters.
 */
export function stripDangerousControlChars(str) {
  return toWellFormedUnicode(str).replace(/[\x00-\x1F\x7F-\x9F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');
}

/**
 * Sanitizes untrusted player/challenger nicknames against HTML tags, XSS payloads,
 * control characters, BiDi spoofing, and broken UTF-16 surrogates while preserving valid
 * emojis, CJK, Cyrillic, Arabic, and printable arcade symbols.
 */
export function sanitizeNickname(name, maxCodePoints = 24, fallback = 'Arcade Rival') {
  if (name === null || name === undefined) return fallback;
  let clean = stripDangerousControlChars(String(name));
  clean = clean
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\b(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, '')
    .replace(/\bon(?:error|load|click|mouseover|mouse[a-z]+|pointer[a-z]+|focus|blur|input|submit|toggle)\s*=/gi, '')
    .replace(/[<>"'`\\]/g, '')
    .trim();

  if (!clean) return fallback;
  const sliced = Array.from(clean).slice(0, Math.max(1, maxCodePoints)).join('').trim();
  return sliced || fallback;
}

/**
 * Sanitizes challenge seed strings without corrupting valid Unicode or URL-safe tokens.
 */
export function sanitizeSeed(seed, maxCodePoints = 64, fallback = '') {
  if (seed === null || seed === undefined) return fallback;
  let clean = stripDangerousControlChars(String(seed));
  clean = clean
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\b(?:javascript|vbscript)\s*:/gi, '')
    .replace(/[<>"'`\\]/g, '')
    .trim();
  if (!clean) return fallback;
  return Array.from(clean).slice(0, Math.max(1, maxCodePoints)).join('').trim() || fallback;
}

/**
 * Strictly validates a catalog game slug.
 */
export function sanitizeGameId(gameId) {
  if (typeof gameId !== 'string' && typeof gameId !== 'number') return '';
  const clean = stripDangerousControlChars(String(gameId)).trim().toLowerCase();
  return /^[a-z0-9][a-z0-9_-]{0,63}$/.test(clean) ? clean : '';
}

/**
 * Strict integer score validator.
 * Rejects negative numbers, floats, NaN, Infinity, booleans, and values > Number.MAX_SAFE_INTEGER.
 * @param {any} score
 * @param {number} [maxScore=Number.MAX_SAFE_INTEGER]
 * @returns {{ valid: boolean, value: number, reason: string }}
 */
export function validateScoreInput(score, maxScore = Number.MAX_SAFE_INTEGER) {
  if (score === null || score === undefined || score === '' || typeof score === 'boolean' || typeof score === 'object') {
    return { valid: false, value: 0, reason: 'INVALID_SCORE_TYPE' };
  }
  let num;
  if (typeof score === 'number') {
    num = score;
  } else if (typeof score === 'string') {
    const trimmed = score.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      return { valid: false, value: 0, reason: 'NON_INTEGER_SCORE' };
    }
    num = Number(trimmed);
  } else {
    return { valid: false, value: 0, reason: 'INVALID_SCORE_TYPE' };
  }

  if (!Number.isFinite(num)) {
    return { valid: false, value: 0, reason: 'NON_FINITE_SCORE' };
  }
  if (!Number.isSafeInteger(num)) {
    return {
      valid: false,
      value: 0,
      reason: Number.isInteger(num) ? 'SCORE_OUT_OF_RANGE' : 'NON_INTEGER_SCORE'
    };
  }
  if (num < 0) {
    return { valid: false, value: 0, reason: 'NEGATIVE_SCORE' };
  }
  if (num > maxScore) {
    return { valid: false, value: 0, reason: 'SCORE_OUT_OF_RANGE' };
  }
  return { valid: true, value: num, reason: 'OK' };
}

/**
 * Strict two-sided temporal TTL validation.
 * Rejects missing, zero, negative, NaN, non-finite, future-skewed (> +60s), and expired (> 30d) timestamps.
 * @param {any} timestamp
 * @param {number} [now=Date.now()]
 * @returns {{ valid: boolean, status: 'VERIFIED'|'TAMPERED'|'EXPIRED', reason: string, timestamp: number }}
 */
export function validateTimestampFreshness(timestamp, now = Date.now()) {
  if (timestamp === null || timestamp === undefined || timestamp === '' || typeof timestamp === 'boolean' || typeof timestamp === 'object') {
    return { valid: false, status: 'TAMPERED', reason: 'INVALID_TIMESTAMP', timestamp: 0 };
  }
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || tsNum <= 0) {
    return { valid: false, status: 'TAMPERED', reason: 'INVALID_TIMESTAMP', timestamp: 0 };
  }
  if (tsNum > now + MAX_FUTURE_CLOCK_SKEW_MS) {
    return { valid: false, status: 'TAMPERED', reason: 'FUTURE_TIMESTAMP_REJECTED', timestamp: tsNum };
  }
  if (now - tsNum > EXPIRATION_WINDOW_MS) {
    return { valid: false, status: 'EXPIRED', reason: 'TTL_EXCEEDED', timestamp: tsNum };
  }
  return { valid: true, status: 'VERIFIED', reason: 'FRESH', timestamp: Math.floor(tsNum) };
}

// ─────────────────────────────────────────────────────────────────────────────
// Key Provisioning (Non-Extractable IDB Device Keys + Domain-Separated Platform Keys)
// ─────────────────────────────────────────────────────────────────────────────

function getCryptoRandomBytes(len) {
  const bytes = new Uint8Array(len);
  if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
    return bytes;
  }
  // Fallback strictly when WebCrypto CSPRNG is absent in stripped VM test harnesses
  const t = Date.now();
  for (let i = 0; i < len; i++) {
    bytes[i] = ((t >> ((i % 4) * 8)) ^ (i * 73 + 29)) & 0xff;
  }
  return bytes;
}

/**
 * Generates a unique cryptographic random challenge nonce (128-bit / 32-char hex).
 */
export function generateChallengeNonce() {
  return bytesToHex(getCryptoRandomBytes(16));
}

/**
 * Retrieves or generates an entropy-dense fallback device salt (CSPRNG, zero Math.random).
 * Used only when non-extractable IndexedDB CryptoKey storage is unavailable (e.g. Node/private mode).
 * @returns {string}
 */
export function getOrCreateDeviceSalt() {
  if (typeof localStorage === 'undefined') return 'fallback_entropy_salt_seed_node_env';
  try {
    let salt = localStorage.getItem(SALT_KEY);
    if (!salt) {
      salt = bytesToHex(getCryptoRandomBytes(32));
      localStorage.setItem(SALT_KEY, salt);
    }
    return salt;
  } catch (_) {
    return 'fallback_device_salt_in_memory_only';
  }
}

/**
 * Retrieves or generates a NON-EXTRACTABLE HMAC-SHA256 device key via IndexedDB.
 * Key material cannot be read back via JS when supported by the browser.
 * @returns {Promise<CryptoKey|null>}
 */
export async function getOrCreateDeviceCryptoKey() {
  if (cachedDeviceCryptoKey) return cachedDeviceCryptoKey;
  if (
    typeof window === 'undefined' ||
    !window.crypto ||
    !window.crypto.subtle ||
    typeof window.indexedDB === 'undefined'
  ) {
    return null;
  }
  if (deviceKeyInitPromise) return deviceKeyInitPromise;

  deviceKeyInitPromise = new Promise((resolve) => {
    let settled = false;
    let openedDb = null;
    let activePutTx = null;
    const closeDb = (db = openedDb) => {
      try {
        if (db && typeof db.close === 'function') db.close();
      } catch (_) {}
    };
    const finish = (val) => {
      if (!settled) {
        settled = true;
        deviceKeyInitPromise = null;
        resolve(val);
      }
    };
    const timer = setTimeout(() => {
      try {
        if (activePutTx && typeof activePutTx.abort === 'function') activePutTx.abort();
      } catch (_) {}
      closeDb();
      finish(null);
    }, 500);
    if (typeof timer?.unref === 'function') timer.unref();

    try {
      const openReq = window.indexedDB.open(IDB_KEY_STORE, 1);
      openReq.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('keys')) {
          db.createObjectStore('keys');
        }
      };

      openReq.onsuccess = async (e) => {
        const db = e.target.result;
        openedDb = db;
        try {
          if (db) {
            db.onversionchange = () => closeDb(db);
          }
          if (settled) {
            closeDb(db);
            return;
          }
          const tx = db.transaction('keys', 'readonly');
          const getReq = tx.objectStore('keys').get(IDB_KEY_NAME);

          getReq.onsuccess = async () => {
            try {
              if (settled) {
                closeDb(db);
                return;
              }
              if (typeof CryptoKey !== 'undefined' && getReq.result instanceof CryptoKey) {
                cachedDeviceCryptoKey = getReq.result;
                clearTimeout(timer);
                closeDb(db);
                finish(cachedDeviceCryptoKey);
                return;
              }
              const newKey = await window.crypto.subtle.generateKey(
                { name: 'HMAC', hash: 'SHA-256' },
                false, // Non-extractable!
                ['sign', 'verify']
              );
              if (settled) {
                closeDb(db);
                return;
              }
              const putTx = db.transaction('keys', 'readwrite');
              activePutTx = putTx;
              putTx.objectStore('keys').put(newKey, IDB_KEY_NAME);
              putTx.oncomplete = () => {
                clearTimeout(timer);
                activePutTx = null;
                if (settled) {
                  closeDb(db);
                  return;
                }
                cachedDeviceCryptoKey = newKey;
                closeDb(db);
                finish(newKey);
              };
              putTx.onerror = () => {
                clearTimeout(timer);
                activePutTx = null;
                closeDb(db);
                finish(null);
              };
            } catch (_) {
              clearTimeout(timer);
              closeDb(db);
              finish(null);
            }
          };
          getReq.onerror = () => {
            clearTimeout(timer);
            closeDb(db);
            finish(null);
          };
        } catch (_) {
          clearTimeout(timer);
          closeDb(db);
          finish(null);
        }
      };
      openReq.onerror = () => {
        clearTimeout(timer);
        finish(null);
      };
    } catch (_) {
      clearTimeout(timer);
      finish(null);
    }
  });
  return deviceKeyInitPromise;
}

async function importHmacKey(rawKeyString) {
  const subtle = (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) ? globalThis.crypto.subtle : null;
  if (!subtle) return null;
  try {
    return await subtle.importKey(
      'raw',
      utf8ToBytes(rawKeyString),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify']
    );
  } catch (_) {
    return null;
  }
}

async function getPlatformHmacKey() {
  if (cachedPlatformKey) return cachedPlatformKey;
  cachedPlatformKey = await importHmacKey(PLATFORM_KEY_SEED);
  return cachedPlatformKey;
}

async function getDeviceHmacKey() {
  const idbKey = await getOrCreateDeviceCryptoKey();
  if (idbKey) return idbKey;
  if (cachedDeviceLegacyHmacKey) return cachedDeviceLegacyHmacKey;
  cachedDeviceLegacyHmacKey = await importHmacKey(getOrCreateDeviceSalt());
  return cachedDeviceLegacyHmacKey;
}

async function signWithPlatformKeyAsync(message, hexLen = MAC_TRUNCATION_HEX_LENGTH) {
  const subtle = (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) ? globalThis.crypto.subtle : null;
  const key = await getPlatformHmacKey();
  if (key && subtle) {
    const sig = await subtle.sign('HMAC', key, utf8ToBytes(message));
    return bytesToHex(new Uint8Array(sig)).slice(0, hexLen);
  }
  return hmacSha256SyncHex(message, PLATFORM_KEY_SEED, hexLen);
}

/**
 * Synchronous domain-separated 128-bit (16-byte) HMAC-SHA256 tag for BitPack binary tokens.
 */
export function computeBitPackHmacSync(payloadBytes, domain = 'nexora-bitpack-v5') {
  const bytes = payloadBytes instanceof Uint8Array ? payloadBytes : new Uint8Array(payloadBytes || 0);
  const domainPrefix = utf8ToBytes(`${domain}|`);
  const framed = new Uint8Array(domainPrefix.length + bytes.length);
  framed.set(domainPrefix, 0);
  framed.set(bytes, domainPrefix.length);
  return hmacSha256SyncBytes(utf8ToBytes(PLATFORM_KEY_SEED), framed).slice(0, 16);
}

/**
 * Async Web Crypto 128-bit (16-byte) HMAC-SHA256 tag for BitPack binary tokens.
 * Bit-identical to computeBitPackHmacSync.
 */
export async function computeBitPackHmacAsync(payloadBytes, domain = 'nexora-bitpack-v5') {
  const bytes = payloadBytes instanceof Uint8Array ? payloadBytes : new Uint8Array(payloadBytes || 0);
  const domainPrefix = utf8ToBytes(`${domain}|`);
  const framed = new Uint8Array(domainPrefix.length + bytes.length);
  framed.set(domainPrefix, 0);
  framed.set(bytes, domainPrefix.length);

  const subtle = (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) ? globalThis.crypto.subtle : null;
  const key = await getPlatformHmacKey();
  if (key && subtle) {
    const sig = await subtle.sign('HMAC', key, framed);
    return new Uint8Array(sig).slice(0, 16);
  }
  return hmacSha256SyncBytes(utf8ToBytes(PLATFORM_KEY_SEED), framed).slice(0, 16);
}

// ─────────────────────────────────────────────────────────────────────────────
// Proof-of-Gameplay Input Stream Digest & Plausibility Verification
// ─────────────────────────────────────────────────────────────────────────────

function normalizeDigestString(digest) {
  if (typeof digest !== 'string') return '';
  const clean = digest.trim().toLowerCase();
  return /^[0-9a-f]{32,64}$/.test(clean) ? clean : '';
}

/**
 * Computes a deterministic 128-bit keyed SHA-256 digest over a gameplay input trajectory.
 * Produces identical output in browser WebCrypto/SDK environments and Node verification tests.
 * @param {Array<Object|Array>} inputEvents
 * @returns {string} 32-char lowercase hex digest (or EMPTY_INPUT_TRACE_DIGEST if empty)
 */
export function computeInputTraceDigest(inputEvents) {
  if (!Array.isArray(inputEvents) || inputEvents.length === 0) {
    return EMPTY_INPUT_TRACE_DIGEST;
  }

  const maxEvents = Math.min(inputEvents.length, 2048);
  const normalized = [];
  for (let i = 0; i < maxEvents; i++) {
    const ev = inputEvents[i];
    if (Array.isArray(ev)) {
      const tick = Number.isFinite(Number(ev[0])) ? Math.max(0, Math.floor(Number(ev[0]))) : i;
      const action = stripDangerousControlChars(String(ev[1] || 'act')).slice(0, 24);
      const dtMs = Number.isFinite(Number(ev[2])) ? Math.max(0, Math.floor(Number(ev[2]))) : 0;
      const dx = Number.isFinite(Number(ev[3])) ? Math.round(Number(ev[3]) * 100) : 0;
      const dy = Number.isFinite(Number(ev[4])) ? Math.round(Number(ev[4]) * 100) : 0;
      normalized.push([tick, action, dtMs, dx, dy]);
    } else if (ev && typeof ev === 'object') {
      const tick = Number.isFinite(Number(ev.tick ?? ev.t)) ? Math.max(0, Math.floor(Number(ev.tick ?? ev.t))) : i;
      const action = stripDangerousControlChars(String(ev.action ?? ev.type ?? ev.a ?? 'act')).slice(0, 24);
      const dtMs = Number.isFinite(Number(ev.dtMs ?? ev.dt ?? ev.timeOffsetMs)) ? Math.max(0, Math.floor(Number(ev.dtMs ?? ev.dt ?? ev.timeOffsetMs))) : 0;
      const dx = Number.isFinite(Number(ev.x ?? ev.dx)) ? Math.round(Number(ev.x ?? ev.dx) * 100) : 0;
      const dy = Number.isFinite(Number(ev.y ?? ev.dy)) ? Math.round(Number(ev.y ?? ev.dy) * 100) : 0;
      normalized.push([tick, action, dtMs, dx, dy]);
    } else {
      normalized.push([i, stripDangerousControlChars(String(ev ?? 'act')).slice(0, 24), 0, 0, 0]);
    }
  }

  const canonical = JSON.stringify({ v: 'pog-trace-v1', count: inputEvents.length, events: normalized });
  return hmacSha256SyncHex(canonical, 'nexora-pog-trace-v1', MAC_TRUNCATION_HEX_LENGTH);
}

function buildTelemetryCanonicalMessage({
  gameId = 'nexora',
  score = 0,
  durationMs = 0,
  tickCount = 0,
  inputDigest = EMPTY_INPUT_TRACE_DIGEST,
  seed = '',
  timestamp = 0
} = {}) {
  const cleanGameId = gameId ? (sanitizeGameId(gameId) || 'nexora') : 'nexora';
  const cleanSeed = sanitizeSeed(seed, 64, '');
  const cleanDigest = normalizeDigestString(inputDigest) || EMPTY_INPUT_TRACE_DIGEST;
  const cleanTs = Number.isFinite(Number(timestamp)) && Number(timestamp) > 0 ? Math.floor(Number(timestamp)) : 0;
  return JSON.stringify([
    'pog-v1',
    cleanGameId,
    Math.floor(Number(score) || 0),
    Math.floor(Number(durationMs) || 0),
    Math.floor(Number(tickCount) || 0),
    cleanDigest,
    cleanSeed,
    cleanTs
  ]);
}

/**
 * Signs a gameplay telemetry snapshot for Proof-of-Gameplay plausibility verification.
 */
export async function signGameplayTelemetry(telemetry = {}) {
  if (!telemetry || typeof telemetry !== 'object') return 'unverified';
  const scoreRes = validateScoreInput(telemetry.score);
  if (!scoreRes.valid) return 'unverified';
  const durNum = Number(telemetry.durationMs);
  const ticksNum = Number(telemetry.tickCount);
  if (!Number.isFinite(durNum) || durNum < 0 || !Number.isFinite(ticksNum) || ticksNum < 0 || !Number.isInteger(ticksNum)) {
    return 'unverified';
  }
  if (telemetry.timestamp !== undefined) {
    const fresh = validateTimestampFreshness(telemetry.timestamp);
    if (!fresh.valid && fresh.reason !== 'TTL_EXCEEDED') return 'unverified';
  }
  const message = buildTelemetryCanonicalMessage({
    ...telemetry,
    score: scoreRes.value,
    durationMs: Math.floor(durNum),
    tickCount: ticksNum
  });
  return await signWithPlatformKeyAsync(message, MAC_TRUNCATION_HEX_LENGTH);
}

/**
 * Verifies Proof-of-Gameplay telemetry invariants:
 * - Nonzero scores MUST have elapsed duration >= 16ms, tickCount >= 1, and a valid non-empty inputDigest
 * - Score growth rate cannot exceed plausibility bounds (pts/sec)
 * - Tick density relative to duration cannot be fabricated (<= 300Hz + startup buffer)
 * - Optional inputEvents must recompute to the supplied inputDigest
 * - Cryptographic telemetry HMAC signature must be present and valid
 */
export async function verifyGameplayPlausibility(telemetry = {}) {
  if (!telemetry || typeof telemetry !== 'object') {
    return { plausible: false, status: 'TAMPERED', reason: 'INVALID_TELEMETRY_PAYLOAD' };
  }

  const scoreRes = validateScoreInput(telemetry.score);
  if (!scoreRes.valid) {
    return { plausible: false, status: 'TAMPERED', reason: scoreRes.reason };
  }
  const score = scoreRes.value;

  const sig = telemetry.signature || telemetry.sig || telemetry.m;
  if (!sig || typeof sig !== 'string' || sig === 'unverified') {
    return { plausible: false, status: 'TAMPERED', reason: 'MISSING_SIGNATURE' };
  }

  if (
    telemetry.durationMs === null ||
    telemetry.durationMs === undefined ||
    typeof telemetry.durationMs === 'boolean' ||
    !Number.isFinite(Number(telemetry.durationMs)) ||
    Number(telemetry.durationMs) < 0
  ) {
    return { plausible: false, status: 'TAMPERED', reason: 'INVALID_DURATION' };
  }
  const durationMs = Math.floor(Number(telemetry.durationMs));

  if (
    telemetry.tickCount === null ||
    telemetry.tickCount === undefined ||
    typeof telemetry.tickCount === 'boolean' ||
    !Number.isFinite(Number(telemetry.tickCount)) ||
    !Number.isInteger(Number(telemetry.tickCount)) ||
    Number(telemetry.tickCount) < 0
  ) {
    return { plausible: false, status: 'TAMPERED', reason: 'INVALID_TICK_COUNT' };
  }
  const tickCount = Number(telemetry.tickCount);

  let expiredFreshness = null;
  if (telemetry.timestamp !== undefined) {
    const fresh = validateTimestampFreshness(telemetry.timestamp);
    if (!fresh.valid && fresh.reason !== 'TTL_EXCEEDED') {
      return { plausible: false, status: fresh.status, reason: fresh.reason };
    }
    if (!fresh.valid && fresh.reason === 'TTL_EXCEEDED') {
      expiredFreshness = fresh;
    }
  }

  const cleanDigest = normalizeDigestString(telemetry.inputDigest);
  if (score > 0) {
    if (durationMs < MIN_NONZERO_SCORE_DURATION_MS) {
      return { plausible: false, status: 'TAMPERED', reason: 'ZERO_DURATION_FOR_SCORE' };
    }
    if (tickCount < 1) {
      return { plausible: false, status: 'TAMPERED', reason: 'ZERO_TICKS_FOR_SCORE' };
    }
    if (!cleanDigest || cleanDigest === EMPTY_INPUT_TRACE_DIGEST || /^0+$/.test(cleanDigest)) {
      return { plausible: false, status: 'TAMPERED', reason: 'MISSING_INPUT_TRACE_DIGEST' };
    }

    const maxRate = Number.isFinite(Number(telemetry.maxPointsPerSecond)) && Number(telemetry.maxPointsPerSecond) > 0
      ? Number(telemetry.maxPointsPerSecond)
      : DEFAULT_MAX_POINTS_PER_SECOND;
    const effectiveSec = Math.max(0.25, durationMs / 1000);
    if (score / effectiveSec > maxRate) {
      return { plausible: false, status: 'TAMPERED', reason: 'IMPLAUSIBLE_SCORE_RATE' };
    }

    const maxPlausibleTicks = Math.ceil((durationMs / 1000) * 300) + 120;
    if (tickCount > maxPlausibleTicks) {
      return { plausible: false, status: 'TAMPERED', reason: 'IMPLAUSIBLE_TICK_DENSITY' };
    }
  }

  if (Array.isArray(telemetry.inputEvents)) {
    const recomputedDigest = computeInputTraceDigest(telemetry.inputEvents);
    if (!cleanDigest || !timingSafeEqual(recomputedDigest, cleanDigest)) {
      return { plausible: false, status: 'TAMPERED', reason: 'INPUT_TRACE_MISMATCH' };
    }
  }

  const expectedSig = await signGameplayTelemetry({
    gameId: telemetry.gameId,
    seed: telemetry.seed,
    score,
    durationMs,
    tickCount,
    inputDigest: cleanDigest || EMPTY_INPUT_TRACE_DIGEST,
    timestamp: telemetry.timestamp
  });

  if (expectedSig === 'unverified' || !timingSafeEqual(expectedSig, String(sig).toLowerCase())) {
    // Also permit verification against full challenge canonical signature if challenge metadata provided
    if (telemetry.gameId && telemetry.seed !== undefined && telemetry.timestamp !== undefined) {
      const challengeStatus = await verifyChallengeStatus(
        telemetry.gameId,
        score,
        telemetry.challenger || '',
        telemetry.seed,
        sig,
        telemetry.timestamp,
        durationMs,
        {
          inputDigest: cleanDigest,
          tickCount,
          nonce: telemetry.nonce || ''
        }
      );
      if (challengeStatus.status === 'VERIFIED') {
        return { plausible: true, status: 'VERIFIED', reason: 'SUCCESS' };
      }
      return { plausible: false, status: challengeStatus.status, reason: challengeStatus.reason };
    }
    return { plausible: false, status: 'TAMPERED', reason: 'SIGNATURE_MISMATCH' };
  }

  if (expiredFreshness) {
    return { plausible: false, status: 'EXPIRED', reason: 'TTL_EXCEEDED' };
  }

  return { plausible: true, status: 'VERIFIED', reason: 'SUCCESS' };
}

// ─────────────────────────────────────────────────────────────────────────────
// Challenge Signing & Verification (128-bit Keyed HMAC-SHA256 + Two-Sided TTL)
// ─────────────────────────────────────────────────────────────────────────────

function parseChallengeOpts(opts = {}) {
  if (!opts || typeof opts !== 'object') return { inputDigest: '', tickCount: 0, nonce: '' };
  const inputDigest = normalizeDigestString(opts.inputDigest);
  const validTicks = opts.tickCount !== null && opts.tickCount !== undefined && opts.tickCount !== '' && typeof opts.tickCount !== 'boolean' && Number.isInteger(Number(opts.tickCount)) && Number(opts.tickCount) >= 0;
  const tickCount = validTicks ? Number(opts.tickCount) : 0;
  const nonce = opts.nonce ? stripDangerousControlChars(String(opts.nonce)).trim().slice(0, 64) : '';
  return { inputDigest, tickCount, nonce };
}

/**
 * Canonical serialization helper for challenge payloads using JSON tuple framing
 * to prevent pipe-delimiter (`|`) field injection collisions.
 */
export function buildChallengeCanonicalMessage(gameId, score, challenger, seed, timestamp, durationMs = undefined, opts = {}) {
  const cleanGameId = sanitizeGameId(gameId);
  const scoreRes = validateScoreInput(score);
  const cleanChallenger = sanitizeNickname(challenger, 24, 'Arcade Rival');
  const cleanSeed = sanitizeSeed(seed, 64, '');
  const cleanTs = Math.floor(Number(timestamp) || 0);
  const cleanDur = (durationMs !== undefined && durationMs !== null) ? Math.floor(Math.max(0, Number(durationMs) || 0)) : null;
  const { inputDigest, tickCount, nonce } = parseChallengeOpts(opts);
  return JSON.stringify([
    'v4',
    cleanGameId,
    scoreRes.valid ? scoreRes.value : -1,
    cleanChallenger,
    cleanSeed,
    cleanTs,
    cleanDur,
    inputDigest,
    tickCount,
    nonce
  ]);
}

/**
 * Generates a 32-character (128-bit) HMAC-SHA256 signature for a challenge link.
 */
export async function signChallenge(gameId, score, challenger, seed, timestamp = 0, durationMs = undefined, opts = {}) {
  try {
    const cleanGameId = sanitizeGameId(gameId);
    if (!cleanGameId) return 'unverified';

    const scoreRes = validateScoreInput(score);
    if (!scoreRes.valid) return 'unverified';

    if (timestamp === null || timestamp === undefined || timestamp === '' || typeof timestamp === 'boolean' || typeof timestamp === 'object') {
      return 'unverified';
    }
    const tsNum = Number(timestamp);
    if (!Number.isFinite(tsNum) || tsNum <= 0 || tsNum > Date.now() + MAX_FUTURE_CLOCK_SKEW_MS) {
      return 'unverified';
    }

    if (durationMs !== undefined && durationMs !== null) {
      if (typeof durationMs === 'boolean' || typeof durationMs === 'object' || durationMs === '' || !Number.isFinite(Number(durationMs)) || Number(durationMs) < 0) {
        return 'unverified';
      }
    }

    const message = buildChallengeCanonicalMessage(cleanGameId, scoreRes.value, challenger, seed, tsNum, durationMs, opts);
    return await signWithPlatformKeyAsync(message, MAC_TRUNCATION_HEX_LENGTH);
  } catch (_) {
    return 'unverified';
  }
}

/**
 * Canonical cryptographic challenge HMAC signing for challenge payload objects or positional args.
 */
export async function signChallengePayload(gameId, seed, score, timestamp = 0, challenger = '', durationMs = undefined, opts = {}) {
  if (typeof gameId === 'object' && gameId !== null) {
    const p = gameId;
    return signChallenge(
      p.gameId,
      p.score,
      p.challenger || '',
      p.seed,
      p.timestamp,
      p.durationMs,
      { inputDigest: p.inputDigest, tickCount: p.tickCount, nonce: p.nonce }
    );
  }
  return signChallenge(gameId, score, challenger, seed, timestamp, durationMs, opts);
}

/**
 * Verifies a challenge token against canonical parameters, two-sided TTL,
 * score plausibility bounds, and constant-time 128-bit HMAC-SHA256.
 * Returns `{ status: 'VERIFIED' | 'TAMPERED' | 'EXPIRED', reason: string }`.
 */
export async function verifyChallengeStatus(gameId, score, challenger, seed, signature, timestamp = 0, durationMs = undefined, opts = {}) {
  if (!signature || typeof signature !== 'string' || signature === 'unverified') {
    return { status: 'TAMPERED', reason: 'MISSING_SIGNATURE' };
  }
  const cleanSig = signature.trim().toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(cleanSig)) {
    return { status: 'TAMPERED', reason: 'INVALID_SIGNATURE_FORMAT' };
  }

  const cleanGameId = sanitizeGameId(gameId);
  if (!cleanGameId) {
    return { status: 'TAMPERED', reason: 'INVALID_GAME_ID' };
  }

  const scoreRes = validateScoreInput(score);
  if (!scoreRes.valid) {
    return { status: 'TAMPERED', reason: scoreRes.reason };
  }

  // Enforce strict two-sided timestamp validation (rejects missing, 0, negative, NaN, future > +60s)
  const freshness = validateTimestampFreshness(timestamp);
  if (!freshness.valid && freshness.reason !== 'TTL_EXCEEDED') {
    return { status: 'TAMPERED', reason: freshness.reason };
  }

  // Validate explicit durationMs & score rate plausibility bounds (require durationMs >= 16ms when score > 0)
  if (scoreRes.value > 0 && (durationMs === undefined || durationMs === null)) {
    return { status: 'TAMPERED', reason: 'MISSING_DURATION' };
  }
  if (durationMs !== undefined && durationMs !== null) {
    if (typeof durationMs === 'boolean' || typeof durationMs === 'object' || durationMs === '' || !Number.isFinite(Number(durationMs)) || Number(durationMs) < 0) {
      return { status: 'TAMPERED', reason: 'INVALID_DURATION' };
    }
    const durNum = Math.floor(Number(durationMs));
    if (scoreRes.value > 0 && durNum < MIN_NONZERO_SCORE_DURATION_MS) {
      return { status: 'TAMPERED', reason: 'IMPLAUSIBLE_DURATION' };
    }
    const maxRate = Number.isFinite(Number(opts?.maxPointsPerSecond)) && Number(opts.maxPointsPerSecond) > 0
      ? Number(opts.maxPointsPerSecond)
      : DEFAULT_MAX_POINTS_PER_SECOND;
    const effectiveSec = Math.max(0.25, durNum / 1000);
    if (scoreRes.value / effectiveSec > maxRate) {
      return { status: 'TAMPERED', reason: 'IMPLAUSIBLE_SCORE_RATE' };
    }
  }

  // Validate Proof-of-Gameplay fields when explicitly provided in challenge payload
  const { inputDigest } = parseChallengeOpts(opts);
  if (opts?.inputDigest !== undefined && opts.inputDigest !== null && opts.inputDigest !== '' && !inputDigest) {
    return { status: 'TAMPERED', reason: 'INVALID_INPUT_TRACE_DIGEST' };
  }
  if (
    opts?.tickCount !== undefined &&
    opts.tickCount !== null &&
    (typeof opts.tickCount === 'boolean' || opts.tickCount === '' || !Number.isInteger(Number(opts.tickCount)) || Number(opts.tickCount) < 0)
  ) {
    return { status: 'TAMPERED', reason: 'INVALID_TICK_COUNT' };
  }
  if (scoreRes.value > 0 && opts?.tickCount !== undefined && opts.tickCount !== null && Number(opts.tickCount) === 0) {
    return { status: 'TAMPERED', reason: 'ZERO_TICKS_FOR_SCORE' };
  }
  if (scoreRes.value > 0 && inputDigest && (inputDigest === EMPTY_INPUT_TRACE_DIGEST || /^0+$/.test(inputDigest))) {
    return { status: 'TAMPERED', reason: 'MISSING_INPUT_TRACE_DIGEST' };
  }

  const expected = await signChallenge(cleanGameId, scoreRes.value, challenger, seed, freshness.timestamp || Number(timestamp), durationMs, opts);
  if (expected === 'unverified') {
    return { status: 'TAMPERED', reason: 'SIGNING_PRECONDITION_FAILED' };
  }

  const isMatch = timingSafeEqual(expected, cleanSig);
  if (!isMatch) {
    return { status: 'TAMPERED', reason: 'SIGNATURE_MISMATCH' };
  }

  // Only classify as EXPIRED once cryptographic authenticity holds
  if (!freshness.valid && freshness.reason === 'TTL_EXCEEDED') {
    return { status: 'EXPIRED', reason: 'TTL_EXCEEDED' };
  }

  return { status: 'VERIFIED', reason: 'SUCCESS' };
}

/**
 * Backward-compatible boolean verifier.
 */
export async function verifyChallenge(gameId, score, challenger, seed, signature, timestamp = 0, durationMs = undefined, opts = {}) {
  const result = await verifyChallengeStatus(gameId, score, challenger, seed, signature, timestamp, durationMs, opts);
  return result.status === 'VERIFIED';
}

/**
 * Verifies a challenge payload object with two-sided TTL check and 128-bit HMAC verification.
 * @param {Object} payload
 * @returns {Promise<boolean>}
 */
export async function verifyChallengePayload(payload) {
  if (!payload || typeof payload !== 'object') return false;
  const { gameId, seed, score, timestamp, signature, sig, m, challenger, durationMs, inputDigest, tickCount, nonce, maxPointsPerSecond } = payload;
  const s = signature || sig || m;
  const res = await verifyChallengeStatus(gameId, score, challenger || '', seed, s, timestamp, durationMs, {
    inputDigest,
    tickCount,
    nonce,
    maxPointsPerSecond
  });
  return res.status === 'VERIFIED';
}

/**
 * Verifies a challenge payload object and returns tristate status object.
 * @param {Object} payload
 * @returns {Promise<{ status: 'VERIFIED' | 'TAMPERED' | 'EXPIRED', reason: string }>}
 */
export async function verifyChallengePayloadStatus(payload) {
  if (!payload || typeof payload !== 'object') {
    return { status: 'TAMPERED', reason: 'INVALID_PAYLOAD' };
  }
  const { gameId, seed, score, timestamp, signature, sig, m, challenger, durationMs, inputDigest, tickCount, nonce, maxPointsPerSecond } = payload;
  const s = signature || sig || m;
  return await verifyChallengeStatus(gameId, score, challenger || '', seed, s, timestamp, durationMs, {
    inputDigest,
    tickCount,
    nonce,
    maxPointsPerSecond
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Replay Nonce Deduplication Ledger
// ─────────────────────────────────────────────────────────────────────────────

function loadConsumedStorageMap() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CONSUMED_CHALLENGES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
  } catch (_) {
    return null;
  }
}

export function computeChallengeFingerprint(challenge = {}) {
  if (!challenge || typeof challenge !== 'object') return '';
  const canonical = JSON.stringify([
    sanitizeGameId(challenge.gameId || challenge.g || ''),
    sanitizeSeed(challenge.seed || challenge.d || '', 64),
    Math.floor(Number(challenge.targetScore ?? challenge.score ?? challenge.s) || 0),
    Math.floor(Number(challenge.timestamp ?? challenge.ts) || 0),
    String(challenge.nonce || challenge.nc || challenge.signature || challenge.m || '').slice(0, 64),
    sanitizeNickname(challenge.challenger || challenge.n || '', 24, '')
  ]);
  return bytesToHex(sha256Bytes(canonical)).slice(0, 32);
}

export function hasConsumedChallenge(fingerprint) {
  if (!fingerprint || typeof fingerprint !== 'string') return false;
  if (memoryConsumedLedger.has(fingerprint)) return true;
  const disk = loadConsumedStorageMap();
  if (disk && Object.prototype.hasOwnProperty.call(disk, fingerprint)) {
    memoryConsumedLedger.set(fingerprint, disk[fingerprint]);
    return true;
  }
  return false;
}

export function markChallengeConsumed(fingerprint, meta = {}) {
  if (!fingerprint || typeof fingerprint !== 'string') return false;
  const record = {
    consumedAt: Date.now(),
    gameId: sanitizeGameId(meta.gameId || ''),
    score: validateScoreInput(meta.score).valid ? Math.floor(Number(meta.score)) : 0
  };
  memoryConsumedLedger.set(fingerprint, record);
  while (memoryConsumedLedger.size > MAX_CONSUMED_LEDGER) {
    const oldestKey = memoryConsumedLedger.keys().next().value;
    memoryConsumedLedger.delete(oldestKey);
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const disk = loadConsumedStorageMap() || {};
      disk[fingerprint] = record;
      const entries = Object.entries(disk);
      if (entries.length > MAX_CONSUMED_LEDGER) {
        entries.sort((a, b) => (a[1]?.consumedAt || 0) - (b[1]?.consumedAt || 0));
        const trimmed = Object.fromEntries(entries.slice(entries.length - MAX_CONSUMED_LEDGER));
        localStorage.setItem(CONSUMED_CHALLENGES_KEY, JSON.stringify(trimmed));
      } else {
        localStorage.setItem(CONSUMED_CHALLENGES_KEY, JSON.stringify(disk));
      }
    } catch (_) {}
  }
  return true;
}

export function clearConsumedChallengesLedger() {
  memoryConsumedLedger.clear();
  if (typeof localStorage !== 'undefined') {
    try { localStorage.removeItem(CONSUMED_CHALLENGES_KEY); } catch (_) {}
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Local High Score Tamper-Evident Sealing (Non-Extractable Device Key + POG Telemetry)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Signs a personal best high score for tamper-evident local storage using
 * a non-extractable device CryptoKey (IndexedDB) when available, with 128-bit HMAC.
 */
export async function signScore(gameId, score, timestamp, telemetry = null) {
  try {
    const cleanGameId = sanitizeGameId(gameId);
    if (!cleanGameId) return null;

    const scoreRes = validateScoreInput(score);
    if (!scoreRes.valid) return null;

    if (timestamp === null || timestamp === undefined || timestamp === '' || typeof timestamp === 'boolean' || !Number.isFinite(Number(timestamp)) || Number(timestamp) <= 0) {
      return null;
    }
    const cleanTs = Math.floor(Number(timestamp));

    let message = JSON.stringify(['score-v2', cleanGameId, scoreRes.value, cleanTs]);
    if (telemetry && typeof telemetry === 'object') {
      const dur = Math.floor(Math.max(0, Number(telemetry.durationMs) || 0));
      const ticks = Math.floor(Math.max(0, Number(telemetry.tickCount) || 0));
      const digest = normalizeDigestString(telemetry.inputDigest);
      message = JSON.stringify(['score-v2-pog', cleanGameId, scoreRes.value, cleanTs, dur, ticks, digest]);
    }

    const subtle = (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) ? globalThis.crypto.subtle : null;
    const key = await getDeviceHmacKey();
    if (key && subtle) {
      const sig = await subtle.sign('HMAC', key, utf8ToBytes(message));
      return bytesToHex(new Uint8Array(sig)).slice(0, MAC_TRUNCATION_HEX_LENGTH);
    }
    return hmacSha256SyncHex(message, getOrCreateDeviceSalt(), MAC_TRUNCATION_HEX_LENGTH);
  } catch (_) {
    return null;
  }
}

/**
 * Validates whether a stored score seal matches the canonical score, timestamp, and optional telemetry.
 */
export async function verifyScore(gameId, score, timestamp, seal, telemetry = null) {
  if (!seal || typeof seal !== 'string') return false;
  const cleanSeal = seal.trim().toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(cleanSeal)) return false;
  const expected = await signScore(gameId, score, timestamp, telemetry);
  return expected !== null && timingSafeEqual(expected, cleanSeal);
}
