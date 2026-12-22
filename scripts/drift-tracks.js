/**
 * Drift cup check: races Sunset Micro-Drift's six tracks in cup order with a steering
 * autopilot, the way a player would open them one after another. For each track it logs
 * whether the track was open, the finishing place, race time, wall hits and whether the
 * next track opened, and takes pictures of the title, the race and the end card.
 *
 *   npm run build && node scripts/drift-tracks.js
 *   NEXORA_AUDIT_INLINE=1 node scripts/drift-tracks.js   (also prints the pictures into the log)
 *
 * It never fails the build: it is a report to read.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'feel-clips', 'drift-tracks');
const INLINE = process.env.NEXORA_AUDIT_INLINE === '1';
const PORT = Number(process.env.DRIFT_TRACKS_PORT || 8813);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const SRC = '/games/active/cyber-drifter-2099/index.html';
const RACE_LIMIT_MS = 110000;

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

/** Steers along the racing line: the same driver the feel clips use. */
function pilot() {
  /* global car, input, TRACK_WAYPOINTS, nitroCharge */
  clearInterval(window.__nxPilot);
  window.__nxWalls = 0;
  if (!window.__nxWallWrapped) {
    const orig = window.sfxWallHit;
    window.sfxWallHit = (p) => { window.__nxWalls++; return orig(p); };
    window.__nxWallWrapped = true;
  }
  let idx = 0;
  window.__nxPilot = setInterval(() => {
    const n = TRACK_WAYPOINTS.length;
    if (!n) return;
    let best = Infinity;
    for (let k = -6; k <= 12; k++) {
      const j = (idx + k + n) % n;
      const w = TRACK_WAYPOINTS[j];
      const d = (w.x - car.x) ** 2 + (w.y - car.y) ** 2;
      if (d < best) { best = d; idx = j; }
    }
    const look = Math.min(9, 4 + Math.round(car.speed / 120));
    const t = TRACK_WAYPOINTS[(idx + look) % n];
    const far = TRACK_WAYPOINTS[(idx + look + 8) % n];
    let diff = Math.atan2(t.y - car.y, t.x - car.x) - car.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    let bend = Math.atan2(far.y - t.y, far.x - t.x) - Math.atan2(t.y - car.y, t.x - car.x);
    while (bend > Math.PI) bend -= Math.PI * 2;
    while (bend < -Math.PI) bend += Math.PI * 2;
    input.accel = true;
    input.left = diff < -0.06;
    input.right = diff > 0.06;
    input.drift = Math.abs(bend) > 0.55 && car.speed > 200;
    input.brake = Math.abs(diff) > 1.1 && car.speed > 260;
    input.nitro = Math.abs(bend) < 0.15 && Math.abs(diff) < 0.12 && nitroCharge > 40;
  }, 16);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const server = await startServer();
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 160)));
  await page.goto(`${ORIGIN}${SRC}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);

  const order = await page.evaluate(() => CUP_ORDER.slice()).catch(() => null);
  if (!order) { log('DRIFT cup: no CUP_ORDER in the page'); await browser.close(); server.close(); return; }
  const fresh = await page.evaluate(() => CUP_ORDER.map((id) => `${id}:${trackOpen(id) ? 'open' : 'locked'}`).join(' '));
  log(`DRIFT fresh save: ${fresh}`);
  await shot(page, 'drift-title-fresh');

  for (let i = 0; i < order.length; i++) {
    const id = order[i];
    const open = await page.evaluate((t) => trackOpen(t), id);
    if (!open) {
      log(`DRIFT ${id}: LOCKED when its turn came, opening it to keep checking`);
      await page.evaluate((prev) => store.set(placeKey(prev), '3'), order[i - 1]);
    }
    await page.evaluate((t) => { if (gameState !== 'START') goToTitle(); selectCircuit(t); refreshCup(); }, id);
    await page.waitForTimeout(900);
    await shot(page, `drift-${i + 1}-${id}-title`);
    await page.evaluate(() => startGame({ countdown: true }));
    await page.evaluate(pilot);
    const t0 = Date.now();
    let snapped = false;
    let state = 'PLAYING';
    while (Date.now() - t0 < RACE_LIMIT_MS) {
      await page.waitForTimeout(500);
      state = await page.evaluate(() => gameState).catch(() => 'gone');
      if (!snapped && Date.now() - t0 > 9000) { await shot(page, `drift-${i + 1}-${id}-race`); snapped = true; }
      if (state !== 'PLAYING') break;
    }
    const r = await page.evaluate((t) => {
      clearInterval(window.__nxPilot);
      const i2 = CUP_ORDER.indexOf(t);
      const next = CUP_ORDER[i2 + 1];
      return {
        place: playerPosRank,
        time: lapTimes.reduce((a, b) => a + b, 0).toFixed(2),
        laps: lapTimes.map((x) => x.toFixed(2)).join('/'),
        walls: window.__nxWalls,
        best: bestPlace(t),
        next: next ? `${next} ${trackOpen(next) ? 'opened' : 'still locked'}` : 'last track',
        pace: CUP_PACE[t]
      };
    }, id);
    log(`DRIFT ${id}: ${state === 'FINISHED' ? 'finished' : 'DID NOT FINISH (' + state + ')'}, place ${r.place}, race ${r.time}s (laps ${r.laps}), wall hits ${r.walls}, rival pace x${r.pace}, ${r.next}`);
    await page.waitForTimeout(2600);
    await shot(page, `drift-${i + 1}-${id}-end`);
  }
  await page.evaluate(() => { if (gameState !== 'START') goToTitle(); refreshCup(); });
  await page.waitForTimeout(700);
  await shot(page, 'drift-title-after');
  log(`DRIFT cup line after: ${await page.evaluate(() => document.getElementById('cupLine')?.textContent || '')}`);
  await ctx.close();

  // The track picker on a phone, from a fresh save and from a full one
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const m = await phone.newPage();
  await m.goto(`${ORIGIN}${SRC}`, { waitUntil: 'load' });
  await m.waitForTimeout(1500);
  await shot(m, 'drift-phone-title-fresh');
  await m.evaluate(() => { CUP_ORDER.forEach((id, k) => store.set(placeKey(id), String((k % 3) + 1))); refreshCup(); });
  await m.waitForTimeout(400);
  await shot(m, 'drift-phone-title-medals');
  await phone.close();

  log(`DRIFT page errors: ${errors.length ? errors.slice(0, 3).join(' | ') : 'none'}`);
  await browser.close();
  server.close();
}

main().catch((err) => { log(`DRIFT check failed to run: ${err && err.message}`); process.exitCode = 0; });
