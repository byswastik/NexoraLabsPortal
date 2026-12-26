/**
 * Domain 36 Verification Suite: Localized SEO, Hreflang Matrix, RTL Wordmark,
 * CSP Cleanliness & Service Worker Offline Navigation Fallback.
 *
 * Strictly verifies real project files, built dist/ artifacts, and live VM / DOM execution
 * (zero tautologies or inline self-testing mocks, GEMINI.md Rule 2).
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { i18n, SUPPORTED_LOCALES } from '../portal/utils/i18n.js';
import { renderHeader } from '../portal/components/Header.js';
import { renderSidebar } from '../portal/components/Sidebar.js';
import { renderMobileNav } from '../portal/components/MobileNav.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

let passed = 0;
async function runCheck(name, fn) {
  await fn();
  passed++;
  console.log(`✔ [PASS] ${name}`);
}

console.log('===============================================================');
console.log('  DOMAIN 36: LOCALIZED SEO, CSP, RTL & SW OFFLINE SUITE         ');
console.log('===============================================================\n');

// ── 1. CSP Cleanliness in index.html and public/_headers ──────────────────────
await runCheck('DEF-36-03: index.html has zero inline event handlers and public/_headers covers /tag/* and all 7 locales', () => {
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const early = [...indexHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.strictEqual(early.length, 1, 'index.html has one inline script, which sets the light look early');
  const allowed = `script-src 'self' 'sha256-${crypto.createHash('sha256').update(early[0]).digest('base64')}';`;
  for (const file of ['public/_headers', 'shared/page-shell.js', 'functions/c/[[id]].js']) {
    const rules = fs.readFileSync(path.join(rootDir, file), 'utf8');
    assert(rules.includes(allowed) && !rules.includes("script-src 'self';"), `${file} does not allow the inline script of index.html`);
  }
  assert(!/\s(?:onload|onclick|onerror)=/i.test(indexHtml), 'index.html must not contain inline event handlers blocked by script-src self');

  const headers = fs.readFileSync(path.join(rootDir, 'public', '_headers'), 'utf8');
  assert(/\/tag\/\*\s+[\s\S]*?Content-Security-Policy:/m.test(headers), 'public/_headers must include CSP for /tag/*');
  for (const loc of ['es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi']) {
    assert(headers.includes(`\n/${loc}\n`) || headers.includes(`\n/${loc}\r\n`), `public/_headers must include /${loc} route`);
    assert(headers.includes(`\n/${loc}/*\n`) || headers.includes(`\n/${loc}/*\r\n`), `public/_headers must include /${loc}/* route`);
  }
});

// ── 2. Header, Sidebar & MobileNav i18n + RTL Brand Wordmark Isolation ────────
await runCheck('DEF-36-02: Header.js, Sidebar.js and MobileNav.js render Arabic translations and isolate brand wordmark dir="ltr"', () => {
  const prev = i18n.getLocale();
  try {
    i18n.setLocale('ar');
    const headerHtml = renderHeader('', '/');
    assert(headerHtml.includes('class="brand-logo-link" dir="ltr"'), 'Header brand wordmark must isolate dir="ltr" in RTL');
    assert(headerHtml.includes('الرئيسية'), 'Header must render localized Arabic Home label');
    assert(headerHtml.includes('أضف لعبة'), 'Header must render the localized Arabic Add a game label');
    assert(!headerHtml.includes('>Home<'), 'Arabic header must not render untranslated English Home');

    const sidebarHtml = renderSidebar('/');
    assert(sidebarHtml.includes('dir="ltr"'), 'Sidebar brand wordmark must isolate dir="ltr" to prevent PLAY NEXORA reversal');
    assert(sidebarHtml.includes('الرئيسية'), 'Sidebar must render localized Arabic Home label');
    assert(sidebarHtml.includes('التصنيفات'), 'Sidebar must render localized Arabic Categories header');
    assert(!sidebarHtml.includes('>Home<'), 'Arabic sidebar must not render untranslated English Home');

    const mobileHtml = renderMobileNav('/');
    assert(mobileHtml.includes('الرئيسية'), 'MobileNav must render localized Arabic Home label');
    assert(mobileHtml.includes('لاعبان'), 'MobileNav must render localized Arabic 2-Player label');
    assert(mobileHtml.includes('اليومي'), 'MobileNav must render localized Arabic Daily label');
    assert(mobileHtml.includes('أضف لعبة'), 'MobileNav must render localized Arabic Add game label');
    assert(!mobileHtml.includes('>Shuffle<'), 'Arabic MobileNav must not render untranslated English Shuffle');
  } finally {
    i18n.setLocale(prev);
  }
});

// ── 3. Service Worker Uncached Offline Route Fallback & SHELL_VERSION Hash ────
await runCheck('DEF-36-04: single sw.js falls back /game/<slug> to cached "/" while uncached /ar/* serves /offline.html', async () => {
  assert.strictEqual(fs.existsSync(path.join(rootDir, 'public', 'sw.js')), false, 'Duplicate public/sw.js must be deleted');
  assert.strictEqual(fs.existsSync(path.join(rootDir, 'public', 'manifest.json')), false, 'Duplicate public/manifest.json must be deleted');

  for (const rel of ['sw.js']) {
    const code = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    const listeners = {};
    const cacheBuckets = new Map();

    class MockResp {
      constructor(body, init = {}) {
        this._body = body;
        this.status = init.status || 200;
        this.headers = new Map(Object.entries(init.headers || {}));
      }
      clone() { return new MockResp(this._body, { status: this.status, headers: Object.fromEntries(this.headers) }); }
      async text() { return String(this._body); }
    }

    const getBucket = (name) => {
      if (!cacheBuckets.has(name)) {
        const m = new Map();
        cacheBuckets.set(name, {
          async put(req, res) { m.set(typeof req === 'string' ? req : req.url, res); },
          async match(req) {
            const u = typeof req === 'string' ? req : req.url;
            if (m.has(u)) return m.get(u).clone();
            try {
              const p = new URL(u, 'https://nexoraplay.com').pathname;
              if (m.has(p)) return m.get(p).clone();
            } catch (_) {}
            return undefined;
          },
          async addAll(urls) {
            for (const u of urls) m.set(u, new MockResp(`cached:${u}`, { status: 200 }));
          },
          async keys() { return [...m.keys()]; }
        });
      }
      return cacheBuckets.get(name);
    };

    const ctx = {
      self: null,
      URL,
      Request: class { constructor(u) { this.url = u; } },
      Response: MockResp,
      AbortController,
      caches: {
        open: async (n) => getBucket(n),
        keys: async () => [...cacheBuckets.keys()],
        delete: async (n) => cacheBuckets.delete(n),
        async match(req) {
          for (const name of cacheBuckets.keys()) {
            const hit = await getBucket(name).match(req);
            if (hit) return hit;
          }
          return undefined;
        }
      },
      fetch: async () => { throw new Error('Network offline'); },
      setTimeout,
      clearTimeout,
      console
    };
    ctx.self = ctx;
    ctx.self.location = { origin: 'https://nexoraplay.com' };
    ctx.self.addEventListener = (t, fn) => { listeners[t] = fn; };
    ctx.self.skipWaiting = async () => {};
    ctx.self.clients = { claim: async () => {} };
    ctx.self.registration = { navigationPreload: { enable: async () => {} } };

    vm.runInNewContext(code, ctx, { filename: rel });

    // Install precache (which caches BOTH '/' and '/offline.html')
    let installP;
    listeners.install({ waitUntil: (p) => { installP = p; } });
    await installP;

    // 1. Navigating offline to '/' returns cached '/'
    let rootRespP;
    listeners.fetch({
      request: {
        url: 'https://nexoraplay.com/',
        method: 'GET',
        mode: 'navigate',
        headers: { get: () => 'text/html' }
      },
      respondWith: (p) => { rootRespP = p; },
      waitUntil: () => {}
    });
    const rootResp = await rootRespP;
    assert.strictEqual(await rootResp.text(), 'cached:/', `${rel}: offline root "/" must serve cached "/"`);

    // 2. Navigating offline to canonical '/game/neon-drift-3d' falls back to cached '/' SPA shell BEFORE '/offline.html'
    let gameRespP;
    listeners.fetch({
      request: {
        url: 'https://nexoraplay.com/game/neon-drift-3d',
        method: 'GET',
        mode: 'navigate',
        headers: { get: () => 'text/html' }
      },
      respondWith: (p) => { gameRespP = p; },
      waitUntil: () => {}
    });
    const gameResp = await gameRespP;
    assert.strictEqual(await gameResp.text(), 'cached:/',
      `${rel}: offline navigation to /game/<slug> must fall back to cached "/" SPA shell before /offline.html`);

    // 3. Offline '/ar/game/neon-drift-3d' works via the saved game in GAMES_CACHE + '/' SPA fallback,
    //    whereas uncached '/ar/game/uncached-slug-xyz' (when /ar and game are uncached) MUST serve '/offline.html'
    await getBucket('nexora-games-v1').addAll(['/games/active/neon-drift-3d/index.html']); // saved by playing it
    let cachedLocaleGameP;
    listeners.fetch({
      request: {
        url: 'https://nexoraplay.com/ar/game/neon-drift-3d',
        method: 'GET',
        mode: 'navigate',
        headers: { get: () => 'text/html' }
      },
      respondWith: (p) => { cachedLocaleGameP = p; },
      waitUntil: () => {}
    });
    const cachedLocaleGameResp = await cachedLocaleGameP;
    assert.strictEqual(await cachedLocaleGameResp.text(), 'cached:/',
      `${rel}: offline navigation to a saved /ar/game/neon-drift-3d falls back to cached "/" SPA shell`);

    let uncachedRespP;
    listeners.fetch({
      request: {
        url: 'https://nexoraplay.com/ar/game/uncached-slug-xyz',
        method: 'GET',
        mode: 'navigate',
        headers: { get: () => 'text/html' }
      },
      respondWith: (p) => { uncachedRespP = p; },
      waitUntil: () => {}
    });
    const uncachedResp = await uncachedRespP;
    assert.strictEqual(await uncachedResp.text(), 'cached:/offline.html',
      `${rel}: offline navigation to uncached localized route must serve /offline.html, not English '/'`);
  }
});

// ── 4. Built dist/ Localized SSR HTML, JSON-LD, CSP & dist/sw.js Verification ─
await runCheck('DEF-36-01 / DEF-36-03 / DEF-36-04: dist/ non-EN routes, truthful SEO legal & clean dist/sw.js', () => {
  assert(fs.existsSync(distDir), 'dist/ directory must exist (run npm run build)');
  assert.strictEqual(fs.existsSync(path.join(distDir, 'games', 'templates')), false, 'dist/games/templates must NOT leak into production dist/');
  assert.strictEqual(fs.existsSync(path.join(distDir, 'manifest.json')), false, 'dist/manifest.json must not exist');
  assert.strictEqual(fs.existsSync(path.join(distDir, 'manifest.webmanifest')), true, 'dist/manifest.webmanifest must exist');
  assert(/template="https:\/\/[^"]+\/search\?q=\{searchTerms\}"/.test(fs.readFileSync(path.join(distDir, 'opensearch.xml'), 'utf8')), 'the address bar must be able to search the site');

  const distPrivacy = fs.readFileSync(path.join(distDir, 'privacy', 'index.html'), 'utf8');
  assert(distPrivacy.includes('nexoraplay.pages.dev'), 'dist/privacy/index.html must reference nexoraplay.pages.dev');
  assert(distPrivacy.includes('zero programmatic third-party ad networks'), 'dist/privacy/index.html must honestly state zero programmatic ad networks');
  assert(!/nexoraplay\.com|privacy@nexoraplay\.com|privacy-conscious ad networks/i.test(distPrivacy),
    'dist/privacy/index.html must contain zero stale domain/email/ad-network contradictions');

  const robotsTxt = fs.readFileSync(path.join(rootDir, 'public', 'robots.txt'), 'utf8');
  assert(!robotsTxt.includes('Allow: /portal/'), 'public/robots.txt must remove nonexistent Allow: /portal/');
  assert(robotsTxt.includes('Disallow: /c/') && robotsTxt.includes('Disallow: /cartridge/'),
    'public/robots.txt must disallow user-uploaded /c/ and /cartridge/ routes');

  const distSw = fs.readFileSync(path.join(distDir, 'sw.js'), 'utf8');
  assert(/const SHELL_VERSION = 'v2\.3\.0-[a-f0-9]{8}';/.test(distSw), 'dist/sw.js must stamp 8-char hex build hash into SHELL_VERSION (v2.3.0-xxxxxxxx)');

  const shellBlock = distSw.match(/const PRECACHE_SHELL = \[([\s\S]*?)\];/);
  assert(shellBlock, 'dist/sw.js must declare PRECACHE_SHELL');
  const shellUrls = [...shellBlock[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const u of shellUrls) {
    const rel = u === '/' ? 'index.html' : u.replace(/^\//, '');
    assert(fs.existsSync(path.join(distDir, rel)), `PRECACHE_SHELL asset missing from dist/: ${u}`);
  }

  for (const loc of Object.keys(SUPPORTED_LOCALES)) {
    if (loc === 'en') continue;
    const homeHtml = fs.readFileSync(path.join(distDir, loc, 'index.html'), 'utf8');
    const expDir = loc === 'ar' ? 'rtl' : 'ltr';
    assert(homeHtml.includes(`<html lang="${loc}" dir="${expDir}"`), `${loc}/index.html must declare lang="${loc}" dir="${expDir}"`);
    assert(!/\sonload="/i.test(homeHtml), `${loc}/index.html must not contain inline onload= handlers`);
    assert(!homeHtml.includes('>Dashboard<'), `${loc}/index.html must not ship untranslated English Dashboard in sidebar`);

    const titleM = homeHtml.match(/<title>(.*?)<\/title>/i);
    assert(titleM && !titleM[1].includes('Play Free HTML5 Games Online'), `${loc}/index.html <title> must be localized`);

    const gameHtml = fs.readFileSync(path.join(distDir, loc, 'game', 'neon-drift-3d', 'index.html'), 'utf8');
    assert(!/\sonload="/i.test(gameHtml), `${loc}/game/neon-drift-3d/index.html must not contain inline onload=`);
    assert(!gameHtml.includes('Frequently Asked Questions'), `${loc}/game/neon-drift-3d/index.html FAQ heading must be localized`);

    const ldMatch = gameHtml.match(/<script type="application\/ld\+json" id="seo-schema-dynamic">([\s\S]*?)<\/script>/);
    assert(ldMatch, `${loc}/game/neon-drift-3d must embed #seo-schema-dynamic`);
    const parsed = JSON.parse(ldMatch[1]);
    const faqNode = parsed['@graph'].find(n => n['@type'] === 'FAQPage');
    assert(faqNode && faqNode.inLanguage === loc, `${loc} FAQPage schema inLanguage must equal ${loc}`);
    assert(!faqNode.mainEntity[0].name.startsWith('How do you play'), `${loc} FAQPage question 1 must be localized`);
  }
});

// ── 5. A translated page leads to translated pages, and every one of them is there ─
await runCheck('Translated pages link to translated pages that exist, and the small games have pages of their own', () => {
  const lines = (file) => fs.readFileSync(path.join(distDir, file), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const answered = [...lines('_redirects').map((l) => l.split(/\s+/)[0]), ...JSON.parse(fs.readFileSync(path.join(distDir, '_routes.json'), 'utf8')).include];
  const isThere = (to) => fs.existsSync(path.join(distDir, `${to}.html`)) || fs.existsSync(path.join(distDir, to, 'index.html'))
    || answered.some((rule) => (rule.endsWith('*') ? to.startsWith(rule.slice(0, -1)) : rule === to));
  for (const loc of Object.keys(SUPPORTED_LOCALES)) {
    const base = loc === 'en' ? '' : `/${loc}`;
    for (const page of ['', '/mini', '/mini/pairs', '/category/puzzle', '/night', '/word', '/builds', '/privacy', '/app-shell']) {
      const html = fs.readFileSync(path.join(distDir, base, page, 'index.html'), 'utf8');
      const links = [...html.matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => /\sdata-link[\s>=]/.test(tag)).map((tag) => tag.match(/\shref="([^"]*)"/)?.[1]).filter(Boolean);
      assert(links.length > 5, `${base}${page} has ${links.length} links`);
      for (const link of links) {
        const to = link.split(/[?#]/)[0];
        assert(loc === 'en' || to === base || to.startsWith(`${base}/`), `${base}${page} leads out of its language: ${link}`);
        assert(to === '/' || isThere(to), `${base}${page} leads to ${link}, which is not there`);
      }
    }
    assert(/class="glass-panel small-about"/.test(fs.readFileSync(path.join(distDir, base, 'mini/pairs.html'), 'utf8')), `${base}/mini/pairs says nothing about the game`);
  }
});

console.log('\n===============================================================');
console.log(`🎉 DOMAIN 36 VERIFICATION PASSED (${passed} / ${passed} checks)`);
console.log('===============================================================');
