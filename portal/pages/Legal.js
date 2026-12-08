/**
 * Nexora Legal, Compliance & Information Pages View
 * Covers Privacy Policy, Terms of Service, About Us, Contact, and DMCA Takedown.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { SITE_CONFIG } from '../../site.config.js';
import { i18n } from '../utils/i18n.js';
import { StorageVault } from '../utils/storageEngine.js';

export class LegalView {
  constructor(params = {}, router = null) {
    this.params = params;
    this.router = router;

    const path = window.location.pathname.toLowerCase();
    if (path.includes('privacy')) {
      this.currentSection = 'privacy';
    } else if (path.includes('terms')) {
      this.currentSection = 'terms';
    } else if (path.includes('about')) {
      this.currentSection = 'about';
    } else if (path.includes('contact')) {
      this.currentSection = 'contact';
    } else if (path.includes('dmca')) {
      this.currentSection = 'dmca';
    } else if (params.section) {
      this.currentSection = params.section.toLowerCase();
    } else {
      this.currentSection = 'privacy';
    }
  }

  async render() {
    const titles = {
      privacy: i18n.t('legal.privacy_title'),
      terms: i18n.t('legal.terms_title'),
      about: i18n.t('legal.about_title'),
      contact: i18n.t('legal.contact_title'),
      dmca: i18n.t('legal.dmca_title')
    };

    const sectionTitle = titles[this.currentSection] || i18n.t('legal.privacy_title');

    return `
      <div class="page-container legal-page-container">
        <div class="legal-header">
          <a href="/" data-link class="legal-back-link">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
            ${escapeHtml(i18n.t('legal.back_to_arcade'))}
          </a>
          <h1 class="legal-page-title">
            ${escapeHtml(sectionTitle)}
          </h1>
          <p class="legal-updated-text">${escapeHtml(i18n.t('legal.last_updated'))}</p>
        </div>

        <div class="legal-nav-tabs">
          <a href="/privacy" data-link class="legal-tab ${this.currentSection === 'privacy' ? 'active active-tab' : ''}">${escapeHtml(i18n.t('legal.privacy_tab'))}</a>
          <a href="/terms" data-link class="legal-tab ${this.currentSection === 'terms' ? 'active active-tab' : ''}">${escapeHtml(i18n.t('legal.terms_tab'))}</a>
          <a href="/about" data-link class="legal-tab ${this.currentSection === 'about' ? 'active active-tab' : ''}">${escapeHtml(i18n.t('legal.about_tab'))}</a>
          <a href="/contact" data-link class="legal-tab ${this.currentSection === 'contact' ? 'active active-tab' : ''}">${escapeHtml(i18n.t('legal.contact_tab'))}</a>
          <a href="/dmca" data-link class="legal-tab ${this.currentSection === 'dmca' ? 'active active-tab' : ''}">${escapeHtml(i18n.t('legal.dmca_tab'))}</a>
        </div>

        <div class="glass-panel legal-content-card">
          ${this.renderSectionContent()}
        </div>
      </div>
    `;
  }

  renderSectionContent() {
    switch (this.currentSection) {
      case 'privacy':
        return this.renderPrivacyPolicy();
      case 'terms':
        return this.renderTermsOfService();
      case 'about':
        return this.renderAboutUs();
      case 'contact':
        return this.renderContact();
      case 'dmca':
        return this.renderDmca();
      default:
        return this.renderPrivacyPolicy();
    }
  }

  renderPrivacyPolicy() {
    const siteHost = escapeHtml(SITE_CONFIG.url.replace(/^https?:\/\//i, ''));
    const privacyEmail = escapeHtml(SITE_CONFIG.emails?.privacy || 'byswastik@gmail.com');
    const privacyHref = escapeAttribute(`mailto:${SITE_CONFIG.emails?.privacy || 'byswastik@gmail.com'}`);

    return `
      <section>
        <h2>1. Introduction &amp; Overview</h2>
        <p>NexoraPlay ("we", "us", or "our") operates the instant browser gaming platform at <strong>${siteHost}</strong>. We respect your privacy and minimize data collection from the ground up: you can play every game on NexoraPlay without creating an account, submitting an email address, or sharing personal information.</p>

        <h2>2. Local Browser Storage &amp; IndexedDB Vault</h2>
        <p>To save your game progress, audio settings, and local AI cartridges, NexoraPlay stores data strictly inside your own browser (<code>localStorage</code> and <code>IndexedDB</code>):</p>
        <ul>
          <li><code>nexora_favorites</code> &amp; <code>nexora_recent_games</code>: Remembers your favorite and recently played games.</li>
          <li><code>nexora_game_muted</code>, <code>nexora_ambient_on</code>, <code>nexora_theme</code>: Stores audio and visual theme choices (Sunlit Playground or Midnight OLED).</li>
          <li><code>nexora_consent_v1</code>: Records your privacy preferences.</li>
          <li><code>nexora_cartridge_vault</code> (IndexedDB): Holds custom HTML games you choose to import in the Bring-Your-Own-Game Deck.</li>
        </ul>
        <p>You can clear local data at any time through your browser settings or via the "Reset" actions inside the portal.</p>

        <h2>3. Edge Leaderboards, Device Identifier &amp; Shared Cartridges (Cloudflare D1)</h2>
        <ul>
          <li><strong>Public High Scores (<code>/api/scores</code>, <code>/api/leaderboard</code>):</strong> When you submit a new high score, your chosen display nickname, numeric score, optional seed ID, game ID, and a pseudonymous random <code>device_id</code> (stored locally in IndexedDB) are recorded in Cloudflare D1 to enforce anti-cheat run verification and allow per-device leaderboard deletion.</li>
          <li><strong>Abuse Prevention Rate Limits:</strong> Write endpoints hash the request IP address (normalized to /64 for IPv6) with our server-side <code>RATE_LIMIT_SALT</code> to enforce 5/hr cartridge upload limits, 15/hr abuse reports, and 20/hr score limits. Raw IP addresses are never stored in D1.</li>
          <li><strong>User-Shared AI Cartridges (<code>/c/&lt;id&gt;</code>):</strong> Only when you explicitly click <em>Share via Cloud Link</em> is a sanitized HTML cartridge (up to 64 KB) stored in D1 so friends can open it via link.</li>
        </ul>

        <h2>4. Split-Trust Sandboxing &amp; Air-Gapped Custom Games</h2>
        <p>First-party curated games run in isolated same-origin sandboxed iframes (<code>sandbox="allow-scripts allow-pointer-lock allow-same-origin"</code>) strictly restricted to local storage proxies, while untrusted BYOG custom cartridges run inside opaque <code>sandbox="allow-scripts allow-pointer-lock"</code> (null-origin) iframes with Content Security Policy <code>connect-src blob: data: &lt;origin&gt;/vendor/</code> so bundled local engines load offline with zero external network egress.</p>

        <h2>5. Zero Third-Party Ad Networks &amp; Privacy Standards (GDPR / CCPA / COPPA)</h2>
        <p><strong>NexoraPlay loads zero programmatic third-party ad networks</strong> (no Google AdSense, no behavioral ad trackers, and no pop-unders). Optional diagnostics and sponsor slots default to OFF unless you explicitly opt in. We do not knowingly collect personal identifiable information from children under 13.</p>

        <h2>6. Your Rights, GDPR Erasure &amp; Contact</h2>
        <p>You can inspect or toggle storage preferences, or erase all remote leaderboard records tied to your browser's <code>device_id</code> via <code>POST /api/privacy/delete</code>, at any time:</p>
        <div class="legal-action-row">
          <button type="button" class="btn-cyber-3d" data-action="open-consent">${escapeHtml(i18n.t('legal.manage_cookies'))}</button>
          <button type="button" class="btn-cyber" id="legal-gdpr-delete-btn">${escapeHtml(i18n.t('legal.erase_btn'))}</button>
        </div>
        <p id="legal-gdpr-status" class="legal-status-msg" role="status" aria-live="polite"></p>
        <p>For manual deletion requests targeting a shared <code>/c/&lt;id&gt;</code> cartridge, email <a href="${privacyHref}">${privacyEmail}</a>.</p>
      </section>
    `;
  }

  renderTermsOfService() {
    const siteHost = escapeHtml(SITE_CONFIG.url.replace(/^https?:\/\//i, ''));
    return `
      <section>
        <h2>1. Acceptance of Terms</h2>
        <p>By accessing or using NexoraPlay (<strong>${siteHost}</strong>), you agree to these Terms of Service and applicable laws.</p>

        <h2>2. Permitted Use</h2>
        <p>NexoraPlay grants a free, personal, non-commercial license to play hosted games and load your own lawful HTML5 cartridges in the BYOG Deck. You agree not to:</p>
        <ul>
          <li>Spam leaderboard or cartridge API endpoints, bypass rate limits, or submit automated/forged scores.</li>
          <li>Upload malicious, infringing, deceptive, or illegal HTML payloads via shared <code>/c/&lt;id&gt;</code> cartridge links.</li>
          <li>Re-distribute proprietary NexoraPlay source builds or assets without permission.</li>
        </ul>

        <h2>3. Intellectual Property &amp; User Cartridges</h2>
        <p>Original NexoraPlay portal UI, branding, and built-in games belong to NexoraPlay or their respective CC0/MIT asset authors. Custom HTML games loaded via BYOG remain the responsibility of the person who created or shared them.</p>

        <h2>4. Disclaimer of Warranties &amp; Limitation of Liability</h2>
        <p>All games and BYOG sharing tools are provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind. To the maximum extent permitted by law, NexoraPlay is not liable for indirect, incidental, or consequential damages arising from platform use or third-party links.</p>
      </section>
    `;
  }

  renderAboutUs() {
    return `
      <section>
        <h2>The NexoraPlay Mission</h2>
        <p>NexoraPlay was built around a simple goal: <strong>instant, ad-clutter-free browser games that feel crisp on both desktop and phone</strong>.</p>
        <p>Instead of bloated bundles, dark patterns, or forced redirects, NexoraPlay curates hand-tuned HTML5, PixiJS, and Three.js games alongside an air-gapped Bring-Your-Own-Game Deck for running your own AI-built HTML5 games.</p>

        <h2>Core Engineering Pillars</h2>
        <div class="legal-pillars-grid">
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">⚡ Instant Edge Loading</div>
            <p class="legal-pillar-desc">Static edge hosting with an Offline Vault service worker and zero heavy runtime dependencies.</p>
          </div>
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">🛡️ Sandboxed BYOG Deck</div>
            <p class="legal-pillar-desc">Play and share single-file AI HTML5 &amp; Three.js cartridges in an isolated <code>connect-src 'none'</code> sandbox.</p>
          </div>
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">📱 Responsive Controls</div>
            <p class="legal-pillar-desc">Tactile touch zones on phones, crisp keyboard/mouse controls on desktop, and Sunlit + Midnight OLED themes.</p>
          </div>
        </div>
      </section>
    `;
  }

  renderContact() {
    const contactEmail = escapeHtml(SITE_CONFIG.emails?.contact || 'byswastik@gmail.com');
    const contactHref = escapeAttribute(`mailto:${SITE_CONFIG.emails?.contact || 'byswastik@gmail.com'}`);
    const dmcaEmail = escapeHtml(SITE_CONFIG.emails?.dmca || 'byswastik@gmail.com');
    const dmcaHref = escapeAttribute(`mailto:${SITE_CONFIG.emails?.dmca || 'byswastik@gmail.com'}`);

    return `
      <section>
        <h2>Get In Touch</h2>
        <p>Report a bug, request removal of a shared cartridge link, or ask about sponsoring a clean slot on NexoraPlay:</p>

        <div class="legal-contact-grid">
          <div class="legal-contact-card">
            <div class="legal-contact-title">General Support &amp; Feedback</div>
            <p class="legal-contact-desc">Questions, bug reports, or Gold Supporter Key support.</p>
            <a href="${contactHref}">${contactEmail} &rarr;</a>
          </div>

          <div class="legal-contact-card">
            <div class="legal-contact-title">Creator Syndication &amp; Sponsors</div>
            <p class="legal-contact-desc">Direct sponsorship inquiries or licensing questions.</p>
            <a href="${contactHref}">${contactEmail} &rarr;</a>
          </div>

          <div class="legal-contact-card">
            <div class="legal-contact-title">DMCA &amp; Takedown Notices</div>
            <p class="legal-contact-desc">Fast takedowns within 48 hours of verified notice.</p>
            <a href="${dmcaHref}">${dmcaEmail} &rarr;</a>
          </div>
        </div>
      </section>
    `;
  }

  renderDmca() {
    const siteUrl = escapeHtml(SITE_CONFIG.url);
    const dmcaEmail = escapeHtml(SITE_CONFIG.emails?.dmca || 'byswastik@gmail.com');
    const dmcaHref = escapeAttribute(`mailto:${SITE_CONFIG.emails?.dmca || 'byswastik@gmail.com'}`);

    return `
      <section>
        <h2>DMCA Copyright Policy &amp; 48-Hour Takedown Commitment</h2>
        <p>NexoraPlay respects intellectual property rights under 17 U.S.C. &sect; 512 ("DMCA"). Verified notices targeting any hosted asset or user-shared <code>/c/&lt;id&gt;</code> cartridge are reviewed and acted upon within <strong>48 hours</strong>.</p>

        <h2>How to Submit a Takedown Notice</h2>
        <ol>
          <li>Your physical or electronic signature as copyright owner or authorized agent.</li>
          <li>Description of the copyrighted work claimed to be infringed.</li>
          <li>Exact URL on <strong>${siteUrl}</strong> (for example <code>${siteUrl}/c/&lt;id&gt;</code>) identifying the material.</li>
          <li>Your contact email and mailing details.</li>
          <li>A good-faith statement that the use is unauthorized, plus a statement under penalty of perjury that your notice is accurate.</li>
        </ol>

        <div class="legal-dmca-box">
          <div class="legal-dmca-title">Designated Copyright Agent Contact:</div>
          <div>NexoraPlay Operations</div>
          <div>Email: <a href="${dmcaHref}">${dmcaEmail}</a></div>
          <div>Subject Line: "DMCA Takedown Notice"</div>
        </div>
      </section>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;

    const deleteBtn = document.getElementById('legal-gdpr-delete-btn');
    const statusEl = document.getElementById('legal-gdpr-status');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        deleteBtn.disabled = true;
        try {
          const deviceId = await StorageVault.getOrCreateDeviceId();
          const res = await fetch('/api/privacy/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deviceId })
          });
          await StorageVault.removeSecureSecret('nexora_device_id');
          StorageVault._cachedDeviceId = null;
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          if (statusEl) statusEl.textContent = i18n.t('legal.erase_done');
        } catch (_) {
          if (statusEl) statusEl.textContent = i18n.t('legal.erase_fail');
        } finally {
          deleteBtn.disabled = false;
        }
      });
    }

    const titles = {
      privacy: i18n.t('legal.privacy_title'),
      terms: i18n.t('legal.terms_title'),
      about: i18n.t('legal.about_title'),
      contact: i18n.t('legal.contact_title'),
      dmca: i18n.t('legal.dmca_title')
    };
    const title = `${titles[this.currentSection] || 'Legal Information'} | ${SITE_CONFIG.name}`;
    const desc = `${titles[this.currentSection] || 'Legal documentation'} for ${SITE_CONFIG.name}. Zero ad trackers, transparent D1 storage, and sandboxed browser gaming.`;
    const sectionTitle = titles[this.currentSection] || 'Legal Information';
    const canonical = `${SITE_CONFIG.url}/${this.currentSection}`;
    updatePageSEO(title, desc, null, {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": `${canonical}#webpage`,
          "name": sectionTitle,
          "description": desc,
          "url": canonical
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${canonical}#breadcrumb`,
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE_CONFIG.url}/` },
            { "@type": "ListItem", "position": 2, "name": sectionTitle, "item": canonical }
          ]
        }
      ]
    });
  }

  unmount() {}
}
