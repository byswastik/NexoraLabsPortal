/**
 * Nexora Platform Main Footer Component (v2.0 Studio Edition)
 * Accessible, responsive, zero inline styles, linked to Privacy, Terms, About, Contact & DMCA.
 */

import { i18n } from '../utils/i18n.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { SITE_CONFIG } from '../../site.config.js';

export function renderFooter() {
  const year = new Date().getFullYear();
  return `
    <footer class="portal-main-footer">
      <div class="footer-grid-container">
        <div class="footer-col">
          <div class="footer-brand-header">
            <img src="/assets/logo-sm.webp" alt="" width="28" height="28" class="brand-logo-img" decoding="async">
            <span class="footer-brand-title" dir="ltr">
              Nexora<span class="footer-brand-accent">Play</span>
            </span>
          </div>
          <p class="footer-desc">
            ${escapeHtml(i18n.t('footer.tagline'))}
          </p>
          <div class="footer-badge">
            <span class="footer-badge-dot" aria-hidden="true"></span>
            ${escapeHtml(i18n.t('footer.offline_vault'))}
          </div>
        </div>

        <div class="footer-col">
          <div class="footer-col-title">${escapeHtml(i18n.t('pages.explore_games'))}</div>
          <ul class="footer-link-list">
            <li><a href="/" data-link class="footer-link">${escapeHtml(i18n.t('common.all_games'))}</a></li>
            <li><a href="/category/racing" data-link class="footer-link">${escapeHtml(i18n.t('navigation.racing'))}</a></li>
            <li><a href="/category/action" data-link class="footer-link">${escapeHtml(i18n.t('navigation.action'))}</a></li>
            <li><a href="/category/puzzle" data-link class="footer-link">${escapeHtml(i18n.t('navigation.puzzle'))}</a></li>
            <li><a href="/category/arcade" data-link class="footer-link">${escapeHtml(i18n.t('navigation.arcade'))}</a></li>
            <li><a href="/category/2-player" data-link class="footer-link">${escapeHtml(i18n.t('navigation.two_player'))}</a></li>
            <li><a href="/mini" data-link class="footer-link">${escapeHtml(i18n.t('pages.mini_all'))}</a></li>
            <li><a href="/builds" data-link class="footer-link">${escapeHtml(i18n.t('builds.title'))}</a></li>
            <li><a href="/word" data-link class="footer-link">${escapeHtml(i18n.t('word.title'))}</a></li>
            <li><a href="/night" data-link class="footer-link">${escapeHtml(i18n.t('night.title'))}</a></li>
            <li><a href="/favorites" data-link class="footer-link">${escapeHtml(i18n.t('home.favorites'))}</a></li>
            <li><a href="/jam" data-link class="footer-link">${escapeHtml(i18n.t('jams.this_week_link'))}</a></li>
            <li><a href="/feed.xml" class="footer-link" type="application/atom+xml">${escapeHtml(i18n.t('jams.feed_link'))}</a></li>
            <li><a href="/picks.xml" class="footer-link" type="application/atom+xml">${escapeHtml(i18n.t('jams.picks_feed_link'))}</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <div class="footer-col-title">${escapeHtml(i18n.t('footer.legal'))}</div>
          <ul class="footer-link-list">
            <li><a href="/privacy" data-link class="footer-link">${escapeHtml(i18n.t('footer.privacy'))}</a></li>
            <li><a href="/terms" data-link class="footer-link">${escapeHtml(i18n.t('footer.terms'))}</a></li>
            <li><a href="/dmca" data-link class="footer-link">${escapeHtml(i18n.t('footer.dmca'))}</a></li>
            <li>
              <button type="button" data-action="open-consent" class="footer-action-btn">
                ${escapeHtml(i18n.t('footer.cookies'))}
              </button>
            </li>
          </ul>
        </div>

        <div class="footer-col">
          <div class="footer-col-title">${escapeHtml(i18n.t('footer.about'))}</div>
          <ul class="footer-link-list">
            <li><a href="/about" data-link class="footer-link">${escapeHtml(i18n.t('footer.about'))}</a></li>
            <li><a href="/contact" data-link class="footer-link">${escapeHtml(i18n.t('footer.contact'))}</a></li>
            <li><a href="/advertise" data-link class="footer-link">${escapeHtml(i18n.t('footer.advertise'))}</a></li>
            <li><a href="/create" data-link class="footer-link">${escapeHtml(i18n.t('navigation.ai_lab'))}</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom-bar">
        <div class="footer-copyright">
          ${escapeHtml(i18n.t('footer.copyright', { year, site: SITE_CONFIG.name }))}
        </div>
        <div class="footer-bottom-links">
          <a href="/privacy" data-link>${escapeHtml(i18n.t('footer.privacy'))}</a>
          <a href="/terms" data-link>${escapeHtml(i18n.t('footer.terms'))}</a>
          <a href="/dmca" data-link>${escapeHtml(i18n.t('footer.dmca'))}</a>
          <a href="/contact" data-link>${escapeHtml(i18n.t('footer.contact'))}</a>
        </div>
      </div>
    </footer>
  `;
}
