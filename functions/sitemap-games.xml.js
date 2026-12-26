/**
 * Cloudflare Pages Function: `/sitemap-games.xml` — a sitemap built live from the gallery, so a
 * game a person approves is in front of search engines within the hour without a rebuild.
 * Lists the gallery, every tool page that has games, every approved game (with its cover picture
 * in an image sitemap entry), every maker with an approved game, this week's theme and each past
 * theme week that has an approved entry. Only approved games appear.
 */

import { coverUrlFor } from '../shared/games-core.js';
import { escapeHtmlAttr } from '../shared/page-shell.js';
import { TOOL_PAGES } from '../shared/tool-pages.js';
import { currentJam, jamById } from '../shared/jams.js';

const MAX_GAMES = 5000;
const CACHE_SECONDS = 3600;

function isoDate(ms) {
  const n = Number(ms);
  return new Date(Number.isFinite(n) && n > 0 ? n : Date.now()).toISOString().slice(0, 10);
}

export async function onRequestGet(context) {
  const origin = new URL(context.request.url).origin;
  const db = context?.env?.DB;
  let games = [];
  if (db) {
    try {
      const res = await db
        .prepare("SELECT id, title, tool, creator_id, updated_at, cover_version, jam FROM games WHERE visibility = 'listed' AND status = 'active' ORDER BY listed_at DESC LIMIT ?")
        .bind(MAX_GAMES)
        .all();
      games = res?.results || [];
    } catch (_) {
      games = [];
    }
  }

  const e = escapeHtmlAttr;
  const newest = games.reduce((m, g) => Math.max(m, Number(g.updated_at) || 0), 0);
  const urls = [];
  urls.push(`  <url><loc>${e(origin)}/advertise</loc><changefreq>monthly</changefreq><priority>0.3</priority></url>`);
  urls.push(`  <url><loc>${e(origin)}/explore</loc><lastmod>${isoDate(newest)}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`);

  if (new Set(games.map((g) => g.tool)).size > 1) {
    urls.push(`  <url><loc>${e(origin)}/best-ai-for-games</loc><lastmod>${isoDate(newest)}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`);
  }

  const now = Date.now();
  const week = currentJam(now);
  if (week) urls.push(`  <url><loc>${e(origin)}/jam</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
  const pastWeeks = new Map();
  for (const g of games) {
    if (!g.jam || g.jam === week?.id || !jamById(String(g.jam), now)) continue;
    pastWeeks.set(g.jam, Math.max(pastWeeks.get(g.jam) || 0, Number(g.updated_at) || 0));
  }
  for (const [id, t] of pastWeeks) {
    urls.push(`  <url><loc>${e(origin)}/jam/${e(id)}</loc><lastmod>${isoDate(t)}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>`);
  }

  const tools = new Map();
  const creators = new Map();
  for (const g of games) {
    const t = Number(g.updated_at) || 0;
    tools.set(g.tool, Math.max(tools.get(g.tool) || 0, t));
    creators.set(g.creator_id, Math.max(creators.get(g.creator_id) || 0, t));
  }
  for (const [tool, t] of tools) {
    if (!Object.prototype.hasOwnProperty.call(TOOL_PAGES, tool)) continue;
    urls.push(`  <url><loc>${e(origin)}/made-with/${e(tool)}</loc><lastmod>${isoDate(t)}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`);
  }
  for (const g of games) {
    const cover = coverUrlFor(g);
    const image = cover
      ? `<image:image><image:loc>${e(origin + cover)}</image:loc><image:title>${e(g.title)}</image:title></image:image>`
      : '';
    urls.push(`  <url><loc>${e(origin)}/g/${e(g.id)}</loc><lastmod>${isoDate(g.updated_at)}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority>${image}</url>`);
  }
  for (const [id, t] of creators) {
    urls.push(`  <url><loc>${e(origin)}/u/${e(id)}</loc><lastmod>${isoDate(t)}</lastmod><changefreq>weekly</changefreq><priority>0.5</priority></url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`;
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, max-age=${CACHE_SECONDS}, s-maxage=${CACHE_SECONDS}`,
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
