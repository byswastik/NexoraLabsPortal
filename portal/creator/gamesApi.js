/**
 * Browser client for creator games (`/api/games`, `/api/creators`, `/api/admin`).
 *
 * Game files travel compressed: the browser deflates the HTML (NXZ1 = "NXZ1" magic + raw deflate),
 * the server inflates it with a size cap, validates it and stores the same bytes. Downloads come
 * back compressed and are inflated here, so a 400 KB game costs about 100 KB on the wire.
 *
 * Every call resolves to { ok:true, ...data } or { ok:false, status, error } and never throws.
 */

import { speaksLive } from '../components/liveGames.js';
import { friendlyError, friendlyStatusError } from '../utils/friendlyErrors.js';
import { i18n } from '../utils/i18n.js';
import { turnTime } from '../utils/todayGame.js';
import { packDeflate, unpackDeflate } from '../utils/deflate.js';
import { getOrCreateCreatorKey, peekCreatorKey, rememberCreatorId, getDeviceId } from './creatorIdentity.js';

export const GAME_TOOLS = Object.freeze([
  { id: 'claude', label: 'Claude' },
  { id: 'chatgpt', label: 'ChatGPT' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'antigravity', label: 'Antigravity' },
  { id: 'grok', label: 'Grok' },
  { id: 'copilot', label: 'Copilot' },
  { id: 'lovable', label: 'Lovable' },
  { id: 'bolt', label: 'Bolt' },
  { id: 'v0', label: 'v0' },
  { id: 'replit', label: 'Replit' },
  { id: 'base44', label: 'Base44' },
  { id: 'rork', label: 'Rork' },
  { id: 'manus', label: 'Manus' },
  { id: 'deepseek', label: 'DeepSeek' },
  { id: 'kimi', label: 'Kimi' },
  { id: 'qwen', label: 'Qwen' },
  { id: 'websim', label: 'Websim' },
  { id: 'other', label: 'Another tool' }
]);

export const MAX_GAME_HTML_BYTES = 512 * 1024;
const MAGIC = [0x4e, 0x58, 0x5a, 0x31];

export function toolLabel(id) {
  return (GAME_TOOLS.find(t => t.id === id) || GAME_TOOLS[GAME_TOOLS.length - 1]).label;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function compressHtml(html) {
  const utf8 = new TextEncoder().encode(String(html || ''));
  const body = await packDeflate(utf8);
  const out = new Uint8Array(4 + body.byteLength);
  out.set(MAGIC, 0);
  out.set(body, 4);
  return { payload: bytesToBase64Url(out), rawBytes: utf8.byteLength, packedBytes: out.byteLength };
}

export async function decompressPayload(buffer, maxBytes = MAX_GAME_HTML_BYTES) {
  let bytes = new Uint8Array(buffer);
  if (bytes.byteLength > 4 && MAGIC.every((b, i) => bytes[i] === b)) bytes = bytes.subarray(4);
  return new TextDecoder('utf-8').decode(await unpackDeflate(bytes, maxBytes));
}

/** Phones drop a request without a word when they change networks: silent this long, it is asked anew. */
const SILENT_MS = 10_000;

/**
 * Reads something from the server. An answer that never begins, or stops halfway, is given up and asked
 * for once more; a slow one that keeps coming may take as long as it needs.
 * @returns {Promise<{ res: Response, bytes: Uint8Array }>}
 */
export async function readSurely(path, { headers, silentMs = SILENT_MS } = {}) {
  for (let again = false; ; again = true) {
    const stop = new AbortController();
    let timer;
    const heard = () => {
      clearTimeout(timer);
      timer = setTimeout(() => stop.abort(), silentMs);
    };
    try {
      heard();
      const res = await fetch(path, { headers, signal: stop.signal });
      heard();
      const chunks = [];
      const reader = res.body?.getReader?.();
      if (!reader) return { res, bytes: new Uint8Array(await res.arrayBuffer()) };
      for (let step = await reader.read(); !step.done; step = await reader.read()) {
        chunks.push(step.value);
        heard();
      }
      const bytes = new Uint8Array(chunks.reduce((n, c) => n + c.byteLength, 0));
      chunks.reduce((at, c) => (bytes.set(c, at), at + c.byteLength), 0);
      return { res, bytes };
    } catch (err) {
      if (again || !stop.signal.aborted) throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Lists the gallery gave a moment ago. Going from the home page into a game and back asks for the same
 * ones again, and the free plan counts every question. Whatever this player changes clears them.
 */
const lists = new Map();
const LIST_FRESH_MS = 90_000;

function askForList(path) {
  const had = lists.get(path);
  if (had && Date.now() - had.at < LIST_FRESH_MS) return had.answer;
  const answer = request(path).then((res) => {
    if (!res.ok) lists.delete(path);
    return res;
  });
  if (lists.size > 40) lists.clear();
  lists.set(path, { at: Date.now(), answer });
  return answer;
}

/**
 * For a small question that the server answers the same however often it is asked: when no answer has come
 * after four seconds the question goes out once more beside the first, and whichever is answered first counts.
 */
function fetchTwice(path, options) {
  return new Promise((resolve, reject) => {
    let open = 1;
    const ask = () => fetch(path, options).then((res) => { clearTimeout(timer); resolve(res); }, (err) => { open -= 1; if (!open) { clearTimeout(timer); reject(err); } });
    const timer = setTimeout(() => { open += 1; ask(); }, 4000);
    ask();
  });
}

export async function request(path, { method = 'GET', body, keepalive = false, headers = {}, twice = false } = {}) {
  if (method !== 'GET' && !/\/play$|^\/api\/crew/.test(path)) lists.clear();
  try {
    const read = method === 'GET' ? await readSurely(path, { headers }) : null;
    const res = read?.res || await (twice ? fetchTwice : fetch)(path, {
      method,
      keepalive,
      // Long enough for a big game on a slow line; after that the player may try again
      signal: AbortSignal.timeout?.(120_000),
      headers: body !== undefined ? { 'Content-Type': 'application/json', ...headers } : headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    let data = null;
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      data = await (read ? new Response(read.bytes) : res).json().catch(() => null);
    }
    // Our server always answers in JSON. A page instead means that it did not run at all: the free plan's
    // questions for today are used up, and only files are handed out until midnight UTC.
    if (!data && !ct.includes('json') && (res.ok || res.status === 404)) return { ok: false, status: 503, error: i18n.t('errs.busy', { time: turnTime(i18n.getLocale()) }) };
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: (data && typeof data.error === 'string' && data.error) ? friendlyError(data.error) : friendlyStatusError(res.status)
      };
    }
    // Half an answer is none: a list without its list would leave the page standing empty
    const list = path.startsWith('/api/games?') ? 'games' : path === '/api/games/tools' ? 'tools' : '';
    if ((method === 'GET' && !data) || (list && !Array.isArray(data[list]))) return { ok: false, status: 502, error: friendlyStatusError(502) };
    return { ok: true, status: res.status, ...(data || {}) };
  } catch (_) {
    return { ok: false, status: 0, error: friendlyError('', globalThis.navigator?.onLine === false ? 'offline' : 'no_answer') };
  }
}


const enc = encodeURIComponent;

/* ---------------------------------------------------------------- reading */

export function listGames({ sort = 'new', tool = '', page = 1, q: search = '', prompts = false, picked = false, remixable = false, live = false, makers = [] } = {}) {
  const q = new URLSearchParams();
  q.set('sort', sort === 'popular' ? 'popular' : 'new');
  if (tool) q.set('tool', tool);
  if (search) q.set('q', String(search).slice(0, 48));
  if (prompts) q.set('prompts', '1');
  if (picked) q.set('picked', '1');
  if (remixable) q.set('remix', '1');
  if (live) q.set('live', '1');
  if (makers.length) q.set('makers', makers.join(','));
  // The server counts pages from 0
  if (page > 1) q.set('page', String(page - 1));
  return askForList(`/api/games?${q.toString()}`);
}

/** The AI tools, most played first, each with its counts and its most played game. */
export function listTools() {
  return askForList('/api/games/tools');
}

/** Gallery games entered into one weekly theme, most liked first. */
export function listJamEntries(jamId, page = 1) {
  return request(`/api/games?jam=${enc(jamId)}${page > 1 ? `&page=${page - 1}` : ''}`);
}

let brought = null;
/** What a game's page brought along for this one game, see functions/g/[[id]].js; good for the first look only. */
function broughtAlong(id, what) {
  const tag = globalThis.document?.getElementById?.('nexora-early');
  if (tag) {
    tag.remove();
    try {
      const { game, board } = JSON.parse(tag.textContent);
      brought = { id: game.id, at: Date.now(), game: { ok: true, game }, board };
    } catch (_) {
      brought = null;
    }
  }
  if (brought?.id !== id || Date.now() - brought.at > 30_000 || !brought[what]) return null;
  const answer = { status: 200, ...brought[what] };
  brought[what] = null;
  return answer;
}

export async function getGame(id) {
  const here = broughtAlong(id, 'game');
  if (here) return here;
  return request(`/api/games/${enc(id)}`);
}

/** Downloads and unpacks the game file. Resolves to { ok, html } or { ok:false, error }. */
export async function getGameHtml(id, build) {
  try {
    const { res, bytes } = await readSurely(`/api/games/${enc(id)}/payload${build ? `?b=${enc(build)}` : ''}`);
    if (!res.ok) return { ok: false, status: res.status, error: friendlyStatusError(res.status) };
    const html = await decompressPayload(bytes);
    return { ok: true, html };
  } catch (err) {
    return { ok: false, status: 0, error: err?.message ? friendlyError(err.message) : friendlyError('', 'load_failed') };
  }
}

export async function getBoard(id) {
  return broughtAlong(id, 'board') || request(`/api/games/${enc(id)}/board`);
}

export function getCreator(creatorId) {
  return request(`/api/creators/${enc(creatorId)}`);
}

/* ---------------------------------------------------------------- creator actions */

export async function publishGame({ html, title, author, tool, description, prompt, hasScores, requestListing, enterJam, remixable, remixOf, cover, card }) {
  const { payload } = await compressHtml(html);
  const res = await request('/api/games', {
    method: 'POST',
    body: {
      creatorKey: getOrCreateCreatorKey(),
      payload,
      title,
      author,
      tool,
      description,
      ...(typeof prompt === 'string' && prompt ? { prompt } : {}),
      hasScores: Boolean(hasScores),
      requestListing: Boolean(requestListing),
      enterJam: Boolean(enterJam),
      remixable: Boolean(remixable),
      live: speaksLive(html),
      ...(remixOf ? { remixOf } : {}),
      ...(typeof cover === 'string' && cover ? { cover } : {}),
      ...(typeof card === 'string' && card ? { card } : {})
    }
  });
  if (res.ok && res.creatorId) rememberCreatorId(res.creatorId);
  return res;
}

export async function updateGame(id, changes = {}) {
  const key = peekCreatorKey();
  if (!key) return { ok: false, status: 401, error: friendlyError('', 'no_key') };
  const body = { creatorKey: key };
  for (const field of ['title', 'author', 'tool', 'description', 'prompt', 'hasScores', 'requestListing', 'enterJam', 'remixable']) {
    if (changes[field] !== undefined) body[field] = changes[field];
  }
  if (typeof changes.cover === 'string' && changes.cover) body.cover = changes.cover;
  if (typeof changes.card === 'string' && changes.card) body.card = changes.card;
  if (typeof changes.html === 'string') Object.assign(body, { payload: (await compressHtml(changes.html)).payload, live: speaksLive(changes.html) });
  return request(`/api/games/${enc(id)}`, { method: 'PUT', body });
}

export function deleteGame(id) {
  const key = peekCreatorKey();
  if (!key) return Promise.resolve({ ok: false, status: 401, error: friendlyError('', 'no_key') });
  return request(`/api/games/${enc(id)}`, { method: 'DELETE', body: { creatorKey: key } });
}

export async function listMyGames() {
  const key = peekCreatorKey();
  if (!key) return { ok: true, games: [], creatorId: null };
  const res = await request('/api/games/mine', { method: 'POST', body: { creatorKey: key } });
  if (res.ok && res.creatorId) rememberCreatorId(res.creatorId);
  return res;
}

/* ---------------------------------------------------------------- player actions */

/** With `scored`, the answer also holds the ticket that startRun() would ask for. */
export async function countPlay(id, scored = false) {
  return request(`/api/games/${enc(id)}/play`, { method: 'POST', body: scored ? { deviceId: await getDeviceId() } : {}, keepalive: true });
}

export async function likeGame(id) {
  return request(`/api/games/${enc(id)}/like`, { method: 'POST', twice: true, body: { deviceId: await getDeviceId() } });
}

export function reportGame(id, reason) {
  return request(`/api/games/${enc(id)}/report`, { method: 'POST', twice: true, body: { reason: String(reason || '').slice(0, 200) } });
}

/** Asks the server for a signed run ticket; a score is only accepted with one. */
export async function startRun(id) {
  return request(`/api/games/${enc(id)}/run`, { method: 'POST', body: { deviceId: await getDeviceId() } });
}

export async function submitScore(id, { score, name, ticket }, { keepalive = false } = {}) {
  return request(`/api/games/${enc(id)}/score`, {
    method: 'POST',
    keepalive,
    body: { score, name, ticket, deviceId: await getDeviceId() }
  });
}

/* ---------------------------------------------------------------- admin */

export function adminList(token, state = 'pending') {
  return request(`/api/admin/games?state=${enc(state)}`, { headers: { Authorization: `Bearer ${token}` } });
}

/** Any one game by the last part of its link. */
export function adminFind(token, id) {
  return request(`/api/admin/games?find=${enc(id)}`, { headers: { Authorization: `Bearer ${token}` } });
}

export function adminMakers(token) {
  return request('/api/admin/makers', { headers: { Authorization: `Bearer ${token}` } });
}

/** Players' roads and traps that somebody reported. */
export function adminBuilds(token) {
  return request('/api/admin/builds', { headers: { Authorization: `Bearer ${token}` } });
}

export function adminBuildAction(token, id, action) {
  return request('/api/admin/builds', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: { id, action } });
}

export function adminScores(token, game, scope) {
  return request(`/api/admin/scores?game=${enc(game)}&scope=${enc(scope)}`, { headers: { Authorization: `Bearer ${token}` } });
}

export function adminRemoveScore(token, game, device) {
  return request('/api/admin/scores', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: { game, device } });
}

export function adminAction(token, id, action, note) {
  return request(`/api/admin/games/${enc(id)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: { action, ...(typeof note === 'string' ? { note } : {}) }
  });
}
