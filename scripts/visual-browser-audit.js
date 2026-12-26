/**
 * NexoraPlay v2.0 Real-Browser Visual & Behavioral Interaction Audit
 *
 * Strictly executes against the built production preview (`dist/`) in headless Chromium:
 *   - Desktop (1440x900, pointer: fine, hover: hover):
 *       01-homepage-night.png
 *       01b-bento-catalog-night.png
 *       02-card-video-hover.png (asserts real .card-hover-video readyState >= 2 && currentTime > 0)
 *       03-homepage-day.png
 *       04-search-dropdown.png
 *       05-command-palette.png (Control+k)
 *       06-daily-quests.png
 *       07-vault-drawer.png (#header-vault-btn -> #sidebar-node.open)
 *       08-gameplayer-stage.png (/game/neon-drift-3d)
 *       09-cinema-mode.png
 *       10-share-card.png
 *   - Mobile Touch (390x844, hasTouch: true):
 *       11-mobile-home.png (asserts 0 .webm preview requests)
 *       12-mobile-gameplayer.png (/game/neon-drift-3d)
 *       24-mobile-creator-game.png (/g/:id with daily board, API from fixtures)
 *   - Creator flow (desktop, API from fixtures): 19-private-game-publish-nudge, 20-publish-sheet,
 *       21-explore-gallery, 22-creator-game-page, 23-home-hero-oled
 *
 * Exits with code 1 on any console error, uncaught pageerror, HTTP 404, broken image,
 * failed video hover playback, or unexpected mobile .webm download.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import zlib from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const screenshotsDir = path.join(rootDir, 'visual-audit-results');

if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

async function collectBrokenImages(page, label) {
  // A lazy picture further down the page has not been asked for yet: ask now, and hold it to the same test
  await page.evaluate(() => Promise.all(Array.from(document.querySelectorAll('img[loading="lazy"]'), (img) => {
    if (img.complete) return null;
    img.loading = 'eager';
    return Promise.race([img.decode().catch(() => {}), new Promise((done) => setTimeout(done, 5000))]);
  })));
  const broken = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const bad = [];
    for (const img of imgs) {
      const rect = img.getBoundingClientRect();
      const visible = rect.width > 0 && rect.height > 0 && getComputedStyle(img).display !== 'none';
      if (visible && (!img.complete || img.naturalWidth === 0)) {
        bad.push(img.getAttribute('src') || img.alt || '(unnamed img)');
      }
    }
    return bad;
  });
  return broken.map(src => `${label}: ${src}`);
}

// Theme dots live in the header preferences popover, so open it before clicking one.
async function switchTheme(page, theme) {
  const dot = page.locator(`.theme-dot[data-theme="${theme}"]`);
  if (!(await dot.isVisible())) {
    await page.click('#header-prefs-btn');
    await dot.waitFor({ state: 'visible', timeout: 5000 });
  }
  await dot.click();
  if (await page.locator('#header-prefs-popover').isVisible()) {
    await page.keyboard.press('Escape');
  }
}


// The preview server has no Cloudflare Functions, so the creator-games API is answered from
// fixtures here. These exist only to render the gallery, game page and board for screenshots.
const FIXTURE_GAME_HTML = `<!DOCTYPE html><html><head><title>Fixture Hopper</title></head><body style="margin:0;background:#0b1020">
<canvas id="c" width="480" height="270"></canvas>
<script>const c=document.getElementById('c').getContext('2d');let t=0;(function f(){t++;c.fillStyle='#0b1020';c.fillRect(0,0,480,270);c.fillStyle='#60a5fa';c.fillRect(40+(t%400),180-Math.abs(Math.sin(t/12))*80,24,24);requestAnimationFrame(f);})();</script>
</body></html>`;
const FIXTURE_TOOLS = ['claude', 'gemini', 'chatgpt', 'cursor', 'antigravity', 'grok'];
const FIXTURE_TITLES = ['Fixture Hopper', 'Orbit Garden', 'Pocket Dungeon', 'Neon Kite', 'Brick Tide', 'Moss Runner'];
function fixtureGame(i) {
  return {
    id: `fixture0${i}aa`.slice(0, 10),
    title: FIXTURE_TITLES[i],
    author: `Tester ${i + 1}`,
    tool: FIXTURE_TOOLS[i],
    description: 'Audit fixture used only for screenshots.',
    creatorId: 'fixturecreat',
    byteSize: FIXTURE_GAME_HTML.length,
    build: 'fixturebuild',
    hasScores: i % 2 === 0,
    visibility: 'listed',
    plays: 120 - i * 17,
    likes: 30 - i * 4,
    version: 1,
    createdAt: Date.UTC(2026, 11, 10 + i),
    updatedAt: Date.UTC(2026, 11, 10 + i),
    listedAt: Date.UTC(2026, 11, 10 + i),
    url: `/g/fixture0${i}aa`.slice(0, 13)
  };
}
const FIXTURE_GAMES = FIXTURE_TITLES.map((_, i) => fixtureGame(i));
// The first screenshots show the site as a visitor sees it on launch day: no player games yet,
// so no made-up titles, plays or likes. The gallery fixtures are switched on only for the
// creator-flow steps further down.
let creatorFixturesListed = false;

async function installApiFixtures(context) {
  const payload = Buffer.concat([Buffer.from('NXZ1'), zlib.deflateRawSync(Buffer.from(FIXTURE_GAME_HTML))]);
  await context.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    const parts = url.pathname.split('/').filter(Boolean); // api, games, :id, :action
    if (parts[1] === 'games' && parts.length === 2) return json({ ok: true, hasMore: false, games: creatorFixturesListed ? FIXTURE_GAMES : [] });
    if (parts[1] === 'games' && parts[2] === 'tools') {
      return json({ ok: true, tools: creatorFixturesListed ? [...new Set(FIXTURE_GAMES.map(g => g.tool))].map(id => ({ id, games: 1, plays: 0, likes: 0, top: FIXTURE_GAMES.find(g => g.tool === id) })) : [] });
    }
    if (parts[1] === 'games' && parts[2] === 'mine') return json({ ok: true, games: [] });
    if (parts[1] === 'games' && parts[3] === 'like') return json({ ok: true, likes: 0 });
    if (parts[1] === 'creators' && parts[2]) {
      const games = FIXTURE_GAMES.filter(g => g.creatorId === parts[2]);
      if (!games.length) return json({ ok: false, error: 'Creator not found.' }, 404);
      return json({ ok: true, creatorId: parts[2], name: games[0].author, totalPlays: games.reduce((n, g) => n + g.plays, 0), games });
    }
    if (parts[1] === 'games' && parts[2]) {
      const game = FIXTURE_GAMES.find(g => g.id === parts[2]);
      if (!game) return json({ ok: false, error: 'Not found' }, 404);
      if (!parts[3]) return json({ ok: true, game });
      if (parts[3] === 'payload') return route.fulfill({ status: 200, contentType: 'application/octet-stream', body: payload });
      if (parts[3] === 'board') {
        return json({ ok: true, day: '2026-12-14', scores: [
          { rank: 1, name: 'Ria', score: 4820 }, { rank: 2, name: 'Kabir', score: 3910 }, { rank: 3, name: 'Tester 2', score: 2275 }
        ] });
      }
      return json({ ok: true });
    }
    // Sponsor view and click counts are sampled at random (1 in 10 views), so without this the
    // audit failed on a 404 from the Functions-less preview server only now and then.
    if (parts[1] === 'sponsor' && parts[2] === 'event') return route.fulfill({ status: 204, body: '' });
    // Everything else (scores, runs, cartridge shares) is not part of the creator fixtures:
    // let it reach the preview server exactly as it did before the fixtures existed.
    return route.continue();
  });
}

// For agents that can read CI logs but not download artifacts: with NEXORA_AUDIT_INLINE=1 the
// listed screenshots are re-captured as small JPEGs and printed as base64 between markers.
// Boot timeline of the Touge game frame: its touge:* marks and every long task, so a slow
// start shows which phase held the page (module load, glTF, shader builds, first frame).
async function logTougeBootTimeline(page, label) {
  const frame = page.frames().find((f) => /\/games\/active\/neon-drift-3d\//.test(f.url()));
  if (!frame) { console.log(`  [touge boot ${label}] game frame not found`); return; }
  const data = await frame.evaluate(() => ({
    marks: performance.getEntriesByType('mark').filter((m) => m.name.startsWith('touge:')).map((m) => `${m.name.slice(6)}@${Math.round(m.startTime)}`),
    longTasks: (window.__auditLongTasks || []).map((t) => `${Math.round(t[0])}+${Math.round(t[1])}`),
    now: Math.round(performance.now())
  })).catch((e) => ({ error: String(e).slice(0, 160) }));
  console.log(`  [touge boot ${label}] ${JSON.stringify(data)}`);
}

async function printInlinePreview(page, name) {
  if (process.env.NEXORA_AUDIT_INLINE !== '1') return;
  const buf = await page.screenshot({ type: 'jpeg', quality: 55 });
  console.log(`=====INLINE-JPEG ${name} BEGIN=====`);
  console.log(buf.toString('base64'));
  console.log(`=====INLINE-JPEG ${name} END=====`);
}

async function runVisualAudit() {
  console.log('====================================================');
  console.log('  NEXORA PLAY v2.0: REAL-BROWSER VISUAL AUDIT       ');
  console.log('====================================================\n');

  let previewServer;
  let browser;
  const consoleErrors = [];
  const pageErrors = [];
  const http404s = [];
  const brokenImages = [];
  let capturedCount = 0;
  let exitCode = 0;

  const attachErrorListeners = (page, tag) => {
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(`[${tag}] ${msg.text()}`);
      }
    });
    page.on('pageerror', err => {
      pageErrors.push(`[${tag}] ${err.message}`);
    });
    page.on('response', res => {
      if (res.status() === 404) {
        http404s.push(`[${tag}] ${res.url()}`);
      }
    });
  };

  try {
    console.log('[STEP 0] Launching built Vite preview server...');
    previewServer = await preview({
      root: rootDir,
      preview: { port: 0, host: '127.0.0.1', strictPort: false }
    });
    const baseUrl = (previewServer.resolvedUrls?.local?.[0] || 'http://127.0.0.1:4173').replace(/\/$/, '');
    console.log(`[STEP 0] Preview server active at ${baseUrl}`);

    browser = await chromium.launch({ headless: true });

    // =========================================================================
    // DESKTOP AUDIT (1440x900)
    // =========================================================================
    const desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1
    });
    await installApiFixtures(desktopContext);
    const page = await desktopContext.newPage();
    attachErrorListeners(page, 'desktop');

    // 1. Boot Homepage (Night theme is the default)
    console.log('[STEP 1] Booting Homepage (Night theme 1440x900)...');
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#home-game-grid .game-card', { timeout: 10000 });
    // With no player games yet, the "Made with AI by players" row stays hidden instead of
    // showing an empty shelf or stand-in games.
    await page.waitForTimeout(700);
    assert.strictEqual(
      await page.locator('#home-fresh-strip').evaluate(el => el.classList.contains('hidden')),
      true,
      'With no player games the "Made with AI by players" row must stay hidden'
    );
    assert.strictEqual(
      await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
      'oled',
      'Default desktop theme must be the Night theme (oled)'
    );
    await page.screenshot({ path: path.join(screenshotsDir, '01-homepage-night.png') });
    capturedCount++;
    console.log('  ✔ Captured 01-homepage-night.png');
    await printInlinePreview(page, '01-homepage-night');

    // On a computer the banner starts playing a film of the real game, and each pick brings its own
    for (const [i, id] of ['neon-drift-3d', 'neon-knight', 'glitch-dungeon'].entries()) {
      if (i) await page.click(`.home-stage-pick[data-index="${{ 'neon-knight': 1, 'glitch-dungeon': 4 }[id]}"]`);
      await page.waitForSelector(`.home-stage-slide.is-active[href$="${id}"] .home-stage-film.is-playing`, { timeout: 15000 });
      await page.waitForTimeout(1400);
      assert.strictEqual(await page.locator('.home-stage-film').count(), 1, 'Only one banner film may exist at a time');
      await printInlinePreview(page, `01c-banner-film-${id}`);
    }
    await page.click('#home-stage-pause');
    assert.strictEqual(await page.locator('.home-stage-film').evaluate((v) => v.paused), true, 'Pausing the banner must pause its film');
    await page.click('#home-stage-pause');
    await page.click('.home-stage-pick[data-index="0"]');

    // 2. Scroll down to Bento catalog
    await page.evaluate(() => {
      const scroller = document.querySelector('.main-viewport');
      if (scroller && scroller.scrollHeight > scroller.clientHeight + 100) {
        scroller.scrollTo(0, 720);
      } else {
        window.scrollTo(0, 720);
      }
    });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(screenshotsDir, '01b-bento-catalog-night.png') });
    capturedCount++;
    console.log('  ✔ Captured 01b-bento-catalog-night.png');
    await printInlinePreview(page, '01b-bento-catalog-night');
    brokenImages.push(...await collectBrokenImages(page, 'desktop-home'));

    await page.evaluate(() => {
      const scroller = document.querySelector('.main-viewport');
      if (scroller) scroller.scrollTo(0, 0);
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(350);

    // 3. Assert zero pre-consent landing blocker (Audit 6.1)
    assert.strictEqual(
      await page.locator('#nexora-consent-banner').count(),
      0,
      'Landing homepage must NOT auto-pop #nexora-consent-banner when zero trackers run'
    );
    console.log('  ✔ Zero auto-popped ConsentBanner blocking homepage verified');

    // 4. Hover [data-game-id="neon-drift-3d"] card 550ms+ -> verify real .webm video playback
    console.log('[STEP 2] Verifying real .webm video hover preview on neon-drift-3d...');
    const heroCardSelector = '#home-game-grid .game-card[data-game-id="neon-drift-3d"]';
    await page.waitForSelector(heroCardSelector, { timeout: 5000 });
    // The creator hero and fresh row push the catalog below the fold. Center the card and let
    // lazy thumbnails settle first, so the scroll Playwright does on hover can't slide the card
    // out from under the pointer (which fires pointerleave and stops the preview).
    await page.evaluate((sel) => {
      document.querySelector(sel)?.scrollIntoView({ block: 'center', inline: 'nearest' });
    }, heroCardSelector);
    await page.waitForTimeout(500);
    await page.mouse.move(2, 2);
    await page.locator(heroCardSelector).first().hover();
    await page.waitForTimeout(550);
    try {
      await page.waitForFunction(() => {
        const card = document.querySelector('#home-game-grid .game-card[data-game-id="neon-drift-3d"]');
        const vid = card?.querySelector('video.card-hover-video');
        return Boolean(vid && vid.readyState >= 2 && vid.currentTime > 0);
      }, null, { timeout: 4000 });
    } catch (err) {
      const debug = await page.evaluate((sel) => {
        const card = document.querySelector(sel);
        const r = card?.getBoundingClientRect();
        const anyVid = document.querySelector('video.card-hover-video');
        return {
          cardRect: r ? [Math.round(r.top), Math.round(r.left), Math.round(r.width), Math.round(r.height)] : null,
          viewport: [window.innerWidth, window.innerHeight],
          hoverMedia: window.matchMedia('(hover: hover) and (pointer: fine)').matches,
          videoParent: anyVid?.parentElement?.closest('[data-game-id]')?.getAttribute('data-game-id') || null,
          videoState: anyVid ? [anyVid.readyState, anyVid.currentTime, anyVid.paused, anyVid.error?.code || 0] : null,
          hovered: document.querySelector('.game-card:hover')?.getAttribute('data-game-id') || null
        };
      }, heroCardSelector);
      console.log('  hover preview debug:', JSON.stringify(debug));
      throw err;
    }

    const videoState = await page.evaluate(() => {
      const vid = document.querySelector('#home-game-grid .game-card[data-game-id="neon-drift-3d"] video.card-hover-video');
      return {
        exists: Boolean(vid),
        src: vid?.getAttribute('src') || '',
        readyState: vid?.readyState || 0,
        currentTime: vid?.currentTime || 0,
        paused: vid?.paused
      };
    });
    assert.strictEqual(videoState.exists, true, 'Hovering neon-drift-3d card must mount video.card-hover-video');
    assert.ok(videoState.readyState >= 2, `Hover video readyState (${videoState.readyState}) must be >= 2`);
    assert.ok(videoState.currentTime > 0, `Hover video currentTime (${videoState.currentTime}) must be > 0`);
    await page.screenshot({ path: path.join(screenshotsDir, '02-card-video-hover.png') });
    capturedCount++;
    console.log(`  ✔ Captured 02-card-video-hover.png (readyState=${videoState.readyState}, t=${videoState.currentTime.toFixed(2)}s)`);

    // Move pointer away to cleanly detach hover video
    await page.mouse.move(10, 10);
    await page.waitForTimeout(250);

    // 5. Switch to the Day (sunlit) theme -> capture -> switch back to Night
    console.log('[STEP 3] Testing Day theme switch...');
    await switchTheme(page, 'sunlit');
    await page.waitForTimeout(450);
    assert.strictEqual(
      await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
      'sunlit',
      'Clicking the Day theme dot must apply data-theme="sunlit"'
    );
    await page.screenshot({ path: path.join(screenshotsDir, '03-homepage-day.png') });
    capturedCount++;
    console.log('  ✔ Captured 03-homepage-day.png');
    await printInlinePreview(page, '03-homepage-day');

    await switchTheme(page, 'oled');
    await page.waitForTimeout(350);

    // 6. Search 'drift' dropdown
    console.log('[STEP 4] Testing live search dropdown ("drift")...');
    const searchInput = page.locator('#global-search-input');
    await searchInput.fill('drift');
    await page.waitForSelector('#header-search-dropdown:not(.hidden) .search-dropdown-item', { timeout: 4000 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(screenshotsDir, '04-search-dropdown.png') });
    capturedCount++;
    console.log('  ✔ Captured 04-search-dropdown.png');
    await searchInput.fill('');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    // 7. CommandPalette (Control+k)
    console.log('[STEP 5] Testing CommandPalette (Control+k)...');
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#command-palette-modal:not(.hidden)', { timeout: 4000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(screenshotsDir, '05-command-palette.png') });
    capturedCount++;
    console.log('  ✔ Captured 05-command-palette.png');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);

    // 8. Daily Quests Modal
    console.log('[STEP 6] Testing Daily Quests Modal...');
    await page.click('#header-quests-badge');
    await page.waitForSelector('#daily-quests-modal:not(.hidden)', { timeout: 4000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(screenshotsDir, '06-daily-quests.png') });
    capturedCount++;
    console.log('  ✔ Captured 06-daily-quests.png');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);

    // 9. Slide-Over Vault Drawer (#header-vault-btn)
    console.log('[STEP 7] Testing Slide-Over Vault Drawer (#header-vault-btn)...');
    await page.click('#header-vault-btn');
    await page.waitForSelector('#sidebar-node.open', { timeout: 4000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '07-vault-drawer.png') });
    capturedCount++;
    console.log('  ✔ Captured 07-vault-drawer.png');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);

    // 9b. BYOG AI Cartridge Studio Modal (#header-byog-btn)
    console.log('[STEP 7b] Testing BYOG AI Cartridge Studio Modal (#header-byog-btn)...');
    await page.click('#header-byog-btn');
    await page.waitForSelector('#cartridge-studio-modal:not(.hidden)', { timeout: 4000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(screenshotsDir, '13-byog-cartridge-studio.png') });
    capturedCount++;
    console.log('  ✔ Captured 13-byog-cartridge-studio.png');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);

    // 10. GamePlayer Stage (/game/neon-drift-3d)
    console.log('[STEP 8] Testing GamePlayer Stage (/game/neon-drift-3d)...');
    // Long tasks in every frame from here on, read back by logTougeBootTimeline.
    await page.addInitScript(() => {
      try {
        window.__auditLongTasks = [];
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) window.__auditLongTasks.push([e.startTime, e.duration]);
        }).observe({ type: 'longtask', buffered: true });
      } catch (_) {}
    });
    await page.goto(`${baseUrl}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
    try {
      // The same check as a visible-element wait (laid out, not hidden), polled on a timer:
      // while software-rendered WebGL loads in the frame, the page can go a long time
      // between animation frames, and a frame-paced wait then never gets to look.
      await page.waitForFunction(() => {
        const f = document.getElementById('nexora-game-frame');
        if (!f || !f.isConnected) return false;
        const r = f.getBoundingClientRect();
        const cs = getComputedStyle(f);
        return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
      }, null, { timeout: 10000, polling: 250 });
    } catch (err) {
      const state = await page.evaluate(() => {
        const f = document.getElementById('nexora-game-frame');
        const r = f ? f.getBoundingClientRect() : null;
        const cs = f ? getComputedStyle(f) : null;
        const overlay = document.getElementById('player-loading-overlay');
        return {
          url: location.pathname,
          title: document.title,
          frame: f ? { w: r.width, h: r.height, display: cs.display, visibility: cs.visibility, opacity: cs.opacity, src: f.getAttribute('src') } : null,
          overlay: overlay ? overlay.innerText.slice(0, 160) : null,
          bodyClass: document.body.className,
          main: (document.querySelector('main') || document.body).innerText.slice(0, 300)
        };
      }).catch(e => ({ evalError: String(e) }));
      console.log('  Game frame not visible; page state: ' + JSON.stringify(state));
      await logTougeBootTimeline(page, 'stuck');
      await printInlinePreview(page, '08-gameplayer-stage-stuck').catch(() => {});
      throw err;
    }
    await page.waitForTimeout(1200);
    await logTougeBootTimeline(page, 'ready');
    brokenImages.push(...await collectBrokenImages(page, 'desktop-gameplayer'));
    await page.screenshot({ path: path.join(screenshotsDir, '08-gameplayer-stage.png') });
    capturedCount++;
    console.log('  ✔ Captured 08-gameplayer-stage.png');

    // 11. Cinema Lights-Out Mode
    console.log('[STEP 9] Testing Cinema Lights-Out Mode...');
    await page.click('#ctrl-cinema-btn');
    await page.waitForFunction(() => document.body.classList.contains('cinema-lights-active'), null, { timeout: 3000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '09-cinema-mode.png') });
    capturedCount++;
    console.log('  ✔ Captured 09-cinema-mode.png');
    await page.click('#cinema-backdrop', { position: { x: 12, y: 12 } });
    await page.waitForTimeout(300);

    // 12. Share Card Modal
    console.log('[STEP 10] Testing Share Challenge Card Modal...');
    await page.click('#ctrl-share-btn');
    await page.waitForSelector('#share-card-modal:not(.hidden)', { timeout: 4000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(screenshotsDir, '10-share-card.png') });
    capturedCount++;
    console.log('  ✔ Captured 10-share-card.png');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);

    // 12b. Live Touge 3D Mid-Race inside GamePlayer
    console.log('[STEP 10b] Capturing Live Touge 3D Mid-Race...');
    const driftFrame = page.frameLocator('#nexora-game-frame');
    await driftFrame.locator('#btn-start').click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(350);
    await page.mouse.click(420, 320).catch(() => {});
    await page.keyboard.down('KeyW');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(950);
    await page.screenshot({ path: path.join(screenshotsDir, '14-touge-3d-live-race.png') });
    await page.keyboard.up('KeyD');
    await page.keyboard.up('KeyW');
    capturedCount++;
    console.log('  ✔ Captured 14-touge-3d-live-race.png');

    // 12c. Live Aegis Rampart (/game/neon-knight)
    console.log('[STEP 10c] Capturing Live Aegis Rampart...');
    await page.goto(`${baseUrl}/game/neon-knight`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#nexora-game-frame', { timeout: 10000 });
    await page.waitForTimeout(800);
    const knightFrame = page.frameLocator('#nexora-game-frame');
    await knightFrame.locator('#startBtn, #btn-start, #start-btn, .btn-quest').first().click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(900);
    await knightFrame.locator('canvas').first().click({ position: { x: 400, y: 250 } }).catch(() => {});
    await page.keyboard.press('KeyJ').catch(() => {});
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(screenshotsDir, '15-aegis-rampart-live.png') });
    capturedCount++;
    console.log('  ✔ Captured 15-aegis-rampart-live.png');

    // 12d. Live Draw & Smash Puzzle Builder Modal (/game/draw-to-smash)
    console.log('[STEP 10d] Capturing Draw & Smash Puzzle Builder Modal...');
    await page.goto(`${baseUrl}/game/draw-to-smash`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#nexora-game-frame', { timeout: 10000 });
    await page.waitForTimeout(800);
    const smashFrame = page.frameLocator('#nexora-game-frame');
    await smashFrame.locator('#btn-open-builder').click({ timeout: 5000 });
    await smashFrame.locator('#puzzle-builder-modal:not(.hidden)').waitFor({ state: 'visible', timeout: 5000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '16-draw-smash-puzzle-builder.png') });
    capturedCount++;
    console.log('  ✔ Captured 16-draw-smash-puzzle-builder.png');

    // 12e. Live BYOG Demo Cartridge Desktop
    console.log('[STEP 10e] Capturing BYOG Demo Cartridge Desktop...');
    await page.goto(`${baseUrl}/cartridge/demo-skyline-cube-runner-3d`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#nexora-cartridge-frame', { timeout: 10000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(screenshotsDir, '17-byog-cartridge-desktop.png') });
    capturedCount++;
    console.log('  ✔ Captured 17-byog-cartridge-desktop.png');

    // 12f. Bring-your-own-game flow: paste code on the home page, land on the private play page,
    // open the publish sheet. Then the gallery and a published game page with its daily board.
    // The gallery as it looks on launch day, before any player has published a game.
    console.log('[STEP 10f-0] Capturing the empty player gallery...');
    await page.goto(`${baseUrl}/explore`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(screenshotsDir, '21a-explore-empty.png') });
    capturedCount++;
    console.log('  ✔ Captured 21a-explore-empty.png');
    await printInlinePreview(page, '21a-explore-empty');

    console.log('[STEP 10f] Capturing paste-to-play and publish sheet...');
    creatorFixturesListed = true;
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#byog-hero', { timeout: 10000 });
    await page.click('#byog-hero-paste-toggle');
    await page.fill('#byog-hero-paste-text', FIXTURE_GAME_HTML);
    await page.click('#byog-hero-paste button[type="submit"]');
    await page.waitForURL(/\/cartridge\//, { timeout: 10000 });
    await page.waitForSelector('#cartridge-publish-btn', { timeout: 10000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(screenshotsDir, '19-private-game-publish-nudge.png'), fullPage: true });
    capturedCount++;
    console.log('  ✔ Captured 19-private-game-publish-nudge.png');
    await printInlinePreview(page, '19-private-game-publish-nudge');
    await page.click('#cartridge-publish-btn');
    await page.waitForSelector('.creator-sheet', { timeout: 5000 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(screenshotsDir, '20-publish-sheet.png') });
    capturedCount++;
    console.log('  ✔ Captured 20-publish-sheet.png');
    await printInlinePreview(page, '20-publish-sheet');
    await page.keyboard.press('Escape');

    await page.goto(`${baseUrl}/explore`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.ugc-card .ugc-card-link', { timeout: 10000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '21-explore-gallery.png') });
    capturedCount++;
    console.log('  ✔ Captured 21-explore-gallery.png');
    await printInlinePreview(page, '21-explore-gallery');

    await page.goto(`${baseUrl}/g/${FIXTURE_GAMES[0].id}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#creator-board-list .creator-board-row', { timeout: 10000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(screenshotsDir, '22-creator-game-page.png'), fullPage: true });
    capturedCount++;
    console.log('  ✔ Captured 22-creator-game-page.png');
    await printInlinePreview(page, '22-creator-game-page');

    await switchTheme(page, 'oled');
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#home-fresh-track .ugc-card', { timeout: 10000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '23-home-hero-oled.png') });
    capturedCount++;
    console.log('  ✔ Captured 23-home-hero-oled.png');
    await printInlinePreview(page, '23-home-hero-oled');
    await switchTheme(page, 'sunlit');

    await desktopContext.close();

    // =========================================================================
    // MOBILE TOUCH AUDIT (390x844, hasTouch: true)
    // =========================================================================
    console.log('\n[STEP 11] Auditing Mobile Touch Viewport (390x844, hasTouch: true)...');
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2
    });
    await installApiFixtures(mobileContext);
    creatorFixturesListed = false; // launch-day home on the phone too
    const mobilePage = await mobileContext.newPage();
    attachErrorListeners(mobilePage, 'mobile');

    const mobileWebmRequests = [];
    mobilePage.on('request', req => {
      if (/\.webm(\?|$)/i.test(req.url())) {
        mobileWebmRequests.push(req.url());
      }
    });

    await mobilePage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await mobilePage.waitForSelector('#home-game-grid .game-card', { timeout: 10000 });
    await mobilePage.waitForTimeout(700);
    assert.strictEqual(
      await mobilePage.locator('#nexora-consent-banner').count(),
      0,
      'Mobile landing homepage must NOT auto-pop #nexora-consent-banner'
    );
    assert.strictEqual(
      mobileWebmRequests.length,
      0,
      `Mobile touch devices must download 0 .webm hover previews (got: ${mobileWebmRequests.join(', ')})`
    );
    brokenImages.push(...await collectBrokenImages(mobilePage, 'mobile-home'));
    await mobilePage.screenshot({ path: path.join(screenshotsDir, '11-mobile-home.png') });
    capturedCount++;
    console.log('  ✔ Captured 11-mobile-home.png (0 .webm requests verified)');

    // 13. Mobile GamePlayer (/game/neon-drift-3d)
    console.log('[STEP 12] Auditing Mobile GamePlayer (/game/neon-drift-3d)...');
    await mobilePage.goto(`${baseUrl}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
    await mobilePage.waitForSelector('#nexora-game-frame', { timeout: 10000 });
    await mobilePage.waitForTimeout(1200);
    assert.strictEqual(
      await mobilePage.locator('#mobile-fs-prompt').count(),
      0,
      'Mobile GamePlayer must NOT render overlapping #mobile-fs-prompt pill over game stage'
    );
    brokenImages.push(...await collectBrokenImages(mobilePage, 'mobile-gameplayer'));
    await mobilePage.screenshot({ path: path.join(screenshotsDir, '12-mobile-gameplayer.png') });
    capturedCount++;
    console.log('  ✔ Captured 12-mobile-gameplayer.png');

    // 13b. Mobile BYOG Demo Cartridge + Touch Overlay
    console.log('[STEP 12b] Auditing Mobile BYOG CartridgePlay...');
    await mobilePage.goto(`${baseUrl}/cartridge/demo-skyline-cube-runner-3d`, { waitUntil: 'networkidle' });
    await mobilePage.waitForSelector('#nexora-cartridge-frame', { timeout: 10000 });
    await mobilePage.waitForTimeout(350);
    const padHidden = await mobilePage.locator('#cartridge-touch-overlay.hidden').count();
    if (padHidden > 0) {
      await mobilePage.click('#cartridge-touch-btn').catch(() => {});
    }
    await mobilePage.waitForTimeout(250);
    await mobilePage.screenshot({ path: path.join(screenshotsDir, '18-byog-cartridge-mobile.png') });
    capturedCount++;
    console.log('  ✔ Captured 18-byog-cartridge-mobile.png');

    await mobilePage.goto(`${baseUrl}/g/${FIXTURE_GAMES[0].id}`, { waitUntil: 'networkidle' });
    await mobilePage.waitForSelector('#creator-board-list .creator-board-row', { timeout: 10000 });
    await mobilePage.waitForTimeout(600);
    await mobilePage.screenshot({ path: path.join(screenshotsDir, '24-mobile-creator-game.png'), fullPage: true });
    capturedCount++;
    console.log('  ✔ Captured 24-mobile-creator-game.png');
    await printInlinePreview(mobilePage, '24-mobile-creator-game');

    await mobileContext.close();

    // =========================================================================
    // SUMMARY & STRICT QUALITY GATE
    // =========================================================================
    console.log('\n====================================================');
    console.log('             VISUAL AUDIT RESULTS SUMMARY           ');
    console.log('====================================================');
    console.log(`Screenshots Captured : ${capturedCount} / 19`);
    console.log(`Console Errors       : ${consoleErrors.length}`);
    console.log(`Uncaught Page Errors : ${pageErrors.length}`);
    console.log(`HTTP 404 Responses   : ${http404s.length}`);
    console.log(`Broken Images        : ${brokenImages.length}`);
    console.log(`Directory            : ${screenshotsDir}`);
    console.log('====================================================\n');

    if (consoleErrors.length > 0) console.error('Console Errors:\n  ' + consoleErrors.join('\n  '));
    if (pageErrors.length > 0) console.error('Page Errors:\n  ' + pageErrors.join('\n  '));
    if (http404s.length > 0) console.error('HTTP 404s:\n  ' + http404s.join('\n  '));
    if (brokenImages.length > 0) console.error('Broken Images:\n  ' + brokenImages.join('\n  '));

    if (consoleErrors.length > 0 || pageErrors.length > 0 || http404s.length > 0 || brokenImages.length > 0) {
      exitCode = 1;
    }
  } catch (err) {
    console.error('\n✖ Visual audit failed with exception:', err);
    exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (previewServer) await previewServer.close().catch(() => {});
    process.exit(exitCode);
  }
}

runVisualAudit();
