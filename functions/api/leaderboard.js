/**
 * Cloudflare Pages Function: `/api/leaderboard`
 *
 * Edge D1 Global & Daily Leaderboard Query Endpoint ($0.00 Forever Tier):
 *  - GET /api/leaderboard?gameId=<slug>&scope=all|daily&limit=10
 *      Clamps `limit` to 1..25. When `scope === 'daily'`, filters `seed = <today UTC YYYY-MM-DD>`.
 *      Returns parameterized D1 results with edge `Cache-Control` headers, or
 *      `{ ok: true, mode: 'local-fallback', entries: [] }` when `env.DB` is unbound.
 */

const GAME_ID_RE = /^[a-z0-9-]{2,40}$/;
export const LEADERBOARD_CACHE_CONTROL = 'public, max-age=60, s-maxage=120, stale-while-revalidate=600';

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
      ...extraHeaders
    }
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
  const todayUtc = new Date().toISOString().slice(0, 10);

  const db = context?.env?.DB || null;
  if (!db) {
    console.log(JSON.stringify({
      level: 'info',
      event: 'leaderboard_local_fallback',
      gameId,
      scope,
      limit
    }));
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
      { 'Cache-Control': LEADERBOARD_CACHE_CONTROL }
    );
  }

  try {
    const sql = scope === 'daily'
      ? 'SELECT player_name, MAX(score) AS score, MAX(created_at) AS created_at ' +
        'FROM scores WHERE game_id = ? AND seed = ? GROUP BY player_name ' +
        'ORDER BY score DESC, created_at ASC LIMIT ?'
      : 'SELECT player_name, MAX(score) AS score, MAX(created_at) AS created_at ' +
        'FROM scores WHERE game_id = ? GROUP BY player_name ' +
        'ORDER BY score DESC, created_at ASC LIMIT ?';

    const stmt = db.prepare(sql);
    const bound = scope === 'daily'
      ? stmt.bind(gameId, todayUtc, limit)
      : stmt.bind(gameId, limit);
    const result = await bound.all();
    const rows = Array.isArray(result?.results) ? result.results : [];

    const entries = rows.map((row, idx) => ({
      rank: idx + 1,
      playerName: String(row.player_name || 'Player'),
      score: Number(row.score) || 0,
      createdAt: Number(row.created_at) || 0
    }));

    return jsonResponse(
      {
        ok: true,
        mode: 'd1',
        gameId,
        scope,
        ...(scope === 'daily' ? { date: todayUtc } : {}),
        entries
      },
      200,
      { 'Cache-Control': LEADERBOARD_CACHE_CONTROL }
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
}
