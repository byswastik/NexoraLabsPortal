/**
 * The crew a player is in: friends with their own table for today's game. The browser keeps the code from
 * the invite link; the server keeps the names. One crew at a time, so there is one answer to "how do I stand?".
 */

import { request } from './gamesApi.js';
import { i18n } from '../utils/i18n.js';
import { getDeviceId, getPlayerName } from './creatorIdentity.js';

const KEY = 'nexora_crew_v1';
const CODE = /^[A-Za-z0-9_-]{10}$/;
const FRESH_MS = 60_000;
let had = null; // the last answer, for a player who goes into a game and comes back

/** { code, name } or null. */
export function myCrew() {
  try {
    const crew = JSON.parse(localStorage.getItem(KEY) || 'null');
    return crew && CODE.test(crew.code) ? crew : null;
  } catch (_) { return null; }
}

function keep(crew) {
  try {
    if (crew) localStorage.setItem(KEY, JSON.stringify({ code: crew.code, name: String(crew.name || '').slice(0, 24) }));
    else localStorage.removeItem(KEY);
  } catch (_) { /* storage full or blocked: the crew lasts as long as the page */ }
  window.dispatchEvent(new CustomEvent('nexora:crew'));
}

async function ask(what, code) {
  const deviceId = await getDeviceId();
  return request('/api/crew', { method: 'POST', body: { do: what, ...(code ? { crew: code } : {}), deviceId, playerName: getPlayerName() } });
}

export const isCrewCode = (code) => CODE.test(String(code || ''));

/** Who is behind an invite link: its name and size, before anything is joined. */
export const lookAtCrew = (code) => ask('see', code);

export async function makeCrew() {
  const res = await ask('make');
  if (res.ok) { had = { at: Date.now(), res }; keep(res.crew); }
  return res;
}

export async function joinCrew(code) {
  const old = myCrew();
  const res = await ask('join', code);
  if (!res.ok) return res;
  if (old && old.code !== code) ask('leave', old.code);
  had = { at: Date.now(), res };
  keep(res.crew);
  return res;
}

export async function leaveCrew() {
  const crew = myCrew();
  if (!crew) return { ok: true };
  const res = await ask('leave', crew.code);
  if (res.ok) { had = null; keep(null); }
  return res;
}

/** The tables of the player's own crew. A crew that let them go, or is gone, is forgotten here too. */
export async function readCrew({ fresh = false } = {}) {
  const crew = myCrew();
  if (!crew) return null;
  if (!fresh && had && had.res.crew.code === crew.code && Date.now() - had.at < FRESH_MS) return had.res;
  const res = await ask('see', crew.code);
  if (res.ok && res.member) had = { at: Date.now(), res };
  else if (res.status === 404 || (res.ok && !res.member)) { had = null; keep(null); return null; }
  return res;
}

/** Who won the crew's last week. */
export const lastWeekLine = (last) => i18n.t(last.you ? 'crew.last_you' : 'crew.last', { name: `\u2068${last.name}\u2069`, points: last.points });

/** The invite, in the sender's language: a chat shows who is asking (functions/crew). */
export function crewLink(code) {
  const lang = i18n.getLocale();
  return `${window.location.origin}${lang === 'en' ? '' : `/${lang}`}/crew/${encodeURIComponent(code)}`;
}
