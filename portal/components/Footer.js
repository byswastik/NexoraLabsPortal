/**
 * Nexora Platform Main Footer Component
 * Accessible, responsive, and legally compliant with clear links to
 * Privacy Policy, Terms of Service, About, Contact, DMCA, and Cookie Preferences.
 * Styled via semantic CSS classes adhering strictly to WCAG 2.2 AA/AAA contrast.
 */

export function renderFooter() {
  return `
    <footer class="portal-main-footer">
      <div class="footer-grid-container">
        <!-- Column 1: Brand & Positioning -->
        <div class="footer-col">
          <div class="footer-brand-header">
            <svg viewBox="0 0 100 100" width="28" height="28" class="footer-brand-logo" aria-hidden="true">
              <circle cx="50" cy="50" r="46" fill="#05070a" stroke="currentColor" stroke-width="8"/>
              <path d="M30 70 V30 L70 70 V30" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span class="footer-brand-title">
              NEXORA<span class="footer-brand-accent">PLAY</span>
            </span>
          </div>
          <p class="footer-desc">
            Instant Play. No Downloads. Pure Gaming. A curated library of 50 high-performance HTML5 browser games engineered for speed, responsiveness, and zero friction.
          </p>
          <div class="footer-badge">
            <span class="footer-badge-dot"></span>
            SANDBOXED CLIENT-SIDE RUNTIME
          </div>
        </div>

        <!-- Column 2: Navigation -->
        <div class="footer-col">
          <div class="footer-col-title">
            Explore Catalog
          </div>
          <ul class="footer-link-list">
            <li><a href="/" data-link class="footer-link">Featured Games</a></li>
            <li><a href="/category/arcade" data-link class="footer-link">Arcade Classics</a></li>
            <li><a href="/category/action" data-link class="footer-link">Action & Combat</a></li>
            <li><a href="/category/racing" data-link class="footer-link">Racing & Drifting</a></li>
            <li><a href="/category/puzzle" data-link class="footer-link">Puzzles & Strategy</a></li>
            <li><a href="/favorites" data-link class="footer-link">My Saved Collection</a></li>
          </ul>
        </div>

        <!-- Column 3: Legal & Trust -->
        <div class="footer-col">
          <div class="footer-col-title">
            Legal & Privacy
          </div>
          <ul class="footer-link-list">
            <li><a href="/privacy" data-link class="footer-link">Privacy Policy (GDPR / CCPA)</a></li>
            <li><a href="/terms" data-link class="footer-link">Terms of Service</a></li>
            <li><a href="/dmca" data-link class="footer-link">DMCA & Copyright Takedown</a></li>
            <li>
              <button data-action="open-consent" class="footer-action-btn">
                Cookie Preferences
              </button>
            </li>
          </ul>
        </div>

        <!-- Column 4: Platform & Community -->
        <div class="footer-col">
          <div class="footer-col-title">
            NexoraPlay
          </div>
          <ul class="footer-link-list">
            <li><a href="/about" data-link class="footer-link">About NexoraPlay</a></li>
            <li><a href="/contact" data-link class="footer-link">Contact & Support</a></li>
            <li><a href="/contact" data-link class="footer-link">Submit an HTML5 Game</a></li>
            <li><a href="/about" data-link class="footer-link">Platform Info & Status</a></li>
          </ul>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div class="footer-bottom-bar">
        <div class="footer-copyright">
          &copy; 2026 NexoraPlay. All rights reserved. Games run securely in browser sandboxes.
        </div>
        <div class="footer-bottom-links">
          <a href="/privacy" data-link>Privacy</a>
          <a href="/terms" data-link>Terms</a>
          <a href="/dmca" data-link>DMCA</a>
          <a href="/contact" data-link>Contact</a>
        </div>
      </div>
    </footer>
  `;
}
