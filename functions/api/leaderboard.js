/**
 * Cloudflare Pages Function: `/api/leaderboard`
 *
 * Edge D1 Global & Daily Leaderboard Query Endpoint ($0.00 Forever Tier):
 *  - GET /api/leaderboard?gameId=<slug>&scope=all|daily&limit=10
 *      Clamps `limit` to 1..25. Queries materialized `best_scores` / `best_daily_scores`
 *      PK-indexed tables (O(limit) row reads on D1 Free Tier, exact `achieved_at` tiebreak).
 *      Returns honest HTTP 503 (`Cache-Control: no-store`) when DB is unbound unless
 *      `env.ALLOW_EPHEMERAL_FALLBACK === 'true'`.
 */

import { jsonResponse as baseJsonResponse } from '../../shared/edge-security.js';

const GAME_ID_RE = /^[a-z0-9-]{2,40}$/;
export const LEADERBOARD_CACHE_CONTROL = 'public, max-age=30, s-maxage=60, stale-while-revalidate=120';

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
  const todayUtc = new Date().toISOString().slice(0, 10);

  const db = context?.env?.DB || null;
  const allowFallback = context?.env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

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
        ok: false,
        fallback: true,
        error: 'Unable to query global leaderboard in Cloudflare D1.'
      },
      503,
      { 'Cache-Control': 'no-store' }
    );
  }
}
