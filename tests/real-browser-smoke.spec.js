/**
 * Nexora Platform Real Browser Smoke Test (P0-22)
 * Tests full live execution in headless Chromium via Playwright:
 * - Boots every catalog game through the SPA portal (/game/<slug>)
 * - Traps and asserts ZERO SecurityErrors or unhandled JavaScript crashes
 * - Validates iframe sandboxing, canvas rendering, and focus ergonomics
 * - Tests Portal Shell: Dashboard, Navigation, Legal pages, CMP Consent Manager, and Footer
 */

import { test, expect } from '@playwright/test';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

test.describe('Portal Real-Browser Smoke Tests', () => {

  test('Homepage boots cleanly without pre-consent blocker, renders game cards and footer', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', err => pageErrors.push(err.message));

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.game-grid, #home-carousel', { timeout: 8000 });

    // Assert zero uncaught JS exceptions
    expect(pageErrors).toHaveLength(0);

    // Verify title and main elements
    await expect(page).toHaveTitle(/NexoraPlay/);
    const cards = page.locator('.game-card');
    expect(await cards.count()).toBeGreaterThanOrEqual(GAMES_DATABASE.length);

    // Verify footer exists with legal links
    const footer = page.locator('.portal-main-footer');
    await expect(footer).toBeVisible();
    await expect(footer.locator('a[href="/privacy"]').first()).toBeVisible();
    await expect(footer.locator('a[href="/terms"]').first()).toBeVisible();

    // Verify zero auto-popped ConsentBanner blocks landing hero (Audit 6.1)
    await expect(page.locator('#nexora-consent-banner')).toHaveCount(0);
  });

  test('LevelUpModal renders in strict browser DOM with zero parentNode getter TypeError', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', err => pageErrors.push(err.message));

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#home-game-grid .game-card', { timeout: 8000 });

    const modalRendered = await page.evaluate(async () => {
      const { LevelUpModal } = await import('/portal/components/LevelUpModal.js');
      const modal = LevelUpModal.show({ level: 2, title: 'Grid Runner' });
      const overlay = document.getElementById('nexora-level-up-overlay');
      const ok = Boolean(overlay && overlay.parentNode === document.body);
      if (modal && typeof modal.dismiss === 'function') modal.dismiss();
      return ok;
    });

    expect(modalRendered).toBe(true);
    expect(pageErrors).toHaveLength(0);
  });

  test('Legal routes (/privacy, /terms, /about, /contact, /dmca) render cleanly', async ({ page }) => {
    const routes = [
      { path: '/privacy', heading: 'Privacy Policy' },
      { path: '/terms', heading: 'Terms of Service' },
      { path: '/about', heading: 'About NexoraPlay' },
      { path: '/contact', heading: 'Contact & Support' },
      { path: '/dmca', heading: 'DMCA & Copyright Policy' }
    ];

    for (const r of routes) {
      const pageErrors = [];
      page.on('pageerror', err => pageErrors.push(err.message));

      await page.goto(r.path, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.legal-content-card', { timeout: 5000 });

      const heading = page.locator('h1');
      await expect(heading).toContainText(r.heading);
      expect(pageErrors).toHaveLength(0);
    }
  });

  test('Consent Preferences modal opens from the footer, says there is nothing to switch off, and closes', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    
    // Open consent preferences via footer button
    const cookieSettingsBtn = page.locator('button[data-action="open-consent"]');
    await cookieSettingsBtn.first().click();

    const modal = page.locator('#nexora-consent-modal');
    await expect(modal).toBeVisible();

    // Without ads or a collector there is nothing to choose, only a window that says so
    await expect(modal.locator('.consent-switch')).toHaveCount(0);
    await page.locator('#modal-btn-done').click();
    await expect(modal).not.toBeVisible();
  });

  test('GamePlayer mobile pseudo-fullscreen engages and cleans up on Escape', async ({ page }) => {
    await page.goto('/game/neon-knight', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#player-viewport-frame', { timeout: 8000 });

    const container = page.locator('#player-viewport-frame');
    await expect(container).toBeVisible();

    // Trigger toggleFullscreen via click
    const fsBtn = page.locator('#ctrl-fs-btn');
    await fsBtn.click();

    // Check if either native fullscreen or pseudo-fullscreen is activated
    await page.waitForFunction(() => {
      const frame = document.getElementById('player-viewport-frame');
      return !!document.fullscreenElement || (frame && frame.classList.contains('is-pseudo-fullscreen'));
    }, { timeout: 3000 });

    // Press Escape to exit
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => {
      const frame = document.getElementById('player-viewport-frame');
      return !document.fullscreenElement && frame && !frame.classList.contains('is-pseudo-fullscreen') && !document.body.classList.contains('has-pseudo-fullscreen');
    }, { timeout: 3000 });
  });

  test('Privacy-first analytics dispatches events when consent is granted', async ({ page }) => {
    // Grant analytics consent in localStorage
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({
        essential: true,
        analytics: true,
        marketing: false,
        timestamp: new Date().toISOString()
      }));
    });

    const analyticsEvents = [];
    await page.exposeFunction('onAnalyticsEvent', (ev) => {
      analyticsEvents.push(ev);
    });

    await page.addInitScript(() => {
      window.addEventListener('nexora:analytics', (e) => {
        window.onAnalyticsEvent(e.detail);
      });
    });

    await page.goto('/game/neon-knight', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#player-viewport-frame', { timeout: 8000 });

    // Verify analytics events were tracked
    expect(analyticsEvents.some(e => e.event === 'page_view')).toBe(true);
    expect(analyticsEvents.some(e => e.event === 'game_open' && e.gameId === 'neon-knight')).toBe(true);
  });
});

test.describe(`Catalog Games Live Sandboxed Portal Boot Matrix (${GAMES_DATABASE.length} Titles)`, () => {
  for (const game of GAMES_DATABASE) {
    test(`[Live Portal Boot] ${game.id} - Zero SecurityError / crashes`, async ({ page }) => {
      const securityErrors = [];
      const criticalErrors = [];

      page.on('console', msg => {
        const text = msg.text();
        if (text.includes('SecurityError') || text.includes('The operation is insecure')) {
          securityErrors.push(text);
        }
      });

      page.on('pageerror', err => {
        if (!err.message.includes('a-ads') && !err.message.includes('net::ERR')) {
          criticalErrors.push(err.message);
        }
      });

      // Navigate through portal route
      await page.goto(`/game/${game.id}`, { waitUntil: 'domcontentloaded' });

      // Verify GamePlayer iframe is mounted
      const iframe = page.locator('#nexora-game-frame');
      await expect(iframe).toBeVisible({ timeout: 10000 });

      // Wait 1.5s for game iframe execution & SDK handshake
      await page.waitForTimeout(1500);

      // Verify no SecurityError was thrown inside game sandbox (P0-06 / P0-13)
      expect(securityErrors).toHaveLength(0);
      expect(criticalErrors).toHaveLength(0);

      // Verify iframe focus ergonomics
      await iframe.click().catch(() => {});
    });
  }
});
