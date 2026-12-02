/**
 * Nexora Platform Main Footer Component (v2.0 Studio Edition)
 * Accessible, responsive, zero inline styles, linked to Privacy, Terms, About, Contact & DMCA.
 */

export function renderFooter() {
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
            Instant Play. Zero Downloads. A curated studio showcase of 16 responsive HTML5 and 3D web games engineered for instant load speed and offline play.
          </p>
          <div class="footer-badge">
            <span class="footer-badge-dot" aria-hidden="true"></span>
            Air-Gapped Client Sandbox
          </div>
        </div>

        <div class="footer-col">
          <div class="footer-col-title">Explore Games</div>
          <ul class="footer-link-list">
            <li><a href="/" data-link class="footer-link">All Curated Games</a></li>
            <li><a href="/category/racing" data-link class="footer-link">3D &amp; Racing</a></li>
            <li><a href="/category/action" data-link class="footer-link">Action &amp; Strategy</a></li>
            <li><a href="/category/puzzle" data-link class="footer-link">Logic &amp; Puzzles</a></li>
            <li><a href="/category/arcade" data-link class="footer-link">Arcade &amp; 2-Player</a></li>
            <li><a href="/favorites" data-link class="footer-link">Saved Collection</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <div class="footer-col-title">Legal &amp; Privacy</div>
          <ul class="footer-link-list">
            <li><a href="/privacy" data-link class="footer-link">Privacy Policy (GDPR / CCPA)</a></li>
            <li><a href="/terms" data-link class="footer-link">Terms of Service</a></li>
            <li><a href="/dmca" data-link class="footer-link">DMCA &amp; Copyright</a></li>
            <li>
              <button type="button" data-action="open-consent" class="footer-action-btn">
                Cookie Preferences
              </button>
            </li>
          </ul>
        </div>

        <div class="footer-col">
          <div class="footer-col-title">Studio &amp; Info</div>
          <ul class="footer-link-list">
            <li><a href="/about" data-link class="footer-link">About NexoraPlay</a></li>
            <li><a href="/contact" data-link class="footer-link">Contact &amp; Feedback</a></li>
            <li><a href="/tag/2-player" data-link class="footer-link">2-Player Desk-Mate</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom-bar">
        <div class="footer-copyright">
          &copy; 2026 NexoraPlay. Games run inside isolated client-side sandboxes.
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
