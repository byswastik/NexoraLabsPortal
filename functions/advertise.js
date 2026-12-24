/**
 * Cloudflare Pages Function: `/advertise` — the page that sells the sponsor banner, prerendered
 * with its own title, words and live 30-day banner numbers for people and search engines.
 */

import { keptPage, serveShell } from '../shared/page-shell.js';
import { ADVERTISE_PAGE, renderAdvertiseArticle } from '../shared/advertise-page.js';
import { utcDay } from '../shared/games-core.js';

const CACHE_SECONDS = 3600;

export async function onRequestGet(context) {
  const origin = new URL(context.request.url).origin;
  const kept = await keptPage(context, `${origin}/advertise#shell`);
  if (kept) return kept;
  let stats = null;
  const db = context?.env?.DB;
  if (db) {
    try {
      const since = utcDay(Date.now() - 29 * 86400000);
      const row = await db.prepare('SELECT COALESCE(SUM(views), 0) AS views, COALESCE(SUM(clicks), 0) AS clicks FROM sponsor_stats WHERE day >= ?').bind(since).first();
      stats = { days: 30, bannerViews: Number(row?.views) || 0, bannerClicks: Number(row?.clicks) || 0 };
    } catch (_) {
      stats = null;
    }
  }
  return serveShell(context, {
    cacheKey: `${origin}/advertise#shell`,
    cacheControl: `public, max-age=300, s-maxage=${CACHE_SECONDS}`,
    title: ADVERTISE_PAGE.title,
    description: ADVERTISE_PAGE.description,
    robots: 'index, follow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: ADVERTISE_PAGE.heading,
      url: `${origin}/advertise`,
      description: ADVERTISE_PAGE.description
    },
    prerender: renderAdvertiseArticle({ stats }),
    page: 'advertise'
  });
}
