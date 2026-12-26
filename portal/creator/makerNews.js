/**
 * What happened to a maker's games since they last looked: plays, likes and remixes that came in, a
 * game that got into the gallery or was picked. Compared with the counts this browser saw last time,
 * so nothing about the maker is kept on the server. A maker's own plays are not news.
 */

import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { formatCount } from './creatorGamePanel.js';
import { peekCreatorKey, getCreatorId } from './creatorIdentity.js';
import { listMyGames } from './gamesApi.js';

const SEEN_KEY = 'nexora_maker_seen_v1';
const LATEST_KEY = 'nexora_maker_latest_v1';
const ASK_AGAIN_MS = 20 * 60 * 1000;
const COUNTS = ['plays', 'likes', 'remixed'];

function read(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v && typeof v === 'object' && v.games && typeof v.games === 'object' ? v : null;
  } catch (_) { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* storage full or blocked */ }
}

/** The part of a game that can bring news. */
function brief(g) {
  return {
    title: String(g.title || ''),
    plays: Number(g.plays) || 0,
    likes: Number(g.likes) || 0,
    remixed: Number(g.remixed) || 0,
    listed: g.visibility === 'listed',
    picked: Boolean(g.pickedAt)
  };
}

const snapshot = (games) => ({ at: Date.now(), games: Object.fromEntries(games.map((g) => [g.id, brief(g)])) });

/** { total, listed, picked, each } or null when nothing is new, or on a first visit. */
export function newsBetween(seen, now) {
  if (!seen || !now) return null;
  const news = { plays: 0, likes: 0, remixed: 0, listed: [], picked: [], each: {} };
  for (const [id, g] of Object.entries(now.games)) {
    const was = seen.games[id];
    if (!was) continue;
    const gained = {};
    for (const k of COUNTS) {
      const n = Math.max(0, g[k] - (Number(was[k]) || 0));
      if (n) gained[k] = n;
      news[k] += n;
    }
    if (g.listed && !was.listed) news.listed.push(g.title);
    if (g.picked && !was.picked) news.picked.push(g.title);
    if (Object.keys(gained).length) news.each[id] = gained;
  }
  return news.plays || news.likes || news.remixed || news.listed.length || news.picked.length ? news : null;
}

export function newsText(news) {
  return [
    ...COUNTS.filter((k) => news[k]).map((k) => i18n.t(`creator.${k}`, { count: news[k], n: formatCount(news[k]) })),
    ...news.listed.map((title) => i18n.t('cpub.news_listed', { title })),
    ...news.picked.map((title) => i18n.t('cpub.news_picked', { title }))
  ].join(' · ');
}

/** My games was opened: say what is new, and start counting from here. */
export function takeNews(games) {
  const now = snapshot(games);
  const news = newsBetween(read(SEEN_KEY), now);
  write(SEEN_KEY, now);
  write(LATEST_KEY, now);
  return news;
}

/** A game was published here: its news counts from its first moment. */
export function newsFrom(game) {
  if (!game?.id) return;
  const seen = read(SEEN_KEY) || { at: Date.now(), games: {} };
  if (seen.games[game.id]) return;
  seen.games[game.id] = brief(game);
  write(SEEN_KEY, seen);
}

/** The maker played their own published game: that play is not news to them. */
export function ownPlay(id) {
  const seen = read(SEEN_KEY);
  if (!seen?.games[id]) return;
  seen.games[id].plays = (Number(seen.games[id].plays) || 0) + 1;
  write(SEEN_KEY, seen);
}

function lineMarkup() {
  const news = newsBetween(read(SEEN_KEY), read(LATEST_KEY));
  if (!news) return '';
  return `
    <a class="maker-news" href="/me" data-link>
      <span class="maker-news-text"><strong>${escapeHtml(i18n.t('cpub.news_home'))}</strong> <bdi>${escapeHtml(newsText(news))}</bdi></span>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
    </a>`;
}

/** The home page's line for a maker with news. What is already known shows at once. */
export function renderMakerNews() {
  return `<div id="maker-news">${peekCreatorKey() && getCreatorId() ? lineMarkup() : ''}</div>`;
}

/** Asks at most every twenty minutes, and only for somebody who published here. */
export async function refreshMakerNews() {
  if (!peekCreatorKey() || !getCreatorId() || !read(SEEN_KEY)) return;
  if (Date.now() - (Number(read(LATEST_KEY)?.at) || 0) < ASK_AGAIN_MS) return;
  const res = await listMyGames().catch(() => null);
  if (!res?.ok || !Array.isArray(res.games)) return;
  write(LATEST_KEY, snapshot(res.games));
  const target = document.getElementById('maker-news');
  if (target) target.innerHTML = lineMarkup();
}
