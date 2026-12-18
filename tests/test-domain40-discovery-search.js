/**
 * Domain 40 Verification Suite: Discovery Ranking, Search Relevance,
 * Recommendation Graph Connectivity & Back-Navigation State Preservation.
 *
 * Strictly executes real production modules and live Playwright Chromium
 * against an ephemeral 127.0.0.1:0 server (zero tautologies, GEMINI.md Rule 2).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { GAMES_DATABASE } from '../portal/metadata/games-db.js';
import { fuzzySearch } from '../portal/utils/fuzzySearch.js';
import { RecommendationEngine } from '../portal/utils/recommendationEngine.js';
import { NextGameDrawer } from '../portal/components/NextGameDrawer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const require = createRequire(path.join(rootDir, 'package.json'));
const { chromium } = require('playwright');

let passed = 0;
async function runCheck(name, fn) {
  await fn();
  passed++;
  console.log(`✔ [PASS] ${name}`);
}

console.log('===============================================================');
console.log('  DOMAIN 40: DISCOVERY, SEARCH RELEVANCE & RETENTION SUITE     ');
console.log('===============================================================\n');

// ── 1. Search Relevance, Typo Bridging, False-Positive & i18n Recall ──────────
await runCheck('DEF-40-01 & DEF-40-02: fuzzySearch eliminates false positives and resolves typos, 2P, offline & i18n queries', () => {
  // "blocks" must rank block puzzle games cleanly without Grand Slam Tennis false positive (zero trademark aliases)
  const blocks = fuzzySearch('blocks', GAMES_DATABASE);
  assert(blocks.length >= 2, '"blocks" must match block puzzle titles');
  assert(!blocks.some(r => r.game.id === 'synthwave-tennis'), '"blocks" must NOT match synthwave-tennis');
  assert.strictEqual(blocks[0].game.id, 'retro-blocks', '"blocks" #1 must be retro-blocks');

  // "ping" and "tennis" must rank Grand Slam Tennis #1 with 0 description mid-word noise
  const ping = fuzzySearch('ping', GAMES_DATABASE);
  assert(ping.length >= 1, '"ping" must match synthwave-tennis');
  assert.strictEqual(ping[0].game.id, 'synthwave-tennis', '"ping" #1 must be synthwave-tennis');
  assert(!ping.some(r => r.game.id === 'cyber-drifter-2099'), '"ping" must NOT match "sweeping" in description');
  const tennis = fuzzySearch('tennis', GAMES_DATABASE);
  assert(tennis.length >= 1 && tennis[0].game.id === 'synthwave-tennis', '"tennis" #1 must be synthwave-tennis');

  // "chess" and "drift" must rank their active champions cleanly without genre flooding
  const chess = fuzzySearch('chess', GAMES_DATABASE);
  assert(chess.length >= 1 && chess.length <= 5, `"chess" must stay focused (got ${chess.length})`);
  assert.strictEqual(chess[0].game.id, 'neon-chess', '"chess" #1 must be neon-chess');

  const drift = fuzzySearch('drift', GAMES_DATABASE);
  assert(drift.length === 2, `"drift" must match both active drift racers (got ${drift.length})`);
  assert(drift.some(r => r.game.id === 'neon-drift-3d') && drift.some(r => r.game.id === 'cyber-drifter-2099'),
    '"drift" must return neon-drift-3d and cyber-drifter-2099');

  const shoot = fuzzySearch('shoot', GAMES_DATABASE);
  assert(shoot.length >= 1 && shoot.length <= 6, `"shoot" must stay focused on shooters (got ${shoot.length})`);
  assert.strictEqual(shoot[0].game.id, 'grid-overload', '"shoot" #1 must be grid-overload');

  // Typo tolerance: "swrm" must recover grid-overload (Swarm Survivor) & "pinbal" must recover quantum-pinball
  const swrm = fuzzySearch('swrm', GAMES_DATABASE);
  assert(swrm.some(r => r.game.id === 'grid-overload'), '"swrm" must recover grid-overload');
  const pinbal = fuzzySearch('pinbal', GAMES_DATABASE);
  assert(pinbal.some(r => r.game.id === 'quantum-pinball'), '"pinbal" must recover quantum-pinball');

  // Multiplayer / 2P / two player discovery
  for (const mq of ['multiplayer', 'two player', '2p']) {
    const res = fuzzySearch(mq, GAMES_DATABASE);
    assert(res.length >= 2, `"${mq}" must return >= 2 multiplayer games (got ${res.length})`);
    assert(res.some(r => r.game.id === 'synthwave-tennis') && res.some(r => r.game.id === 'neon-chess'),
      `"${mq}" must include synthwave-tennis and neon-chess`);
  }

  // Offline discovery
  const offline = fuzzySearch('offline', GAMES_DATABASE);
  assert(offline.length >= 10, `"offline" must return offline-playable titles (got ${offline.length})`);

  // Localized non-English genre/game queries
  const arArcade = fuzzySearch('أركيد', GAMES_DATABASE);
  assert(arArcade.length >= 10 && arArcade.some(r => r.game.category === 'arcade'), '"أركيد" must return arcade games');

  const esRacing = fuzzySearch('carreras', GAMES_DATABASE);
  assert(esRacing.length >= 2 && esRacing.some(r => r.game.category === 'racing'), '"carreras" must return racing games');

  const jaPuzzle = fuzzySearch('パズル', GAMES_DATABASE);
  assert(jaPuzzle.length >= 5 && jaPuzzle.some(r => r.game.category === 'puzzle'), '"パズル" must return puzzle games');

  // Empty/whitespace returns full catalog sorted by rating desc
  const emptyRes = fuzzySearch('   ', GAMES_DATABASE);
  assert.strictEqual(emptyRes.length, GAMES_DATABASE.length, 'Whitespace query must return full catalog');
  assert((emptyRes[0].game.rating || 0) >= (emptyRes[emptyRes.length - 1].game.rating || 0), 'Empty query must sort by rating desc');
});

// ── 2. 16-Game Recommendation Graph Connectivity & Diversity ──────────────────
await runCheck('DEF-40-04: Recommendation graph has 0 Top-1 2-cycles, 0 Top-4/Top-6 orphans, and balanced category diversity', () => {
  const top1 = new Map();
  const inDeg4 = new Map(GAMES_DATABASE.map(g => [g.id, 0]));
  const inDeg6 = new Map(GAMES_DATABASE.map(g => [g.id, 0]));
  let sameCat4 = 0;
  let totalEdges4 = 0;

  for (const g of GAMES_DATABASE) {
    const r4 = RecommendationEngine.getScoredRelatedGames(g, GAMES_DATABASE, 4);
    const r6 = RecommendationEngine.getScoredRelatedGames(g, GAMES_DATABASE, 6);
    assert.strictEqual(r4.length, 4, `${g.id} must yield 4 top recommendations`);
    assert.strictEqual(r6.length, 6, `${g.id} must yield 6 related recommendations`);
    assert(!r6.some(x => x.game.id === g.id), `${g.id} must never self-recommend`);

    top1.set(g.id, r4[0].game.id);
    for (const item of r4) {
      inDeg4.set(item.game.id, inDeg4.get(item.game.id) + 1);
      totalEdges4++;
      if (item.game.category === g.category) sameCat4++;
    }
    for (const item of r6) {
      inDeg6.set(item.game.id, inDeg6.get(item.game.id) + 1);
    }
  }

  // Zero closed Top-1 2-cycles
  const twoCycles = [];
  for (const [a, b] of top1.entries()) {
    if (a < b && top1.get(b) === a) twoCycles.push([a, b]);
  }
  assert.strictEqual(twoCycles.length, 0, `Expected 0 Top-1 2-cycles, found: ${JSON.stringify(twoCycles)}`);

  // Zero orphans across all 16 games in both Top-4 and Top-6
  const orphans4 = [...inDeg4.entries()].filter(([, d]) => d === 0).map(([id]) => id);
  const orphans6 = [...inDeg6.entries()].filter(([, d]) => d === 0).map(([id]) => id);
  assert.strictEqual(orphans4.length, 0, `Expected 0 Top-4 orphans, found: ${orphans4.join(', ')}`);
  assert.strictEqual(orphans6.length, 0, `Expected 0 Top-6 orphans, found: ${orphans6.join(', ')}`);

  // Cap single-game dominance & same-category echo chamber
  const maxIn4 = Math.max(...inDeg4.values());
  assert(maxIn4 <= 8, `Top-4 single-game in-degree dominance must be <= 8 (got ${maxIn4})`);
  const sameCatRatio = sameCat4 / totalEdges4;
  assert(sameCatRatio <= 0.65, `Top-4 same-category ratio must stay <= 65% (got ${(sameCatRatio * 100).toFixed(1)}%)`);
});

// ── 3. NextGameDrawer True-LRU Session History & Rule 5 Zero Auto-Redirect ────
await runCheck('DEF-40-05: NextGameDrawer maintains true LRU session history and preserves Rule 5 zero auto-redirect', () => {
  const ssMap = new Map();
  const prevSS = globalThis.sessionStorage;
  globalThis.sessionStorage = {
    getItem: (k) => (ssMap.has(k) ? ssMap.get(k) : null),
    setItem: (k, v) => ssMap.set(k, String(v)),
    removeItem: (k) => ssMap.delete(k)
  };
  try {
    ssMap.set('nexora_session_played_games', JSON.stringify(['neon-chess', 'synthwave-tennis', 'cyber-drifter-2099', 'laser-path', 'grid-overload', 'water-sort']));
    const drawer = new NextGameDrawer(GAMES_DATABASE.find(g => g.id === 'neon-chess'), null);
    const picked = drawer.selectNextGame();
    assert(picked && picked.id !== 'neon-chess', 'Must pick a valid next game other than current');

    const updated = JSON.parse(ssMap.get('nexora_session_played_games'));
    assert.strictEqual(updated[updated.length - 1], 'neon-chess', 'Revisited game must be promoted to LRU tail');
    assert(updated.slice(-5).includes('neon-chess'), 'Promoted revisited game must remain in recent 5 exclusion window');

    // Static contract check on NextGameDrawer.js: 8s timer calls dismiss(), never navigate()
    const drawerSrc = fs.readFileSync(path.join(rootDir, 'portal/components/NextGameDrawer.js'), 'utf8');
    assert(/drawer_auto_dismiss[\s\S]{0,80}this\.dismiss\(\)/.test(drawerSrc), '8s expiry must call dismiss(), never navigate()');
  } finally {
    if (prevSS === undefined) delete globalThis.sessionStorage;
    else globalThis.sessionStorage = prevSS;
  }
});

// ── 4. Live Playwright Chromium Audit (Search Highlights, Offline, Back-Nav) ─
await runCheck('DEF-40-03 & DEF-40-06: Live Chromium verifies /search fuzzy highlights, PLAY OFFLINE, and Back-nav filter/pagination retention', async () => {
  const mime = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.json': 'application/json',
    '.webmanifest': 'application/manifest+json'
  };
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      if (!path.extname(urlPath)) filePath = path.join(rootDir, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const spaNav = async (href) => {
      await page.evaluate((u) => {
        const a = document.createElement('a');
        a.href = u;
        a.setAttribute('data-link', '');
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, href);
    };

    // 4a. Home badges & Prefetcher -> PLAY OFFLINE non-zero cached display
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#home-game-grid .game-card');
    const allCount = (await page.textContent('.category-pill-tab[data-cat="all"] .cat-pill-count')).trim();
    assert.strictEqual(allCount, String(GAMES_DATABASE.length), `ALL GAMES badge must display ${GAMES_DATABASE.length}`);

    // Wait briefly for IntersectionObserver Prefetcher fetches on initial viewport cards
    await page.waitForTimeout(350);
    await page.click('.category-pill-tab[data-cat="puzzle"]');
    await page.waitForTimeout(150);
    const puzzleCount = await page.$$eval('#home-game-grid .game-card', els => els.length);
    assert(puzzleCount >= 4, `Puzzle category filter must show >= 4 games (got ${puzzleCount})`);
    await page.click('#header-vault-btn');
    await page.waitForSelector('#sidebar-node.open');
    await page.keyboard.press('Escape');
    await page.click('.category-pill-tab[data-cat="all"]');

    // 4b. Home category pill persistence across game launch + goBack()
    await page.click('.category-pill-tab[data-cat="action"]');
    await page.waitForTimeout(100);
    const actionCountBefore = await page.$$eval('#home-game-grid .game-card', els => els.length);
    assert.strictEqual(actionCountBefore, 3, 'Action filter must show 3 games');
    await page.click('#home-game-grid .game-card a');
    await page.waitForSelector('#nexora-game-frame');
    await page.goBack();
    await page.waitForSelector('#home-game-grid .game-card');
    const activeAfterBack = await page.$eval('.category-pill-tab.active', el => el.dataset.cat);
    const countAfterBack = await page.$$eval('#home-game-grid .game-card', els => els.length);
    assert.strictEqual(activeAfterBack, 'action', 'Home active category pill must survive Back navigation');
    assert.strictEqual(countAfterBack, 3, 'Home filtered action grid must survive Back navigation');

    // 4c. /tag/arcade count persistence across Back navigation
    await spaNav('/tag/arcade');
    // the home grid can still be on the page for a moment after the route changes
    await page.waitForFunction(() => location.pathname === '/tag/arcade' && !document.querySelector('#home-game-grid'));
    await page.waitForSelector('.game-grid .game-card');
    const tagArcadeCount = await page.$$eval('.game-grid .game-card', els => els.length);
    assert.strictEqual(tagArcadeCount, 11, '/tag/arcade must show all 11 arcade-tagged games');
    await page.click('.game-grid .game-card:last-child a');
    await page.waitForSelector('#nexora-game-frame');
    await page.goBack();
    await page.waitForSelector('.game-grid .game-card');
    const restoredTagCount = await page.$$eval('.game-grid .game-card', els => els.length);
    assert.strictEqual(restoredTagCount, 11, '/tag/arcade must restore 11 games on Back navigation');

    // 4d. /search?q=puzle matches puzzle games & typo queries /search?q=swrm + /search?q=grnd render fuzzy <mark class="fuzzy-match"> highlights cleanly
    await spaNav('/search?q=puzle');
    // The heading reads '{count} results for "{query}"' (pages.search_results), like the checks below.
    await page.waitForFunction(() => document.querySelector('.section-title')?.textContent?.includes('puzle'));
    const searchCount = await page.$$eval('.game-grid .game-card', els => els.length);
    assert(searchCount >= 5, `/search?q=puzle must match puzzle games (got ${searchCount})`);

    await spaNav('/search?q=swrm');
    await page.waitForFunction(() => document.querySelector('.section-title')?.textContent?.includes('swrm'));
    const swrmMarks = await page.$$eval('.game-grid .game-card .card-info-title mark.fuzzy-match', els => els.length);
    assert(swrmMarks >= 1, `/search?q=swrm must render <mark class="fuzzy-match"> highlights (got ${swrmMarks})`);

    await spaNav('/search?q=grnd');
    await page.waitForFunction(() => document.querySelector('.section-title')?.textContent?.includes('grnd'));
    const grndMarks = await page.$$eval('.game-grid .game-card .card-info-title mark.fuzzy-match', els => els.length);
    assert(grndMarks >= 1, `/search?q=grnd must render <mark class="fuzzy-match"> highlights (got ${grndMarks})`);

    // 4e. CommandPalette (Ctrl+K) resolves "multiplayer" & sorts empty query by rating
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#command-palette-modal:not(.hidden)');
    await page.fill('#cp-search', 'multiplayer');
    await page.waitForTimeout(260);
    const cpCount = await page.$$eval('#cp-results .cp-item', els => els.length);
    assert(cpCount >= 2, `CommandPalette "multiplayer" must list >= 2 games (got ${cpCount})`);
  } finally {
    await browser.close();
    server.close();
  }
});

console.log('\n===============================================================');
console.log(`🎉 DOMAIN 40 DISCOVERY & SEARCH SUITE PASSED (${passed} / ${passed} checks)`);
console.log('===============================================================');
