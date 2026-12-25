/**
 * Walks the site and plays all 16 built-in games with a controller only: A on the start screen, a short
 * turn at play, Start for the pause menu, a walk through its buttons, B to go on. Needs a build in dist/.
 * A made-up controller stands in for a real one; everything after navigator.getGamepads is the real thing.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8797;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const INLINE = process.env.NEXORA_AUDIT_INLINE === '1';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const outDir = path.join(rootDir, 'controller-results');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webm': 'video/webm', '.glb': 'model/gltf-binary' };

// What to press once the game runs, and what must be true afterwards (`was` is the same words before)
const PLAY = {
  'neon-drift-3d': [[['right'], 700, ['B'], 300], 'playerX', 'now !== was'],
  'neon-knight': [[['right'], 600, ['A'], 200, ['X'], 200], 'player.x', 'now > was'],
  'draw-to-smash': [[['right'], 300, ['A', 'left'], 700, [], 300], 'drawnBodies.length', 'now > was'],
  'pixel-gridiron': [[['A'], 200, [], 200], 'playState', 'now !== was'],
  'neon-chess': [[['A'], 120, [], 80, ['up'], 120, [], 80, ['up'], 120, [], 80, ['A'], 150, [], 200], 'moveHistory.length', 'now > was'],
  'retro-blocks': [[['left'], 90, [], 90, ['Y'], 150, [], 200], 'piecesUsed', 'now > was'],
  'laser-path': [[['A'], 120, [], 200, ['RB'], 200, [], 100, ['X'], 150], 'components.length', 'now > was'],
  'cyber-rogue': [[['A'], 120, [], 700, ['right'], 120, [], 700], 'turnCount', 'now > was'],
  'glitch-dungeon': [[['right'], 700, ['A'], 150], 'player.x', 'now > was'],
  'grid-overload': [[['right'], 900], 'player.x', 'now > was'],
  'synthwave-tennis': [[['right'], 500], 'player1.x', 'now > was'],
  'cyber-drifter-2099': [[['RT'], 4500, ['RT', 'right'], 400], 'car.x + car.y', 'now !== was'],
  'quantum-pinball': [[['LB'], 200], 'leftInput', 'now === true'],
  'stickman-rope': [[['A'], 500], 'rope.attached', 'now === true'],
  'water-sort': [[['A'], 120, [], 300], 'selectedTube', 'now !== was'],
  'word-block': [[['A'], 120, [], 100, ['right'], 120, [], 100, ['A'], 120, [], 100], 'selectedPath.length', 'now === 2']
};
// The first hint of each game while a controller is in use, and the pad it is tried with
const SAYS = {
  'neon-chess': /^Stick to aim, ✕|^✕ to pick up$/, 'water-sort': /^Stick to choose, ✕ to pick up$/, 'neon-knight': /^Stick$/,
  'cyber-rogue': /^Move with the stick$/, 'grid-overload': /^Move with the stick$/, 'retro-blocks': /^Move with the stick$/,
  'word-block': /^A picks (letters|a letter)/, 'stickman-rope': /^Hold A to grab$/, 'glitch-dungeon': /^Stick$/,
  'pixel-gridiron': /^Pick with X Y LB RB RT, then A$/, 'laser-path': /^Press B to place a mirror$/, 'synthwave-tennis': /^Stick$/
};
const MADE_BY = { 'neon-chess': 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'water-sort': 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', 'laser-path': 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)' };
const KEY_NAMES = /\b(W A S D|WASD|Space|Enter|Esc|Shift|[Aa]rrow keys)\b|^[←→↑↓]$|← →/;
const BUTTONS = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, start: 9, up: 12, down: 13, left: 14, right: 15 };

function serve() {
  const dist = path.join(rootDir, 'dist');
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, ORIGIN).pathname);
    const own = /^\/games\/active\/[^/]+\/(index\.html)?$/.test(name);
    let file = own ? path.join(rootDir, name, name.endsWith('/') ? 'index.html' : '') : path.join(dist, name);
    if (!file.startsWith(rootDir)) { res.writeHead(404); res.end(); return; }
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      if (path.extname(name) || name.startsWith('/api/')) { res.writeHead(404, { 'Content-Type': 'application/json' }); res.end('{}'); return; }
      file = path.join(dist, 'index.html');
    }
    let body = fs.readFileSync(file);
    if (own) {
      const hook = 'window.__at = (code) => eval(code);';
      const html = body.toString('utf8');
      const wrapped = /^\(\(\) ?=> ?\{$/m.test(html);
      body = Buffer.from(wrapped ? html.replace(/^\(\(\) ?=> ?\{$/m, (m) => `${m} ${hook}`) : html.replace('</body>', `<script>${hook}</script></body>`));
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

const lines = [];
const shots = [];
async function shot(page, name) {
  const buf = await page.screenshot({ type: 'jpeg', quality: 45 });
  fs.writeFileSync(path.join(outDir, `${name}.jpg`), buf);
  shots.push([name, buf]);
}

async function withPad(browser, id = 'Test pad') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript((padId) => {
    window.__NEXORA_FIXED_SHARPNESS = true;
    // What a game writes while a controller plays it
    window.__said = new Set();
    const write = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
      if (this.globalAlpha > 0.05 && window.__said.size < 600 && document.documentElement.hasAttribute('data-pad')) window.__said.add(String(text));
      return write.call(this, text, ...rest);
    };
    if (window.top !== window) return;
    const make = (index) => ({ id: padId, index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
    const pads = [make(0)];
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pads });
    window.__second = () => pads.push(make(1));
    window.__press = (on, which = 0) => pads[which].buttons.forEach((b, i) => { b.pressed = on.includes(i); b.value = b.pressed ? 1 : 0; });
  }, id);
  const page = await context.newPage();
  // A controller is read once a frame, and a busy machine can take longer over a frame than the press lasts
  const looked = () => page.evaluate(() => new Promise((done) => { setTimeout(done, 3000); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))); }));
  const press = async (names, ms) => { await page.evaluate((on) => window.__press(on), names.map((n) => BUTTONS[n])); await page.waitForTimeout(ms); await looked(); };
  const tap = async (name, rest = 450) => { await press([name], 130); await press([], rest); };
  const plugIn = () => page.evaluate(() => { const e = new Event('gamepadconnected'); e.gamepad = navigator.getGamepads()[0]; window.dispatchEvent(e); });
  return { context, page, press, tap, plugIn };
}

/** From the home page to a game and back, search and windows included, without mouse or keyboard. */
async function site(browser) {
  const { context, page, press, tap, plugIn } = await withPad(browser);
  let step = 'a controller that is only plugged in changes nothing';
  // Looked at once the page has stopped gliding with the marker on it. A machine without a graphics card
  // glides in jumps, and the site itself looks again after 0.7 seconds, so up to 6 seconds
  const marker = () => page.evaluate(async () => {
    const onPage = () => { const r = document.querySelector('.gamepad-focused')?.getBoundingClientRect(); return !r || (r.bottom > 0 && r.top < innerHeight); };
    for (let i = 0, still = 0, y = -1; i < 60 && (still < 4 || !onPage()); i += 1) { await new Promise((done) => setTimeout(done, 100)); still = scrollY === y ? still + 1 : 0; y = scrollY; }
    const el = document.querySelector('.gamepad-focused');
    if (!el || !document.body.classList.contains('gamepad-mode-active')) return null;
    const card = el.closest('.game-card, .ugc-card') || el;
    const r = el.getBoundingClientRect();
    const ring = [el, card].some((x) => parseFloat(getComputedStyle(x).outlineWidth) >= 3 && getComputedStyle(x).outlineStyle !== 'none');
    return { what: `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${(el.getAttribute('aria-label') || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30)}`, ring, inView: r.bottom > 0 && r.top < innerHeight, card: el.matches('.game-card-link'), inWindow: Boolean(el.closest('[role="dialog"]')) };
  });
  try {
    await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
    await plugIn();
    await page.waitForTimeout(500);
    if (await marker()) throw new Error('the marker is on the page');
    step = 'the first press brings the marker';
    await tap('down');
    const first = await marker();
    if (!first?.ring || !first.inView) throw new Error(JSON.stringify(first));
    if (page.url() !== `${ORIGIN}/`) throw new Error('it opened something');
    step = 'down reaches the games';
    let at = first;
    for (let i = 0; i < 25 && !at?.card; i += 1) { await tap('down', 350); at = await marker(); if (!at?.ring || !at.inView) throw new Error(`lost: ${JSON.stringify(at)}`); }
    if (!at.card) throw new Error(`25 presses ended on ${at.what}`);
    await page.waitForTimeout(500);
    await shot(page, 'site-home');
    step = 'the shoulder button changes the kind';
    const kind = () => page.evaluate(() => document.querySelector('.filter-pills .category-pill-tab.active')?.dataset.cat);
    const was = await kind();
    await tap('RB', 600);
    if (await kind() === was) throw new Error(`still ${was}`);
    await shot(page, 'site-kind');
    await tap('LB', 600);
    if (await kind() !== was) throw new Error(`LB does not go back to ${was}`);
    step = 'Start opens the search, B closes it';
    await tap('start', 900);
    const found = await marker();
    if (!found?.inWindow) throw new Error(`the marker is not in it: ${JSON.stringify(found)}`);
    await shot(page, 'site-search');
    await tap('B', 700);
    if ((await marker())?.inWindow) throw new Error('the search is still open');
    step = 'A opens a game';
    at = await marker();
    for (let i = 0; i < 25 && !at?.card; i += 1) { await tap('down', 350); at = await marker(); }
    await tap('A', 1500);
    if (!/\/game\//.test(page.url())) throw new Error(`A on ${at?.what} leads to ${page.url()}`);
    step = 'the other pages';
    const seen = [];
    for (const where of ['/explore', '/favorites', '/me', '/category/puzzle']) {
      await page.evaluate((to) => { const a = document.createElement('a'); a.setAttribute('data-link', ''); a.href = to; document.body.appendChild(a); a.click(); a.remove(); }, where);
      await page.waitForTimeout(1200);
      await tap('down', 400);
      const on = await marker();
      if (!on?.ring || !on.inView) throw new Error(`${where}: ${JSON.stringify(on)}`);
      seen.push(`${where} ${on.what}`);
    }
    step = 'B goes home';
    await tap('B', 1000);
    if (new URL(page.url()).pathname !== '/') throw new Error(page.url());
    step = 'a made game keeps the controller until both shoulder buttons are pressed';
    await page.goto(`${ORIGIN}/cartridge/starter-cave-bat`, { waitUntil: 'networkidle' });
    await plugIn();
    await page.waitForTimeout(1200);
    const playing = page.url();
    for (const key of ['A', 'down', 'A', 'B']) await tap(key, 300);
    if (page.url() !== playing || await marker()) throw new Error(`the page took the buttons: ${page.url()} ${JSON.stringify(await marker())}`);
    const both = async () => { await press(['LB', 'RB'], 150); await press([], 500); };
    await both();
    const bar = await marker();
    if (!bar?.ring || !bar.inView) throw new Error(`nothing marked: ${JSON.stringify(bar)}`);
    await shot(page, 'site-made-game');
    await tap('left', 400);
    const beside = await marker();
    if (!beside || beside.what === bar.what) throw new Error(`the marker stays on ${bar.what}`);
    step = 'B hands it back to the game';
    await tap('B', 500);
    if (await marker() || !(await page.evaluate(() => document.activeElement?.id === 'nexora-cartridge-frame'))) throw new Error('the game does not have it');
    step = 'the way out of a made game';
    await both();
    // Along the bar to its left end, then up: the way back stands above it
    for (let i = 0, last = ''; i < 16; i += 1) { await tap('left', 250); const now = (await marker())?.what || ''; if (now === last) break; last = now; }
    for (let i = 0; i < 6 && !/All games/.test((await marker())?.what || ''); i += 1) await tap('up', 300);
    await tap('A', 1200);
    if (page.url() === playing) throw new Error(`still there, on ${JSON.stringify(await marker())}`);
    step = 'the mouse takes over';
    await page.mouse.move(300, 300);
    await page.mouse.move(340, 320);
    await page.waitForTimeout(200);
    if (await marker()) throw new Error('the marker stays');
    lines.push(`OK    the site itself, starting on "${first.what}"; ${seen.join('; ')}`);
    await context.close();
    return true;
  } catch (err) {
    await shot(page, 'site-stuck').catch(() => {});
    lines.push(`BAD   the site itself, ${step}: ${String(err.message || err).split('\n')[0].slice(0, 300)}`);
    await context.close();
    return false;
  }
}

/** A made game for two at one keyboard, with a controller for each of them. */
async function two(browser) {
  const { context, page, plugIn } = await withPad(browser);
  try {
    await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.openCartridgeStudio());
    await page.click('#byog-paste-btn');
    await page.fill('#byog-paste-text', fs.readFileSync(path.join(rootDir, 'tests/fixtures/games/tank-duel.html'), 'utf8'));
    await page.click('#byog-paste-form button[type="submit"]');
    await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
    await page.frameLocator('#nexora-cartridge-frame').locator('canvas').first().waitFor({ timeout: 12000 });
    const frame = await (await page.$('#nexora-cartridge-frame')).contentFrame();
    await page.evaluate(() => window.__second());
    await plugIn();
    await page.waitForTimeout(1000);
    const hold = async (which, names, until) => {
      await page.evaluate(([on, w]) => window.__press(on, w), [names.map((n) => BUTTONS[n]), which]);
      await frame.waitForFunction(until, null, { timeout: 6000 }).catch(() => {});
      await page.evaluate((w) => window.__press([], w), which);
      await page.waitForTimeout(150);
      return (await frame.evaluate(() => document.title)).split(' ');
    };
    const start = (await frame.evaluate(() => document.title)).split(' ');
    const one = await hold(0, ['right'], () => Number(document.title.split(' ')[0]) > 130);
    if (!(Number(one[0]) > 130) || one[1] !== start[1]) throw new Error(`the first controller: ${start} to ${one}`);
    const other = await hold(1, ['left'], () => Number(document.title.split(' ')[1]) < 670);
    if (!(Number(other[1]) < 670) || Math.abs(Number(other[0]) - Number(one[0])) > 12) throw new Error(`the second controller: ${one} to ${other}`);
    const shot1 = await hold(1, ['A'], () => Number(document.title.split(' ')[3]) > 0 || /:1/.test(document.title));
    if (!(Number(shot1[3]) > 0) && !/:1/.test(shot1[2])) throw new Error(`the second player cannot shoot: ${shot1}`);
    lines.push(`OK    two controllers in one made game: ${start.join(' ')} to ${shot1.join(' ')}`);
    await context.close();
    return true;
  } catch (err) {
    await shot(page, 'two-stuck').catch(() => {});
    lines.push(`BAD   two controllers in one made game: ${String(err.message || err).split('\n')[0].slice(0, 300)}`);
    await context.close();
    return false;
  }
}

/** Two people, built-in games: one controller handed over in chess, and one each in tennis. */
async function pair(browser) {
  let step = 'chess opens';
  const open = async (id, make) => {
    const pad = await withPad(browser, make);
    await pad.page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'load' });
    await pad.page.waitForSelector('#nexora-game-frame', { timeout: 15000 });
    const frame = await (await pad.page.$('#nexora-game-frame')).contentFrame();
    await frame.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 20000 });
    await pad.plugIn();
    await pad.page.waitForTimeout(900);
    return { ...pad, frame, at: (code) => frame.evaluate((c) => window.__at(c), code) };
  };
  let now = null;
  try {
    const chess = now = await open('neon-chess', MADE_BY['neon-chess']);
    await chess.page.evaluate(() => document.querySelector('.controls-diagram-card')?.scrollIntoView({ behavior: 'instant' }));
    const named = await chess.page.evaluate(() => [...document.querySelectorAll('.controls-diagram-card [data-pad-key]')].map((k) => k.textContent.trim()));
    if (!named.includes('✕') || named.includes('A')) throw new Error(`the page lists ${named.join(' ')} for a PlayStation pad`);
    await chess.page.evaluate(() => document.getElementById('nexora-game-frame').scrollIntoView({ behavior: 'instant', block: 'center' }));
    await chess.page.waitForTimeout(500);
    await chess.frame.click('#titleTwoBtn');
    await chess.page.waitForTimeout(1500);
    // Someone who scrolled down to read the buttons gets the game back with the first press
    await chess.page.evaluate(() => document.querySelector('.controls-diagram-card')?.scrollIntoView({ behavior: 'instant' }));
    await chess.page.waitForTimeout(400);
    const gameTop = () => chess.page.evaluate(() => Math.round(document.getElementById('nexora-game-frame').getBoundingClientRect().top));
    const away = await gameTop();
    await chess.tap('left', 200);
    await chess.tap('right', 1100);
    const back = await gameTop();
    if (away > -200 || back < -20 || back > 400) throw new Error(`a press left the game out of view: ${away} to ${back}`);
    for (const [who, way] of [['White', 'up'], ['Black', 'down'], ['White', 'up']]) {
      step = `${who} moves with the one controller`;
      const before = await chess.at('moveHistory.length');
      // On a busy machine a press lasts long enough to repeat, so the square is looked at, not counted
      const where = () => chess.at('currentTurn === BLACK ? p2CursorSquare : cursorSquare');
      const go = async (want) => {
        for (let i = 0; i < 24; i += 1) {
          const at = await where();
          if (at === want) return;
          const flip = await chess.at('viewFlip') ? -1 : 1;
          const down = (Math.floor(want / 8) - Math.floor(at / 8)) * flip, right = (want % 8 - at % 8) * flip;
          await chess.tap(down ? (down > 0 ? 'down' : 'up') : right > 0 ? 'right' : 'left', 150);
        }
        throw new Error(`the marker does not reach square ${want}, it is on ${await where()}`);
      };
      const from = [52, 12, 51][before], to = from + (way === 'up' ? -16 : 16);
      await go(from);
      // A busy machine can miss a press between two looks at the controller: a second one then
      for (let i = 0; i < 3 && await chess.at('selectedSquare') !== from; i += 1) await chess.tap('A', 400);
      await go(to);
      await chess.tap('A', 1600);
      if (await chess.at('moveHistory.length') !== before + 1) throw new Error(`no move from ${await chess.at('JSON.stringify([gameState, isPaused, cursorSquare, p2CursorSquare, currentTurn, selectedSquare])')}`);
    }
    await shot(chess.page, 'pair-chess');
    await chess.context.close();

    step = 'tennis with a controller each';
    const court = now = await open('synthwave-tennis');
    await court.page.evaluate(() => window.__second());
    await court.frame.click('#btn-mode-2p');
    await court.frame.click('#btn-start');
    await court.page.waitForTimeout(1500);
    const was = [await court.at('player1.x'), await court.at('player2.x')];
    const hold = async (which, name) => {
      await court.page.evaluate(([n, w]) => window.__press([n], w), [BUTTONS[name], which]);
      await court.page.waitForTimeout(700);
      await court.page.evaluate((w) => window.__press([], w), which);
      return [await court.at('player1.x'), await court.at('player2.x')];
    };
    const one = await hold(0, 'right');
    if (!(one[0] > was[0]) || one[1] !== was[1]) throw new Error(`the first controller: ${was} to ${one}`);
    const other = await hold(1, 'left'); // left on player 2's own half, seen from the far end
    if (!(other[1] > one[1])) throw new Error(`the second controller: ${one} to ${other}`);
    await shot(court.page, 'pair-tennis');
    lines.push(`OK    two people: chess with one controller, tennis with one each (${was.map(Math.round)} to ${other.map(Math.round)})`);
    await court.context.close();
    return true;
  } catch (err) {
    if (now) { await shot(now.page, 'pair-stuck').catch(() => {}); await now.context.close(); }
    lines.push(`BAD   two people: ${step}: ${String(err.message || err).split('\n')[0].slice(0, 300)}`);
    return false;
  }
}

/** Touge steered by leaning the phone, upright and on its side, with a yes asked for as an iPhone does. */
async function tilt(browser) {
  let page = null;
  const said = [];
  try {
    for (const [how, view, angle] of [['upright', { width: 390, height: 780 }, 0], ['sideways', { width: 780, height: 360 }, 90]]) {
      const context = await browser.newContext({ viewport: view, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      await context.addInitScript(([turned]) => {
        window.__NEXORA_FIXED_SHARPNESS = true;
        window.DeviceOrientationEvent = window.DeviceOrientationEvent || class extends Event {};
        window.DeviceOrientationEvent.requestPermission = async () => { window.__asked = (window.__asked || 0) + 1; return 'granted'; };
        // A real sensor speaks as soon as somebody listens, however slow this machine is
        const listen = window.addEventListener;
        window.addEventListener = function hear(type, ...rest) {
          listen.call(this, type, ...rest);
          if (type === 'deviceorientation') setTimeout(() => window.dispatchEvent(Object.assign(new Event(type), { alpha: 0, beta: 0.1, gamma: 0.1 })), 30);
        };
        Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { window.__awake = true; return { release: async () => { window.__awake = false; } }; } } });
        try { Object.defineProperty(screen.orientation, 'angle', { configurable: true, get: () => turned }); } catch (_) { /* its own angle */ }
      }, [angle]);
      page = await context.newPage();
      await page.goto(`${ORIGIN}/game/neon-drift-3d`, { waitUntil: 'load' });
      await page.waitForSelector('#nexora-game-frame', { timeout: 15000 });
      const frame = await (await page.$('#nexora-game-frame')).contentFrame();
      await frame.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 20000 });
      await page.waitForTimeout(800);
      const at = (code) => frame.evaluate((c) => window.__at(c), code);
      await frame.tap('#title-steer');
      await page.waitForTimeout(200);
      const label = await frame.locator('#title-steer').innerText();
      if (label !== 'Steer: Tilt' || !(await frame.evaluate(() => window.__asked === 1))) throw new Error(`${how}: the button says "${label}"`);
      await shot(page, `tilt-title-${how}`);
      await frame.tap('#btn-start');
      const lean = async (right) => {
        for (let i = 0; i < 14; i += 1) {
          await frame.evaluate(([deg, side]) => {
            const e = new Event('deviceorientation');
            Object.assign(e, side ? { alpha: 0, beta: deg, gamma: -60 } : { alpha: 0, beta: 40, gamma: deg * 1.3 });
            window.dispatchEvent(e);
          }, [right ? 18 : -18, angle === 90]);
          await page.waitForTimeout(80);
        }
        return at('tiltSteer');
      };
      await page.waitForTimeout(1200);
      const first = await lean(true);
      const x = await at('playerX');
      const then = await lean(false);
      const back = await at('playerX');
      if (!(first > 0.3 && then < -0.3 && back < x)) throw new Error(`${how}: leaning right gives ${first}, left ${then}, and the car goes from ${x} to ${back}`);
      if (!(await page.evaluate(() => window.__awake))) throw new Error(`${how}: the screen may go dark while somebody steers by tilting`);
      await shot(page, `tilt-drive-${how}`);
      await frame.tap('#pause-btn');
      await page.waitForTimeout(500);
      if (await page.evaluate(() => window.__awake)) throw new Error(`${how}: a paused game still keeps the screen on`);
      const cut = await frame.evaluate(() => [...document.querySelectorAll('#pause-menu button')].filter((b) => { const r = b.getBoundingClientRect(); return r.height && (r.top < 0 || r.bottom > innerHeight); }).map((b) => b.innerText));
      if (cut.length) throw new Error(`${how}: out of view on the pause card: ${cut.join(', ')}`);
      await shot(page, `tilt-pause-${how}`);
      said.push(`${how} ${first.toFixed(2)} and ${then.toFixed(2)}`);
      await context.close();
      page = null;
    }
    // The pinball table is nudged with a quick swipe over it; a slow finger only holds the flipper
    const context = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    page = await context.newPage();
    await page.goto(`${ORIGIN}/game/quantum-pinball`, { waitUntil: 'load' });
    await page.waitForSelector('#nexora-game-frame', { timeout: 15000 });
    const table = await (await page.$('#nexora-game-frame')).contentFrame();
    await table.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 20000 });
    await page.waitForTimeout(800);
    await table.tap('#startBtn');
    await page.waitForTimeout(700);
    const swipe = (pause) => table.evaluate(async (ms) => {
      const zone = document.getElementById('leftZone');
      const send = (type, x) => { const f = new Touch({ identifier: 5, target: zone, clientX: x, clientY: 300 }); zone.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [f], changedTouches: [f] })); };
      send('touchstart', 60);
      await new Promise((done) => { setTimeout(done, ms); });
      send('touchmove', 120);
      send('touchend', 120);
      return [window.__at('tiltWarnings'), window.__at('leftInput')];
    }, pause);
    const slow = await swipe(420);
    const quick = await swipe(40);
    if (slow[0] !== 0 || quick[0] !== 1 || quick[1]) throw new Error(`pinball: a slow finger gives ${slow}, a swipe ${quick}`);
    // Tennis: a flick to the net is topspin, away from it slice, and running sideways is neither
    await page.goto(`${ORIGIN}/game/synthwave-tennis`, { waitUntil: 'load' });
    await page.waitForSelector('#nexora-game-frame', { timeout: 15000 });
    const court = await (await page.$('#nexora-game-frame')).contentFrame();
    await court.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 20000 });
    await page.waitForTimeout(800);
    await court.tap('#btn-start');
    await page.waitForTimeout(900);
    const flick = (dx, dy) => court.evaluate(async ([right, down]) => {
      const pad = window.__at('canvas');
      window.__at('flicked.p1 = null');
      const send = (type, k) => { const f = new Touch({ identifier: 7, target: pad, clientX: 180 + right * k, clientY: 330 + down * k }); pad.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [f], changedTouches: [f] })); };
      send('touchstart', 0);
      await new Promise((done) => { setTimeout(done, 20); });
      send('touchmove', 0.5);
      send('touchmove', 1);
      send('touchend', 1);
      return window.__at("flickSpin('p1')");
    }, [dx, dy]);
    const spins = [await flick(4, -70), await flick(4, 70), await flick(90, 12)];
    await court.evaluate(() => window.__at('hint.shotsOn = true, hint.shotsTimer = 5'));
    await page.waitForTimeout(700);
    await shot(page, 'flick-tennis');
    if (spins.join() !== '1,-1,0') throw new Error(`tennis: flicks up, down and sideways give ${spins}`);
    await context.close();
    page = null;
    lines.push(`OK    phone in hand: Touge steered by tilting it, ${said.join(', ')}; a swipe nudges the pinball table; a flick spins the tennis ball`);
    return true;
  } catch (err) {
    if (page) { await shot(page, 'tilt-stuck').catch(() => {}); await page.context().close(); }
    lines.push(`BAD   phone in hand: ${String(err.message || err).split('\n')[0].slice(0, 300)}`);
    return false;
  }
}

// Two arrows under one thumb: the button to start, the arrows, what holds while they do, and what brings them on screen
const ARROWS = {
  'neon-knight': ['#startBtn', '#mbL', '#mbR', '[tLeft, tRight]'],
  'glitch-dungeon': ['#btnPlay', '#tbL', '#tbR', '[tL, tR]'],
  'cyber-drifter-2099': ['#startBtn', '#btn-left', '#btn-right', '[input.left, input.right]'],
  'retro-blocks': ['#btn-play', '#m-left', '#m-right', '[Boolean(keysDown.left), Boolean(keysDown.right)]'],
  'pixel-gridiron': ['#title-play', '#mbLeft', '#mbRight', '[mobileSteer < 0, mobileSteer > 0]', 'mobileInPlay.style.setProperty("display", "flex", "important"), mobileInPlay.style.zIndex = 500']
};

/** A real finger slides from the left arrow to the right one and up again; Aegis Rampart also dives from a jump. */
async function thumb(browser) {
  const wrong = [];
  await Promise.all(Object.entries(ARROWS).map(async ([id, [start, left, right, held, before]]) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    try {
      await page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'load' });
      await page.waitForSelector('#nexora-game-frame', { timeout: 20000 });
      const frame = await (await page.$('#nexora-game-frame')).contentFrame();
      await frame.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 25000 });
      await page.waitForTimeout(800);
      const at = (code) => frame.evaluate((c) => window.__at(c), code);
      await frame.tap(start);
      await page.waitForTimeout(1200);
      if (before) await at(before);
      const middle = async (sel) => { const b = await (await frame.waitForSelector(sel, { state: 'visible', timeout: 8000 })).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
      const [a, b] = [await middle(left), await middle(right)];
      const finger = await context.newCDPSession(page);
      const touch = (type, at2) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: at2 ? [{ x: at2.x, y: at2.y, id: 1 }] : [] });
      const seen = [];
      const look = async () => { await page.waitForTimeout(60); seen.push((await at(held)).map(Number).join('')); };
      await touch('touchStart', a); await look();
      for (let k = 1; k <= 6; k += 1) await touch('touchMove', { x: a.x + (b.x - a.x) * k / 6, y: a.y + (b.y - a.y) * k / 6 });
      await look();
      if (id === 'neon-knight') await shot(page, 'thumb-knight');
      await touch('touchEnd'); await look();
      if (seen.join() !== '10,01,00') wrong.push(`${id} holds ${seen.join(', then ')}`);
      if (id === 'neon-knight') {
        await frame.tap('#mbJump');
        await page.waitForTimeout(260);
        await frame.tap('#mbDown');
        if (!(await at('player.isPlunging || player.squash < 0.95'))) wrong.push('neon-knight does not dive from a jump');
      }
    } catch (err) {
      wrong.push(`${id}: ${String(err.message || err).split('\n')[0].slice(0, 160)}`);
    } finally { await context.close(); }
  }));
  lines.push(wrong.length ? `BAD   a thumb on the arrows: ${wrong.join('; ')}` : `OK    a thumb slides from arrow to arrow in ${Object.keys(ARROWS).length} games, and a jump ends in a dive`);
  return !wrong.length;
}

async function play(browser, id) {
  const [script, probe, want] = PLAY[id];
  const { context, page, press, tap, plugIn } = await withPad(browser, MADE_BY[id]);
  let step = 'open';
  try {
    await page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'load' });
    await page.waitForSelector('#nexora-game-frame', { timeout: 15000 });
    const frame = await (await page.$('#nexora-game-frame')).contentFrame();
    await frame.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 20000 });
    await plugIn();
    await page.waitForTimeout(900);

    step = 'A starts the game';
    const running = () => frame.evaluate(() => Boolean(window.NexoraSDK._isGameplayRunning));
    let presses = 0;
    while (!(await running()) && presses < 3) { presses += 1; await tap('A', 900); }
    if (!(await running())) throw new Error('three presses of A did not start it');

    const pageSays = () => frame.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim().replace(/\s+/g, ' ')).filter(Boolean));
    const read = await pageSays();
    // Some first hints wait for the pieces to settle or a wave's name to go: read them before playing on
    if (SAYS[id] && !read.some((t) => SAYS[id].test(t))) {
      await frame.waitForFunction((src) => [...window.__said].some((t) => new RegExp(src).test(t)), SAYS[id].source, { timeout: 9000 }).catch(() => {});
    }

    step = 'the buttons play';
    const was = await frame.evaluate((p) => window.__at(p), probe);
    for (let i = 0; i < script.length; i += 2) await press(script[i], script[i + 1]);
    const now = await frame.evaluate((p) => window.__at(p), probe);
    await press([], 250);
    // eslint-disable-next-line no-new-func
    if (!new Function('was', 'now', `return ${want};`)(was, now)) throw new Error(`${probe} went from ${was} to ${now}`);

    step = 'the hints name the controller';
    read.push(...await pageSays(), ...await frame.evaluate(() => [...window.__said]));
    const keyed = read.filter((t) => KEY_NAMES.test(t));
    if (keyed.length) throw new Error(`speaks of keys: ${[...new Set(keyed)].slice(0, 4).join(' / ')}`);
    if (SAYS[id] && !read.some((t) => SAYS[id].test(t))) throw new Error(`no ${SAYS[id]} in: ${[...new Set(read)].slice(0, 14).join(' / ').slice(0, 220)}`);

    step = 'Start opens the menu';
    await tap('start', 700);
    const menu = () => frame.evaluate(() => { const s = window.NexoraSDK; return s._padMenuOpen() ? s._padButtons().map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24)) : []; });
    let items = await menu();
    if (!items.length) { await tap('start', 900); items = await menu(); } // a busy test machine can sleep through one short press
    if (items.length < 2) throw new Error(`no menu after Start (${items.join(', ') || 'nothing to press'})`);
    const counts = () => frame.evaluate(() => Boolean(window.NexoraSDK._isGameplayRunning));
    if (await counts()) throw new Error('the page is not told of the pause and goes on counting the time');
    await tap('down', 200);
    await tap('down', 300);
    const on = await frame.evaluate(() => { const m = document.querySelector('.nx-pad-on'); return m ? (m.innerText || m.getAttribute('aria-label') || '').trim().slice(0, 24) : ''; });
    if (!on) throw new Error('the stick marks no button in the menu');
    await shot(page, id);

    if (await page.evaluate(() => (document.querySelector('.main-viewport')?.scrollTop || 0) + window.scrollY) > 4) throw new Error('walking the menu scrolled the page');
    if (await page.evaluate(() => /Keys now move/.test(document.querySelector('.toast-container')?.innerText || ''))) throw new Error('Start handed the keyboard to the page');

    step = 'B goes back to the game';
    // A second press while a slow machine still draws the card away would open it again: look for two seconds first
    const shut = async () => { for (let k = 0; k < 20; k++) { if (!(await menu()).length) return true; await page.waitForTimeout(100); } return false; };
    await tap('B', 500);
    if (!await shut()) { await tap('B', 500); await shut(); } // a busy test machine can sleep through one short press
    if ((await menu()).length) throw new Error('the menu is still open');
    if (!(await counts())) throw new Error('the page is not told that the game goes on');

    step = 'the keyboard: Esc pauses, Esc goes on, Esc and Enter go on';
    // Presses a key and says whether the menu is open afterwards: at once when it changed, after two seconds when it stayed as it was
    const esc = async (key) => { const was = (await menu()).length > 0; await page.keyboard.press(key); await page.waitForTimeout(600); for (let k = 0; k < 14 && key === 'Escape' && ((await menu()).length > 0) === was; k++) await page.waitForTimeout(100); return (await menu()).length > 0; };
    await page.evaluate(() => document.getElementById('nexora-game-frame').focus());
    if (!(await esc('Escape')) && !(await esc('Escape'))) throw new Error('Esc opens no menu'); // the first may drop a picked tube
    if (await esc('Escape')) throw new Error('Esc again does not go on');
    if (!(await esc('Escape'))) throw new Error('Esc opens no menu the second time');
    if (await esc('Enter')) throw new Error('Enter on Resume does not go on');
    step = 'Tab and Enter work a button in the menu';
    if (!(await esc('Escape'))) throw new Error('Esc opens no menu the third time');
    const at = () => frame.evaluate(() => { const b = document.activeElement; return `${b?.id || ''} ${(b?.innerText || b?.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')}`; });
    let sound = '';
    const stops = (await menu()).length; // every button of the menu is reached within one round
    for (let i = 0; i <= stops && !/sound/i.test(sound); i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(60); sound = await at(); }
    if (!/sound/i.test(sound)) throw new Error(`Tab does not reach Sound, it stands on "${sound}"`);
    if (!(await esc('Enter'))) throw new Error('Enter on Sound closed the menu');
    const flipped = await at();
    if (flipped === sound || !/sound/i.test(flipped)) throw new Error(`Enter on "${sound}" left "${flipped}"`);
    await esc('Space');
    if (await at() !== sound) throw new Error(`Space did not turn it back: "${await at()}"`);
    if (await esc('Escape')) throw new Error('Esc does not close the menu after Tab');
    if (await page.getAttribute('#ctrl-mute-btn', 'aria-pressed') === 'true') throw new Error('Enter muted the page');
    if (/^(neon-drift-3d|neon-knight|pixel-gridiron|retro-blocks|cyber-drifter-2099|quantum-pinball)$/.test(id)) {
      step = 'Shift with S stays in the game';
      await page.keyboard.press('Shift+S');
      await page.waitForTimeout(400);
      if (await page.evaluate(() => { const m = document.getElementById('share-card-modal'); return Boolean(m && !m.classList.contains('hidden') && m.getBoundingClientRect().height > 0); })) throw new Error('the share window opened during play');
    }
    lines.push(`OK    ${id}  A x${presses}, ${probe} ${was} to ${now}, menu: ${items.join(' / ')}, marked "${on}"`);
    await context.close();
    return true;
  } catch (err) {
    await shot(page, `${id}-stuck`).catch(() => {});
    lines.push(`BAD   ${id}  ${step}: ${String(err.message || err).split('\n')[0].slice(0, 260)}`);
    await context.close();
    return false;
  }
}

const LEFT_OPEN = {
  'neon-chess': ["startGame('ai'); for (let i = 0; i < 4; i += 1) applyMove(getLegalMovesForPosition(board, currentTurn, castlingRights, enPassantSquare)[3])", '#playBtn', '#titleNewBtn', 'moveHistory.join(" ")'],
  'cyber-rogue': ["startGame(); floorNumber = 3; score = 870; generateFloor(3); enemies.forEach((e) => { e.actionIntent = null; }); executeTurn()", '#btn-play', '#btn-title-new', '[floorNumber, score, turnCount, player.hp].join()'],
  'retro-blocks': ["setPlayMode('marathon'); resetGame(); for (let i = 0; i < 6; i += 1) hardDrop()", '#btn-play', '#btn-title-new', '[score, piecesUsed, grid.flat().filter(Boolean).length].join()'],
  'word-block': ["startNewGame(); grid.forEach((row) => row.forEach((x, c) => { x.char = 'CATSCATS'[c % 8]; })); selectedPath = [0, 1, 2].map((c) => ({ r: 0, c })); submitSelectedWord()", '#startGameBtn', '#newGameBtn', '[score, movesRemaining, wordsFoundCount].join()'],
  'laser-path': ["unlockedLevels = 3; levelStars[0] = levelStars[1] = 2; store.set('laser_path_unlocked', 3); store.set('laser_path_stars', levelStars.slice()); startRun(2, false)", '#startBtn', null, '[isEndlessMode, currentLevelIdx].join()'],
  'water-sort': ["maxUnlockedLevel = 3; store.set('max_level', 3); startLevel(3); { const [src, dst] = Object.values(solveTubes(tubes)[0]); activePour = { src, dst, count: 1, color: tubes[src].at(-1) }; finishPour(); keepLevel(); }", '#btn-start', null, '[currentLevel, levelMoves].join()']
};

/** A game left in the middle offers to go on when it is opened again, in German on the narrowest phone, and does. */
async function goesOn(browser) {
  const wrong = [];
  await Promise.all(Object.entries(LEFT_OPEN).map(async ([id, [begin, goOn, fresh, state]]) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
    await context.addInitScript(() => { try { localStorage.setItem('nexora_locale', 'de'); } catch (_) {} });
    const page = await context.newPage();
    const open = async () => {
      await page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'load' });
      await page.waitForSelector('#nexora-game-frame', { timeout: 20000 });
      const frame = await (await page.$('#nexora-game-frame')).contentFrame();
      await frame.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 25000 });
      await page.waitForTimeout(900);
      return frame;
    };
    try {
      let frame = await open();
      await frame.evaluate((c) => { window.__at(c); }, begin);
      await page.waitForTimeout(1500);
      const was = await frame.evaluate((c) => window.__at(c), state);
      await page.goto(`${ORIGIN}/about`, { waitUntil: 'load' });
      frame = await open();
      await shot(page, `goes-on-${id}`);
      const label = (await frame.textContent(goOn)).trim();
      if (!/^Weiter/.test(label)) wrong.push(`${id} offers "${label}"`);
      const out = await frame.evaluate((all) => all.filter(Boolean).filter((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return !r.width || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight; }), [goOn, fresh]);
      if (out.length) wrong.push(`${id} has ${out.join(', ')} out of view`);
      const under = await frame.evaluate((sel) => { const q = document.querySelector(sel).getBoundingClientRect(); const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return e ? `${e.tagName}#${e.id}.${e.className}` : 'nothing'; }, goOn);
      await frame.tap(goOn, { force: true }); // it breathes, and a check would wait for it to stand still
      await page.waitForTimeout(900);
      const now = await frame.evaluate((c) => window.__at(c), state);
      if (!was || now !== was) {
        const how = await frame.evaluate((sel) => `${document.body.className}, button ${document.querySelector(sel).checkVisibility?.({ opacityProperty: true }) ? 'still there' : 'gone'}`, goOn);
        wrong.push(`${id} was at ${was} and goes on at ${now} (${how}; the finger met ${under})`);
        await shot(page, `goes-on-${id}-stuck`);
      }
    } catch (err) {
      wrong.push(`${id}: ${String(err.message || err).split('\n')[0].slice(0, 160)}`);
      await shot(page, `goes-on-${id}-stuck`).catch(() => {});
    } finally { await context.close(); }
  }));
  lines.push(wrong.length ? `BAD   a game left open: ${wrong.join('; ')}` : `OK    ${Object.keys(LEFT_OPEN).length} games left in the middle go on where they stood`);
  return !wrong.length;
}

const REACHED = {
  'laser-path': ["store.set('laser_path_unlocked', 5); store.set('laser_path_stars', [3, 2, 1, 2].concat(Array(20).fill(0)))", '#startBtn', 'currentLevelIdx', 4],
  'water-sort': ["store.set('max_level', 5)", '#btn-start', 'currentLevel', 5],
  'draw-to-smash': ["store.set('dts_unlocked_level', '4'); [0, 1, 2].forEach((i) => store.set('dts_lvl_stars_' + i, '2'))", '#btn-play-game', 'currentLevelIdx', 3],
  'glitch-dungeon': ["Storage.set('run', { room: 6, deaths: 4, time: 90 })", '#btnPlay', 'currentRoom', 6],
  'grid-overload': ["Storage.set('swarm_depth_open', 3); Storage.set('swarm_depth_pick', 2)", '#startBtn', 'depthRun', 2],
  'neon-knight': ["Storage.set('aegis_rampart_open', 3); Storage.set('aegis_rampart_pick', 2)", '#startBtn', 'rampartPick', 2],
  'synthwave-tennis': ["store.set('tour_step', 3)", '#btn-start', 'tourStep', 3],
  'pixel-gridiron': ["Storage.set('pixel_gridiron_week', 3)", '#title-play', 'seasonWeek', 3],
  'quantum-pinball': ["store.set('quantum_pinball_step', 4)", '#startBtn', 'missionIdx', 4],
  'retro-blocks': ["store.set('mode', 'stages'); store.set('stage_open', 4); store.set('stage_sel', 3)", '#btn-play', 'stageIdx', 3]
};

/** The level, room, week or stage a player has reached is where Play goes on at the next visit, on the site itself. */
async function reached(browser) {
  const wrong = [];
  const todo = Object.entries(REACHED);
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (todo.length) {
      const [id, [save, play, state, want]] = todo.shift();
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
      const page = await context.newPage();
      const open = async () => {
        await page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'load' });
        await page.waitForSelector('#nexora-game-frame', { timeout: 20000 });
        const frame = await (await page.$('#nexora-game-frame')).contentFrame();
        await frame.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 25000 });
        await page.waitForTimeout(1000);
        return frame;
      };
      try {
        await (await open()).evaluate((c) => { window.__at(c); }, save);
        await page.waitForTimeout(1200);
        await page.goto(`${ORIGIN}/about`, { waitUntil: 'load' });
        const frame = await open();
        await frame.click(play, { force: true });
        await page.waitForTimeout(1200);
        const now = await frame.evaluate((c) => window.__at(c), state);
        if (now !== want) { wrong.push(`${id} has reached ${want} and plays ${now}`); await shot(page, `reached-${id}`); }
      } catch (err) {
        wrong.push(`${id}: ${String(err.message || err).split('\n')[0].slice(0, 160)}`);
        await shot(page, `reached-${id}`).catch(() => {});
      } finally { await context.close(); }
    }
  }));
  lines.push(wrong.length ? `BAD   the level a player has reached: ${wrong.join('; ')}` : `OK    ${Object.keys(REACHED).length} games go on at the level, room, week or stage the player has reached`);
  return !wrong.length;
}

/** Every title screen and pause menu on the narrowest phone, in the two languages with the longest words: all buttons in view, no word cut. */
async function narrow(browser) {
  const wrong = [];
  const todo = GAMES_DATABASE.flatMap((g) => ['de', 'fr'].map((lang) => [g.id, lang]));
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (todo.length) {
      const [id, lang] = todo.shift();
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
      await context.addInitScript((l) => { try { localStorage.setItem('nexora_locale', l); } catch (_) {} }, lang);
      const page = await context.newPage();
      try {
        await page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'load' });
        await page.waitForSelector('#nexora-game-frame', { timeout: 20000 });
        const frame = await (await page.$('#nexora-game-frame')).contentFrame();
        await frame.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent, null, { timeout: 25000 });
        await page.waitForTimeout(1100);
        const misfits = () => frame.evaluate(() => [...document.querySelectorAll('button')].filter((b) => {
          const s = getComputedStyle(b), r = b.getBoundingClientRect();
          return r.width && r.height && s.visibility !== 'hidden' && b.checkVisibility?.({ opacityProperty: true }) !== false;
        }).filter((b) => {
          const r = b.getBoundingClientRect(), strip = b.closest('[class*="row"], [class*="list"], [class*="strip"]');
          const slides = strip && strip.scrollWidth > strip.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(strip).overflowX);
          let rolls = b.parentElement;
          while (rolls && !(rolls.scrollHeight > rolls.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(rolls).overflowY))) rolls = rolls.parentElement;
          const words = document.createRange();
          words.selectNodeContents(b);
          const badge = [...b.children].some((x) => getComputedStyle(x).position === 'absolute' && x.getClientRects().length); // a count on the corner may stick out
          const w = badge ? r : words.getBoundingClientRect();
          return !b.classList.contains('sr-only') && ((!slides && (r.left < -1 || r.right > innerWidth + 1 || (!rolls && r.bottom > innerHeight + 1))) || (w.width > 0 && (w.left < r.left - 1 || w.right > r.right + 1)));
        }).map((b) => (b.id || b.textContent).trim().slice(0, 24)));
        const out = await misfits();
        if (out.length) wrong.push(`${id} ${lang}: ${out.join(', ')}`);
        if (out.length || lang === 'de') await shot(page, `narrow-${lang}-${id}`);
        // The largest button is Play; then the pause menu, which holds the most words
        await frame.evaluate(() => {
          const size = (b) => { const q = b.getBoundingClientRect(); return b.checkVisibility?.({ opacityProperty: true }) === false || getComputedStyle(b).visibility === 'hidden' ? 0 : q.width * q.height; };
          [...document.querySelectorAll('button')].sort((a, b) => size(b) - size(a))[0].click();
        });
        await page.waitForTimeout(1300);
        const running = await misfits();
        // Words that lie on other words: a dial over the score
        const atop = await frame.evaluate(() => {
          const words = [...document.querySelectorAll('body *')].filter((x) => {
            if (![...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || /^(SCRIPT|STYLE)$/.test(x.tagName) || x.classList.contains('sr-only')) return false;
            const r = x.getBoundingClientRect();
            return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && x.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false;
          }).map((x) => { const range = document.createRange(); range.selectNodeContents(x); return [x, range.getBoundingClientRect()]; });
          const out = [];
          words.forEach(([a, p], i) => words.slice(i + 1).forEach(([b, q]) => {
            if (a.contains(b) || b.contains(a)) return;
            const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
            // The box of a word is taller than its letters: nearly half of the smaller one has to be covered; the large 3, 2, 1 before a race lies over everything on purpose
            if (w > 3 && h > Math.min(p.height, q.height) * 0.4 && !a.closest(".callout") && !b.closest(".callout")) out.push(`"${a.textContent.trim().slice(0, 14)}" and "${b.textContent.trim().slice(0, 14)}"`);
          }));
          return out.slice(0, 4);
        });
        if (atop.length) wrong.push(`${id} ${lang} in play, words on words: ${atop.join(', ')}`);
        if (atop.length || lang === 'de') await shot(page, `narrow-run-${lang}-${id}`);
        if (running.length) { wrong.push(`${id} ${lang} in play: ${running.join(', ')}`); await shot(page, `narrow-play-${lang}-${id}`); }
        // By the button on the screen: a key would call up the layout for keyboards
        const pressed = await frame.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /pause|menu/i.test(`${x.id} ${x.getAttribute('aria-label')}`) && x.getBoundingClientRect().width && getComputedStyle(x).visibility !== 'hidden'); b?.click(); return Boolean(b); });
        if (!pressed) await page.keyboard.press('Escape');
        await page.waitForTimeout(700);
        const more = await misfits();
        if (more.length) wrong.push(`${id} ${lang} paused: ${more.join(', ')}`);
        if (more.length || lang === 'de') await shot(page, `narrow-pause-${lang}-${id}`);
        if (lang === 'de') {
          // The card at the end of a run, with words as long as they get
          await frame.evaluate(() => window.NexoraScreens?.close?.(true));
          const ended = await frame.evaluate(() => window.NexoraScreens?.end && (window.NexoraScreens.end({
            outcome: 'win', kicker: 'Alpen-Serpentinen', title: 'Neue Bestleistung', line: 'Noch 1.240 Punkte bis zur Silbermedaille',
            stars: 3, score: 1248000, best: 902000, newBest: true, stats: [['Zeit', '12:42'], ['Kombination', 'x18'], ['Genauigkeit', '100 %']],
            primary: { label: 'Nächstes Level', run: () => {} }, secondary: [{ label: 'Neu starten', run: () => {} }, { label: 'Hauptmenü', run: () => {} }]
          }), true)).catch(() => false);
          if (ended) {
            await page.waitForTimeout(2000);
            const last = await misfits();
            if (last.length) wrong.push(`${id} ${lang} at the end: ${last.join(', ')}`);
            const low = await frame.evaluate(() => { const b = document.querySelector('.nx-btn--primary'), c = document.querySelector('.nx-card'); return b && c ? Math.round(b.getBoundingClientRect().bottom - Math.min(innerHeight, c.getBoundingClientRect().bottom)) : 0; });
            if (low > 0) wrong.push(`${id} ${lang} at the end: the main button hangs ${low} pixels out of view`);
            await shot(page, `narrow-end-${lang}-${id}`);
          }
        }
      } catch (err) {
        wrong.push(`${id} ${lang}: ${String(err.message || err).split('\n')[0].slice(0, 120)}`);
      } finally { await context.close(); }
    }
  }));
  lines.push(wrong.length ? `BAD   on a 320 pixel phone: ${wrong.join('; ')}` : 'OK    all titles and pause menus fit a 320 pixel phone in German and French');
  return !wrong.length;
}

/** A dungeon room built with a controller alone: a part is fetched, walked into place, put down, and the room is tried. */
async function rooms(browser) {
  const { context, page, tap, plugIn } = await withPad(browser);
  let step = 'the maker opens';
  try {
    await page.goto(`${ORIGIN}/game/glitch-dungeon?build=1`, { waitUntil: 'load' });
    await page.waitForSelector('#nexora-game-frame', { timeout: 15000 });
    const frame = await (await page.$('#nexora-game-frame')).contentFrame();
    await frame.waitForFunction(() => window.__at && window.__at('state') === 'make', null, { timeout: 20000 });
    await plugIn();
    await page.waitForTimeout(900);
    const at = (code) => frame.evaluate((c) => window.__at(c), code);
    const on = () => frame.evaluate(() => (document.activeElement?.innerText || '').trim());
    const walk = async (label, ways) => {
      for (const way of ways) for (let i = 0; i < 24; i += 1) {
        const was = await on();
        if (was === label) return;
        await tap(way, 160);
        if (await on() === was && i > 1) break; // the end of the row
      }
      if (await on() !== label) throw new Error(`the marker stops at "${await on()}", not at "${label}"`);
    };
    step = 'Spikes are fetched';
    await walk('Spikes', ['up', 'left', 'right']);
    await tap('A', 400);
    const before = JSON.parse(await at('JSON.stringify([parts.length, ...parts[picked]])'));
    await shot(page, 'pad-room-maker');
    step = 'the stick moves them';
    await tap('left', 250);
    await tap('down', 250);
    const after = JSON.parse(await at('JSON.stringify([parts.length, ...parts[picked]])'));
    if (!(after[2] < before[2] && after[3] > before[3])) throw new Error(`${before} to ${after}`);
    step = 'A puts them down';
    await tap('A', 500);
    if (await at('!!byKeys') || await on() !== 'Spikes') throw new Error(`the marker is on "${await on()}"`);
    step = 'the room is tried';
    await walk('Try it', ['down', 'left', 'right']);
    await tap('A', 900);
    if (await at('state') !== 'play') throw new Error(await at('state'));
    lines.push(`OK    a dungeon room built with a controller: spikes from ${before.slice(2, 4)} to ${after.slice(2, 4)}`);
    await context.close();
    return true;
  } catch (err) {
    await shot(page, 'pad-room-stuck').catch(() => {});
    lines.push(`BAD   a dungeon room built with a controller, ${step}: ${String(err.message || err).split('\n')[0].slice(0, 300)}`);
    await context.close();
    return false;
  }
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
const server = await serve();
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const queue = GAMES_DATABASE.map((g) => g.id).filter((id) => !ONLY.length || ONLY.includes(id));
const unknown = queue.filter((id) => !PLAY[id]);
let bad = unknown.length;
for (const id of unknown) lines.push(`BAD   ${id}  has no controller turn in this check`);
const work = queue.filter((id) => PLAY[id]);
await Promise.all([0, 1].map(async () => { while (work.length) if (!(await play(browser, work.shift()))) bad += 1; }));
if (!ONLY.length) for (const ok of await Promise.all([site(browser), two(browser), pair(browser), tilt(browser), thumb(browser), goesOn(browser), reached(browser), rooms(browser)])) if (!ok) bad += 1;
if (!ONLY.length && !(await narrow(browser))) bad += 1;
await browser.close();
server.close();
for (const l of lines.sort()) console.log(l);
if (INLINE) for (const [name, buf] of shots) console.log(`=====INLINE-JPEG ${name} BEGIN=====\n${buf.toString('base64')}\n=====INLINE-JPEG ${name} END=====`);
console.log(bad ? `\n${bad} things do not work with a controller.` : '\nEvery game, and the site around them, works with a controller.');
process.exitCode = bad ? 1 : 0; // no hard exit: the pictures are still on their way to the log
