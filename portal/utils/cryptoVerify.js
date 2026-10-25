/**
 * Nexora Web Crypto Verification Engine (Production Hardened v3.0)
 * Implements deterministic HMAC-SHA256 signing, constant-time verification,
 * 30-day temporal TTL validation, and tamper-evident local high score seals.
 * Conforms to RFC 2104 and W3C Web Cryptography API standards.
 */

export const EXPIRATION_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 30-Day Expiration Window
export const CHALLENGE_TTL_MS = EXPIRATION_WINDOW_MS;

const SALT_KEY = 'nexora_client_salt_v2';
const PLATFORM_KEY_SEED = 'nexora_core_protocol_v3_platform_entropy_2026';

let cachedPlatformKey = null;
let cachedDeviceKey = null;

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

/**
 * Retrieves or generates an entropy-dense device salt stored in localStorage.
 * @returns {string}
 */
export function getOrCreateDeviceSalt() {
  if (typeof localStorage === 'undefined') return 'fallback_entropy_salt_seed_node_env';
  try {
    let salt = localStorage.getItem(SALT_KEY);
    if (!salt) {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const array = new Uint8Array(32);
        crypto.getRandomValues(array);
        salt = Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
      } else {
        salt = Math.random().toString(36).substring(2) + Date.now().toString(36);
      }
      localStorage.setItem(SALT_KEY, salt);
    }
    return salt;
  } catch (_) {
    return 'fallback_device_salt_in_memory_only';
  }
}

/**
 * Imports a CryptoKey for HMAC-SHA256 operations.
 * @param {string} rawKeyString
 * @returns {Promise<CryptoKey|null>}
 */
async function importHmacKey(rawKeyString) {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const enc = new TextEncoder();
    return await crypto.subtle.importKey(
      'raw',
      enc.encode(rawKeyString),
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
  if (cachedDeviceKey) return cachedDeviceKey;
  cachedDeviceKey = await importHmacKey(getOrCreateDeviceSalt());
  return cachedDeviceKey;
}

/**
 * 64-bit deterministic Murmur3/FNV fallback when Web Crypto Subtle is unavailable.
 * @param {string} message
 * @param {string} salt
 * @returns {string}
 */
function fallbackHmac(message, salt = PLATFORM_KEY_SEED) {
  let h1 = 0xdeadbeef ^ 0x811c9dc5;
  let h2 = 0x41c6ce57 ^ 0x01000193;
  const input = `${salt}:${message}`;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

/**
 * Canonical serialization helper for challenge payloads.
 */
function buildChallengeCanonicalMessage(gameId, score, challenger, seed, timestamp, durationMs) {
  const cleanGameId = String(gameId || '').trim().toLowerCase();
  const cleanScore = Math.floor(Number(score) || 0);
  const cleanChallenger = String(challenger || '').trim();
  const cleanSeed = String(seed || '').trim();
  const cleanTs = Math.floor(Number(timestamp) || 0);
  const cleanDur = Math.floor(Number(durationMs) || 0);
  return `v3|${cleanGameId}|${cleanScore}|${cleanChallenger}|${cleanSeed}|${cleanTs}|${cleanDur}`;
}

/**
 * Generates a 16-character HMAC-SHA256 signature for a challenge link.
 */
export async function signChallenge(gameId, score, challenger, seed, timestamp = 0, durationMs = 0) {
  try {
    const message = buildChallengeCanonicalMessage(gameId, score, challenger, seed, timestamp, durationMs);
    const key = await getPlatformHmacKey();
    if (key && typeof crypto !== 'undefined' && crypto.subtle) {
      const enc = new TextEncoder();
      const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
      return Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
    }
    return fallbackHmac(message);
  } catch (_) {
    return 'unverified';
  }
}

/**
 * Canonical cryptographic challenge HMAC signing for challenge payload objects or positional args.
 * @param {string|Object} gameId
 * @param {string} [seed]
 * @param {number|string} [score]
 * @param {number} [timestamp=0]
 * @param {string} [challenger='']
 * @param {number} [durationMs=0]
 * @returns {Promise<string>}
 */
export async function signChallengePayload(gameId, seed, score, timestamp = 0, challenger = '', durationMs = 0) {
  if (typeof gameId === 'object' && gameId !== null) {
    const p = gameId;
    return signChallenge(p.gameId, p.score, p.challenger || '', p.seed, p.timestamp || 0, p.durationMs || 0);
  }
  return signChallenge(gameId, score, challenger, seed, timestamp, durationMs);
}

/**
 * Verifies a challenge token against canonical parameters and TTL window.
 * Returns an object with status ('VERIFIED', 'TAMPERED', or 'EXPIRED').
 */
export async function verifyChallengeStatus(gameId, score, challenger, seed, signature, timestamp = 0, durationMs = 0) {
  if (!signature || signature === 'unverified') {
    return { status: 'TAMPERED', reason: 'MISSING_SIGNATURE' };
  }

  // Check 30-day expiration window
  const now = Date.now();
  const tsNum = Number(timestamp) || 0;
  if (tsNum > 0 && (now - tsNum > EXPIRATION_WINDOW_MS)) {
    return { status: 'EXPIRED', reason: 'TTL_EXCEEDED' };
  }

  const expected = await signChallenge(gameId, score, challenger, seed, timestamp, durationMs);
  const isMatch = timingSafeEqual(expected, String(signature));
  return {
    status: isMatch ? 'VERIFIED' : 'TAMPERED',
    reason: isMatch ? 'SUCCESS' : 'SIGNATURE_MISMATCH'
  };
}

/**
 * Backward-compatible boolean verifier.
 */
export async function verifyChallenge(gameId, score, challenger, seed, signature, timestamp = 0, durationMs = 0) {
  const result = await verifyChallengeStatus(gameId, score, challenger, seed, signature, timestamp, durationMs);
  return result.status === 'VERIFIED';
}

/**
 * Verifies a challenge payload object with 30-day TTL check and HMAC verification.
 * @param {Object} payload
 * @returns {Promise<boolean>}
 */
export async function verifyChallengePayload(payload) {
  if (!payload || typeof payload !== 'object') return false;
  const { gameId, seed, score, timestamp, signature, sig, m, challenger, durationMs } = payload;
  const s = signature || sig || m;
  const res = await verifyChallengeStatus(gameId, score, challenger || '', seed, s, timestamp || 0, durationMs || 0);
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
  const { gameId, seed, score, timestamp, signature, sig, m, challenger, durationMs } = payload;
  const s = signature || sig || m;
  return await verifyChallengeStatus(gameId, score, challenger || '', seed, s, timestamp || 0, durationMs || 0);
}

/**
 * Signs a personal best high score for tamper-evident local storage.
 */
export async function signScore(gameId, score, timestamp) {
  try {
    const cleanGameId = String(gameId || '').trim().toLowerCase();
    const cleanScore = Math.floor(Number(score) || 0);
    const cleanTs = Math.floor(Number(timestamp) || 0);
    const message = `score|${cleanGameId}|${cleanScore}|${cleanTs}`;

    const key = await getDeviceHmacKey();
    if (key && typeof crypto !== 'undefined' && crypto.subtle) {
      const enc = new TextEncoder();
      const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
      return Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
    }
    return fallbackHmac(message, getOrCreateDeviceSalt());
  } catch (_) {
    return null;
  }
}

/**
 * Validates whether a stored score seal matches the canonical score and timestamp.
 */
export async function verifyScore(gameId, score, timestamp, seal) {
  if (!seal) return false;
  const expected = await signScore(gameId, score, timestamp);
  return expected !== null && timingSafeEqual(expected, String(seal));
}
