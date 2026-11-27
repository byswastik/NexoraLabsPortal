/**
 * Automated Verification Suite for Domain 37:
 * Rapid SPA Switching, Portrait Scroll-Lock Prevention, Mobile HUD Fit & Game Lifecycle Cleanup
 */

import assert from 'node:assert';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../package.json', import.meta.url));
const { chromium } = require('playwright');

const ROOT = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        if (path.extname(urlPath)) { res.writeHead(404); res.end('Not Found'); return; }
        filePath = path.join(ROOT, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function run() {
  console.log('--- RUNNING DOMAIN 37 ENDURANCE & ROUTER VERIFICATION SUITE ---');
  const { server, baseUrl } = await startServer();
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader'] });

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await context.addInitScript(() => {
      if (window.__d37Test) return;
      const intervals = new Set();
      let audioCreated = 0;
      let audioClosed = 0;
      window.__d37Test = { intervals, get audioCreated() { return audioCreated; }, get audioClosed() { return audioClosed; } };
      const origSI = window.setInterval.bind(window);
      const origCI = window.clearInterval.bind(window);
      window.setInterval = (...a) => { const id = origSI(...a); intervals.add(id); return id; };
      window.clearInterval = (id) => { intervals.delete(id); return origCI(id); };
      const OrigAC = window.AudioContext || window.webkitAudioContext;
      if (OrigAC) {
        class InstrumentedAC extends OrigAC {
          constructor(...a) { super(...a); audioCreated++; }
          close() { audioClosed++; return super.close(); }
        }
        if (window.AudioContext) window.AudioContext = InstrumentedAC;
        if (window.webkitAudioContext) window.webkitAudioContext = InstrumentedAC;
      }
    });

    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', err => pageErrors.push(err.message));

    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#app .portal-container', { timeout: 8000 });
    await new Promise(r => setTimeout(r, 250));

    // 1. DEF-37-01: Rapid 220ms SPA game-to-game switching (0 Transition was skipped pageerrors)
    const switchList = ['cosmic-swarm', 'neon-drift-3d', 'neon-drops', 'drive-protocol', 'cyber-city-builder', 'hex-stack', 'laser-path', 'word-block'];
    for (const id of switchList) {
      await page.evaluate((gid) => {
        const a = document.createElement('a');
        a.setAttribute('data-link', '');
        a.href = `/game/${gid}`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, id);
      await new Promise(r => setTimeout(r, 220));
    }
    await new Promise(r => setTimeout(r, 900));
    const switchState = await page.evaluate(() => ({
      path: window.location.pathname,
      iframes: document.querySelectorAll('iframe').length,
      gameFrames: document.querySelectorAll('#nexora-game-frame').length,
    }));
    assert.strictEqual(pageErrors.length, 0, `Expected 0 pageerrors on rapid SPA switch, got: ${JSON.stringify(pageErrors)}`);
    assert.strictEqual(switchState.path, '/game/word-block');
    assert.strictEqual(switchState.iframes, 1);
    assert.strictEqual(switchState.gameFrames, 1);
    console.log('✔ [PASS] DEF-37-01: Rapid 8-game 220ms SPA switch produced 0 pageerrors and 1 iframe');

    // 2. DEF-37-02: Portrait games stay at scrollTop === 0 and NextGameDrawer dismisses on canvas tap
    for (const id of ['neon-drops', 'water-sort']) {
      await page.evaluate((gid) => {
        const a = document.createElement('a');
        a.setAttribute('data-link', '');
        a.href = `/game/${gid}`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, id);
      await new Promise(r => setTimeout(r, 500));
      const frameEl = await page.waitForSelector('#nexora-game-frame', { timeout: 6000 });
      const frame = await frameEl.contentFrame();
      await frame.waitForFunction(() => document.querySelector('canvas')?.width > 0);
      const navMetrics = await page.evaluate(() => ({
        vpScroll: document.querySelector('.main-viewport')?.scrollTop || 0,
        frameRect: document.getElementById('nexora-game-frame')?.getBoundingClientRect().toJSON(),
      }));
      assert.strictEqual(navMetrics.vpScroll, 0, `${id} viewport jumped to scrollTop=${navMetrics.vpScroll}`);
      assert.ok(navMetrics.frameRect && navMetrics.frameRect.top >= 0, `${id} frame clipped above fold: top=${navMetrics.frameRect?.top}`);

      await frame.evaluate(() => window.NexoraSDK?.gameOver(500));
      await new Promise(r => setTimeout(r, 350));
      const drawerOpen = await page.evaluate(() => Boolean(document.getElementById('nexora-next-game-drawer')?.classList.contains('slide-in')));
      assert.strictEqual(drawerOpen, true, `${id} NextGameDrawer did not appear`);

      await page.mouse.click(navMetrics.frameRect.left + navMetrics.frameRect.width / 2, navMetrics.frameRect.top + 80);
      await page.waitForFunction(() => !document.getElementById('nexora-next-game-drawer'), { timeout: 2000 });
      const drawerStillOpen = await page.evaluate(() => Boolean(document.getElementById('nexora-next-game-drawer')));
      assert.strictEqual(drawerStillOpen, false, `${id} NextGameDrawer did not dismiss on canvas tap`);
    }
    console.log('✔ [PASS] DEF-37-02: Portrait games stay anchored at scrollTop=0 & NextGameDrawer dismisses cleanly');

    // 3. DEF-37-03: Mobile 390x844 (356px iframe) zero HUD overflow across all 5 fixed games
    await page.setViewportSize({ width: 390, height: 844 });
    for (const id of ['draw-to-smash', 'dual-circuit', 'cyber-drift', 'cyber-city-builder', 'laser-path']) {
      await page.evaluate((gid) => {
        const a = document.createElement('a');
        a.setAttribute('data-link', '');
        a.href = `/game/${gid}`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, id);
      await new Promise(r => setTimeout(r, 500));
      const frame = await (await page.waitForSelector('#nexora-game-frame', { timeout: 6000 })).contentFrame();
      await frame.waitForFunction(() => document.querySelector('canvas')?.width > 0);
      const mobAudit = await frame.evaluate(() => {
        const winW = window.innerWidth;
        const scrollW = document.documentElement.scrollWidth;
        const overflow = [...document.querySelectorAll('*')]
          .filter(el => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.right > winW + 2;
          })
          .map(el => `${el.tagName}#${el.id}.${el.className}(${Math.round(el.getBoundingClientRect().right)}>${winW})`);
        return { winW, scrollW, overflow };
      });
      assert.ok(mobAudit.scrollW <= mobAudit.winW + 2, `${id} mobile scrollW ${mobAudit.scrollW} > ${mobAudit.winW}`);
      assert.strictEqual(mobAudit.overflow.length, 0, `${id} mobile overflowing elements: ${JSON.stringify(mobAudit.overflow)}`);
    }
    console.log('✔ [PASS] DEF-37-03: All 5 fixed games fit cleanly inside 356px mobile iframe with 0 overflow');

    // 4. DEF-37-06: quantum-flapper GameOver clears bgMusicInterval & destroy closes AudioContext
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`${baseUrl}/games/active/quantum-flapper/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('canvas')?.width > 0);
    await page.click('#startBtn');
    await new Promise(r => setTimeout(r, 200));
    const qPlayInts = await page.evaluate(() => window.__d37Test.intervals.size);
    assert.strictEqual(qPlayInts, 1, 'quantum-flapper should have 1 BGM interval during active play');
    await page.evaluate(() => gameOver('TEST'));
    await new Promise(r => setTimeout(r, 150));
    const qGoInts = await page.evaluate(() => window.__d37Test.intervals.size);
    assert.strictEqual(qGoInts, 0, 'quantum-flapper must clear bgMusicInterval on gameOver');
    await page.click('#restartBtn');
    await new Promise(r => setTimeout(r, 150));
    assert.strictEqual(await page.evaluate(() => window.__d37Test.intervals.size), 1);
    await page.evaluate(() => window.postMessage({ type: 'NEXORA_DESTROY_GAME' }, '*'));
    await new Promise(r => setTimeout(r, 150));
    const qDestroy = await page.evaluate(() => ({
      ints: window.__d37Test.intervals.size,
      created: window.__d37Test.audioCreated,
      closed: window.__d37Test.audioClosed,
    }));
    assert.strictEqual(qDestroy.ints, 0);
    assert.strictEqual(qDestroy.closed, qDestroy.created);
    console.log('✔ [PASS] DEF-37-06: quantum-flapper clears bgMusicInterval on GameOver & closes AudioContext on destroy');

    // 5. DSP structural invariants across the 6 edited games
    for (const id of ['draw-to-smash', 'dual-circuit', 'cyber-drift', 'cyber-city-builder', 'laser-path', 'quantum-flapper']) {
      const src = fs.readFileSync(path.join(ROOT, 'games', 'active', id, 'index.html'), 'utf8');
      assert.ok(/createDynamicsCompressor\s*\(/.test(src), `${id} missing createDynamicsCompressor()`);
      assert.ok(/\.onended\s*=/.test(src), `${id} missing .onended AudioNode cleanup`);
      assert.ok(!/\.gain\.setValueAtTime\s*\(\s*0\s*,/.test(src), `${id} still contains abrupt gain.setValueAtTime(0, ...)`);
    }
    console.log('✔ [PASS] CRITIQUE_34 DSP: DynamicsCompressorNode, onended cleanup & zero abrupt gain=0 verified across 6 owned games');

    // 6. P1-06: Real Chromium touch context Back-button navigation exits GamePlayer on first goBack()
    const touchCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true
    });
    const touchErrors = [];
    const touchPage = await touchCtx.newPage();
    touchPage.on('pageerror', err => touchErrors.push(err.message));
    try {
      await touchPage.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
      await touchPage.waitForSelector('#app .portal-container', { timeout: 8000 });
      await touchPage.evaluate(() => {
        const a = document.createElement('a');
        a.setAttribute('data-link', '');
        a.href = '/game/cyber-runner';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
      await touchPage.waitForSelector('#nexora-game-frame', { timeout: 8000 });
      const touchFrame = await (await touchPage.$('#nexora-game-frame')).contentFrame();
      await touchFrame.waitForFunction(() => document.querySelector('canvas')?.width > 0, { timeout: 8000 });
      await touchPage.goBack({ waitUntil: 'domcontentloaded' });
      await touchPage.waitForFunction(() => window.location.pathname === '/' && !document.getElementById('nexora-game-frame'), { timeout: 5000 });
      const afterBack = await touchPage.evaluate(() => ({
        path: window.location.pathname,
        iframes: document.querySelectorAll('#nexora-game-frame').length
      }));
      assert.strictEqual(afterBack.path, '/', `Expected first Back press on touch device to return to "/", got ${afterBack.path}`);
      assert.strictEqual(afterBack.iframes, 0, 'Expected GamePlayer iframe to unmount on Back navigation');
      assert.strictEqual(touchErrors.length, 0, `Unexpected touch navigation pageErrors: ${JSON.stringify(touchErrors)}`);
      console.log('✔ [PASS] P1-06: Touch device page.goBack() exits GamePlayer cleanly on the first Back press');
    } finally {
      await touchCtx.close();
    }

    assert.strictEqual(pageErrors.length, 0, `Unexpected pageErrors: ${JSON.stringify(pageErrors)}`);
    console.log('\n--- ALL DOMAIN 37 VERIFICATION CHECKS PASSED ---');
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
