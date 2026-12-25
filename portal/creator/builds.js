/**
 * Roads and traps that players built (/builds): asks the server for them and tells it what happened.
 * What this browser liked, reported and put up is remembered here; the server knows it by the device.
 */
import { request } from './gamesApi.js';
import { getDeviceId, getPlayerName } from './creatorIdentity.js';
import { BUILD_ID_RE } from '../../shared/builds.js';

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
export const getBuild = (id) => request(`/api/builds?id=${encodeURIComponent(id)}`);

export async function putUp(game, { plan, result, ghost }) {
  const res = await tell({ do: 'add', game, plan, result, ghost });
  if (res.ok && !res.twin) note('mine', res.id);
  return res;
}
export const finished = (id, { result, ghost }) => tell({ do: 'done', id, result, ghost });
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
export async function takeDown(id) {
  const res = await tell({ do: 'remove', id });
  if (res.ok) note('mine', id, false);
  return res;
}
