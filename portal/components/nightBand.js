/** The way into a game night (pages/Night.js), shown with the games for two. */
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { canPlayLive, LIVE_GAMES } from './liveGames.js';

export function renderNightBand() {
  const nt = (key) => escapeHtml(i18n.t(`night.${key}`));
  const face = (id, p) => `<span class="night-face" data-p="${p}"><img src="/avatars/${id}.webp" alt="" width="64" height="64" class="avatar-hero" loading="lazy" decoding="async"></span>`;
  return `
    <a class="night-band" href="/night" data-link>
      <span class="night-band-faces" aria-hidden="true">${face('stickman-rope', 0)}${face('neon-knight', 1)}</span>
      <span class="night-band-copy"><b>${nt('title')}</b><span>${nt('band')}</span></span>
      <span class="night-band-go">${nt('cta')}</span>
    </a>`;
}

/** For friends who are somewhere else: the games that go over a link (components/livePlay.js). */
export function renderLiveBand() {
  if (!canPlayLive()) return '';
  const games = LIVE_GAMES.map((id) => GAMES_DATABASE.find((g) => g.id === id)).filter(Boolean);
  const list = games.map((g) => g.title).join(', ');
  return `
    <section class="live-band" aria-labelledby="live-band-title">
      <div class="live-band-copy"><b id="live-band-title">${escapeHtml(i18n.t('live.band'))}</b><span>${escapeHtml(i18n.t('live.band_sub', { games: list }))}</span></div>
      <div class="live-band-games">${games.map((g) => `<a href="/game/${g.id}?online=1" data-link><img src="/avatars/${g.id}.webp" alt="" width="38" height="38" loading="lazy" decoding="async">${escapeHtml(g.title)}</a>`).join('')}</div>
    </section>`;
}
