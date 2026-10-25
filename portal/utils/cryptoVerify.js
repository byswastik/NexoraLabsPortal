/**
 * Nexora Web Crypto Verification Engine
 * Implements client-side HMAC-SHA256 signing for challenge links and score tampering detection.
 */

const SALT_KEY = 'nexora_client_salt_v1';
const PLATFORM_CHALLENGE_SALT = 'nexora_platform_challenge_salt_v2_2026';

let cachedPlatformKey = null;

function getOrCreateDeviceSalt() {
  if (typeof localStorage === 'undefined') return 'fallback_entropy_salt_seed_node_env';
  let salt = localStorage.getItem(SALT_KEY);
  if (!salt) {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const array = new Uint8Array(32);
      crypto.getRandomValues(array);
      salt = Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
    } else {
      salt = Math.random().toString(36).substring(2) + Date.now().toString(36);
    }
    try {
      localStorage.setItem(SALT_KEY, salt);
    } catch (_) {}
  }
  return salt;
}

async function getHmacKey(salt) {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(salt),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function getPlatformHmacKey() {
  if (cachedPlatformKey) return cachedPlatformKey;
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const enc = new TextEncoder();
    cachedPlatformKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(PLATFORM_CHALLENGE_SALT),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify']
    );
    return cachedPlatformKey;
  } catch (_) {
    return null;
  }
}

/**
 * Deterministic 16-character fallback hash when Web Crypto is unavailable.
 * @param {string} message
 * @returns {string}
 */
function fallbackHmac(message) {
  let h1 = 0xdeadbeef ^ 0x811c9dc5;
  let h2 = 0x41c6ce57 ^ 0x01000193;
  for (let i = 0; i < message.length; i++) {
    const ch = message.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

/**
 * Computes a 16-character hex signature over canonical challenge parameters.
 * Uses a platform-wide shared salt so any peer device can verify the signature.
 * @param {string} gameId
 * @param {number|string} score
 * @param {string} challenger
 * @param {string} seed
 * @param {number} [timestamp=0]
 * @returns {Promise<string>}
 */
export async function signChallenge(gameId, score, challenger, seed, timestamp = 0) {
  try {
    const cleanGameId = String(gameId || '').trim().toLowerCase();
    const cleanScore = Number(score) || 0;
    const cleanChallenger = String(challenger || '');
    const cleanSeed = String(seed || '');
    const message = `${cleanGameId}:${cleanScore}:${cleanChallenger}:${cleanSeed}:${timestamp}`;

    const key = await getPlatformHmacKey();
    if (key && typeof crypto !== 'undefined' && crypto.subtle) {
      const enc = new TextEncoder();
      const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
      const hex = Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, '0')).join('');
      return hex.slice(0, 16);
    }
    return fallbackHmac(message);
  } catch (e) {
    return 'unverified';
  }
}

/**
 * Verifies if a challenge token signature matches canonical data.
 * @param {string} gameId
 * @param {number|string} score
 * @param {string} challenger
 * @param {string} seed
 * @param {string} signature
 * @param {number} [timestamp=0]
 * @returns {Promise<boolean>}
 */
export async function verifyChallenge(gameId, score, challenger, seed, signature, timestamp = 0) {
  if (!signature || signature === 'unverified') return false;
  const expected = await signChallenge(gameId, score, challenger, seed, timestamp);
  return expected === signature;
}

/**
 * Computes a tamper-evident HMAC seal for local high scores.
 * @param {string} gameId
 * @param {number|string} score
 * @param {number} timestamp
 * @returns {Promise<string|null>}
 */
export async function signScore(gameId, score, timestamp) {
  try {
    const salt = getOrCreateDeviceSalt();
    const cleanGameId = String(gameId || '').trim().toLowerCase();
    const cleanScore = Number(score) || 0;
    const message = `score:${cleanGameId}:${cleanScore}:${timestamp}`;

    const key = await getHmacKey(salt);
    if (key && typeof crypto !== 'undefined' && crypto.subtle) {
      const enc = new TextEncoder();
      const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
      return Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
    }
    return fallbackHmac(message);
  } catch (e) {
    return null;
  }
}

/**
 * Verifies if a stored score seal matches the canonical score and timestamp.
 * @param {string} gameId
 * @param {number|string} score
 * @param {number} timestamp
 * @param {string} seal
 * @returns {Promise<boolean>}
 */
export async function verifyScore(gameId, score, timestamp, seal) {
  if (!seal) return false;
  const expected = await signScore(gameId, score, timestamp);
  return expected === seal;
}
