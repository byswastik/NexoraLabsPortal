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
  WEBGL_CONTEXT_LOST: 'NEXORA_WEBGL_CONTEXT_LOST',
  WEBGL_CONTEXT_RESTORED: 'NEXORA_WEBGL_CONTEXT_RESTORED',
  GPU_CONTEXT_LOST: 'NEXORA_GPU_CONTEXT_LOST',
  GPU_CONTEXT_RESTORED: 'NEXORA_GPU_CONTEXT_RESTORED',
  CANVAS2D_CONTEXT_LOST: 'NEXORA_CANVAS2D_CONTEXT_LOST',
  CANVAS2D_CONTEXT_RESTORED: 'NEXORA_CANVAS2D_CONTEXT_RESTORED',
  PERF_METRICS: 'NEXORA_PERF_METRICS',
  HEARTBEAT_PING: 'NEXORA_HEARTBEAT_PING'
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
  DESTROY_GAME: 'NEXORA_DESTROY_GAME',
  STATE_LOADED: 'NEXORA_STATE_LOADED',
  LOAD_STATE: 'NEXORA_LOAD_STATE',
  SAVE_STATE_ACK: 'NEXORA_SAVE_STATE_ACK',
  SAVE_STATE_ERROR: 'NEXORA_SAVE_STATE_ERROR',
  STORAGE_ERROR: 'NEXORA_STORAGE_ERROR',
  GAMEPAD_INPUT: 'NEXORA_GAMEPAD_INPUT',
  REQUEST_PERF_METRICS: 'NEXORA_REQUEST_PERF_METRICS',
  HEARTBEAT_ACK: 'NEXORA_HEARTBEAT_ACK'
};

/**
 * Formats a standardized protocol message envelope
 * @param {string} type Protocol message type constant
 * @param {Object} payload Message payload body
 * @param {string} [nonce] Optional session security nonce
 * @returns {Object} Standardized envelope
 */
export function createProtocolMessage(type, payload = {}, nonce = undefined) {
  const env = {
    version: PROTOCOL_VERSION,
    type,
    payload,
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
    createProtocolMessage
  };
}
