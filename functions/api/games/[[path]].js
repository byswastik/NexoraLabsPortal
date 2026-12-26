/**
 * Cloudflare Pages Function: `/api/games/*` — creator games.
 *
 *  GET    /api/games?sort=new|popular&tool=&page=&q=   public gallery (approved games only; q searches names and makers)
 *  GET    /api/games?jam=YYYY-MM-DD                  entries to one weekly theme, most liked first
 *  POST   /api/games                                publish a game (creator key required)
 *  POST   /api/games/mine                           list the caller's own games (creator key)
 *  GET    /api/games/:id                            game details
 *  GET    /api/games/covers?g=<id>.<version>,…      up to 24 cover pictures in one answer
 *  GET    /api/games/:id/payload?b=<build>          compressed game file (NXZ1), immutable per build
 *  PUT    /api/games/:id                            update details and/or the game file (creator key)
 *  DELETE /api/games/:id                            delete the game (creator key)
 *  POST   /api/games/:id/play                       count a play
 *  POST   /api/games/:id/like                       like once per device
 *  GET    /api/games/:slug/like                     likes of a game that ships with the site
 *  POST   /api/games/:slug/like                     like it, or take the like back with { on: false }
 *  POST   /api/games/:id/report                     report; 3 reports take it out of the gallery for review
 *  GET    /api/games/:id/board                      today's top scores (UTC day)
 *  POST   /api/games/:id/run                        signed run ticket (needed to send a score)
 *  POST   /api/games/:id/score                      submit a score reported by the game, with its run ticket
 *
 * Free-tier rules: every read that can be cached is cached at the edge, plays are sampled once a
 * game is popular, and the server never compresses big files (the browser sends them compressed).
 */

import {
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  enforceEdgeSecrets,
  getClientIp,
  getRunHmacSecret,
  hashClientIp,
  isAllowedOrigin,
  jsonResponse,
  matchEdgeCache,
  putEdgeCache,
  purgeEdgeCacheUrls,
  readBodyWithLimit,
  sha256Base64Url,
  verifyTurnstileChallenge
} from '../../../shared/edge-security.js';
import { cutLine } from '../../../shared/plain-line.js';
import { BUILTIN_GAME_IDS } from '../../../shared/builtin-games.js';
import { SMALL_SCORES } from '../../../shared/small-scores.js';
import { validateEdgeCartridgeHtml } from '../cart/[[id]].js';
import {
  dayBoard,
  family,
  DATABASE_KEEP_FREE_BYTES,
  DATABASE_LIMIT_BYTES,
  blockedMakerKey,
  goneFileKey,
  BOARD_CACHE_SECONDS,
  CREATOR_KEY_RE,
  DEVICE_ID_RE,
  EXACT_PLAY_COUNT_LIMIT,
  GALLERY_CACHE_SECONDS,
  rankingCacheSeconds,
  searchCacheSeconds,
  BROWSER_NO_STORE_COPY,
  forBrowser,
  GAME_ID_LENGTH,
  GAME_ID_RE,
  GAME_META_CACHE_SECONDS,
  GAME_PAYLOAD_CACHE_SECONDS,
  GAME_TOOLS,
  MAX_GAME_HTML_BYTES,
  MAX_GAME_REQUEST_BYTES,
  parseCoverDataUrl,
  MAX_GAME_SCORE,
  MAX_GAMES_PER_CREATOR,
  MAX_GAMES_TOTAL,
  MAX_LIKES_PER_HOUR,
  MAX_PUBLISHES_PER_HOUR,
  MAX_REPORTS_PER_HOUR,
  MAX_SCORE_POSTS_PER_HOUR,
  MAX_RUN_TICKETS_PER_HOUR,
  checkRunTicket,
  signRunTicket,
  MAX_SERVER_COMPRESS_BYTES,
  MAX_UPDATES_PER_HOUR,
  PLAY_SAMPLE_RATE,
  PUBLIC_GAME_COLUMNS,
  SINGLE_GAME_COLUMNS,
  cleanPrompt,
  REPORT_DELIST_THRESHOLD,
  cleanName,
  cleanText,
  cleanTool,
  decodePayloadField,
  deflateToNxz,
  deriveCreatorIdentity,
  galleryCacheUrls,
  gameCacheUrls,
  gameFileCacheUrls,
  inflateLimited,
  publicGame,
  randomId,
  toUint8,
  utcDay
} from '../../../shared/games-core.js';
import { currentJam, jamById, pastJamsWithEntries } from '../../../shared/jams.js';
import { RANKING_SQL, rankTools } from '../../../shared/tool-ranking.js';

const PAGE_SIZE = 24;
const MAX_PAGE = 100;
const SMALL_BODY_BYTES = 4096;
const COVERS_AT_ONCE = 24;
const COVER_TYPES = ['image/webp', 'image/jpeg', 'image/png'];

/* ------------------------------------------------------------------ helpers */

function routeParts(context) {
  const p = context?.params?.path;
  if (Array.isArray(p)) return p.map(s => String(s));
  if (typeof p === 'string' && p) return p.split('/').filter(Boolean);
  try {
    return new URL(context.request.url).pathname.replace(/^\/api\/games\/?/, '').split('/').filter(Boolean);
  } catch (_) {
    return [];
  }
}

function dbOrError(env) {
  const db = env?.DB || null;
  if (!db) {
    return {
      error: jsonResponse(
        { ok: false, error: 'The game database is not set up on this server yet.' },
        503
      )
    };
  }
  return { db };
}

async function readJson(req, maxBytes) {
  const body = await readBodyWithLimit(req, maxBytes);
  if (!body.ok) return { error: jsonResponse({ error: body.error }, body.status) };
  try {
    const parsed = JSON.parse(body.text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: jsonResponse({ error: 'JSON body must be an object.' }, 400) };
    }
    return { parsed };
  } catch (_) {
    return { error: jsonResponse({ error: 'Malformed JSON body.' }, 400) };
  }
}

function guardMutation(req, env, { rateSalt = true } = {}) {
  if (!isAllowedOrigin(req, env)) {
    return jsonResponse({ error: 'Cross-origin requests are not permitted.' }, 403);
  }
  return enforceEdgeSecrets(req, env, { rateSalt });
}

async function rateLimit(db, req, env, scope, maxPerHour) {
  try {
    const r = await checkAndIncrementRateLimit(db, getClientIp(req, env), env, { scope, maxPerHour, req });
    if (!r.allowed) {
      return jsonResponse({ error: 'Too many requests. Please try again in an hour.' }, 429, { 'Retry-After': '3600' });
    }
    return null;
  } catch (_) {
    return jsonResponse({ error: 'Rate-limit storage unavailable.' }, 503);
  }
}

/** `tools`: what the game was made with, before and after a change, so those gallery lists are read anew. */
async function purgeGame(env, origin, id, { tools = null, creatorId = '' } = {}) {
  const urls = Object.values(gameCacheUrls(origin, id));
  if (tools) urls.push(...galleryCacheUrls(origin, tools));
  if (creatorId) urls.push(`${origin}/api/creators/${encodeURIComponent(creatorId)}`);
  await purgeEdgeCacheUrls(env, urls);
}

/**
 * Turns the request's game file (compressed `payload` or plain `html`) into validated HTML and
 * the bytes to store. Returns { ok, html, byteSize, stored, buildHash } or { error: Response }.
 */
async function prepareGameFile(parsed) {
  let html = null;
  let clientBytes = null;

  if (typeof parsed.payload === 'string' && parsed.payload) {
    clientBytes = decodePayloadField(parsed.payload);
    if (!clientBytes || clientBytes.byteLength < 5) {
      return { error: jsonResponse({ error: 'Game file is not valid compressed data.' }, 400) };
    }
    const inflated = await inflateLimited(clientBytes, MAX_GAME_HTML_BYTES);
    if (!inflated.ok) {
      return { error: jsonResponse({ error: inflated.error }, inflated.tooLarge ? 413 : 400) };
    }
    html = inflated.html;
  } else if (typeof parsed.html === 'string') {
    const size = new TextEncoder().encode(parsed.html).byteLength;
    if (size > MAX_SERVER_COMPRESS_BYTES) {
      return {
        error: jsonResponse(
          { error: `Uncompressed uploads are limited to ${MAX_SERVER_COMPRESS_BYTES / 1024} KB. Send the game compressed.` },
          413
        )
      };
    }
    html = parsed.html;
  } else {
    return { error: jsonResponse({ error: 'Missing game file.' }, 400) };
  }

  const check = validateEdgeCartridgeHtml(html, MAX_GAME_HTML_BYTES);
  if (!check.valid) {
    return { error: jsonResponse({ error: check.error }, 400) };
  }

  const utf8 = new TextEncoder().encode(check.html);
  // Reuse the browser's compressed bytes when validation changed nothing; otherwise compress the
  // cleaned HTML here (cleaning only ever removes markup, so this stays small).
  const stored = clientBytes && check.html === html
    ? (clientBytes[0] === 0x4e && clientBytes[1] === 0x58 && clientBytes[2] === 0x5a && clientBytes[3] === 0x31
      ? clientBytes
      : prefixMagic(clientBytes))
    : await deflateToNxz(utf8);
  const buildHash = await sha256Base64Url(check.html, 16);
  return { ok: true, html: check.html, byteSize: utf8.byteLength, stored, buildHash };
}

/**
 * Saves a cover from the request if it is a real small picture; returns true when one was saved. A card
 * drawn from the name counts its versions below zero: only link previews show it (previewUrlFor).
 */
async function saveCoverIfValid(db, id, rawCover, now, drawn = false) {
  const cover = parseCoverDataUrl(rawCover);
  if (!cover) return false;
  try {
    await db
      .prepare(
        'INSERT INTO game_covers (game_id, mime, bytes, updated_at) VALUES (?, ?, ?, ?) ' +
        'ON CONFLICT(game_id) DO UPDATE SET mime = excluded.mime, bytes = excluded.bytes, updated_at = excluded.updated_at'
      )
      .bind(id, cover.mime, cover.bytes, now)
      .run();
    await db.prepare(`UPDATE games SET cover_version = ${drawn ? '-' : ''}(ABS(cover_version) + 1) WHERE id = ?`).bind(id).run();
    return true;
  } catch (_) {
    return false;
  }
}

function prefixMagic(raw) {
  const out = new Uint8Array(raw.byteLength + 4);
  out.set([0x4e, 0x58, 0x5a, 0x31], 0);
  out.set(raw, 4);
  return out;
}

function readMeta(parsed, existing = null) {
  return {
    title: cleanText(parsed.title, 80, existing?.title || 'Untitled game'),
    author: parsed.author !== undefined ? cleanName(parsed.author) : (existing?.author || 'Anonymous'),
    tool: parsed.tool !== undefined ? cleanTool(parsed.tool) : (existing?.tool || 'other'),
    description: parsed.description !== undefined
      ? cleanText(parsed.description, 280, '')
      : (existing?.description || ''),
    hasScores: parsed.hasScores !== undefined ? (parsed.hasScores === true ? 1 : 0) : Number(existing?.has_scores || 0),
    live: parsed.live !== undefined ? (parsed.live === true ? 1 : 0) : Number(existing?.live || 0),
    prompt: parsed.prompt !== undefined ? cleanPrompt(parsed.prompt) : (existing?.prompt || ''),
    remixable: parsed.remixable !== undefined ? (parsed.remixable === true ? 1 : 0) : Number(existing?.remixable || 0)
  };
}

/** The game a new one began from, or null: only a game whose maker lets others remix it, or the maker's own. */
async function remixSource(db, id, creatorId) {
  if (typeof id !== 'string' || !GAME_ID_RE.test(id)) return null;
  const row = await db.prepare("SELECT id, creator_id, remixable FROM games WHERE id = ? AND status = 'active'").bind(id).first();
  return row && (Number(row.remixable) === 1 || row.creator_id === creatorId) ? row.id : null;
}

async function loadOwnedGame(db, id, creatorKey) {
  const identity = await deriveCreatorIdentity(creatorKey);
  if (!identity) return { error: jsonResponse({ error: 'Missing or invalid creator key.' }, 401) };
  const row = await db
    .prepare(`SELECT ${SINGLE_GAME_COLUMNS}, creator_key_hash FROM games WHERE id = ?`)
    .bind(id)
    .first();
  if (!row || row.status !== 'active') return { error: jsonResponse({ error: 'Game not found.' }, 404) };
  if (row.creator_key_hash !== identity.keyHash) {
    return { error: jsonResponse({ error: 'This creator key does not own this game.' }, 403) };
  }
  return { row, identity };
}

/** A maker a moderator blocked publishes nothing, and a file that was taken down does not come back. */
/** Somebody else's gallery game made of the very same file, or null. */
async function galleryTwin(db, buildHash, keyHash) {
  return db
    .prepare("SELECT title FROM games INDEXED BY idx_games_gallery_build WHERE build_hash = ? AND visibility = 'listed' AND status = 'active' AND creator_key_hash <> ? LIMIT 1")
    .bind(buildHash, keyHash)
    .first()
    .catch(() => null);
}

async function refusedByModerator(db, creatorId, buildHash) {
  const rows = await db
    .prepare('SELECT key FROM meta_counters WHERE key IN (?, ?)')
    .bind(blockedMakerKey(creatorId), goneFileKey(buildHash))
    .all();
  const keys = (rows?.results || []).map((r) => r.key);
  if (keys.includes(blockedMakerKey(creatorId))) {
    return jsonResponse({ error: 'A moderator has closed publishing for this maker.', code: 'blocked' }, 403);
  }
  if (keys.length) return jsonResponse({ error: 'A moderator took this game down. It cannot be published again.', code: 'taken_down' }, 403);
  return null;
}

function listingStateFor(requestListing, env) {
  if (!requestListing) return 'unlisted';
  return env?.AUTO_APPROVE_LISTINGS === 'true' ? 'listed' : 'pending';
}

/* ------------------------------------------------------------------ gallery */

async function handleGallery(context) {
  const { request: req, env } = context;
  const { db, error } = dbOrError(env);
  if (error) return error;

  const url = new URL(req.url);
  const sort = url.searchParams.get('sort') === 'popular' ? 'popular' : 'new';
  const toolRaw = (url.searchParams.get('tool') || '').toLowerCase();
  const tool = GAME_TOOLS.includes(toolRaw) ? toolRaw : '';
  const page = Math.min(MAX_PAGE, Math.max(0, Math.floor(Number(url.searchParams.get('page')) || 0)));
  // A search word: letters, digits and spaces only, so LIKE wildcards and odd input never reach SQL.
  const q = String(url.searchParams.get('q') || '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
  const withPrompt = url.searchParams.get('prompts') === '1';
  const picked = url.searchParams.get('picked') === '1';
  const remixable = url.searchParams.get('remix') === '1';
  const live = url.searchParams.get('live') === '1';
  // The makers a player follows. The list is the player's own, so the answer is kept in their browser only.
  const makers = [...new Set((url.searchParams.get('makers') || '').split(',').filter((id) => /^[A-Za-z0-9_-]{12}$/.test(id)))].slice(0, 30);
  const jamRaw = url.searchParams.get('jam');
  const jam = jamRaw ? jamById(jamRaw) : null;
  if (jamRaw && !jam) return jsonResponse({ error: 'No such weekly theme.' }, 404);
  const cacheKey = `${url.origin}/api/games?sort=${picked ? 'new' : sort}${tool ? `&tool=${tool}` : ''}${picked ? '&picked=1' : ''}${q ? `&q=${encodeURIComponent(q.toLowerCase())}${withPrompt ? '&prompts=1' : ''}${remixable ? '&remix=1' : ''}${live ? '&live=1' : ''}` : ''}${page ? `&page=${page}` : ''}`;

  // Theme pages and the shared-prompt filter are not edge cached: entries change while a week runs and the
  // purge list would grow every week. They are cheap indexed reads capped at one page. A search reads every
  // listed game, so the same words are answered from the cache for a few minutes.
  const uncached = Boolean(jam || makers.length || (!q && (withPrompt || remixable || live)));
  const cached = uncached ? null : await matchEdgeCache(env, cacheKey);
  if (cached) {
    return forBrowser(cached, { 'X-Cache': 'HIT' });
  }

  const baseOrder = picked
    ? 'picked_at DESC'
    : jam
    ? 'likes DESC, plays DESC, listed_at ASC'
    : (sort === 'popular' ? 'plays DESC, likes DESC, listed_at DESC' : 'listed_at DESC');
  // A search also reads how-to-play text and shared prompts, but name matches come first.
  const order = q ? `CASE WHEN title LIKE ? THEN 0 WHEN author LIKE ? THEN 1 ELSE 2 END, ${baseOrder}` : baseOrder;
  const orderBinds = q ? [`%${q}%`, `%${q}%`] : [];
  const clauses = ["visibility = 'listed'", "status = 'active'"];
  const filterBinds = [];
  if (tool) {
    clauses.push('tool = ?');
    filterBinds.push(tool);
  }
  if (jam) {
    clauses.push('jam = ?');
    filterBinds.push(jam.id);
  }
  if (makers.length) {
    clauses.push(`creator_id IN (${makers.map(() => '?').join(', ')})`);
    filterBinds.push(...makers);
  }
  if (withPrompt) clauses.push("COALESCE(prompt, '') <> ''");
  if (picked) clauses.push('picked_at IS NOT NULL');
  if (remixable) clauses.push('remixable = 1');
  if (live) clauses.push('live = 1');
  if (q) {
    clauses.push('(title LIKE ? OR author LIKE ? OR description LIKE ? OR prompt LIKE ?)');
    filterBinds.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  const where = clauses.join(' AND ');
  const binds = [...filterBinds, ...orderBinds, PAGE_SIZE + 1, page * PAGE_SIZE];
  let rows = [];
  let total;
  try {
    if (jam) total = Number((await db.prepare(`SELECT COUNT(*) AS n FROM games WHERE ${where}`).bind(...filterBinds).first())?.n) || 0;
    const res = await db
      .prepare(`SELECT ${PUBLIC_GAME_COLUMNS} FROM games WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .bind(...binds)
      .all();
    rows = res?.results || [];
  } catch (_) {
    return jsonResponse({ error: 'Unable to read the game list.' }, 503);
  }

  const body = {
    ok: true,
    sort,
    tool: tool || null,
    q: q || null,
    jam: jam ? jam.id : null,
    ...(jam ? { total, weeks: (await pastJamsWithEntries(db).catch(() => [])).map((w) => w.id) } : {}),
    prompts: withPrompt,
    remixable,
    live,
    picked,
    page,
    hasMore: rows.length > PAGE_SIZE && page < MAX_PAGE,
    games: rows.slice(0, PAGE_SIZE).map(publicGame)
  };
  if (uncached) return jsonResponse(body, 200, { 'Cache-Control': makers.length ? 'private, max-age=300' : 'public, max-age=30' });
  const keep = q ? searchCacheSeconds(rows.length) : GALLERY_CACHE_SECONDS;
  const cacheControl = `public, max-age=${keep}, s-maxage=${keep}`;
  await putEdgeCache(context, cacheKey, jsonResponse(body, 200, { 'Cache-Control': cacheControl }));
  return jsonResponse(body, 200, { 'Cache-Control': BROWSER_NO_STORE_COPY, 'X-Cache': 'MISS' });
}

/** The AI tools by how much the games made with them are played. */
async function handleTools(context) {
  const { request: req, env } = context;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const cacheKey = `${new URL(req.url).origin}/api/games/tools`;
  const cached = await matchEdgeCache(env, cacheKey);
  if (cached) return forBrowser(cached, { 'X-Cache': 'HIT' });
  const res = await db.prepare(RANKING_SQL).all().catch(() => null);
  if (!res) return jsonResponse({ error: 'Unable to read the game list.' }, 503);
  const body = { ok: true, tools: rankTools(res.results, publicGame) };
  const keep = rankingCacheSeconds(body.tools);
  await putEdgeCache(context, cacheKey, jsonResponse(body, 200, { 'Cache-Control': `public, max-age=${keep}, s-maxage=${keep}` }));
  return jsonResponse(body, 200, { 'Cache-Control': BROWSER_NO_STORE_COPY, 'X-Cache': 'MISS' });
}

/* ------------------------------------------------------------------ publish */

async function handlePublish(context) {
  const { request: req, env } = context;
  const guard = guardMutation(req, env);
  if (guard) return guard;
  const { db, error } = dbOrError(env);
  if (error) return error;

  const { parsed, error: bodyErr } = await readJson(req, MAX_GAME_REQUEST_BYTES);
  if (bodyErr) return bodyErr;

  const identity = await deriveCreatorIdentity(parsed.creatorKey);
  if (!identity) return jsonResponse({ error: 'Missing or invalid creator key.' }, 401);

  const turnstile = await verifyTurnstileChallenge(req, env, parsed, getClientIp(req, env));
  if (!turnstile.ok) return jsonResponse({ ok: false, error: turnstile.error }, turnstile.status);

  const file = await prepareGameFile(parsed);
  if (file.error) return file.error;

  try {
    const total = await db.prepare("SELECT val FROM meta_counters WHERE key = 'games_total'").first();
    if (Number(total?.val || 0) >= MAX_GAMES_TOTAL) {
      return jsonResponse({ error: 'This server is full right now. Please try again later.' }, 507);
    }
    const mine = await db.prepare('SELECT COUNT(*) AS n FROM games WHERE creator_key_hash = ?').bind(identity.keyHash).all();
    if (Number(mine?.meta?.size_after || 0) > DATABASE_LIMIT_BYTES - DATABASE_KEEP_FREE_BYTES) {
      return jsonResponse({ error: 'This server is full right now. Please try again later.' }, 507);
    }
    if (Number(mine?.results?.[0]?.n || 0) >= MAX_GAMES_PER_CREATOR) {
      return jsonResponse({ error: `You can keep up to ${MAX_GAMES_PER_CREATOR} games. Delete one to add another.` }, 409);
    }
  } catch (_) {
    return jsonResponse({ error: 'Unable to read the game database.' }, 503);
  }

  const refused = await refusedByModerator(db, identity.creatorId, file.buildHash);
  if (refused) return refused;

  const limited = await rateLimit(db, req, env, 'game-publish', MAX_PUBLISHES_PER_HOUR);
  if (limited) return limited;

  const meta = readMeta(parsed);
  if (meta.title === 'Untitled game') {
    const m = file.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    meta.title = cleanText(m?.[1], 80, 'Untitled game');
  }
  let visibility = listingStateFor(parsed.requestListing === true, env);
  // A copy of a game that is in the gallery gets its own link and nothing more
  const twin = visibility === 'unlisted' ? null : await galleryTwin(db, file.buildHash, identity.keyHash);
  if (twin) visibility = 'unlisted';
  const now = Date.now();
  // Only a game headed for the gallery can enter the week's theme, since the theme page lists
  // gallery games. It joins the week running now; that never changes later.
  const jamId = parsed.enterJam === true && visibility !== 'unlisted' ? (currentJam(now)?.id || null) : null;

  const remixOf = await remixSource(db, parsed.remixOf, identity.creatorId).catch(() => null);

  let id = '';
  for (let attempt = 0; attempt < 4; attempt++) {
    const candidate = randomId(GAME_ID_LENGTH);
    try {
      const insert = db
        .prepare(
          'INSERT OR IGNORE INTO games (id, title, author, tool, description, creator_id, creator_key_hash, byte_size, stored_bytes, build_hash, has_scores, live, visibility, status, plays, likes, version, created_at, updated_at, listed_at, jam, prompt, remixable, remix_of) ' +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, 0, 1, ?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(
          candidate, meta.title, meta.author, meta.tool, meta.description,
          identity.creatorId, identity.keyHash, file.byteSize, file.stored.byteLength,
          file.buildHash, meta.hasScores, meta.live, visibility, now, now, visibility === 'listed' ? now : null, jamId,
          meta.prompt || null, meta.remixable, remixOf
        );
      // The file lives beside the game, not in its row, so lists never read past it
      const [res] = await db.batch([
        insert,
        db.prepare('INSERT OR IGNORE INTO game_files (game_id, payload) VALUES (?, ?)').bind(candidate, file.stored)
      ]);
      if (Number(res?.meta?.changes || 0) > 0) {
        id = candidate;
        break;
      }
    } catch (_) {
      return jsonResponse({ error: 'Unable to save the game.' }, 503);
    }
  }
  if (!id) return jsonResponse({ error: 'Unable to save the game. Please try again.' }, 503);
  if (!(await saveCoverIfValid(db, id, parsed.cover, now))) await saveCoverIfValid(db, id, parsed.card, now, true);

  if (visibility === 'listed') {
    const origin = new URL(req.url).origin;
    await purgeEdgeCacheUrls(env, [...galleryCacheUrls(origin, [meta.tool]), `${origin}/api/creators/${encodeURIComponent(identity.creatorId)}`]);
    if (remixOf) await purgeEdgeCacheUrls(env, Object.values(gameCacheUrls(origin, remixOf)));
  }

  const row = await db.prepare(`SELECT ${SINGLE_GAME_COLUMNS} FROM games WHERE id = ?`).bind(id).first();
  return jsonResponse(
    { ok: true, game: publicGame(row), creatorId: identity.creatorId, ...(twin && { twin: twin.title }) },
    201,
    corsHeadersForOrigin(req, env)
  );
}

/* ------------------------------------------------------------------ mine */

async function handleMine(context) {
  const { request: req, env } = context;
  const guard = guardMutation(req, env, { rateSalt: false });
  if (guard) return guard;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const { parsed, error: bodyErr } = await readJson(req, SMALL_BODY_BYTES);
  if (bodyErr) return bodyErr;
  const identity = await deriveCreatorIdentity(parsed.creatorKey);
  if (!identity) return jsonResponse({ error: 'Missing or invalid creator key.' }, 401);
  const res = await db
    .prepare(`SELECT ${SINGLE_GAME_COLUMNS}, (SELECT COUNT(*) FROM games r WHERE r.remix_of = games.id AND r.visibility = 'listed' AND r.status = 'active') AS remixed FROM games WHERE creator_key_hash = ? AND status = 'active' ORDER BY updated_at DESC LIMIT ?`)
    .bind(identity.keyHash, MAX_GAMES_PER_CREATOR)
    .all();
  // Whoever made a game that was taken down is told, instead of finding it gone
  const gone = await db
    .prepare("SELECT title FROM games WHERE creator_key_hash = ? AND status = 'removed' ORDER BY updated_at DESC LIMIT 20")
    .bind(identity.keyHash)
    .all();
  return jsonResponse({ ok: true, creatorId: identity.creatorId, takenDown: (gone?.results || []).map((r) => r.title), games: (res?.results || []).map((row) => ({ ...publicGame(row), remixed: Number(row.remixed) || 0 })) });
}

/* ------------------------------------------------------------------ one game */

async function handleGetGame(context, id) {
  const { request: req, env } = context;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const origin = new URL(req.url).origin;
  const { meta: cacheKey } = gameCacheUrls(origin, id);
  const cached = await matchEdgeCache(env, cacheKey);
  if (cached) {
    return forBrowser(cached, { 'X-Cache': 'HIT' });
  }
  const row = await db.prepare(`SELECT ${SINGLE_GAME_COLUMNS} FROM games WHERE id = ?`).bind(id).first();
  if (!row || row.status !== 'active') return jsonResponse({ error: 'Game not found.' }, 404);
  const body = { ok: true, game: { ...publicGame(row), ...(await family(db, row)) } };
  const cc = `public, max-age=${GAME_META_CACHE_SECONDS}, s-maxage=${GAME_META_CACHE_SECONDS}`;
  await putEdgeCache(context, cacheKey, jsonResponse(body, 200, { 'Cache-Control': cc }));
  return jsonResponse(body, 200, { 'Cache-Control': BROWSER_NO_STORE_COPY, 'X-Cache': 'MISS' });
}

async function handlePayload(context, id) {
  const { request: req, env } = context;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const url = new URL(req.url);
  const wantedBuild = url.searchParams.get('b') || '';
  const cacheKey = `${url.origin}/api/games/${encodeURIComponent(id)}/payload?b=${encodeURIComponent(wantedBuild)}`;
  if (wantedBuild) {
    const cached = await matchEdgeCache(env, cacheKey);
    if (cached) return cached;
  }
  const row = await db
    .prepare('SELECT f.payload, g.build_hash, g.status FROM games g JOIN game_files f ON f.game_id = g.id WHERE g.id = ?')
    .bind(id)
    .first();
  if (!row || row.status !== 'active') return jsonResponse({ error: 'Game not found.' }, 404);
  const bytes = toUint8(row.payload);
  const immutable = wantedBuild && wantedBuild === row.build_hash;
  const headers = {
    'Content-Type': 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'X-Game-Build': row.build_hash,
    'Cache-Control': immutable
      ? `public, max-age=${GAME_PAYLOAD_CACHE_SECONDS}, s-maxage=${GAME_PAYLOAD_CACHE_SECONDS}, immutable`
      : 'no-store'
  };
  const res = new Response(bytes, { status: 200, headers });
  if (immutable) await putEdgeCache(context, cacheKey, res);
  return res;
}

async function handleCover(context, id) {
  const { request: req, env } = context;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const url = new URL(req.url);
  const cacheKey = `${url.origin}/api/games/${encodeURIComponent(id)}/cover?v=${encodeURIComponent(url.searchParams.get('v') || '')}`;
  const cached = await matchEdgeCache(env, cacheKey);
  if (cached) return cached;
  const row = await db
    .prepare('SELECT c.mime, c.bytes, g.status, g.cover_version FROM game_covers c JOIN games g ON g.id = c.game_id WHERE c.game_id = ?')
    .bind(id)
    .first();
  if (!row || row.status !== 'active') return jsonResponse({ error: 'No cover.' }, 404);
  const versioned = url.searchParams.get('v') === String(row.cover_version);
  const res = new Response(toUint8(row.bytes), {
    status: 200,
    headers: {
      'Content-Type': COVER_TYPES.includes(row.mime) ? row.mime : 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': versioned
        ? `public, max-age=${GAME_PAYLOAD_CACHE_SECONDS}, s-maxage=${GAME_PAYLOAD_CACHE_SECONDS}, immutable`
        : 'public, max-age=300'
    }
  });
  if (versioned) await putEdgeCache(context, cacheKey, res.clone());
  return res;
}

/**
 * The covers of up to 24 games in one answer, `?g=ID.VERSION,ID.VERSION`: for each its id, one byte for
 * its kind, its length in four, then the picture. A gallery page costs one request that way, not 25.
 */
async function handleCovers(context) {
  const { request: req, env } = context;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const url = new URL(req.url);
  const asked = [...new Set((url.searchParams.get('g') || '').split(',').filter((g) => /^[A-Za-z0-9_-]{10}\.\d{1,9}$/.test(g)))].slice(0, COVERS_AT_ONCE).sort();
  if (!asked.length) return jsonResponse({ error: 'Name the games, like ?g=ID.VERSION.' }, 400);
  const cacheKey = `${url.origin}/api/games/covers?g=${asked.join(',')}`;
  const cached = await matchEdgeCache(env, cacheKey);
  if (cached) return cached;
  const ids = asked.map((g) => g.slice(0, GAME_ID_LENGTH));
  const res = await db
    .prepare(`SELECT c.game_id, c.mime, c.bytes FROM game_covers c JOIN games g ON g.id = c.game_id WHERE c.game_id IN (${ids.map(() => '?').join(', ')}) AND g.status = 'active' AND g.cover_version > 0`)
    .bind(...ids)
    .all();
  const covers = (res?.results || []).map((r) => ({ id: r.game_id, kind: Math.max(0, COVER_TYPES.indexOf(r.mime)), bytes: toUint8(r.bytes) }));
  const pack = new Uint8Array(covers.reduce((n, c) => n + GAME_ID_LENGTH + 5 + c.bytes.byteLength, 0));
  const view = new DataView(pack.buffer);
  let at = 0;
  for (const { id, kind, bytes } of covers) {
    for (let i = 0; i < GAME_ID_LENGTH; i++) pack[at++] = id.charCodeAt(i);
    pack[at++] = kind;
    view.setUint32(at, bytes.byteLength);
    pack.set(bytes, at + 4);
    at += 4 + bytes.byteLength;
  }
  const answer = new Response(pack, {
    status: 200,
    headers: {
      'Content-Type': 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      // Short at the edge, since a game taken down cannot be cleared out of every pack it was in
      'Cache-Control': 'public, max-age=86400, s-maxage=600'
    }
  });
  await putEdgeCache(context, cacheKey, answer.clone());
  return answer;
}

async function handleUpdate(context, id) {
  const { request: req, env } = context;
  const guard = guardMutation(req, env);
  if (guard) return guard;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const { parsed, error: bodyErr } = await readJson(req, MAX_GAME_REQUEST_BYTES);
  if (bodyErr) return bodyErr;
  const owned = await loadOwnedGame(db, id, parsed.creatorKey);
  if (owned.error) return owned.error;
  const limited = await rateLimit(db, req, env, 'game-update', MAX_UPDATES_PER_HOUR);
  if (limited) return limited;

  const row = owned.row;
  const meta = readMeta(parsed, row);
  const now = Date.now();
  let visibility = row.visibility;
  let listedAt = row.listed_at;
  if (parsed.requestListing === true && (visibility === 'unlisted')) {
    visibility = listingStateFor(true, env);
    if (visibility === 'listed') listedAt = now;
  } else if (parsed.requestListing === false && visibility !== 'rejected') {
    visibility = 'unlisted';
  }

  const hasNewFile = (typeof parsed.payload === 'string' && parsed.payload) || typeof parsed.html === 'string';
  const file = hasNewFile ? await prepareGameFile(parsed) : null;
  if (file?.error) return file.error;
  let twin = null;
  if (visibility !== 'unlisted' && visibility !== 'rejected' && (file || row.visibility === 'unlisted')) {
    twin = await galleryTwin(db, file ? file.buildHash : row.build_hash, owned.identity.keyHash);
    if (twin) visibility = 'unlisted';
  }

  // The week's theme: a gallery game can join the week running now, or leave it while that
  // week runs. An entry to a past week stays where it is, so the archive does not change.
  const current = currentJam(now);
  let jamId = row.jam || null;
  if (parsed.enterJam === true && !jamId && visibility !== 'unlisted' && visibility !== 'rejected' && current) {
    jamId = current.id;
  } else if ((parsed.enterJam === false || visibility === 'unlisted') && jamId && current && jamId === current.id) {
    jamId = null;
  }

  // A game that leaves the gallery loses its pick, as when a moderator unlists it, so a game
  // listed again later does not come back as an old pick nobody looked at again.
  const keepPick = visibility === 'listed' ? 1 : 0;
  try {
    if (file) {
      const refused = await refusedByModerator(db, owned.identity.creatorId, file.buildHash);
      if (refused) return refused;
      const update = db
        .prepare(
          'UPDATE games SET title = ?, author = ?, tool = ?, description = ?, has_scores = ?, live = ?, visibility = ?, listed_at = ?, jam = ?, prompt = ?, remixable = ?, ' +
          'byte_size = ?, stored_bytes = ?, build_hash = ?, ' +
          'version = CASE WHEN build_hash = ? THEN version ELSE version + 1 END, ' +
          // A pick was for the game a moderator played: a new file needs a new look.
          'picked_at = CASE WHEN build_hash = ? AND ? = 1 THEN picked_at ELSE NULL END, ' +
          'pick_note = CASE WHEN build_hash = ? AND ? = 1 THEN pick_note ELSE NULL END, updated_at = ? WHERE id = ?'
        )
        .bind(meta.title, meta.author, meta.tool, meta.description, meta.hasScores, meta.live, visibility, listedAt, jamId, meta.prompt || null, meta.remixable,
          file.byteSize, file.stored.byteLength, file.buildHash, file.buildHash, file.buildHash, keepPick, file.buildHash, keepPick, now, id);
      await db.batch([update, db.prepare('INSERT OR REPLACE INTO game_files (game_id, payload) VALUES (?, ?)').bind(id, file.stored)]);
    } else {
      await db
        .prepare(
          'UPDATE games SET title = ?, author = ?, tool = ?, description = ?, has_scores = ?, live = ?, visibility = ?, listed_at = ?, jam = ?, prompt = ?, remixable = ?, ' +
          'picked_at = CASE WHEN ? = 1 THEN picked_at ELSE NULL END, pick_note = CASE WHEN ? = 1 THEN pick_note ELSE NULL END, updated_at = ? WHERE id = ?'
        )
        .bind(meta.title, meta.author, meta.tool, meta.description, meta.hasScores, meta.live, visibility, listedAt, jamId, meta.prompt || null, meta.remixable, keepPick, keepPick, now, id)
        .run();
    }
  } catch (_) {
    return jsonResponse({ error: 'Unable to save the game.' }, 503);
  }
  const newCover = await saveCoverIfValid(db, id, parsed.cover, now)
    || (!(Number(row.cover_version) > 0) && await saveCoverIfValid(db, id, parsed.card, now, true));

  await purgeGame(env, new URL(req.url).origin, id, { tools: [row.tool, meta.tool], creatorId: owned.identity.creatorId });
  const fresh = await db.prepare(`SELECT ${SINGLE_GAME_COLUMNS} FROM games WHERE id = ?`).bind(id).first();
  if (newCover || ['title', 'author', 'description', 'prompt', 'build_hash'].some((k) => (fresh?.[k] || '') !== (row[k] || ''))) {
    await db.prepare('UPDATE games SET changed_at = ? WHERE id = ?').bind(now, id).run();
  }
  return jsonResponse({ ok: true, game: publicGame(fresh), ...(twin && { twin: twin.title }) });
}

async function handleDelete(context, id) {
  const { request: req, env } = context;
  const guard = guardMutation(req, env, { rateSalt: false });
  if (guard) return guard;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const { parsed, error: bodyErr } = await readJson(req, SMALL_BODY_BYTES);
  if (bodyErr) return bodyErr;
  const owned = await loadOwnedGame(db, id, parsed.creatorKey);
  if (owned.error) return owned.error;
  try {
    await db.batch([
      db.prepare('DELETE FROM games WHERE id = ?').bind(id),
      db.prepare('DELETE FROM game_likes WHERE game_id = ?').bind(id),
      db.prepare('DELETE FROM game_reports WHERE game_id = ?').bind(id),
      db.prepare('DELETE FROM best_daily_scores WHERE game_id = ?').bind(`u:${id}`)
    ]);
  } catch (_) {
    return jsonResponse({ error: 'Unable to delete the game.' }, 503);
  }
  const { origin } = new URL(req.url);
  await purgeGame(env, origin, id, { tools: [owned.row.tool], creatorId: owned.identity.creatorId });
  await purgeEdgeCacheUrls(env, gameFileCacheUrls(origin, owned.row));
  return jsonResponse({ ok: true, deleted: id });
}

/* ------------------------------------------------------------------ plays, likes, reports */

// Per-isolate throttle: one counted play per IP and game per 10 minutes, at no database cost.
const recentPlays = new Map();
const PLAY_THROTTLE_MS = 10 * 60 * 1000;

/** A play is counted, and a game with a score board hands out the run's ticket in the same answer. */
async function handlePlay(context, id) {
  const { request: req, env } = context;
  if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Cross-origin requests are not permitted.' }, 403);
  const { db, error } = dbOrError(env);
  if (error) return error;
  const { parsed } = await readJson(req, SMALL_BODY_BYTES);
  const run = typeof parsed?.deviceId === 'string' && !guardMutation(req, env) && !enforceEdgeSecrets(req, env, { runHmac: true })
    ? await runTicketFor(req, env, db, id, parsed.deviceId.trim())
    : null;
  const answer = (more) => jsonResponse({ ok: true, ...more, ...(run?.ticket && { ticket: run.ticket }) });

  const ipKey = `${getClientIp(req, env)}:${id}`;
  const now = Date.now();
  const last = recentPlays.get(ipKey);
  if (last && now - last < PLAY_THROTTLE_MS) return answer({ counted: false });
  recentPlays.set(ipKey, now);
  if (recentPlays.size > 5000) recentPlays.delete(recentPlays.keys().next().value);

  const row = await db.prepare("SELECT plays FROM games WHERE id = ? AND status = 'active'").bind(id).first();
  if (!row) return jsonResponse({ error: 'Game not found.' }, 404);
  const plays = Number(row.plays) || 0;
  let step = 1;
  if (plays >= EXACT_PLAY_COUNT_LIMIT) {
    if (Math.random() >= 1 / PLAY_SAMPLE_RATE) return answer({ counted: true, sampled: true });
    step = PLAY_SAMPLE_RATE;
  }
  try {
    await db.prepare('UPDATE games SET plays = plays + ? WHERE id = ?').bind(step, id).run();
  } catch (_) {}
  return answer({ counted: true });
}

async function handleLike(context, id) {
  const { request: req, env } = context;
  const guard = guardMutation(req, env);
  if (guard) return guard;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const { parsed, error: bodyErr } = await readJson(req, SMALL_BODY_BYTES);
  if (bodyErr) return bodyErr;
  const deviceId = typeof parsed.deviceId === 'string' ? parsed.deviceId.trim() : '';
  if (!DEVICE_ID_RE.test(deviceId)) return jsonResponse({ error: 'Invalid deviceId.' }, 400);

  const game = await db.prepare("SELECT id FROM games WHERE id = ? AND status = 'active'").bind(id).first();
  if (!game) return jsonResponse({ error: 'Game not found.' }, 404);

  const limited = await rateLimit(db, req, env, 'game-like', MAX_LIKES_PER_HOUR);
  if (limited) return limited;

  const ipHash = await hashClientIp(getClientIp(req, env), env, { scope: 'like', includeHour: false, req });
  const voterHash = await sha256Base64Url(`${ipHash}:${deviceId}`, 24);
  const ins = await db
    .prepare('INSERT OR IGNORE INTO game_likes (game_id, voter_hash, created_at) VALUES (?, ?, ?)')
    .bind(id, voterHash, Date.now())
    .run();
  const added = Number(ins?.meta?.changes || 0) > 0;
  if (added) {
    await db.prepare('UPDATE games SET likes = likes + 1 WHERE id = ?').bind(id).run();
  }
  const row = await db.prepare('SELECT likes FROM games WHERE id = ?').bind(id).first();
  return jsonResponse({ ok: true, liked: true, added, likes: Number(row?.likes) || 0 });
}

/**
 * Games that ship with the site have no row of their own, so their likes are the votes themselves.
 * The number is kept beside them, so the many who only look read one row.
 */
async function handleBuiltinLike(context, slug) {
  const { request: req, env } = context;
  const post = req.method.toUpperCase() === 'POST';
  if (post) {
    const guard = guardMutation(req, env);
    if (guard) return guard;
  }
  const { db, error } = dbOrError(env);
  if (error) return error;
  const id = `b:${slug}`;
  if (post) {
    const { parsed, error: bodyErr } = await readJson(req, SMALL_BODY_BYTES);
    if (bodyErr) return bodyErr;
    const deviceId = typeof parsed.deviceId === 'string' ? parsed.deviceId.trim() : '';
    if (!DEVICE_ID_RE.test(deviceId)) return jsonResponse({ error: 'Invalid deviceId.' }, 400);
    const limited = await rateLimit(db, req, env, 'game-like', MAX_LIKES_PER_HOUR);
    if (limited) return limited;
    const ipHash = await hashClientIp(getClientIp(req, env), env, { scope: 'like', includeHour: false, req });
    const voterHash = await sha256Base64Url(`${ipHash}:${deviceId}`, 24);
    const off = parsed.on === false;
    const vote = await (off
      ? db.prepare('DELETE FROM game_likes WHERE game_id = ? AND voter_hash = ?').bind(id, voterHash)
      : db.prepare('INSERT OR IGNORE INTO game_likes (game_id, voter_hash, created_at) VALUES (?, ?, ?)').bind(id, voterHash, Date.now())
    ).run();
    // One up or down: counting them all again would read every vote the game ever got
    if (Number(vote?.meta?.changes || 0) > 0) {
      await db
        .prepare('INSERT INTO meta_counters (key, val) VALUES (?, MAX(0, ?)) ON CONFLICT(key) DO UPDATE SET val = MAX(0, val + ?)')
        .bind(`likes:${id}`, off ? -1 : 1, off ? -1 : 1)
        .run();
    }
  }
  const row = await db.prepare('SELECT val FROM meta_counters WHERE key = ?').bind(`likes:${id}`).first();
  return jsonResponse({ ok: true, likes: Number(row?.val) || 0 });
}

async function handleReport(context, id) {
  const { request: req, env } = context;
  const guard = guardMutation(req, env);
  if (guard) return guard;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const { parsed, error: bodyErr } = await readJson(req, SMALL_BODY_BYTES);
  if (bodyErr) return bodyErr;

  const game = await db.prepare("SELECT id, visibility, creator_id, tool FROM games WHERE id = ? AND status = 'active'").bind(id).first();
  if (!game) return jsonResponse({ error: 'Game not found.' }, 404);
  const limited = await rateLimit(db, req, env, 'game-report', MAX_REPORTS_PER_HOUR);
  if (limited) return limited;

  const ipHash = await hashClientIp(getClientIp(req, env), env, { scope: 'game-report', includeHour: false, req });
  const reason = cleanText(parsed.reason, 200, '');
  const ins = await db
    .prepare('INSERT OR IGNORE INTO game_reports (game_id, ip_hash, reason, created_at) VALUES (?, ?, ?, ?)')
    .bind(id, ipHash, reason, Date.now())
    .run();
  if (Number(ins?.meta?.changes || 0) === 0) {
    return jsonResponse({ ok: true, duplicate: true });
  }
  const count = await db.prepare('SELECT COUNT(*) AS n FROM game_reports WHERE game_id = ?').bind(id).first();
  const reports = Number(count?.n) || 0;
  // Reports never delete a game. At the threshold a listed game leaves the gallery and waits
  // for a moderator; it stays playable by its own link until a person decides.
  const delist = reports >= REPORT_DELIST_THRESHOLD && game.visibility === 'listed';
  await db
    .prepare(`UPDATE games SET report_count = ?${delist ? ", visibility = 'pending'" : ''} WHERE id = ?`)
    .bind(reports, id)
    .run();
  if (delist) await purgeGame(env, new URL(req.url).origin, id, { tools: [game.tool], creatorId: game.creator_id || '' });
  return jsonResponse({ ok: true, reports, sentToReview: reports >= REPORT_DELIST_THRESHOLD });
}

/* ------------------------------------------------------------------ daily board */

async function handleBoard(context, id) {
  const { request: req, env } = context;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const origin = new URL(req.url).origin;
  const day = utcDay();
  const cacheKey = `${gameCacheUrls(origin, id).board}?day=${day}`;
  const cached = await matchEdgeCache(env, cacheKey);
  if (cached) return forBrowser(cached);
  const body = { ok: true, day, scores: await dayBoard(db, id, day) };
  const cc = `public, max-age=${BOARD_CACHE_SECONDS}, s-maxage=${BOARD_CACHE_SECONDS}`;
  await putEdgeCache(context, cacheKey, jsonResponse(body, 200, { 'Cache-Control': cc }));
  return jsonResponse(body, 200, { 'Cache-Control': BROWSER_NO_STORE_COPY });
}

async function handleRun(context, id) {
  const { request: req, env } = context;
  const guard = guardMutation(req, env) || enforceEdgeSecrets(req, env, { runHmac: true });
  if (guard) return guard;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const { parsed, error: bodyErr } = await readJson(req, SMALL_BODY_BYTES);
  if (bodyErr) return bodyErr;
  const deviceId = typeof parsed.deviceId === 'string' ? parsed.deviceId.trim() : '';
  const { refused, ...run } = await runTicketFor(req, env, db, id, deviceId);
  return refused || jsonResponse({ ok: true, ...run });
}

/** The game when it keeps a board: one of the site's small games, or one that a player published. */
const scoredGame = (db, id) => (SMALL_SCORES.has(id) ? { id } : db.prepare("SELECT id FROM games WHERE id = ? AND status = 'active' AND has_scores = 1").bind(id).first());

/** The signed start of a run, without which no score is taken; `refused` is the answer that says why there is none. */
async function runTicketFor(req, env, db, id, deviceId) {
  if (!DEVICE_ID_RE.test(deviceId)) return { refused: jsonResponse({ error: 'Invalid deviceId.' }, 400) };
  const game = await scoredGame(db, id);
  if (!game) return { refused: jsonResponse({ error: 'This game has no score board.' }, 404) };
  const limited = await rateLimit(db, req, env, 'game-run', MAX_RUN_TICKETS_PER_HOUR);
  if (limited) return { refused: limited };
  const issuedAt = Date.now();
  return { ticket: await signRunTicket(getRunHmacSecret(env, req), id, deviceId, issuedAt), issuedAt };
}

async function handleScore(context, id) {
  const { request: req, env } = context;
  const guard = guardMutation(req, env) || enforceEdgeSecrets(req, env, { runHmac: true });
  if (guard) return guard;
  const { db, error } = dbOrError(env);
  if (error) return error;
  const { parsed, error: bodyErr } = await readJson(req, SMALL_BODY_BYTES);
  if (bodyErr) return bodyErr;

  const score = parsed.score;
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > (SMALL_SCORES.get(id) || MAX_GAME_SCORE)) {
    return jsonResponse({ error: 'Score must be a whole number above zero, and one that the game can give.' }, 400);
  }
  const deviceId = typeof parsed.deviceId === 'string' ? parsed.deviceId.trim() : '';
  if (!DEVICE_ID_RE.test(deviceId)) return jsonResponse({ error: 'Invalid deviceId.' }, 400);
  const name = cutLine(cleanName(parsed.name, 'Player'), 24);
  const ticketProblem = await checkRunTicket(getRunHmacSecret(env, req), parsed.ticket, id, deviceId);
  if (ticketProblem) return jsonResponse({ error: ticketProblem }, 403);

  const game = await scoredGame(db, id);
  if (!game) return jsonResponse({ error: 'This game has no score board.' }, 404);

  const limited = await rateLimit(db, req, env, 'game-score', MAX_SCORE_POSTS_PER_HOUR);
  if (limited) return limited;

  const day = utcDay();
  const now = Date.now();
  const res = await db
    .prepare(
      'INSERT INTO best_daily_scores (game_id, seed, device_id, player_name, score, achieved_at) VALUES (?, ?, ?, ?, ?, ?) ' +
      'ON CONFLICT(game_id, seed, device_id) DO UPDATE SET score = excluded.score, player_name = excluded.player_name, achieved_at = excluded.achieved_at ' +
      'WHERE excluded.score > best_daily_scores.score'
    )
    .bind(`u:${id}`, day, deviceId, name, score, now)
    .run();
  const improved = Number(res?.meta?.changes || 0) > 0;
  if (improved) {
    // The game's page brings the board along, so it goes too: whoever reloads has to find their score
    const { board, page } = gameCacheUrls(new URL(req.url).origin, id);
    await purgeEdgeCacheUrls(env, [`${board}?day=${day}`, page]);
  }
  if (Math.random() < 0.02) {
    const cutoff = utcDay(now - 7 * 86400000);
    db.prepare('DELETE FROM best_daily_scores WHERE game_id = ? AND seed < ?').bind(`u:${id}`, cutoff).run().catch(() => {});
  }
  return jsonResponse({ ok: true, improved, day });
}

/* ------------------------------------------------------------------ router */

function notFound() {
  return jsonResponse({ error: 'Not found.' }, 404);
}

export async function onRequest(context) {
  const method = context.request.method.toUpperCase();
  const parts = routeParts(context);

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { Allow: 'GET, POST, PUT, DELETE, OPTIONS' } });
  }

  try {
    if (parts.length === 0) {
      if (method === 'GET') return await handleGallery(context);
      if (method === 'POST') return await handlePublish(context);
      return jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    if (parts.length === 1 && parts[0] === 'tools') {
      return method === 'GET' ? await handleTools(context) : jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    if (parts.length === 1 && parts[0] === 'covers') {
      return method === 'GET' ? await handleCovers(context) : jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    if (parts.length === 1 && parts[0] === 'mine') {
      return method === 'POST' ? await handleMine(context) : jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    const id = parts[0];
    if (parts.length === 2 && parts[1] === 'like' && BUILTIN_GAME_IDS.has(id)) {
      return method === 'GET' || method === 'POST' ? await handleBuiltinLike(context, id) : jsonResponse({ error: 'Method not allowed.' }, 405);
    }
    if (parts.length === 2 && SMALL_SCORES.has(id)) {
      if (parts[1] === 'board' && method === 'GET') return await handleBoard(context, id);
      if (parts[1] === 'run' && method === 'POST') return await handleRun(context, id);
      if (parts[1] === 'score' && method === 'POST') return await handleScore(context, id);
      return notFound();
    }
    if (!GAME_ID_RE.test(id)) return notFound();

    if (parts.length === 1) {
      if (method === 'GET') return await handleGetGame(context, id);
      if (method === 'PUT') return await handleUpdate(context, id);
      if (method === 'DELETE') return await handleDelete(context, id);
      return jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    if (parts.length === 2) {
      const action = parts[1];
      if (action === 'payload' && method === 'GET') return await handlePayload(context, id);
      if (action === 'cover' && method === 'GET') return await handleCover(context, id);
      if (action === 'board' && method === 'GET') return await handleBoard(context, id);
      if (method === 'POST') {
        if (action === 'play') return await handlePlay(context, id);
        if (action === 'like') return await handleLike(context, id);
        if (action === 'report') return await handleReport(context, id);
        if (action === 'run') return await handleRun(context, id);
        if (action === 'score') return await handleScore(context, id);
      }
    }
    return notFound();
  } catch (_) {
    return jsonResponse({ error: 'Something went wrong on the server.' }, 500);
  }
}

export function __resetGamesStateForTests() {
  recentPlays.clear();
}

export { CREATOR_KEY_RE };
