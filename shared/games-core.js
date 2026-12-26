/**
 * Shared helpers for creator games (`/api/games`, `/g/:id`, `/u/:creatorId`).
 *
 * Runs in Cloudflare Pages Functions and in Node tests. No paid services:
 * everything lives in the free D1 database and the free edge cache.
 *
 * Ownership model (no accounts, no passwords):
 *  - The browser makes a random secret "creator key" once and keeps it in localStorage.
 *  - The server stores only sha256(key) and a public creator id derived from it.
 *  - Edit, delete and "my games" require the key. Losing the key means losing edit rights,
 *    which is why the portal offers a key backup file.
 */

import { base64UrlToBytes, bytesToBase64Url, sha256Base64Url, stripControlAndMarkup, containsBlockedName, hmacSha256Base64Url, verifyHmacSha256Base64Url } from './edge-security.js';
import { cutLine } from './plain-line.js';

export const MAX_GAME_HTML_BYTES = 512 * 1024;
/** Raw (uncompressed) HTML the server will compress itself. Bigger games must be sent compressed. */
export const MAX_SERVER_COMPRESS_BYTES = 128 * 1024;
/** JSON request ceiling: base64url of a compressed game plus metadata. */
/** Largest cover picture, after base64 decoding. The browser sends a 480 px wide frame. */
export const MAX_COVER_BYTES = 96 * 1024;
export const MAX_GAME_REQUEST_BYTES = Math.ceil((MAX_GAME_HTML_BYTES * 4) / 3) + Math.ceil((MAX_COVER_BYTES * 4) / 3) + 8 * 1024;

export const GAME_ID_LENGTH = 10;
export const CREATOR_ID_LENGTH = 12;
export const GAME_ID_RE = /^[A-Za-z0-9_-]{10}$/;
export const CREATOR_ID_RE = /^[A-Za-z0-9_-]{12}$/;
export const CREATOR_KEY_RE = /^[A-Za-z0-9_-]{32,64}$/;
export const DEVICE_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

export const GAME_TOOLS = Object.freeze([
  'claude',
  'chatgpt',
  'gemini',
  'cursor',
  'antigravity',
  'grok',
  'copilot',
  'lovable',
  'bolt',
  'v0',
  'replit',
  'base44',
  'rork',
  'manus',
  'deepseek',
  'kimi',
  'qwen',
  'websim',
  'other'
]);

export const MAX_PUBLISHES_PER_HOUR = 10;
export const MAX_UPDATES_PER_HOUR = 30;
export const MAX_SCORE_POSTS_PER_HOUR = 30;
export const MAX_REPORTS_PER_HOUR = 15;
export const MAX_LIKES_PER_HOUR = 60;
export const REPORT_DELIST_THRESHOLD = 3;
export const MAX_GAMES_TOTAL = 40000;
/** The free plan's database ends at 500 MB. New games stop before that, so scores and likes keep working. */
export const DATABASE_LIMIT_BYTES = 500 * 1024 * 1024;
export const DATABASE_KEEP_FREE_BYTES = 50 * 1024 * 1024;
export const MAX_GAMES_PER_CREATOR = 200;
export const MAX_GAME_SCORE = 1_000_000_000;

/*
 * Run tickets for user-game scores.
 *
 * A score is only taken with a ticket the server signed when the run started. The ticket binds
 * the game, the device and the start time, so a script can't post a score for a game it never
 * opened, can't reuse another device's run, and can't post the moment it opens the page. It needs
 * no database write. Scores still come from code the creator wrote, so this raises the cost of
 * cheating; it can't make a browser game impossible to cheat.
 */
export const MAX_RUN_TICKETS_PER_HOUR = 120;
export const MIN_RUN_MS = 3000;
export const MAX_RUN_MS = 6 * 60 * 60 * 1000;
const RUN_TICKET_RE = /^v1\.([A-Za-z0-9_-]{4,40})\.([A-Za-z0-9_-]{8,64})\.(\d{13})\.([A-Za-z0-9_-]{40,64})$/;

function runTicketMessage(gameId, deviceId, issuedAt) {
  return `ugc-run|${gameId}|${deviceId}|${issuedAt}`;
}

export async function signRunTicket(secret, gameId, deviceId, issuedAt) {
  const sig = await hmacSha256Base64Url(secret, runTicketMessage(gameId, deviceId, issuedAt));
  return `v1.${gameId}.${deviceId}.${issuedAt}.${sig}`;
}

/** Returns '' when the ticket is good for this game, device and moment, otherwise the reason. */
export async function checkRunTicket(secret, ticket, gameId, deviceId, now = Date.now()) {
  const m = typeof ticket === 'string' ? RUN_TICKET_RE.exec(ticket) : null;
  if (!m) return 'Start a run before sending a score.';
  const [, tGame, tDevice, tIssued, sig] = m;
  if (tGame !== gameId || tDevice !== deviceId) return 'This run belongs to another game or device.';
  const ok = await verifyHmacSha256Base64Url(secret, runTicketMessage(tGame, tDevice, tIssued), sig);
  if (!ok) return 'This run ticket is not valid.';
  const age = now - Number(tIssued);
  if (age < MIN_RUN_MS) return 'That run was too short to count.';
  if (age > MAX_RUN_MS) return 'This run is too old. Start a new one.';
  return '';
}

/** Plays are counted exactly up to this number, then sampled 1 in 10 to save free-tier writes. */
export const EXACT_PLAY_COUNT_LIMIT = 1000;
export const PLAY_SAMPLE_RATE = 10;

export const GALLERY_CACHE_SECONDS = 60;
// These two read every listed game, and the free database answers 5 million rows a day: with many
// games the answers are kept longer, with few a new game shows up at once.
export const rankingCacheSeconds = (tools) => (tools.reduce((n, t) => n + (Number(t.games) || 0), 0) < 500 ? GALLERY_CACHE_SECONDS : 900);
export const searchCacheSeconds = (found) => (found ? 300 : GALLERY_CACHE_SECONDS);
export const GAME_META_CACHE_SECONDS = 60;
export const GAME_PAYLOAD_CACHE_SECONDS = 86400;
export const BOARD_CACHE_SECONDS = 20;

/**
 * Lists, game details and boards change when someone publishes, likes, edits or scores, and the
 * edge copy is purged then. Browsers must not keep their own copy, or a creator would not see
 * their own new game or like. So the edge keeps `s-maxage`, and the browser always asks again
 * (cheap: the edge answers).
 */
export const BROWSER_NO_STORE_COPY = 'no-cache';

/** Returns `res` with headers telling the browser to ask again each time. */
export function forBrowser(res, extra = {}) {
  const h = new Headers(res.headers);
  h.set('Cache-Control', BROWSER_NO_STORE_COPY);
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return new Response(res.body, { status: res.status, headers: h });
}

const MAGIC_NXZ1 = [0x4e, 0x58, 0x5a, 0x31];

export function cleanText(raw, maxLen, fallback = '') {
  if (typeof raw !== 'string') return fallback;
  const cleaned = cutLine(stripControlAndMarkup(raw), maxLen);
  return cleaned || fallback;
}

export const PROMPT_MAX = 4000;

/** Why a moderator picked a game: one plain line. */
export const PICK_NOTE_MAX = 140;

/**
 * The prompt a maker shares: multi-line plain text. Control characters go, line breaks stay,
 * and it is cut at PROMPT_MAX. Markup is kept as text (prompts often say "use a <canvas>") and is
 * always shown escaped, never parsed.
 */
export function cleanPrompt(raw) {
  if (typeof raw !== 'string') return '';
  return cutLine(raw
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim(), PROMPT_MAX);
}

export function cleanName(raw, fallback = 'Anonymous') {
  const cleaned = cleanText(raw, 40, '');
  if (!cleaned) return fallback;
  if (containsBlockedName(cleaned)) return fallback;
  return cleaned;
}

export function cleanTool(raw) {
  const t = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return GAME_TOOLS.includes(t) ? t : 'other';
}

export function randomId(length) {
  const bytes = new Uint8Array(Math.ceil((length * 3) / 4) + 2);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes).slice(0, length);
}

export function utcDay(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

/** Returns { keyHash, creatorId } for a valid creator key, or null. */
export async function deriveCreatorIdentity(rawKey) {
  if (typeof rawKey !== 'string' || !CREATOR_KEY_RE.test(rawKey)) return null;
  const keyHash = await sha256Base64Url(`nexora-creator-key:${rawKey}`, 43);
  const creatorId = (await sha256Base64Url(`nexora-creator-id:${rawKey}`, CREATOR_ID_LENGTH));
  return { keyHash, creatorId };
}

/** Rows of `meta_counters` a moderator's decisions leave: a maker who may not publish, a file that may not return. */
export const blockedMakerKey = (creatorId) => `blocked:${creatorId}`;
export const goneFileKey = (buildHash) => `gone:${buildHash}`;

/** Constant-time string compare for secrets of known format. */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function hasNxzMagic(bytes) {
  return bytes.byteLength > 4 && MAGIC_NXZ1.every((b, i) => bytes[i] === b);
}

/**
 * Inflates an NXZ1 (or raw deflate) payload, refusing to produce more than `maxBytes`.
 * Guards against decompression bombs. Returns { ok, html } or { ok:false, error }.
 */
export async function inflateLimited(bytes, maxBytes = MAX_GAME_HTML_BYTES) {
  if (typeof DecompressionStream !== 'function') {
    return { ok: false, error: 'Decompression is not available on this server.' };
  }
  const body = hasNxzMagic(bytes) ? bytes.subarray(4) : bytes;
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();
  const writeDone = writer.write(body).then(() => writer.close()).catch(() => {});
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, tooLarge: true, error: `Game is larger than ${Math.round(maxBytes / 1024)} KB once unpacked.` };
      }
      chunks.push(value);
    }
  } catch (_) {
    return { ok: false, error: 'Compressed game data is corrupted.' };
  }
  await writeDone;
  const merged = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    merged.set(c, off);
    off += c.byteLength;
  }
  try {
    return { ok: true, html: new TextDecoder('utf-8', { fatal: true }).decode(merged), byteSize: total };
  } catch (_) {
    return { ok: false, error: 'Game must be UTF-8 text.' };
  }
}

export async function deflateToNxz(utf8Bytes) {
  const cs = new CompressionStream('deflate-raw');
  const writer = cs.writable.getWriter();
  const [buf] = await Promise.all([
    new Response(cs.readable).arrayBuffer(),
    writer.write(utf8Bytes),
    writer.close()
  ]);
  const compressed = new Uint8Array(buf);
  const out = new Uint8Array(4 + compressed.byteLength);
  out.set(MAGIC_NXZ1, 0);
  out.set(compressed, 4);
  return out;
}

export function decodePayloadField(raw) {
  if (typeof raw !== 'string' || !/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  try {
    return base64UrlToBytes(raw);
  } catch (_) {
    return null;
  }
}

export function toUint8(payload) {
  if (payload instanceof Uint8Array) return payload;
  if (payload instanceof ArrayBuffer) return new Uint8Array(payload);
  if (ArrayBuffer.isView(payload)) return new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength);
  if (Array.isArray(payload)) return new Uint8Array(payload);
  if (typeof payload === 'string') return new TextEncoder().encode(payload);
  return new Uint8Array(0);
}

/** Public JSON shape of a game row. Never includes the payload or the key hash. */
/**
 * Reads a `data:image/...;base64,...` cover from a request. Returns { mime, bytes } only when the
 * bytes really are a WebP, JPEG or PNG (checked by their first bytes, not the label) and small
 * enough; anything else returns null so a bad cover never blocks publishing.
 */
export function parseCoverDataUrl(raw) {
  if (typeof raw !== 'string' || raw.length > Math.ceil((MAX_COVER_BYTES * 4) / 3) + 40) return null;
  const m = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(raw);
  if (!m) return null;
  let bytes;
  try {
    bytes = base64UrlToBytes(m[2].replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
  } catch (_) {
    return null;
  }
  if (!bytes || bytes.byteLength < 64 || bytes.byteLength > MAX_COVER_BYTES) return null;
  const b = bytes;
  const isWebp = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
  const isJpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const mime = isWebp ? 'image/webp' : isJpeg ? 'image/jpeg' : isPng ? 'image/png' : '';
  if (!mime) return null;
  return { mime, bytes };
}

export function coverUrlFor(row) {
  const v = Number(row?.cover_version) || 0;
  return v > 0 ? `/api/games/${encodeURIComponent(row.id)}/cover?v=${v}` : null;
}

/** What a shared link shows: the game's picture, or the card drawn from its name. */
export function previewUrlFor(row) {
  const v = Number(row?.cover_version) || 0;
  return v ? `/api/games/${encodeURIComponent(row.id)}/cover?v=${v}` : null;
}

export function publicGame(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    tool: row.tool,
    description: row.description || '',
    creatorId: row.creator_id,
    byteSize: Number(row.byte_size) || 0,
    build: row.build_hash,
    hasScores: Number(row.has_scores) === 1,
    live: Number(row.live) === 1,
    visibility: row.visibility,
    plays: Number(row.plays) || 0,
    likes: Number(row.likes) || 0,
    version: Number(row.version) || 1,
    createdAt: Number(row.created_at) || 0,
    updatedAt: Number(row.updated_at) || 0,
    listedAt: row.listed_at ? Number(row.listed_at) : null,
    cover: coverUrlFor(row),
    jam: row.jam || null,
    // Only the single-game reads select the prompt; lists leave it out to stay small.
    ...(row.prompt !== undefined ? { prompt: row.prompt || '' } : {}),
    hasPrompt: row.has_prompt !== undefined ? Number(row.has_prompt) === 1 : Boolean(row.prompt),
    pickedAt: row.picked_at ? Number(row.picked_at) : null,
    pickNote: row.picked_at ? (row.pick_note || '') : '',
    remixable: Number(row.remixable) === 1,
    url: `/g/${row.id}`
  };
}

export const PUBLIC_GAME_COLUMNS =
  'id, title, author, tool, description, creator_id, byte_size, build_hash, has_scores, live, visibility, status, plays, likes, version, created_at, updated_at, listed_at, cover_version, jam, picked_at, pick_note, remixable, '
  + "(COALESCE(prompt, '') <> '') AS has_prompt";

/** Columns for reading one game: the public ones plus the maker's shared prompt. */
export const SINGLE_GAME_COLUMNS = `${PUBLIC_GAME_COLUMNS}, prompt, remix_of`;

/**
 * Where a game came from and what came of it. Only gallery games are named: a game that just its
 * link opens stays between the people who have the link.
 */
export async function family(db, row) {
  const seen = "visibility = 'listed' AND status = 'active'";
  const from = row.remix_of
    ? await db.prepare(`SELECT id, title, author FROM games WHERE id = ? AND ${seen}`).bind(row.remix_of).first()
    : null;
  const made = await db.prepare(`SELECT ${PUBLIC_GAME_COLUMNS} FROM games WHERE remix_of = ? AND ${seen} ORDER BY likes DESC, listed_at DESC LIMIT 6`).bind(row.id).all();
  return {
    isRemix: Boolean(row.remix_of),
    remixOf: from ? { id: from.id, title: from.title, author: from.author } : null,
    remixes: (made?.results || []).map(publicGame)
  };
}

/** The ten best of a day in one made game. */
export async function dayBoard(db, id, day) {
  const res = await db
    .prepare('SELECT player_name, score, achieved_at FROM best_daily_scores WHERE game_id = ? AND seed = ? ORDER BY score DESC, achieved_at ASC LIMIT 10')
    .bind(`u:${id}`, day)
    .all();
  return (res?.results || []).map((r, i) => ({ rank: i + 1, name: r.player_name, score: Number(r.score) }));
}

export function gameCacheUrls(origin, id) {
  const e = encodeURIComponent(id);
  return {
    meta: `${origin}/api/games/${e}`,
    board: `${origin}/api/games/${e}/board`,
    page: `${origin}/g/${e}`
  };
}

/** The game file and picture the edge keeps for a day: they must go when a game is taken away. */
export function gameFileCacheUrls(origin, row) {
  const e = encodeURIComponent(row.id);
  return [
    `${origin}/api/games/${e}/payload?b=${encodeURIComponent(row.build_hash)}`,
    `${origin}/api/games/${e}/cover?v=${encodeURIComponent(row.cover_version)}`
  ];
}

/**
 * The gallery lists a game of these tools can stand in: the ones of all tools and of its own. Every tool's
 * lists at once would be more calls to the cache than the free plan allows one request (50).
 */
export function galleryCacheUrls(origin, tools) {
  return [...new Set(['', ...tools.filter((t) => GAME_TOOLS.includes(t))])].flatMap((tool) => {
    const of = tool ? `&tool=${tool}` : '';
    return [`${origin}/api/games?sort=new${of}`, `${origin}/api/games?sort=popular${of}`, `${origin}/api/games?sort=new${of}&picked=1`];
  });
}
