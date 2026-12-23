/**
 * Weak phone check: how much work every game does per frame, on a phone-sized screen with the
 * processor slowed to a quarter. It counts the game's own work in each animation frame (not the
 * painting, which a build machine without a graphics card does far slower than any phone), in a
 * busy late scene where there is one.
 *
 *   node scripts/games-weak-phone.js            (every game)
 *   GAMES=grid-overload node scripts/games-weak-phone.js
 *
 * A frame has 16.7 ms at 60 frames a second. The table is for reading; nothing fails here.
 */

import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { ORIGIN, SCENES, startServer } from './games-later-levels.js';

const ONLY = (process.env.GAMES || '').split(',').map((s) => s.trim()).filter(Boolean);
// The busiest scene of each game; the last one listed when a game is not named here
const BUSY = { 'grid-overload': 'boss', 'neon-knight': 'boss-5', 'neon-drift-3d': 'stage-5', 'stickman-rope': 'stage-8', 'neon-chess': 'puzzle', 'pixel-gridiron': 'week-6', 'synthwave-tennis': 'tour-6', 'cyber-drifter-2099': 'docks', 'cyber-rogue': 'floor-10', 'draw-to-smash': 'level-15', 'glitch-dungeon': 'room-25', 'laser-path': 'level-24', 'water-sort': 'level-120' };

const server = await startServer();
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const at = (list, share) => list[Math.min(list.length - 1, Math.floor(list.length * share))] || 0;
const games = fs.readdirSync('games/active').filter((id) => !ONLY.length || ONLY.includes(id));
console.log('game                  scene        frames   usual   slow (1 in 20)   worst   sharpness   (ms of work per frame, processor at a quarter)');
for (const id of games) {
  const scenes = SCENES[id] || [];
  const scene = scenes.find((s) => s[0] === BUSY[id]) || scenes[scenes.length - 1];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    const work = window.__work = [];
    let stamp = -1;
    window.requestAnimationFrame = (fn) => raf((t) => {
      const from = performance.now();
      try { fn(t); } finally {
        const took = performance.now() - from;
        if (t === stamp) work[work.length - 1] += took; else { work.push(took); stamp = t; }
      }
    });
  });
  try {
    await page.goto(`${ORIGIN}/games/active/${id}/index.html`, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    if (scene) await page.evaluate((c) => window.__at(c), scene[1]);
    await page.waitForTimeout(1200);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.waitForTimeout(500);
    await page.evaluate(() => { window.__work.length = 0; });
    await page.waitForTimeout(9000);
    const work = (await page.evaluate(() => window.__work)).sort((a, b) => a - b);
    const sharp = await page.evaluate(() => { let d = 0; window.NexoraSDK?.canvases?.forEach((c) => { d = Math.max(d, c.__nexoraDpr || 0); }); return d; });
    const ms = (n) => n.toFixed(1).padStart(6);
    console.log(`${id.padEnd(20)}  ${String(scene ? scene[0] : 'title').padEnd(10)}  ${String(work.length).padStart(5)}  ${ms(at(work, 0.5))}   ${ms(at(work, 0.95))}          ${ms(work[work.length - 1] || 0)}   ${sharp}`);
  } catch (err) {
    console.log(`${id.padEnd(20)}  could not be measured: ${String(err.message || err).split('\n')[0]}`);
  }
  await context.close();
}
await browser.close();
server.close();
