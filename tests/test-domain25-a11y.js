/**
 * Verification Test Suite for Domain 13 / Domain 25: Universal Accessibility (a11y),
 * Focus Traps, Bidirectional Iframe Sentinels, Route Focus Restoration & Contrast.
 *
 * Strictly executes real project source modules inside a headless Chromium browser
 * served by Vite (`portal/utils/a11y.js`, `portal/router/router.js`,
 * `CommandPalette.js`, `DailyQuestsModal.js`, `GamePlayer.js`, `GameCard.js`,
 * `Header.js`, `Sidebar.js`, `Toast.js`, `Home.js`, `MobileNav.js`).
 * Zero inline mock DOM classes, zero fs.readFileSync tautologies (GEMINI.md Rule 2).
 */

import assert from 'node:assert';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const rootDir = process.cwd();

console.log('====================================================');
console.log('  DOMAIN 13/25: REAL-BROWSER A11Y VERIFICATION SUITE ');
console.log('====================================================\n');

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

try {
  server = await createServer({
    root: rootDir,
    server: { port: 0, host: '127.0.0.1', strictPort: false },
    logLevel: 'silent'
  });
  await server.listen();
  const address = server.httpServer.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  browser = await chromium.launch({ headless: true });

  // ---------------------------------------------------------------------------
  // 1. portal/utils/a11y.js FocusTrap: visibility filtering, 1-item/0-item/N-item Tab,
  //    Escape dismissal, opener restoration & detached fallback in REAL DOM layout
  // ---------------------------------------------------------------------------
  await runTest('DEF-13-09 / FocusTrap: filters hidden/disabled/tabindex=-1, traps 1/0/N focusables, isolates body siblings & restores opener focus', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#portal-header-mount');

    // Mount an isolated fixture using the real FocusTrap export from portal/utils/a11y.js
    const initialSetup = await page.evaluate(async () => {
      const { FocusTrap } = await import('/portal/utils/a11y.js');

      const consentBanner = document.createElement('div');
      consentBanner.id = 'test-consent-sibling';
      consentBanner.innerHTML = '<button id="test-consent-btn" type="button">Consent</button>';
      document.body.appendChild(consentBanner);

      const opener = document.createElement('button');
      opener.id = 'trap-fixture-opener';
      opener.type = 'button';
      opener.textContent = 'Open Trap Fixture';
      document.body.appendChild(opener);
      opener.focus();

      const modal = document.createElement('div');
      modal.id = 'trap-fixture-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.style.cssText = 'position:fixed;inset:0;z-index:200000;background:rgba(0,0,0,0.8);display:flex;align-items:center;justify-content:center;';
      modal.innerHTML = `
        <div style="background:#111;padding:24px;">
          <button id="tf-hidden" type="button" style="display:none;">Hidden</button>
          <button id="tf-vis-hidden" type="button" style="visibility:hidden;">Invisible</button>
          <button id="tf-disabled" type="button" disabled>Disabled</button>
          <button id="tf-neg-tab" type="button" tabindex="-1">NegativeTab</button>
          <button id="tf-only-btn" type="button">Only Action</button>
        </div>
      `;
      document.body.appendChild(modal);

      let escapeFired = 0;
      const trap = new FocusTrap(modal, {
        onEscape: () => {
          escapeFired++;
          trap.deactivate();
          modal.remove();
        }
      });
      window.__testTrapState = {
        trap,
        modal,
        opener,
        consentBanner,
        getEscapeFired: () => escapeFired
      };
      trap.activate();

      return {
        focusableIds: trap.getFocusableElements().map(el => el.id),
        activeId: document.activeElement?.id,
        consentInert: consentBanner.inert === true,
        consentAriaHidden: consentBanner.getAttribute('aria-hidden'),
        appInert: document.getElementById('app')?.inert === true
      };
    });

    assert.deepStrictEqual(initialSetup.focusableIds, ['tf-only-btn'], 'FocusTrap must exclude display:none, visibility:hidden, disabled, and tabindex=-1');
    assert.strictEqual(initialSetup.activeId, 'tf-only-btn', 'Single visible button receives initial focus');
    assert.strictEqual(initialSetup.consentInert, true, 'Body sibling #test-consent-sibling must become inert when trap activates');
    assert.strictEqual(initialSetup.consentAriaHidden, 'true', 'Body sibling must have aria-hidden="true" while trap active');
    assert.strictEqual(initialSetup.appInert, true, '#app must become inert when trap activates');

    // Single-item trap: real Tab and Shift+Tab keep focus locked cleanly inside modal
    await page.keyboard.press('Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'tf-only-btn', 'Tab with 1 focusable stays on #tf-only-btn');
    await page.keyboard.press('Shift+Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'tf-only-btn', 'Shift+Tab with 1 focusable stays on #tf-only-btn');

    // Add a second visible button -> test forward & reverse edge wrapping with real Tab / Shift+Tab
    await page.evaluate(() => {
      const box = document.querySelector('#trap-fixture-modal > div');
      const second = document.createElement('button');
      second.id = 'tf-second-btn';
      second.type = 'button';
      second.textContent = 'Second Action';
      box.appendChild(second);
    });
    await page.keyboard.press('Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'tf-second-btn', 'Tab moves from first to second button');
    await page.keyboard.press('Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'tf-only-btn', 'Tab at last focusable wraps to first');
    await page.keyboard.press('Shift+Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'tf-second-btn', 'Shift+Tab at first focusable wraps to last');

    // Dynamic 0-focusable edge case: disable both buttons -> real Tab locks onto container without escaping
    await page.evaluate(() => {
      document.getElementById('tf-only-btn').disabled = true;
      document.getElementById('tf-second-btn').disabled = true;
    });
    await page.keyboard.press('Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'trap-fixture-modal', 'Tab with 0 enabled focusables locks on modal container');

    // Real Escape triggers onEscape, restores focus to opener, and removes inert from body siblings
    await page.keyboard.press('Escape');
    const afterEscape = await page.evaluate(() => ({
      activeId: document.activeElement?.id,
      escapeCount: window.__testTrapState.getEscapeFired(),
      consentInert: document.getElementById('test-consent-sibling')?.inert,
      consentAriaHidden: document.getElementById('test-consent-sibling')?.getAttribute('aria-hidden'),
      appInert: document.getElementById('app')?.inert
    }));

    assert.strictEqual(afterEscape.escapeCount, 1, 'Escape key invokes FocusTrap onEscape callback');
    assert.strictEqual(afterEscape.activeId, 'trap-fixture-opener', 'Deactivating trap restores focus to opener');
    assert.strictEqual(afterEscape.consentInert, false, 'Body sibling inert cleared on trap close');
    assert.strictEqual(afterEscape.consentAriaHidden, null, 'Body sibling aria-hidden removed on trap close');
    assert.strictEqual(afterEscape.appInert, false, '#app inert cleared on trap close');

    // Detached opener guard: no crash when opener is removed before deactivation
    const detachedSafe = await page.evaluate(async () => {
      const { FocusTrap } = await import('/portal/utils/a11y.js');
      const ephemeralBtn = document.createElement('button');
      ephemeralBtn.type = 'button';
      ephemeralBtn.textContent = 'Temp';
      document.body.appendChild(ephemeralBtn);
      ephemeralBtn.focus();

      const m = document.createElement('div');
      m.innerHTML = '<button id="m-ok" type="button">OK</button>';
      document.body.appendChild(m);
      const t = new FocusTrap(m);
      t.activate();
      ephemeralBtn.remove();
      t.deactivate();
      m.remove();
      return !document.getElementById('app').inert;
    });
    assert.strictEqual(detachedSafe, true, 'Detached opener does not crash deactivate() or leak inertness');
    await context.close();
  });

  // ---------------------------------------------------------------------------
  // 2. Stacked FocusTrap LIFO restoration & multi-modal isolation (DEF-13-09)
  // ---------------------------------------------------------------------------
  await runTest('DEF-13-09 / FocusTrap Stack: upper modal inerts lower modal & background, closing upper restores lower modal', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });

    const stackState = await page.evaluate(async () => {
      const { FocusTrap } = await import('/portal/utils/a11y.js');
      const consent = document.createElement('div');
      consent.id = 'stack-consent';
      consent.innerHTML = '<button type="button">Consent</button>';
      document.body.appendChild(consent);

      const m1 = document.createElement('div');
      m1.id = 'stack-m1';
      m1.innerHTML = '<button id="stack-m1-btn" type="button">Open Upper</button>';
      const m2 = document.createElement('div');
      m2.id = 'stack-m2';
      m2.innerHTML = '<button id="stack-m2-btn" type="button">Upper Action</button>';
      document.body.appendChild(m1);
      document.body.appendChild(m2);

      const t1 = new FocusTrap(m1, { onEscape: () => t1.deactivate() });
      t1.activate();
      const t2 = new FocusTrap(m2, { onEscape: () => t2.deactivate() });
      t2.activate();

      const duringUpper = {
        m1Inert: m1.inert,
        consentInert: consent.inert,
        activeId: document.activeElement?.id
      };

      t2.deactivate();
      const afterUpperClosed = {
        m1Inert: m1.inert,
        consentInert: consent.inert,
        activeId: document.activeElement?.id
      };

      t1.deactivate();
      const afterLowerClosed = {
        consentInert: consent.inert,
        appInert: document.getElementById('app')?.inert
      };

      m1.remove();
      m2.remove();
      consent.remove();
      return { duringUpper, afterUpperClosed, afterLowerClosed };
    });

    assert.strictEqual(stackState.duringUpper.m1Inert, true, 'Lower modal #stack-m1 must be inert while upper modal active');
    assert.strictEqual(stackState.duringUpper.consentInert, true, 'Background siblings must be inert while upper modal active');
    assert.strictEqual(stackState.duringUpper.activeId, 'stack-m2-btn', 'Upper modal captures initial focus');
    assert.strictEqual(stackState.afterUpperClosed.m1Inert, false, 'Lower modal un-inerted when upper closes');
    assert.strictEqual(stackState.afterUpperClosed.consentInert, true, 'Background siblings remain inert while lower modal is open');
    assert.strictEqual(stackState.afterUpperClosed.activeId, 'stack-m1-btn', 'Focus restored cleanly to lower modal trigger');
    assert.strictEqual(stackState.afterLowerClosed.consentInert, false, 'Background siblings restored when last modal closes');
    assert.strictEqual(stackState.afterLowerClosed.appInert, false, '#app restored when trap stack empties');
    await context.close();
  });

  // ---------------------------------------------------------------------------
  // 3. CommandPalette.js: dialog ARIA, combobox attrs, 0-results Escape, Arrow tabs & opener restore
  // ---------------------------------------------------------------------------
  await runTest('CommandPalette.js: restores opener focus, Escape works with 0 results, roving category tabs & combobox ARIA', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
    });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#header-quests-badge');

    await page.focus('#header-quests-badge');
    await page.keyboard.press('Control+k');
    await page.waitForFunction(() => {
      const m = document.getElementById('command-palette-modal');
      return Boolean(m && !m.classList.contains('hidden') && document.getElementById('cp-search'));
    });

    const openedState = await page.evaluate(() => {
      const dialog = document.getElementById('command-palette-modal');
      const inner = dialog?.querySelector('.command-palette');
      const input = document.getElementById('cp-search');
      return {
        dialogRole: dialog?.getAttribute('role'),
        dialogModal: dialog?.getAttribute('aria-modal'),
        dialogLabelledBy: dialog?.getAttribute('aria-labelledby'),
        innerRole: inner?.getAttribute('role'),
        activeId: document.activeElement?.id,
        inputRole: input?.getAttribute('role'),
        inputExpanded: input?.getAttribute('aria-expanded'),
        inputActivedescendant: input?.getAttribute('aria-activedescendant'),
        listboxRole: document.getElementById('cp-results')?.getAttribute('role')
      };
    });

    assert.strictEqual(openedState.dialogRole, 'dialog', 'CommandPalette outer overlay carries role="dialog"');
    assert.strictEqual(openedState.dialogModal, 'true', 'CommandPalette outer overlay carries aria-modal="true"');
    assert.strictEqual(openedState.dialogLabelledBy, 'cp-modal-title', 'CommandPalette labels dialog via #cp-modal-title');
    assert.strictEqual(openedState.innerRole, null, 'Inner .command-palette does not duplicate role="dialog"');
    assert.strictEqual(openedState.activeId, 'cp-search', 'Opening CommandPalette focuses #cp-search');
    assert.strictEqual(openedState.inputRole, 'combobox', 'Search input has role="combobox"');
    assert.strictEqual(openedState.inputExpanded, 'true', 'Search input sets aria-expanded="true" on open');
    assert.strictEqual(openedState.listboxRole, 'listbox', 'Results list has role="listbox"');
    assert.ok(openedState.inputActivedescendant.startsWith('cp-item-'), 'Active result linked via aria-activedescendant');

    // Type nonsense -> 0 results -> Escape MUST still close and restore opener focus
    await page.fill('#cp-search', 'zzzz_nonexistent_title_9999');
    await page.waitForTimeout(260);
    const noResultsCount = await page.locator('#cp-results .cp-item').count();
    assert.strictEqual(noResultsCount, 0, 'Unmatched query renders 0 options');

    await page.keyboard.press('Escape');
    const closedAfterZero = await page.evaluate(() => ({
      hidden: document.getElementById('command-palette-modal')?.classList.contains('hidden'),
      activeId: document.activeElement?.id,
      inputExpanded: document.getElementById('cp-search')?.getAttribute('aria-expanded')
    }));
    assert.strictEqual(closedAfterZero.hidden, true, 'Escape closes CommandPalette even with 0 results');
    assert.strictEqual(closedAfterZero.activeId, 'header-quests-badge', 'Escape restores focus cleanly to opener #header-quests-badge');
    assert.strictEqual(closedAfterZero.inputExpanded, 'false', 'Input aria-expanded reset to false');

    // Reopen via Ctrl+K and test category tab roving tabindex ArrowRight + close via #cp-close
    await page.keyboard.press('Control+k');
    await page.waitForFunction(() => {
      const m = document.getElementById('command-palette-modal');
      return Boolean(m && !m.classList.contains('hidden'));
    });
    await page.focus('#command-palette-modal .cp-cat-btn.active');
    await page.keyboard.press('ArrowRight');

    const tabState = await page.evaluate(() => {
      const activeTab = document.activeElement;
      const tabs = Array.from(document.querySelectorAll('#command-palette-modal .cp-cat-btn'));
      return {
        focusedCat: activeTab?.dataset?.cat,
        ariaSelected: activeTab?.getAttribute('aria-selected'),
        tabIndexZeroCount: tabs.filter(t => t.getAttribute('tabindex') === '0').length
      };
    });
    assert.strictEqual(tabState.focusedCat, 'action', 'ArrowRight advances roving category tab focus to action');
    assert.strictEqual(tabState.ariaSelected, 'true', 'Newly selected tab updates aria-selected="true"');
    assert.strictEqual(tabState.tabIndexZeroCount, 1, 'Exactly one tab holds tabindex="0" in tablist');

    await page.click('#cp-close');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'header-quests-badge', 'Close button click restores opener focus');
    await context.close();
  });

  // ---------------------------------------------------------------------------
  // 4. DailyQuestsModal.js: Tab wrapping, claim focus preservation, arrow nav & opener focus restore
  // ---------------------------------------------------------------------------
  await runTest('DailyQuestsModal.js: Tab containment, claim re-render focus preservation, progressbar ARIA & opener restore', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
      const todayKey = new Date().toISOString().split('T')[0];
      localStorage.setItem('nexora_daily_quests', JSON.stringify({
        date: todayKey,
        quests: [
          { id: 'q_test_ready', title: 'Test Ready Quest', desc: 'Complete 1 game', progress: 1, target: 1, reward: 50, claimed: false },
          { id: 'q_test_pending', title: 'Pending Quest', desc: 'Play more', progress: 0, target: 3, reward: 100, claimed: false }
        ]
      }));
    });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#header-quests-badge');

    // Wait briefly for lazy idle DailyQuestsModal or trigger click directly via trigger helper
    await page.focus('#header-quests-badge');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const m = document.getElementById('daily-quests-modal');
      return m && !m.classList.contains('hidden') && m.querySelector('.close-btn');
    });

    const openedQuests = await page.evaluate(() => {
      const m = document.getElementById('daily-quests-modal');
      const pb = m.querySelector('[role="progressbar"]');
      const claimBtn = m.querySelector('.claim-btn');
      return {
        role: m.getAttribute('role'),
        modal: m.getAttribute('aria-modal'),
        labelledBy: m.getAttribute('aria-labelledby'),
        triggerExpanded: document.getElementById('header-quests-badge')?.getAttribute('aria-expanded'),
        listRole: m.querySelector('.quests-list')?.getAttribute('role'),
        pbValueNow: pb?.getAttribute('aria-valuenow'),
        claimAriaLabel: claimBtn?.getAttribute('aria-label'),
        activeClass: document.activeElement?.className
      };
    });

    assert.strictEqual(openedQuests.role, 'dialog', 'DailyQuestsModal has role="dialog"');
    assert.strictEqual(openedQuests.modal, 'true', 'DailyQuestsModal has aria-modal="true"');
    assert.strictEqual(openedQuests.labelledBy, 'quests-modal-title', 'DailyQuestsModal references quests-modal-title');
    assert.strictEqual(openedQuests.triggerExpanded, 'true', 'Header quests badge sets aria-expanded="true"');
    assert.strictEqual(openedQuests.listRole, 'list', 'Quests list has role="list"');
    assert.strictEqual(openedQuests.pbValueNow, '100', 'Progress bar reports aria-valuenow="100"');
    assert.ok(openedQuests.claimAriaLabel?.includes('Test Ready Quest'), 'Claim button aria-label includes quest title');
    assert.ok(openedQuests.activeClass.includes('close-btn'), 'Opening DailyQuestsModal focuses .close-btn');

    // Tab -> today's game -> claim-btn -> the open quest's link -> wraps back to close-btn!
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains('quest-today')), "Tab advances from .close-btn to today's game");
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains('claim-btn')), 'Tab goes on to .claim-btn');
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains('quest-go')), 'Tab advances to the link of the open quest');
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains('close-btn')), 'Tab wraps at modal boundary back to .close-btn');
    await page.keyboard.press('Shift+Tab');
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains('quest-go')), 'Shift+Tab wraps backward from .close-btn to the last link');
    await page.keyboard.press('Shift+Tab');
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains('claim-btn')), 'Shift+Tab goes on to .claim-btn');

    // Claim quest -> verify DOM re-render preserves focus inside modal (NOT dropped to document.body!)
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    const afterClaimFocusInside = await page.evaluate(() => {
      const m = document.getElementById('daily-quests-modal');
      return m && m.contains(document.activeElement) && document.activeElement !== document.body;
    });
    assert.strictEqual(afterClaimFocusInside, true, 'Claiming quest re-render preserves focus inside #daily-quests-modal');

    // Three controls left (.close-btn, today's game and the open quest's link): a full round of Tab stays inside
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => document.getElementById('daily-quests-modal').contains(document.activeElement)), 'Tab stays trapped inside DailyQuestsModal');
    }

    // Escape closes & restores focus to #header-quests-badge
    await page.keyboard.press('Escape');
    const afterCloseQuests = await page.evaluate(() => ({
      hidden: document.getElementById('daily-quests-modal')?.classList.contains('hidden'),
      triggerExpanded: document.getElementById('header-quests-badge')?.getAttribute('aria-expanded'),
      activeId: document.activeElement?.id
    }));
    assert.strictEqual(afterCloseQuests.hidden, true, 'Escape hides DailyQuestsModal');
    assert.strictEqual(afterCloseQuests.triggerExpanded, 'false', 'Header quests badge aria-expanded restored to false');
    assert.strictEqual(afterCloseQuests.activeId, 'header-quests-badge', 'Opener focus restored to #header-quests-badge');
    await context.close();
  });

  // ---------------------------------------------------------------------------
  // 5. Router.js: Skips initial cold-load focus steal; restores focus & announces on SPA nav (DEF-13-03)
  // ---------------------------------------------------------------------------
  await runTest('DEF-13-03 / Router.js: skips initial load focus steal, focuses primary h1 on SPA navigation & announces politely', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
    });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.header-nav-links a[href="/explore"]');
    // The link is in the prerendered HTML before the router runs; a click before then is a full
    // page load, which (rightly) announces nothing. Wait until the router handles links.
    await page.waitForSelector('html[data-router="ready"]', { state: 'attached' });

    // Cold load must NOT steal focus onto heading/mount
    const coldActiveTag = await page.evaluate(() => document.activeElement?.tagName);
    assert.strictEqual(coldActiveTag, 'BODY', 'Initial cold load does not steal active focus from document flow');

    // Navigate via the header's Made with AI link
    await page.click('.header-nav-links a[href="/explore"]');
    await page.waitForFunction(() => {
      const mount = document.getElementById('app-viewport-mount');
      const h1 = mount?.querySelector('h1[tabindex="-1"]');
      const liveText = document.getElementById('nexora-live-polite')?.textContent || '';
      return window.location.pathname === '/explore' && h1 && liveText.includes('Navigated to');
    });

    const afterNav = await page.evaluate(() => {
      const active = document.activeElement;
      const mount = document.getElementById('app-viewport-mount');
      const liveText = document.getElementById('nexora-live-polite')?.textContent || '';
      const heading = mount?.querySelector('h1');
      return {
        activeTag: active?.tagName,
        activeTabIndex: active?.getAttribute?.('tabindex'),
        headingText: heading?.textContent?.trim(),
        focusedInsideMount: Boolean(mount && active && (mount === active || mount.contains(active))),
        liveText
      };
    });

    assert.strictEqual(afterNav.focusedInsideMount, true, 'Focus shifted cleanly into #app-viewport-mount on SPA navigation');
    assert.strictEqual(afterNav.activeTag, 'H1', 'Primary <h1> of destination route receives focus');
    assert.strictEqual(afterNav.activeTabIndex, '-1', 'Primary <h1> receives tabindex="-1" for programmatic focus');
    assert.ok(afterNav.liveText.includes('Navigated to'), `Polite live announcer spoke route change (got: "${afterNav.liveText}")`);

    // Next Tab goes straight into destination content rather than cycling back to Sidebar top!
    await page.keyboard.press('Tab');
    const nextTabInsideMount = await page.evaluate(() => {
      const mount = document.getElementById('app-viewport-mount');
      return Boolean(mount && mount.contains(document.activeElement));
    });
    assert.strictEqual(nextTabInsideMount, true, 'First Tab after route transition enters route content instead of restarting at sidebar');
    await context.close();
  });

  // ---------------------------------------------------------------------------
  // 6. GamePlayer.js Bidirectional Sentinels (DEF-13-01) — Forward & Reverse Tab Exit/Entry
  // ---------------------------------------------------------------------------
  await runTest('DEF-13-01 / GamePlayer.js: direction-aware sentinels enter & exit game frame cleanly in both directions', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
    });
    await page.goto(`${baseUrl}/game/neon-knight`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#nexora-game-frame');
    await page.waitForSelector('#skip-canvas-btn');

    // Forward Tab from #skip-canvas-btn crosses #iframe-sentinel-before INTO #nexora-game-frame (NO backward bounce!)
    await page.focus('#skip-canvas-btn');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(50);
    const afterForwardBefore = await page.evaluate(() => document.activeElement?.id);
    assert.strictEqual(afterForwardBefore, 'nexora-game-frame', 'Forward Tab from #skip-canvas-btn enters #nexora-game-frame cleanly');

    // Forward boundary (#iframe-sentinel-after from iframe) advances to control bar
    const afterForwardAfter = await page.evaluate(() => {
      const sentinelAfter = document.getElementById('iframe-sentinel-after');
      const iframe = document.getElementById('nexora-game-frame');
      iframe.focus();
      sentinelAfter.dispatchEvent(new FocusEvent('focus', { bubbles: false, relatedTarget: iframe }));
      return {
        activeId: document.activeElement?.id,
        inControlBar: Boolean(document.querySelector('.control-bar')?.contains(document.activeElement))
      };
    });
    assert.strictEqual(afterForwardAfter.inControlBar, true, 'Forward transition past iframe lands inside .control-bar');

    // Reverse Shift+Tab from first .control-bar button crosses #iframe-sentinel-after INTO #nexora-game-frame (NO forward bounce!)
    await page.focus('#ctrl-favorite-btn');
    await page.keyboard.press('Shift+Tab');
    await page.waitForTimeout(50);
    const afterShiftTabAfter = await page.evaluate(() => document.activeElement?.id);
    assert.strictEqual(afterShiftTabAfter, 'nexora-game-frame', 'Shift+Tab from control bar re-enters #nexora-game-frame cleanly');

    // Reverse boundary (#iframe-sentinel-before from iframe) exits cleanly back to #skip-canvas-btn
    const afterShiftTabBefore = await page.evaluate(() => {
      const sentinelBefore = document.getElementById('iframe-sentinel-before');
      const iframe = document.getElementById('nexora-game-frame');
      iframe.focus();
      sentinelBefore.dispatchEvent(new FocusEvent('focus', { bubbles: false, relatedTarget: iframe }));
      return document.activeElement?.id;
    });
    assert.strictEqual(afterShiftTabBefore, 'skip-canvas-btn', 'Reverse transition exiting iframe returns to #skip-canvas-btn cleanly');
    await context.close();
  });

  // ---------------------------------------------------------------------------
  // 7. GameCard.js HTML5 non-nesting & descriptive rotor labels (DEF-13-05, DEF-13-06)
  // ---------------------------------------------------------------------------
  await runTest('DEF-13-05 & DEF-13-06 / GameCard.js: zero interactive nesting (<a>/<button>), contextual labels & keyboard fav toggle', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
    });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.game-card a.game-card-link');

    const cardAudit = await page.evaluate(() => {
      const nestedInteractive = document.querySelectorAll('a button, a a, button a, button button').length;
      const cards = Array.from(document.querySelectorAll('#home-game-grid .game-card'));
      const firstCard = cards[0];
      const link = firstCard?.querySelector('a.game-card-link');
      const favBtn = firstCard?.querySelector('button.quick-action-fav');
      const allFavLabels = Array.from(document.querySelectorAll('#home-game-grid button.quick-action-fav'))
        .map(b => b.getAttribute('aria-label') || '');
      const genericFavLabels = allFavLabels.filter(l => l === 'Toggle Favorite').length;
      return {
        nestedInteractive,
        cardCount: cards.length,
        hasLink: Boolean(link),
        hasFavBtn: Boolean(favBtn),
        linkHref: link?.getAttribute('href'),
        favLabel: favBtn?.getAttribute('aria-label'),
        favPressed: favBtn?.getAttribute('aria-pressed'),
        genericFavLabels
      };
    });

    assert.strictEqual(cardAudit.nestedInteractive, 0, 'Zero nested interactive descendants inside anchors or buttons');
    assert.ok(cardAudit.cardCount > 0, 'Home grid renders game cards');
    assert.strictEqual(cardAudit.hasLink && cardAudit.hasFavBtn, true, 'GameCard renders sibling a.game-card-link and button.quick-action-fav');
    assert.strictEqual(cardAudit.genericFavLabels, 0, 'Zero ambiguous "Toggle Favorite" rotor labels remain');
    assert.ok(cardAudit.favLabel && /^Save \S+/.test(cardAudit.favLabel), `Favorite button has contextual game title label (got: "${cardAudit.favLabel}")`);

    // Activate favorite button with keyboard Space -> toggles aria-pressed WITHOUT navigating to /game/:id!
    await page.focus('#home-game-grid .game-card:first-child button.quick-action-fav');
    await page.keyboard.press('Space');
    await page.waitForTimeout(100);
    const afterFavKey = await page.evaluate(() => {
      const btn = document.querySelector('#home-game-grid .game-card:first-child button.quick-action-fav');
      return {
        pathname: window.location.pathname,
        ariaPressed: btn?.getAttribute('aria-pressed'),
        ariaLabel: btn?.getAttribute('aria-label')
      };
    });
    assert.strictEqual(afterFavKey.pathname, '/', 'Keyboard-activating favorite button does not trigger anchor navigation');
    assert.strictEqual(afterFavKey.ariaPressed, 'true', 'Favorite button toggles aria-pressed="true"');
    assert.ok(afterFavKey.ariaLabel.startsWith('Remove '), 'Favorite button updates aria-label after favoriting');
    await context.close();
  });

  // ---------------------------------------------------------------------------
  // 8. Contrast (DEF-13-04), Single Live Region Toast (DEF-13-08), Header Combobox & Theme Radiogroup (DEF-13-07/12),
  //    Sidebar Controls & Reset Modal (DEF-13-10/11), Profile Modal, Like Buttons,
  //    Home Carousel Focus Pause (DEF-13-14), MobileNav aria-current (DEF-13-15)
  // ---------------------------------------------------------------------------
  await runTest('DEF-13-04..15 / UI Chrome Contrast, Toast Live Region, Header, Sidebar, Home Carousel, Like Buttons & MobileNav', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
    });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.click('#header-prefs-btn');
    await page.waitForSelector('.theme-switcher-grid .theme-dot');

    // A) Theme Radiogroup Arrow navigation across 2 Master Themes (sunlit / oled) + contrast outline check (DEF-13-04, DEF-13-12)
    await page.focus('.theme-switcher-grid .theme-dot[data-theme="sunlit"]');
    await page.keyboard.press('ArrowRight');
    const oledState = await page.evaluate(() => {
      const dots = Array.from(document.querySelectorAll('.theme-switcher-grid .theme-dot'));
      const oledDot = dots.find(d => d.dataset.theme === 'oled');
      return {
        bodyHasOled: document.body.classList.contains('theme-oled'),
        htmlDataTheme: document.documentElement.getAttribute('data-theme'),
        oledChecked: oledDot?.getAttribute('aria-checked'),
        rovingZeroCount: dots.filter(d => d.getAttribute('tabindex') === '0').length
      };
    });
    assert.strictEqual(oledState.bodyHasOled, true, 'ArrowRight through radiogroup activates theme-oled');
    assert.strictEqual(oledState.htmlDataTheme, 'oled', 'Document data-theme switches to oled');
    assert.strictEqual(oledState.oledChecked, 'true', 'OLED radio button has aria-checked="true"');
    assert.strictEqual(oledState.rovingZeroCount, 1, 'Theme radiogroup enforces single roving tabindex="0"');

    // Second ArrowRight wraps back to Sunlit Playground
    await page.keyboard.press('ArrowRight');
    const sunlitState = await page.evaluate(() => {
      const dots = Array.from(document.querySelectorAll('.theme-switcher-grid .theme-dot'));
      const sunlitDot = dots.find(d => d.dataset.theme === 'sunlit');
      return {
        bodyHasSunlit: document.body.classList.contains('theme-sunlit'),
        htmlDataTheme: document.documentElement.getAttribute('data-theme'),
        sunlitChecked: sunlitDot?.getAttribute('aria-checked'),
        rovingZeroCount: dots.filter(d => d.getAttribute('tabindex') === '0').length
      };
    });
    assert.strictEqual(sunlitState.bodyHasSunlit, true, 'Second ArrowRight wraps back to theme-sunlit');
    assert.strictEqual(sunlitState.htmlDataTheme, 'sunlit', 'Document data-theme wraps back to sunlit');
    assert.strictEqual(sunlitState.sunlitChecked, 'true', 'Sunlit radio button has aria-checked="true"');
    assert.strictEqual(sunlitState.rovingZeroCount, 1, 'Theme radiogroup maintains single roving tabindex="0" after wrap');

    // Focus a game card link via keyboard Tab and inspect computed focus outline color in theme-sunlit
    await page.keyboard.press('Escape'); // Close preferences popover before interacting with home cards
    await page.keyboard.press('Tab'); // Move focus first to establish :focus-visible modality
    await page.focus('#home-game-grid .game-card:first-child a.game-card-link');
    const cardFocusColor = await page.evaluate(() => {
      const el = document.querySelector('#home-game-grid .game-card:first-child a.game-card-link');
      const cs = getComputedStyle(el);
      return {
        outlineColor: cs.outlineColor,
        outlineWidth: cs.outlineWidth
      };
    });
    assert.strictEqual(cardFocusColor.outlineColor, 'rgb(15, 23, 42)', 'Sunlit Playground focus ring uses high-contrast Slate 900 (#0f172a)');
    assert.strictEqual(cardFocusColor.outlineWidth, '2px', 'Focus outline renders at 2px minimum width');

    // B) Toast single live-region check (DEF-13-08)
    await page.click('#home-game-grid .game-card:first-child button.quick-action-fav');
    await page.waitForTimeout(200);
    const toastAudit = await page.evaluate(() => {
      const container = document.getElementById('nexora-toast-container');
      const polite = document.getElementById('nexora-live-polite');
      return {
        toastAriaHidden: container?.getAttribute('aria-hidden'),
        toastAriaLive: container?.getAttribute('aria-live'),
        politeRole: polite?.getAttribute('role'),
        politeText: polite?.textContent || ''
      };
    });
    assert.strictEqual(toastAudit.toastAriaHidden, 'true', 'Toast visual container has aria-hidden="true" to eliminate dual speech');
    assert.strictEqual(toastAudit.toastAriaLive, null, 'Toast visual container omits duplicate aria-live');
    assert.strictEqual(toastAudit.politeRole, 'status', 'Live announcer exposes single role="status" region');

    // C) Header search combobox (DEF-13-07)
    await page.fill('#global-search-input', 'drift');
    await page.waitForFunction(() =>
      document.getElementById('global-search-input')?.getAttribute('aria-expanded') === 'true' &&
      document.querySelectorAll('#header-search-dropdown .search-dropdown-item').length > 0
    );
    await page.keyboard.press('ArrowDown');
    const searchAudit = await page.evaluate(() => {
      const input = document.getElementById('global-search-input');
      const dropdown = document.getElementById('header-search-dropdown');
      return {
        inputRole: input?.getAttribute('role'),
        inputExpanded: input?.getAttribute('aria-expanded'),
        activeDescendant: input?.getAttribute('aria-activedescendant'),
        dropdownRole: dropdown?.getAttribute('role'),
        firstOptionRole: dropdown?.querySelector('.search-dropdown-item')?.getAttribute('role')
      };
    });
    assert.strictEqual(searchAudit.inputRole, 'combobox', 'Header search has role="combobox"');
    assert.strictEqual(searchAudit.inputExpanded, 'true', 'Header search sets aria-expanded="true" when suggestions visible');
    assert.ok(searchAudit.activeDescendant, 'ArrowDown updates aria-activedescendant on header search');
    assert.strictEqual(searchAudit.dropdownRole, 'listbox', 'Header dropdown uses role="listbox"');
    assert.strictEqual(searchAudit.firstOptionRole, 'option', 'Header results use role="option"');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.evaluate(() => document.getElementById('global-search-input')?.getAttribute('aria-expanded')), 'false', 'Escape closes header search dropdown');

    // D) Bento Flagship 2x2 Card Accessible Labeling & Keyboard Focus (v2.0 Bento Playground)
    const bentoHeroAudit = await page.evaluate(() => {
      const flagshipLink = document.querySelector('#home-game-grid .game-card--2x2 a.game-card-link');
      return {
        exists: Boolean(flagshipLink),
        href: flagshipLink?.getAttribute('href') || '',
        ariaLabel: flagshipLink?.getAttribute('aria-label') || ''
      };
    });
    assert.strictEqual(bentoHeroAudit.exists, true, 'Bento Flagship .game-card--2x2 renders an accessible game link');
    assert.ok(bentoHeroAudit.href.startsWith('/game/'), `Flagship link targets a valid game route (got: "${bentoHeroAudit.href}")`);
    assert.ok(/^.{3,}, (racing|action|puzzle|arcade)\b/i.test(bentoHeroAudit.ariaLabel), `Flagship link exposes rich accessible label (got: "${bentoHeroAudit.ariaLabel}")`);
    await page.focus('#home-game-grid .game-card--2x2 a.game-card-link');
    const flagshipFocused = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('.game-card--2x2'))
    );
    assert.strictEqual(flagshipFocused, true, 'Bento Flagship 2x2 link accepts keyboard focus cleanly');

    // E) Slide-Over Vault Drawer (#sidebar-node): semantic accordions, Reset Confirm modal & Profile modal (DEF-13-10, DEF-13-11)
    await page.click('#header-vault-btn');
    await page.waitForSelector('#sidebar-node.open');
    await page.click('#scoreboard-toggle');
    await page.click('#quests-toggle');
    const sidebarControls = await page.evaluate(() => ({
      sbTag: document.getElementById('scoreboard-toggle')?.tagName,
      sbExpanded: document.getElementById('scoreboard-toggle')?.getAttribute('aria-expanded'),
      qTag: document.getElementById('quests-toggle')?.tagName,
      qExpanded: document.getElementById('quests-toggle')?.getAttribute('aria-expanded'),
      nameAria: document.getElementById('profile-name-input')?.getAttribute('aria-label')
    }));
    assert.strictEqual(sidebarControls.sbTag, 'BUTTON', '#scoreboard-toggle is a semantic <button>');
    assert.strictEqual(sidebarControls.sbExpanded, 'true', '#scoreboard-toggle syncs aria-expanded="true"');
    assert.strictEqual(sidebarControls.qTag, 'BUTTON', '#quests-toggle is a semantic <button>');
    assert.strictEqual(sidebarControls.qExpanded, 'true', '#quests-toggle syncs aria-expanded="true"');
    assert.ok(sidebarControls.nameAria, '#profile-name-input has accessible aria-label');

    // Open & trap Reset Data confirmation modal
    await page.focus('#profile-reboot-btn');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#nexora-reset-confirm-modal');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'reset-cancel-btn', 'Reset confirm modal focuses Cancel button');
    await page.keyboard.press('Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'reset-confirm-btn', 'Tab moves to Reset Confirm button');
    await page.keyboard.press('Tab');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'reset-cancel-btn', 'Tab wraps back to Cancel button without escaping to sidebar');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.evaluate(() => document.getElementById('nexora-reset-confirm-modal')), null, 'Escape dismisses Reset Confirm modal');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'profile-reboot-btn', 'Escape restores focus to #profile-reboot-btn');

    // Profile modal focus trap & opener restore
    await page.focus('#profile-open-modal-btn');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#profile-modal');
    const profileModalAudit = await page.evaluate(() => {
      const m = document.getElementById('profile-modal');
      return {
        role: m?.getAttribute('role'),
        modal: m?.getAttribute('aria-modal'),
        avatarBtnCount: m?.querySelectorAll('button.avatar-card').length,
        inModalFocus: Boolean(m?.contains(document.activeElement))
      };
    });
    assert.strictEqual(profileModalAudit.role, 'dialog', '#profile-modal has role="dialog"');
    assert.strictEqual(profileModalAudit.modal, 'true', '#profile-modal has aria-modal="true"');
    assert.ok(profileModalAudit.avatarBtnCount >= 4, 'Avatar choices rendered as semantic <button> elements');
    assert.strictEqual(profileModalAudit.inModalFocus, true, 'Profile modal focuses inside dialog');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'profile-open-modal-btn', 'Closing profile modal restores focus to opener');

    // Close Slide-Over Vault Drawer via Escape and verify focus restores to #header-vault-btn
    await page.keyboard.press('Escape');
    await page.waitForTimeout(120);
    const drawerClosedState = await page.evaluate(() => ({
      isOpen: document.getElementById('sidebar-node')?.classList.contains('open'),
      activeId: document.activeElement?.id
    }));
    assert.strictEqual(drawerClosedState.isOpen, false, 'Escape closes #sidebar-node Slide-Over Vault Drawer');
    assert.strictEqual(drawerClosedState.activeId, 'header-vault-btn', 'Closing Vault Drawer restores focus to #header-vault-btn');

    // F) Like and dislike on GamePlayer via SPA navigation: pressed state, one at a time, and taken back
    await page.click('#home-game-grid .game-card:first-child a.game-card-link');
    await page.waitForSelector('#ctrl-like-btn');
    const pressed = () => page.evaluate(() => ['ctrl-like-btn', 'ctrl-dislike-btn'].map((id) => document.getElementById(id).getAttribute('aria-pressed')).join());
    await page.focus('#ctrl-like-btn');
    await page.keyboard.press('Enter');
    assert.strictEqual(await pressed(), 'true,false', 'Enter on the like button marks it as pressed');
    await page.focus('#ctrl-dislike-btn');
    await page.keyboard.press('Enter');
    assert.strictEqual(await pressed(), 'false,true', 'a dislike takes the like back');
    await page.focus('#ctrl-dislike-btn');
    await page.keyboard.press('Enter');
    assert.strictEqual(await pressed(), 'false,false', 'pressing it again takes the mark back');
    assert.ok(await page.evaluate(() => document.getElementById('ctrl-like-btn').getAttribute('aria-label')), 'the like button has a name');

    // G) MobileNav aria-current="page" (DEF-13-15)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.mobile-bottom-nav a[href="/"]');
    const initialMobileCurrent = await page.evaluate(() => ({
      count: document.querySelectorAll('.mobile-bottom-nav [aria-current="page"]').length,
      href: document.querySelector('.mobile-bottom-nav [aria-current="page"]')?.getAttribute('href')
    }));
    assert.strictEqual(initialMobileCurrent.count, 1, 'Active mobile bottom navigation tab announces aria-current="page"');
    assert.strictEqual(initialMobileCurrent.href, '/', 'Mobile nav marks Home as aria-current="page" on /');

    await page.click('.mobile-bottom-nav a[href="/category/2-player"]');
    await page.waitForFunction(() =>
      document.querySelector('.mobile-bottom-nav a[href="/category/2-player"]')?.getAttribute('aria-current') === 'page'
    );
    const updatedMobileCurrentCount = await page.evaluate(() =>
      document.querySelectorAll('.mobile-bottom-nav [aria-current="page"]').length
    );
    assert.strictEqual(updatedMobileCurrentCount, 1, 'updateMobileNavActive maintains single aria-current="page" on SPA navigation');

    await context.close();
  });

  console.log('\n====================================================');
  console.log(`ALL ${passed} REAL-BROWSER A11Y VERIFICATION TESTS PASSED!`);
  console.log('====================================================');
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) await server.close().catch(() => {});
}
