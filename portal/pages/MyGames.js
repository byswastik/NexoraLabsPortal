/**
 * `/me`: games published from this browser, plus the creator key backup and restore.
 * No accounts: the creator key in localStorage is what proves ownership.
 */

import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { showToast } from '../components/Toast.js';
import { listMyGames } from '../creator/gamesApi.js';
import { renderCreatorGameCard } from '../creator/creatorCards.js';
import { peekCreatorKey, restoreKeyBackup, getCreatorId } from '../creator/creatorIdentity.js';

export class MyGamesView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
  }

  async render() {
    const hasKey = Boolean(peekCreatorKey());
    return `
      <div class="page-container creator-page">
        <header class="creator-page-head">
          <h1>My games</h1>
          <p>Games published from this browser. Open one and press Edit to change it, replace the file, or delete it.</p>
          <a class="btn-cyber" href="/" data-link>Add a game</a>
        </header>

        <div id="mygames-results" aria-live="polite">
          ${hasKey ? `
            <div class="ugc-grid ugc-grid--loading" aria-hidden="true">
              ${Array.from({ length: 4 }, () => '<div class="ugc-card ugc-card--skeleton"></div>').join('')}
            </div>
          ` : `
            <div class="glass-panel empty-state-panel">
              <h2 class="player-section-subhead">Nothing published from this browser yet</h2>
              <p class="player-sheet-body">Drop a game on the home page, play it, then press Publish. If you published from another browser, restore your key below.</p>
            </div>
          `}
        </div>

        <section class="glass-panel creator-key-panel">
          <h2 class="player-section-subhead">Your creator key</h2>
          <p class="player-sheet-body">There are no passwords here. A private key saved in this browser lets you edit and delete your games. If you clear this browser's data or switch devices, you need a backup of the key.</p>
          <div class="creator-key-actions">
            <button type="button" class="btn-cyber-outline" id="mygames-backup-btn" ${hasKey ? '' : 'disabled'}>Download key backup</button>
            <button type="button" class="btn-cyber-outline" id="mygames-restore-btn">Restore from backup</button>
            <input type="file" class="sr-only" id="mygames-restore-input" accept=".json,application/json">
          </div>
          <p class="creator-sheet-fineprint">Keep the backup private. Anyone who has it can edit or delete your games.</p>
        </section>
      </div>
    `;
  }

  async init() {
    updatePageSEO('My games | NexoraPlay', 'Games you published on NexoraPlay.');
    document.getElementById('mygames-backup-btn')?.addEventListener('click', async () => {
      const { saveKeyBackupFile } = await import('../creator/GameDetailsSheet.js');
      if (saveKeyBackupFile()) showToast('Key backup downloaded');
    });
    const input = document.getElementById('mygames-restore-input');
    document.getElementById('mygames-restore-btn')?.addEventListener('click', () => input?.click());
    input?.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const text = await file.text().catch(() => '');
      if (peekCreatorKey() && typeof window.confirm === 'function' &&
          !window.confirm('This browser already has a creator key. Replace it with the one in the backup? Games made with the current key stay online, but you can only edit them with that key.')) {
        input.value = '';
        return;
      }
      const res = restoreKeyBackup(text);
      input.value = '';
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      showToast('Key restored');
      if (this.router?.navigateTo) this.router.navigateTo('/me', { replace: true });
    });

    if (peekCreatorKey()) await this._load();
  }

  async _load() {
    const res = await listMyGames();
    const target = document.getElementById('mygames-results');
    if (!target) return;
    if (!res.ok) {
      target.innerHTML = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">Your games could not load</h2>
          <p class="player-sheet-body">${escapeHtml(res.error)}</p>
        </div>`;
      return;
    }
    const games = Array.isArray(res.games) ? res.games : [];
    if (games.length === 0) {
      target.innerHTML = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">No published games yet</h2>
          <p class="player-sheet-body">Drop a game on the home page, play it, then press Publish.</p>
        </div>`;
      return;
    }
    const creatorId = getCreatorId();
    target.innerHTML = `
      <div class="ugc-grid">${games.map(g => renderCreatorGameCard(g, { showState: true })).join('')}</div>
      ${creatorId ? `<p class="creator-profile-link"><a href="/u/${encodeURIComponent(creatorId)}" data-link>See your public page</a></p>` : ''}
    `;
  }
}
