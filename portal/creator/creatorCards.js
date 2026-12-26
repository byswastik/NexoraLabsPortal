/**
 * Cards for creator games. A game shows the picture taken from it when it was published.
 * A game without one gets a cover drawn from its id: one of twelve colour pairs and one of four
 * patterns, set through data attributes so the CSS stays in the stylesheet (no inline styles),
 * with the game's name set large on it.
 */

import { coverName } from './coverPack.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { toolLabel } from './gamesApi.js';
import { formatCount } from './creatorGamePanel.js';
import { i18n } from '../utils/i18n.js';
import { jamById } from '../../shared/jams.js';
import { jt, themeTitle } from './jamText.js';

export function coverSeed(id) {
  let h = 2166136261;
  for (const ch of String(id || '')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return { hue: h % 12, pattern: (h >>> 8) % 4 };
}

export function safeCoverUrl(cover) {
  const url = String(cover || '');
  return /^\/api\/games\/[A-Za-z0-9_-]+\/cover\?v=\d+$/.test(url) ? url : '';
}

function countLabel(n, key) {
  const num = Number(n) || 0;
  return i18n.t(`creator.${key}`, { count: num, n: formatCount(num) });
}

const PICK_ICON = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>';

export function renderCreatorGameCard(game, { showState = false, pickNote = false, gained = null, followed = false } = {}) {
  const { hue, pattern } = coverSeed(game.id);
  const coverUrl = safeCoverUrl(game.cover);
  const stateLabel = {
    listed: 'state_listed',
    pending: 'state_pending',
    rejected: 'state_rejected',
    unlisted: 'state_unlisted'
  }[game.visibility];
  const stateText = stateLabel ? i18n.t(`creator.${stateLabel}`) : '';
  // On the maker's own cards, say which weekly theme the game entered.
  const jam = showState && game.jam ? jamById(String(game.jam)) : null;
  const jamText = jam ? jt('chip', { theme: themeTitle(jam.theme) }, `Theme: ${themeTitle(jam.theme)}`) : '';
  // How many of them are new since the maker last looked
  const more = (k) => (gained?.[k] ? ` (+${formatCount(gained[k])})` : '');
  // A brand-new game shows no "0 plays · 0 likes": only counts that have started.
  const statsText = [
    Number(game.plays) > 0 ? countLabel(game.plays, 'plays') + more('plays') : '',
    Number(game.likes) > 0 ? countLabel(game.likes, 'likes') + more('likes') : '',
    Number(game.remixed) > 0 ? countLabel(game.remixed, 'remixed') + more('remixed') : ''
  ].filter(Boolean).join(' · ');
  // In the Picks view the card carries the line on why it was picked, not just the chip.
  const note = pickNote && game.pickedAt && game.pickNote ? String(game.pickNote) : '';
  // What the maker shares with others: the whole game to change, or how it was made
  const openTo = game.remixable ? i18n.t('remix.filter') : (game.hasPrompt ? i18n.t('creator.prompt_shared') : '');
  const pickAria = game.pickedAt ? `. ${i18n.t('creator.picked')}${note ? `: ${note}` : ''}` : '';
  return `
    <article class="ugc-card" data-game-id="${escapeAttribute(game.id)}">
      <a class="ugc-card-link" href="/g/${encodeURIComponent(game.id)}" data-link aria-label="${escapeAttribute(i18n.t('creator.card_aria', { title: game.title, author: game.author, tool: toolLabel(game.tool) }) + pickAria + (openTo ? `. ${openTo}` : ''))}">
        <div class="ugc-cover${coverUrl ? ' ugc-cover--picture' : ''}" data-hue="${hue}" data-pattern="${pattern}" aria-hidden="true">
          ${coverUrl
            ? `<img class="ugc-cover-img" data-cover="${escapeAttribute(coverUrl)}" alt="" decoding="async" width="480" height="300">`
            : coverName(game.title)}
          <span class="ugc-cover-row">
            <span class="ugc-cover-tool">${escapeHtml(toolLabel(game.tool))}</span>
            ${game.hasScores ? `<span class="ugc-cover-board">${escapeHtml(i18n.t('creator.daily_board'))}</span>` : ''}
          </span>
          <span class="ugc-cover-row ugc-cover-row--foot">
            ${game.live ? `<span class="ugc-cover-live">${escapeHtml(i18n.t('live.tag'))}</span>` : ''}
            ${openTo ? `<span class="ugc-cover-prompt">${escapeHtml(openTo)}</span>` : ''}
            ${followed ? `<span class="ugc-cover-follow">${escapeHtml(i18n.t('creator.following'))}</span>` : ''}
          </span>
        </div>
        <div class="ugc-card-body">
          <h3 class="ugc-card-title"><bdi>${escapeHtml(game.title)}</bdi></h3>
          <div class="ugc-card-meta">
            <span class="ugc-card-author"><bdi>${escapeHtml(game.author)}</bdi></span>
            ${statsText ? `<span class="ugc-card-stats">${escapeHtml(statsText)}</span>` : ''}
          </div>
          ${note
            ? `<p class="ugc-card-pick-note" dir="auto">${PICK_ICON}<span>${escapeHtml(note)}</span></p>`
            : (game.pickedAt ? `<span class="ugc-card-pick">${PICK_ICON}${escapeHtml(i18n.t('creator.picked'))}</span>` : '')}
          ${showState && (stateText || jamText) ? `<span class="ugc-card-states">${stateText ? `<span class="ugc-card-state" data-state="${escapeAttribute(game.visibility)}">${escapeHtml(stateText)}</span>` : ''}${jamText ? `<span class="ugc-card-state" data-state="jam">${escapeHtml(jamText)}</span>` : ''}</span>` : ''}
        </div>
      </a>
    </article>
  `;
}

/** "5 minutes ago", in the player's language: tells apart the drafts of one game. */
function ago(at) {
  const min = Math.round((Date.now() - Number(at || 0)) / 60000);
  if (!at || min < 0) return '';
  const [n, unit] = min < 60 ? [min, 'minute'] : min < 1440 ? [Math.round(min / 60), 'hour'] : [Math.round(min / 1440), 'day'];
  return new Intl.RelativeTimeFormat(i18n.getLocale() || 'en', { numeric: 'auto' }).format(-n, unit);
}

/** A game that is only saved in this browser: its own picture, its name, and a way in. */
export function renderSavedGameCard(cart) {
  const { hue, pattern } = coverSeed(cart.id);
  const shot = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(String(cart.thumbnail || '')) ? cart.thumbnail : '';
  return `
    <article class="ugc-card" data-cart-id="${escapeAttribute(cart.id)}">
      <a class="ugc-card-link" href="/cartridge/${encodeURIComponent(cart.id)}" data-link>
        <div class="ugc-cover${shot ? ' ugc-cover--picture' : ''}" data-hue="${hue}" data-pattern="${pattern}" aria-hidden="true">
          ${shot
            ? `<img class="ugc-cover-img" src="${escapeAttribute(shot)}" alt="" loading="lazy" decoding="async" width="480" height="300">`
            : coverName(cart.title)}
        </div>
        <div class="ugc-card-body">
          <h3 class="ugc-card-title"><bdi>${escapeHtml(cart.title)}</bdi></h3>
          <div class="ugc-card-meta"><span class="ugc-card-stats">${escapeHtml(ago(cart.updatedAt))}</span></div>
          <span class="ugc-card-states"><span class="ugc-card-state">${escapeHtml(i18n.t('cplay.private_chip'))}</span></span>
        </div>
      </a>
    </article>
  `;
}

export function renderCreatorGrid(games, opts) {
  return `<div class="ugc-grid">${games.map(g => renderCreatorGameCard(g, opts)).join('')}</div>`;
}
