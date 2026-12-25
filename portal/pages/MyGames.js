/**
 * `/me`: games published from this browser, plus the creator key backup and restore.
 * No accounts: the creator key in localStorage is what proves ownership.
 */

import { showFailed } from '../components/FailedPanel.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { showToast } from '../components/Toast.js';
import { listMyGames } from '../creator/gamesApi.js';
import { renderCreatorGameCard, renderSavedGameCard } from '../creator/creatorCards.js';
import { listCartridges } from '../cartridge/cartridgeVault.js';
import { peekCreatorKey, restoreKeyBackup, getCreatorId } from '../creator/creatorIdentity.js';
import { newsText, takeNews } from '../creator/makerNews.js';
import { renderStarters } from '../creator/starters.js';
import { i18n } from '../utils/i18n.js';
import { part } from '../utils/part.js';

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
            <div class="glass-panel empty-state-panel" data-empty>
              <h2 class="player-section-subhead">${escapeHtml(pt('mg_none_title'))}</h2>
              <p class="player-sheet-body">${escapeHtml(pt('mg_none_body'))}</p>
            </div>
            ${renderStarters({ panel: true })}
          `}
        </div>

        <section class="builds-mine" id="mygames-builds" hidden></section>
        <section class="mygames-saved hidden" id="mygames-saved" aria-labelledby="mygames-saved-title">
          <h2 class="player-section-heading" id="mygames-saved-title">${escapeHtml(pt('mg_saved_title'))}</h2>
          <p class="player-sheet-body">${escapeHtml(pt('mg_saved_body'))}</p>
          <div class="ugc-grid" id="mygames-saved-grid"></div>
          <button type="button" class="btn-cyber-outline" id="mygames-saved-manage">${escapeHtml(pt('mg_saved_manage'))}</button>
        </section>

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
    part(() => import('../components/buildCards.js')).then((m) => m.fillMine(document.getElementById('mygames-builds'))).catch(() => {});
    updatePageSEO(pt('mg_seo_title'), pt('mg_seo_desc'));
    document.getElementById('mygames-backup-btn')?.addEventListener('click', async () => {
      const { saveKeyBackupFile } = await part(() => import('../creator/GameDetailsSheet.js'));
      if (saveKeyBackupFile()) showToast(pt('key_downloaded'));
    });
    const input = document.getElementById('mygames-restore-input');
    document.getElementById('mygames-restore-btn')?.addEventListener('click', () => input?.click());
    input?.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const text = await file.text().catch(() => '');
      input.value = '';
      if (peekCreatorKey()) {
        const { askFirst } = await part(() => import('../components/AskSheet.js'));
        if (!await askFirst({ title: pt('key_restore'), text: pt('key_replace_confirm'), button: i18n.t('ask.replace') })) return;
      }
      const res = restoreKeyBackup(text);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      showToast(pt('key_restored'));
      if (this.router?.navigateTo) this.router.navigateTo('/me', { replace: true });
    });

    document.getElementById('mygames-saved-manage')?.addEventListener('click', () => window.openCartridgeStudio?.());
    this._onVault = () => this._loadSaved();
    window.addEventListener('nexora:cartridges_updated', this._onVault);
    this._published = null;
    // What is kept in this browser shows at once, whatever the server does
    await this._loadSaved();
    if (peekCreatorKey()) {
      await this._load();
      await this._loadSaved();
    }
  }

  /** Games kept in this browser that have no public page yet. */
  async _loadSaved() {
    const carts = await listCartridges().catch(() => []);
    const section = document.getElementById('mygames-saved');
    const grid = document.getElementById('mygames-saved-grid');
    if (!section || !grid) return;
    // The list of published games may not have loaded: then trust the mark the game carries.
    const online = this._published;
    const rows = carts.filter(c => !c.publishedId || (online && !online.has(c.publishedId)));
    grid.innerHTML = rows.map(renderSavedGameCard).join('');
    section.classList.toggle('hidden', rows.length === 0);
    // "Nothing published yet" reads as "nothing here" above a row of the player's own games
    document.querySelectorAll('#mygames-results [data-empty], #mygames-results .starters-panel')
      .forEach((el) => el.classList.toggle('hidden', rows.length > 0));
  }

  unmount() {
    if (this._onVault) window.removeEventListener('nexora:cartridges_updated', this._onVault);
    this._onVault = null;
  }

  destroy() {
    this.unmount();
  }

  async _load() {
    const res = await listMyGames();
    const target = document.getElementById('mygames-results');
    if (!target) return;
    if (!res.ok) {
      showFailed(target, pt('mg_failed'), res.error, { games: false });
      return;
    }
    const games = Array.isArray(res.games) ? res.games : [];
    this._published = new Set(games.map(g => g.id));
    const gone = Array.isArray(res.takenDown) ? res.takenDown : [];
    const goneNote = gone.length
      ? `<p class="glass-panel mygames-gone-note" role="note">${escapeHtml(pt('mg_taken_down', { games: gone.join(', ') }))}</p>`
      : '';
    if (games.length === 0) {
      target.innerHTML = `
        ${goneNote}
        <div class="glass-panel empty-state-panel" data-empty>
          <h2 class="player-section-subhead">${escapeHtml(pt('mg_empty_title'))}</h2>
          <p class="player-sheet-body">${escapeHtml(pt('mg_empty_body'))}</p>
        </div>
        ${renderStarters({ panel: true })}`;
      return;
    }
    // A quiet nudge, never a badge or a count on the card: sharing a prompt is optional.
    const withoutPrompt = games.filter(g => !g.hasPrompt).length;
    const news = takeNews(games);
    target.innerHTML = `
      ${goneNote}
      ${news ? `<p class="maker-news maker-news--page"><span class="maker-news-text"><strong>${escapeHtml(pt('news_since'))}</strong> <bdi>${escapeHtml(newsText(news))}</bdi></span></p>` : ''}
      ${withoutPrompt ? `<p class="creator-sheet-fineprint mygames-prompt-note">${escapeHtml(pt('mg_prompt_note', { count: withoutPrompt }))}</p>` : ''}
      <div class="ugc-grid">${games.map(g => renderCreatorGameCard(g, { showState: true, pickNote: true, gained: news?.each[g.id] })).join('')}</div>
    `;
  }
}
