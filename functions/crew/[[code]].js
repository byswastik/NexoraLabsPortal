/**
 * Cloudflare Pages Function: `/crew/:code`, the link a player sends to friends. A chat shows who is asking
 * and today's game before anybody opens it; the page itself is the home page with the invite open
 * (portal/pages/Home.js). Only people with the link should find it, so it is kept out of search.
 */

import { escapeHtmlAttr, keptPage, serveShell, splitLanguage } from '../../shared/page-shell.js';
import { todaysGameId } from '../../shared/today-order.js';
import { invitePreview } from '../../shared/crew-table.js';

export async function onRequestGet(context) {
  const raw = context?.params?.code;
  const code = String((Array.isArray(raw) ? raw[0] : raw) || '');
  const { origin, pathname } = new URL(context.request.url);
  const kept = await keptPage(context, `${origin}/crew/${encodeURIComponent(code)}`);
  if (kept) return kept;
  const db = context?.env?.DB;
  let name = '';
  if (db && /^[A-Za-z0-9_-]{10}$/.test(code)) {
    // Without an answer the page still opens, and says itself whether the crew is there
    const crew = await db.prepare('SELECT name FROM crews WHERE code = ?').bind(code).first().catch(() => null);
    name = crew?.name || '';
  }
  const { title, line } = invitePreview(splitLanguage(pathname).lang, name);
  return serveShell(context, {
    cacheKey: `${origin}/crew/${encodeURIComponent(code)}`,
    cacheControl: 'public, max-age=300, s-maxage=300',
    title: `${title} | NexoraPlay`,
    description: line,
    robots: 'noindex, nofollow',
    image: `${origin}/og/${todaysGameId()}.jpg`,
    page: 'home',
    prerender: `<article class="prerender-page"><h1>${escapeHtmlAttr(title)}</h1><p>${escapeHtmlAttr(line)}</p></article>`
  });
}
