/**
 * Game night on a game's page (`?night=1`): the score beside the way back, "your turn" before a
 * round played one after the other, and the card that names the winner of a round and leads on.
 * See gameNight.js for the rules.
 */
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { heroPicture } from '../utils/playerProfile.js';
import { loadNight, saveNight, current, points, isTurns, turnOf, takeTurn, finishRound, roundLink } from './gameNight.js';

const nt = (key, params) => i18n.t(`night.${key}`, params);
const titleOf = (id) => GAMES_DATABASE.find((g) => g.id === id)?.title || id;
const number = (n) => i18n.formatNumber(Number(n) || 0);

/** What the two did in each round so far, as a row of dots. */
export function nightDots(night) {
  return `<span class="night-dots" aria-hidden="true">${night.rounds.map((r, i) => `<i data-won="${r.won === null ? (i === night.at && !night.done ? 'now' : 'open') : r.won}"></i>`).join('')}</span>`;
}
const face = (night, p, size) => `<span class="night-face" data-p="${p}">${heroPicture(night.faces[p], size)}</span>`;
export const roundName = (night) => (night.at >= night.length ? nt('decider') : nt('round', { n: number(night.at + 1), count: number(night.length) }));

/** The seed of the round that is up, when this game is it. */
export function nightSeed(gameId) {
  const round = current(loadNight());
  return round?.game === gameId ? round.seed : '';
}

/** Both names for the game's own signs, as a piece of its address. */
export function nightNames(gameId) {
  const night = loadNight();
  return current(night)?.game === gameId ? night.names.map((n, i) => `&p${i + 1}=${encodeURIComponent(n)}`).join('') : '';
}

/** The night's hold on one game page. Null when this game is not the round that is up. */
export function openNight(view) {
  let night = loadNight();
  const round = current(night);
  if (!round || round.game !== view.game?.id) return null;
  const turns = isTurns(round);
  let settled = false, timer = 0;
  const frame = () => document.getElementById('player-viewport-frame');

  const strip = document.createElement('div');
  strip.className = 'night-strip';
  const paintStrip = () => {
    const [a, b] = points(night), who = turns ? turnOf(night) : -1;
    strip.innerHTML = `
      <span class="night-side${who === 0 ? ' is-up' : ''}">${face(night, 0, 28)}<b>${escapeHtml(night.names[0])}</b></span>
      <span class="night-score"><b>${number(a)}</b><i>:</i><b>${number(b)}</b></span>
      <span class="night-side${who === 1 ? ' is-up' : ''}">${face(night, 1, 28)}<b>${escapeHtml(night.names[1])}</b></span>
      <a class="night-leave" href="/night" data-link>${escapeHtml(nt('back'))}</a>`;
    // The phone's bar holds one short line
    const small = document.querySelector('.pocket-hud-title');
    if (small) small.textContent = who >= 0 ? night.names[who] : `${night.names[0]} ${number(a)} : ${number(b)} ${night.names[1]}`;
    const back = document.getElementById('pocket-back-btn');
    if (back) back.setAttribute('href', '/night');
  };
  document.querySelector('.back-btn-container')?.append(strip);
  paintStrip();

  const cover = document.createElement('div');
  cover.className = 'night-cover hidden';
  cover.setAttribute('role', 'dialog');
  cover.setAttribute('aria-modal', 'false');
  const show = (label, html) => {
    if (!cover.isConnected) frame()?.append(cover);
    cover.setAttribute('aria-label', label);
    cover.innerHTML = `<div class="night-card">${html}</div>`;
    cover.classList.remove('hidden');
    view.focusGameFrame && setTimeout(() => cover.querySelector('[data-night-go]')?.focus({ preventScroll: true }), 60);
  };
  const hide = () => { cover.classList.add('hidden'); cover.innerHTML = ''; view.focusGameFrame?.(); };

  /** "Your turn": the other one may look away now. */
  const askTurn = () => {
    const who = turnOf(night);
    if (who < 0) return;
    const other = 1 - who, set = night.rounds[night.at].scores[other];
    const line = set === null ? nt('first', { name: night.names[other] }) : nt('beat', { name: night.names[other], score: number(set) });
    show(nt('your_turn', { name: night.names[who] }), `
      <p class="night-kicker">${escapeHtml(roundName(night))} · ${escapeHtml(titleOf(round.game))}</p>
      ${face(night, who, 92)}
      <h2 class="night-line">${escapeHtml(nt('your_turn', { name: night.names[who] }))}</h2>
      <p class="night-sub">${escapeHtml(line)}</p>
      <button type="button" class="btn-cyber night-go" data-night-go>${escapeHtml(nt('ready'))}</button>`);
    cover.querySelector('[data-night-go]').addEventListener('click', () => { settled = false; hide(); });
  };

  /** Who took the round, how it stands, and what is next. */
  const showResult = (r) => {
    const [a, b] = points(night), next = current(night), won = r.won;
    const head = won === 2 ? nt('draw') : nt('takes', { name: night.names[won] });
    const side = (p) => `
      <span class="night-side${won === p ? ' is-winner' : ''}">${face(night, p, 72)}<b>${escapeHtml(night.names[p])}</b>${turns ? `<small>${escapeHtml(number(r.scores[p]))}</small>` : ''}</span>`;
    show(head, `
      <p class="night-kicker">${escapeHtml(titleOf(r.game))}</p>
      <h2 class="night-line">${escapeHtml(head)}</h2>
      <div class="night-board">${side(0)}<span class="night-score"><b>${number(a)}</b><i>:</i><b>${number(b)}</b></span>${side(1)}</div>
      ${nightDots(night)}
      ${next ? `<p class="night-sub">${escapeHtml(nt('next', { game: titleOf(next.game) }))}</p>` : ''}
      <a class="btn-cyber night-go" data-night-go data-link href="${escapeAttribute(next ? roundLink(next) : '/night')}">${escapeHtml(next ? (night.at >= night.length ? nt('play_decider') : nt('play', { n: number(night.at + 1) })) : nt('see'))}</a>
      ${next ? `<a class="night-leave" href="/night" data-link>${escapeHtml(nt('back'))}</a>` : ''}`);
    // The same game twice in a row is the same address: the router would stay put
    const go = cover.querySelector('[data-night-go]');
    if (next && next.game === r.game) go.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); location.reload(); });
  };

  if (turns) askTurn();
  return {
    /** The game says that a round is over: with a winner, or with a score. The first word counts. */
    over({ score, winner }) {
      if (settled || view._isDisposed) return;
      const both = winner === 0 || winner === 1;
      if (turns ? both : !both) return;
      settled = true;
      night = loadNight() || night;
      const r = current(night);
      if (!r || r.seed !== round.seed) return;
      if (turns) takeTurn(night, score); else finishRound(night, winner);
      saveNight(night);
      timer = setTimeout(() => {
        if (view._isDisposed) return;
        paintStrip();
        if (r.won === null) { view.reloadGame(); askTurn(); } else showResult(r);
      }, turns ? 1500 : 3000);
    },
    close() { clearTimeout(timer); cover.remove(); strip.remove(); }
  };
}
