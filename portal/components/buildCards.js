/** One road or trap from the players' gallery as a card: its picture, its maker, and what there is to beat. */
import { BUILD_KINDS, roadFacts, trapFacts } from '../../shared/builds.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { buildPicture } from './buildPicture.js';

export const ROADS = 'neon-drift-3d';
export const TRAPS = 'draw-to-smash';
export const bt = (key, params) => i18n.t(`builds.${key}`, params);
export const isRoad = (game) => BUILD_KINDS[game]?.kind === 'road';
export const HEART = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 21.4l-1.5-1.4C5.4 15.4 2 12.3 2 8.5 2 5.4 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.4 22 8.5c0 3.8-3.4 6.9-8.5 11.5z"/></svg>';

/** "21.08 s" for a road, "64%" of the ink for a trap. */
export const resultText = (game, n) => (isRoad(game)
  ? bt('seconds', { n: i18n.formatNumber(n / 100, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })
  : i18n.formatNumber(n / 100, { style: 'percent' }));
export const bestText = (b) => bt(isRoad(b.game) ? 'best_road' : 'best_trap', { result: resultText(b.game, b.best), name: b.bestBy });

function facts(b) {
  const count = (key, n) => (n ? [bt(key, { count: n })] : []);
  if (!isRoad(b.game)) { const f = trapFacts(b.plan); return [...count('eggs', f.eggs), ...count('pieces', f.pieces)]; }
  const f = roadFacts(b.plan);
  return [...count('pieces', f.pieces), ...count('hairpins', f.hairpins), ...count('tunnels', f.tunnels), ...count('drops', f.drops)].slice(0, 3);
}

export function buildCard(b) {
  return `
    <li>
      <a class="build-card" href="/game/${escapeAttribute(b.game)}?b=${escapeAttribute(b.id)}" data-link>
        ${buildPicture(b.game, b.plan)}
        <span class="build-copy">
          <span class="build-best">${escapeHtml(bestText(b))}</span>
          <span class="build-by">${escapeHtml(bt('by', { name: b.by }))}</span>
          <span class="build-facts">${facts(b).map((f) => `<span>${escapeHtml(f)}</span>`).join('')}</span>
          <span class="build-counts"><span class="build-likes" aria-label="${escapeAttribute(bt('likes', { count: b.likes }))}">${HEART}${i18n.formatNumber(b.likes)}</span><span>${escapeHtml(bt('finished', { count: b.finished }))}</span></span>
        </span>
      </a>
    </li>`;
}
