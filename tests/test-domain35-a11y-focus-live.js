/**
 * Domain 35 Verification Suite: Deep Accessibility, Modal Focus Restoration,
 * Escape Precedence, Control Toggles & ARIA Live Region Integrity.
 *
 * Strictly executes real portal modules in headless Chromium served by Vite
 * (`127.0.0.1:0`, zero self-testing mocks, GEMINI.md Rule 2).
 */

import assert from 'node:assert';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const rootDir = process.cwd();
let server;
let browser;
let passed = 0;

async function runTest(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`✔ [PASS] ${name}`);
  } catch (err) {
    console.error(`✖ [FAIL] ${name}`);
    console.error(err);
    throw err;
  }
}

console.log('===================================================================');
console.log('  DOMAIN 35: DEEP A11Y, FOCUS RESTORATION & ARIA LIVE TEST SUITE   ');
console.log('===================================================================\n');

try {
  server = await createServer({
    root: rootDir,
    server: { port: 0, host: '127.0.0.1', strictPort: false },
    logLevel: 'silent'
  });
  await server.listen();
  const baseUrl = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({ headless: true });

  // ── 1. Footer Consent Preferences Modal focus restoration, non-zero toggle target & live announcement ─
  await runTest('DEF-35-01 & DEF-35-10: Footer ConsentModal restores focus cleanly on Escape & Save Choices, with non-zero checkbox geometry', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: 'load' });
    await page.waitForSelector('button[data-action="open-consent"]');

    // Confirm no auto-popped #nexora-consent-banner blocks homepage, open modal via footer button -> Escape restores opener
    assert.strictEqual(await page.locator('#nexora-consent-banner').count(), 0, 'Homepage must not auto-pop #nexora-consent-banner');
    await page.focus('button[data-action="open-consent"]');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#nexora-consent-modal');

    const cbRect = await page.evaluate(() => {
      const cb = document.getElementById('consent-toggle-analytics');
      const r = cb.getBoundingClientRect();
      return { width: r.width, height: r.height };
    });
    assert(cbRect.width >= 40 && cbRect.height >= 20, `Consent checkbox must have visible hit geometry (got ${cbRect.width}x${cbRect.height})`);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    const afterEscIsOpener = await page.evaluate(() => document.activeElement?.matches?.('button[data-action="open-consent"]'));
    assert.strictEqual(afterEscIsOpener, true, 'Escape on ConsentModal must restore focus to footer [data-action="open-consent"] button');

    // Re-open and click Save Choices -> must NOT drop focus to BODY
    await page.keyboard.press('Enter');
    await page.waitForSelector('#modal-btn-save');
    await page.click('#modal-btn-save');
    await page.waitForTimeout(260);
    const afterSave = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      isBody: document.activeElement === document.body,
      liveText: document.getElementById('nexora-live-polite')?.textContent || ''
    }));
    assert.strictEqual(afterSave.isBody, false, `Saving ConsentModal must not drop focus to BODY (got ${afterSave.tag})`);
    assert.ok(afterSave.liveText.includes('Privacy preferences saved'), `Expected live announcement on save (got "${afterSave.liveText}")`);
    await ctx.close();
  });

  // ── 2. Tablet Sidebar Drawer, Language Dropdown Tab Close & 2-Theme Focus Rings ──
  await runTest('DEF-35-08, DEF-35-09, DEF-35-10 & RTL: Tablet sidebar Escape, lang dropdown Tab close, 2-theme focus rings & RTL header/grid layout', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
    });
    await page.goto(`${baseUrl}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.styleSheets.length >= 2, { timeout: 10000 });
    await page.click('#header-prefs-btn');
    await page.waitForSelector('.theme-dot');

    // Check theme-adapted :focus-visible outline across both master themes (Sunlit & Midnight OLED)
    const themes = ['sunlit', 'oled'];
    const outlines = {};
    for (const t of themes) {
      if (await page.$eval('#header-prefs-popover', el => el.classList.contains('hidden'))) {
        await page.click('#header-prefs-btn');
      }
      await page.click(`.theme-dot[data-theme="${t}"]`);
      await page.focus('#header-quests-badge');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      outlines[t] = await page.evaluate(() => {
        const cs = getComputedStyle(document.getElementById('header-quests-badge'));
        return { width: cs.outlineWidth, style: cs.outlineStyle, color: cs.outlineColor };
      });
      assert.strictEqual(outlines[t].width, '2px', `Theme ${t} focus ring width must be 2px`);
      assert.strictEqual(outlines[t].style, 'solid', `Theme ${t} focus ring style must be solid`);
    }
    assert.strictEqual(outlines.sunlit.color, 'rgb(15, 23, 42)', 'Sunlit focus ring uses #0f172a');
    assert.strictEqual(outlines.oled.color, 'rgb(255, 197, 61)', 'Night theme focus ring uses gold #ffc53d (high contrast on the dark background)');
    assert.notStrictEqual(outlines.sunlit.color, outlines.oled.color, 'Sunlit and OLED focus rings use distinct high-contrast colors');

    // Language dropdown Tab closes menu & updates aria-expanded
    if (await page.$eval('#header-prefs-popover', el => el.classList.contains('hidden'))) {
      await page.click('#header-prefs-btn');
    }
    await page.focus('#header-lang-btn');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(80);
    assert.strictEqual(await page.getAttribute('#header-lang-btn', 'aria-expanded'), 'true');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(80);
    const langAfterTab = await page.evaluate(() => ({
      expanded: document.getElementById('header-lang-btn')?.getAttribute('aria-expanded'),
      display: getComputedStyle(document.getElementById('header-lang-dropdown')).display
    }));
    assert.strictEqual(langAfterTab.expanded, 'false', 'Tab out of lang menu resets aria-expanded="false"');
    assert.strictEqual(langAfterTab.display, 'none', 'Tab out of lang menu hides dropdown');

    // Tablet vault drawer (850x800) moves focus inside sidebar & Escape closes + restores
    await page.setViewportSize({ width: 850, height: 800 });
    await page.waitForSelector('#header-vault-btn', { state: 'visible' });
    await page.click('#header-vault-btn');
    await page.waitForTimeout(100);
    const sidebarOpened = await page.evaluate(() => ({
      isOpen: document.getElementById('sidebar-node')?.classList.contains('open'),
      focusInside: Boolean(document.getElementById('sidebar-node')?.contains(document.activeElement))
    }));
    assert.strictEqual(sidebarOpened.isOpen, true);
    assert.strictEqual(sidebarOpened.focusInside, true, 'Opening tablet sidebar moves focus into sidebar');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    const sidebarClosed = await page.evaluate(() => ({
      isOpen: document.getElementById('sidebar-node')?.classList.contains('open'),
      expanded: document.getElementById('header-vault-btn')?.getAttribute('aria-expanded'),
      activeId: document.activeElement?.id
    }));
    assert.strictEqual(sidebarClosed.isOpen, false, 'Escape closes tablet sidebar');
    assert.strictEqual(sidebarClosed.expanded, 'false', 'Escape resets aria-expanded="false"');
    assert.strictEqual(sidebarClosed.activeId, 'header-vault-btn', 'Escape restores focus to #header-vault-btn');

    // RTL /ar/ header & Bento grid layout integrity (no overlap, dir="ltr" brand isolation)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/ar/`, { waitUntil: 'load' });
    await page.waitForSelector('.top-header .brand-logo-link');
    await page.waitForSelector('#home-game-grid .game-card');
    const rtlLayout = await page.evaluate(() => {
      const leftGroup = document.querySelector('.header-left-group')?.getBoundingClientRect();
      const rightSection = document.querySelector('.header-right-section')?.getBoundingClientRect();
      const brandDir = document.querySelector('.top-header .brand-logo-link')?.getAttribute('dir');
      const cardCount = document.querySelectorAll('#home-game-grid .game-card').length;
      const overlaps = Boolean(
        leftGroup && rightSection &&
        !(leftGroup.right <= rightSection.left + 1 || leftGroup.left >= rightSection.right - 1 || leftGroup.bottom <= rightSection.top + 1 || leftGroup.top >= rightSection.bottom - 1)
      );
      return {
        dir: document.documentElement.getAttribute('dir'),
        brandDir,
        cardCount,
        overlaps
      };
    });
    assert.strictEqual(rtlLayout.dir, 'rtl', 'Arabic /ar/ sets dir="rtl" on documentElement');
    assert.strictEqual(rtlLayout.brandDir, 'ltr', 'Arabic /ar/ isolates .top-header .brand-logo-link with dir="ltr"');
    assert.strictEqual(rtlLayout.overlaps, false, 'RTL header-left-group must not overlap header-right-section');
    assert.ok(rtlLayout.cardCount > 0, 'RTL /ar/ renders Bento game grid cards');

    await ctx.close();
  });

  // ── 3. ARIA Live Coverage, Deduplication & Emoji Stripping ──────────────────
  await runTest('DEF-35-11 & DEF-35-12: Header search, /search, CommandPalette tabs, toggleGlobalMute announce cleanly with deduplicated quest claim & 0 emojis', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem('nexora_daily_quests', JSON.stringify({
        date: today,
        lastUpdated: Date.now(),
        quests: [
          { id: 'switch_theme', title: 'Theme Stylist', desc: 'Test', type: 'switch_theme', progress: 1, target: 1, reward: 100, claimed: false }
        ]
      }));
    });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#global-search-input');
    await page.waitForTimeout(300);

    // Attach MutationObserver on #nexora-live-polite
    await page.evaluate(() => {
      window.__a11yFeed = [];
      const polite = document.getElementById('nexora-live-polite');
      new MutationObserver(() => {
        if (polite.textContent) window.__a11yFeed.push(polite.textContent);
      }).observe(polite, { childList: true, characterData: true, subtree: true });
    });

    // A) Header inline search announces suggestions
    await page.fill('#global-search-input', 'drift');
    await page.waitForTimeout(450);
    const headerFeed = await page.evaluate(() => window.__a11yFeed.splice(0));
    assert(headerFeed.some(t => /\d+ (games? found|suggestions?)/i.test(t)), `Header search must announce how many games it found (got ${JSON.stringify(headerFeed)})`);

    // B) CommandPalette category tab switch with empty query announces category count
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#command-palette-modal:not(.hidden)');
    await page.waitForTimeout(250);
    await page.evaluate(() => { window.__a11yFeed.length = 0; });
    await page.click('#command-palette-modal .cp-cat-btn[data-cat="puzzle"]');
    await page.waitForTimeout(250);
    const cpTabFeed = await page.evaluate(() => window.__a11yFeed.splice(0));
    assert(cpTabFeed.some(t => /puzzle/i.test(t)), `CommandPalette tab switch must announce puzzle count (got ${JSON.stringify(cpTabFeed)})`);
    await page.keyboard.press('Escape');

    // C) DailyQuestsModal claim emits exactly 1 announcement with no emojis
    await page.click('#header-quests-badge');
    await page.waitForSelector('#daily-quests-modal .claim-btn');
    await page.waitForTimeout(250);
    await page.evaluate(() => { window.__a11yFeed.length = 0; });
    await page.click('#daily-quests-modal .claim-btn');
    await page.waitForTimeout(450);
    const claimFeed = await page.evaluate(() => window.__a11yFeed.splice(0));
    assert.strictEqual(claimFeed.length, 1, `Quest claim must emit exactly 1 announcement (got ${JSON.stringify(claimFeed)})`);
    assert(!/[\u{1F300}-\u{1FAFF}]/u.test(claimFeed[0]), `Live announcement must strip decorative emojis (got "${claimFeed[0]}")`);
    await page.keyboard.press('Escape');

    // D) window.toggleGlobalMute announces state
    await page.evaluate(() => { window.__a11yFeed.length = 0; window.toggleGlobalMute(); });
    await page.waitForTimeout(250);
    const muteFeed = await page.evaluate(() => window.__a11yFeed.splice(0));
    assert(muteFeed.some(t => /Audio (Silenced|Restored)/i.test(t)), `toggleGlobalMute must announce mute state (got ${JSON.stringify(muteFeed)})`);

    // E) /search page live filter announces result count
    await page.goto(`${baseUrl}/search?q=drift`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.game-grid');
    await page.evaluate(() => {
      window.__a11yFeed = [];
      const polite = document.getElementById('nexora-live-polite');
      new MutationObserver(() => {
        if (polite.textContent) window.__a11yFeed.push(polite.textContent);
      }).observe(polite, { childList: true, characterData: true, subtree: true });
    });
    await page.fill('#global-search-input', 'blocks');
    await page.waitForTimeout(450);
    const searchFeed = await page.evaluate(() => window.__a11yFeed.splice(0));
    assert(searchFeed.some(t => /games? found/i.test(t)), `/search live filter must announce result count (got ${JSON.stringify(searchFeed)})`);

    // F) Synth toggle uses window.synthDrone.isPlaying rather than stale localStorage
    await page.evaluate(() => {
      localStorage.setItem('nexora_ambient_on', 'true');
      window.synthDrone.isPlaying = false;
      window.synthDrone.start = () => { window.synthDrone.isPlaying = true; };
      window.synthDrone.stop = () => { window.synthDrone.isPlaying = false; };
    });
    if (await page.$eval('#header-prefs-popover', el => el.classList.contains('hidden'))) {
      await page.click('#header-prefs-btn');
    }
    await page.click('#header-synth-btn');
    const synthPressed = await page.getAttribute('#header-synth-btn', 'aria-pressed');
    assert.strictEqual(synthPressed, 'true', 'Synth button must read synthDrone.isPlaying instead of stale localStorage');

    await ctx.close();
  });

  // ── 4. GamePlayer: Sentinels, aria-pressed, Modal Shortcut Isolation, NextGameDrawer Escape & ShareCard Focus ─
  await runTest('DEF-35-02, DEF-35-03, DEF-35-04, DEF-35-06 & DEF-35-07: GamePlayer sentinels, aria-pressed, modal guards, drawer Escape & ShareCard focus restore', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
    });
    await page.goto(`${baseUrl}/game/neon-knight`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#ctrl-mute-btn');
    await page.waitForTimeout(350);

    // Sentinels must NOT carry aria-hidden="true" while focusable
    const sentinelAttrs = await page.evaluate(() => ({
      beforeHidden: document.getElementById('iframe-sentinel-before')?.getAttribute('aria-hidden'),
      afterHidden: document.getElementById('iframe-sentinel-after')?.getAttribute('aria-hidden'),
      beforeLabel: document.getElementById('iframe-sentinel-before')?.getAttribute('aria-label'),
      afterLabel: document.getElementById('iframe-sentinel-after')?.getAttribute('aria-label')
    }));
    assert.strictEqual(sentinelAttrs.beforeHidden, null, '#iframe-sentinel-before must not have aria-hidden="true"');
    assert.strictEqual(sentinelAttrs.afterHidden, null, '#iframe-sentinel-after must not have aria-hidden="true"');
    assert.ok(sentinelAttrs.beforeLabel && sentinelAttrs.afterLabel, 'Sentinels expose descriptive aria-label');

    // All 8 toggle buttons expose aria-pressed and update dynamically
    const initialPressed = await page.evaluate(() => {
      const ids = ['ctrl-mute-btn', 'ctrl-speedrun-btn', 'ctrl-fs-btn', 'ctrl-theater-btn', 'ctrl-cinema-btn', 'ctrl-favorite-btn', 'ctrl-like-btn', 'ctrl-dislike-btn'];
      return ids.every(id => ['true', 'false'].includes(document.getElementById(id)?.getAttribute('aria-pressed')));
    });
    assert.strictEqual(initialPressed, true, 'All 8 GamePlayer toggle buttons expose aria-pressed');

    await page.click('#ctrl-mute-btn');
    assert.strictEqual(await page.getAttribute('#ctrl-mute-btn', 'aria-pressed'), 'true', 'Mute toggle updates aria-pressed="true"');
    await page.click('#ctrl-theater-btn');
    assert.strictEqual(await page.getAttribute('#ctrl-theater-btn', 'aria-pressed'), 'true', 'Theater toggle updates aria-pressed="true"');
    await page.click('#ctrl-favorite-btn');
    assert.strictEqual(await page.getAttribute('#ctrl-favorite-btn', 'aria-pressed'), 'true', 'Favorite toggle updates aria-pressed="true"');

    // ShareCardModal opened from #ctrl-share-btn restores focus to #ctrl-share-btn on Escape (not BODY)
    await page.focus('#ctrl-share-btn');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#share-card-modal:not(.hidden)');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'ctrl-share-btn', 'ShareCardModal Escape restores focus to #ctrl-share-btn');

    // Modal Escape & Shift+M isolation against NextGameDrawer + GamePlayer
    const preMuteState = await page.getAttribute('#ctrl-mute-btn', 'aria-pressed');
    await page.evaluate(async () => {
      const { NextGameDrawer } = await import('/portal/components/NextGameDrawer.js');
      window.__d35Drawer = NextGameDrawer.show({ currentGameId: 'neon-knight' });
      window.commandPalette.open();
    });
    await page.waitForSelector('#command-palette-modal:not(.hidden)');
    await page.focus('#cp-close');
    await page.keyboard.press('Shift+M');
    await page.waitForTimeout(100);
    assert.strictEqual(await page.getAttribute('#ctrl-mute-btn', 'aria-pressed'), preMuteState, 'Shift+M must NOT toggle mute behind open modal');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    const afterFirstEsc = await page.evaluate(() => ({
      cpOpen: window.commandPalette.isOpen(),
      drawerCanceled: window.__d35Drawer.isCanceled
    }));
    assert.strictEqual(afterFirstEsc.cpOpen, false, 'First Escape closes active modal');
    assert.strictEqual(afterFirstEsc.drawerCanceled, false, 'First Escape must NOT cancel NextGameDrawer underneath open modal');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.strictEqual(await page.evaluate(() => window.__d35Drawer.isCanceled), true, 'Second Escape dismisses NextGameDrawer cleanly');

    await ctx.close();
  });

  console.log(`\n===================================================================`);
  console.log(`🎉 DOMAIN 35 A11Y VERIFICATION PASSED (${passed} / ${passed} suites)`);
  console.log(`===================================================================`);
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) await server.close().catch(() => {});
}
