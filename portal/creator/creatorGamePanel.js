/**
 * The part of a creator game's page (`/g/:id`) below the game: who made it, how to play,
 * plays and likes, today's score board, and challenge links.
 *
 * Challenge links look like `/g/<id>?beat=1200&by=Sam`. They carry no secret and change nothing
 * on the server; they only show a "beat Sam's 1200" banner, which is the share loop.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { getBoard, toolLabel } from './gamesApi.js';
import { turnTime } from '../utils/todayGame.js';
import { getPlayerName } from './creatorIdentity.js';
import { i18n } from '../utils/i18n.js';

const pt = (key, params) => i18n.t(`cpub.${key}`, params);

export function formatCount(n) {
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  if (v < 1_000_000) return `${(v / 1000).toFixed(v < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

export function formatScore(n) {
  return i18n.formatNumber(Number(n) || 0);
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

/** `path` is where the game is played: one that a player published stands at /g/<id>. */
export function buildChallengeUrl(origin, gameId, score, name, path = `/g/${encodeURIComponent(gameId)}`) {
  const url = new URL(path, origin);
  url.searchParams.set('beat', String(Math.floor(score)));
  url.searchParams.set('by', String(name || 'Player').slice(0, 24));
  return url.toString();
}

export function renderChallenge(challenge) {
  return challenge ? `
        <div class="creator-challenge-banner" role="status">
          <strong>${escapeHtml(pt('challenge_scored', { name: challenge.by, score: formatScore(challenge.beat) }))}</strong>
          <span>${escapeHtml(pt('challenge_q'))}</span>
        </div>` : '';
}

/** The day's best scores of a game, the player's own of this run, and the name they stand under. */
export function renderBoard() {
  return `
          <div class="creator-board" id="creator-board">
            <div class="creator-board-head">
              <h2 class="creator-board-title">${escapeHtml(pt('board_title'))}</h2>
              <span class="creator-board-sub">${escapeHtml(pt('board_sub', { time: turnTime(i18n.getLocale()) }))}</span>
            </div>
            <ol class="creator-board-list" id="creator-board-list" aria-live="polite">
              <li class="creator-board-empty">${escapeHtml(pt('board_loading'))}</li>
            </ol>
            <div class="creator-board-you">
              <span>${escapeHtml(pt('run_best'))} <strong id="creator-run-best">–</strong></span>
              <button type="button" class="btn-cyber-outline creator-challenge-btn" id="creator-challenge-btn" disabled>${escapeHtml(pt('challenge_btn'))}</button>
            </div>
            <label class="creator-board-name">
              <span>${escapeHtml(pt('board_name'))}</span>
              <input type="text" id="creator-player-name" maxlength="24" value="${escapeAttribute(getPlayerName())}" autocomplete="nickname">
            </label>
            <p class="creator-board-fineprint">${escapeHtml(pt('board_fine'))}</p>
          </div>`;
}

export function renderCreatorPanel(game, { challenge = null, isOwner = false } = {}) {
  const published = game.createdAt ? new Date(game.createdAt) : null;
  const dateText = published ? published.toLocaleDateString(i18n.currentLocale || undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  return `
    <section class="glass-panel creator-game-panel" id="creator-game-panel" aria-label="${escapeAttribute(pt('panel_aria'))}">
      ${renderChallenge(challenge)}
      <div class="creator-panel-grid">
        <div class="creator-panel-about">
          <div class="creator-panel-meta">
            ${dateText ? `<span class="creator-panel-date">${escapeHtml(pt('published_on', { date: dateText }))}</span>` : ''}
            ${Number(game.plays) > 0 ? `<span class="creator-panel-plays">${escapeHtml(pt('plays', { count: Number(game.plays), n: formatCount(game.plays) }))}</span>` : ''}
          </div>
          ${game.remixOf ? `
            <p class="creator-panel-from"><a href="/g/${escapeAttribute(encodeURIComponent(game.remixOf.id))}" data-link>${escapeHtml(i18n.t('remix.of', { title: game.remixOf.title, name: game.remixOf.author }))}</a></p>
          ` : ''}
          ${game.pickedAt && game.pickNote ? `
            <p class="creator-panel-pick"><strong>${escapeHtml(pt('picked_by'))}</strong> <bdi dir="auto">${escapeHtml(game.pickNote)}</bdi></p>
          ` : ''}
          ${game.description ? `<p class="creator-panel-desc" dir="auto">${escapeHtml(game.description)}</p>` : ''}
          ${game.prompt ? renderPromptBlock(game) : ''}
          ${game.remixable && !isOwner ? `
            <div class="creator-remix">
              <strong class="creator-remix-title">${escapeHtml(i18n.t('remix.make_title'))}</strong>
              <p class="creator-remix-body">${escapeHtml(i18n.t('remix.make_body', { name: game.author }))}</p>
              <button type="button" class="btn-cyber-outline" data-remix>${escapeHtml(i18n.t('remix.btn'))}</button>
            </div>
          ` : ''}
          ${game.visibility !== 'listed' ? `
            <p class="creator-panel-note">${game.visibility === 'pending'
              ? escapeHtml(pt('panel_pending'))
              : escapeHtml(pt('panel_unlisted'))}</p>
          ` : ''}
        </div>
        ${game.hasScores ? renderBoard() : ''}
      </div>
    </section>
  `;
}

/* "How it was made": the prompt the maker chose to share. Plain text, escaped, kept as written. */
export function renderPromptBlock(game) {
  return `
    <details class="creator-prompt" id="creator-prompt">
      <summary class="creator-prompt-head">
        <span class="creator-prompt-title">${escapeHtml(pt('prompt_title'))}</span>
        <span class="creator-prompt-sub">${escapeHtml(pt('prompt_given', { tool: toolLabel(game.tool) }))}</span>
      </summary>
      <pre class="creator-prompt-text" id="creator-prompt-text" dir="auto">${escapeHtml(game.prompt)}</pre>
      <div class="creator-prompt-actions">
        <button type="button" class="btn-cyber-outline" id="creator-prompt-copy">${escapeHtml(pt('prompt_copy'))}</button>
        <button type="button" class="btn-cyber-outline" id="creator-prompt-remix">${escapeHtml(pt('prompt_remix'))}</button>
      </div>
      <p class="creator-prompt-note">${escapeHtml(pt('prompt_remix_note'))}</p>
    </details>
  `;
}

export function renderBoardRows(scores = []) {
  if (!Array.isArray(scores) || scores.length === 0) {
    return `<li class="creator-board-empty">${escapeHtml(pt('board_empty'))}</li>`;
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
    : `<li class="creator-board-empty">${escapeHtml(pt('board_failed'))}</li>`;
}
