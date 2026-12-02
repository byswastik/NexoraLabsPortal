/**
 * Nexora Legal, Compliance & Information Pages View
 * Covers Privacy Policy, Terms of Service, About Us, Contact, and DMCA Takedown.
 * Fully compliant with GDPR Art. 13, UK GDPR, CCPA, COPPA, and standard digital publisher guidelines.
 */

import { escapeHtml } from '../utils/escapeHtml.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { SITE_CONFIG } from '../../site.config.js';

export class LegalView {
  constructor(params = {}, router = null) {
    this.params = params;
    this.router = router;
    
    // Determine section from path or route param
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
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
      about: 'About NexoraPlay',
      contact: 'Contact & Support',
      dmca: 'DMCA & Copyright Policy'
    };

    const sectionTitle = titles[this.currentSection] || 'Legal Information';

    return `
      <div class="page-container legal-page-container">
        <!-- Breadcrumb & Header -->
        <div class="legal-header">
          <a href="/" data-link class="legal-back-link">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
            Back to Dashboard
          </a>
          <h1 class="legal-page-title">
            ${escapeHtml(sectionTitle)}
          </h1>
          <p class="legal-updated-text">Last updated: October 2026 • Effective immediately</p>
        </div>

        <!-- Section Navigation Tabs -->
        <div class="legal-nav-tabs">
          <a href="/privacy" data-link class="legal-tab ${this.currentSection === 'privacy' ? 'active active-tab' : ''}">Privacy Policy</a>
          <a href="/terms" data-link class="legal-tab ${this.currentSection === 'terms' ? 'active active-tab' : ''}">Terms of Service</a>
          <a href="/about" data-link class="legal-tab ${this.currentSection === 'about' ? 'active active-tab' : ''}">About Us</a>
          <a href="/contact" data-link class="legal-tab ${this.currentSection === 'contact' ? 'active active-tab' : ''}">Contact & Support</a>
          <a href="/dmca" data-link class="legal-tab ${this.currentSection === 'dmca' ? 'active active-tab' : ''}">DMCA Notice</a>
        </div>

        <!-- Main Content Area -->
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
    return `
      <section>
        <h2>1. Introduction & Overview</h2>
        <p>NexoraPlay ("we", "us", or "our") operates the instant browser gaming platform at <strong>nexoraplay.com</strong>. We respect your privacy and are committed to protecting it in accordance with applicable data protection laws, including the General Data Protection Regulation (GDPR), the UK Data Protection Act, and the California Consumer Privacy Act (CCPA).</p>
        <p>NexoraPlay is designed from the ground up to minimize data collection. You can play all games on our platform without creating an account, providing an email address, or submitting any personal information.</p>

        <h2>2. Information We Store Locally (Local Storage)</h2>
        <p>To provide core game functionality, persistent scores, and personalization, our platform stores small key-value data directly in your browser's <code>localStorage</code>. This data never leaves your device and is not sold to any third party:</p>
        <ul>
          <li><code>nexora_user_xp</code>, <code>nexora_player_level</code>: Tracks your gameplay progress and level tier locally.</li>
          <li><code>nexora_favorites</code>: Saves your favorited game titles for quick access in your collection.</li>
          <li><code>nexora_recent_games</code>: Records the last played games so you can resume where you left off.</li>
          <li><code>nexora_sound_muted</code>, <code>nexora_ambient_on</code>: Saves your volume and audio preferences.</li>
          <li><code>nexora_theme</code>: Remembers your preferred portal visual style (Sunlit Playground or Midnight OLED).</li>
          <li><code>nexora_consent_v1</code>: Stores your cookie and privacy consent choices.</li>
          <li>Individual game state keys: Saves in-game level progress, coins, or upgrades inside isolated sandboxed contexts.</li>
        </ul>
        <p>You can clear this data at any time via your browser settings or by clicking "Reset Data" in the portal sidebar.</p>

        <h2>3. Game Sandboxing & Security</h2>
        <p>All catalog games on NexoraPlay run in strictly isolated browser <code>&lt;iframe&gt;</code> sandboxes (with <code>sandbox="allow-scripts allow-pointer-lock"</code>). Games cannot access your camera, microphone, geolocation, device storage, or credentials. Communication between games and the parent portal occurs solely via secure postMessage handshakes.</p>

        <h2>4. Advertising & Third-Party Cookies</h2>
        <p>NexoraPlay is funded through digital advertising. We work with non-invasive ad providers (such as Google AdSense / H5 Games Ads and privacy-conscious display networks). In accordance with GDPR and ePrivacy guidelines:</p>
        <ul>
          <li>Users in the European Economic Area (EEA) and the United Kingdom are presented with a Consent Management banner prior to non-essential cookie placement.</li>
          <li>We honor your preferences. If you select "Essential Only", advertising tracking cookies are suppressed.</li>
          <li>You may update your consent preferences at any time by clicking "Cookie Settings" in the footer.</li>
        </ul>

        <h2>5. Children's Privacy (COPPA & Age-Appropriate Design)</h2>
        <p>NexoraPlay is family-friendly and kid-safe by design. We do not knowingly collect personal identifiable information (PII) from children under the age of 13. There are no public chat rooms, no unmoderated communication channels, and no user-generated profile uploads. If you believe a child has provided us with personal information, please contact us immediately at <a href="mailto:privacy@nexoraplay.com">privacy@nexoraplay.com</a> and we will swiftly delete such records.</p>

        <h2>6. Your Rights (GDPR & CCPA)</h2>
        <p>Depending on your jurisdiction, you have the right to:</p>
        <ul>
          <li>Know what personal data is processed about you.</li>
          <li>Request deletion of any data held.</li>
          <li>Opt-out of non-essential tracking cookies and personalized advertising.</li>
          <li>Non-discrimination for exercising your privacy rights.</li>
        </ul>

        <h2>7. Contact Us</h2>
        <p>For questions or privacy concerns, reach our Data Protection team at: <a href="mailto:privacy@nexoraplay.com">privacy@nexoraplay.com</a>.</p>
      </section>
    `;
  }

  renderTermsOfService() {
    return `
      <section>
        <h2>1. Acceptance of Terms</h2>
        <p>By accessing or using NexoraPlay (nexoraplay.com), you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any part of these terms, you are prohibited from using or accessing this site.</p>

        <h2>2. Permitted Use & Entertainment License</h2>
        <p>NexoraPlay grants you a revocable, non-exclusive, non-transferable, personal license to play games hosted on the platform for personal, non-commercial entertainment purposes through a standard web browser. You agree not to:</p>
        <ul>
          <li>Automate, scrape, spider, or exploit the platform using bots or unauthorized scripts.</li>
          <li>Circumvent or tamper with game sandboxing boundaries, security controls, or platform headers.</li>
          <li>Reverse-engineer or re-distribute game binaries or assets without explicit permission.</li>
          <li>Interfere with the network infrastructure or normal gameplay of other users.</li>
        </ul>

        <h2>3. Intellectual Property Rights</h2>
        <p>All platform software, user interface design, visual branding, audio generators, and original games hosted on NexoraPlay are proprietary creations of NexoraPlay or used with authorized distribution permissions. Trademarks, brand logos, and original character designs belong to their respective owners.</p>

        <h2>4. Game Availability & Modifications</h2>
        <p>We continuously update, optimize, and expand our catalog. We reserve the right to modify, replace, suspend, or discontinue any game title or feature at any time without prior notice.</p>

        <h2>5. Disclaimer of Warranties</h2>
        <p>The platform and games are provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, whether express or implied. NexoraPlay does not warrant that game execution will be uninterrupted, error-free, or compatible with every browser configuration.</p>

        <h2>6. Limitation of Liability</h2>
        <p>In no event shall NexoraPlay, its contributors, or partners be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the platform.</p>

        <h2>7. Governing Law</h2>
        <p>These terms shall be governed by and construed in accordance with applicable laws without regard to conflict of law provisions.</p>
      </section>
    `;
  }

  renderAboutUs() {
    return `
      <section>
        <h2>The NexoraPlay Mission</h2>
        <p>NexoraPlay was founded with a clear conviction: <strong>web games should be fast, beautiful, and instantly playable on any screen</strong>.</p>
        <p>Too many casual gaming sites today are weighed down by 50-megabyte downloads, heavy framework bloat, intrusive deceptive pop-ups, and clunky user interfaces. NexoraPlay rejects that paradigm.</p>

        <h2>Core Engineering Pillars</h2>
        <div class="legal-pillars-grid">
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">⚡ Sub-Second Boot Times</div>
            <p class="legal-pillar-desc">Zero bloatware. Native HTML5 Canvas and lightweight WebGL rendering that boots under 500 milliseconds.</p>
          </div>
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">🛡️ Safe Sandboxed Runtimes</div>
            <p class="legal-pillar-desc">Every game executes within an isolated iframe sandbox with memory cleanup to prevent lag and battery drain.</p>
          </div>
          <div class="legal-pillar-card">
            <div class="legal-pillar-title">📱 True Responsive Play</div>
            <p class="legal-pillar-desc">Precision touch controls on smartphones, crisp keyboard/mouse ergonomics on desktop, and theater modes for tablets.</p>
          </div>
        </div>

        <h2>Open & Independent</h2>
        <p>NexoraPlay operates as an independent web gaming platform. We build original titles, partner with talented HTML5 game creators, and champion open web standards.</p>
      </section>
    `;
  }

  renderContact() {
    return `
      <section>
        <h2>Get In Touch</h2>
        <p>Whether you have feedback on a game, want to report a bug, or are a game developer interested in publishing on NexoraPlay, we'd love to hear from you.</p>

        <div class="legal-contact-grid">
          <div class="legal-contact-card">
            <div class="legal-contact-title">General Support</div>
            <p class="legal-contact-desc">Questions about the platform or account inquiries.</p>
            <a href="mailto:support@nexoraplay.com">support@nexoraplay.com &rarr;</a>
          </div>

          <div class="legal-contact-card">
            <div class="legal-contact-title">Developer Submissions</div>
            <p class="legal-contact-desc">Publish your HTML5 game on the Nexora platform.</p>
            <a href="mailto:developers@nexoraplay.com">developers@nexoraplay.com &rarr;</a>
          </div>

          <div class="legal-contact-card">
            <div class="legal-contact-title">Legal & DMCA Notices</div>
            <p class="legal-contact-desc">Formal intellectual property and takedown notices.</p>
            <a href="mailto:dmca@nexoraplay.com">dmca@nexoraplay.com &rarr;</a>
          </div>
        </div>

        <h2>Bug Reports & Technical Feedback</h2>
        <p>If you encounter a performance issue or glitch in any game, please mention the game title, your device model, and your browser version to help our team diagnose and patch it quickly.</p>
      </section>
    `;
  }

  renderDmca() {
    return `
      <section>
        <h2>DMCA Copyright Policy & Takedown Notices</h2>
        <p>NexoraPlay respects the intellectual property rights of creators and adheres to the Digital Millennium Copyright Act (17 U.S.C. § 512, "DMCA"). It is our policy to promptly respond to clear notices of alleged copyright infringement.</p>

        <h2>How to Submit a Notice of Infringement</h2>
        <p>If you are a copyright owner (or authorized to act on behalf of one) and believe that content hosted on NexoraPlay infringes upon your copyright, please send a written notification to our Designated Copyright Agent containing:</p>
        <ol>
          <li>A physical or electronic signature of a person authorized to act on behalf of the copyright owner.</li>
          <li>Identification of the copyrighted work claimed to have been infringed.</li>
          <li>Identification of the material claimed to be infringing (including specific URL path on nexoraplay.com).</li>
          <li>Your contact details: name, mailing address, telephone number, and email address.</li>
          <li>A statement that you have a good faith belief that use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.</li>
          <li>A statement made under penalty of perjury that the information in the notification is accurate and that you are authorized to act on behalf of the owner.</li>
        </ol>

        <div class="legal-dmca-box">
          <div class="legal-dmca-title">Designated Copyright Agent Contact:</div>
          <div>NexoraPlay Legal Operations</div>
          <div>Email: <a href="mailto:dmca@nexoraplay.com">dmca@nexoraplay.com</a></div>
          <div>Subject Line: "DMCA Takedown Notice"</div>
        </div>

        <h2>Counter-Notification Procedure</h2>
        <p>If you believe that your content was removed or disabled by mistake or misidentification, you may submit a counter-notice in accordance with 17 U.S.C. § 512(g)(3) to our Designated Agent containing your contact information, identification of the material removed, a statement under penalty of perjury, and consent to jurisdiction.</p>
      </section>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;
    const titles = {
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
      about: 'About NexoraPlay',
      contact: 'Contact & Support',
      dmca: 'DMCA Notice'
    };
    const title = `${titles[this.currentSection] || 'Legal Information'} | ${SITE_CONFIG.name}`;
    const desc = `${titles[this.currentSection] || 'Legal documentation'} for ${SITE_CONFIG.name}. Transparent, kid-safe, and privacy-compliant web gaming.`;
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
