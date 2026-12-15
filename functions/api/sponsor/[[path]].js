/**
 * Cloudflare Pages Function: `/api/sponsor/*` — counts for sponsor banners.
 *
 *  POST /api/sponsor/event  { campaign, placement, type: 'view' | 'click' }
 *       Adds to the day's count. Only ids listed in shared/sponsor-campaigns.js are accepted.
 *       No cookie, no visitor id, nothing stored about the visitor: the address is only used,
 *       hashed, by the shared rate limit.
 *  GET  /api/sponsor/stats
 *       Public totals for the last 30 days (banner views and clicks, all campaigns together),
 *       which the /advertise page shows to people thinking of buying a banner.
 *
 * Per-campaign numbers for a sponsor's report are at GET /api/admin/sponsors (admin token).
 */

import {
  checkAndIncrementRateLimit,
  getClientIp,
  isAllowedOrigin,
  jsonResponse,
  matchEdgeCache,
  putEdgeCache,
  readBodyWithLimit
} from '../../../shared/edge-security.js';
import { utcDay } from '../../../shared/games-core.js';
import { SPONSOR_PLACEMENTS, knownCampaignIds } from '../../../shared/sponsor-campaigns.js';

/** The browser sends 1 in VIEW_SAMPLE views; each one counts for VIEW_SAMPLE. */
export const VIEW_SAMPLE = 10;
const MAX_EVENTS_PER_HOUR = 240;
const STATS_DAYS = 30;
const STATS_CACHE_SECONDS = 600;

function parts(context) {
  const p = context?.params?.path;
  if (Array.isArray(p)) return p.map(String);
  return new URL(context.request.url).pathname.replace(/^\/api\/sponsor\/?/, '').split('/').filter(Boolean);
}

async function handleEvent(context) {
  const { request: req, env } = context;
  if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Cross-origin requests are not permitted.' }, 403);
  const db = env?.DB;
  if (!db) return jsonResponse({ ok: false }, 503);
  const body = await readBodyWithLimit(req, 512);
  if (!body.ok) return jsonResponse({ error: body.error }, body.status);
  let parsed;
  try {
    parsed = JSON.parse(body.text);
  } catch (_) {
    return jsonResponse({ error: 'Malformed JSON body.' }, 400);
  }
  const campaign = String(parsed?.campaign || '');
  const placement = String(parsed?.placement || '');
  const type = parsed?.type === 'click' ? 'click' : parsed?.type === 'view' ? 'view' : '';
  if (!type || !SPONSOR_PLACEMENTS.includes(placement) || !knownCampaignIds().has(campaign)) {
    return jsonResponse({ error: 'Unknown banner.' }, 400);
  }
  try {
    const limit = await checkAndIncrementRateLimit(db, getClientIp(req, env), env, { scope: 'sponsor-event', maxPerHour: MAX_EVENTS_PER_HOUR, req });
    // Over the limit: answer as if counted, so a script learns nothing, but count nothing.
    if (!limit.allowed) return jsonResponse({ ok: true }, 202);
  } catch (_) {
    return jsonResponse({ ok: false }, 503);
  }
  const views = type === 'view' ? VIEW_SAMPLE : 0;
  const clicks = type === 'click' ? 1 : 0;
  try {
    await db
      .prepare('INSERT INTO sponsor_stats (day, campaign, placement, views, clicks) VALUES (?, ?, ?, ?, ?) ON CONFLICT(day, campaign, placement) DO UPDATE SET views = views + excluded.views, clicks = clicks + excluded.clicks')
      .bind(utcDay(), campaign, placement, views, clicks)
      .run();
  } catch (_) {
    return jsonResponse({ ok: false }, 503);
  }
  return jsonResponse({ ok: true }, 202);
}

async function handleStats(context) {
  const { request: req, env } = context;
  const db = env?.DB;
  if (!db) return jsonResponse({ ok: false, error: 'Not available yet.' }, 503);
  const cacheKey = `${new URL(req.url).origin}/api/sponsor/stats`;
  const cached = await matchEdgeCache(env, cacheKey);
  if (cached) return cached;
  const since = utcDay(Date.now() - (STATS_DAYS - 1) * 86400000);
  let row;
  try {
    row = await db.prepare('SELECT COALESCE(SUM(views), 0) AS views, COALESCE(SUM(clicks), 0) AS clicks FROM sponsor_stats WHERE day >= ?').bind(since).first();
  } catch (_) {
    return jsonResponse({ ok: false, error: 'Not available yet.' }, 503);
  }
  const body = { ok: true, days: STATS_DAYS, since, bannerViews: Number(row?.views) || 0, bannerClicks: Number(row?.clicks) || 0 };
  const res = jsonResponse(body, 200, { 'Cache-Control': `public, max-age=${STATS_CACHE_SECONDS}, s-maxage=${STATS_CACHE_SECONDS}` });
  await putEdgeCache(context, cacheKey, res.clone());
  return res;
}

export async function onRequest(context) {
  const method = context.request.method.toUpperCase();
  const p = parts(context);
  if (p.length === 1 && p[0] === 'event' && method === 'POST') return handleEvent(context);
  if (p.length === 1 && p[0] === 'stats' && method === 'GET') return handleStats(context);
  return jsonResponse({ error: 'Not found.' }, 404);
}
