/**
 * A small tile for a game this player already knows: picture, name and how far they got.
 * The rows "Jump back in", "Saved games" and "AI games you played lately" use it, so a returning
 * player gets their games on one short line and the full game grid still reaches the first screen.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { StarRoad } from '../utils/starRoad.js';
import { coverSeed, safeCoverUrl } from '../creator/creatorCards.js';

const STAR = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>';

function progress(game) {
  const road = StarRoad.forGame(game.id);
  if (road.stars > 0) return { html: `<span class="resume-tile-stars">${STAR}${road.stars}/${road.max}</span>`, aria: i18n.t('star_road.card_aria', { stars: road.stars, max: road.max }) };
  let best = 0;
  try { best = Number(localStorage.getItem('nexora_highscore_' + game.id)) || 0; } catch (_) { /* storage blocked */ }
  if (best > 0) {
    const text = i18n.t('home.tile_best', { score: new Intl.NumberFormat(document.documentElement.lang || 'en').format(best) });
    return { html: escapeHtml(text), aria: `, ${text}` };
  }
  const genre = i18n.t(`common.categories.${String(game.category || '').toLowerCase()}`) || game.category || '';
  return { html: escapeHtml(genre), aria: `, ${genre}` };
}

/** One of our own games. */
export function renderResumeTile(game) {
  const p = progress(game);
  return `
    <a class="resume-tile" href="/game/${escapeAttribute(game.id)}" data-link data-game-id="${escapeAttribute(game.id)}" aria-label="${escapeAttribute(game.title + p.aria)}">
      <img class="resume-tile-img" src="${escapeAttribute(game.thumbnail)}" alt="" width="400" height="300" loading="lazy" decoding="async">
      <span class="resume-tile-copy">
        <span class="resume-tile-title">${escapeHtml(game.title)}</span>
        <span class="resume-tile-meta">${p.html}</span>
      </span>
    </a>`;
}

/** A game someone made with AI and published here. */
export function renderCreatorResumeTile(game) {
  const { hue, pattern } = coverSeed(game.id);
  const cover = safeCoverUrl(game.cover);
  return `
    <a class="resume-tile" href="/g/${encodeURIComponent(game.id)}" data-link data-game-id="${escapeAttribute(game.id)}">
      <span class="resume-tile-img ugc-cover" data-hue="${hue}" data-pattern="${pattern}" aria-hidden="true">${cover ? `<img class="ugc-cover-img" src="${escapeAttribute(cover)}" alt="" loading="lazy" decoding="async" width="480" height="300">` : ''}</span>
      <span class="resume-tile-copy">
        <span class="resume-tile-title"><bdi>${escapeHtml(game.title)}</bdi></span>
        <span class="resume-tile-meta"><bdi>${escapeHtml(game.author || '')}</bdi></span>
      </span>
    </a>`;
}
