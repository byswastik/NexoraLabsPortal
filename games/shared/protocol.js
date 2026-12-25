/**
 * Nexora Platform - Unified Game SDK postMessage Protocol (P1-13)
 * Authoritative constants and message factory for portal <-> sandboxed game communication.
 */

export const PROTOCOL_VERSION = '2.0.0';

/**
 * Messages sent from the Sandboxed Game to the Parent Portal
 */
export const GAME_TO_PORTAL = {
  SDK_READY: 'NEXORA_SDK_READY',
  GAME_READY: 'NEXORA_GAME_READY',
  GAMEPLAY_START: 'NEXORA_GAMEPLAY_START',
  GAMEPLAY_STOP: 'NEXORA_GAMEPLAY_STOP',
  SUBMIT_SCORE: 'NEXORA_SUBMIT_SCORE',
  HIGHSCORE: 'NEXORA_HIGHSCORE',
  GAME_XP: 'NEXORA_GAME_XP',
  LEVEL_COMPLETE: 'NEXORA_LEVEL_COMPLETE',
  STARS: 'NEXORA_STARS',
  GAME_OVER: 'NEXORA_GAME_OVER',
  SCREENSHOT_CAPTURED: 'NEXORA_SCREENSHOT_CAPTURED',
  SCREENSHOT_DATA: 'NEXORA_SCREENSHOT_DATA',
  SAVE_STATE: 'NEXORA_SAVE_STATE',
  LOAD_STATE: 'NEXORA_LOAD_STATE',
  COMMERCIAL_BREAK: 'NEXORA_COMMERCIAL_BREAK',
  REWARDED_BREAK: 'NEXORA_REWARDED_BREAK',
  PORTAL_SHORTCUT: 'NEXORA_PORTAL_SHORTCUT',
  ESCAPE_GAME_FOCUS: 'NEXORA_ESCAPE_GAME_FOCUS',
  ACK_DESTROY: 'NEXORA_ACK_DESTROY',
  CRASH_REPORT: 'NEXORA_CRASH_REPORT',
  SEED_SYNCHRONIZED: 'NEXORA_SEED_SYNCHRONIZED',
  CANVAS_INTERACTION: 'NEXORA_CANVAS_INTERACTION',
  TRIGGER_HAPTIC: 'NEXORA_TRIGGER_HAPTIC',
  BFCACHE_RESUMED: 'NEXORA_BFCACHE_RESUMED',
  WEBGL_CONTEXT_LOST: 'NEXORA_WEBGL_CONTEXT_LOST',
  WEBGL_CONTEXT_RESTORED: 'NEXORA_WEBGL_CONTEXT_RESTORED',
  GPU_CONTEXT_LOST: 'NEXORA_GPU_CONTEXT_LOST',
  GPU_CONTEXT_RESTORED: 'NEXORA_GPU_CONTEXT_RESTORED',
  CANVAS2D_CONTEXT_LOST: 'NEXORA_CANVAS2D_CONTEXT_LOST',
  CANVAS2D_CONTEXT_RESTORED: 'NEXORA_CANVAS2D_CONTEXT_RESTORED',
  PERF_METRICS: 'NEXORA_PERF_METRICS',
  HEARTBEAT_PING: 'NEXORA_HEARTBEAT_PING',
  SHARE_GAME_URL: 'NEXORA_SHARE_GAME_URL',
  BUILD: 'NEXORA_BUILD',
  LIVE: 'NEXORA_LIVE'
};

/**
 * Messages sent from the Parent Portal to the Sandboxed Game
 */
export const PORTAL_TO_GAME = {
  PAUSE_GAME: 'NEXORA_PAUSE_GAME',
  RESUME_GAME: 'NEXORA_RESUME_GAME',
  SET_MUTE: 'NEXORA_SET_MUTE',
  MUTE_AUDIO: 'NEXORA_MUTE_AUDIO',
  MUTE_TOGGLE: 'NEXORA_SDK_MUTE_TOGGLE',
  RESTART_GAME: 'NEXORA_RESTART_GAME',
  REQUEST_SCREENSHOT: 'NEXORA_REQUEST_SCREENSHOT',
  CHALLENGE_INIT: 'NEXORA_CHALLENGE_INIT',
  CHALLENGE_DATA: 'NEXORA_CHALLENGE_DATA',
  DESTROY_GAME: 'NEXORA_DESTROY_GAME',
  STATE_LOADED: 'NEXORA_STATE_LOADED',
  LOAD_STATE: 'NEXORA_LOAD_STATE',
  LOAD_STATE_RESPONSE: 'NEXORA_LOAD_STATE_RESPONSE',
  SAVE_STATE_ACK: 'NEXORA_SAVE_STATE_ACK',
  SAVE_ACK: 'NEXORA_SAVE_ACK',
  SAVE_STATE_ERROR: 'NEXORA_SAVE_STATE_ERROR',
  STORAGE_ERROR: 'NEXORA_STORAGE_ERROR',
  GAMEPAD_INPUT: 'NEXORA_GAMEPAD_INPUT',
  SYNTHETIC_KEY: 'NEXORA_SYNTHETIC_KEY',
  REQUEST_PERF_METRICS: 'NEXORA_REQUEST_PERF_METRICS',
  HEARTBEAT_ACK: 'NEXORA_HEARTBEAT_ACK',
  SHARE_GAME_URL_RESULT: 'NEXORA_SHARE_GAME_URL_RESULT',
  BUILD_RESULT: 'NEXORA_BUILD_RESULT',
  LIVE: 'NEXORA_LIVE'
};

/**
 * Computes a deterministic 4-char Base36 UTC Daily Challenge seed (`[0-9a-z]{4}`)
 * compatible with BitPack-56 `?c=` URLs (`activeSeed.length === 4`).
 * @param {string} [gameId='nexora'] Game identifier slug
 * @param {Date|string|number} [dateInput] Optional UTC date override
 * @returns {string} 4-character alphanumeric daily seed
 */
export function computeDailySeed4(gameId = 'nexora', dateInput = undefined) {
  const d = dateInput instanceof Date ? dateInput : (dateInput !== undefined ? new Date(dateInput) : new Date());
  const ymd = !isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
  const cleanId = String(gameId || 'nexora').trim().toLowerCase() || 'nexora';
  const input = `${cleanId}:${ymd}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return ((h >>> 0) % 1679616).toString(36).padStart(4, '0');
}

/**
 * Normalizes and validates share query parameters (`t`, `g`, `p`, `seed`) <= 1800 chars.
 * @param {string|Object} queryOrParams Query string or parameter map
 * @returns {string} Validated query string starting with `?` or empty string
 */
export function normalizeShareQuery(queryOrParams) {
  let raw = '';
  if (queryOrParams && typeof queryOrParams === 'object') {
    const parts = [];
    for (const key of ['t', 'g', 'p', 'seed']) {
      const val = queryOrParams[key];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        parts.push(`${key}=${encodeURIComponent(String(val).trim())}`);
      }
    }
    raw = parts.length > 0 ? `?${parts.join('&')}` : '';
  } else {
    raw = String(queryOrParams || '').trim();
    if (raw && !raw.startsWith('?')) raw = `?${raw}`;
  }
  if (!raw || raw.length > 1800) return '';
  if (!/^\?(?:(?:t|g|p|seed)=[A-Za-z0-9._%-]+)(?:&(?:t|g|p|seed)=[A-Za-z0-9._%-]+)*$/.test(raw)) {
    return '';
  }
  return raw;
}

/**
 * Formats a standardized protocol message envelope
 * @param {string} type Protocol message type constant
 * @param {Object} payload Message payload body
 * @param {string} [nonce] Optional session security nonce
 * @returns {Object} Standardized envelope
 */
export function createProtocolMessage(type, payload = {}, nonce = undefined) {
  const cleanPayload = (payload && typeof payload === 'object' && !Array.isArray(payload)) ? payload : {};
  const env = {
    version: PROTOCOL_VERSION,
    type,
    payload: cleanPayload,
    timestamp: Date.now()
  };
  if (nonce) env.nonce = nonce;
  return env;
}

// CommonJS export fallback for Node test environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PROTOCOL_VERSION,
    GAME_TO_PORTAL,
    PORTAL_TO_GAME,
    createProtocolMessage,
    computeDailySeed4,
    normalizeShareQuery
  };
}
