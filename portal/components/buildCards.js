/** One road, room, trap, light puzzle or hidden word from the players' gallery as a card: its picture, its maker, and what there is to beat. */
import { BUILD_KINDS, NOT_FOUND, puzzleFacts, roadFacts, trapFacts } from '../../shared/builds.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { beatenBuild, hasOwnBuilds, myBuilds, newestBuilds } from '../creator/builds.js';
import { buildPicture } from './buildPicture.js';

export const ROADS = 'neon-drift-3d';
export const TRAPS = 'draw-to-smash';
export const LAPS = 'cyber-drifter-2099';
export const PUZZLES = 'laser-path';
export const ROOMS = 'glitch-dungeon';
export const WORDS = 'word-block';
// The kinds: the word in the address of the gallery, and the names of their texts
export const KINDS = {
  [ROADS]: { of: '', tab: 'roads', make: 'make_road', note: 'even', more: 'more_roads', next: 'next_road' },
  [ROOMS]: { of: 'rooms', tab: 'rooms', make: 'make_room', note: 'out', more: 'more_rooms', next: 'next_room' },
  [TRAPS]: { of: 'traps', tab: 'traps', make: 'make_trap', note: 'ink', more: 'more_traps', next: 'next_trap' },
  [PUZZLES]: { of: 'puzzles', tab: 'puzzles', make: 'make_puzzle', note: 'few', more: 'more_puzzles', next: 'next_puzzle' },
  [WORDS]: { of: 'words', tab: 'words', make: 'make_word', note: 'fewest', more: 'more_words', next: 'next_word' },
  [LAPS]: { of: 'laps', tab: 'laps', make: 'make_lap', note: 'even_lap', more: 'more_laps', next: 'next_lap' }
};
export const galleryOf = (game) => `/builds${KINDS[game].of ? `?of=${KINDS[game].of}` : ''}`;
/** "Road by Ana", or for a lap the name of its circuit. */
export const nameOf = (b) => (b.game === LAPS ? bt('lap_on', { place: bt(`places.${b.plan}`) }) : bt({ [ROADS]: 'road_by', [ROOMS]: 'room_by', [PUZZLES]: 'puzzle_by', [WORDS]: 'word_by' }[b.game] || 'trap_by', { name: b.by }));
export const bt = (key, params) => i18n.t(`builds.${key}`, params);
const CHECK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19.5 7"/></svg>';
export const HEART = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 21.4l-1.5-1.4C5.4 15.4 2 12.3 2 8.5 2 5.4 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.4 22 8.5c0 3.8-3.4 6.9-8.5 11.5z"/></svg>';

/** "21.08 s" for a road or a lap, "64%" of the ink for a trap, "3 pieces" for a puzzle, "4 tries" for a word. */
export const resultText = (game, n) => (game === PUZZLES ? bt('pieces', { count: n }) : game === WORDS ? bt('tries', { count: n }) : BUILD_KINDS[game].less
  ? bt('seconds', { n: i18n.formatNumber(n / 100, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })
  : i18n.formatNumber(n / 100, { style: 'percent' }));
export const bestText = (b) => (b.game === WORDS && b.best >= NOT_FOUND ? bt('unfound') : bt(BUILD_KINDS[b.game].less ? 'best_road' : 'best_trap', { result: resultText(b.game, b.best), name: b.bestBy }));

function facts(b) {
  const count = (key, n) => (n ? [bt(key, { count: n })] : []);
  if (b.game === LAPS) return [];
  if (b.game === WORDS) return count('letters', b.plan.indexOf(';'));
  if (b.game === TRAPS) { const f = trapFacts(b.plan); return [...count('eggs', f.eggs), ...count('pieces', f.pieces)]; }
  if (b.game === PUZZLES) { const f = puzzleFacts(b.plan); return [...count('crystals', f.crystals), ...count('walls', f.walls)]; }
  if (b.game === ROOMS) return count('pieces', b.plan.split(';').filter((row) => Number(row.split(',')[0]) < 17).length);
  const f = roadFacts(b.plan);
  return [...count('pieces', f.pieces), ...count('hairpins', f.hairpins), ...count('tunnels', f.tunnels), ...count('drops', f.drops)].slice(0, 3);
}

function newsOf({ finished, likes, record } = {}) {
  return [
    ...(record ? [bt('news_record', { name: record })] : []),
    ...(finished ? [bt('news_finished', { count: finished })] : []),
    ...(likes ? [bt('news_likes', { count: likes })] : [])
  ].join(' · ');
}

/** On the home page: the newest road, room, trap, puzzle and word. */
export async function fillHome(el) {
  if (!el) return;
  const pick = (await newestBuilds()).builds || [];
  if (pick.length < 4 || !el.isConnected) return;
  el.innerHTML = pick.map(buildCard).join('');
  el.hidden = false;
}

/** On /me and /builds: what this browser has put up, once there is something. */
export async function fillMine(el) {
  if (!el || !hasOwnBuilds()) return;
  const res = await myBuilds();
  if (!res.ok || !res.builds.length || !el.isConnected) return;
  el.innerHTML = `<h2 class="player-section-heading">${escapeHtml(bt('yours_title'))}</h2><ul class="builds-grid builds-grid--row">${res.builds.map(buildCard).join('')}</ul>`;
  el.hidden = false;
}

export function buildCard(b) {
  return `
    <li>
      <a class="build-card" href="/game/${escapeAttribute(b.game)}?b=${escapeAttribute(b.id)}" data-link>
        ${buildPicture(b.game, b.plan)}
        ${beatenBuild(b.id) ? `<span class="build-beaten">${CHECK}${escapeHtml(bt('beaten'))}</span>` : ''}
        <span class="build-copy">
          <span class="build-best">${escapeHtml(bestText(b))}</span>
          ${newsOf(b.news) ? `<span class="build-news">${escapeHtml(newsOf(b.news))}</span>` : ''}
          <span class="build-by">${escapeHtml(b.game === LAPS ? bt(`places.${b.plan}`) : bt('by', { name: b.by }))}</span>
          <span class="build-facts">${facts(b).map((f) => `<span>${escapeHtml(f)}</span>`).join('')}</span>
          <span class="build-counts"><span class="build-likes" aria-label="${escapeAttribute(bt('likes', { count: b.likes }))}">${HEART}${i18n.formatNumber(b.likes)}</span>${b.finished ? `<span>${escapeHtml(bt('finished', { count: b.finished }))}</span>` : ''}</span>
        </span>
      </a>
    </li>`;
}
