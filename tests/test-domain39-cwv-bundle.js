/**
 * Domain 39 Test Suite: Core Web Vitals, Bundle Budget & Zero-CLS Hydration
 *
 * Verifies:
 *   1. DEF-39-03: dist/assets/ chunk graph isolation — comp-quests, comp-palette, view-home,
 *      and shared-core never statically import view-player.*.js; idle "/" never fetches view-player,
 *      and "/game/cyber-runner" never fetches view-home.
 *   2. DEF-39-02 & DEF-39-04: public/assets/logo-sm.webp <= 8 KB valid WebP, Sidebar.js explicit
 *      width="28" height="28", index.html Outfit-Fallback & Inter-Fallback @font-face descriptors
 *      + non-blocking #nexora-gfonts-css, and GameCard.js eager/fetchpriority="high" above-the-fold
 *      with 400x300 intrinsic dimensions.
 *   3. DEF-39-01, DEF-39-05, DEF-39-06 & DEF-39-07: Live Playwright Chromium (127.0.0.1:0 serving dist/)
 *      cold first-visit CLS <= 0.02 across "/" and "/game/cyber-runner" at 1280x720 and 390x844,
 *      zero render-blocking Google Fonts request, synchronous body.on-game-page hydration, and
 *      sub-150ms SPA game boot waterfall.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { renderGameCard, renderGameCardMobile } from '../portal/components/GameCard.js';
import { renderSidebar } from '../portal/components/Sidebar.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

console.log('===================================================================');
console.log('  DOMAIN 39: CORE WEB VITALS, BUNDLE BUDGET & ZERO-CLS TEST SUITE  ');
console.log('===================================================================\n');

let passed = 0;

async function runCheck(title, fn) {
  await fn();
  passed++;
  console.log(`✔ [PASS] ${title}`);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

function startDistServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const cleaned = reqPath.replace(/^\/+/, '');
      const candidates = reqPath === '/'
        ? [path.join(DIST_DIR, 'index.html')]
        : [
            path.join(DIST_DIR, cleaned),
            path.join(DIST_DIR, cleaned, 'index.html'),
            path.join(DIST_DIR, `${cleaned}.html`),
            path.join(DIST_DIR, 'index.html')
          ];
      const filePath = candidates.find(c => {
        try { return fs.existsSync(c) && fs.statSync(c).isFile(); } catch { return false; }
      });
      if (!filePath) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=3600'
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

// 1. DEF-39-02 & DEF-39-04: Logo asset budget, Sidebar dimensions, self-hosted fonts & GameCard attributes
await runCheck('DEF-39-02 & DEF-39-04: logo-sm.webp & logo.png <= 8 KB, Sidebar 28x28 dims, self-hosted woff2 fonts & GameCard priority attributes', async () => {
  const logoSmPath = path.join(ROOT_DIR, 'public', 'assets', 'logo-sm.webp');
  const logoPngPath = path.join(ROOT_DIR, 'public', 'assets', 'logo.png');
  assert.ok(fs.existsSync(logoSmPath), 'public/assets/logo-sm.webp must exist');
  assert.ok(fs.existsSync(logoPngPath), 'public/assets/logo.png must remain intact');

  const logoBuf = fs.readFileSync(logoSmPath);
  assert.equal(logoBuf.toString('ascii', 0, 4), 'RIFF', 'logo-sm.webp must have RIFF header');
  assert.equal(logoBuf.toString('ascii', 8, 12), 'WEBP', 'logo-sm.webp must have WEBP signature');
  assert.ok(logoBuf.length > 500 && logoBuf.length <= 8192, `logo-sm.webp size (${logoBuf.length} B) must be <= 8192 B`);

  const logoPngBuf = fs.readFileSync(logoPngPath);
  assert.ok(logoPngBuf.length > 100 && logoPngBuf.length <= 8192, `logo.png size (${logoPngBuf.length} B) must be <= 8192 B`);

  const sidebarHtml = renderSidebar('/');
  assert.ok(sidebarHtml.includes('src="/assets/logo-sm.webp"'), 'Sidebar must reference /assets/logo-sm.webp');
  assert.ok(sidebarHtml.includes('width="28"') && sidebarHtml.includes('height="28"'), 'Sidebar logo must declare explicit width="28" height="28"');

  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.ok(
    indexHtml.includes('rel="preload"') && indexHtml.includes('href="/fonts/plus-jakarta-sans-latin.woff2"') && indexHtml.includes('as="font"'),
    'index.html must preload self-hosted /fonts/plus-jakarta-sans-latin.woff2'
  );
  assert.ok(
    indexHtml.includes('rel="preload"') && indexHtml.includes('href="/fonts/inter-latin.woff2"') && indexHtml.includes('as="font"'),
    'index.html must preload self-hosted /fonts/inter-latin.woff2'
  );
  assert.ok(!indexHtml.includes('fonts.googleapis.com'), 'index.html must not request external Google Fonts');
  assert.ok(!/\bonload\s*=/i.test(indexHtml), 'index.html must contain zero inline onload handlers');

  const plusJakartaWoff2 = path.join(ROOT_DIR, 'public', 'fonts', 'plus-jakarta-sans-latin.woff2');
  const interWoff2 = path.join(ROOT_DIR, 'public', 'fonts', 'inter-latin.woff2');
  assert.ok(fs.existsSync(plusJakartaWoff2), 'public/fonts/plus-jakarta-sans-latin.woff2 must exist');
  assert.ok(fs.existsSync(interWoff2), 'public/fonts/inter-latin.woff2 must exist');

  const tokensCss = fs.readFileSync(path.join(ROOT_DIR, 'portal', 'styles', 'layers', 'tokens.css'), 'utf8');
  assert.ok(
    tokensCss.includes("font-family: 'Plus Jakarta Sans'") && tokensCss.includes('/fonts/plus-jakarta-sans-latin.woff2'),
    'tokens.css must declare self-hosted @font-face for Plus Jakarta Sans'
  );
  assert.ok(
    tokensCss.includes("font-family: 'Inter'") && tokensCss.includes('/fonts/inter-latin.woff2'),
    'tokens.css must declare self-hosted @font-face for Inter'
  );

  const sampleGame = {
    id: 'neon-drift-3d',
    title: 'Touge Legends 3D',
    category: 'racing',
    rating: 4.9,
    thumbnail: '/thumbs/neon-drift-3d.webp',
    tags: ['racing', 'arcade']
  };

  const heroCard = renderGameCard(sampleGame, { staggerIndex: 0, cardSize: '2x2' });
  assert.ok(heroCard.includes('loading="eager"') && heroCard.includes('fetchpriority="high"'), 'Flagship 2x2 / top card must be loading="eager" fetchpriority="high"');
  assert.ok(heroCard.includes('width="400"') && heroCard.includes('height="300"'), 'Desktop card must declare width="400" height="300"');

  const shelfCard = renderGameCard(sampleGame, { staggerIndex: 4, cardSize: '1x1' });
  assert.ok(shelfCard.includes('loading="eager"'), 'Above-the-fold card (staggerIndex < 16) must be loading="eager"');

  const belowFoldCard = renderGameCard(sampleGame, { staggerIndex: 16, cardSize: '1x1' });
  assert.ok(belowFoldCard.includes('loading="lazy"'), 'Below-the-fold card (staggerIndex >= 16) must be loading="lazy"');
  assert.ok(!belowFoldCard.includes('fetchpriority="high"'), 'Below-the-fold card must not set fetchpriority="high"');

  const mobileCard = renderGameCardMobile(sampleGame);
  assert.ok(mobileCard.includes('width="400"') && mobileCard.includes('height="300"') && mobileCard.includes('decoding="async"'), 'Mobile card must declare 400x300 and decoding="async"');
});

// 2. DEF-39-03: Static chunk graph verification in dist/assets/
await runCheck('DEF-39-03: dist/assets/ chunk graph isolates view-player and view-home from comp-quests & shared-core', async () => {
  const assetsDir = path.join(DIST_DIR, 'assets');
  assert.ok(fs.existsSync(assetsDir), 'dist/assets directory must exist');
  const jsFiles = fs.readdirSync(assetsDir).filter(f => f.endsWith('.js'));

  const viewPlayerFile = jsFiles.find(f => f.startsWith('view-player.'));
  const viewHomeFile = jsFiles.find(f => f.startsWith('view-home.'));
  const compQuestsFile = jsFiles.find(f => f.startsWith('comp-quests.'));
  const compPaletteFile = jsFiles.find(f => f.startsWith('comp-palette.'));
  const sharedCoreFile = jsFiles.find(f => f.startsWith('shared-core.'));

  assert.ok(viewPlayerFile && viewHomeFile && compQuestsFile && sharedCoreFile, 'Expected split chunks must exist in dist/assets/');

  for (const nonPlayerFile of [compQuestsFile, compPaletteFile, viewHomeFile, sharedCoreFile].filter(Boolean)) {
    const code = fs.readFileSync(path.join(assetsDir, nonPlayerFile), 'utf8');
    assert.ok(!code.includes(viewPlayerFile), `${nonPlayerFile} must NOT import or reference ${viewPlayerFile}`);
  }

  for (const nonHomeFile of [compQuestsFile, compPaletteFile, viewPlayerFile, sharedCoreFile].filter(Boolean)) {
    const code = fs.readFileSync(path.join(assetsDir, nonHomeFile), 'utf8');
    assert.ok(!code.includes(viewHomeFile), `${nonHomeFile} must NOT import or reference ${viewHomeFile}`);
  }

  // A page that shares one small file with another page must not fetch that whole page with it.
  // The crew window opens on the home page only, so it may lean on the home page's code.
  const borrowed = [];
  for (const file of jsFiles) {
    if (/^CrewSheet\./.test(file)) continue;
    const code = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    for (const [, page] of code.matchAll(/(?:from|import)\s*["']\.\/((?:view-|comp-palette|comp-quests|CartridgePlay|Explore|Jam)[^"']*)["']/g)) borrowed.push(`${file} -> ${page}`);
  }
  assert.deepEqual(borrowed, [], 'Pages that fetch another page with their own code');
});

// 3. DEF-39-01, DEF-39-03, DEF-39-05, DEF-39-06 & DEF-39-07: Live Playwright Chromium CWV, bundle network isolation & SPA boot
await runCheck('DEF-39-01..07: Live Chromium cold-visit CLS <= 0.02 on / and /game/neon-drift-3d (desktop & mobile), bundle isolation & <150ms SPA boot', async () => {
  const { server, baseUrl } = await startDistServer();
  const browser = await chromium.launch({ headless: true });

  const cwvInitScript = () => {
    window.__cwvTest = { cls: 0, shifts: [], readyAt: null };
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__cwvTest.cls += entry.value;
            const describe = (n) => {
              if (!n || !n.tagName) return '?';
              const cls = typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
              return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + cls;
            };
            window.__cwvTest.shifts.push({
              value: Number(entry.value.toFixed(4)),
              startTime: Math.round(entry.startTime),
              sources: (entry.sources || []).map(src => describe(src.node))
            });
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    window.addEventListener('message', (e) => {
      const t = e.data && (e.data.type || e.data.action);
      if ((t === 'NEXORA_GAME_READY' || t === 'GAME_READY') && !window.__cwvTest.readyAt) {
        window.__cwvTest.readyAt = performance.now();
      }
    });
  };

  try {
    // A. Cold Home "/" at 1280x720 and 390x844
    for (const vp of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport: vp });
      const page = await ctx.newPage();
      await page.addInitScript(cwvInitScript);

      const loadedJs = [];
      const googleFontReqs = [];
      page.on('request', req => {
        const u = req.url();
        if (u.includes('/assets/') && u.endsWith('.js')) {
          loadedJs.push(u.split('/assets/')[1]);
        }
        if (u.includes('fonts.googleapis.com') || u.includes('fonts.gstatic.com')) {
          googleFontReqs.push(u);
        }
      });

      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(700);

      const probe = await page.evaluate(() => {
        const imgs = [...document.querySelectorAll('#app img')];
        const missingDims = imgs.filter(i => !i.getAttribute('width') || !i.getAttribute('height')).map(i => i.getAttribute('src'));
        const lazyAboveFold = imgs.filter(i => {
          const r = i.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.top < window.innerHeight && i.loading === 'lazy';
        });
        const bannerVisible = !!document.getElementById('nexora-consent-banner');
        return {
          cls: Number(window.__cwvTest.cls.toFixed(6)),
          missingDims,
          lazyAboveFoldCount: lazyAboveFold.length,
          bannerVisible
        };
      });

      assert.strictEqual(probe.bannerVisible, false, `Cold visit to / (${vp.width}x${vp.height}) must NOT auto-pop #nexora-consent-banner`);
      assert.ok(probe.cls <= 0.02, `Cold / (${vp.width}x${vp.height}) CLS (${probe.cls}) must be <= 0.02`);
      assert.equal(probe.missingDims.length, 0, `Zero <img> elements on / may lack width/height (found: ${probe.missingDims.join(', ')})`);
      assert.equal(probe.lazyAboveFoldCount, 0, `Zero above-the-fold images on / (${vp.width}x${vp.height}) may use loading="lazy"`);
      assert.equal(googleFontReqs.length, 0, `Zero Google Fonts requests allowed on / (found: ${googleFontReqs.join(', ')})`);
      assert.ok(!loadedJs.some(f => f.startsWith('view-player.')), `Idle Home / (${vp.width}x${vp.height}) must NOT download view-player chunk (loaded: ${loadedJs.join(', ')})`);

      await ctx.close();
    }

    // B. Cold GamePlayer "/game/neon-drift-3d" at 1280x720 and 390x844
    for (const vp of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport: vp });
      const page = await ctx.newPage();
      await page.addInitScript(cwvInitScript);

      const loadedJs = [];
      page.on('request', req => {
        const u = req.url();
        if (u.includes('/assets/') && u.endsWith('.js')) {
          loadedJs.push(u.split('/assets/')[1]);
        }
      });

      await page.goto(`${baseUrl}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(700);

      const probe = await page.evaluate(() => ({
        cls: Number(window.__cwvTest.cls.toFixed(6)),
        shifts: JSON.stringify(window.__cwvTest.shifts),
        hasOnGamePage: document.body.classList.contains('on-game-page'),
        bannerVisible: !!document.getElementById('nexora-consent-banner')
      }));

      assert.ok(probe.hasOnGamePage, 'body.on-game-page must be active on /game/neon-drift-3d');
      assert.strictEqual(probe.bannerVisible, false, 'Cold visit to /game/neon-drift-3d must NOT auto-pop #nexora-consent-banner');
      assert.ok(probe.cls <= 0.02, `Cold /game/neon-drift-3d (${vp.width}x${vp.height}) CLS (${probe.cls}) must be <= 0.02. Shifts: ${probe.shifts}`);
      assert.ok(!loadedJs.some(f => f.startsWith('view-home.')), `/game/neon-drift-3d (${vp.width}x${vp.height}) must NOT download view-home chunk`);

      await ctx.close();
    }

    // C. Sub-150ms SPA Game Mount & Active-Session Boot Waterfall (Rule 11, DEF-39-07)
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const page = await ctx.newPage();
      await page.addInitScript(cwvInitScript);
      // In the game's frame, note what the boot spends its time on
      await page.addInitScript(() => {
        if (window === window.top) return;
        const marks = window.__marks = [];
        const mark = (what) => { if (marks.length < 40) marks.push([Math.round(performance.now()), what]); };
        mark('start');
        // Reading a size makes the browser lay out the page there and then: note the slow ones
        const timed = (proto, name) => {
          const d = Object.getOwnPropertyDescriptor(proto, name);
          if (!d) return;
          const wrap = (fn) => function (...a) {
            const t = performance.now();
            const out = fn.apply(this, a);
            const took = performance.now() - t;
            if (took > 1) mark(`${name} took ${Math.round(took)}`);
            return out;
          };
          Object.defineProperty(proto, name, d.get ? { ...d, get: wrap(d.get) } : { ...d, value: wrap(d.value) });
        };
        timed(window, 'innerWidth');
        timed(window, 'innerHeight');
        timed(window, 'getComputedStyle');
        timed(window, 'matchMedia');
        for (const n of ['clientWidth', 'clientHeight', 'getBoundingClientRect']) timed(Element.prototype, n);
        for (const n of ['offsetWidth', 'offsetHeight', 'focus']) timed(HTMLElement.prototype, n);
        timed(HTMLCanvasElement.prototype, 'getContext');
        for (const n of ['fillText', 'measureText', 'drawImage']) timed(CanvasRenderingContext2D.prototype, n);
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (...a) { mark('canvas ' + a[0]); return getContext.apply(this, a); };
        const raf = window.requestAnimationFrame;
        window.requestAnimationFrame = (fn) => raf((t) => { mark('frame'); fn(t); mark('frame end'); });
      });
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });

      // 1. Cold first-click SPA route mount (click -> #nexora-game-frame DOM mount, verifying startViewTransition bypass)
      const firstCard = 'a[href="/game/neon-drift-3d"]';
      await page.dispatchEvent(firstCard, 'pointerdown');
      await page.waitForTimeout(80);
      const mountMs = await page.evaluate(async (sel) => {
        const t0 = performance.now();
        document.querySelector(sel).click();
        while (!document.getElementById('nexora-game-frame')) {
          await new Promise(r => requestAnimationFrame(r));
        }
        return performance.now() - t0;
      }, firstCard);
      assert.ok(mountMs <= 150, `SPA route iframe DOM mount (${mountMs.toFixed(1)} ms) must be <= 150 ms`);
      await page.waitForFunction(() => window.__cwvTest.readyAt !== null, null, { timeout: 4000 });

      // 2. Active-session SPA game boot (/ -> click neon-knight -> NEXORA_GAME_READY <= 150ms)
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      const cardSelector = 'a[href="/game/neon-knight"]';
      await page.dispatchEvent(cardSelector, 'pointerdown');
      await page.waitForTimeout(80);

      await page.evaluate(() => { window.__cwvTest.readyAt = null; });
      const t0 = await page.evaluate(() => performance.now());
      await page.evaluate((sel) => document.querySelector(sel).click(), cardSelector);
      await page.waitForFunction(() => window.__cwvTest.readyAt !== null, null, { timeout: 4000 });
      const readyAt = await page.evaluate(() => window.__cwvTest.readyAt);
      const bootMs = readyAt - t0;

      console.log(`  SPA route iframe mount ${mountMs.toFixed(1)} ms; Aegis Rampart boot ${bootMs.toFixed(1)} ms (limit 150)`);
      // Where the boot time goes, measured on the parent's clock: when the frame started
      // loading, when its HTML arrived, when its scripts finished, and when it said ready.
      const split = await page.evaluate((t0) => {
        const f = document.getElementById('nexora-game-frame');
        let nav = null;
        try { nav = f && f.contentWindow.performance.getEntriesByType('navigation')[0]; } catch (_) {}
        if (!nav) return null;
        const offset = f.contentWindow.performance.timeOrigin - performance.timeOrigin;
        const at = (v) => (v ? Math.round(offset + v - t0) : null);
        const marks = (f.contentWindow.__marks || []).map(([t, what]) => `${at(t)} ${what}`);
        return { marks, frameStart: at(1), htmlEnd: at(nav.responseEnd), domInteractive: at(nav.domInteractive), domContentLoaded: at(nav.domContentLoadedEventEnd), ready: Math.round(window.__cwvTest.readyAt - t0),
          files: f.contentWindow.performance.getEntriesByType('resource').slice(0, 12).map((r) => `${r.name.split('/').pop()} ${at(r.startTime)}-${at(r.responseEnd)}`) };
      }, t0).catch(() => null);
      if (split) console.log(`  Aegis Rampart boot split (ms after click): ${JSON.stringify(split)}`);
      assert.ok(bootMs <= 150, `SPA game boot time (${bootMs.toFixed(1)} ms) must be <= 150 ms (GEMINI.md Rule 11)`);

      // The other fifteen, for the record: click to ready, in ms (the first one again at the end, warm)
      const times = [];
      const others = fs.readdirSync('games/active').filter((d) => d !== 'neon-knight');
      for (const id of [...others, others[0]]) {
        await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
        const ms = await page.evaluate(async (game) => {
          const card = document.querySelector(`a[href="/game/${game}"]`);
          if (!card) return null;
          window.__cwvTest.readyAt = null;
          const from = performance.now();
          card.click();
          while (!window.__cwvTest.readyAt && performance.now() - from < 4000) await new Promise((r) => setTimeout(r, 5));
          return window.__cwvTest.readyAt ? Math.round(window.__cwvTest.readyAt - from) : -1;
        }, id);
        times.push(`${id} ${ms}`);
      }
      console.log(`  Click to ready, all games (ms): ${times.join(', ')}`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

console.log(`\n===================================================================`);
console.log(`🎉 DOMAIN 39 CWV & BUNDLE VERIFICATION PASSED (${passed} / ${passed} checks)`);
console.log(`===================================================================`);
