/**
 * "Today's game" on the home page: the one game everybody plays today, and who leads it.
 * The three places come from the real board of the day; a free place says that it is free.
 * Under it stand six puzzles that are the same for everybody on that day.
 */

import { todaysGame, untilNextGame, myBestToday } from '../utils/todayGame.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { lastWeekLine, myCrew, readCrew } from '../creator/crew.js';
import { part } from '../utils/part.js';
import { wordState } from '../utils/wordDay.js';
import { bestToday, DAILY, puzzleDays, smallPath, STARTERS } from '../creator/starters.js';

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

const crewLabel = () => { const crew = myCrew(); return crew ? i18n.t('crew.of', { name: crew.name }) : i18n.t('crew.open'); };

/** Also on /mini, above all the small games. */
export function renderDaily() {
  const word = wordState(), number = (n) => i18n.formatNumber(n);
  const tiles = [{
    href: '/word', art: '/build-art/word-block.webp', name: i18n.t('home_page.build.word-block.title'), done: word.done,
    line: word.done ? i18n.t('word.found', { count: word.tries }) : tt('same'),
    row: word.streak > 1 ? i18n.t('home_page.build.word-block.row', { count: number(word.streak) }) : ''
  }, ...[...DAILY].map(([id, solved]) => {
    const best = bestToday(id);
    return { href: smallPath(id), art: `/starters/${id}.webp`, name: STARTERS.find((s) => s.id === id).title, done: best >= solved, line: best ? tt('best', { score: number(best) }) : tt('same') };
  })];
  const solved = tiles.filter((t) => t.done).length, days = Math.max(puzzleDays(solved > 0), word.streak);
  const said = [solved ? tt('solved', { count: number(solved), all: number(tiles.length) }) : '', days > 1 ? i18n.t('home_page.build.word-block.row', { count: number(days) }) : ''].filter(Boolean).join(' · ');
  return `
    <section class="today-more" id="home-daily" aria-labelledby="home-daily-title">
      <h2 class="today-more-title" id="home-daily-title">${escapeHtml(tt('more'))}${said ? ` <span class="today-more-count">${escapeHtml(said)}</span>` : ''}</h2>
      <ul class="today-more-row">
        ${tiles.map((t) => `
          <li><a class="today-tile${t.done ? ' is-done' : ''}" href="${escapeAttribute(t.href)}" data-link>
            <img src="${escapeAttribute(t.art)}" alt="" width="480" height="300" loading="lazy" decoding="async">
            <span class="today-tile-copy">
              <span class="today-tile-name">${escapeHtml(t.name)}</span>
              <span class="today-tile-line">${escapeHtml(t.line)}</span>
              ${t.row ? `<span class="today-tile-row">${escapeHtml(t.row)}</span>` : ''}
            </span>
          </a></li>`).join('')}
      </ul>
    </section>`;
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
        <div class="today-actions">
          <a class="btn-cyber today-play" href="/game/${escapeAttribute(game.id)}" data-link>${escapeHtml(tt(mine > 0 ? 'again' : 'play'))}</a>
          <button type="button" class="btn-cyber-outline" data-crew-open>${escapeHtml(crewLabel())}</button>
        </div>
      </div>
      <div class="today-board hidden">
        <h3 class="today-board-title">${escapeHtml(tt('board'))}</h3>
        <ol class="today-places"></ol>
      </div>
      <button type="button" class="today-crew hidden" data-crew-open></button>
    </section>
    ${renderDaily()}`;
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

/** The line under the card for somebody with a crew: today's leader among friends, and how the week stands. */
async function loadCrewLine() {
  const line = document.querySelector('#home-today .today-crew');
  if (!line) return;
  document.querySelector('#home-today .today-actions [data-crew-open]').textContent = crewLabel();
  const res = myCrew() ? await readCrew().catch(() => null) : null;
  line.classList.toggle('hidden', !res?.ok);
  if (!res?.ok || !line.isConnected) return;
  const lead = res.today.places[0];
  const at = res.week.places.findIndex((p) => p.you);
  const isolate = (name) => `\u2068${name}\u2069`;
  line.innerHTML = [
    lead ? i18n.t(lead.you ? 'crew.lead_you' : 'crew.lead', { name: isolate(lead.name), score: i18n.formatNumber(lead.score) }) : res.week.last ? lastWeekLine(res.week.last) : i18n.t('crew.nobody'),
    at >= 0 ? i18n.t('crew.standing', { place: at + 1, size: res.crew.size, points: res.week.places[at].points }) : ''
  ].filter(Boolean).map((t) => `<span>${escapeHtml(t)}</span>`).join('');
}

/** A new day on a page that was left open: the card turns to today's game and its empty board. */
export function turnTodayGame() {
  const old = document.getElementById('home-today');
  if (!old) return;
  const held = old.contains(document.activeElement);
  document.getElementById('home-daily')?.remove();
  old.outerHTML = renderTodayGame();
  if (held) document.querySelector('#home-today .today-play')?.focus({ preventScroll: true });
  loadTodayBoard();
  loadCrewLine();
}

/** Opens the crew window from the card, and from an invite link (/crew/CODE). Returns what undoes it. */
export function initCrew(invited = '') {
  let sheet = null;
  const open = async (code = '') => {
    const { CrewSheet } = await part(() => import('./CrewSheet.js'));
    sheet = sheet || new CrewSheet();
    sheet.open(code);
  };
  const onClick = (e) => { if (e.target.closest?.('#home-today [data-crew-open]')) open(); };
  const onCrew = () => loadCrewLine();
  document.addEventListener('click', onClick);
  window.addEventListener('nexora:crew', onCrew);
  loadCrewLine();
  if (invited) open(invited);
  return () => {
    document.removeEventListener('click', onClick);
    window.removeEventListener('nexora:crew', onCrew);
    sheet?.close();
  };
}
