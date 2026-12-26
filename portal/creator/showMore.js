/**
 * "Show more" under a list of games that comes by the page: the next ones join the list, none twice
 * (a like or a new game can move others down a place meanwhile), and the keyboard goes to the first.
 */

import { escapeHtml } from '../utils/escapeHtml.js';
import { showToast } from '../components/Toast.js';
import { i18n } from '../utils/i18n.js';

/**
 * @param {Element} list the grid the cards are in
 * @param {Array} games the games of the first page, already in it
 * @param {(page: number) => Promise} load answers like the gallery: { ok, games, hasMore }
 * @param {(game: object, index: number) => string} markup one card
 */
export function showMoreButton(list, games, load, markup) {
  const known = new Set(games.map((g) => g.id));
  let page = 1;
  const wrap = document.createElement('div');
  wrap.className = 'load-more-wrapper';
  wrap.innerHTML = `<button type="button" class="btn-cyber-3d">${escapeHtml(i18n.t('creator.show_more'))}</button>`;
  const btn = wrap.firstElementChild;
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    const res = await load(page + 1);
    btn.disabled = false;
    if (!wrap.isConnected) return;
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    page += 1;
    const fresh = (res.games || []).filter((g) => !known.has(g.id));
    const start = known.size;
    fresh.forEach((g) => known.add(g.id));
    list.insertAdjacentHTML('beforeend', fresh.map((g, i) => markup(g, start + i)).join(''));
    list.children[start]?.querySelector('a')?.focus({ preventScroll: true });
    if (!res.hasMore) wrap.remove();
  });
  list.after(wrap);
  return wrap;
}
