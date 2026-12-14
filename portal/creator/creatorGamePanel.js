/**
 * The part of a creator game's page (`/g/:id`) below the game: who made it, how to play,
 * plays and likes, today's score board, and challenge links.
 *
 * Challenge links look like `/g/<id>?beat=1200&by=Sam`. They carry no secret and change nothing
 * on the server; they only show a "beat Sam's 1200" banner, which is the share loop.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { toolLabel, getBoard } from './gamesApi.js';
import { getPlayerName } from './creatorIdentity.js';

export function formatCount(n) {
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  if (v < 1_000_000) return `${(v / 1000).toFixed(v < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

export function formatScore(n) {
  try {
    return new Intl.NumberFormat().format(Number(n) || 0);
  } catch (_) {
    return String(n);
  }
}

/** Reads `?beat=&by=` from the current URL. Returns null when absent or malformed. */
export function readChallenge(search = typeof window !== 'undefined' ? window.location.search : '') {
  try {
    const q = new URLSearchParams(search);
    const beat = Math.floor(Number(q.get('beat')));
    if (!Number.isFinite(beat) || beat < 1 || beat > 1_000_000_000) return null;
    const by = String(q.get('by') || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24) || 'A friend';
    return { beat, by };
  } catch (_) {
    return null;
  }
}

export function buildChallengeUrl(origin, gameId, score, name) {
  const url = new URL(`/g/${encodeURIComponent(gameId)}`, origin);
  url.searchParams.set('beat', String(Math.floor(score)));
  url.searchParams.set('by', String(name || 'Player').slice(0, 24));
  return url.toString();
}

export function renderToolBadge(tool) {
  return `<span class="creator-tool-badge" data-tool="${escapeAttribute(tool)}">Made with ${escapeHtml(toolLabel(tool))}</span>`;
}

export function renderCreatorPanel(game, { challenge = null } = {}) {
  const published = game.createdAt ? new Date(game.createdAt) : null;
  const dateText = published ? published.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  return `
    <section class="glass-panel creator-game-panel" id="creator-game-panel" aria-label="About this game">
      ${challenge ? `
        <div class="creator-challenge-banner" role="status">
          <strong>${escapeHtml(challenge.by)} scored ${escapeHtml(formatScore(challenge.beat))}.</strong>
          <span>Can you beat it?</span>
        </div>
      ` : ''}
      <div class="creator-panel-grid">
        <div class="creator-panel-about">
          <div class="creator-panel-meta">
            ${renderToolBadge(game.tool)}
            <a class="creator-maker-link" href="/u/${encodeURIComponent(game.creatorId)}" data-link>by ${escapeHtml(game.author)}</a>
            ${dateText ? `<span class="creator-panel-date">${escapeHtml(dateText)}</span>` : ''}
          </div>
          ${game.description ? `<p class="creator-panel-desc">${escapeHtml(game.description)}</p>` : ''}
          <dl class="creator-panel-stats">
            <div><dt>Plays</dt><dd id="creator-stat-plays">${escapeHtml(formatCount(game.plays))}</dd></div>
            <div><dt>Likes</dt><dd id="creator-stat-likes">${escapeHtml(formatCount(game.likes))}</dd></div>
          </dl>
          ${game.visibility !== 'listed' ? `
            <p class="creator-panel-note">${game.visibility === 'pending'
              ? 'Waiting for review before it appears in the gallery. Anyone with the link can play it now.'
              : 'Not in the public gallery. Anyone with the link can play it.'}</p>
          ` : ''}
        </div>
        ${game.hasScores ? `
          <div class="creator-board" id="creator-board">
            <div class="creator-board-head">
              <h2 class="creator-board-title">Today's best</h2>
              <span class="creator-board-sub">Resets at midnight UTC</span>
            </div>
            <ol class="creator-board-list" id="creator-board-list" aria-live="polite">
              <li class="creator-board-empty">Loading scores…</li>
            </ol>
            <div class="creator-board-you">
              <span>Your best this run: <strong id="creator-run-best">–</strong></span>
              <button type="button" class="btn-cyber-outline creator-challenge-btn" id="creator-challenge-btn" disabled>Challenge a friend</button>
            </div>
            <label class="creator-board-name">
              <span>Name on the board</span>
              <input type="text" id="creator-player-name" maxlength="24" value="${escapeAttribute(getPlayerName())}" autocomplete="nickname">
            </label>
            <p class="creator-board-fineprint">Scores come from the game's own code, so they can be faked. Play for fun.</p>
          </div>
        ` : ''}
      </div>
    </section>
  `;
}

export function renderBoardRows(scores = []) {
  if (!Array.isArray(scores) || scores.length === 0) {
    return '<li class="creator-board-empty">No scores yet today. Be the first.</li>';
  }
  return scores.map(s => `
    <li class="creator-board-row">
      <span class="creator-board-rank">${escapeHtml(String(s.rank))}</span>
      <span class="creator-board-name-cell">${escapeHtml(s.name)}</span>
      <span class="creator-board-score">${escapeHtml(formatScore(s.score))}</span>
    </li>
  `).join('');
}

export async function refreshBoard(gameId) {
  const list = document.getElementById('creator-board-list');
  if (!list) return;
  const res = await getBoard(gameId);
  const target = document.getElementById('creator-board-list');
  if (!target) return;
  target.innerHTML = res.ok
    ? renderBoardRows(res.scores)
    : '<li class="creator-board-empty">Scores could not load right now.</li>';
}
