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
import { i18n } from '../utils/i18n.js';

const pt = (key, params) => i18n.t(`cpub.${key}`, params);

export class MyGamesView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
  }

  async render() {
    const hasKey = Boolean(peekCreatorKey());
    const creatorId = hasKey ? getCreatorId() : null;
    return `
      <div class="page-container creator-page">
        <header class="creator-page-head">
          <h1>${escapeHtml(pt('mg_title'))}</h1>
          <p>${escapeHtml(pt('mg_intro'))}</p>
          <div class="creator-page-actions">
            <a class="btn-cyber" href="/" data-link>${escapeHtml(pt('mg_add'))}</a>
            ${creatorId ? `<a class="btn-cyber-outline" href="/u/${encodeURIComponent(creatorId)}" data-link>${escapeHtml(pt('mg_public_page'))}</a>` : ''}
          </div>
        </header>

        <div id="mygames-results" aria-live="polite">
          ${hasKey ? `
            <div class="ugc-grid ugc-grid--loading" aria-hidden="true">
              ${Array.from({ length: 4 }, () => '<div class="ugc-card ugc-card--skeleton"></div>').join('')}
            </div>
          ` : `
            <div class="glass-panel empty-state-panel">
              <h2 class="player-section-subhead">${escapeHtml(pt('mg_none_title'))}</h2>
              <p class="player-sheet-body">${escapeHtml(pt('mg_none_body'))}</p>
            </div>
          `}
        </div>

        <section class="glass-panel creator-key-panel">
          <h2 class="player-section-subhead">${escapeHtml(pt('key_title'))}</h2>
          <p class="player-sheet-body">${escapeHtml(pt('key_body'))}</p>
          <div class="creator-key-actions">
            <button type="button" class="btn-cyber-outline" id="mygames-backup-btn" ${hasKey ? '' : 'disabled'}>${escapeHtml(pt('key_backup'))}</button>
            <button type="button" class="btn-cyber-outline" id="mygames-restore-btn">${escapeHtml(pt('key_restore'))}</button>
            <input type="file" class="sr-only" id="mygames-restore-input" accept=".json,application/json">
          </div>
          <p class="creator-sheet-fineprint">${escapeHtml(pt('key_fine'))}</p>
        </section>
      </div>
    `;
  }

  async init() {
    updatePageSEO(pt('mg_seo_title'), pt('mg_seo_desc'));
    document.getElementById('mygames-backup-btn')?.addEventListener('click', async () => {
      const { saveKeyBackupFile } = await import('../creator/GameDetailsSheet.js');
      if (saveKeyBackupFile()) showToast(pt('key_downloaded'));
    });
    const input = document.getElementById('mygames-restore-input');
    document.getElementById('mygames-restore-btn')?.addEventListener('click', () => input?.click());
    input?.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const text = await file.text().catch(() => '');
      if (peekCreatorKey() && typeof window.confirm === 'function' &&
          !window.confirm(pt('key_replace_confirm'))) {
        input.value = '';
        return;
      }
      const res = restoreKeyBackup(text);
      input.value = '';
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      showToast(pt('key_restored'));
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
          <h2 class="player-section-subhead">${escapeHtml(pt('mg_failed'))}</h2>
          <p class="player-sheet-body">${escapeHtml(res.error)}</p>
        </div>`;
      return;
    }
    const games = Array.isArray(res.games) ? res.games : [];
    if (games.length === 0) {
      target.innerHTML = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">${escapeHtml(pt('mg_empty_title'))}</h2>
          <p class="player-sheet-body">${escapeHtml(pt('mg_empty_body'))}</p>
        </div>`;
      return;
    }
    // A quiet nudge, never a badge or a count on the card: sharing a prompt is optional.
    const withoutPrompt = games.filter(g => !g.hasPrompt).length;
    target.innerHTML = `
      ${withoutPrompt ? `<p class="creator-sheet-fineprint mygames-prompt-note">${escapeHtml(pt('mg_prompt_note', { count: withoutPrompt }))}</p>` : ''}
      <div class="ugc-grid">${games.map(g => renderCreatorGameCard(g, { showState: true, pickNote: true })).join('')}</div>
    `;
  }
}
