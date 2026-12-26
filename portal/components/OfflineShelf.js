/**
 * The line above the games under "Plays offline": how many are on this device, and a button that
 * saves the rest. Nothing is downloaded until someone asks.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { ALL_GAMES_MB, canSaveGames, isSaved, saveGames, saveSmallGames } from '../utils/offlineGames.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { icon } from '../utils/icons.js';
import { i18n } from '../utils/i18n.js';

const ht = (key, params) => i18n.t(`home.${key}`, params);
let busy = false;

/**
 * @param {HTMLElement} spot
 * @param {() => void} onSaved - called when there are more saved games to show
 */
export function showOfflineShelf(spot, onSaved) {
  const total = GAMES_DATABASE.length;
  const missing = GAMES_DATABASE.map((g) => g.id).filter((id) => !isSaved(id));
  const have = total - missing.length;
  const line = missing.length === 0 ? ht('offline_all', { total }) : ht('offline_count', { have, total });
  spot.classList.remove('hidden');
  if (busy) return;
  spot.innerHTML = `
    <p class="home-offline-line">${icon(missing.length ? 'save' : 'check', 18)}<span id="home-offline-text">${escapeHtml(line)}</span></p>
    ${missing.length && canSaveGames() ? `<button type="button" class="btn-cyber" id="home-offline-save">${escapeHtml(ht('offline_save', { mb: ALL_GAMES_MB }))}</button>` : ''}
  `;
  spot.querySelector('#home-offline-save')?.addEventListener('click', async (e) => {
    if (busy) return;
    busy = true;
    e.currentTarget.remove();
    const say = (words) => {
      const el = document.getElementById('home-offline-text');
      if (el) el.textContent = words;
    };
    let shown = -1;
    say(ht('offline_saving', { percent: 0 }));
    const { failed } = await saveGames(missing, {
      onProgress(share) {
        const percent = Math.floor(share * 10) * 10; // tens, so a screen reader is not flooded
        if (percent !== shown) say(ht('offline_saving', { percent: shown = percent }));
      }
    }).catch(() => ({ failed: missing }));
    await saveSmallGames().catch(() => {});
    busy = false;
    onSaved();
    if (failed.length) say(ht('offline_failed'));
  });
}
