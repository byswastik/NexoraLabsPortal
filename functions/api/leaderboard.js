/**
 * Cloudflare Pages Function: `/api/leaderboard`
 *
 * Edge D1 Global & Daily Leaderboard Query Endpoint ($0.00 Forever Tier):
 *  - GET /api/leaderboard?gameId=<slug>&scope=all|daily&limit=10
 *      Clamps `limit` to 1..25, issues ZERO D1 writes, and caches responses in
 *      `caches.default` (45-60s TTL) keyed by normalized query bucket (`10` | `25`).
 *      Caches are purged cleanly by `/api/scores` when Top 10 / Top 25 rankings change.
 */

import {
  jsonResponse as baseJsonResponse,
  getLeaderboardCacheUrl,
  matchEdgeCache,
  putEdgeCache
} from '../../shared/edge-security.js';

const GAME_ID_RE = /^[a-z0-9-]{2,40}$/;
export const LEADERBOARD_CACHE_CONTROL = 'public, max-age=45, s-maxage=60';

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return baseJsonResponse(body, status, {
    'Access-Control-Allow-Origin': '*',
    ...extraHeaders
  });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const gameId = (url.searchParams.get('gameId') || '').trim();
  if (!GAME_ID_RE.test(gameId)) {
    return jsonResponse(
      { error: 'Invalid or missing gameId (must match [a-z0-9-]{2,40}).' },
      400,
      { 'Cache-Control': 'no-store' }
    );
  }

  const rawScope = (url.searchParams.get('scope') || 'all').trim().toLowerCase();
  const scope = rawScope === 'daily' ? 'daily' : 'all';

  const rawLimit = Number.parseInt(url.searchParams.get('limit') || '10', 10);
  const limit = Number.isFinite(rawLimit) ? Math.min(25, Math.max(1, rawLimit)) : 10;
  const limitBucket = limit <= 10 ? 10 : 25;
  const todayUtc = new Date().toISOString().slice(0, 10);

  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!db) {
    if (!allowFallback) {
      return jsonResponse(
        {
          ok: false,
          fallback: true,
          error: 'Global leaderboard D1 binding is not configured.'
        },
        503,
        { 'Cache-Control': 'no-store' }
      );
    }

    return jsonResponse(
      {
        ok: true,
        mode: 'local-fallback',
        gameId,
        scope,
        ...(scope === 'daily' ? { date: todayUtc } : {}),
        entries: []
      },
      200,
      { 'Cache-Control': 'no-store' }
    );
  }

  const cacheKeyUrl = getLeaderboardCacheUrl(url.origin, gameId, scope, limitBucket, todayUtc);
  const cached = await matchEdgeCache(env, cacheKeyUrl);
  if (cached) {
    if (limit === limitBucket) {
      const headers = new Headers(cached.headers);
      headers.set('Cache-Control', LEADERBOARD_CACHE_CONTROL);
      headers.set('X-Cache', 'HIT');
      return new Response(cached.body, { status: cached.status, headers });
    }
    try {
      const cachedData = await cached.json();
      const slicedEntries = Array.isArray(cachedData?.entries) ? cachedData.entries.slice(0, limit) : [];
      return jsonResponse(
        {
          ...cachedData,
          entries: slicedEntries
        },
        200,
        {
          'Cache-Control': LEADERBOARD_CACHE_CONTROL,
          'X-Cache': 'HIT'
        }
      );
    } catch (_) {}
  }

  try {
    const sql = scope === 'daily'
      ? 'SELECT player_name, score, achieved_at AS created_at ' +
        'FROM best_daily_scores WHERE game_id = ? AND seed = ? ' +
        'ORDER BY score DESC, achieved_at ASC LIMIT ?'
      : 'SELECT player_name, score, achieved_at AS created_at ' +
        'FROM best_scores WHERE game_id = ? ' +
        'ORDER BY score DESC, achieved_at ASC LIMIT ?';

    const stmt = db.prepare(sql);
    const bound = scope === 'daily'
      ? stmt.bind(gameId, todayUtc, limitBucket)
      : stmt.bind(gameId, limitBucket);
    const result = await bound.all();
    const rows = Array.isArray(result?.results) ? result.results : [];

    const fullEntries = rows.map((row, idx) => ({
      rank: idx + 1,
      playerName: String(row.player_name || 'Player'),
      score: Number(row.score) || 0,
      createdAt: Number(row.created_at) || 0
    }));

    const fullPayload = {
      ok: true,
      mode: 'd1',
      gameId,
      scope,
      ...(scope === 'daily' ? { date: todayUtc } : {}),
      entries: fullEntries
    };

    await putEdgeCache(
      context,
      cacheKeyUrl,
      jsonResponse(fullPayload, 200, { 'Cache-Control': LEADERBOARD_CACHE_CONTROL })
    );

    const responsePayload = limit === limitBucket
      ? fullPayload
      : { ...fullPayload, entries: fullEntries.slice(0, limit) };

    return jsonResponse(
      responsePayload,
      200,
      {
        'Cache-Control': LEADERBOARD_CACHE_CONTROL,
        'X-Cache': 'MISS'
      }
    );
  } catch (err) {
    console.error(JSON.stringify({
      level: 'error',
      event: 'leaderboard_query_d1_error',
      gameId,
      scope,
      error: String(err?.message || err)
    }));
    return jsonResponse(
      {
        ok: false,
        fallback: true,
        error: 'Unable to query global leaderboard in Cloudflare D1.'
      },
      503,
      { 'Cache-Control': 'no-store' }
    );
  }
}
