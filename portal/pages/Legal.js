/**
 * Nexora Legal, Compliance & Information Pages View
 * Covers Privacy Policy, Terms of Service, About Us, Contact, and DMCA Takedown.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { SITE_CONFIG } from '../../site.config.js';
import { i18n } from '../utils/i18n.js';
import { StorageVault } from '../utils/storageEngine.js';

function contactLink(role, suffix = '') {
  const address = SITE_CONFIG.emails?.[role];
  if (!address) return 'Contact address unavailable';
  return `<a href="${escapeAttribute('mailto:' + address)}">${escapeHtml(address)}${suffix}</a>`;
}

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

    return `
      <section>
        <h2>1. The short version</h2>
        <p>You can play every game on NexoraPlay (<strong>${siteHost}</strong>) without an account, an email address or a name. NexoraPlay loads zero programmatic third-party ad networks, so nothing follows you around the web, and we don't sell anything about you. Most of what NexoraPlay remembers stays in your own browser.</p>

        <h2>2. What stays in your browser</h2>
        <p>Your browser keeps these on your device. We can't see them:</p>
        <ul>
          <li>Games you saved, games you played recently, your Star Road stars and your level.</li>
          <li>Your sound and theme choices, and your privacy choices.</li>
          <li>Games you add in the Studio before you publish them.</li>
          <li>Your creator key: a secret code that proves you made the games you published. Anyone with it can change or delete those games, so keep a backup and don't share it.</li>
        </ul>
        <p>You can clear all of this in your browser's settings at any time.</p>

        <h2>3. What our server keeps</h2>
        <ul>
          <li><strong>Scores:</strong> when you send a score, we keep the nickname you chose, the score, the game, the date and a random ID made for your browser. The ID lets you erase your scores later.</li>
          <li><strong>Games you publish:</strong> the game file, its title, the name you enter, the AI tool, the description and the cover picture, plus counts of plays and likes. For your creator key we keep only a scrambled copy (a hash), never the key itself.</li>
          <li><strong>Likes and reports:</strong> to count one like or report per person, we keep a scrambled mix of your browser ID and your network address. A report also keeps the reason you type.</li>
          <li><strong>Shared links:</strong> when you share a game as a link, we keep that game file so the link works.</li>
          <li><strong>Stopping spam:</strong> to limit how often anyone can publish, report or send scores, we keep a scrambled copy of your network address for a short time. We never store the address itself.</li>
          <li><strong>Sponsor banners:</strong> we count how many times a banner was shown and clicked each day. These are totals only, with nothing about who saw them.</li>
        </ul>
        <p>NexoraPlay runs on Cloudflare. Like any web host, Cloudflare handles your network address to deliver pages and may keep short-lived logs under its own privacy policy.</p>

        <h2>4. Games made by other people</h2>
        <p>Games that people add or publish run in a locked sandbox. They can't read your NexoraPlay data, your accounts or other websites. Never type a password into a game.</p>

        <h2>5. Children</h2>
        <p>NexoraPlay asks for no personal details. We don't knowingly collect personal information from children under 13. If you think a child has shared something with us, write to us and we will remove it.</p>

        <h2>6. Your choices</h2>
        <p>You can change your privacy choices, or erase every score tied to this browser, here:</p>
        <div class="legal-action-row">
          <button type="button" class="btn-cyber-3d" data-action="open-consent">${escapeHtml(i18n.t('legal.manage_cookies'))}</button>
          <button type="button" class="btn-cyber" id="legal-gdpr-delete-btn">${escapeHtml(i18n.t('legal.erase_btn'))}</button>
        </div>
        <p id="legal-gdpr-status" class="legal-status-msg" role="status" aria-live="polite"></p>
        <p>You can delete games you published from My games. For anything else, such as removing a shared link, write to ${contactLink('privacy')}.</p>
      </section>
    `;
  }

  renderTermsOfService() {
    const siteHost = escapeHtml(SITE_CONFIG.url.replace(/^https?:\/\//i, ''));
    return `
      <section>
        <h2>1. Using NexoraPlay</h2>
        <p>By using NexoraPlay (<strong>${siteHost}</strong>) you agree to these terms. You can play for free, for your own fun.</p>

        <h2>2. Please don't</h2>
        <ul>
          <li>Send fake scores, flood the site with requests or try to get around its limits.</li>
          <li>Publish or share games that are harmful, misleading, illegal or that copy someone else's work without permission.</li>
          <li>Use a game to ask players for passwords or personal details.</li>
          <li>Copy NexoraPlay's own games, design or code without permission.</li>
        </ul>

        <h2>3. Games you publish</h2>
        <p>You keep the rights to games you publish. By publishing, you confirm you're allowed to share the game, and you let NexoraPlay host it, show it, make a cover for it and let people play and share it. You can delete it at any time from My games.</p>
        <p>We may hide or remove any game that breaks these terms, gets reported or causes problems, and we may refuse a game for the public gallery.</p>

        <h2>4. No guarantees</h2>
        <p>NexoraPlay and its games are provided as they are. We do our best to keep them working and safe, but we can't promise they will always be available or free of mistakes. As far as the law allows, we aren't responsible for losses that come from using the site or from sites it links to.</p>

        <h2>5. Changes</h2>
        <p>We may update these terms. The date at the top of this page shows the latest version.</p>
      </section>
    `;
  }

  renderAboutUs() {
    return `
      <section>
        <h2>What NexoraPlay is</h2>
        <p>NexoraPlay is a free games site with two halves. One is our own collection of games that play right in your browser on a phone or a computer. The other is a home for games people make with AI tools like Claude, ChatGPT and Gemini: drop in the file, play it safely, and share it with a link.</p>

        <h2>How we build it</h2>
        <div class="legal-pillars-grid">
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">Fast to start</div>
            <p class="legal-pillar-desc">Games open in a second, with no download, no account and no pop-ups. Once loaded, many keep working without internet.</p>
          </div>
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">Safe by default</div>
            <p class="legal-pillar-desc">Games from other people run in a locked sandbox that can't reach your data or other websites.</p>
          </div>
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">Calm ads</div>
            <p class="legal-pillar-desc">At most one labelled sponsor banner at a time. No video ads and no ad trackers.</p>
          </div>
        </div>
      </section>
    `;
  }

  renderContact() {

    return `
      <section>
        <h2>Write to us</h2>
        <p>We read every message and usually answer within two days.</p>

        <div class="legal-contact-grid">
          <div class="legal-contact-card">
            <div class="legal-contact-title">Help and feedback</div>
            <p class="legal-contact-desc">Something broken, a game idea or a question about your published games.</p>
            ${contactLink('contact', ' &rarr;')}
          </div>

          <div class="legal-contact-card">
            <div class="legal-contact-title">Sponsors</div>
            <p class="legal-contact-desc">Banner spots and weekly themes. See the Advertise page for what we offer.</p>
            ${contactLink('contact', ' &rarr;')}
          </div>

          <div class="legal-contact-card">
            <div class="legal-contact-title">Copyright and takedowns</div>
            <p class="legal-contact-desc">If a game here uses your work without permission.</p>
            ${contactLink('dmca', ' &rarr;')}
          </div>
        </div>
      </section>
    `;
  }

  renderDmca() {
    const siteUrl = escapeHtml(SITE_CONFIG.url);

    return `
      <section>
        <h2>Copyright policy</h2>
        <p>NexoraPlay respects intellectual property rights under 17 U.S.C. &sect; 512 ("DMCA"). We review complete notices about any game on the site, including games people published at <code>/g/&lt;id&gt;</code> and shared links at <code>/c/&lt;id&gt;</code>, and aim to act within <strong>48 hours</strong>.</p>

        <h2>How to Submit a Takedown Notice</h2>
        <ol>
          <li>Your physical or electronic signature as copyright owner or authorized agent.</li>
          <li>Description of the copyrighted work claimed to be infringed.</li>
          <li>Exact URL on <strong>${siteUrl}</strong> (for example <code>${siteUrl}/g/&lt;id&gt;</code>) identifying the material.</li>
          <li>Your contact email and mailing details.</li>
          <li>A good-faith statement that the use is unauthorized, plus a statement under penalty of perjury that your notice is accurate.</li>
        </ol>

        <div class="legal-dmca-box">
          <div class="legal-dmca-title">Designated Copyright Agent Contact:</div>
          <div>NexoraPlay Operations</div>
          <div>Email: ${contactLink('dmca')}</div>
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
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          // Forget the device id only once the server has erased its rows; dropping it first would leave
          // the old scores orphaned with no way to retry the erase.
          await StorageVault.removeSecureSecret('nexora_device_id');
          StorageVault._cachedDeviceId = null;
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
