/**
 * The player's progress as one thing: what a reset clears, and what a backup file carries to
 * another browser. Progress is every value the games and the portal earned for the player.
 * What belongs to the browser, or to the games a person made, is not progress and stays put.
 */

import { StorageVault } from './storageEngine.js';

/** Settings, consent, likes, saved lists, and above all the key that lets a maker edit their games. */
const NOT_PROGRESS = [
  'nexora_creator_', 'nexora_maker_', 'nexora_device_id', 'nexora_admin_token', 'nexora_gold_supporter_key',
  'nexora_consent', 'nexora_locale', 'nexora_theme', 'nexora_ui_sound', 'nexora_ambient_on', 'nexora_game_muted', 'nexora_sharpness',
  'nexora_favorites', 'nexora_following_', 'nexora_crew_', 'nexora_saved_ugc', 'nexora_played_ugc', 'nexora_liked_games', 'nexora_reported_games',
  'nexora_telemetry', 'nexora_pwa_', 'nexora_ios_sheet_shown', 'nexora_session_', 'nexora_cached_', 'nexora_offline_', 'nexora_client_salt', 'nexora_dev_ledger'
];
/** Proof that a score was made in this very browser: worthless in another one, so a backup leaves it out. */
const TIED_TO_BROWSER = /^nexora_score(?:seal|trace|ts|dur|ticks)_/;

const FORMAT = 'nexoraplay-progress-1';
const MAX_BYTES = 6 * 1024 * 1024;

export function isProgressKey(key) {
  return typeof key === 'string' && key.startsWith('nexora_') && !NOT_PROGRESS.some((p) => key.startsWith(p));
}

function progressKeys() {
  const keys = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (isProgressKey(key)) keys.push(key);
  }
  return keys;
}

/** Clears XP, badges, quests, best scores and every game's saved state, in both places they live. */
export async function clearProgress() {
  try { progressKeys().forEach((key) => localStorage.removeItem(key)); } catch (_) { /* storage is closed */ }
  await StorageVault.clearGameSaves();
}

export async function buildProgressBackup() {
  const values = {};
  for (const key of progressKeys()) if (!TIED_TO_BROWSER.test(key)) values[key] = localStorage.getItem(key);
  const saves = await StorageVault.allGameSaves();
  return JSON.stringify({ format: FORMAT, savedAt: new Date().toISOString(), values, saves });
}

/** Reads a backup file without touching anything. Returns null when it is not one of ours. */
export function readProgressBackup(text) {
  if (typeof text !== 'string' || !text || text.length > MAX_BYTES) return null;
  let data;
  try { data = JSON.parse(text); } catch (_) { return null; }
  if (!data || data.format !== FORMAT || !data.values || typeof data.values !== 'object' || Array.isArray(data.values)) return null;
  const values = Object.entries(data.values).filter(([k, v]) => isProgressKey(k) && k.length < 120 && typeof v === 'string');
  const saves = (Array.isArray(data.saves) ? data.saves : []).filter((s) => s && /^[a-z0-9-]{1,64}$/.test(String(s.gameId)) && s.payload && typeof s.payload === 'object');
  const at = new Date(String(data.savedAt || ''));
  return { values, saves, savedAt: Number.isNaN(at.getTime()) ? null : at };
}

/** Puts a backup in place of the progress held here. */
export async function restoreProgress(backup) {
  await clearProgress();
  for (const [key, value] of backup.values) {
    try { localStorage.setItem(key, value); } catch (_) { /* full: the big game saves below still fit elsewhere */ }
  }
  for (const save of backup.saves) await StorageVault.set('game_saves', save.gameId, save.payload);
}
