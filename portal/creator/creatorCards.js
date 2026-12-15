/**
 * Cards for creator games. A game shows the picture taken from it when it was published.
 * A game without one gets a cover drawn from its id: one of twelve colour pairs and one of four
 * patterns, set through data attributes so the CSS stays in the stylesheet (no inline styles),
 * with the game's name set large on it.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { toolLabel } from './gamesApi.js';
import { formatCount } from './creatorGamePanel.js';

export function coverSeed(id) {
  let h = 2166136261;
  for (const ch of String(id || '')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return { hue: h % 12, pattern: (h >>> 8) % 4 };
}

function safeCoverUrl(cover) {
  const url = String(cover || '');
  return /^\/api\/games\/[A-Za-z0-9_-]+\/cover\?v=\d+$/.test(url) ? url : '';
}

function countLabel(n, word) {
  const num = Number(n) || 0;
  return `${formatCount(num)} ${word}${num === 1 ? '' : 's'}`;
}

export function renderCreatorGameCard(game, { showState = false } = {}) {
  const { hue, pattern } = coverSeed(game.id);
  const coverUrl = safeCoverUrl(game.cover);
  const stateLabel = {
    listed: 'In gallery',
    pending: 'Waiting for review',
    rejected: 'Not in gallery',
    unlisted: 'Link only'
  }[game.visibility] || '';
  // A brand-new game shows no "0 plays · 0 likes": only counts that have started.
  const statsText = [
    Number(game.plays) > 0 ? countLabel(game.plays, 'play') : '',
    Number(game.likes) > 0 ? countLabel(game.likes, 'like') : ''
  ].filter(Boolean).join(' · ');
  return `
    <article class="ugc-card" data-game-id="${escapeAttribute(game.id)}">
      <a class="ugc-card-link" href="/g/${encodeURIComponent(game.id)}" data-link aria-label="${escapeAttribute(`${game.title} by ${game.author}, made with ${toolLabel(game.tool)}`)}">
        <div class="ugc-cover${coverUrl ? ' ugc-cover--picture' : ''}" data-hue="${hue}" data-pattern="${pattern}" aria-hidden="true">
          ${coverUrl
            ? `<img class="ugc-cover-img" src="${escapeAttribute(coverUrl)}" alt="" loading="lazy" decoding="async" width="480" height="300">`
            : `<span class="ugc-cover-name">${escapeHtml(game.title)}</span>`}
          <span class="ugc-cover-tool">${escapeHtml(toolLabel(game.tool))}</span>
          ${game.hasScores ? '<span class="ugc-cover-board">Daily board</span>' : ''}
        </div>
        <div class="ugc-card-body">
          <h3 class="ugc-card-title">${escapeHtml(game.title)}</h3>
          <div class="ugc-card-meta">
            <span class="ugc-card-author">${escapeHtml(game.author)}</span>
            ${statsText ? `<span class="ugc-card-stats">${escapeHtml(statsText)}</span>` : ''}
          </div>
          ${showState && stateLabel ? `<span class="ugc-card-state" data-state="${escapeAttribute(game.visibility)}">${escapeHtml(stateLabel)}</span>` : ''}
        </div>
      </a>
    </article>
  `;
}

export function renderCreatorGrid(games, opts) {
  return `<div class="ugc-grid">${games.map(g => renderCreatorGameCard(g, opts)).join('')}</div>`;
}
