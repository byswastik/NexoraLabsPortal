/**
 * Creator identity for publishing games without accounts.
 *
 * The browser keeps one random secret "creator key" in localStorage. The server only ever stores a
 * hash of it, so the key is the only proof of ownership: whoever holds it can edit or delete the
 * games published with it. That is why this module also offers a small backup file and a restore.
 */

import { StorageVault } from '../utils/storageEngine.js';
import { cutLine } from '../../shared/plain-line.js';

export const CREATOR_KEY_STORAGE = 'nexora_creator_key_v1';
export const CREATOR_NAME_STORAGE = 'nexora_creator_name_v1';
export const CREATOR_ID_STORAGE = 'nexora_creator_id_v1';
export const CREATOR_KEY_RE = /^[A-Za-z0-9_-]{32,64}$/;
export const CREATOR_ID_RE = /^[A-Za-z0-9_-]{12}$/;
const BACKUP_TYPE = 'nexora-creator-key';

function readLocal(key) {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch (_) {
    return null;
  }
}

function writeLocal(key, value) {
  try {
    if (typeof localStorage === 'undefined') return false;
    if (value === null || value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, String(value));
    return true;
  } catch (_) {
    return false;
  }
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function generateCreatorKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

/** The stored key, or null when this browser has never published. */
export function peekCreatorKey() {
  const key = readLocal(CREATOR_KEY_STORAGE);
  return key && CREATOR_KEY_RE.test(key) ? key : null;
}

/** The stored key, made on first use. */
export function getOrCreateCreatorKey() {
  const existing = peekCreatorKey();
  if (existing) return existing;
  const fresh = generateCreatorKey();
  writeLocal(CREATOR_KEY_STORAGE, fresh);
  return fresh;
}

export function getCreatorName() {
  return String(readLocal(CREATOR_NAME_STORAGE) || '').slice(0, 40);
}

export function setCreatorName(name) {
  const clean = cutLine(String(name || '').replace(/\s+/g, ' ').trim(), 40);
  writeLocal(CREATOR_NAME_STORAGE, clean || null);
  return clean;
}

export function getCreatorId() {
  const id = readLocal(CREATOR_ID_STORAGE);
  return id && CREATOR_ID_RE.test(id) ? id : null;
}

export function rememberCreatorId(id) {
  if (typeof id === 'string' && CREATOR_ID_RE.test(id)) writeLocal(CREATOR_ID_STORAGE, id);
}

/** Name shown on score boards: the player's profile name, then the creator name, then "Player". */
export function getPlayerName() {
  try {
    const profile = JSON.parse(readLocal('nexora_user_profile') || '{}');
    const name = profile && typeof profile.username === 'string' ? profile.username.trim() : '';
    if (name) return name.slice(0, 24);
  } catch (_) {}
  return (getCreatorName() || 'Player').slice(0, 24);
}

export function setPlayerName(name) {
  const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  let profile = {};
  try {
    profile = JSON.parse(readLocal('nexora_user_profile') || '{}') || {};
  } catch (_) {
    profile = {};
  }
  if (typeof profile !== 'object' || Array.isArray(profile)) profile = {};
  profile.username = clean;
  writeLocal('nexora_user_profile', JSON.stringify(profile));
  return clean;
}

export async function getDeviceId() {
  try {
    return await StorageVault.getOrCreateDeviceId();
  } catch (_) {
    return '';
  }
}

/** JSON text for the key backup file. */
export function buildKeyBackup() {
  const key = peekCreatorKey();
  if (!key) return null;
  return JSON.stringify({
    type: BACKUP_TYPE,
    version: 1,
    key,
    name: getCreatorName(),
    creatorId: getCreatorId(),
    savedAt: new Date().toISOString(),
    note: 'Anyone with this file can edit or delete your NexoraPlay games. Keep it private.'
  }, null, 2);
}

/**
 * Restores a key from backup text. Returns { ok, key } or { ok:false, error }.
 * Replaces the current key, so callers confirm first when one already exists.
 */
export function restoreKeyBackup(text) {
  let data;
  try {
    data = JSON.parse(String(text || ''));
  } catch (_) {
    return { ok: false, error: 'That file is not a NexoraPlay key backup.' };
  }
  if (!data || data.type !== BACKUP_TYPE || !CREATOR_KEY_RE.test(String(data.key || ''))) {
    return { ok: false, error: 'That file is not a NexoraPlay key backup.' };
  }
  writeLocal(CREATOR_KEY_STORAGE, data.key);
  writeLocal(CREATOR_ID_STORAGE, null);
  if (typeof data.name === 'string' && data.name.trim()) setCreatorName(data.name);
  if (typeof data.creatorId === 'string') rememberCreatorId(data.creatorId);
  markKeyKept(); // the copy is in their hands
  return { ok: true, key: data.key };
}

/* Small per-browser memory of likes and reports so buttons show their state. */
const LIKED_STORAGE = 'nexora_liked_games_v1';
const REPORTED_STORAGE = 'nexora_reported_games_v1';

function readIdSet(key) {
  try {
    const arr = JSON.parse(readLocal(key) || '[]');
    return new Set(Array.isArray(arr) ? arr.filter(x => typeof x === 'string').slice(-500) : []);
  } catch (_) {
    return new Set();
  }
}

function addToIdSet(key, id) {
  const set = readIdSet(key);
  set.add(id);
  writeLocal(key, JSON.stringify(Array.from(set).slice(-500)));
}

export const hasLiked = (id) => readIdSet(LIKED_STORAGE).has(id);
export const markLiked = (id) => addToIdSet(LIKED_STORAGE, id);
export const hasReported = (id) => readIdSet(REPORTED_STORAGE).has(id);
export const markReported = (id) => addToIdSet(REPORTED_STORAGE, id);

const KEPT = 'nexora_creator_key_kept';

/** Has this maker saved a copy of the key, or said that they know about it? */
export function keyIsKept() {
  try { return localStorage.getItem(KEPT) === '1'; } catch (_) { return true; }
}

export function markKeyKept() {
  try { localStorage.setItem(KEPT, '1'); } catch (_) { /* asked again next time */ }
}
