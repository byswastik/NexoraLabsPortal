/**
 * `/advertise`: how to book the sponsor banner. Same words as the prerendered page
 * (shared/advertise-page.js), plus the live 30-day banner numbers.
 */

import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { SITE_CONFIG } from '../../site.config.js';
import { ADVERTISE_PAGE, renderAdvertiseArticle, formatStat } from '../../shared/advertise-page.js';

export class AdvertiseView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this._token = 0;
  }

  async render() {
    const address = SITE_CONFIG.emails?.contact;
    const contactHtml = address
      ? `Write to <a href="${escapeAttribute(`mailto:${address}?subject=${encodeURIComponent('Sponsor banner on NexoraPlay')}`)}">${escapeHtml(address)}</a> with your brand, the spot you want and the dates. We answer within two days.`
      : 'Write to us from the <a href="/contact" data-link>Contact page</a> with your brand, the spot you want and the dates. We answer within two days.';
    const ctaHref = address ? `mailto:${address}?subject=${encodeURIComponent('Sponsor banner on NexoraPlay')}` : '/contact';
    return `<div class="page-container advertise-container">${renderAdvertiseArticle({ contactHtml, ctaHref, ctaSpa: !address })}</div>`;
  }

  init() {
    updatePageSEO(ADVERTISE_PAGE.title, ADVERTISE_PAGE.description);
    const token = ++this._token;
    fetch('/api/sponsor/stats', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (token !== this._token || !data?.ok || !(data.bannerViews > 0)) return;
        const el = document.getElementById('advertise-stats');
        if (!el) return;
        el.textContent = `In the last ${data.days} days, banners here were seen ${formatStat(data.bannerViews)} times and clicked ${formatStat(data.bannerClicks)} times.`;
        el.hidden = false;
      })
      .catch(() => {});
  }

  unmount() {
    this._token++;
  }
}
