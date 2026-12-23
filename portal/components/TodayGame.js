/**
 * "Today's game" on the home page: the one game everybody plays today, and who leads it.
 * The three places come from the real board of the day; a free place says that it is free.
 */

import { todaysGame, untilNextGame, myBestToday } from '../utils/todayGame.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

const tt = (key, params) => i18n.t(`today.${key}`, params);
const PLACES = 3;

function timeLeft() {
  const minutes = Math.max(1, Math.round(untilNextGame() / 60000));
  const [value, unit] = minutes < 60 ? [minutes, 'minute'] : [Math.round(minutes / 60), 'hour'];
  return i18n.formatNumber(value, { style: 'unit', unit, unitDisplay: 'long' });
}

function places(entries) {
  return Array.from({ length: PLACES }, (_, i) => {
    const e = entries[i];
    return `
      <li class="today-place${e ? '' : ' is-free'}">
        <span class="today-rank" data-rank="${i + 1}">${i + 1}</span>
        <span class="today-name">${escapeHtml(e ? String(e.playerName || 'Player') : tt('free'))}</span>
        ${e ? `<span class="today-score">${escapeHtml(i18n.formatNumber(Number(e.score) || 0))}</span>` : ''}
      </li>`;
  }).join('');
}

export function renderTodayGame() {
  const game = todaysGame();
  const mine = myBestToday(game.id);
  return `
    <section class="today" id="home-today" data-game="${escapeAttribute(game.id)}" aria-labelledby="today-title">
      <a class="today-art" href="/game/${escapeAttribute(game.id)}" data-link tabindex="-1" aria-hidden="true">
        <img src="${escapeAttribute(String(game.thumbnail).replace(/\.webp$/, '-lg.webp'))}" alt="" width="800" height="600" loading="lazy" decoding="async">
      </a>
      <div class="today-copy">
        <p class="today-kicker"><b>${escapeHtml(tt('kicker'))}</b> <span>${escapeHtml(tt('next', { time: timeLeft() }))}</span></p>
        <h2 class="today-title" id="today-title">${escapeHtml(game.title)}</h2>
        <p class="today-line">${escapeHtml(mine > 0 ? tt('mine', { score: i18n.formatNumber(mine) }) : tt('line'))}</p>
        <a class="btn-cyber today-play" href="/game/${escapeAttribute(game.id)}" data-link>${escapeHtml(tt(mine > 0 ? 'again' : 'play'))}</a>
      </div>
      <div class="today-board hidden">
        <h3 class="today-board-title">${escapeHtml(tt('board'))}</h3>
        <ol class="today-places"></ol>
      </div>
    </section>`;
}

/** Fetches today's three best once the page is quiet. Without a board the card stays a card. */
export async function loadTodayBoard() {
  const root = document.getElementById('home-today');
  if (!root || typeof fetch !== 'function') return;
  try {
    const res = await fetch(`/api/leaderboard?gameId=${encodeURIComponent(root.dataset.game)}&scope=daily&limit=10`);
    if (!res.ok) return;
    const data = await res.json();
    if (data?.mode !== 'd1' || !Array.isArray(data.entries) || !root.isConnected) return;
    root.querySelector('.today-places').innerHTML = places(data.entries);
    root.querySelector('.today-board').classList.remove('hidden');
  } catch (_) { /* no connection: the game is still there to play */ }
}
