/**
 * Progress check: plays the level, ladder and season systems of the built-in games the way
 * a player moves through them, and logs what opened, what each step looked like and how hard
 * it was. Pictures of each step go to feel-clips/progress (and into the log with
 * NEXORA_AUDIT_INLINE=1). It never fails the build: it is a report to read.
 *
 *   npm run build && node scripts/progress-check.js
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'feel-clips', 'progress');
const INLINE = process.env.NEXORA_AUDIT_INLINE === '1';
const PORT = Number(process.env.PROGRESS_PORT || 8814);
const ORIGIN = `http://127.0.0.1:${PORT}`;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'
};

function log(line) { process.stdout.write(`${line}\n`); }

function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, ORIGIN);
    let file = path.join(distDir, decodeURIComponent(url.pathname));
    if (!file.startsWith(distDir)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

async function shot(page, name) {
  const buf = await page.screenshot({ type: 'jpeg', quality: 55 }).catch(() => null);
  if (!buf) return;
  fs.writeFileSync(path.join(outDir, `${name}.jpg`), buf);
  if (INLINE) {
    log(`=====INLINE-JPEG ${name} BEGIN=====`);
    const b64 = buf.toString('base64');
    for (let i = 0; i < b64.length; i += 2000) log(b64.slice(i, i + 2000));
    log(`=====INLINE-JPEG ${name} END=====`);
  }
}


const GAME = (id) => `/games/active/${id}/index.html`;

/** A steady test player for Grand Slam Tennis: chases the ball with a human-ish lag. */
function tennisBot() {
  /* global ball, player1, keys, roundState */
  clearInterval(window.__nxBot);
  let aim = 0;
  window.__nxBot = setInterval(() => {
    // reads where the ball will cross the baseline, a little late and a little off
    const target = ball.vz < 0 && roundState === 'LIVE'
      ? ball.x + ball.vx * (ball.z - player1.z) / Math.abs(ball.vz) + Math.sin(ball.z * 0.013) * 30
      : 0;
    aim += (target - aim) * 0.08;
    keys.ArrowLeft = player1.x > aim + 16;
    keys.ArrowRight = player1.x < aim - 16;
  }, 16);
}

async function tennis(browser) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 160)));
  await page.goto(`${ORIGIN}${GAME('synthwave-tennis')}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const has = await page.evaluate(() => typeof TOUR !== 'undefined').catch(() => false);
  if (!has) { log('TENNIS tour: no TOUR in the page'); await ctx.close(); return; }
  log(`TENNIS fresh save: mode ${await page.evaluate(() => gameMode)}, next ${await page.evaluate(() => tourRival().name)}`);
  await shot(page, 'tennis-title-fresh');

  // Real matches against the first, middle and last opponent with the same test player,
  // so the log shows how much harder each step is.
  for (const step of [0, 2, 5]) {
    await page.evaluate((k) => { tourStep = k; setMode('tour'); showTitle(); }, step);
    await page.waitForTimeout(500);
    await page.evaluate(() => startMatch());
    await page.evaluate(tennisBot);
    const t0 = Date.now();
    let snapped = false;
    let state = 'PLAYING';
    while (Date.now() - t0 < 120000) {
      await page.waitForTimeout(500);
      state = await page.evaluate(() => gameState).catch(() => 'gone');
      if (!snapped && Date.now() - t0 > 7000) { await shot(page, `tennis-match-${step + 1}`); snapped = true; }
      if (state === 'GAMEOVER') break;
    }
    const r = await page.evaluate(() => { clearInterval(window.__nxBot); return { p1: p1Score, p2: p2Score, rally: maxRally, surface: courtSurface, tag: document.getElementById('tag-p2')?.textContent }; });
    log(`TENNIS ${TOUR_NAME(step)}: ${state === 'GAMEOVER' ? 'played out' : 'NOT OVER after 120s'}, test player ${r.p1} - ${r.p2} ${r.tag}, ${r.surface} court, longest rally ${r.rally}`);
    await page.waitForTimeout(1800);
    await shot(page, `tennis-end-${step + 1}`);
  }

  // Walk the ladder: win each match and follow the end card's main button
  await page.evaluate(() => { tourStep = 0; tourTitles = 0; store.set('tour_step', 0); store.set('tour_titles', 0); setMode('tour'); showTitle(); });
  const walk = [];
  for (let i = 0; i < 6; i++) {
    const before = await page.evaluate(() => ({ name: tourRival().name, surface: courtSurface }));
    await page.evaluate(() => { startMatch(); p1Score = 7; p2Score = 3; triggerMatchOver(true); });
    await page.waitForTimeout(1600);
    const card = await page.evaluate(() => {
      const t = (sel) => (document.querySelector(sel)?.textContent || '').trim();
      return { title: t('.nx-title'), tip: t('.nx-tip'), primary: t('.nx-btn--primary') };
    });
    walk.push(`${before.name} (${before.surface}) won, card "${card.title}" / "${card.tip}" / button "${card.primary}"`);
    if (i === 0 || i === 5) await shot(page, `tennis-ladder-${i + 1}-end`);
    await page.evaluate(() => { const b = document.querySelector('.nx-btn--primary'); if (b) b.click(); else document.getElementById('btn-rematch').click(); });
    await page.waitForTimeout(600);
    if (i === 0) await shot(page, 'tennis-ladder-next-match');
  }
  log(`TENNIS ladder walk: ${walk.join('; ')}`);
  log(`TENNIS after the walk: titles ${await page.evaluate(() => tourTitles)}, next ${await page.evaluate(() => tourRival().name)}`);
  await page.evaluate(() => { tourStep = 3; showTitle(); refreshTour(); });
  await page.waitForTimeout(600);
  await shot(page, 'tennis-title-midtour');
  log(`TENNIS page errors: ${errors.length ? errors.slice(0, 3).join(' | ') : 'none'}`);
  await ctx.close();

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const m = await phone.newPage();
  await m.goto(`${ORIGIN}${GAME('synthwave-tennis')}`, { waitUntil: 'load' });
  await m.waitForTimeout(1500);
  await m.evaluate(() => { tourStep = 4; tourTitles = 1; refreshTour(); });
  await m.waitForTimeout(300);
  await shot(m, 'tennis-phone-title');
  await phone.close();
}

/** Games wrapped in a closure get a test hook so the check can read and drive their state. */
const HOOKS = { 'pixel-gridiron': 'window.gridironGame = {', 'neon-knight': 'window.knightGame = {' };
async function hookGames(ctx) {
  await ctx.route(/\/games\/active\/(pixel-gridiron|neon-knight)\/index\.html/, async (route) => {
    const res = await route.fetch();
    const id = route.request().url().includes('pixel-gridiron') ? 'pixel-gridiron' : 'neon-knight';
    const body = (await res.text()).replace(HOOKS[id], `window.__nxEval = (c) => eval(c);\n${HOOKS[id]}`);
    await route.fulfill({ response: res, body });
  });
}
const ge = (page, code) => page.evaluate((c) => window.__nxEval(c), code);

async function gridiron(browser) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await hookGames(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 160)));
  await page.goto(`${ORIGIN}${GAME('pixel-gridiron')}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const has = await page.waitForFunction(() => window.__nxEval && window.__nxEval("typeof SEASON !== 'undefined' && typeof foe === 'function'"), null, { timeout: 10000 })
    .then(() => 'yes').catch(e => String(e.message || e).split('\n')[0]);
  if (has !== 'yes') { log(`GRIDIRON season: not ready (${has}); page errors: ${errors.join(' | ') || 'none'}`); await ctx.close(); return; }
  log(`GRIDIRON fresh save: week ${await ge(page, 'seasonWeek + 1')}, ${await ge(page, 'foe().name')}`);
  await shot(page, 'gridiron-title-fresh');
  const card = () => page.evaluate(() => {
    const t = (sel) => (document.querySelector(sel)?.textContent || '').trim();
    return { kicker: t('.nx-kicker'), title: t('.nx-title'), tip: t('.nx-tip'), primary: t('.nx-btn--primary') };
  });
  const press = () => ge(page, `const b = document.querySelector('.nx-btn--primary'); if (b) b.click();`);

  // A loss first: the season must not move
  await ge(page, `startGame()`);
  await page.waitForTimeout(1200);
  await shot(page, 'gridiron-week1-play');
  await ge(page, `score = 3; totalTouchdowns = 0; endGame();`);
  await page.waitForTimeout(1500);
  const lost = await card();
  log(`GRIDIRON loss card: "${lost.kicker}" / "${lost.title}" / "${lost.tip}" / button "${lost.primary}", week now ${await ge(page, 'seasonWeek + 1')}`);
  await shot(page, 'gridiron-loss-end');
  await press();
  await page.waitForTimeout(800);

  // Then win every week and follow the card's main button
  const walk = [];
  for (let i = 0; i < 6; i++) {
    const f = await ge(page, `({ name: foe().name, target: foe().target, jersey: TEAM.away.jersey, pocket: pocketMax })`);
    if (i === 1 || i === 5) await shot(page, `gridiron-week${i + 1}-play`);
    await ge(page, `score = ${f.target} + 4; totalTouchdowns = Math.ceil((${f.target} + 4) / 7); endGame();`);
    await page.waitForTimeout(1500);
    const c = await card();
    walk.push(`${f.name} (beat ${f.target}, kit ${f.jersey}, pocket ${f.pocket}s): "${c.title}" / "${c.tip}" / button "${c.primary}"`);
    if (i === 0 || i === 5) await shot(page, `gridiron-week${i + 1}-win-end`);
    await press();
    await page.waitForTimeout(900);
  }
  log(`GRIDIRON season walk: ${walk.join('; ')}`);
  log(`GRIDIRON after the walk: titles ${await ge(page, 'seasonTitles')}, week ${await ge(page, 'seasonWeek + 1')}`);
  log(`GRIDIRON page errors: ${errors.length ? errors.slice(0, 3).join(' | ') : 'none'}`);
  await ctx.close();

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await hookGames(phone);
  const m = await phone.newPage();
  await m.addInitScript(() => { try { localStorage.setItem('pixel_gridiron_week', '3'); } catch (_) {} });
  await m.goto(`${ORIGIN}${GAME('pixel-gridiron')}`, { waitUntil: 'load' });
  await m.waitForTimeout(1500);
  await ge(m, `seasonWeek = 3; seasonTitles = 1; refreshSeason();`);
  await m.waitForTimeout(300);
  await shot(m, 'gridiron-phone-title');
  await ge(m, `startGame()`);
  await m.waitForTimeout(1500);
  await shot(m, 'gridiron-phone-play');
  await phone.close();
}

async function pinball(browser) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 160)));
  await page.goto(`${ORIGIN}${GAME('quantum-pinball')}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const has = await page.evaluate(() => typeof MISSIONS !== 'undefined').catch(() => false);
  if (!has) { log('PINBALL missions: no MISSIONS in the page'); await ctx.close(); return; }
  log(`PINBALL fresh save: mission ${await page.evaluate(() => missionIdx + 1)} "${await page.evaluate(() => MISSIONS[missionIdx].text)}"`);
  await shot(page, 'pinball-title-fresh');

  // Three real games with the table's own demo flipper hands on the flippers
  for (let g = 1; g <= 3; g++) {
    const startIdx = await page.evaluate(() => missionIdx);
    await page.evaluate(() => {
      startGame();
      if (!window.__nxHands) {
        const orig = stepSimulation;
        stepSimulation = (dt) => {
          if (!attractMode && !isPaused) { runDemoFlippers(dt); leftInput = demoLeftInput; rightInput = demoRightInput; }
          orig(dt);
        };
        window.__nxHands = true;
      }
    });
    const t0 = Date.now();
    let snapped = false;
    let running = true;
    while (Date.now() - t0 < 75000) {
      await page.waitForTimeout(500);
      running = await page.evaluate(() => isGameRunning).catch(() => false);
      if (!snapped && g === 1 && Date.now() - t0 > 8000) { await shot(page, 'pinball-play'); snapped = true; }
      if (!running) break;
    }
    const r = await page.evaluate(() => ({ idx: missionIdx, done: isGameRunning ? missionsThisGame : endMissions, score, balls: ballsLeft, text: MISSIONS[missionIdx].text }));
    log(`PINBALL game ${g}: ${running ? `still going after 75s (${r.balls} balls left)` : 'played out'}, missions ${startIdx + 1} to ${r.idx + 1} (${r.done} done this game), score ${r.score}, now lit "${r.text}"`);
    await page.waitForTimeout(1800);
    if (g === 1) await shot(page, 'pinball-end');
  }

  // Every mission can be finished: fire each goal's event in a live game
  await page.evaluate(() => { missionIdx = 0; startGame(); });
  const walk = [];
  for (let i = 0; i < 10; i++) {
    const r = await page.evaluate(() => {
      const m = MISSIONS[missionIdx];
      const before = missionIdx;
      if (m.kind === 'score') { score = m.need; updateHud(); }
      else if (m.kind === 'mult') missionEvent('mult', m.need);
      else for (let k = 0; k < m.need; k++) missionEvent(m.kind);
      return { before: before + 1, after: missionIdx + 1, bar: document.getElementById('missionText')?.textContent };
    });
    walk.push(`${r.before}->${r.after}`);
    if (i === 2) await shot(page, 'pinball-mission-done');
  }
  log(`PINBALL mission walk: ${walk.join(' ')}, table masters ${await page.evaluate(() => tableMasters)}`);
  log(`PINBALL page errors: ${errors.length ? errors.slice(0, 3).join(' | ') : 'none'}`);
  await ctx.close();

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const m = await phone.newPage();
  await m.goto(`${ORIGIN}${GAME('quantum-pinball')}`, { waitUntil: 'load' });
  await m.waitForTimeout(1500);
  await m.evaluate(() => { missionIdx = 6; refreshMission(); });
  await shot(m, 'pinball-phone-title');
  await m.evaluate(() => { startGame(); missionCount = 4; missionIdx = 2; refreshMission(); });
  await m.waitForTimeout(2500);
  await shot(m, 'pinball-phone-play');
  await phone.close();
}

async function blocks(browser) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 160)));
  await page.goto(`${ORIGIN}${GAME('retro-blocks')}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  /* global STAGES, stageOpen, stageIdx, playMode, stageStars, refreshStageUi, setPlayMode, resetGame, finishClear, stoneRowsLeft, triggerGameOver, grid, piecesUsed, clearAnim, gameState, level, TOTAL_ROWS, COLS */
  const has = await page.evaluate(() => typeof STAGES !== 'undefined');
  if (!has) { log('BLOCKS stages: no STAGES in the page'); await ctx.close(); return; }
  log(`BLOCKS fresh save: mode ${await page.evaluate(() => playMode)}, stages open ${await page.evaluate(() => stageOpen + 1)} of ${await page.evaluate(() => STAGES.length)}`);
  await page.click('#btn-mode-stages');
  await page.waitForTimeout(400);
  await shot(page, 'blocks-title-stages');
  await page.click('#btn-play');
  await page.waitForTimeout(2200);
  log(`BLOCKS stage 1 start: state ${await page.evaluate(() => gameState)}, stone rows ${await page.evaluate(() => stoneRowsLeft())}, level ${await page.evaluate(() => level)}`);
  await shot(page, 'blocks-stage1-play');
  // Walk every stage: break the stone in a live game and follow the end card's main button
  const walk = [];
  for (let k = 0; k < 12; k++) {
    const st = await page.evaluate(() => ({ i: stageIdx + 1, rows: stoneRowsLeft(), lvl: level, state: gameState }));
    await page.evaluate(() => {
      for (let r = 0; r < TOTAL_ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] === 8) grid[r][c] = 0;
      piecesUsed = 14;
      clearAnim = { rows: [TOTAL_ROWS - 1], t: 0, dur: 0.1 };
      finishClear();
    });
    await page.waitForTimeout(2600);
    const card = await page.evaluate(() => {
      const t = document.querySelector('.nx-title');
      const b = document.querySelector('.nx-btn--primary');
      return { title: t ? t.textContent.trim() : '', btn: b ? b.textContent.trim() : '' };
    });
    walk.push(`${st.i}:${st.rows} rows at speed ${st.lvl} -> "${card.title}" [${card.btn}]`);
    if (k === 0) await shot(page, 'blocks-stage-clear');
    if (k === 11) break;
    await page.evaluate(() => { const b = document.querySelector('.nx-btn--primary'); if (b) b.click(); else { stageIdx += 1; resetGame(); } });
    await page.waitForTimeout(1800);
  }
  log(`BLOCKS stage walk: ${walk.join('; ')}`);
  log(`BLOCKS after the walk: open ${await page.evaluate(() => stageOpen + 1)}, stars ${await page.evaluate(() => JSON.stringify(stageStars))}`);
  // A top-out in a stage
  await page.evaluate(() => { stageIdx = 2; resetGame(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => triggerGameOver());
  await page.waitForTimeout(2600);
  await shot(page, 'blocks-stage-lost');
  log(`BLOCKS page errors: ${errors.length ? errors.slice(0, 3).join(' | ') : 'none'}`);
  await ctx.close();

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const m = await phone.newPage();
  await m.goto(`${ORIGIN}${GAME('retro-blocks')}`, { waitUntil: 'load' });
  await m.waitForTimeout(1500);
  await m.evaluate(() => { stageOpen = 5; stageStars = [3, 2, 3, 1, 2]; setPlayMode('stages'); });
  await m.waitForTimeout(300);
  await shot(m, 'blocks-phone-title');
  await phone.close();
}

async function aegis(browser) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await hookGames(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 160)));
  await page.goto(`${ORIGIN}${GAME('neon-knight')}`, { waitUntil: 'load' });
  const ready = await page.waitForFunction(() => window.__nxEval && window.__nxEval("typeof RAMPARTS !== 'undefined'"), null, { timeout: 10000 })
    .then(() => 'yes').catch(e => String(e.message || e).split('\n')[0]);
  if (ready !== 'yes') { log(`AEGIS ramparts: not ready (${ready}); page errors: ${errors.join(' | ') || 'none'}`); await ctx.close(); return; }
  await page.waitForTimeout(1200);
  log(`AEGIS fresh save: ramparts open ${await ge(page, 'rampartOpen + 1')}, title line "${await ge(page, "document.getElementById('rampartLine').textContent")}"`);
  await shot(page, 'aegis-title-fresh');
  // Hold each rampart: play into its boss wave, beat the Gatekeeper, check what opens
  const walk = [];
  for (let k = 0; k < 5; k++) {
    await ge(page, `rampartPick = ${k}; startQuest();`);
    await page.waitForTimeout(1600);
    const st = await ge(page, `({ wave, name: RAMPARTS[rampartOf(wave)].name, banner: banner.text + ' / ' + banner.sub, foes: enemies.map(e => e.type[0]).join('') })`);
    if (k === 0 || k === 3) await shot(page, `aegis-rampart${k + 1}-start`);
    await ge(page, `wave = ${k * 5 + 5}; enemies = []; projectiles = []; activeBoss = null; spawnWaveEnemies();`);
    await page.waitForTimeout(1200);
    const boss = await ge(page, `activeBoss ? activeBoss.hp : 0`);
    await ge(page, `killEnemy(activeBoss, enemies.indexOf(activeBoss));`);
    await page.waitForTimeout(600);
    const after = await ge(page, `({ open: rampartOpen + 1, banner: banner.text + ' / ' + banner.sub })`);
    if (k === 0) await shot(page, 'aegis-rampart-held');
    walk.push(`${st.name} from wave ${st.wave} (${st.banner}; foes ${st.foes}), boss hp ${boss}: "${after.banner}", open ${after.open}`);
  }
  log(`AEGIS rampart walk: ${walk.join('; ')}`);
  await ge(page, `player.hp = 0; castleHp = 0; gameOver();`);
  await page.waitForTimeout(2500);
  await shot(page, 'aegis-end');
  log(`AEGIS end card: "${await page.evaluate(() => (document.querySelector('.nx-kicker')?.textContent || '').trim())}" / tip "${await page.evaluate(() => (document.querySelector('.nx-tip')?.textContent || '').trim())}"`);
  await ge(page, `showTitle();`);
  await page.waitForTimeout(800);
  await shot(page, 'aegis-title-open');
  log(`AEGIS page errors: ${errors.length ? errors.slice(0, 3).join(' | ') : 'none'}`);
  await ctx.close();

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await hookGames(phone);
  const m = await phone.newPage();
  await m.goto(`${ORIGIN}${GAME('neon-knight')}`, { waitUntil: 'load' });
  await m.waitForTimeout(1500);
  await ge(m, `rampartOpen = 3; rampartPick = 2; refreshRamparts();`);
  await m.waitForTimeout(300);
  await shot(m, 'aegis-phone-title');
  await phone.close();
}

const TOUR_NAME = (k) => ['first round', 'second round', 'round of 16', 'quarterfinal', 'semifinal', 'final'][k];

const CHECKS = { blocks, aegis, tennis, gridiron, pinball };

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const server = await startServer();
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const only = (process.env.PROGRESS || '').split(',').map(s => s.trim()).filter(Boolean);
  for (const [name, run] of Object.entries(CHECKS)) {
    if (only.length && !only.includes(name)) continue;
    try { await run(browser); } catch (err) { log(`${name.toUpperCase()} check stopped: ${err && err.message}`); }
  }
  await browser.close();
  server.close();
}

main().catch((err) => { log(`Progress check failed to run: ${err && err.message}`); process.exitCode = 0; });
