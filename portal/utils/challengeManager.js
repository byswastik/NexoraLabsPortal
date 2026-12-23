/**
 * NexoraPlay Challenge Manager (v5.0)
 * Decentralized Seeded Challenge Protocol & BitPack-56 Binary Serializer
 *
 * Implements:
 * - BitPack-56 (56-byte / 75-char Base64URL) binary tokens with 128-bit keyed HMAC-SHA256
 * - Dynamic FNV-1a 32-bit game slug hashing (eliminates hardcoded 50-game lookup truncation)
 * - Code-point boundary safe UTF-8 encoding (zero multi-byte emoji/CJK mojibake)
 * - Cryptographic CSPRNG challenge nonce generation
 * - Strict integer score, input trace digest, and two-sided temporal TTL enforcement
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import {
  signChallenge,
  verifyChallenge,
  verifyChallengeStatus,
  computeBitPackHmacSync,
  computeBitPackHmacAsync,
  timingSafeEqualBuffers,
  validateScoreInput,
  validateTimestampFreshness,
  sanitizeNickname,
  sanitizeSeed,
  sanitizeGameId,
  generateChallengeNonce,
  toWellFormedUnicode,
  stripDangerousControlChars,
  utf8ToBytes,
  bytesToHex,
  MIN_NONZERO_SCORE_DURATION_MS,
  DEFAULT_MAX_POINTS_PER_SECOND,
  EMPTY_INPUT_TRACE_DIGEST
} from './cryptoVerify.js';

export const GAME_ID_LOOKUP = [
  'cyber-drifter-2099', 'neon-knight', 'cosmic-swarm', 'laser-path', 'grid-overload',
  'galaxy-dash', 'neon-racer', 'retro-blocks', 'cyber-runner', 'neon-chess',
  'cyber-drift', 'grid-shooter', 'void-ping', 'quantum-flapper', 'neon-pulse',
  'neon-fusion', 'drive-protocol', 'glitch-dungeon', 'grapple-node', 'hex-stack',
  'neon-moto', 'orbit-dash', 'shadow-tag', 'grid-claim', 'pixel-gridiron',
  'dual-circuit', 'grid-connect-4', 'plasma-assault', 'neon-snake', 'shatter-crush',
  'cyber-rogue', 'neon-drift-3d', 'gravity-shift', 'hex-defense', 'rhythm-tap',
  'neon-strike-force', 'cyber-city-builder', 'synthwave-tennis', 'glitch-typing', 'quantum-pinball',
  'neon-drops', 'neon-grid-runner', 'stickman-rope', 'territory-io', 'singularity-io',
  'hex-merge', 'water-sort', 'word-block', 'draw-to-smash', 'tower-defense-neon'
];

export const BITPACK_VERSION_V5 = 0x05;
export const BITPACK_V5_BYTE_LENGTH = 56; // with a name of up to 10 bytes; a longer name makes the token that much longer
const BITPACK_NAME_ROOM = 10;
const BITPACK_NAME_MAX = 40;              // "StarGamer_412", and ten letters of any script
/** Where the tag starts in a v5 token, or 0 when the bytes are not one. */
function bitPackTagOffset(bytes) {
  if (!bytes || bytes.length < BITPACK_V5_BYTE_LENGTH || bytes[0] !== BITPACK_VERSION_V5) return 0;
  const at = 30 + Math.max(BITPACK_NAME_ROOM, Math.min(BITPACK_NAME_MAX, bytes[29]));
  return bytes.length === at + 16 ? at : 0;
}

const BASE64URL_RE = /^[A-Za-z0-9_-]{8,1024}$/;

/**
 * Deterministic 32-bit FNV-1a slug hash so BitPack scales to unlimited catalog titles.
 */
export function hashGameSlug32(slug) {
  const clean = sanitizeGameId(slug) || String(slug || '').trim().toLowerCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const SLUG_BY_HASH_32 = new Map();
const CATALOG_SLUG_HASHES = new Set();
const MAX_CUSTOM_SLUGS = 128;
const customSlugQueue = [];

for (const slug of GAME_ID_LOOKUP) {
  const h = hashGameSlug32(slug);
  SLUG_BY_HASH_32.set(h, slug);
  CATALOG_SLUG_HASHES.add(h);
}
if (Array.isArray(GAMES_DATABASE)) {
  for (const g of GAMES_DATABASE) {
    if (g && g.id) {
      const clean = sanitizeGameId(g.id);
      if (clean) {
        const h = hashGameSlug32(clean);
        SLUG_BY_HASH_32.set(h, clean);
        CATALOG_SLUG_HASHES.add(h);
      }
    }
  }
}

function registerSlugHash(slug) {
  const clean = sanitizeGameId(slug);
  if (!clean) return clean;
  const h = hashGameSlug32(clean);
  if (CATALOG_SLUG_HASHES.has(h)) return clean;
  if (!SLUG_BY_HASH_32.has(h)) {
    if (customSlugQueue.length >= MAX_CUSTOM_SLUGS) {
      const evictedHash = customSlugQueue.shift();
      SLUG_BY_HASH_32.delete(evictedHash);
    }
    customSlugQueue.push(h);
  }
  SLUG_BY_HASH_32.set(h, clean);
  return clean;
}

/**
 * Legacy helper upgraded to derive its 32-bit value from keyed HMAC-SHA256 rather
 * than unkeyed FNV-1a/Murmur3. BitPack v5 uses the full 128-bit tag in bytes 40..55.
 */
export function computeAttestationSeal(bytes) {
  const slice = bytes instanceof Uint8Array
    ? bytes.subarray(0, Math.min(28, bytes.length))
    : new Uint8Array(bytes || 0).subarray(0, 28);
  const mac = computeBitPackHmacSync(slice, 'nexora-bitpack-seal-v5');
  return (((mac[0] << 24) | (mac[1] << 16) | (mac[2] << 8) | mac[3]) >>> 0);
}

/**
 * FNV-1a / Murmur3 32-bit hash function for deterministic seed integer derivation (non-auth).
 * Matches NexoraSDK.hashSeedString() bit-for-bit, including 'seed-<hex8>' pass-through.
 */
export function hashSeed32(str) {
  const s = String(str || 'nexora-default-seed');
  const hexMatch = /^seed-([0-9a-fA-F]{1,8})$/.exec(s);
  if (hexMatch) {
    return parseInt(hexMatch[1], 16) >>> 0;
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Encodes UTF-8 strings strictly at whole Unicode code-point boundaries so multi-byte
 * emojis/CJK characters are never sliced mid-sequence into U+FFFD mojibake.
 */
function safeEncodeUtf8Bytes(input, maxBytes = 10) {
  const safe = toWellFormedUnicode(String(input ?? ''));
  const codePoints = Array.from(safe);
  const out = [];
  for (const cp of codePoints) {
    const cpBytes = utf8ToBytes(cp);
    if (out.length + cpBytes.length > maxBytes) break;
    for (let i = 0; i < cpBytes.length; i++) {
      out.push(cpBytes[i]);
    }
  }
  return new Uint8Array(out);
}

function getRandomUint32() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(4);
    globalThis.crypto.getRandomValues(arr);
    return (((arr[0] << 24) | (arr[1] << 16) | (arr[2] << 8) | arr[3]) >>> 0);
  }
  const now = Date.now();
  return ((Math.imul(now ^ 0x9e3779b9, 0x85ebca6b) >>> 0) || 1);
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(token) {
  if (typeof token !== 'string' || !BASE64URL_RE.test(token)) return null;
  const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '==='.slice((b64.length + 3) % 4);
  const rawBin = atob(padded);
  const bytes = new Uint8Array(rawBin.length);
  for (let i = 0; i < rawBin.length; i++) {
    bytes[i] = rawBin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes challenge metadata into a compact BitPack V5 binary token (56 bytes, more for a long name):
 * - [0]:     0x05 (Protocol Version 5)
 * - [1..4]:  Uint32BE hashGameSlug32(gameId)
 * - [5..8]:  Uint32BE validated targetScore (0..4294967295)
 * - [9..12]: Uint32BE durationMs
 * - [13..16]: Uint32BE tsSec (strict > 0, within future skew <= +60s)
 * - [17..20]: Uint32BE deterministic seed hash (hashSeed32(seedStr))
 * - [21..24]: Uint32BE random CSPRNG nonce
 * - [25..28]: Uint32BE inputDigest 32-bit prefix
 * - [29]:    nameLen (0..40)
 * - [30..]:  code-point-safe UTF-8 challenger name, padded to 10 bytes
 * - [last 16]: 16-byte (128-bit) keyed HMAC-SHA256 tag ('nexora-bitpack-v5')
 */
export function encodeBitPackToken(gameId, score, challengerName, seedStr, durationMs = 0, timestamp = undefined, inputDigest = '') {
  const cleanGameId = registerSlugHash(gameId);
  if (!cleanGameId) {
    throw new RangeError('Invalid gameId for BitPack token');
  }

  const scoreRes = validateScoreInput(score, 4294967295);
  if (!scoreRes.valid) {
    throw new RangeError(`Invalid score for BitPack token: ${scoreRes.reason}`);
  }

  if (durationMs === null || typeof durationMs === 'boolean' || typeof durationMs === 'object' || !Number.isFinite(Number(durationMs)) || Number(durationMs) < 0) {
    throw new RangeError('Invalid durationMs for BitPack token');
  }
  const dur = Math.min(4294967295, Math.floor(Number(durationMs)));

  const effectiveTs = timestamp === undefined ? Date.now() : timestamp;
  const fresh = validateTimestampFreshness(effectiveTs);
  if (!fresh.valid && fresh.reason !== 'TTL_EXCEEDED') {
    throw new RangeError(`Invalid timestamp for BitPack token: ${fresh.reason}`);
  }
  const tsSec = Math.floor(fresh.timestamp / 1000);
  if (tsSec <= 0 || tsSec > 4294967295) {
    throw new RangeError('BitPack timestamp seconds out of UInt32 range');
  }

  const normalizedSeed = sanitizeSeed(seedStr, 64, 'nexora-default-seed');
  const seedHash32 = hashSeed32(normalizedSeed);
  const safeName = sanitizeNickname(challengerName, 24, 'Rival');
  const validNameBytes = safeEncodeUtf8Bytes(safeName, BITPACK_NAME_MAX);
  const tagAt = 30 + Math.max(BITPACK_NAME_ROOM, validNameBytes.length);
  const gameHash = hashGameSlug32(cleanGameId);
  const nonce32 = getRandomUint32();

  let digestPrefix = 0;
  if (typeof inputDigest === 'string' && /^[0-9a-fA-F]{8,64}$/.test(inputDigest.trim())) {
    digestPrefix = parseInt(inputDigest.trim().slice(0, 8), 16) >>> 0;
  }

  const buf = new ArrayBuffer(tagAt + 16);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);

  view.setUint8(0, BITPACK_VERSION_V5);
  view.setUint32(1, gameHash, false);
  view.setUint32(5, scoreRes.value >>> 0, false);
  view.setUint32(9, dur >>> 0, false);
  view.setUint32(13, tsSec >>> 0, false);
  view.setUint32(17, seedHash32 >>> 0, false);

  view.setUint32(21, nonce32, false);
  view.setUint32(25, digestPrefix, false);

  bytes[29] = validNameBytes.length;
  for (let i = 0; i < validNameBytes.length; i++) {
    bytes[30 + i] = validNameBytes[i];
  }

  const mac128 = computeBitPackHmacSync(bytes.subarray(0, tagAt), 'nexora-bitpack-v5');
  bytes.set(mac128, tagAt);

  return bytesToBase64Url(bytes);
}

/**
 * Decodes a BitPack token synchronously.
 * - Legacy unkeyed 32-byte v3/v4 tokens are explicitly marked TAMPERED / unverified (DEF-23-02).
 * - BitPack v5 (56-byte) tokens verify 128-bit keyed HMAC-SHA256 in constant time,
 *   enforce two-sided TTL checks, and verify duration/rate plausibility.
 */
export function decodeBitPackToken(token, expectedGameId = null) {
  try {
    const bytes = base64UrlToBytes(token);
    if (!bytes) return null;

    if (bytes.length === 32) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, 32);
      const version = view.getUint8(0);
      if (version === 0x03 || version === 0x04) {
        const gIdx = view.getUint16(1, false);
        const mappedGameId = GAME_ID_LOOKUP[gIdx] || '';
        if (expectedGameId && mappedGameId && mappedGameId !== sanitizeGameId(expectedGameId)) {
          return null;
        }
        return {
          gameId: mappedGameId || sanitizeGameId(expectedGameId) || '',
          targetScore: 0,
          challenger: 'Arcade Rival',
          seed: '',
          durationMs: 0,
          timestamp: 0,
          signature: '',
          status: 'TAMPERED',
          isVerified: false,
          reason: 'LEGACY_UNKEYED_BITPACK_REJECTED',
          isBitPack: true,
          version
        };
      }
      return null;
    }

    const tagAt = bitPackTagOffset(bytes);
    if (!tagAt) return null;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const version = view.getUint8(0);
    if (version !== BITPACK_VERSION_V5) return null;

    const gameHash32 = view.getUint32(1, false);
    let resolvedGameId = '';
    if (expectedGameId) {
      const cleanExpected = sanitizeGameId(expectedGameId);
      if (!cleanExpected || hashGameSlug32(cleanExpected) !== gameHash32) {
        return null;
      }
      resolvedGameId = cleanExpected;
    } else {
      resolvedGameId = SLUG_BY_HASH_32.get(gameHash32) || '';
      if (!resolvedGameId) return null;
    }

    const targetScore = view.getUint32(5, false);
    const durationMs = view.getUint32(9, false);
    const tsSec = view.getUint32(13, false);
    const timestamp = tsSec * 1000;

    const seedHash32Val = view.getUint32(17, false);
    const seed = `seed-${seedHash32Val.toString(16).padStart(8, '0')}`;

    const nonce32 = view.getUint32(21, false);
    const digestPrefix32 = view.getUint32(25, false);
    const nonce = `bp5-${nonce32.toString(16).padStart(8, '0')}`;
    const inputDigestPrefix = digestPrefix32 > 0 ? digestPrefix32.toString(16).padStart(8, '0') : '';

    const nameLen = bytes[29];
    let nameMalformed = nameLen > BITPACK_NAME_MAX;
    let challenger = 'Rival';
    if (!nameMalformed && nameLen > 0) {
      try {
        const decodedName = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(30, 30 + nameLen));
        challenger = sanitizeNickname(decodedName, 24, 'Rival');
      } catch (_) {
        nameMalformed = true;
      }
    }

    const providedMac = bytes.subarray(tagAt, tagAt + 16);
    const expectedMac = computeBitPackHmacSync(bytes.subarray(0, tagAt), 'nexora-bitpack-v5');
    const macValid = !nameMalformed && timingSafeEqualBuffers(providedMac, expectedMac);

    const freshness = validateTimestampFreshness(timestamp);

    let status = 'VERIFIED';
    let isVerified = true;
    let reason = 'SUCCESS';

    if (!macValid) {
      status = 'TAMPERED';
      isVerified = false;
      reason = nameMalformed ? 'MALFORMED_NAME_ENCODING' : 'SIGNATURE_MISMATCH';
    } else if (!freshness.valid && freshness.reason !== 'TTL_EXCEEDED') {
      status = 'TAMPERED';
      isVerified = false;
      reason = freshness.reason;
    } else if (targetScore > 0 && durationMs < MIN_NONZERO_SCORE_DURATION_MS) {
      status = 'TAMPERED';
      isVerified = false;
      reason = 'IMPLAUSIBLE_DURATION';
    } else if (targetScore > 0 && (targetScore / Math.max(0.25, durationMs / 1000)) > DEFAULT_MAX_POINTS_PER_SECOND) {
      status = 'TAMPERED';
      isVerified = false;
      reason = 'IMPLAUSIBLE_SCORE_RATE';
    } else if (!freshness.valid && freshness.reason === 'TTL_EXCEEDED') {
      status = 'EXPIRED';
      isVerified = false;
      reason = 'TTL_EXCEEDED';
    }

    return {
      gameId: resolvedGameId,
      targetScore,
      challenger,
      seed,
      durationMs,
      timestamp,
      nonce,
      inputDigestPrefix,
      signature: bytesToHex(providedMac),
      status,
      isVerified,
      reason,
      isBitPack: true,
      version
    };
  } catch (_) {
    return null;
  }
}

/**
 * Asynchronous Web Crypto verification path for BitPack v5 tokens.
 */
export async function verifyBitPackChallengeStatus(token, expectedGameId = null) {
  const decoded = decodeBitPackToken(token, expectedGameId);
  if (!decoded) {
    return { status: 'TAMPERED', isVerified: false, reason: 'MALFORMED_BITPACK_TOKEN' };
  }
  if (decoded.version !== BITPACK_VERSION_V5) {
    return decoded;
  }
  const bytes = base64UrlToBytes(token);
  const tagAt = bitPackTagOffset(bytes);
  if (!tagAt) {
    return { ...decoded, status: 'TAMPERED', isVerified: false, reason: 'INVALID_BITPACK_LENGTH' };
  }
  const expectedMac = await computeBitPackHmacAsync(bytes.subarray(0, tagAt), 'nexora-bitpack-v5');
  const providedMac = bytes.subarray(tagAt, tagAt + 16);
  if (!timingSafeEqualBuffers(providedMac, expectedMac)) {
    return { ...decoded, status: 'TAMPERED', isVerified: false, reason: 'SIGNATURE_MISMATCH' };
  }
  return decoded;
}

/**
 * Creates a compact BitPack V5 challenge URL with ?c= parameter.
 * Rejects invalid scores, missing/invalid gameIds, or future timestamps by returning the clean game URL.
 */
export function createBitPackChallengeUrl(gameId, score, challengerName, seed, durationMs = 0, timestamp = undefined, inputDigest = '') {
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : 'https://nexoraplay.pages.dev';
  const cleanGameId = registerSlugHash(gameId);
  if (!cleanGameId) return origin;
  try {
    const token = encodeBitPackToken(cleanGameId, score, challengerName, seed, durationMs, timestamp, inputDigest);
    return `${origin}/game/${encodeURIComponent(cleanGameId)}?c=${token}`;
  } catch (_) {
    return `${origin}/game/${encodeURIComponent(cleanGameId)}`;
  }
}

/**
 * Creates an HMAC-SHA256 signed JSON challenge URL with full Unicode, nonce, and optional POG trace digest.
 */
export async function createChallengeUrl(gameId, score, challengerName, seed, timestamp = undefined, durationMs = undefined, opts = {}) {
  try {
    const origin = typeof window !== 'undefined' && window.location ? window.location.origin : 'https://nexoraplay.pages.dev';
    const cleanGameId = registerSlugHash(gameId);
    if (!cleanGameId) return typeof window !== 'undefined' ? window.location.href : '';

    const scoreRes = validateScoreInput(score, Number.MAX_SAFE_INTEGER);
    if (!scoreRes.valid) {
      return `${origin}/game/${encodeURIComponent(cleanGameId)}`;
    }

    const effectiveTs = timestamp === undefined ? Date.now() : timestamp;
    const fresh = validateTimestampFreshness(effectiveTs);
    if (!fresh.valid && fresh.reason !== 'TTL_EXCEEDED') {
      return `${origin}/game/${encodeURIComponent(cleanGameId)}`;
    }

    let safeDur;
    if (durationMs !== undefined && durationMs !== null) {
      if (typeof durationMs === 'boolean' || typeof durationMs === 'object' || !Number.isFinite(Number(durationMs)) || Number(durationMs) < 0) {
        return `${origin}/game/${encodeURIComponent(cleanGameId)}`;
      }
      safeDur = Math.floor(Number(durationMs));
    }

    const safeName = sanitizeNickname(challengerName, 24, 'Arcade Rival');
    const safeSeed = sanitizeSeed(seed || `${cleanGameId}-${new Date().toISOString().slice(0, 10)}`, 64, `${cleanGameId}-daily`);
    const nonce = (opts && typeof opts.nonce === 'string' && opts.nonce.trim())
      ? stripDangerousControlChars(opts.nonce).trim().slice(0, 64)
      : generateChallengeNonce();
    const inputDigest = (opts && typeof opts.inputDigest === 'string' && /^[0-9a-fA-F]{32,64}$/.test(opts.inputDigest.trim()))
      ? opts.inputDigest.trim().toLowerCase()
      : '';
    const tickCount = (opts && Number.isInteger(Number(opts.tickCount)) && Number(opts.tickCount) >= 0)
      ? Number(opts.tickCount)
      : undefined;

    const signOpts = { nonce };
    if (inputDigest) signOpts.inputDigest = inputDigest;
    if (tickCount !== undefined) signOpts.tickCount = tickCount;

    const mac = await signChallenge(cleanGameId, scoreRes.value, safeName, safeSeed, fresh.timestamp, safeDur, signOpts);
    if (!mac || mac === 'unverified') {
      return `${origin}/game/${encodeURIComponent(cleanGameId)}`;
    }

    const payload = {
      v: 4,
      g: cleanGameId,
      s: scoreRes.value,
      n: safeName,
      d: safeSeed,
      ts: fresh.timestamp,
      nc: nonce,
      m: mac
    };
    if (safeDur !== undefined) payload.dur = safeDur;
    if (inputDigest) payload.idg = inputDigest;
    if (tickCount !== undefined) payload.tc = tickCount;

    const bytes = utf8ToBytes(JSON.stringify(payload));
    const token = bytesToBase64Url(bytes);
    return `${origin}/game/${encodeURIComponent(cleanGameId)}?challenge=${token}`;
  } catch (_) {
    return typeof window !== 'undefined' ? window.location.href : '';
  }
}

/**
 * Parses and strictly validates challenge data from URL search or hash parameters.
 */
export function parseChallengeFromUrl(expectedGameId = null) {
  try {
    if (typeof window === 'undefined' || !window.location) return null;
    let search = window.location.search;
    if (!search && window.location.hash && window.location.hash.includes('?')) {
      search = window.location.hash.slice(window.location.hash.indexOf('?'));
    }
    if (!search) return null;
    const params = new URLSearchParams(search);
    const bitPackParam = params.get('c');
    const jsonParam = params.get('challenge');
    const token = bitPackParam || jsonParam;
    if (!token || !BASE64URL_RE.test(token)) return null;

    if (bitPackParam) {
      return decodeBitPackToken(bitPackParam, expectedGameId);
    }

    const bytes = base64UrlToBytes(token);
    if (!bytes) return null;

    if (bytes.length === 32 || bitPackTagOffset(bytes)) {
      const bitPackObj = decodeBitPackToken(token, expectedGameId);
      if (bitPackObj) return bitPackObj;
    }

    let decoded;
    try {
      decoded = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch (_) {
      return null;
    }

    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) return null;

    const gameId = sanitizeGameId(decoded.g);
    if (!gameId) return null;
    if (expectedGameId && gameId !== sanitizeGameId(expectedGameId)) {
      return null;
    }

    const scoreRes = validateScoreInput(decoded.s, Number.MAX_SAFE_INTEGER);
    if (!scoreRes.valid) return null;

    const freshness = validateTimestampFreshness(decoded.ts);
    if (!freshness.valid && freshness.reason !== 'TTL_EXCEEDED') {
      return null;
    }

    let durationMs;
    if (decoded.dur !== undefined && decoded.dur !== null) {
      if (typeof decoded.dur === 'boolean' || typeof decoded.dur === 'object' || !Number.isFinite(Number(decoded.dur)) || Number(decoded.dur) < 0) {
        return null;
      }
      durationMs = Math.floor(Number(decoded.dur));
    }

    const challenger = sanitizeNickname(decoded.n, 24, 'Arcade Rival');
    const seed = sanitizeSeed(decoded.d, 64, '');
    const signature = typeof decoded.m === 'string' ? stripDangerousControlChars(decoded.m).trim().toLowerCase() : '';
    const nonce = typeof decoded.nc === 'string' ? stripDangerousControlChars(decoded.nc).trim().slice(0, 64) : '';
    const inputDigest = (typeof decoded.idg === 'string' && /^[0-9a-fA-F]{32,64}$/.test(decoded.idg.trim()))
      ? decoded.idg.trim().toLowerCase()
      : undefined;
    const tickCount = (decoded.tc !== undefined && decoded.tc !== null && Number.isInteger(Number(decoded.tc)) && Number(decoded.tc) >= 0)
      ? Number(decoded.tc)
      : undefined;

    return {
      gameId,
      targetScore: scoreRes.value,
      challenger,
      seed,
      signature,
      durationMs,
      nonce,
      inputDigest,
      tickCount,
      status: freshness.valid ? 'PENDING' : 'EXPIRED',
      isVerified: false,
      isBitPack: false,
      version: Number(decoded.v) || 4,
      timestamp: freshness.timestamp
    };
  } catch (_) {
    return null;
  }
}

export class ChallengeManager {
  static encodeBitPackToken = encodeBitPackToken;
  static decodeBitPackToken = decodeBitPackToken;
  static verifyBitPackChallengeStatus = verifyBitPackChallengeStatus;
  static createBitPackChallengeUrl = createBitPackChallengeUrl;
  static createChallengeUrl = createChallengeUrl;
  static parseChallengeFromUrl = parseChallengeFromUrl;
  static computeAttestationSeal = computeAttestationSeal;
  static hashGameSlug32 = hashGameSlug32;
  static hashSeed32 = hashSeed32;
  static GAME_ID_LOOKUP = GAME_ID_LOOKUP;
}
