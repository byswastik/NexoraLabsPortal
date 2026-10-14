/**
 * Nexora Platform Main Footer Component
 * Accessible, responsive, and legally compliant with clear links to
 * Privacy Policy, Terms of Service, About, Contact, DMCA, and Cookie Preferences.
 */

export function renderFooter() {
  return `
    <footer class="portal-main-footer" style="
      margin-top: 64px;
      padding: 48px 24px 32px 24px;
      background: rgba(7, 9, 14, 0.85);
      border-top: 1px solid var(--border-glass);
      color: var(--text-dim);
      font-size: 0.88rem;
    ">
      <div style="max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 32px; margin-bottom: 36px;">
        <!-- Column 1: Brand & Positioning -->
        <div>
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
            <svg viewBox="0 0 100 100" width="28" height="28">
              <circle cx="50" cy="50" r="46" fill="#05070a" stroke="#00f3ff" stroke-width="8"/>
              <path d="M30 70 V30 L70 70 V30" fill="none" stroke="#00f3ff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span style="font-family: 'Outfit', sans-serif; font-size: 1.25rem; font-weight: 800; color: #fff; letter-spacing: -0.01em;">
              NEXORA<span style="color: #00f3ff;">GAMES</span>
            </span>
          </div>
          <p style="color: #94a3b8; font-size: 0.84rem; line-height: 1.6; margin: 0 0 14px 0;">
            Instant Play. No Downloads. Pure Gaming. A curated library of 50 high-performance HTML5 browser games engineered for speed, responsiveness, and zero friction.
          </p>
          <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.75rem; color: #00f3ff; background: rgba(0, 243, 255, 0.08); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(0, 243, 255, 0.2);">
            <span style="width: 6px; height: 6px; border-radius: 50%; background: #00f3ff; display: inline-block;"></span>
            SANDBOXED CLIENT-SIDE RUNTIME
          </div>
        </div>

        <!-- Column 2: Navigation -->
        <div>
          <div style="font-family: 'Outfit', sans-serif; font-size: 0.95rem; font-weight: 700; color: #fff; margin-bottom: 14px; text-transform: uppercase; letter-spacing: 0.05em;">
            Explore Catalog
          </div>
          <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px;">
            <li><a href="/" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Featured Games</a></li>
            <li><a href="/category/arcade" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Arcade Classics</a></li>
            <li><a href="/category/action" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Action & Combat</a></li>
            <li><a href="/category/racing" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Racing & Drifting</a></li>
            <li><a href="/category/puzzle" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Puzzles & Strategy</a></li>
            <li><a href="/favorites" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">My Saved Collection</a></li>
          </ul>
        </div>

        <!-- Column 3: Legal & Trust -->
        <div>
          <div style="font-family: 'Outfit', sans-serif; font-size: 0.95rem; font-weight: 700; color: #fff; margin-bottom: 14px; text-transform: uppercase; letter-spacing: 0.05em;">
            Legal & Privacy
          </div>
          <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px;">
            <li><a href="/privacy" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Privacy Policy (GDPR / CCPA)</a></li>
            <li><a href="/terms" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Terms of Service</a></li>
            <li><a href="/dmca" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">DMCA & Copyright Takedown</a></li>
            <li>
              <button data-action="open-consent" style="background: transparent; border: none; padding: 0; color: #00f3ff; cursor: pointer; font-size: 0.88rem; text-align: left; font-family: inherit;">
                Cookie Preferences
              </button>
            </li>
          </ul>
        </div>

        <!-- Column 4: Laboratory & Community -->
        <div>
          <div style="font-family: 'Outfit', sans-serif; font-size: 0.95rem; font-weight: 700; color: #fff; margin-bottom: 14px; text-transform: uppercase; letter-spacing: 0.05em;">
            Nexora Labs
          </div>
          <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px;">
            <li><a href="/about" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">About the Laboratory</a></li>
            <li><a href="/contact" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Contact & Support</a></li>
            <li><a href="/contact" data-link style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">Submit an HTML5 Game</a></li>
            <li><a href="https://github.com/NexoraLabs/portal" target="_blank" rel="noopener noreferrer" style="color: #94a3b8; text-decoration: none; transition: color 0.2s;">GitHub Repository &rarr;</a></li>
          </ul>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div style="max-width: 1200px; margin: 0 auto; padding-top: 24px; border-top: 1px solid rgba(255, 255, 255, 0.06); display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; font-size: 0.8rem; color: #64748b;">
        <div>
          &copy; 2026 Nexora Labs. All rights reserved. Games run securely in browser sandboxes.
        </div>
        <div style="display: flex; gap: 16px;">
          <a href="/privacy" data-link style="color: #64748b; text-decoration: none;">Privacy</a>
          <a href="/terms" data-link style="color: #64748b; text-decoration: none;">Terms</a>
          <a href="/dmca" data-link style="color: #64748b; text-decoration: none;">DMCA</a>
          <a href="/contact" data-link style="color: #64748b; text-decoration: none;">Contact</a>
        </div>
      </div>
    </footer>
  `;
}
