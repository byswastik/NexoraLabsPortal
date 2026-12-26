/**
 * Roads and traps that players built (/builds): asks the server for them and tells it what happened.
 * What this browser liked, reported and put up is remembered here; the server knows it by the device.
 */
import { request } from './gamesApi.js';
import { getDeviceId, getPlayerName } from './creatorIdentity.js';
import { holdRecord, letRecordGo } from './heldRecords.js';
import { BUILD_ID_RE, BUILD_KINDS } from '../../shared/builds.js';

const KEY = 'nexora_builds_v1';
const KEEP = 300;

function memory() {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { liked: [], flagged: [], mine: [], ...(m && typeof m === 'object' ? m : {}) };
  } catch (_) { return { liked: [], flagged: [], mine: [] }; }
}
function note(list, id, on = true) {
  const m = memory();
  m[list] = [...(Array.isArray(m[list]) ? m[list] : []).filter((x) => x !== id), ...(on ? [id] : [])].slice(-KEEP);
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (_) { /* storage full or blocked: the server still knows */ }
}
const has = (list, id) => { const l = memory()[list]; return Array.isArray(l) && l.includes(id); };
export const likedBuild = (id) => has('liked', id);
export const flaggedBuild = (id) => has('flagged', id);
export const myBuild = (id) => has('mine', id);
export const isBuildId = (id) => BUILD_ID_RE.test(String(id || ''));

async function tell(body) {
  return request('/api/builds', { method: 'POST', body: { ...body, deviceId: await getDeviceId(), playerName: getPlayerName() } });
}

export const listBuilds = (game, sort, page = 0) => request(`/api/builds?game=${encodeURIComponent(game)}&sort=${sort}&page=${page}`);
/** The newest of each kind, for the home page. */
export const newestBuilds = () => request('/api/builds?newest=1');
export const getBuild = (id) => request(`/api/builds?id=${encodeURIComponent(id)}`);

export async function putUp(game, { plan, result, ghost }) {
  const res = await tell({ do: 'add', game, plan, result, ghost });
  if (res.ok && !res.twin) {
    note('mine', res.id);
    const hidden = BUILD_KINDS[game]?.kind === 'word'; // nobody holds a record on a word that nobody has found
    if (!hidden) holdRecord(res.id, result);
    const m = memory(); // its news counts from its first moment
    m.seen = { ...(m.seen || {}), [res.id]: [hidden ? 0 : 1, 0, getPlayerName()] };
    try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (_) {}
  }
  return res;
}
/** `keep`: whether a record is one to defend. A hidden word is found once, so there is nothing to win back. */
export async function finished(id, { result, ghost, keep = true }) {
  const res = await tell({ do: 'done', id, result, ghost });
  if (res.ok) note('done', id);
  if (res.record && keep) holdRecord(id, result);
  return res;
}
export const beatenBuild = (id) => has('done', id);
/** The next build after this one: the best liked that this browser has neither beaten, nor opened, nor built. */
export async function nextBuild(game, id) {
  note('met', id);
  const all = [];
  for (let page = 0; page < 4; page += 1) {
    const res = await listBuilds(game, 'liked', page);
    if (!res.ok) break;
    all.push(...res.builds);
    const fresh = res.builds.find((b) => b.id !== id && !myBuild(b.id) && !has('done', b.id) && !has('met', b.id));
    if (fresh) return fresh;
    if (!res.more) break;
  }
  // Every one was seen: round again from here, first those still to be beaten
  const at = all.findIndex((b) => b.id === id), round = [...all.slice(at + 1), ...all.slice(0, Math.max(0, at))];
  return round.find((b) => !myBuild(b.id) && !has('done', b.id)) || round[0] || null;
}
export async function likeBuild(id, on) {
  const res = await tell({ do: on ? 'like' : 'unlike', id });
  if (res.ok) note('liked', id, on);
  return res;
}
export async function flagBuild(id) {
  const res = await tell({ do: 'flag', id });
  if (res.ok) note('flagged', id);
  return res;
}
/** What this browser has put up, with what happened to each since the last look: `news` holds the differences. */
export const hasOwnBuilds = () => { const { mine } = memory(); return Array.isArray(mine) && mine.length > 0; };
export async function myBuilds() {
  const res = await tell({ do: 'mine' });
  if (!res.ok) return res;
  const m = memory(), seen = m.seen && typeof m.seen === 'object' ? m.seen : {};
  for (const b of res.builds) {
    const was = seen[b.id];
    b.news = was ? { finished: Math.max(0, b.finished - was[0]), likes: Math.max(0, b.likes - was[1]), record: b.bestBy !== was[2] && b.bestBy !== b.by ? b.bestBy : '' } : {};
  }
  m.seen = Object.fromEntries(res.builds.map((b) => [b.id, [b.finished, b.likes, b.bestBy]]));
  m.mine = res.builds.map((b) => b.id);
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (_) { /* told again next time */ }
  return res;
}
export async function takeDown(id) {
  const res = await tell({ do: 'remove', id });
  if (res.ok) letRecordGo(id);
  if (res.ok) note('mine', id, false);
  return res;
}
