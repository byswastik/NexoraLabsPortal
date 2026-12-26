/**
 * `/mini`: all the small games on one page, sorted by what one feels like, with the puzzles of the day on top.
 */
import { listingSchema, smallListing } from '../metadata/listing.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { GROUPS, STARTERS, lately, starterCard } from '../creator/starters.js';
import { renderDaily } from '../components/DailyRow.js';

const pt = (key, params) => i18n.t(`pages.${key}`, params);

export class MiniView {
  /** `still`: the page as a search engine or a slow phone first gets it, before it knows who is there. */
  constructor(params, router, { still = false } = {}) {
    this.still = still;
  }

  async render() {
    const row = (title, games) => `
        <section class="search-small">
          <h2 class="category-more-title">${escapeHtml(title)}</h2>
          <div class="starters-row">${games.map(starterCard).join('')}</div>
        </section>`;
    const mine = this.still ? [] : lately();
    return `
      <div class="page-container" id="mini-page">
        <header class="builds-head">
          <h1>${escapeHtml(pt('mini_title', { count: STARTERS.length }))}</h1>
          <p>${escapeHtml(pt('mini_text'))}</p>
        </header>
        ${renderDaily()}
        ${mine.length ? row(pt('mini_lately'), mine) : ''}
        ${GROUPS.map(([key, ids]) => row(pt(key), ids.map((id) => ({ id })))).join('')}
        <section class="glass-panel word-hide">
          <div>
            <h2 class="player-section-heading">${escapeHtml(i18n.t('remix.starters_title'))}</h2>
            <p>${escapeHtml(i18n.t('remix.starters_body'))}</p>
          </div>
          <a class="btn-cyber" href="/create" data-link>${escapeHtml(pt('mini_make'))}</a>
        </section>
      </div>`;
  }

  async init() {
    const all = smallListing();
    updatePageSEO(all.seoTitle, all.seoDesc, '/og/mini.jpg', listingSchema(all));
  }
}
