/**
 * Plays all 16 built-in games through the site with a controller only: A on the start screen, a short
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

async function play(browser, id) {
  const [script, probe, want] = PLAY[id];
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(() => {
    window.__NEXORA_FIXED_SHARPNESS = true;
    if (window.top !== window) return;
    const pad = { id: 'Test pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    window.__press = (on) => pad.buttons.forEach((b, i) => { b.pressed = on.includes(i); b.value = b.pressed ? 1 : 0; });
  });
  const page = await context.newPage();
  const press = async (names, ms) => { await page.evaluate((on) => window.__press(on), names.map((n) => BUTTONS[n])); await page.waitForTimeout(ms); };
  const tap = async (name, rest = 450) => { await press([name], 130); await press([], rest); };
  let step = 'open';
  try {
    await page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'load' });
    await page.waitForSelector('#nexora-game-frame', { timeout: 15000 });
    const frame = await (await page.$('#nexora-game-frame')).contentFrame();
    await frame.waitForFunction(() => window.NexoraSDK && window.NexoraSDK._gameReadySent && window.__at, null, { timeout: 20000 });
    await page.evaluate(() => { const e = new Event('gamepadconnected'); e.gamepad = navigator.getGamepads()[0]; window.dispatchEvent(e); });
    await page.waitForTimeout(900);

    step = 'A starts the game';
    const running = () => frame.evaluate(() => Boolean(window.NexoraSDK._isGameplayRunning));
    let presses = 0;
    while (!(await running()) && presses < 3) { presses += 1; await tap('A', 900); }
    if (!(await running())) throw new Error('three presses of A did not start it');

    step = 'the buttons play';
    const was = await frame.evaluate((p) => window.__at(p), probe);
    for (let i = 0; i < script.length; i += 2) await press(script[i], script[i + 1]);
    const now = await frame.evaluate((p) => window.__at(p), probe);
    await press([], 250);
    // eslint-disable-next-line no-new-func
    if (!new Function('was', 'now', `return ${want};`)(was, now)) throw new Error(`${probe} went from ${was} to ${now}`);

    step = 'Start opens the menu';
    await tap('start', 700);
    const menu = () => frame.evaluate(() => { const s = window.NexoraSDK; return s._padMenuOpen() ? s._padButtons().map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24)) : []; });
    let items = await menu();
    if (!items.length) { await tap('start', 900); items = await menu(); } // a busy test machine can sleep through one short press
    if (items.length < 2) throw new Error(`no menu after Start (${items.join(', ') || 'nothing to press'})`);
    await tap('down', 200);
    await tap('down', 300);
    const on = await frame.evaluate(() => { const m = document.querySelector('.nx-pad-on'); return m ? (m.innerText || m.getAttribute('aria-label') || '').trim().slice(0, 24) : ''; });
    if (!on) throw new Error('the stick marks no button in the menu');
    await shot(page, id);

    if (await page.evaluate(() => (document.querySelector('.main-viewport')?.scrollTop || 0) + window.scrollY) > 4) throw new Error('walking the menu scrolled the page');
    if (await page.evaluate(() => /Keys now move/.test(document.querySelector('.toast-container')?.innerText || ''))) throw new Error('Start handed the keyboard to the page');

    step = 'B goes back to the game';
    await tap('B', 700);
    if ((await menu()).length) throw new Error('the menu is still open');

    step = 'the keyboard: Esc pauses, Esc goes on, Esc and Enter go on';
    const esc = async (key) => { await page.keyboard.press(key); await page.waitForTimeout(600); return (await menu()).length > 0; };
    await page.evaluate(() => document.getElementById('nexora-game-frame').focus());
    if (!(await esc('Escape')) && !(await esc('Escape'))) throw new Error('Esc opens no menu'); // the first may drop a picked tube
    if (await esc('Escape')) throw new Error('Esc again does not go on');
    if (!(await esc('Escape'))) throw new Error('Esc opens no menu the second time');
    if (await esc('Enter')) throw new Error('Enter on Resume does not go on');
    step = 'Tab and Enter work a button in the menu';
    if (!(await esc('Escape'))) throw new Error('Esc opens no menu the third time');
    const at = () => frame.evaluate(() => { const b = document.activeElement; return `${b?.id || ''} ${(b?.innerText || b?.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')}`; });
    let sound = '';
    for (let i = 0; i < 9 && !/sound/i.test(sound); i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(60); sound = await at(); }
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
await browser.close();
server.close();
for (const l of lines.sort()) console.log(l);
if (INLINE) for (const [name, buf] of shots) console.log(`=====INLINE-JPEG ${name} BEGIN=====\n${buf.toString('base64')}\n=====INLINE-JPEG ${name} END=====`);
console.log(bad ? `\n${bad} games do not play with a controller.` : '\nEvery game plays with a controller.');
process.exitCode = bad ? 1 : 0; // no hard exit: the pictures are still on their way to the log
