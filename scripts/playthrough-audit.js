/**
 * Real playthrough of NexoraPlay against the real edge API.
 *
 * Unlike scripts/visual-browser-audit.js (which answers /api/* from fixtures), this starts
 * `wrangler pages dev` on the built dist/ with a local D1 database, then plays the site the way
 * a person would: paste and upload real AI games, publish them, play them, score, like, share,
 * report, edit, delete, browse the gallery, creator page, search, legal pages and 404, on desktop
 * and phone sizes.
 *
 * Every step logs PASS or FAIL with what it saw. Screenshots go to playthrough-results/; with
 * NEXORA_AUDIT_INLINE=1 they are also printed to the log as small JPEGs.
 *
 * Usage: npm run build && node scripts/playthrough-audit.js
 * Needs network access the first time (npx downloads wrangler). Exit code 1 if any step failed.
 */

import { ENGINE_GAMES, NEEDS_3D } from '../tests/fixtures/games/engines.js';
import { watchCode } from './code-never-run.js';
import { readableCheck } from './readable-check.js';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ENGINE, launchBrowser } from './lib/engine.js';
import { zipped } from './lib/zip.js';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'playthrough-results');
const persistDir = path.join(rootDir, '.wrangler-playthrough');
const fixtures = path.join(rootDir, 'tests', 'fixtures', 'games');
const PORT = Number(process.env.PLAYTHROUGH_PORT || 8799);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const SERVER_PORT = ENGINE === 'webkit' ? PORT + 1 : PORT; // see freshLines()
const WRANGLER = process.env.PLAYTHROUGH_WRANGLER || 'wrangler@4';
const INLINE = process.env.NEXORA_AUDIT_INLINE === '1';
const ADMIN_TOKEN = 'playthrough-admin-token-0123456789abcdef';

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.rmSync(persistDir, { recursive: true, force: true });

const results = [];
let shotIndex = 0;

function log(...args) { console.log(...args); }

async function shot(page, name, { fullPage = false } = {}) {
  shotIndex += 1;
  const file = `${String(shotIndex).padStart(2, '0')}-${name}`;
  await page.screenshot({ path: path.join(outDir, `${file}.png`), fullPage }).catch(() => {});
  if (INLINE) {
    const buf = await page.screenshot({ type: 'jpeg', quality: 50, fullPage }).catch(() => null);
    if (buf) {
      log(`=====INLINE-JPEG ${file} BEGIN=====`);
      log(buf.toString('base64'));
      log(`=====INLINE-JPEG ${file} END=====`);
    }
  }
}

async function step(name, fn) {
  const started = Date.now();
  const heard = noise.length;
  try {
    // A browser that never answers would eat the whole hour, and with it every later step's result
    const limit = ENGINE === 'chromium' ? 10 : /^Playing a friend on another/.test(name) ? 14 : /^Every (game|page and window|language)|^An iPhone|^A clip of/.test(name) ? 8 : 3;
    let bell;
    const note = await Promise.race([fn(), new Promise((_, no) => { bell = setTimeout(() => no(new Error(`no end after ${limit} minutes`)), limit * 60_000); })]).finally(() => clearTimeout(bell));
    results.push({ name, ok: true, note: note || '' });
    log(`PASS  ${name}${note ? `  (${note})` : ''}  [${Date.now() - started}ms]`);
  } catch (err) {
    results.push({ name, ok: false, note: String(err?.message || err).split('\n')[0] });
    log(`FAIL  ${name}  ${String(err?.message || err).split('\n').slice(0, 3).join(' | ')}`);
    for (const line of [...new Set(noise.slice(heard))].slice(-12)) log(`      ${line}`);
    const asked = Date.now();
    const alive = await fetch(`${ORIGIN}/`, { signal: AbortSignal.timeout(5000) }).then((r) => `${r.status} in ${Date.now() - asked} ms`, (e) => String(e?.message || e));
    log(`      the server answers ${alive}; waiting for: ${[...open.values()].slice(-10).map(([what, since]) => `${what} (${Math.round((asked - since) / 1000)} s)`).join(', ') || 'nothing'}`);
    // What was on the screen, in every page still open: a time-out alone says little
    for (const context of liveBrowser?.contexts() || []) {
      for (const page of context.pages()) {
        const state = await Promise.race([
          page.evaluate(() => `${document.readyState}, ${document.querySelectorAll('*').length} elements, "${(document.querySelector('main, #app')?.innerText || document.body?.innerText || '').replace(/\s+/g, ' ').slice(0, 90)}"`),
          new Promise((done) => { setTimeout(done, 3000, 'no answer'); })
        ]).catch((e) => String(e?.message || e).slice(0, 120));
        log(`      ${page.url().replace(ORIGIN, '')}: ${state}`);
        await shot(page, `failed-${results.length}`).catch(() => {});
      }
    }
  }
}

let liveBrowser = null;
// Everything the watched pages complained about, see watchPage()
const noise = [];
// Requests still without an end: request -> [address, start]
const open = new Map();

// Scrolls to something; a list that is drawn anew in that moment is looked up once more
async function comeTo(what) {
  for (let i = 0; ; i += 1) {
    try { await what.scrollIntoViewIfNeeded(); return; } catch (err) {
      if (i > 4 || !/not attached/i.test(err.message)) throw err;
    }
  }
}

function expect(cond, message) {
  if (!cond) throw new Error(message);
}

function watchPage(page, label, list) {
  const sink = { push: (line) => { noise.push(line); list.push(line); } };
  page.on('console', (msg) => {
    if (msg.type() === 'error') sink.push(`${label} console: ${msg.text().slice(0, 240)}`);
  });
  page.on('pageerror', (err) => sink.push(`${label} pageerror: ${String(err?.message || err).slice(0, 240)}`));
  page.on('response', (res) => {
    const status = res.status();
    if (status >= 400 && res.url().startsWith(ORIGIN)) sink.push(`${label} HTTP ${status}: ${res.url().replace(ORIGIN, '')}`);
  });
  page.on('requestfailed', (req) => {
    const url = req.url();
    if (!url.startsWith('data:') && !url.startsWith('blob:')) sink.push(`${label} request failed: ${url.slice(0, 160)} (${req.failure()?.errorText || ''})`);
  });
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.on('request', (req) => open.set(req, [`${label} ${req.method()} ${req.url().replace(ORIGIN, '').slice(0, 90)}`, Date.now()]));
  for (const end of ['requestfinished', 'requestfailed']) page.on(end, (req) => open.delete(req));
}

async function waitForServer(timeoutMs = 90000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(`${ORIGIN}/`);
      if (res.ok) return;
    } catch (_) { /* not up yet */ }
    await new Promise(r => setTimeout(r, 1000));
  }
  throw new Error('wrangler pages dev did not start');
}

function startWrangler() {
  const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
  log('Applying D1 migrations locally…');
  const mig = spawnSync('npx', ['--yes', WRANGLER, 'd1', 'migrations', 'apply', 'nexoraplay-db', '--local', '--persist-to', persistDir], {
    cwd: rootDir, env, encoding: 'utf8'
  });
  log((mig.stdout || '').split('\n').slice(-8).join('\n'));
  if (mig.status !== 0) {
    log(mig.stderr);
    throw new Error('D1 migrations failed');
  }
  log('Starting wrangler pages dev…');
  const child = spawn('npx', [
    '--yes', WRANGLER, 'pages', 'dev', 'dist',
    '--port', String(SERVER_PORT), '--ip', '127.0.0.1',
    '--persist-to', persistDir,
    '--binding', 'RUN_HMAC_SECRET=playthrough-hmac-secret-0123456789',
    '--binding', 'RATE_LIMIT_SALT=playthrough-rate-salt-0123456789',
    '--binding', `ADMIN_TOKEN=${ADMIN_TOKEN}`
  ], { cwd: rootDir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  const tail = [];
  const keep = (b) => { tail.push(String(b)); if (tail.length > 60) tail.shift(); };
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  child.tail = tail;
  return child;
}

/**
 * Stands between WebKit and the server and gives every request a line of its own. The local server closes
 * lines it has not used for a few seconds; Playwright's WebKit then sends the next request down such a
 * dead line and waits for ever, and with six of those nothing on the site loads any more.
 */
function freshLines() {
  const relay = http.createServer((req, res) => {
    const up = http.request({ host: '127.0.0.1', port: SERVER_PORT, method: req.method, path: req.url, headers: req.headers, agent: false }, (from) => {
      const headers = { ...from.headers, connection: 'close' };
      delete headers['keep-alive'];
      delete headers['transfer-encoding'];
      res.writeHead(from.statusCode, headers);
      from.pipe(res);
      from.on('error', () => res.destroy());
    });
    up.on('error', () => res.destroy());
    res.on('close', () => up.destroy());
    req.pipe(up);
  });
  relay.on('upgrade', (req, near, head) => {
    const far = net.connect(SERVER_PORT, '127.0.0.1', () => {
      far.write(`${req.method} ${req.url} HTTP/1.1\r\n${req.rawHeaders.reduce((out, h, i) => out + h + (i % 2 ? '\r\n' : ': '), '')}\r\n`);
      if (head.length) far.write(head);
      near.pipe(far).pipe(near);
    });
    far.on('error', () => near.destroy());
    near.on('error', () => far.destroy());
  });
  relay.listen(PORT, '127.0.0.1');
  return relay;
}

/**
 * A line to the server that can be cut. Playwright's own offline switch leaves Firefox's worker online
 * and makes WebKit refuse even what the worker has saved (microsoft/playwright#42775); with the line
 * cut for real both do what a phone does.
 */
async function cuttableLine() {
  const live = new Set();
  let dead = false;
  const drop = (socket) => { live.delete(socket); socket.destroy(); };
  const relay = net.createServer((near) => {
    if (dead) { near.destroy(); return; }
    const far = net.connect(PORT, '127.0.0.1');
    for (const [a, b] of [[near, far], [far, near]]) {
      live.add(a);
      a.on('error', () => drop(b));
      a.on('close', () => { live.delete(a); drop(b); });
      a.pipe(b);
    }
  });
  await new Promise((ok) => { relay.listen(0, '127.0.0.1', ok); });
  return {
    origin: `http://127.0.0.1:${relay.address().port}`,
    cut: (on) => { dead = on; if (on) for (const s of [...live]) drop(s); },
    close: () => { for (const s of [...live]) drop(s); relay.close(); }
  };
}

async function textOf(page, selector) {
  return (await page.locator(selector).first().textContent({ timeout: 3000 }).catch(() => '')) || '';
}

/** The frame a built-in game runs in, once it is there: a page can stand still before its game has an address. */
async function builtInFrame(page, id = '') {
  for (let i = 0; i < 60; i++) {
    const frame = page.frames().find((f) => f.url().includes(`/games/active/${id}`));
    if (frame) return frame;
    await page.waitForTimeout(250);
  }
  throw new Error(`no frame with the game after 15 s; frames: ${page.frames().map((f) => f.url().slice(0, 90)).join(', ')}`);
}

async function frameCanvasInfo(page) {
  const frame = page.frameLocator('#nexora-cartridge-frame');
  return frame.locator('body').evaluate(() => {
    const canvases = Array.from(document.querySelectorAll('canvas'));
    const big = canvases.map(c => ({ w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight }));
    return { canvases: big, text: (document.body.innerText || '').slice(0, 160) };
  }, null, { timeout: 8000 }).catch(e => ({ error: String(e.message || e).slice(0, 160) }));
}

async function pasteGame(page, html) {
  await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
  await page.click('#byog-hero-paste-toggle');
  await page.fill('#byog-hero-paste-text', html);
  await page.click('#byog-hero-paste button[type="submit"]');
  await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
  await page.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
  await page.waitForTimeout(500); // the page is still gliding in, and takes no press until it stands
}

async function uploadGame(page, file) {
  await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
  await page.setInputFiles('#byog-hero-file', path.join(fixtures, file));
  await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
  await page.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
  await page.waitForTimeout(500); // the page is still gliding in, and takes no press until it stands
}

async function publish(page, { title, author, tool, description, listed, jam = false, prompt = '', remixable = false }) {
  const btn = page.locator('#cartridge-publish-btn, #cartridge-publish-nudge-btn').first();
  await btn.click();
  await page.waitForSelector('#creator-sheet-form', { timeout: 8000 });
  await page.fill('#creator-sheet-form input[name="title"]', title);
  await page.fill('#creator-sheet-form input[name="author"]', author);
  await page.check(`#creator-sheet-form input[name="tool"][value="${tool}"]`, { force: true });
  await page.fill('#creator-sheet-form textarea[name="description"]', description);
  if (prompt) await page.fill('#creator-sheet-form textarea[name="prompt"]', prompt);
  if (listed) await page.check('#creator-sheet-form input[name="requestListing"]', { force: true });
  if (remixable) await page.check('#creator-sheet-form input[name="remixable"]', { force: true });
  if (jam) await page.check('#creator-sheet-form input[name="enterJam"]', { force: true });
  await shot(page, `publish-sheet-${tool}`);
  await page.click('#creator-sheet-submit');
  try {
    // Game ids are base64url, so they can start with _ or -.
    await page.waitForURL(/\/g\/[A-Za-z0-9_-]{10}(?:[/?#]|$)/, { timeout: 15000 });
  } catch (err) {
    const status = await page.locator('#creator-sheet-status').textContent({ timeout: 1000 }).catch(() => '(sheet closed)');
    await shot(page, `publish-stuck-${tool}`).catch(() => {});
    throw new Error(`Publish did not reach the game page. Sheet status: "${status}". URL: ${page.url()}. ${err.message.split('\n')[0]}`);
  }
  // The draft's page stays up until the new page is ready: its like button says that it is
  await page.waitForSelector('#cartridge-like-btn', { timeout: 15000 });
  await page.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
  return new URL(page.url()).pathname.split('/').pop();
}

const NOVA_PROMPT = [
  'Make a one-file HTML5 arcade game called Nova Dash.',
  'The player is a small ship. Drag or tap to dash in that direction; dashing through an enemy destroys it.',
  'Each dash costs energy. Chaining kills refills it, so good players never stop moving.',
  '',
  'Neon on deep navy, no images, only canvas shapes. Keep it under 60 KB and make it work on phones.'
].join('\n');

async function run() {
  const server = startWrangler();
  const relay = SERVER_PORT === PORT ? null : freshLines();
  let browser;
  let unused = null;
  const problems = [];
  const games = {};
  try {
    await waitForServer().catch((err) => {
      log(server.tail.join('').split('\n').slice(-40).join('\n'));
      throw err;
    });
    log(`Server up at ${ORIGIN}`);
    browser = await launchBrowser();
    liveBrowser = browser;
    if (process.env.NEXORA_UNUSED && ENGINE === 'chromium') unused = watchCode(browser);

    // ---------- Desktop, player 1 (the creator) ----------
    const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await desk.newPage();
    watchPage(page, 'desktop', problems);

    await step('Home page loads and shows the upload hero', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      expect(await page.locator('#byog-hero').isVisible(), 'hero not visible');
      await shot(page, 'home-top');
      await shot(page, 'home-full', { fullPage: true });
      const h1 = await textOf(page, 'h1');
      return `h1="${h1.trim()}"`;
    });

    await step('Pages with nothing to list yet offer a game to start from', async () => {
      for (const [to, name] of [['/explore', 'explore-empty'], ['/jam', 'jam-empty'], ['/me', 'me-empty']]) {
        await page.goto(`${ORIGIN}${to}`, { waitUntil: 'networkidle' });
        await page.waitForSelector('.starters-panel .starter-card', { timeout: 8000 });
        await page.waitForTimeout(500);
        await shot(page, name);
        if (to === '/explore') expect(!(await page.isVisible('.creator-filter-bar')), 'an empty gallery still offers to sort and filter it');
      }
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
    });

    await step('What a visitor does before the page has its code is kept: the place they read, the button they press', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
      try {
        const early = await ctx.newPage();
        let letGo;
        const held = new Promise((ok) => { letGo = ok; });
        await early.route(/view-home/, async (route) => { await held; await route.continue(); });
        await early.goto(`${ORIGIN}/`, { waitUntil: 'commit' });
        await early.waitForFunction(() => document.documentElement.dataset.router === 'ready', null, { timeout: 15_000 });
        const at = await early.evaluate(() => {
          const button = document.getElementById('byog-hero-paste-toggle');
          button.scrollIntoView({ block: 'center', behavior: 'instant' });
          button.click();
          return window.scrollY;
        });
        expect(at > 400 && !await early.locator('#byog-hero-paste-text').isVisible(), `the finished page is not there yet (${at})`);
        letGo();
        await early.locator('#byog-hero-paste-text').waitFor({ state: 'visible', timeout: 10_000 });
        const now = await early.evaluate(() => window.scrollY);
        expect(Math.abs(now - at) < 260, `the page jumped from ${at} to ${now}`);
        return `${Math.round(at)} px down, still there`;
      } finally {
        await ctx.close();
      }
    });

    await step('Starter prompt copies to the clipboard', async () => {
      await page.click('#byog-hero-prompt');
      await page.waitForTimeout(400);
      const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
      expect(clip.length > 200, `clipboard has ${clip.length} chars`);
      await comeTo(page.locator('.byog-hero .tool-links'));
      await shot(page, 'home-prompt-copied');
      return `${clip.length} chars`;
    });

    await step('Paste a score game and play it privately', async () => {
      await pasteGame(page, fs.readFileSync(path.join(fixtures, 'sky-hopper.html'), 'utf8'));
      await page.waitForTimeout(1500);
      // The slow test machines take longer to start the game in its frame
      await page.frameLocator('#nexora-cartridge-frame').locator('canvas').first().waitFor({ timeout: 15000 }).catch(() => {});
      const info = await frameCanvasInfo(page);
      await shot(page, 'private-play-sky-hopper');
      expect(!info.error, info.error);
      expect(info.canvases?.length > 0 && info.canvases[0].cw > 100, `canvas ${JSON.stringify(info.canvases)}`);
      return JSON.stringify(info.canvases?.[0]);
    });

    await step('Publish the score game to the gallery', async () => {
      games.hopper = await publish(page, {
        title: 'Sky Hopper', author: 'Playthrough', tool: 'claude',
        description: 'Tap or press space to hop between the pipes.', remixable: true, listed: true
      });
      await page.waitForTimeout(1500);
      await shot(page, 'published-sky-hopper');
      return `/g/${games.hopper}`;
    });

    await step('Play the published game until a score is reported', async () => {
      const frameEl = page.locator('#nexora-cartridge-frame');
      await frameEl.click();
      for (let round = 0; round < 3; round += 1) {
        await page.keyboard.press('Space');
        await page.waitForTimeout(3500); // falls and ends the run
      }
      await page.waitForTimeout(2000);
      await shot(page, 'after-score-sky-hopper');
      const board = await page.locator('[class*="board"], [id*="board"], [class*="leaderboard"]').allTextContents();
      const res = await page.evaluate(async (id) => {
        const r = await fetch(`/api/games/${id}/board`).catch(() => null);
        return r ? { status: r.status, body: (await r.text()).slice(0, 300) } : null;
      }, games.hopper);
      return `board text="${board.join(' ').replace(/\s+/g, ' ').slice(0, 160)}" api=${JSON.stringify(res)}`;
    });

    await step('Upload Nova Dash (real AI game, uses the Poki SDK) and see it render', async () => {
      await uploadGame(page, 'nova-dash.html');
      await page.waitForTimeout(3000);
      let info = await frameCanvasInfo(page);
      for (let i = 0; i < 12 && !info.canvases?.length; i += 1) { // the test machine's Safari can be slow to open it
        await page.waitForTimeout(1000);
        info = await frameCanvasInfo(page);
      }
      await shot(page, 'private-play-nova-dash');
      // A few dashes: the picture on its card is taken from real play
      await page.frameLocator('#nexora-cartridge-frame').locator('#play').click({ timeout: 8000 }).catch(() => {});
      for (let i = 0; i < 12; i += 1) {
        await page.locator('#nexora-cartridge-frame').click({ position: { x: 300 + (i % 4) * 180, y: 160 + (i % 3) * 150 } }).catch(() => {});
        await page.waitForTimeout(500);
      }
      await shot(page, 'nova-dash-after-click');
      expect(!info.error, info.error);
      expect(info.canvases?.length > 0 || info.text.length > 20, `an empty frame: ${JSON.stringify(info)}`);
      return JSON.stringify(info).slice(0, 200);
    });

    await step('Publish Nova Dash to the gallery', async () => {
      games.nova = await publish(page, {
        title: 'Nova Dash', author: 'Playthrough', tool: 'gemini',
        description: 'Drag or tap to dash through enemies. Chain kills to refill energy.', listed: true, jam: true,
        prompt: NOVA_PROMPT
      });
      return `/g/${games.nova}`;
    });

    await step('Upload a Phaser game that loads Phaser from a CDN', async () => {
      await uploadGame(page, 'phaser-stars.html');
      await page.waitForTimeout(3000);
      const info = await frameCanvasInfo(page);
      await shot(page, 'private-play-phaser');
      expect(info.canvases?.length > 0, `no canvas: ${JSON.stringify(info)}`);
      games.phaserLocal = new URL(page.url()).pathname.split('/').pop();
      return JSON.stringify(info.canvases?.[0]);
    });

    let no3d = false;
    await step('A three.js game with modules from a CDN plays', async () => {
      const from = problems.length;
      await uploadGame(page, 'three-cube.html');
      const notice = page.locator('.toast-message').filter({ hasText: '3D' }).first().innerText({ timeout: 6000 }).catch(() => '');
      await page.waitForTimeout(3500);
      const frames = await page.frameLocator('#nexora-cartridge-frame').locator('body').evaluate(() => Number(document.body.dataset.frames || 0), null, { timeout: 8000 });
      await shot(page, 'private-play-three');
      if (frames <= 2) {
        // An empty frame says nothing: ask it what it can do.
        const why = await page.frameLocator('#nexora-cartridge-frame').locator('body').evaluate(async () => ({
          webgl: Boolean(document.createElement('canvas').getContext('webgl2')),
          maps: document.querySelectorAll('script[type="importmap"]').length,
          three: await import('three').then((m) => Object.keys(m).length, (e) => String(e).slice(0, 200))
        })).catch((e) => String(e).slice(0, 200));
        // Firefox's test build has no 3D graphics at all: then the player has to be told
        if (why.webgl === false && why.three > 400) {
          expect(await notice, 'no 3D graphics here, and the player is not told');
          no3d = true;
          await page.goto(`${ORIGIN}/cartridge/${games.phaserLocal}`, { waitUntil: 'networkidle' });
          return 'no 3D graphics in this browser, and the page says so';
        }
        throw new Error(`the scene drew ${frames} times; ${JSON.stringify(why)}; ${problems.slice(from).join(' | ').slice(0, 600)}`);
      }
      await page.goto(`${ORIGIN}/cartridge/${games.phaserLocal}`, { waitUntil: 'networkidle' });
      return `${frames} pictures drawn`;
    });

    /** What the browser said since `from`, for a step that has to explain an empty frame. */
    const said = (from) => problems.slice(from).join(' | ').slice(0, 700) || 'no message';
    const inFrame = () => page.frameLocator('#nexora-cartridge-frame');

    await step('A React component from an AI tool plays, looks right and remembers its best', async () => {
      const from = problems.length;
      await uploadGame(page, 'lights-react.tsx');
      const lamps = inFrame().locator('button[aria-label^="Lamp"]');
      await lamps.first().waitFor({ timeout: 12000 }).catch(() => { throw new Error(`nothing drawn: ${said(from)}`); });
      const look = await lamps.first().evaluate((b) => ({ w: b.offsetWidth, radius: getComputedStyle(b).borderRadius, bg: getComputedStyle(document.querySelector('#root > div')).backgroundImage.slice(0, 15), icons: document.querySelectorAll('svg').length }));
      expect(look.w === 56 && look.radius === '12px' && look.bg.startsWith('linear-gradient') && look.icons === 2, JSON.stringify(look));
      expect((await page.title()).includes('Lights Out Tower'), `title ${await page.title()}`);
      for (const n of [3, 8, 12, 19, 23]) await inFrame().locator(`button[aria-label="Lamp ${n}"]`).click();
      await shot(page, 'private-play-react');
      const best = await inFrame().locator('#best').innerText();
      expect(best.trim() === '5', `best after winning: ${best}`);
      await page.waitForTimeout(700);
      await page.reload({ waitUntil: 'networkidle' });
      await inFrame().locator('#best').waitFor({ timeout: 12000 }).catch(async () => {
        await shot(page, 'private-play-react-reloaded');
        const state = await page.evaluate(() => { const f = document.getElementById('nexora-cartridge-frame'); return f ? { src: f.getAttribute('src'), attrs: f.outerHTML.slice(0, 200) } : 'no frame'; }).catch((e) => String(e));
        const inside = await inFrame().locator('html').evaluate((h) => `${document.readyState} ${h.outerHTML.length} letters, ${document.scripts.length} scripts: ${document.body?.innerText.slice(0, 120)}`, null, { timeout: 3000 }).catch((e) => String(e).slice(0, 160));
        throw new Error(`empty after a reload of the page: ${JSON.stringify(state)}; inside: ${inside}; ${said(from)}`);
      });
      const kept = (await inFrame().locator('#best').innerText()).trim();
      expect(kept === '5', `best after a reload of the page: ${kept}`);
      // The game as one file, opened from the disk without this site
      const [file] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#cartridge-export-btn')]);
      const at = path.join(outDir, file.suggestedFilename());
      await file.saveAs(at);
      // Safari's engine opens no file at all with the line cut
      const alone = await browser.newContext({ viewport: { width: 1280, height: 800 }, offline: ENGINE !== 'webkit' });
      try {
        const d = await alone.newPage();
        await d.goto(`file://${path.resolve(at)}`);
        await d.locator('button[aria-label^="Lamp"]').first().waitFor({ timeout: 12000 }).catch(() => { throw new Error('the downloaded file draws nothing'); });
        await shot(d, 'game-from-the-disk');
      } finally {
        await alone.close().catch(() => {});
      }
      return `styles and icons in place, best score ${kept} kept, plays from the disk as ${file.suggestedFilename()}`;
    });

    await step('A game that keeps its progress in a database finds it again', async () => {
      const from = problems.length;
      await uploadGame(page, 'treasure-map.html');
      const told = () => inFrame().locator('#say').innerText();
      const until = (want) => inFrame().locator('#say', { hasText: want }).waitFor({ timeout: 12000 }).catch(async () => { throw new Error(`waited for "${want}", it says "${await told()}"; ${said(from)}`); });
      await until('Dig 0');
      for (let i = 1; i <= 3; i += 1) { await inFrame().locator('#dig').click(); await until(`Dig ${i}`); }
      await page.waitForTimeout(700);
      await page.reload({ waitUntil: 'networkidle' });
      await until('Dig 3, gold 15, lines 3');
      // Ways out of its own page: a link to it, one to another site, and an address that is not there
      const run = () => page.evaluate(() => document.getElementById('nexora-cartridge-frame').src);
      await inFrame().locator('#site').click();
      await page.waitForFunction(() => /example\.com/.test(document.body.innerText), null, { timeout: 5000 }).catch(() => { throw new Error('nothing says where the link leads'); });
      await until('Dig 3');
      await inFrame().locator('#dig').click();
      await until('Dig 4');
      await page.waitForTimeout(500);
      await inFrame().locator('#again').click();
      await page.waitForTimeout(400);
      await until('Dig 4');
      const first = await run();
      await inFrame().locator('#lost').click();
      await page.waitForFunction((was) => document.getElementById('nexora-cartridge-frame').src !== was, first, { timeout: 15000 }).catch(() => { throw new Error('a game that sent itself away does not come back'); });
      await until('Dig 4');
      problems.length = Math.min(problems.length, from); // the address that is not there is meant to be missing
      return told();
    });

    if (!no3d) await step('An older three.js game that saves, says "Game over" and reloads itself', async () => {
      const from = problems.length;
      await uploadGame(page, 'classic-three.html');
      const frames = () => inFrame().locator('body').evaluate(() => Number(document.body.dataset.frames || 0));
      await page.waitForTimeout(2500);
      expect(await frames() > 2, `nothing drawn: ${said(from)}`);
      await shot(page, 'private-play-three-classic');
      await inFrame().locator('body').evaluate(() => { for (let i = 0; i < 3; i += 1) document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true })); });
      await inFrame().locator('#nexora-note').waitFor({ timeout: 8000 }).catch(() => {});
      await shot(page, 'private-play-three-over');
      await page.waitForTimeout(1500);
      const now = await inFrame().locator('body').evaluate(() => ({ best: document.getElementById('best')?.textContent, score: document.getElementById('score')?.textContent, frames: Number(document.body.dataset.frames || 0) }));
      expect(now.best === '3' && now.score === '0' && now.frames > 2, `after its own reload: ${JSON.stringify(now)}; ${said(from)}`);
      return 'started over by itself with its best score';
    });

    await step('A whole chat answer with a page, Tailwind and p5.js in it plays', async () => {
      const from = problems.length;
      const answer = fs.readFileSync(path.join(fixtures, 'chat-answer.txt'), 'utf8');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.click('#byog-hero-paste-toggle');
      // Pasted, not typed: that alone starts it
      await page.locator('#byog-hero-paste-text').evaluate((box, text) => {
        const data = new DataTransfer();
        data.setData('text/plain', text);
        if (box.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))) box.value = text;
      }, answer);
      // Firefox does not let a script make a paste with something in it: there the button does it
      if (ENGINE === 'firefox') await page.click('#byog-hero-paste button[type="submit"]');
      await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
      await inFrame().locator('canvas').first().waitFor({ timeout: 12000 }).catch(() => { throw new Error(`no canvas: ${said(from)}`); });
      const look = await inFrame().locator('#score').evaluate((e) => ({ pos: getComputedStyle(e).position, size: getComputedStyle(e).fontSize, body: getComputedStyle(document.body).backgroundColor, font: document.fonts.check("24px 'Press Start 2P'") && [...document.fonts].some((f) => f.family.includes('Press Start') && f.status === 'loaded'), icon: getComputedStyle(e.querySelector('i'), '::before').content.length }));
      await shot(page, 'private-play-chat');
      expect(look.pos === 'fixed' && look.size === '24px' && look.body === 'rgb(6, 40, 61)' && look.font && look.icon === 3, JSON.stringify(look));
      return JSON.stringify(look);
    });

    await step('A folder of files becomes one game, and a missing library is named', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const dir = path.join(fixtures, 'folder-game');
      await page.setInputFiles('#byog-hero-file', ['index.html', 'style.css', 'coin.svg', 'gem-1.svg', 'levels.json', 'js/main.js', 'js/rules.js'].map((f) => path.join(dir, f)));
      await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
      await inFrame().locator('body[data-ready="yes"]').waitFor({ timeout: 12000 });
      await inFrame().locator('#coin').click();
      const got = await inFrame().locator('body').evaluate(() => ({ coins: document.getElementById('coins').textContent, drawn: document.getElementById('coin').naturalWidth > 0 }));
      await shot(page, 'private-play-folder');
      expect(got.coins === '5' && got.drawn, JSON.stringify(got));
      const loaded = await inFrame().locator('body').evaluate(async () => { for (let i = 0; i < 40 && !/"gem":48,"levels":2,"bytes":[1-9]/.test(document.body.dataset.found || ''); i += 1) await new Promise((r) => { setTimeout(r, 100); }); return document.body.dataset.found; });
      expect(/"gem":48,"levels":2,"bytes":[1-9]/.test(loaded || ''), `files asked for while the game runs: ${loaded}`);
      // PixiJS and many small engines write code at run time; the frame has no origin, so it may
      const host = (await (await page.request.get(`${ORIGIN}/games/shared/cartridge-host`)).headersArray()).filter((h) => h.name.toLowerCase() === 'content-security-policy').map((h) => h.value);
      expect(host.length === 1 && !host[0].includes(', default-src') && /'unsafe-eval'/.test(host[0]) && /sandbox allow-scripts allow-pointer-lock$/.test(host[0]), `the frame's policy: ${host.join(' || ')}`);
      expect(await inFrame().locator('body').evaluate(() => new Function('return 2 + 3')()) === 5, 'code written at run time is blocked in the frame');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.setInputFiles('#byog-hero-file', { name: 'chart.jsx', mimeType: 'text/jsx', buffer: Buffer.from("import { DataGrid } from 'ag-grid-react';\nexport default function Game() { return <DataGrid />; }") });
      const status = page.locator('#byog-hero-status[data-kind="error"]');
      await status.waitFor({ timeout: 12000 });
      const words = await status.innerText();
      await shot(page, 'made-needs-library');
      expect(words.includes('ag-grid-react'), words);
      await page.goto(`${ORIGIN}/cartridge/${games.phaserLocal}`, { waitUntil: 'networkidle' });
      return words;
    });

    await step('A game with heavy pictures is made light enough to publish', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      // Six painted pictures with grain, as an image tool hands them out: far over the limit as they are
      const pictures = await page.evaluate(() => Array.from({ length: 6 }, (_, n) => {
        const c = document.createElement('canvas');
        c.width = 640;
        c.height = 640;
        const g = c.getContext('2d');
        const sky = g.createLinearGradient(0, 0, 640, 640);
        sky.addColorStop(0, `hsl(${n * 60} 70% 60%)`);
        sky.addColorStop(1, `hsl(${n * 60 + 80} 60% 25%)`);
        g.fillStyle = sky;
        g.fillRect(0, 0, 640, 640);
        for (let i = 0; i < 160; i += 1) { g.fillStyle = `hsl(${(i * 37) % 360} 60% 50% / .35)`; g.beginPath(); g.arc((i * 91) % 640, (i * 57) % 640, 10 + (i % 7) * 9, 0, 7); g.fill(); }
        const px = g.getImageData(0, 0, 640, 640);
        for (let i = 0; i < px.data.length; i += 4) { const d = ((i * 2654435761) >>> 24) / 16 - 8; px.data[i] += d; px.data[i + 1] += d; px.data[i + 2] += d; }
        g.putImageData(px, 0, 0);
        return c.toDataURL('image/png').split(',')[1];
      }));
      const heavy = pictures.reduce((sum, p) => sum + p.length, 0);
      expect(heavy > 700_000, `the pictures are only ${heavy} letters`);
      await page.setInputFiles('#byog-hero-file', [{ name: 'index.html', mimeType: 'text/html', buffer: Buffer.from(`<!DOCTYPE html><html><head><title>Six Skies</title><style>body{margin:0;display:grid;grid-template-columns:repeat(3,1fr);background:#111}img{width:100%}</style></head><body>${pictures.map((_, n) => `<img src="sky${n}.png">`).join('')}</body></html>`) },
        ...pictures.map((p, n) => ({ name: `sky${n}.png`, mimeType: 'image/png', buffer: Buffer.from(p, 'base64') }))]);
      await page.waitForURL(/\/cartridge\//, { timeout: 40000 });
      await inFrame().locator('img').nth(5).waitFor({ timeout: 20000 }); // a slow machine is still opening the game
      await page.waitForTimeout(500);
      const seen = await inFrame().locator('img').evaluateAll((all) => all.map((i) => i.naturalWidth));
      await shot(page, 'made-heavy-pictures');
      expect(seen.length === 6 && seen.every((w) => w === 640), `pictures: ${seen.join()}`);
      const size = Number(/(\d+) KB/.exec(await page.locator('body').innerText())?.[1]);
      expect(size > 0 && size <= 512, `${size} KB`);
      return `${Math.round(heavy / 1024)} KB of pictures in a game of ${size} KB`;
    });

    await step('A Google AI Studio export plays: no AI service, scores kept on the device, its key taken out', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const dir = path.join(fixtures, 'ai-studio');
      const key = `AIza${'Sy'.padEnd(35, 'x7Q-k')}`; // the look of a real key, made here so that none stands in the project
      const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile());
      await page.setInputFiles('#byog-hero-file', { name: 'echo-taps.zip', mimeType: 'application/zip', buffer: zipped(files.map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8').replace('PUT_THE_KEY_HERE', key)])) });
      await page.waitForURL(/\/cartridge\//, { timeout: 20000 });
      const said = await page.locator('.toast').allInnerTexts();
      const inGame = inFrame();
      await inGame.locator('button', { hasText: 'Start' }).click({ timeout: 15000 });
      for (let i = 0; i < 5; i += 1) await inGame.locator('button[data-lit="true"]').click();
      await inGame.locator('#line', { hasText: 'Quick hands.' }).waitFor({ timeout: 6000 });
      const first = await inGame.locator('#top li').allInnerTexts();
      await shot(page, 'made-ai-studio');
      expect(first.length === 1 && /^Player \w{3}: 5$/.test(first[0]), `top list: ${first.join(' | ')}`);
      expect(/secret key/.test(said.join(' ')), `said on arrival: ${said.join(' | ')}`);
      expect(!(await inGame.locator('body').evaluate(() => document.documentElement.outerHTML)).includes(key), 'the key is still in the game');
      await page.waitForTimeout(900);
      await page.reload({ waitUntil: 'networkidle' });
      await inFrame().locator('#top li').first().waitFor({ timeout: 15000 });
      expect((await inFrame().locator('#top li').allInnerTexts()).join() === first.join(), 'the score is gone after a reload');
      return `${first[0]}, still there after a reload; ${said.join(' ')}`;
    });

    await step('A project with a server half plays without it, and Python code is told what to ask', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const dir = path.join(fixtures, 'server-half');
      const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile());
      await page.setInputFiles('#byog-hero-file', { name: 'OrbitDash.zip', mimeType: 'application/zip', buffer: zipped(files.map((f) => [`OrbitDash/${f}`, fs.readFileSync(path.join(dir, f), 'utf8')])) });
      await page.waitForURL(/\/cartridge\//, { timeout: 20000 });
      const said = (await page.locator('.toast').allInnerTexts()).join(' ');
      const inGame = inFrame();
      for (let i = 0; i < 3; i += 1) await inGame.locator('button', { hasText: 'Push' }).click({ timeout: 15000 });
      await inGame.locator('#laps', { hasText: 'Level 2, 3 quarter turns' }).waitFor({ timeout: 5000 });
      await inGame.locator('#board', { hasText: 'Top list is offline' }).waitFor({ timeout: 8000 });
      await page.waitForTimeout(700);
      await shot(page, 'made-server-half');
      await inGame.locator('a', { hasText: 'How to play' }).click();
      await inGame.locator('#help', { hasText: 'Page 3' }).waitFor({ timeout: 5000 });
      expect(/own server/.test(said), `said on arrival: ${said}`);
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.setInputFiles('#byog-hero-file', { name: 'snake.py', mimeType: 'text/x-python', buffer: Buffer.from('import pygame\nimport random\n\npygame.init()\n') });
      const status = page.locator('#byog-hero-status[data-kind="error"]');
      await status.waitFor({ timeout: 12000 });
      const words = await status.innerText();
      expect(/Python/.test(words) && /one HTML file/.test(words), words);
      await page.setInputFiles('#byog-hero-file', { name: 'dig.html', mimeType: 'text/html', buffer: Buffer.from('<!DOCTYPE html><html><head><title>Dig</title></head><body><canvas></canvas><script>\nfunction draw() {') });
      await status.filter({ hasText: 'was cut off' }).waitFor({ timeout: 12000 });
      return words;
    });

    await step('A Vue project and a pasted Svelte component play', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const dir = path.join(fixtures, 'vue-dash');
      const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile());
      await page.setInputFiles('#byog-hero-file', { name: 'vue-dash.zip', mimeType: 'application/zip', buffer: zipped(files.map((f) => [`vue-dash/${f}`, fs.readFileSync(path.join(dir, f), 'utf8')])) });
      await page.waitForURL(/\/cartridge\//, { timeout: 20000 });
      await inFrame().locator('button.on').click({ timeout: 15000 });
      await inFrame().locator('#s', { hasText: '5 10 ticks' }).waitFor({ timeout: 6000 });
      await inFrame().locator('a', { hasText: 'About' }).click();
      await inFrame().locator('p', { hasText: 'About' }).waitFor({ timeout: 5000 });
      await pasteGame(page, fs.readFileSync(path.join(fixtures, 'lamps.svelte'), 'utf8'));
      await inFrame().locator('button[aria-label="Lamp 5"]').click({ timeout: 15000 });
      await inFrame().locator('#won', { hasText: 'Dark in 1' }).waitFor({ timeout: 5000 });
      await page.waitForTimeout(500);
      await shot(page, 'made-svelte');
      return 'store, router and scoped styles in Vue; runes and a transition in Svelte';
    });

    await step('A whole 3D project from an app builder plays: React Three Fiber, router, store, toasts', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const dir = path.join(fixtures, 'app-builder');
      const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile());
      await page.setInputFiles('#byog-hero-file', { name: 'orb-garden-main.zip', mimeType: 'application/zip', buffer: zipped(files.map((f) => [`orb-garden-main/${f}`, fs.readFileSync(path.join(dir, f), 'utf8')])) });
      await page.waitForURL(/\/cartridge\//, { timeout: 30000 });
      const inGame = inFrame();
      if (no3d) { await page.waitForTimeout(4000); return 'this test browser has no 3D graphics'; }
      await inGame.locator('#score').waitFor({ timeout: 20000 });
      expect(await inGame.locator('#board').innerText({ timeout: 5000 }) === '0 scores', 'the maker\'s own table does not start empty on this device');
      await page.waitForTimeout(1500);
      await shot(page, 'made-app-builder');
      await inGame.locator('button', { hasText: 'Start picking' }).click();
      await page.waitForTimeout(1200);
      const canvas = await inGame.locator('canvas').boundingBox();
      // Five orbs in a row across the middle; they bob, so each spot is pressed until its orb is gone
      for (let round = 0; round < 6; round += 1) {
        for (let i = 0; i < 9; i += 1) await page.mouse.click(canvas.x + canvas.width * (0.26 + i * 0.06), canvas.y + canvas.height * (0.44 + (round % 3) * 0.03));
        if (/^Best [1-5]/.test(await inGame.locator('#best').innerText())) break;
      }
      await shot(page, 'made-app-builder-played');
      const score = await inGame.locator('#score').innerText();
      expect(/Orbs [1-5]/.test(score), `no orb was picked: ${score}`);
      expect(await page.locator('#cartridge-problem').evaluate((p) => p.classList.contains('hidden')), `the game reports: ${await page.locator('#cartridge-problem').innerText()}`);
      return `${score}, ${await inGame.locator('#best').innerText()}`;
    });

    await step('A game that breaks tells its maker what to ask the AI', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const code = "const board = document.getElementById('gameBoard').getContext('2d');";
      await page.setInputFiles('#byog-hero-file', { name: 'broken.html', mimeType: 'text/html', buffer: Buffer.from(`<!DOCTYPE html>\n<html>\n<head><title>Broken Board</title></head>\n<body>\n<canvas id="board"></canvas>\n<script>\n${code}\n</script>\n</body>\n</html>`) });
      await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
      await page.waitForSelector('#cartridge-problem:not(.hidden)', { timeout: 12000 });
      await comeTo(page.locator('#cartridge-problem'));
      await shot(page, 'made-problem');
      await page.click('#cartridge-problem-btn');
      await page.locator('.toast-message').filter({ hasText: 'Paste it into the chat' }).first().waitFor({ timeout: 5000 });
      // Safari keeps the words of an error in such a frame to itself; only that there was one is known
      if (ENGINE === 'chromium') {
        const copied = await page.evaluate(() => navigator.clipboard.readText());
        expect(copied.includes('null') && copied.includes(code), `the copied words: ${JSON.stringify(copied)}`);
      }
      // The AI's answer goes in right there, and the repaired game plays
      await page.click('#cartridge-fixed-btn');
      await page.waitForSelector('#remix-sheet #remix-code', { timeout: 8000 });
      expect((await page.inputValue('#remix-wish')).includes('error'), 'the sheet does not know what was wrong');
      await shot(page, 'made-problem-back');
      await page.fill('#remix-code', `Fixed!\n\`\`\`html\n<!DOCTYPE html>\n<html>\n<head><title>Broken Board</title></head>\n<body>\n<canvas id="board"></canvas>\n<script>\n${code.replace('gameBoard', 'board')}\nboard.fillRect(0, 0, 50, 50);\n</script>\n</body>\n</html>\n\`\`\``);
      await Promise.all([page.waitForNavigation({ timeout: 15000 }), page.click('#remix-back button[type="submit"]')]);
      await page.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
      await page.waitForTimeout(2500);
      expect(!(await page.locator('#cartridge-problem').isVisible()), 'the repaired game still reports an error');
      await page.goto(`${ORIGIN}/cartridge/${games.phaserLocal}`, { waitUntil: 'networkidle' });
      return await page.title();
    });

    await step('Everything AI games like to use: it works or is quietly refused, nothing stops the game', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.setInputFiles('#byog-hero-file', path.join(fixtures, 'forty-doors.html'));
      await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
      const found = JSON.parse(await inFrame().locator('body[data-done]').getAttribute('data-done', { timeout: 20000 }));
      await shot(page, 'made-forty-doors');
      for (const kind of ['stopped', 'refused', 'slow']) if (found[kind].length) log(`  ${kind}: ${found[kind].join(', ')}`);
      expect(!found.stopped.length, `these stop a game: ${found.stopped.join(', ')}`);
      return `${found.all} tried, ${found.refused.length} refused`;
    });

    const bring = async (file) => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      // A slow machine is quiet for a while before the page's code has run
      await page.waitForFunction(() => document.querySelector('#byog-hero')?.dataset.ready, null, { timeout: 20000 });
      await page.setInputFiles('#byog-hero-file', path.join(fixtures, file));
      await page.waitForURL(/\/cartridge\//, { timeout: 25000 });
    };

    await step('The newest tools: Phaser 4, three.js for WebGPU, a Redux store, and a roll call of small libraries', async () => {
      await bring('phaser-four.html');
      await inFrame().locator('body[data-version]').waitFor({ timeout: 20000 });
      const version = await inFrame().locator('body').getAttribute('data-version');
      expect(/^4\./.test(version), `it got Phaser ${version}`);
      await page.waitForTimeout(1200);
      await shot(page, 'made-phaser-four');
      await bring('gem-store.tsx');
      for (let i = 1; i < 7; i += 1) {
        await inFrame().locator('#gem').click({ timeout: 20000 });
        await inFrame().locator('#count').filter({ hasText: `${i} gems` }).waitFor({ timeout: 5000 }).catch(() => { throw new Error(`press ${i} did not count`); });
      }
      await inFrame().locator('#buy').click({ timeout: 5000 });
      const gems = await inFrame().locator('#count').innerText();
      expect(gems === '1 gems, power 2', `the store says ${gems}`);
      await shot(page, 'made-gem-store');
      await bring('roll-call.html');
      const call = JSON.parse(await inFrame().locator('body[data-done]').getAttribute('data-done', { timeout: 40000 }));
      expect(!call.missing.length, `not here: ${call.missing.join('; ')}`);
      let cube = 'no 3D graphics in this test browser';
      if (!no3d) {
        await bring('glow-cube.html');
        await inFrame().locator('body[data-frames]').waitFor({ timeout: 30000 });
        await page.waitForTimeout(1500);
        await shot(page, 'made-glow-cube');
        cube = `${await inFrame().locator('body').getAttribute('data-frames')} frames`;
        expect(await page.locator('#cartridge-problem').evaluate((p) => p.classList.contains('hidden')), `the cube reports: ${await page.locator('#cartridge-problem').innerText()}`);
      }
      return `Phaser ${version}, ${gems}, ${call.all} libraries, WebGPU cube: ${cube}`;
    });

    await step('Pixi for React, Ant Design with a poker judge, and a second roll call', async () => {
      const said = [];
      if (!no3d) {
        await bring('bubble-pond.tsx');
        await inFrame().locator('body[data-first]').waitFor({ timeout: 20000 });
        await page.waitForTimeout(900);
        const where = async () => JSON.parse(await inFrame().locator('body').getAttribute('data-first'));
        const before = await where();
        const box = await inFrame().locator('canvas').boundingBox();
        for (let i = 0; i < 4 && !Number(await inFrame().locator('body').getAttribute('data-popped')); i += 1) {
          const [x, y] = (await where())[1];
          await page.mouse.click(box.x + (x * box.width) / 360, box.y + (y * box.height) / 480);
          await page.waitForTimeout(200);
        }
        const popped = Number(await inFrame().locator('body').getAttribute('data-popped'));
        await shot(page, 'made-bubble-pond');
        expect(popped > 0, 'no bubble could be popped');
        expect(JSON.stringify(before) !== JSON.stringify(await where()), 'the bubbles stand still');
        said.push(`${popped} bubble popped`);
      }
      await bring('card-room.tsx');
      await inFrame().locator('#show').click({ timeout: 20000 });
      await inFrame().getByText(' against ').waitFor({ timeout: 5000 });
      await page.waitForTimeout(500);
      await shot(page, 'made-card-room');
      said.push(await inFrame().getByText(' against ').innerText());
      await bring('roll-call-two.html');
      const call = JSON.parse(await inFrame().locator('body[data-done]').getAttribute('data-done', { timeout: 60000 }));
      expect(!call.missing.length, `not here: ${call.missing.join('; ')}`);
      return `${said.join(', ')}, ${call.all} libraries`;
    });

    await step('Projects of several pages: Lovable\'s newest kind, Next.js and a phone app made with Expo', async () => {
      const drop = async (name) => {
        const dir = path.join(fixtures, name);
        const files = fs.readdirSync(dir, { recursive: true }).filter((f) => fs.statSync(path.join(dir, f)).isFile());
        await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await page.setInputFiles('#byog-hero-file', { name: `${name}.zip`, mimeType: 'application/zip', buffer: zipped(files.map((f) => [`${name}-main/${f}`, fs.readFileSync(path.join(dir, f), 'utf8')])) });
        await page.waitForURL(/\/cartridge\//, { timeout: 30000 });
      };
      await drop('tile-tower');
      await inFrame().getByRole('link', { name: 'Play' }).click({ timeout: 20000 });
      for (let i = 0; i < 4; i += 1) await inFrame().locator('#add').click();
      const tower = await inFrame().locator('#height').innerText();
      expect(tower === '8 tiles, best 8', `the tower says ${tower}`);
      await shot(page, 'made-tile-tower');
      await inFrame().locator('#leave').click();
      expect(await inFrame().locator('#best').innerText({ timeout: 5000 }) === '8', 'the start page does not know the best');
      await drop('moon-mail');
      await inFrame().locator('#start').click({ timeout: 20000 });
      const where = await inFrame().locator('#where').innerText({ timeout: 5000 });
      expect(where === 'Level 3 at /play/3 from home', `the level says ${where}`);
      await inFrame().locator('#throw').click();
      await inFrame().locator('#back').click();
      const letters = await inFrame().locator('#letters').innerText({ timeout: 5000 });
      await shot(page, 'made-moon-mail');
      expect(letters.startsWith('1 letters'), `the start page says ${letters}`);
      // A phone app, as Bolt and Rork write them with Expo
      await drop('pocket-frog');
      await page.waitForFunction(() => document.title.includes('Pocket'), null, { timeout: 10000 }).catch(() => {});
      const played = await page.title();
      expect(/Pocket Frog/.test(played), `the phone app is called ${played}`);
      await shot(page, 'made-pocket-frog');
      await inFrame().getByText('Play', { exact: true }).click({ timeout: 20000 });
      const frog = inFrame().getByTestId('frog');
      const x0 = (await frog.boundingBox({ timeout: 5000 })).x;
      await inFrame().getByLabel('Right').click();
      await page.waitForTimeout(700);
      const x1 = (await frog.boundingBox()).x;
      expect(x1 - x0 > 60, `the frog moved ${x1 - x0}`);
      const pond = await frog.boundingBox();
      await page.mouse.move(pond.x + 30, pond.y - 60);
      await page.mouse.down();
      await page.mouse.move(pond.x - 70, pond.y - 60, { steps: 6 });
      await page.mouse.up();
      let x2 = x1;
      for (let i = 0; i < 12 && x1 - x2 <= 60; i += 1) { await page.waitForTimeout(400); x2 = (await frog.boundingBox()).x; }
      expect(x1 - x2 > 60, `a swipe moved the frog ${x2 - x1}`);
      await shot(page, 'made-pocket-frog-play');
      // A game of buttons and boxes gives a picture of itself too (Safari never lets a page be drawn)
      const cover = ENGINE === 'webkit' ? 1 : await page.evaluate(() => new Promise((done) => {
        addEventListener('message', (e) => { if (e.data?.type === 'NEXORA_CARTRIDGE_THUMB') done(e.data.payload.detail); });
        document.getElementById('nexora-cartridge-frame').contentWindow.postMessage({ type: 'NEXORA_CARTRIDGE_CAPTURE_THUMB' }, '*');
        setTimeout(() => done(0), 6000);
      }));
      expect(cover > 0.03, 'the frog game gives no picture for its cover');
      // The flies come down the middle: beside it, three get past
      await inFrame().getByLabel('Left').click();
      await inFrame().getByRole('alertdialog').waitFor({ timeout: 25000 });
      await shot(page, 'made-pocket-frog-over');
      await inFrame().getByRole('button', { name: 'Pond' }).click();
      await inFrame().getByTestId('best').waitFor({ timeout: 5000 });
      return `${tower}; ${letters}; frog ${Math.round(x1 - x0)} and ${Math.round(x2 - x1)}`;
    });

    await step('Libraries under other roofs, Tailwind 2, daisyUI, and sounds from another site played by ones of ours', async () => {
      await bring('mirror-town.html');
      const wrong = JSON.parse(await inFrame().locator('body[data-done]').getAttribute('data-done', { timeout: 40000 }));
      expect(!wrong.length, `not there: ${wrong.join('; ')}`);
      await page.waitForSelector('#cartridge-problem:not(.hidden)', { timeout: 8000 });
      const panel = await page.locator('#cartridge-problem').innerText();
      expect(panel.includes('sounds of ours') && panel.includes('sounds.example.com'), `the page says: ${panel}`);
      await shot(page, 'made-mirror-town');
      await bring('daisy-dice.html');
      const look = JSON.parse(await inFrame().locator('body[data-look]').getAttribute('data-look', { timeout: 30000 }));
      await inFrame().locator('#roll').click();
      await shot(page, 'made-daisy-dice');
      expect(!/rgba\(0, 0, 0, 0\)|transparent/.test(look.button) && look.high >= 36 && look.pad === '32px' && parseFloat(look.round) > 4 && look.card !== look.button, `daisyUI looks like ${JSON.stringify(look)}`);
      return `three.js, jQuery UI, Tailwind, a tune, a coin and Howler; daisyUI button ${look.high}px`;
    });

    await step('Pictures that lie on another site are drawn by ours, and the game can be played', async () => {
      await bring('star-catcher.html');
      const got = await inFrame().locator('body[data-pictures]').getAttribute('data-pictures', { timeout: 40000 });
      expect(!/missing/.test(got) && /sky 800x600/.test(got) && /ground 400x32/.test(got) && /dude 32x48/.test(got), `the pictures: ${got}`);
      await inFrame().locator('canvas').click();
      await page.keyboard.down('ArrowRight');
      const caught = async () => Number(await inFrame().locator('body').getAttribute('data-got'));
      await page.waitForTimeout(1500);
      await shot(page, 'made-star-catcher');
      // Without 3D graphics Phaser draws flat, and then nothing is missing
      expect(!/needs 3D graphics/.test(await page.locator('body').innerText()), 'the page says the game needs 3D graphics, and it plays');
      for (let i = 0; i < 12 && await caught() < 1; i += 1) await page.waitForTimeout(500);
      await page.keyboard.up('ArrowRight');
      const stars = await caught();
      const heard = await inFrame().locator('body').evaluate((b) => `${document.hasFocus() ? 'has' : 'does not have'} the keyboard and heard ${b.dataset.key || 'no key'}`);
      expect(stars > 0, `no star was caught; the game ${heard}`);
      const cat = await inFrame().locator('#cat').evaluate((i) => i.naturalWidth);
      expect(cat === 80, `the cat is ${cat} wide`);
      const panel = await page.locator('#cartridge-problem').innerText();
      expect(/drawings and sounds of ours/.test(panel), `the page says: ${panel}`);
      return `${got}; ${stars} stars`;
    });

    await step('A game for crisp-game-lib, just its script: dives, and Pixi draws it', async () => {
      if (no3d) return 'this test browser has no 3D graphics';
      await bring('pearl-diver.js');
      const canvas = inFrame().locator('canvas').first();
      await canvas.waitFor({ timeout: 30000 });
      await canvas.click();
      const score = async () => Number(await inFrame().locator('body').getAttribute('data-score') || 0);
      const box = await canvas.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      // The game says whether its next pearl lies deeper, and the diver goes after it
      const deeper = async () => (await inFrame().locator('body').getAttribute('data-deeper')) === 'yes';
      let held = false;
      for (let i = 0; i < 300 && await score() < 10; i += 1) {
        const want = await deeper();
        if (want !== held) { await (want ? page.mouse.down() : page.mouse.up()); held = want; }
        if (i % 40 === 39) { await page.mouse.up(); await page.mouse.down(); await page.mouse.up(); held = false; } // a jelly ended the dive: a press starts the next
        await page.waitForTimeout(110);
        if (i === 25) await shot(page, 'made-pearl-diver');
      }
      if (held) await page.mouse.up();
      expect(await score() >= 10, 'no pearl was caught');
      return `${await score()} points`;
    });

    await step('Babylon.js with Havok: marbles roll down the stairs', async () => {
      if (no3d) return 'this test browser has no 3D graphics';
      await bring('marble-stairs.html');
      await inFrame().locator('body[data-low]').waitFor({ timeout: 30000 });
      const box = await inFrame().locator('#game').boundingBox();
      for (let i = 0; i < 4; i += 1) { await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(400); }
      await shot(page, 'made-marble-stairs');
      await inFrame().getByText('Marbles 5').waitFor({ timeout: 5000 });
      const low = async () => Number(await inFrame().locator('body').getAttribute('data-low'));
      const frames = async () => Number(await inFrame().locator('body').getAttribute('data-frames')), first = await frames();
      for (let i = 0; i < 180 && await low() > 3; i += 1) await page.waitForTimeout(500);
      if (await low() > 3) { const then = await frames(); await page.waitForTimeout(2000); await shot(page, 'made-marble-stairs-still'); if (await low() > 3) throw new Error(`no marble rolled down: ${await low()}, ${then - first} frames in 40 seconds, ${await frames() - then} in the two after`); }
      return `five marbles, the first at ${await low()}`;
    });

    await step('A game made for a social app, with accounts and an online table of its own', async () => {
      await bring('raft-club.tsx');
      for (let i = 0; i < 4; i += 1) await inFrame().locator('#paddle').click({ timeout: 20000 });
      await page.waitForTimeout(300);
      await shot(page, 'made-raft-club');
      await inFrame().locator('#land').click();
      await inFrame().locator('#paddle').click();
      await inFrame().locator('#land').click();
      // After Restart the old frame may answer first and be swept away in the middle of it
      const runs = async () => {
        for (let i = 0; ; i += 1) {
          const said = await inFrame().locator('#runs li').allInnerTexts().catch((err) => { if (i > 5 || !/context was destroyed|detached/i.test(err.message)) throw err; return null; });
          if (said) return said.join(', ');
          await page.waitForTimeout(400);
        }
      };
      await inFrame().getByText('player 10 m').waitFor({ timeout: 5000 });
      expect(await runs() === 'player 40 m, player 10 m', `the table says ${await runs()}`);
      await page.locator('#cartridge-restart-btn').click();
      await inFrame().getByText('Captain Player, best 40').waitFor({ timeout: 15000 });
      await inFrame().getByText('player 40 m').waitFor({ timeout: 5000 });
      return `${await runs()}, and still there after Restart`;
    });

    await step('A game of three pages: menu, walk and list, with what it keeps on the way', async () => {
      const dir = path.join(fixtures, 'lantern-lane');
      const files = fs.readdirSync(dir, { recursive: true }).filter((f) => fs.statSync(path.join(dir, f)).isFile());
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.setInputFiles('#byog-hero-file', { name: 'lantern-lane.zip', mimeType: 'application/zip', buffer: zipped(files.map((f) => [`lantern-lane/${f}`, fs.readFileSync(path.join(dir, f), 'utf8')])) });
      await page.waitForURL(/\/cartridge\//, { timeout: 30000 });
      await page.waitForSelector('#nexora-cartridge-frame', { state: 'attached', timeout: 20000 });
      // What the frame and the page tell each other, for the day a step between two pages is lost
      await page.evaluate(() => {
        const from = performance.now();
        const said = window.__said = [];
        const note = (what) => said.push(`${Math.round(performance.now() - from)} ${what}`);
        window.addEventListener('message', (e) => note(`${e.data?.type || '?'}${e.data?.payload?.page ? ` ${e.data.payload.page}${e.data.payload.search}` : ''}`));
        document.getElementById('nexora-cartridge-frame').addEventListener('load', (e) => note(`load ${e.target.src.split('?')[1]}`));
      });
      await inFrame().locator('#long').click({ timeout: 20000 });
      await inFrame().locator('body[data-count="9"]').waitFor({ timeout: 15000 });
      await inFrame().getByRole('button', { name: 'Back' }).click();
      // The frame fits itself to the new page in the first half second; a press in that moment can land beside the link
      await inFrame().locator('#easy').waitFor({ timeout: 15000 });
      await page.waitForTimeout(800);
      await inFrame().locator('#easy').click({ timeout: 15000 });
      await inFrame().locator('body[data-count="5"]').waitFor({ timeout: 15000 }).catch(async (err) => { log(`  said: ${(await page.evaluate(() => window.__said)).slice(-60).join(', ')}`); throw err; });
      await page.waitForTimeout(800);
      const lane = await inFrame().locator('#lane').boundingBox();
      for (let i = 0; i < 5; i += 1) {
        if (i === 4) await shot(page, 'made-lantern-lane');
        await page.mouse.click(lane.x + ((i + 0.5) * lane.width) / 5, lane.y + lane.height / 2);
      }
      await inFrame().locator('input[name="name"]').fill('Mira', { timeout: 15000 });
      await inFrame().getByRole('button', { name: 'Sign' }).click();
      await inFrame().getByText(/^Mira: [\d.]+ s$/).waitFor({ timeout: 15000 });
      await shot(page, 'made-lantern-list');
      await inFrame().locator('#home').click();
      await inFrame().getByText(/^Last walk: 5 lanterns/).waitFor({ timeout: 15000 });
      await page.locator('#cartridge-restart-btn').click();
      await inFrame().getByText('Your first walk').waitFor({ timeout: 15000 });
      return 'out, back, five lanterns, a name on the list and home again';
    });

    await step('Icons and letters by name, a chess board and a touch stick that games fetch elsewhere', async () => {
      await bring('icon-shelf.html');
      const icons = JSON.parse(await inFrame().locator('body[data-done]').getAttribute('data-done', { timeout: 30000 }));
      await shot(page, 'made-icon-shelf');
      expect(!icons.length, `not drawn: ${icons.join('; ')}`);
      await bring('chess-club.html');
      const men = JSON.parse(await inFrame().locator('body[data-done]').getAttribute('data-done', { timeout: 30000 }));
      await shot(page, 'made-chess-club');
      expect(!men.length, `men without a picture: ${men.join('; ')}`);
      await bring('stick-walk.html');
      await inFrame().locator('body[data-ready]').waitFor({ timeout: 30000 });
      const area = await inFrame().locator('canvas').boundingBox();
      const at = (x, y) => [area.x + (x / 400) * area.width, area.y + (y / 600) * area.height];
      await page.mouse.move(...at(200, 470));
      await page.mouse.down();
      await page.mouse.move(...at(262, 470), { steps: 4 });
      await page.waitForTimeout(700);
      await shot(page, 'made-stick-walk');
      await page.mouse.up();
      const x = Number(await inFrame().locator('body').getAttribute('data-x'));
      expect(x > 230, `the hero went to ${x}`);
      return `icons, men and a stick, hero at ${x}`;
    });

    await step('A game that asks for the camera is told no, and its maker why', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.setInputFiles('#byog-hero-file', { name: 'wave.html', mimeType: 'text/html', buffer: Buffer.from('<!DOCTYPE html><html><head><title>Wave Hello</title></head><body><h1>Wave Hello</h1><p id="say">Allow the camera to play</p><script>navigator.mediaDevices.getUserMedia({ video: true }).then(() => { document.getElementById("say").textContent = "I see you"; }, (e) => { document.getElementById("say").textContent = "No camera: " + e.name; });</script></body></html>') });
      await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
      await page.waitForSelector('#cartridge-problem:not(.hidden)', { timeout: 12000 });
      expect((await page.locator('#cartridge-problem h2').innerText()).includes('camera'), 'the page does not say why');
      const said = await inFrame().locator('#say').innerText();
      expect(said === 'No camera: NotAllowedError', `the game says: ${said}`);
      await comeTo(page.locator('#cartridge-problem'));
      await shot(page, 'made-camera');
      return said;
    });

    await step('Publish the Phaser game unlisted', async () => {
      await page.goto(`${ORIGIN}/cartridge/${games.phaserLocal}`, { waitUntil: 'networkidle' }); // other games were open since
      games.phaser = await publish(page, {
        title: 'Star Catcher', author: 'Playthrough', tool: 'chatgpt',
        description: 'Move the paddle to catch falling stars.', listed: false
      });
      return `/g/${games.phaser}`;
    });

    await step('Like and share a published game', async () => {
      await page.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
      const before = await textOf(page, '#cartridge-like-count');
      await page.click('#cartridge-like-btn');
      await page.waitForFunction((b) => (document.querySelector('#cartridge-like-count')?.textContent || '').trim() !== b, (before || '').trim(), { timeout: 5000 }).catch(() => {});
      const after = await textOf(page, '#cartridge-like-count');
      expect(after !== before, 'like count did not change on screen');
      await page.click('#cartridge-share-btn');
      await page.waitForTimeout(800);
      await shot(page, 'share-nova-dash');
      await page.keyboard.press('Escape');
      return `likes ${before} -> ${after}`;
    });

    await step('A computer shows a code that brings the game to a phone', async () => {
      for (const address of [`/g/${games.nova}`, '/game/neon-chess']) {
        await page.goto(`${ORIGIN}${address}`, { waitUntil: 'networkidle' });
        await page.click('.control-btn--phone');
        await page.waitForSelector('#phone-code-overlay svg', { timeout: 8000 });
        await page.waitForTimeout(300);
        await shot(page, `phone-code${address.startsWith('/g/') ? '' : '-chess'}`);
        const size = await page.locator('.phone-code-card svg').boundingBox();
        expect(size.width >= 200 && size.height >= 200, `the code is only ${size.width} wide`);
        await page.keyboard.press('Escape');
        expect(await page.locator('#phone-code-overlay').count() === 0, 'Escape does not close the code');
      }
      return 'made game and built-in game';
    });

    await step('Gallery lists the two public games', async () => {
      await page.goto(`${ORIGIN}/explore`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      await shot(page, 'explore');
      await shot(page, 'explore-full', { fullPage: true });
      const body = await page.locator('main, #app, body').first().innerText();
      expect(body.includes('Sky Hopper') && body.includes('Nova Dash'), 'gallery is missing a public game');
      expect(!body.includes('Star Catcher'), 'unlisted game shows in gallery');
      await page.click('#explore-prompts');
      await page.waitForFunction(() => !document.querySelector('#explore-results')?.innerText.includes('Sky Hopper'), null, { timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(400);
      await shot(page, 'explore-prompts');
      const filtered = await page.locator('#explore-results').innerText();
      expect(filtered.includes('Nova Dash') && !filtered.includes('Sky Hopper'), `prompt filter shows the wrong games: ${filtered.slice(0, 160)}`);
      expect(filtered.includes('Prompt shared'), 'card does not say the prompt is shared');
      expect(page.url().includes('prompts=1'), 'prompt filter is not in the address');
      return 'both listed, unlisted hidden, prompt filter works';
    });

    await step('The gallery offers only the AI tools it has games from', async () => {
      await page.goto(`${ORIGIN}/explore?sort=new`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#explore-results .ugc-card:not(.ugc-card--skeleton)', { timeout: 8000 });
      const shown = await page.locator('.creator-tool-filter [data-tool]:visible').evaluateAll((all) => all.map((b) => b.dataset.tool));
      expect(shown.includes('claude') && shown.includes('gemini') && !shown.includes('grok'), `tools shown: ${shown.join(', ')}`);
      return shown.filter(Boolean).join(', ');
    });

    await step("This week's theme page lists the entered game", async () => {
      await page.goto(`${ORIGIN}/jam`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.jam-entries-grid, .jam-empty', { timeout: 8000 });
      await shot(page, 'jam', { fullPage: true });
      const body = await page.locator('#jam-entries').innerText();
      expect(body.includes('Nova Dash'), 'entered game is missing from the theme page');
      expect(!body.includes('Sky Hopper'), 'a game that did not enter shows on the theme page');
      await page.click('#jam-prompt-btn');
      await page.waitForTimeout(300);
      const themeClip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
      expect(themeClip.startsWith('Make me a browser game') && /weekly theme "[^"]+": .+ My idea: $/.test(themeClip), `theme prompt not copied: ${themeClip.slice(-120)}`);
      await page.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
      expect(await page.locator('.player-jam-chip').count() === 1, 'entered game page has no link to its theme');
      await page.click('#cartridge-badge-btn');
      await page.waitForTimeout(400);
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
      expect(clip.includes('/badge.svg') && clip.includes(`/g/${games.nova}`), `badge code not copied: ${clip.slice(0, 120)}`);
      const badge = await page.request.get(`${ORIGIN}/badge.svg`);
      expect(badge.ok() && (await badge.text()).includes('<svg'), 'badge picture missing');
      await page.setContent(`<body style="margin:0;padding:40px;background:#fff"><img src="${ORIGIN}/badge.svg" style="zoom:3"><br><br><div style="background:#0b0a12;padding:40px;display:inline-block"><img src="${ORIGIN}/badge.svg" style="zoom:3"></div></body>`);
      await page.waitForTimeout(500);
      await shot(page, 'badge');
      return 'Nova Dash listed';
    });

    await step('Game page shows how it was made, and the prompt copies', async () => {
      await page.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
      const box = page.locator('#creator-prompt');
      expect(await box.count() === 1, 'no "how it was made" panel on the game page');
      await box.locator('summary').click();
      await comeTo(box);
      await page.waitForTimeout(300);
      const text = await textOf(page, '#creator-prompt-text');
      expect(text.includes('Chaining kills refills it') && text.includes('\n\nNeon on deep navy'), `prompt not shown as written: ${text.slice(0, 120)}`);
      await shot(page, 'game-prompt');
      await comeTo(page.locator('#cartridge-flagships-grid')); // asked for when somebody comes near
      await page.waitForSelector('#cartridge-maker-section:not(.hidden)', { timeout: 6000 });
      const makerRow = await page.locator('#cartridge-maker-section').innerText();
      expect(/More from Playthrough/.test(makerRow) && makerRow.includes('Sky Hopper') && !makerRow.includes('Nova Dash'), `maker row wrong: ${makerRow.slice(0, 160)}`);
      await comeTo(page.locator('#cartridge-maker-section'));
      await shot(page, 'game-more-from-maker');
      await page.click('#creator-prompt-copy');
      await page.waitForTimeout(300);
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
      expect(clip === NOVA_PROMPT, 'copied prompt differs from what was shared');
      await page.click('#creator-prompt-remix');
      await page.waitForTimeout(300);
      const remix = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
      expect(remix.startsWith('Make me a browser game') && remix.endsWith(NOVA_PROMPT), `remix text is wrong: ${remix.slice(0, 80)}`);
      const list = await page.request.get(`${ORIGIN}/api/games?sort=new`);
      expect(!JSON.stringify(await list.json()).includes('Chaining kills'), 'gallery list sends the prompt');
      return 'prompt shown, copied and remixed';
    });

    await step('The new games feed lists the public games and not the unlisted one', async () => {
      const res = await page.request.get(`${ORIGIN}/feed.xml`);
      expect(res.ok(), `feed answered ${res.status()}`);
      const xml = await res.text();
      expect(xml.includes('<feed') && xml.includes('Nova Dash') && xml.includes('Sky Hopper'), 'feed is missing a public game');
      expect(!xml.includes('Star Catcher'), 'unlisted game shows in the feed');
      return `${(xml.match(/<entry>/g) || []).length} entries`;
    });

    await step('Home shows fresh games', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      const body = await page.locator('body').innerText();
      await shot(page, 'home-with-games', { fullPage: true });
      return body.includes('Nova Dash') ? 'fresh row has Nova Dash' : 'fresh row does NOT show new games';
    });

    await step('My games lists all three and edits one', async () => {
      await page.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      await shot(page, 'my-games');
      const body = await page.locator('body').innerText();
      expect(['Sky Hopper', 'Nova Dash', 'Star Catcher'].every(t => body.includes(t)), 'My games is missing a game');
      // Private copies of the published three stay out; a game saved and never published gets its own row
      const privateRow = await page.locator('#mygames-saved').evaluate((s) => (s.classList.contains('hidden') ? [] : [...s.querySelectorAll('.ugc-card-title')].map((t) => t.textContent)));
      expect(!privateRow.some((t) => ['Sky Hopper', 'Nova Dash', 'Star Catcher'].includes(t)), `published games show again as private: ${privateRow.join(', ')}`);
      const note = await textOf(page, '.mygames-prompt-note');
      expect(note.startsWith('2 of your games don’t show how they were made'), `prompt note wrong: ${note}`);
      // My games lists the games; Edit sits on each game's own page.
      await page.locator('a[href^="/g/"]').filter({ hasText: 'Sky Hopper' }).first().click();
      await page.waitForSelector('#cartridge-edit-btn', { timeout: 10000 });
      await page.click('#cartridge-edit-btn');
      await page.waitForSelector('#creator-sheet-form', { timeout: 8000 });
      await page.fill('#creator-sheet-form textarea[name="description"]', 'Edited during the playthrough.');
      await shot(page, 'edit-sheet');
      await page.click('#creator-sheet-submit');
      await page.waitForTimeout(1500);
      return 'edit saved';
    });

    await step('A maker who comes back reads what happened to their games', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      expect(await page.locator('.maker-news').count() === 0, 'news without anything new');
      // As if the last visit was before the plays the games have now
      await page.evaluate(() => {
        const seen = JSON.parse(localStorage.getItem('nexora_maker_seen_v1'));
        for (const g of Object.values(seen.games)) g.plays = 0;
        localStorage.setItem('nexora_maker_seen_v1', JSON.stringify(seen));
        localStorage.setItem('nexora_maker_latest_v1', JSON.stringify({ at: 0, games: {} }));
      });
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('a.maker-news', { timeout: 8000 });
      await shot(page, 'maker-news');
      const line = await textOf(page, 'a.maker-news');
      expect(/since your last visit.*\d+ plays?/i.test(line), `the line says: ${line}`);
      await page.click('a.maker-news');
      await page.waitForSelector('.maker-news--page', { timeout: 8000 });
      const cards = await page.locator('#mygames-results').innerText();
      expect(/\(\+\d+\)/.test(cards), 'no card says how many plays are new');
      await shot(page, 'maker-news-games');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      expect(await page.locator('a.maker-news').count() === 0, 'read news is still shown as new');
      return line;
    });

    await step('A game saved here and never published shows under My games, once', async () => {
      const html = '<!doctype html><html><head><title>Quiet Draft</title></head><body><canvas id="c" width="320" height="200"></canvas><script>const x=document.getElementById("c").getContext("2d");let t=0;(function f(){t++;x.fillStyle="#123";x.fillRect(0,0,320,200);x.fillStyle="#fc3";for(let i=0;i<9;i++)x.fillRect((t+i*37)%320,20*i,14,14);requestAnimationFrame(f)})()</script></body></html>';
      for (let i = 0; i < 2; i += 1) {
        await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await page.setInputFiles('#byog-hero-file', { name: 'quiet-draft.html', mimeType: 'text/html', buffer: Buffer.from(html) });
        await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
        await page.waitForTimeout(3200);
      }
      await page.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      await shot(page, 'my-games-draft', { fullPage: true });
      const row = await page.locator('#mygames-saved .ugc-card-title').allInnerTexts();
      expect(row.filter((t) => t.trim() === 'Quiet Draft').length === 1, `saved games listed: ${row.join(', ') || 'none'}`);
      await page.locator('#mygames-saved .ugc-card-link').filter({ hasText: 'Quiet Draft' }).click();
      await page.waitForSelector('#cartridge-publish-btn', { timeout: 10000 });
      await page.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
      return row.join(', ');
    });

    await step('Creator page shows the creator\'s public games', async () => {
      const link = page.locator('a[href^="/u/"]').first();
      const href = await link.getAttribute('href').catch(() => null);
      expect(href, 'no link to a creator page found on My games');
      await page.goto(`${ORIGIN}${href}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      await shot(page, 'creator-page');
      expect(await page.locator('.creator-profile-themes .player-jam-chip').count() === 1, 'creator page does not show the weekly theme Nova Dash entered');
      const head = await textOf(page, '.creator-profile-head p');
      expect(head.includes('Prompts shared: 1'), `creator page does not count shared prompts: ${head}`);
      return href;
    });

    await step('Search finds a creator game', async () => {
      await page.goto(`${ORIGIN}/search?q=hopper`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      await shot(page, 'search-hopper');
      const body = await page.locator('body').innerText();
      if (!body.includes('Sky Hopper')) return 'search does NOT find creator games';
      const heading = await page.locator('#search-title-text').innerText().catch(() => '');
      expect(!/^0 /.test(heading.trim()), `search heading says "${heading}" above a game it found`);
      const emptyShown = await page.locator('#search-empty:not(.hidden)').count();
      expect(emptyShown === 0, 'search shows "no matching games" above a game it found');
      await page.goto(`${ORIGIN}/search?q=zombie`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      await shot(page, 'search-nothing');
      const suggestions = await page.locator('#search-empty .search-suggest-grid .game-card').count();
      expect(suggestions >= 3, `a search with no match offers games to try (got ${suggestions})`);
      await page.click('#search-make-copy');
      await page.waitForTimeout(300);
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
      expect(clip.endsWith('The game I want: zombie'), `the prompt for a missing game ends with "${clip.slice(-40)}"`);
      return `found; heading "${heading}"; empty search offers ${suggestions} games and a prompt`;
    });

    await step('Search: fast typing, other languages and dead ends', async () => {
      const ids = () => page.$$eval('#search-grid .game-card', (els) => els.map((el) => el.querySelector('a')?.getAttribute('href') || ''));
      for (const [q, id] of [['schach', 'neon-chess'], ['juegos de coches', 'neon-drift-3d'], ['mots', 'word-block'], ['車のゲーム', 'cyber-drifter-2099']]) {
        await page.goto(`${ORIGIN}/search?q=${encodeURIComponent(q)}`, { waitUntil: 'networkidle' });
        const found = await ids();
        expect(found.some((h) => h.endsWith(`/game/${id}`)), `"${q}" does not find ${id} (${found.join(', ') || 'nothing'})`);
      }
      // Enter comes before the suggestions do: the results must stay free of a late list.
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.fill('#global-search-input', 'castle');
      await page.press('#global-search-input', 'Enter');
      await page.waitForURL('**/search?q=castle');
      await page.waitForTimeout(500);
      expect(await page.locator('#header-search-dropdown:not(.hidden)').count() === 0, 'suggestions open on top of the results');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.keyboard.press('Control+k');
      await page.fill('#cp-search', 'pinball');
      await page.press('#cp-search', 'Enter');
      await page.waitForURL('**/game/quantum-pinball');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.keyboard.press('Control+k');
      await page.fill('#cp-search', 'zombie');
      await page.waitForSelector('#cp-results .search-look-ai');
      await shot(page, 'palette-nothing');
      await page.press('#cp-search', 'Enter');
      await page.waitForURL('**/search?q=zombie');
      await page.goto(`${ORIGIN}/category/2-player`, { waitUntil: 'networkidle' });
      expect(await page.locator('.category-page .starter-card').count() === 7, 'the two-player page does not name the seven small games for two');
      await page.locator('.category-page .search-small').scrollIntoViewIfNeeded();
      await shot(page, 'category-small');
      // A small game has its own row on the page and opens straight from the box
      await page.goto(`${ORIGIN}/search?q=air%20hockey`, { waitUntil: 'networkidle' });
      expect(await page.locator('#search-small:not(.hidden) .starter-card[href$="/mini/puck-duel"]').count() === 1, '"air hockey" does not find Puck Duel');
      expect(/1/.test(await textOf(page, '#search-title-text')), `the heading says "${await textOf(page, '#search-title-text')}"`);
      await shot(page, 'search-small');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.fill('#global-search-input', 'memory game');
      await page.waitForSelector('#header-search-dropdown:not(.hidden) .search-dropdown-item[data-game-id="starter-pairs"]', { timeout: 5000 });
      await shot(page, 'search-small-box');
      await page.press('#global-search-input', 'ArrowDown');
      await page.press('#global-search-input', 'Enter');
      await page.waitForURL('**/mini/pairs');
      return 'four languages, quick Enter in both search boxes, and a way on when nothing fits';
    });

    await step('Bundled first-party game page plays', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const href = await page.locator('a[href^="/game/"]').first().getAttribute('href').catch(() => null);
      expect(href, 'no /game/ link on home');
      await page.goto(`${ORIGIN}${href}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2500);
      await shot(page, 'first-party-game');
      await shot(page, 'first-party-game-full', { fullPage: true });
      return href;
    });

    await step('Star Road: stars from a game reach the home page', async () => {
      const frame = await builtInFrame(page);
      expect(frame, 'no built-in game frame on the game page');
      await frame.waitForFunction(() => !!window.NexoraSDK, null, { timeout: 8000 });
      await frame.evaluate(() => window.NexoraSDK.reportStars('level-1', 3, 10));
      await page.waitForTimeout(700);
      await shot(page, 'star-road-toast');
      const toast = await page.locator('.toast, [role="status"]').allInnerTexts().catch(() => []);
      const chipText = (await page.locator('#player-stars-text').first().innerText().catch(() => '')).trim();
      expect(/^3\/\d+ stars$/.test(chipText), `game page star chip reads "${chipText}" after a 3-star report`);
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      const road = page.locator('.star-road').first();
      await road.scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForTimeout(700);
      await shot(page, 'star-road-home');
      const total = await page.locator('.star-road-total').first().innerText().catch(() => '');
      expect(total.trim() === '3', `Star Road total is "${total}" after a 3-star report`);
      const chip = await page.locator('.card-stars-chip').count();
      expect(chip >= 1, 'no star chip on the game card');
      return `toast="${toast.join(' | ').slice(0, 80)}" page chip="${chipText}" total=${total} chips=${chip}`;
    });

    const gameFrame = async (id) => {
      for (let i = 0; i < (ENGINE === 'chromium' ? 40 : 100); i++) {
        const frame = await builtInFrame(page, id);
        // The loading card must be gone too: a press on a covered button makes the test scroll the page
        // about and try again, and the button then moves away under the press.
        const open = await page.evaluate(() => { const o = document.getElementById('player-loading-overlay'); return !o || o.classList.contains('hidden'); }).catch(() => false);
        if (open && frame && await frame.evaluate(() => document.readyState === 'complete' && !!window.NexoraSDK).catch(() => false)) {
          await page.waitForTimeout(500); // the card fades out for a moment longer
          return frame;
        }
        await page.waitForTimeout(200);
      }
      throw new Error(`no ${id} frame on the page`);
    };

    await step('Home opens a builder, and the link to your own level works', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const card = page.locator('.home-build-card[data-game="draw-to-smash"]');
      await comeTo(card);
      await page.waitForTimeout(700);
      await shot(page, 'home-build');
      await card.click();
      let frame = await gameFrame('draw-to-smash');
      await frame.waitForSelector('#puzzle-builder-modal:not(.hidden)', { timeout: 8000 });
      await page.waitForTimeout(800);
      await shot(page, 'level-builder');
      await frame.click('#pb-preset-btn');
      await frame.click('#pb-share-btn');
      await frame.waitForFunction(() => (document.getElementById('pb-share-status').textContent || '').length > 3, null, { timeout: 5000 });
      const said = await frame.evaluate(() => document.getElementById('pb-share-status').textContent);
      const link = page.url();
      expect(/[?&]p=[zu]\.[\w-]+/.test(link), `the address did not take the level: ${link.slice(0, 120)}`);
      await page.goto(link, { waitUntil: 'networkidle' });
      frame = await gameFrame('draw-to-smash');
      await frame.waitForSelector('#shared-puzzle-banner.show', { timeout: 8000 });
      await shot(page, 'friends-level');
      return `"${said}", link of ${link.length} characters opens the friend's level`;
    });

    await step('Time trial: a lap becomes a ghost, and a friend races it from a link', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: ENGINE !== 'firefox', hasTouch: true, serviceWorkers: 'block' });
      try {
        const ready = async (p) => { for (let i = 0; i < 120; i++) { const f = await builtInFrame(p, 'cyber-drifter-2099'); if (f && await f.evaluate(() => gameState === 'START' && !document.getElementById('startScreen').classList.contains('hidden')).catch(() => false)) return f; await p.waitForTimeout(200); } throw new Error('no title'); };
        // Somebody who knows the road takes the wheel
        const wheel = () => { setInterval(() => { if (gameState !== 'PLAYING') return; const n = TRACK_WAYPOINTS.length, q = TRACK_WAYPOINTS[(currentWaypointIdx + 3) % n], d = turnTo(Math.atan2(q.y - car.y, q.x - car.x) - car.angle); input.left = d < -0.05; input.right = d > 0.05; input.accel = true; }, 16); };
        await page.goto(`${ORIGIN}/game/cyber-drifter-2099`, { waitUntil: 'load' });
        const mine = await ready(page);
        await page.waitForTimeout(700);
        await shot(page, 'trial-title');
        await mine.click('#trialBtn');
        await mine.evaluate(wheel);
        await mine.waitForFunction(() => trial && currentLap === 2 && lapElapsed > 2.5, null, { timeout: 60_000 });
        expect(await mine.evaluate(() => Boolean(ghostNow())), 'the second lap has no ghost');
        await shot(page, 'trial-ghost');
        await mine.evaluate(() => { currentLap = TOTAL_LAPS; });
        await mine.waitForSelector('.nx-card .nx-btn', { timeout: 60_000 });
        await page.waitForTimeout(700);
        await shot(page, 'trial-end');
        await mine.locator('.nx-card .nx-btn', { hasText: 'Send my ghost' }).click();
        await page.waitForFunction(() => /[?&]g=1\./.test(location.search), null, { timeout: 8000 });
        const friend = await ctx.newPage();
        await friend.goto(page.url(), { waitUntil: 'load' });
        const theirs = await ready(friend);
        const says = await theirs.locator('#tagline').innerText();
        expect(/beat their ghost/.test(says), `the friend reads: ${says}`);
        await friend.waitForTimeout(700);
        await shot(friend, 'trial-friend');
        await theirs.click('#startBtn');
        await theirs.evaluate(wheel);
        await theirs.waitForFunction(() => trial && crossedStart && lapElapsed > 1.6, null, { timeout: 60_000 });
        await shot(friend, 'trial-friend-race');
        return `${says} Link of ${page.url().length} characters`;
      } finally { await ctx.close().catch(() => {}); }
    });

    await step('Chess by link: a move goes to a friend and one comes back', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      try {
        const friend = await ctx.newPage();
        const open = async (p, url) => {
          await p.goto(url, { waitUntil: 'load' });
          for (let i = 0; i < 100; i++) {
            const f = await builtInFrame(p, 'neon-chess');
            const clear = await p.evaluate(() => { const o = document.getElementById('player-loading-overlay'); return !o || o.classList.contains('hidden'); }).catch(() => false);
            if (f && clear && await f.evaluate(() => document.readyState === 'complete').catch(() => false)) { await p.waitForTimeout(600); return f; }
            await p.waitForTimeout(200);
          }
          throw new Error(`no chess board at ${url}`);
        };
        const move = async (f, from, to) => {
          for (const name of [from, to]) {
            await f.waitForFunction(() => moveAnims.length === 0);
            const at = await f.evaluate((n) => squareCenter((8 - Number(n[1])) * 8 + n.charCodeAt(0) - 97), name);
            await f.locator('#chessCanvas').click({ position: at });
          }
        };
        const words = (f) => f.locator('#linkModal.active .sheet').innerText({ timeout: 8000 });

        await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
        const card = page.locator('.home-build-card[data-game="neon-chess"]');
        await comeTo(card);
        await page.waitForTimeout(900);
        await shot(page, 'chess-link-card');
        const mine = await open(page, new URL(await card.getAttribute('href'), ORIGIN).href);
        await page.waitForTimeout(700);
        await move(mine, 'e2', 'e4');
        await mine.waitForSelector('#linkModal.active', { timeout: 8000 });
        await page.waitForTimeout(500);
        await shot(page, 'chess-link-send');
        await mine.click('#linkGoBtn');
        await page.waitForFunction(() => /[?&]p=0k/.test(location.search), null, { timeout: 8000 });
        await page.waitForTimeout(700);
        const sent = await words(mine);
        await shot(page, 'chess-link-sent');
        expect(/Waiting for your friend/.test(sent), `after sending the game says: ${sent}`);

        let theirs = await open(friend, page.url());
        const asked = await words(theirs);
        expect(/black pieces/.test(asked), `the friend reads: ${asked}`);
        await shot(friend, 'chess-link-friend');
        await theirs.click('#linkGoBtn');
        await friend.waitForTimeout(1500);
        expect(await theirs.evaluate(() => viewFlip && board[36] === (WHITE | PAWN)), 'the friend does not see the pawn on e4 from the black side');
        await move(theirs, 'e7', 'e5');
        await theirs.waitForSelector('#linkModal.active', { timeout: 8000 });
        await theirs.click('#linkGoBtn');
        await friend.waitForFunction(() => /[?&]p=0kMc/.test(location.search), null, { timeout: 8000 });
        await friend.waitForTimeout(500);
        await shot(friend, 'chess-link-friend-sent');
        await theirs.click('#linkBoardBtn');
        await friend.waitForTimeout(500);
        await shot(friend, 'chess-link-friend-board');

        const back = await open(page, friend.url());
        expect(/Your friend has moved/.test(await words(back)), 'the answer does not greet the first player');
        await back.click('#linkGoBtn');
        await page.waitForTimeout(1200);
        const state = await back.evaluate(() => ({ men: board[28] === (BLACK | PAWN) && board[36] === (WHITE | PAWN), turn: currentTurn === mySide && mySide === WHITE }));
        expect(state.men && state.turn, `the board after one round: ${JSON.stringify(state)}`);
        await shot(page, 'chess-link-back');

        // The shortest mate: the one who gives it sends it on, the other opens it and sees the end
        theirs = await open(friend, `${ORIGIN}/game/neon-chess?p=1tMc2m`);
        await theirs.click('#linkGoBtn');
        await friend.waitForTimeout(1200);
        await move(theirs, 'd8', 'h4');
        await theirs.waitForSelector('.nx-card .nx-btn', { timeout: 10000 });
        await friend.waitForTimeout(1500);
        const end = await theirs.locator('.nx-card').innerText();
        expect(/Checkmate/i.test(end) && /Send the link/.test(end), `the end card reads: ${end.slice(0, 200)}`);
        await shot(friend, 'chess-link-mate');
        await theirs.locator('.nx-card .nx-btn', { hasText: 'Send the link' }).click();
        await friend.waitForFunction(() => /[?&]p=1tMc2mDn/.test(location.search), null, { timeout: 8000 });
        await friend.waitForTimeout(600);
        await shot(friend, 'chess-link-mate-sent');
        const beaten = await open(page, friend.url());
        await beaten.click('#linkGoBtn');
        await beaten.waitForSelector('.nx-card .nx-btn', { timeout: 10000 });
        await page.waitForTimeout(1500);
        const lost = await beaten.locator('.nx-card').innerText();
        expect(/Your friend wins/.test(lost), `the beaten player reads: ${lost.slice(0, 200)}`);
        await shot(page, 'chess-link-lost');
        return 'e4 went out, e5 came back, and a mate reached the other side';
      } finally { await ctx.close(); }
    });

    await step("Solving a friend's level says who saved more ink", async () => {
      await page.goto(`${ORIGIN}/game/draw-to-smash`, { waitUntil: 'networkidle' });
      let frame = await gameFrame('draw-to-smash');
      await frame.waitForFunction(() => Boolean(window.drawSmashGame));
      await frame.evaluate(() => {
        const level = { name: 'Your own puzzle', budget: 1300, items: [{ type: 'egg', nx: 0.4, ny: 1 }, { type: 'wood', nx: 0.4, ny: 0.5, nw: 0.2, nh: 0.04, angle: 0 }] };
        customInk.set(customKey(level), 72);
        return copyPuzzleLink(level);
      });
      await page.goto(page.url(), { waitUntil: 'networkidle' });
      frame = await gameFrame('draw-to-smash');
      await frame.waitForSelector('#shared-puzzle-banner.show', { timeout: 8000 });
      const asked = await frame.evaluate(() => document.getElementById('shared-puzzle-banner').textContent);
      expect(/72%/.test(asked), `the start screen does not name the result to beat: ${asked}`);
      await shot(page, 'friends-level-dare');
      await frame.evaluate(() => document.getElementById('btn-play-game').click());
      await page.waitForTimeout(600);
      await frame.evaluate(() => { inkRemaining = maxInkBudget * 0.8; handleVictory(); });
      await frame.waitForSelector('.nx-card .nx-btn', { timeout: 8000 });
      await page.waitForTimeout(1200);
      const card = await frame.evaluate(() => document.querySelector('.nx-card').innerText);
      expect(/You saved 80% of the ink\. Your friend saved 72%\./.test(card), `the end card does not say who won: ${card.slice(0, 200)}`);
      await shot(page, 'friends-level-won');
      return asked;
    });

    await step('A card for two opens its game with both people already in it', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const cards = page.locator('.home-duo-card');
      expect(await cards.count() === 6, `the row for two holds ${await cards.count()} games`);
      await comeTo(cards.nth(3));
      await page.waitForFunction(() => [...document.querySelectorAll('.home-duo-art')].every((i) => i.complete && i.naturalWidth), null, { timeout: 8000 });
      await shot(page, 'home-duo');
      await comeTo(page.locator('.home-small'));
      await page.waitForTimeout(700);
      await shot(page, 'home-small');
      if (ENGINE === 'chromium') {
        await cards.nth(0).hover();
        await page.waitForFunction(() => { const v = document.querySelector('.home-duo-card video'); return v && v.classList.contains('is-playing') && v.currentTime > 0.3; }, null, { timeout: 8000 });
        await shot(page, 'home-duo-moving');
      }
      const said = [];
      for (const [id, mark] of [['grid-overload', 'crew'], ['stickman-rope', 'duel'], ['retro-blocks', 'duel']]) {
        if (id !== 'grid-overload') await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await comeTo(page.locator(`.home-duo-card[href*="${id}"]`));
        await page.locator(`.home-duo-card[href*="${id}"]`).click();
        const frame = await gameFrame(id);
        await frame.waitForFunction((m) => document.body.classList.contains(m), mark, { timeout: 15000 });
        await page.waitForTimeout(900);
        await shot(page, `two-${id}`);
        said.push(id);
      }
      return said.join(', ');
    });

    await step('Our upright games show the room around their board on a computer', async () => {
      const said = [];
      for (const id of ['retro-blocks', 'word-block', 'water-sort']) {
        await page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'networkidle' });
        const frame = await gameFrame(id);
        await frame.locator('canvas').first().waitFor({ state: 'attached' });
        await page.waitForTimeout(700);
        const share = await page.evaluate(() => {
          const box = document.getElementById('player-viewport-frame').getBoundingClientRect();
          return document.querySelector('#player-viewport-frame iframe').getBoundingClientRect().width / box.width;
        });
        await shot(page, `wide-${id}`);
        if (share < 0.98) throw new Error(`${id} fills ${Math.round(share * 100)}% of the width`);
        said.push(id);
      }
      return said.join(', ');
    });

    await step('A game night: names, a round at the same time, a round in turns, and a winner', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await comeTo(page.locator('.night-band'));
      await page.locator('.night-band').click();
      await page.waitForSelector('#night-form');
      await page.fill('[data-name="0"]', 'Ann');
      await page.fill('[data-name="1"]', 'Ben');
      await page.locator('.night-lengths label').first().click();
      await page.locator('[data-next-face="1"]').click();
      expect(await page.locator('.night-round').count() === 3, `best of three holds ${await page.locator('.night-round').count()} rounds`);
      expect(await page.inputValue('[data-name="0"]') === 'Ann', 'the names are gone after picking the rounds');
      await page.waitForFunction(() => [...document.querySelectorAll('.night-round > img')].every((i) => i.complete && i.naturalWidth), null, { timeout: 8000 });
      await shot(page, 'night-setup', { fullPage: true });
      await page.locator('.night-start').click();
      await page.waitForSelector('[href*="night=1"]');
      await shot(page, 'night-board', { fullPage: true });
      const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('nexora_game_night')));
      const before = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('nexora_highscore_')).map((k) => [k, localStorage.getItem(k)]).join());
      let plan = await kept();
      await page.locator('.night-start').click();
      let frame = await gameFrame(plan.rounds[0].game);
      await frame.waitForFunction(() => /\b(?:duel|for-two)\b/.test(document.body.className), null, { timeout: 15000 });
      expect(/Ann/.test(await page.locator('.night-strip').innerText()), 'the score is not beside the way back');
      expect(await frame.evaluate(() => window.NexoraNames.join()) === 'Ann,Ben', 'the game does not know the two by name');
      await page.waitForTimeout(1200);
      await shot(page, 'night-round-1');
      await frame.evaluate((gameId) => window.NexoraSDK.gameOver({ score: 0, gameId, winner: 1 }), plan.rounds[0].game);
      await page.waitForSelector('.night-cover .night-board', { timeout: 8000 });
      expect(/Ben/.test(await page.locator('.night-line').innerText()), `the card says "${await page.locator('.night-line').innerText()}"`);
      await page.waitForTimeout(500);
      await shot(page, 'night-result');
      await page.locator('[data-night-go]').click();
      frame = await gameFrame(plan.rounds[1].game);
      expect(/Ann/.test(await page.locator('.night-line').innerText()), 'the first to play is not named');
      await page.locator('[data-night-go]').click();
      await page.waitForTimeout(400);
      await frame.evaluate((gameId) => window.NexoraSDK.gameOver({ score: 500, gameId }), plan.rounds[1].game);
      await page.waitForFunction(() => /Ben/.test(document.querySelector('.night-cover:not(.hidden) .night-line')?.textContent || ''), null, { timeout: 12000 });
      await page.waitForTimeout(700);
      await shot(page, 'night-turn');
      frame = await gameFrame(plan.rounds[1].game);
      await page.locator('[data-night-go]').click();
      await page.waitForTimeout(400);
      await frame.evaluate((gameId) => window.NexoraSDK.gameOver({ score: 900, gameId }), plan.rounds[1].game);
      await page.waitForSelector('.night-cover .night-board', { timeout: 8000 });
      await page.locator('[data-night-go]').click();
      await page.waitForSelector('.night-head--won', { timeout: 8000 });
      await page.waitForTimeout(700);
      await shot(page, 'night-winner', { fullPage: true });
      plan = await kept();
      expect(plan.done && plan.rounds.filter((r) => r.won === 1).length === 2, `the night was kept as ${JSON.stringify(plan).slice(0, 300)}`);
      const after = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('nexora_highscore_')).map((k) => [k, localStorage.getItem(k)]).join());
      expect(before === after, `a round for two changed this player's records: ${before} became ${after}`);
      await page.locator('[data-new]').click();
      await page.waitForSelector('#night-form');
      expect(await page.inputValue('[data-name="1"]') === 'Ben', 'the next night does not know the two any more');
      return plan.rounds.map((r) => r.game).join(', ');
    });

    await step('A car you buy is still yours after a reload', async () => {
      await page.goto(`${ORIGIN}/game/neon-drift-3d?build=1`, { waitUntil: 'networkidle' });
      let frame = await gameFrame('neon-drift-3d');
      await frame.waitForSelector('#track-builder-modal.show', { timeout: 8000 });
      await page.waitForTimeout(600);
      await shot(page, 'track-builder');
      await frame.evaluate(() => { window.closeTrackBuilder(); driftCredits = 1000; window.openShop(); selectCar('wedge'); });
      await page.waitForTimeout(1500);
      await page.goto(`${ORIGIN}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
      frame = await gameFrame('neon-drift-3d');
      const garage = await frame.evaluate(() => ({ cars: unlockedCars.slice(), car: selectedCarId, credits: driftCredits }));
      expect(garage.cars.includes('wedge') && garage.car === 'wedge' && garage.credits === 650, `after a reload the garage holds ${JSON.stringify(garage)}`);
      return JSON.stringify(garage);
    });

    await step("A friend's link brings their ghost car, and the end card says who won", async () => {
      await page.goto(`${ORIGIN}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
      let frame = await gameFrame('neon-drift-3d');
      await frame.waitForFunction(() => typeof window.shareTrackAndGhost === 'function');
      // The friend: thirty seconds on a road of their own
      await frame.evaluate(() => {
        activeTrackPieces = [1, 4, 7, 5, 8, 3, 0, 2, 9];
        sharedTrackLoaded = true;
        ghostTrackKey = trackKey();
        bestGhostFrames = Array.from({ length: 301 }, (_, i) => ({ t: i / 10, zProgress: i * 1700, xOffset: Math.sin(i / 9) * 0.5, yawAngle: 0, driftFlag: false, end: i === 300 }));
        return window.shareTrackAndGhost('gameover-share-status');
      });
      const link = page.url();
      expect(/[?&]t=/.test(link) && /[?&]g=[dr]\./.test(link), `the address did not take the race: ${link.slice(0, 120)}`);
      await page.goto(link, { waitUntil: 'networkidle' });
      frame = await gameFrame('neon-drift-3d');
      await frame.waitForSelector('#shared-challenge-banner.show', { timeout: 8000 });
      await shot(page, 'friends-race');
      await frame.click('#btn-start');
      await page.waitForTimeout(1500);
      await frame.evaluate(() => { raceElapsedSec = 28; triggerFinishLap(); });
      await frame.waitForSelector('.nx-card .nx-btn', { timeout: 8000 });
      await page.waitForTimeout(1200);
      const card = await frame.evaluate(() => document.querySelector('.nx-card').innerText);
      expect(/You beat your friend by 2\.\d s/.test(card), `the end card does not say who won: ${card.slice(0, 200)}`);
      await frame.click('.nx-card .nx-btn:has-text("Copy share link")');
      await frame.waitForSelector('.nx-card .nx-btn:has-text("link")', { timeout: 5000 });
      await page.waitForTimeout(500);
      await shot(page, 'friends-race-won');
      return 'two seconds quicker than the ghost, and the card stays open while the link is copied';
    });

    await step("Players' roads and traps: race a record, put your own up, and find it in the gallery", async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await comeTo(page.locator('.home-build-all[href="/builds"]'));
      await page.locator('.home-build-all[href="/builds"]').click();
      await page.waitForURL('**/builds**'); // the home page shows builds of its own
      await page.waitForSelector('.builds-page a.build-card .build-picture', { timeout: 10000 });
      const roads = await page.locator('a.build-card').count();
      expect(roads >= 8, `the gallery opens with ${roads} roads`);
      await page.waitForTimeout(500);
      await shot(page, 'builds-roads', { fullPage: true });
      await page.locator('[data-kind="draw-to-smash"]').click();
      await page.waitForSelector('a.build-card[href*="draw-to-smash"]', { timeout: 8000 });
      expect(/of=traps/.test(page.url()), 'the address does not say that traps are showing');
      await shot(page, 'builds-traps', { fullPage: true });

      // Each starter trap stands still until somebody draws: none falls apart or breaks its own eggs
      const traps = await page.locator('a.build-card[href*="draw-to-smash"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
      for (const [i, href] of traps.entries()) {
        await page.goto(`${ORIGIN}${href}`, { waitUntil: 'networkidle' });
        const one = await gameFrame('draw-to-smash');
        await one.waitForFunction(() => window.drawSmashGame && drawSmashGame.getState().isCustom, null, { timeout: 8000 });
        const eggsThen = await one.evaluate(() => { document.getElementById('btn-play-game').click(); return drawSmashGame.getState().eggsRemaining; });
        await page.waitForTimeout(3500);
        const now = await one.evaluate(() => drawSmashGame.getState());
        await shot(page, `build-trap-${i + 1}`);
        expect(now.gameState === 'PLAYING' && now.eggsRemaining === eggsThen, `trap ${href} does not wait: ${JSON.stringify(now)}`);
      }
      await page.goto(`${ORIGIN}/builds?of=traps`, { waitUntil: 'networkidle' });
      await page.waitForSelector('a.build-card[href*="draw-to-smash"]', { timeout: 8000 });

      // Somebody's trap: its best result stands on the title, and a better one is a record
      await page.locator('a.build-card[href*="draw-to-smash"]').first().click();
      let frame = await gameFrame('draw-to-smash');
      await frame.waitForSelector('#shared-puzzle-banner.show', { timeout: 8000 });
      expect(/NexoraPlay saved \d+% of the ink/.test(await frame.evaluate(() => document.getElementById('shared-puzzle-banner').textContent)), 'the title does not name the result to beat');
      await page.waitForSelector('.build-bar', { timeout: 8000 });
      await shot(page, 'build-trap');
      await page.locator('[data-build="like"]').click();
      await page.waitForFunction(() => document.querySelector('[data-build="like"]')?.innerText.trim() === '1', null, { timeout: 8000 });
      await frame.evaluate(() => document.getElementById('btn-play-game').click());
      await page.waitForTimeout(900);
      await shot(page, 'build-trap-play');
      await frame.evaluate(() => { inkRemaining = maxInkBudget * 0.95; handleVictory(); });
      await page.waitForFunction(() => /New record: 95/.test(document.querySelector('.build-bar')?.innerText || ''), null, { timeout: 8000 });
      await frame.waitForSelector('.nx-card .nx-btn', { timeout: 8000 });
      await page.waitForTimeout(1200);
      await shot(page, 'build-trap-record');

      // The fastest lap in the world: raced as a ghost, and beaten by a fifth of a second
      await page.goto(`${ORIGIN}/builds?of=laps`, { waitUntil: 'networkidle' });
      await page.waitForSelector('a.build-card[href*="cyber-drifter-2099"]', { timeout: 8000 });
      expect(await page.locator('a.build-card').count() === 12, `${await page.locator('a.build-card').count()} circuits in the gallery`);
      await shot(page, 'builds-laps', { fullPage: true });
      await page.locator('a.build-card').first().click();
      frame = await gameFrame('cyber-drifter-2099');
      await frame.waitForFunction(() => friendLap && friendLap.who === 'NexoraPlay', null, { timeout: 8000 });
      await page.waitForTimeout(600);
      await shot(page, 'build-lap');
      await frame.evaluate(() => document.getElementById('startBtn').click());
      await frame.waitForFunction(() => gameState === 'PLAYING' && raceCountdown <= 0, null, { timeout: 15000 });
      await page.waitForTimeout(1200);
      await shot(page, 'build-lap-race');
      await frame.evaluate(() => { trial.rec = friendLap.frames.slice(); trialLap(friendLap.time - 0.2); });
      await page.waitForFunction(() => /New record: 7\.58/.test(document.querySelector('.build-bar')?.innerText || ''), null, { timeout: 8000 });

      // A road of your own goes up, with your ghost on it
      await page.goto(`${ORIGIN}/game/neon-drift-3d?build=1`, { waitUntil: 'networkidle' });
      frame = await gameFrame('neon-drift-3d');
      await frame.waitForSelector('#track-builder-modal.show', { timeout: 8000 });
      const plan = await frame.evaluate(() => {
        builderPieces = [0, 1, 1, 4, 6, 3, 5, 7, 2, 9];
        window.raceCustomTrack();
        return builderPieces.join('');
      });
      await page.waitForTimeout(1500);
      await frame.evaluate(() => {
        recordedGhostFrames = Array.from({ length: 280 }, (_, i) => ({ t: i / 10, zProgress: i * 1700, xOffset: Math.sin(i / 9) * 0.5, yawAngle: 0, driftFlag: false }));
        raceElapsedSec = 28;
        triggerFinishLap();
      });
      await frame.waitForSelector('.nx-card .nx-btn', { timeout: 8000 });
      await page.waitForTimeout(1200);
      await shot(page, 'build-own-road');
      await frame.click('.nx-card .nx-btn:has-text("Let everybody race it")');
      await page.waitForSelector('.build-bar', { timeout: 10000 });
      await frame.waitForSelector('.nx-card :text("Your road is up")', { timeout: ENGINE === 'webkit' ? 30000 : 8000 }); // a 3D picture takes Safari's test machine seconds
      await shot(page, 'build-own-road-up');
      await page.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#mygames-builds a.build-card', { timeout: 10000 });
      await comeTo(page.locator('#mygames-builds'));
      await shot(page, 'build-own-list');
      await page.goto(`${ORIGIN}/builds`, { waitUntil: 'networkidle' });
      const mine = page.locator('a.build-card').first();
      await mine.waitFor({ timeout: 10000 });
      const card = await mine.innerText();
      expect(/28\.00 s/.test(card), `the newest road is not the one just put up: ${card.replace(/\s+/g, ' ')}`);
      // Opened the way a friend does, from the link in a chat
      const id = (await mine.getAttribute('href')).split('b=')[1];
      await page.goto(`${ORIGIN}/b/${id}`, { waitUntil: 'commit' });
      await page.waitForURL(new RegExp(`/game/neon-drift-3d\\?b=${id}`), { timeout: 15000 });
      frame = await gameFrame('neon-drift-3d');
      await frame.waitForSelector('#shared-challenge-banner.show', { timeout: 8000 });
      const seen = await frame.evaluate(() => ({ plan: activeTrackPieces.join(''), ghost: rivalGhostFrames.length }));
      expect(seen.plan === plan && seen.ghost > 100, `the road came back as ${JSON.stringify(seen)}`);
      await frame.click('#btn-start');
      await page.waitForTimeout(2500);
      await shot(page, 'build-road-race');

      // And comes down again, only for its maker
      await page.locator('[data-build="remove"]').click();
      await page.locator('#ask-sheet button[type="submit"]').click();
      await page.waitForFunction(() => location.pathname.endsWith('/builds'), null, { timeout: 8000 });
      return `${roads} roads, a like, a record and a lap record, and a road put up and taken down`;
    });

    await step('A light puzzle of your own: made with the mouse, put up, and solved by somebody else', async () => {
      await page.goto(`${ORIGIN}/builds?of=puzzles`, { waitUntil: 'networkidle' });
      await page.waitForSelector('a.build-card[href*="laser-path"]', { timeout: 10000 });
      const there = await page.locator('a.build-card').count();
      expect(there >= 8, `${there} puzzles in the gallery`);
      await shot(page, 'builds-puzzles', { fullPage: true });

      // Every one of them opens on its bench, and its maker's pieces solve it
      const links = await page.locator('a.build-card').evaluateAll((all) => all.map((x) => x.getAttribute('href')));
      let frame;
      const solve = () => frame.evaluate(() => {
        for (const p of levelSolution) { const w = solutionPiece(p), c = placeComponentAt(w.type, w.filterColor, w.x, w.y); c.angle = c.dispAngle = w.angle || 0; }
        if (!isLaserActive) toggleLaser();
        selectedComponent = null; hideActionMenu();
      });
      for (const [i, link] of [links[0], links[4]].entries()) {
        await page.goto(`${ORIGIN}${link}`, { waitUntil: 'networkidle' });
        frame = await gameFrame('laser-path');
        await frame.waitForFunction(() => gameState === 'playing' && made && made.by === 'NexoraPlay', null, { timeout: 8000 });
        await page.waitForTimeout(700);
        await shot(page, `build-puzzle-${i + 1}`);
        await solve();
        await frame.waitForSelector('.nx-card .nx-btn', { timeout: 15000 });
        await page.waitForTimeout(1200);
        await shot(page, `build-puzzle-${i + 1}-solved`);
      }
      // From the end card straight on to the next one, in the same page
      const solved = await page.evaluate(() => new URLSearchParams(location.search).get('b'));
      await frame.click('.nx-card .nx-btn:has-text("Next puzzle")');
      await page.waitForFunction((was) => new URLSearchParams(location.search).get('b') !== was, solved, { timeout: 10000 });
      frame = await gameFrame('laser-path');
      await frame.waitForFunction(() => gameState === 'playing' && made && made.by, null, { timeout: 8000 });
      await page.waitForTimeout(500);
      await shot(page, 'build-puzzle-next');
      const onward = await page.evaluate(() => new URLSearchParams(location.search).get('b'));
      await page.locator('[data-build="next"]').click();
      await page.waitForFunction((was) => new URLSearchParams(location.search).get('b') !== was, onward, { timeout: 10000 });
      await gameFrame('laser-path');
      await page.goto(`${ORIGIN}/builds?of=puzzles`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.build-beaten', { timeout: 10000 });
      expect(await page.locator('.build-beaten').count() === 2, `${await page.locator('.build-beaten').count()} puzzles marked as beaten, not 2`);
      await shot(page, 'builds-beaten');

      await page.goto(`${ORIGIN}/game/laser-path?build=1`, { waitUntil: 'networkidle' });
      frame = await gameFrame('laser-path');
      await frame.waitForFunction(() => making && gameState === 'playing', null, { timeout: 8000 });
      const box = await page.locator('#nexora-game-frame').boundingBox();
      const put = async (tool, x, y) => {
        await frame.click(`#tool-${tool}`);
        const at = await frame.evaluate(([bx, by]) => toScreen(bx, by), [x, y]);
        await page.mouse.click(box.x + at.x, box.y + at.y);
        await page.waitForTimeout(150);
      };
      await put('lamp', 120, 300);
      await put('gem', 860, 130);
      await put('wall', 720, 380);
      await put('mirror', 560, 300);
      await frame.click('#makerDoneBtn');
      expect(/Light every crystal yourself first/.test(await frame.evaluate(() => document.getElementById('toast').textContent)), 'the maker does not say what is missing');
      await shot(page, 'puzzle-maker');
      // Turned by its gold knob until the light goes where the crystal is
      const mirror = await frame.evaluate(() => { const c = components.find((k) => k.type === 'mirror'); return selectedComponent === c ? null : toScreen(c.x, c.y); });
      if (mirror) { await page.mouse.click(box.x + mirror.x, box.y + mirror.y); await page.waitForTimeout(150); }
      const knob = await frame.evaluate(() => { const c = components.find((k) => k.type === 'mirror'), d = c.size * 0.85; const [ax, ay] = [c.x + Math.cos(c.angle) * d, c.y + Math.sin(c.angle) * d]; const want = Math.atan2(130 - 300, 860 - 560) / 2 + Math.PI / 2; return [toScreen(ax, ay), toScreen(c.x + Math.cos(want) * 160, c.y + Math.sin(want) * 160)]; });
      await page.mouse.move(box.x + knob[0].x, box.y + knob[0].y);
      await page.mouse.down();
      await page.mouse.move(box.x + knob[1].x, box.y + knob[1].y, { steps: 12 });
      await page.mouse.up();
      await frame.waitForSelector('#makerDoneBtn.ready', { timeout: 8000 });
      await shot(page, 'puzzle-maker-lit');
      const was = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(900);
      await shot(page, 'phone-puzzle-maker');
      await page.setViewportSize(was);
      await page.waitForTimeout(600);
      await frame.click('#makerDoneBtn');
      await frame.waitForSelector('.nx-card .nx-btn:has-text("Let everybody try it")', { timeout: 8000 });
      await page.waitForTimeout(900);
      await shot(page, 'puzzle-maker-done');
      await frame.click('.nx-card .nx-btn:has-text("Let everybody try it")');
      await page.waitForSelector('.build-bar', { timeout: 10000 });
      await frame.waitForSelector('.nx-card :text("Your puzzle is up")', { timeout: 8000 });
      await shot(page, 'puzzle-maker-up');
      await page.locator('[data-build="remove"]').click();
      await page.locator('#ask-sheet button[type="submit"]').click();
      await page.waitForFunction(() => location.pathname.endsWith('/builds'), null, { timeout: 8000 });
      return `${there} puzzles, two of them solved, and one made, put up and taken down`;
    });

    await step('A hidden word: the word of the day from the home page, somebody else\'s word, and one of your own', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const card = page.locator('#home-daily a[href="/word"]');
      expect(await page.locator('#home-daily .today-tile').count() === 6, 'six puzzles of the day on the home page');
      await comeTo(page.locator('#home-daily'));
      await page.waitForTimeout(700);
      await shot(page, 'home-word-day');
      await card.click();
      await page.locator('.word-go').click();
      await page.waitForURL(/\/game\/word-block\?t=today/, { timeout: 10000 });
      let frame = await gameFrame('word-block');
      await frame.waitForFunction(() => secret && secret.day && gameState === 'PLAYING' && boardSettled(), null, { timeout: 10000 });
      const spell = (cells) => frame.evaluate((c) => { selectedPath = c || findWordPath(3, 4); submitSelectedWord(); return [secret.tried.length, document.getElementById('movesEl').textContent]; }, cells);
      expect((await spell(null))[1] === '1', 'a tested word is not counted');
      await page.waitForTimeout(900);
      await shot(page, 'word-day');
      // The word itself, drawn with the mouse from letter to letter
      const drag = async () => {
        const box = await page.locator('#nexora-game-frame').boundingBox(); // the page may have moved since the last word
        const at = await frame.evaluate(() => secret.path.map((i) => ({ x: boardM.offsetX + (i % 6 + 0.5) * boardM.cellSize, y: boardM.offsetY + (Math.floor(i / 6) + 0.5) * boardM.cellSize })));
        await page.mouse.move(box.x + at[0].x, box.y + at[0].y);
        await page.mouse.down();
        for (const p of at.slice(1)) await page.mouse.move(box.x + p.x, box.y + p.y, { steps: 6 });
        await page.mouse.up();
      };
      await drag();
      await frame.waitForSelector('.nx-card .nx-btn:has-text("Challenge a friend")', { timeout: 10000 });
      await page.waitForTimeout(1200);
      await shot(page, 'word-day-found');
      // What a friend gets: the words, a line of squares that gives nothing away, and the link
      await page.evaluate(() => { window.__copied = ''; navigator.clipboard.writeText = async (t) => { window.__copied = t; }; });
      await frame.locator('.nx-card .nx-btn:has-text("Challenge a friend")').click();
      await page.waitForFunction(() => window.__copied, null, { timeout: 5000 });
      const told = await page.evaluate(() => window.__copied);
      expect(/^I found the word of the day in 2 tries\. Can you\?\n(⬛|🟨)🟩\nhttps?:\/\/\S+\?t=today$/u.test(told), `a friend is told: ${JSON.stringify(told)}`);
      await page.reload({ waitUntil: 'networkidle' });
      frame = await gameFrame('word-block');
      await frame.waitForSelector('.nx-card :text("Word of the day")', { timeout: 10000 });
      expect(await frame.evaluate(() => secret.done && dayState().streak === 1), 'the day is forgotten after a reload');
      await page.evaluate(() => { const key = 'nexora_store_word-block_word_block_day', kept = JSON.parse(localStorage.getItem(key)); kept.streak = 4; localStorage.setItem(key, JSON.stringify(kept)); });
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      expect(/4 days in a row/.test(await card.textContent()) && /Found in/.test(await card.textContent()), `the home page says ${(await card.textContent()).replace(/\s+/g, ' ')}`);
      await comeTo(page.locator('#home-daily'));
      await page.waitForTimeout(600);
      await shot(page, 'home-word-found');
      await page.goto(`${ORIGIN}/word`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#word-players:not([hidden]) .build-card', { timeout: 10000 });
      expect(/Found in \d+ tries · 4 days in a row/.test(await page.locator('.word-said').textContent()), `the page of the day says ${await page.locator('.word-said').textContent()}`);
      expect(await page.locator('.word-past li').count() === 7, 'seven words before today');
      await shot(page, 'word-page', { fullPage: true });
      const wide = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(500);
      await shot(page, 'phone-word-page', { fullPage: true });
      await page.setViewportSize(wide);

      await page.goto(`${ORIGIN}/builds?of=words`, { waitUntil: 'networkidle' });
      await page.waitForSelector('a.build-card[href*="word-block"]', { timeout: 10000 });
      const there = await page.locator('a.build-card').count();
      expect(there >= 8, `${there} words in the gallery`);
      expect(/Nobody has found it yet/.test(await page.locator('a.build-card').first().textContent()), 'a word that nobody has found has a record');
      await shot(page, 'builds-words', { fullPage: true });
      await page.locator('a.build-card').first().click();
      frame = await gameFrame('word-block');
      await frame.waitForFunction(() => secret && secret.by === 'NexoraPlay' && boardSettled(), null, { timeout: 10000 });
      await frame.click('#shuffleBtn');
      expect(await frame.evaluate(() => triesNow()) === 2, 'a hint does not count as two tries');
      await page.waitForTimeout(2000);
      await shot(page, 'word-hint');
      await drag();
      await frame.waitForSelector('.nx-card .nx-btn:has-text("Next word")', { timeout: 10000 });
      await page.waitForFunction(() => /3 tries/.test(document.querySelector('.build-bar')?.textContent || ''), null, { timeout: 8000 });
      await page.waitForTimeout(900);
      await shot(page, 'word-found');
      const was = await page.evaluate(() => new URLSearchParams(location.search).get('b'));
      await frame.click('.nx-card .nx-btn:has-text("Next word")');
      await page.waitForFunction((b) => new URLSearchParams(location.search).get('b') !== b, was, { timeout: 10000 });

      await page.goto(`${ORIGIN}/game/word-block?build=1`, { waitUntil: 'networkidle' });
      frame = await gameFrame('word-block');
      await frame.waitForSelector('#hideModal.active', { timeout: 8000 });
      await frame.fill('#hideWord', 'zzzzz');
      await frame.fill('#hideClueA', 'light');
      await frame.click('#hidePutBtn');
      expect(/not on the list/.test(await frame.locator('#hideNote').textContent()), 'the card takes a word that is none');
      await shot(page, 'word-hide-refused');
      await frame.fill('#hideWord', 'lantern');
      await frame.fill('#hideClueB', 'night');
      expect(!/not on the list/.test(await frame.locator('#hideNote').textContent()), 'the card still speaks of the word before');
      await frame.press('#hideClueB', 'Enter');
      await frame.waitForSelector('#hideNote:text("Your word is up")', { timeout: 10000 });
      await page.waitForSelector('.build-bar', { timeout: 10000 });
      await shot(page, 'word-hide-up');
      const size = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(900);
      await shot(page, 'phone-word-hide');
      await frame.click('#hideTryBtn');
      await frame.waitForFunction(() => secret && secret.word === 'LANTERN' && boardSettled(), null, { timeout: 8000 });
      await page.waitForTimeout(900);
      await shot(page, 'phone-word-play');
      await page.setViewportSize(size);
      await page.locator('[data-build="remove"]').click();
      await page.locator('#ask-sheet button[type="submit"]').click();
      await page.waitForFunction(() => location.pathname.endsWith('/builds'), null, { timeout: 8000 });
      return `${there} words, the word of the day found, one of theirs found with a hint, one hidden, tried and taken down`;
    });

    await step('Somebody took your record: the home page says so once, and leads back to it', async () => {
      const { builds } = await (await page.request.get(`${ORIGIN}/api/builds?game=glitch-dungeon&sort=new`)).json();
      await page.goto(`${ORIGIN}/builds`, { waitUntil: 'networkidle' });
      await page.evaluate((held) => localStorage.setItem('nexora_held_v1', JSON.stringify({ at: 0, held, lost: [] })), { [builds[0].id]: builds[0].best + 120, [builds[1].id]: builds[1].best });
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.record-news', { timeout: 8000 });
      expect(await page.locator('.record-news').count() === 1, 'a record that still stands is called lost');
      await shot(page, 'record-news');
      const was = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(500);
      await shot(page, 'phone-record-news');
      await page.setViewportSize(was);
      await page.locator('.record-news-go').click();
      await page.waitForFunction((id) => new URLSearchParams(location.search).get('b') === id, builds[0].id, { timeout: 8000 });
      await gameFrame('glitch-dungeon');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      expect(await page.locator('.record-news').count() === 0, 'told twice');
    });

    await step('A dungeon room of your own: built with the mouse, escaped once, put up, and raced from the gallery', async () => {
      await page.goto(`${ORIGIN}/builds?of=rooms`, { waitUntil: 'networkidle' });
      await page.waitForSelector('a.build-card[href*="glitch-dungeon"]', { timeout: 10000 });
      const there = await page.locator('a.build-card').count();
      expect(there >= 9, `${there} rooms in the gallery`);
      await shot(page, 'builds-rooms', { fullPage: true });
      await page.locator('a.build-card').nth(2).click();
      let frame = await gameFrame('glitch-dungeon');
      await frame.waitForFunction(() => document.body.classList.contains('playing') && !document.getElementById('titleScreen').classList.contains('active'), null, { timeout: 8000 });
      await page.waitForTimeout(700);
      await shot(page, 'build-room');

      await page.goto(`${ORIGIN}/game/glitch-dungeon?build=1`, { waitUntil: 'networkidle' });
      frame = await gameFrame('glitch-dungeon');
      await frame.waitForSelector('body.making #mkParts .mk-part', { timeout: 8000 });
      const stage = await frame.locator('#gc').boundingBox();
      const at = (c, r) => [stage.x + ((c + 0.5) / 32) * stage.width, stage.y + ((r + 0.5) / 20) * stage.height];
      const put = async (name, c, r) => { await frame.locator('.mk-part', { hasText: new RegExp(`^${name}$`) }).click(); await page.mouse.click(...at(c, r)); await page.waitForTimeout(120); };
      await put('Spikes', 14, 12); // out of the way: a slow test machine cannot time a jump
      await put('Ledge', 20, 15);
      await put('Spring', 19, 14);
      // A part is dragged, made wider and thrown away
      await put('Chest', 5, 8);
      await page.mouse.move(...at(5, 8));
      await page.mouse.down();
      await page.mouse.move(...at(10, 6), { steps: 6 });
      await page.mouse.up();
      await frame.click('#mkDelete');
      await put('Plank', 12, 13);
      await frame.click('#mkMore');
      await shot(page, 'room-maker');
      const plan = await frame.evaluate(() => { const got = JSON.parse(localStorage.getItem('nexora_store_glitch-dungeon_maker_room') || '""'); return typeof got === 'string' ? got : got.value || ''; });
      const was = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(900);
      await shot(page, 'phone-room-maker');
      await page.setViewportSize(was);
      await page.waitForTimeout(600);

      // Tried with the keyboard: to the right and through the door
      await frame.click('#mkTry');
      await frame.waitForSelector('body.playing', { timeout: 5000 });
      await page.waitForTimeout(500);
      await page.keyboard.down('ArrowRight');
      await frame.waitForSelector('.nx-card .nx-btn', { timeout: 20000 }).catch(() => {});
      await page.keyboard.up('ArrowRight');
      await frame.waitForSelector('.nx-card .nx-btn:has-text("Let everybody try it")', { timeout: 15000 });
      await page.waitForTimeout(900);
      await shot(page, 'room-maker-done');
      await frame.click('.nx-card .nx-btn:has-text("Let everybody try it")');
      await page.waitForSelector('.build-bar', { timeout: 10000 });
      await frame.waitForSelector('.nx-card :text("Your room is up")', { timeout: 8000 });
      await shot(page, 'room-maker-up');
      expect((await page.evaluate(() => localStorage.getItem('nexora_badges') || '')).includes('BUILDER'), 'no Builder badge after putting a room up');
      await page.locator('[data-build="remove"]').click();
      await page.locator('#ask-sheet button[type="submit"]').click();
      await page.waitForFunction(() => location.pathname.endsWith('/builds'), null, { timeout: 8000 });
      return `${there} rooms, and one built, escaped, put up and taken down (${plan.slice(0, 60)})`;
    });

    await step('A clip of the game: filmed, shown and ready to share', async () => {
      const said = [];
      for (const id of fs.readdirSync(path.join(rootDir, 'games', 'active')).sort()) {
        await page.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'networkidle' });
        const frame = await gameFrame(id);
        if (!await page.locator('#ctrl-clip-btn').count()) return 'this browser cannot film';
        await frame.locator('button:visible', { hasText: /^\s*Play\s*$/ }).first().click({ timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(1500);
        await page.evaluate(() => { // what the browser's recorder says, for when no film comes of it
          const Real = window.MediaRecorder;
          if (Real.seen) return;
          window.MediaRecorder = class extends Real {
            constructor(film, how) {
              super(film, how);
              const said = window.__film = { how: how?.mimeType, tracks: film.getTracks().map((x) => `${x.kind} ${x.readyState}`), parts: [], events: [] };
              this.addEventListener('dataavailable', (e) => said.parts.push(e.data?.size));
              for (const type of ['start', 'stop', 'error', 'warning']) this.addEventListener(type, (e) => said.events.push(e.error ? `${type} ${e.error.name}` : type));
            }
          };
          window.MediaRecorder.seen = true;
        });
        await page.locator('#ctrl-clip-btn').click();
        await page.waitForFunction(() => /0:02/.test(document.getElementById('ctrl-clip-btn').innerText), null, { timeout: 15000 });
        if (id === 'neon-drift-3d') await shot(page, 'clip-filming');
        await page.locator('#ctrl-clip-btn').click();
        await page.waitForSelector('#clip-sheet video', { timeout: ENGINE === 'firefox' ? 45000 : 10000 }).catch(async () => {
          // What this browser can film at all, away from any game: a small drawing, in several ways
          const can = await page.evaluate(async () => {
            const out = {};
            const Real = Object.getPrototypeOf(window.MediaRecorder);
            for (const [name, mimeType, inPage, asks] of [['plain', '', false, false], ['vp8', 'video/webm;codecs=vp8', false, false], ['vp8,opus', 'video/webm;codecs=vp8,opus', false, false], ['on the page', '', true, false], ['asked for frames', '', false, true]]) {
              const c = Object.assign(document.createElement('canvas'), { width: 320, height: 180 }), g = c.getContext('2d');
              if (inPage) document.body.appendChild(c);
              let on = true, n = 0;
              const film = c.captureStream(asks ? 0 : 15), track = film.getVideoTracks()[0];
              const draw = () => { if (!on) return; g.fillStyle = `hsl(${n += 7}, 80%, 50%)`; g.fillRect(0, 0, 320, 180); if (asks) track.requestFrame(); requestAnimationFrame(draw); };
              draw();
              let size = 0, stopped = false;
              const rec = new Real(film, mimeType ? { mimeType } : {});
              rec.ondataavailable = (e) => { size += e.data.size; };
              rec.onstop = () => { stopped = true; };
              rec.start(500);
              await new Promise((r) => setTimeout(r, 2000));
              rec.stop();
              for (let i = 0; i < 40 && !stopped; i += 1) await new Promise((r) => setTimeout(r, 150));
              on = false;
              c.remove();
              out[name] = `${size} bytes, ${stopped ? 'stopped' : 'never stopped'}, ${Math.round(n / 7)} pictures`;
            }
            return out;
          }).catch((e) => String(e.message).slice(0, 200));
          throw new Error(`${id}: no film (${JSON.stringify(await page.evaluate(() => window.__film || 'no recorder'))}); small ones: ${JSON.stringify(can)}`);
        });
        const film = await page.waitForFunction(() => { const v = document.querySelector('.clip-film'); return v.readyState >= 2 && v.currentTime > 0.6 && `${v.videoWidth}x${v.videoHeight}`; }, null, { timeout: 10000 }).then((h) => h.jsonValue());
        const kb = await page.evaluate(() => fetch(document.querySelector('.clip-film').src).then((r) => r.blob()).then((b) => `${b.type} ${Math.round(b.size / 1024)} KB`));
        await shot(page, `clip-${id}`);
        said.push(`${id} ${film} ${kb}`);
        await page.locator('[data-clip="close"]').click();
      }
      return said.join(', ');
    });

    await step("A friend's score link: the end card says who is ahead", async () => {
      const run = async (metres, name) => {
        const frame = await gameFrame('neon-drift-3d');
        // Where the press lands, in the game and on the page around it, in case Play does not react
        const note = () => {
          window.__presses = [];
          for (const type of ['pointerdown', 'click']) window.addEventListener(type, (e) => window.__presses.push(`${type} ${e.target.id || e.target.className || e.target.tagName} at ${Math.round(e.clientX)},${Math.round(e.clientY)}`), true);
        };
        await frame.evaluate(note);
        await page.evaluate(note);
        const from = await page.evaluate(() => Math.round(document.querySelector('.main-viewport')?.scrollTop || window.scrollY));
        await frame.click('#btn-start');
        await page.keyboard.down('ArrowUp');
        await page.waitForTimeout(1600);
        await page.keyboard.up('ArrowUp');
        const before = await frame.evaluate((m) => {
          const was = `${gamePhase}, over ${isGameOver}, paused ${isGamePaused}, ${Math.floor(distanceTraveled)} m`;
          bumpGrace = 0; bumper = false; distanceTraveled = m; triggerCrash();
          return was;
        }, metres);
        await frame.waitForSelector('.nx-card .nx-btn', { timeout: 8000 }).catch(async () => {
          const now = await frame.evaluate(() => `${gamePhase}, over ${isGameOver}, screen ${window.NexoraScreens && window.NexoraScreens.isOpen()}`);
          const inGame = await frame.evaluate(() => { const r = document.getElementById('btn-start').getBoundingClientRect(); return `${window.__presses.join(', ') || 'no press'}; Play at ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; });
          const onPage = await page.evaluate(() => `${window.__presses.join(', ') || 'no press'}; scrolled ${Math.round(document.querySelector('.main-viewport')?.scrollTop || window.scrollY)}`);
          throw new Error(`no end card at ${metres} m: before the crash ${before}; now ${now}; in the game: ${inGame}; on the page: ${onPage} from ${from}`);
        });
        await page.waitForTimeout(1500);
        if (name) await shot(page, name);
        return frame.evaluate(() => document.querySelector('.nx-card').innerText);
      };
      await page.goto(`${ORIGIN}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
      const alone = await run(840);
      expect(!/to beat|You beat/.test(alone), 'a run without a dare talks about one');
      await page.click('#ctrl-share-btn');
      await page.waitForSelector('#btn-copy-link', { timeout: 8000 });
      await page.waitForTimeout(900);
      await page.click('#btn-copy-link');
      await page.waitForTimeout(300);
      const link = await page.evaluate(() => navigator.clipboard.readText());
      const kept = await page.evaluate(() => Object.keys(localStorage).filter((k) => /^nexora_(highscore|score\w+)_neon-drift-3d$/.test(k)).map((k) => `${k.split('_')[1]} ${localStorage.getItem(k).slice(0, 24)}`).join(', '));
      expect(/[?&](challenge|c)=/.test(link), `the link carries no dare: ${link.slice(0, 120)}; kept: ${kept}`);
      await page.goto(link, { waitUntil: 'networkidle' });
      const behind = await run(600, 'dare-behind');
      expect(/\d+ more to beat /.test(behind), `behind: ${behind.slice(0, 220)}`);
      await page.goto(link, { waitUntil: 'networkidle' });
      const ahead = await run(1450, 'dare-won');
      const said = /You beat .+, 1,450 to [\d,]+\./.exec(ahead);
      expect(said, `ahead: ${ahead.slice(0, 220)}`);
      return said[0];
    });

    await step('The install offer waits for the third visit and leaves the page usable', async () => {
      const visit = async (options, visits, name) => {
        const ctx = await browser.newContext(options);
        await ctx.addInitScript((n) => { try { if (!localStorage.getItem('nexora_session_count')) localStorage.setItem('nexora_session_count', String(n)); if (/iPhone/.test(navigator.userAgent)) localStorage.setItem('nexora_player_xp', '340'); } catch (_) {} }, visits - 1);
        const p = await ctx.newPage();
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await p.evaluate(() => {
          if (/iPhone/.test(navigator.userAgent)) return; // Safari has no such event, the page speaks up by itself
          const e = new Event('beforeinstallprompt', { cancelable: true });
          e.prompt = () => { window.__asked = true; };
          e.userChoice = Promise.resolve({ outcome: 'accepted' });
          window.dispatchEvent(e);
        });
        await p.waitForTimeout(1600);
        const card = await p.$('.pwa-card');
        if (card && name) await shot(p, name);
        return { ctx, p, card };
      };
      const first = await visit({ viewport: { width: 1280, height: 800 } }, 1);
      expect(!first.card, 'a first visitor is asked to install');
      await first.ctx.close();
      const third = await visit({ viewport: { width: 1280, height: 800 } }, 3, 'install-offer');
      expect(third.card, 'no offer on the third visit');
      expect(await third.p.evaluate(() => { const a = document.querySelector('#home-game-grid a.game-card-link') || document.querySelector('a.game-card-link'); a.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(r.left + 40, r.top + r.height / 2)); }), 'the offer covers the games');
      await third.p.click('#pwa-install-btn');
      await third.p.waitForTimeout(500);
      expect(await third.p.evaluate(() => window.__asked && !document.querySelector('.pwa-card')), 'Install does not ask the browser');
      await third.ctx.close();
      const ios = await visit({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }, 3, 'install-offer-phone');
      expect(ios.card, 'no offer on an iPhone');
      expect((await ios.card.boundingBox()).height < 360, `the offer on an iPhone is ${Math.round((await ios.card.boundingBox()).height)} pixels tall`);
      const [file] = await Promise.all([ios.p.waitForEvent('download', { timeout: 8000 }), ios.p.click('#ios-sheet-save')]);
      expect(/^nexoraplay-progress-.*json$/.test(file.suggestedFilename()), 'the progress does not come along');
      await ios.ctx.close();
      return 'first visit quiet, third visit a small card';
    });

    await step('A like on a built-in game is a real vote, and can be taken back', async () => {
      const count = () => page.locator('#ctrl-like-count').textContent();
      await page.goto(`${ORIGIN}/game/water-sort`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(3000);
      expect(await count() === '', `a number shows before anybody liked the game: ${await count()}`);
      await page.click('#ctrl-like-btn');
      await page.waitForFunction(() => document.getElementById('ctrl-like-count').textContent === '1', null, { timeout: 8000 });
      await shot(page, 'liked');
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForFunction(() => document.getElementById('ctrl-like-count').textContent === '1', null, { timeout: 8000 });
      expect(await page.getAttribute('#ctrl-like-btn', 'aria-pressed') === 'true', 'the like is forgotten after a reload');
      await page.click('#ctrl-like-btn');
      await page.waitForFunction(() => document.getElementById('ctrl-like-count').textContent === '', null, { timeout: 8000 });
      return 'none, 1, still 1 after a reload, none again';
    });

    await step('The world board keeps the end of a run, and other players see it', async () => {
      const board = async (p) => {
        await p.click('.lb-tab[data-tab="global"]');
        await p.waitForSelector('.leaderboard-container .lb-score', { timeout: 8000 });
        return (await p.locator('.leaderboard-container .lb-list li').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
      };
      await page.goto(`${ORIGIN}/game/quantum-pinball`, { waitUntil: 'networkidle' });
      const frame = await gameFrame('quantum-pinball');
      const posts = [];
      const seen = async (r) => { if (r.url().endsWith('/api/scores')) posts.push(`${JSON.parse(r.request().postData()).score}: ${r.status()}`); };
      page.on('response', seen);
      await frame.evaluate(() => window.NexoraSDK.gameplayStart());
      await page.waitForTimeout(1800);
      await frame.evaluate(() => window.NexoraSDK.levelComplete({ level: 1, score: 1200 }));
      await page.waitForTimeout(3600); // the first stage is reported by now
      await frame.evaluate(() => window.NexoraSDK.levelComplete({ level: 2, score: 2600 }));
      await page.waitForTimeout(900);
      await frame.evaluate(() => window.NexoraSDK.gameOver({ score: 5400 }));
      await page.waitForTimeout(1500);
      for (let i = 0; i < 40 && posts.length < 2; i += 1) await page.waitForTimeout(250); // a slow machine answers late
      const mine = await board(page);
      expect(posts.join(', ') === '1200: 200, 5400: 200', `sent: ${posts.join(', ')}`);
      expect(mine.some((t) => /5,?400/.test(t)), `my board: ${mine.join(' | ')}`);
      // A stage finished, then the player walks off to another page. Reading the board scrolled the
      // game away, which pauses it: back to the game first.
      await page.evaluate(() => document.getElementById('nexora-game-frame').scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(700);
      await frame.evaluate(() => window.NexoraSDK.gameplayStart());
      // The server counts a run from when it answered its start, and wants a second and a half of it
      await page.waitForTimeout(4000);
      await frame.evaluate(() => window.NexoraSDK.levelComplete({ level: 3, score: 7100 }));
      await page.waitForTimeout(300);
      await page.click('.top-header .brand-logo-link');
      for (let i = 0; i < 40 && posts.length < 3; i += 1) await page.waitForTimeout(250); // a slow machine answers late
      page.off('response', seen);
      expect(posts[2] === '7100: 200', `after leaving: ${posts.join(', ')}`);
      // No offline worker here: in Safari's engine its requests pass by the made-up answer below
      const other = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
      const p2 = await other.newPage();
      watchPage(p2, 'second player', []);
      await p2.goto(`${ORIGIN}/game/quantum-pinball`, { waitUntil: 'networkidle' });
      const theirs = await board(p2);
      await p2.locator('.leaderboard-container').first().scrollIntoViewIfNeeded().catch(() => {});
      await p2.waitForTimeout(500);
      await shot(p2, 'world-board');
      // A full board above a small score says how far the top 10 is
      await p2.evaluate(() => localStorage.setItem('nexora_highscore_quantum-pinball', '900'));
      await p2.route('**/api/leaderboard?*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, entries: Array.from({ length: 10 }, (_, i) => ({ rank: i + 1, playerName: `Player${i + 1}`, score: 12000 - i * 1000 })) }) }));
      await p2.reload({ waitUntil: 'networkidle' });
      await board(p2);
      // On the day that this is today's game its board opens on "Today", and the way to the top 10 is for all time
      await p2.locator('.lb-scope-btn[data-scope="all"]').click();
      const gap = await p2.locator('.lb-gap').innerText({ timeout: 4000 }).catch(() => 'nothing');
      await p2.locator('.leaderboard-container').first().scrollIntoViewIfNeeded().catch(() => {});
      await p2.waitForTimeout(400);
      await shot(p2, 'world-board-gap');
      await other.close();
      expect(theirs.some((t) => /7,?100/.test(t)), `the other player's board: ${theirs.join(' | ')}`);
      expect(/2,?101/.test(gap), `the way to the top 10: ${gap}`);
      return `sent ${posts.join(', ')}; another player reads ${theirs[0]}`;
    });

    await step('Daily quests: each one opens a game that fits, finishes by playing and pays out', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      // Four quests that cover every kind, whatever today's draw is
      await page.evaluate(() => {
        const q = (id, type, target, reward, more = {}) => ({ id, type, target, reward, title: id, desc: id, progress: 0, claimed: false, history: [], ...more });
        localStorage.setItem('nexora_daily_quests', JSON.stringify({ date: new Date().toISOString().slice(0, 10), lastUpdated: Date.now(), quests: [
          q('play_3_games', 'play_games', 3, 150), q('earn_star', 'earn_star', 1, 200), q('play_puzzle', 'play_genre', 1, 150, { genres: ['puzzle'] }), q('beat_pb', 'new_pb', 1, 300)] }));
      });
      await page.reload({ waitUntil: 'networkidle' });
      const sheet = async () => { await page.locator('#header-quests-badge').first().click(); await page.waitForTimeout(700); };
      await sheet();
      const doors = await page.locator('#daily-quests-modal .quest-go').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      expect(doors.length === 4 && doors[2] === '/category/puzzle' && [0, 1, 3].every((i) => doors[i].startsWith('/game/')), `the quests lead to ${doors.join(', ')}`);
      expect(/\d/.test(await page.locator('.quests-reset').innerText()), 'no word on when new quests come');
      await shot(page, 'quests-open');
      expect(await page.locator('#daily-quests-modal .quest-today').getAttribute('href') === await page.locator('#home-today .today-play').getAttribute('href'), 'the window and the home page name different games of the day');
      await page.locator('#daily-quests-modal .quest-go').nth(1).click();
      await page.waitForTimeout(1500);
      expect(new URL(page.url()).pathname === doors[1], `the star quest opened ${page.url()}`);
      expect(await page.locator('#daily-quests-modal').evaluate((m) => m.classList.contains('hidden')), 'the quest window stayed open over the game');
      const id = doors[1].split('/').pop();
      const frame = await gameFrame(id);
      await page.waitForTimeout(1200);
      await frame.evaluate(() => { window.NexoraSDK.gameplayStart(); window.NexoraSDK.reportStars('quest-check', 2, 30); });
      await page.waitForTimeout(900);
      const xp = () => page.evaluate(() => Number(localStorage.getItem('nexora_player_xp')) || 0);
      await sheet();
      const before = await xp();
      await shot(page, 'quests-ready');
      await page.click('.claim-btn[data-id="earn_star"]');
      await page.waitForTimeout(900);
      const paid = (await xp()) - before;
      expect(paid === 200, `the star quest paid ${paid} XP`);
      expect(await page.locator('.claim-btn[data-id="earn_star"]').count() === 0, 'the quest can be claimed twice');
      await page.keyboard.press('Escape');
      return `doors ${doors.join(', ')}; the star quest paid ${paid} XP`;
    });

    await step('A new rank: the window names what the player really gets, once per rank', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
      await ctx.addInitScript(() => {
        if (localStorage.getItem('nexora_player_xp')) return;
        localStorage.setItem('nexora_player_xp', '2300'); // level 4, a short way from the second rank
        const q = (id, type, reward, progress) => ({ id, type, target: 1, reward, title: id, desc: id, progress, claimed: false, history: [] });
        localStorage.setItem('nexora_daily_quests', JSON.stringify({ date: new Date().toISOString().slice(0, 10), lastUpdated: Date.now(), quests: [
          q('earn_star', 'earn_star', 200, 1), q('beat_pb', 'new_pb', 300, 0)] }));
      });
      const p = await ctx.newPage();
      await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await p.locator('#mobile-bottom-nav [data-action="daily"]').click();
      await p.click('.claim-btn[data-id="earn_star"]', { timeout: 6000 });
      await p.waitForSelector('#nexora-level-up-overlay.visible', { timeout: 6000 });
      await p.waitForTimeout(2600);
      await shot(p, 'new-rank-phone');
      const rows = await p.locator('.level-up-perk').allInnerTexts();
      const badges = await p.evaluate(() => (localStorage.getItem('nexora_badges') || '').match(/RANK_\d+/g) || []);
      // The score board on a phone, both halves
      await p.locator('#level-up-claim-btn').click();
      await p.evaluate(() => localStorage.setItem('nexora_highscore_neon-knight', '7400'));
      await p.route('**/api/leaderboard?*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mode: 'd1', entries: Array.from({ length: 10 }, (_, i) => ({ rank: i + 1, playerName: ['PixelKnight_173', 'Ana', 'TurboFalcon_88', 'レン', 'A name of twenty-four le'][i % 5], score: 120000 - i * 9700 })) }) }));
      // Today's game on the home page: a card, and the three best of the day
      await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await p.waitForSelector('.today-board:not(.hidden) .today-place', { state: 'attached', timeout: 6000 });
      for (const [name, width, height] of [['today-phone', 390, 844], ['today-desk', 1280, 800]]) {
        await p.setViewportSize({ width, height });
        await p.locator('#home-today').evaluate((c) => c.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await p.waitForTimeout(500);
        await shot(p, name);
      }
      await p.setViewportSize({ width: 390, height: 844 });
      const today = await p.locator('#home-today').getAttribute('data-game');
      await p.goto(`${ORIGIN}/game/${today}`, { waitUntil: 'networkidle' });
      await p.click('.lb-tab[data-tab="global"]');
      expect(await p.locator('.lb-scope-btn[data-scope="daily"][aria-pressed="true"]').count() === 1, `the board of today's game (${today}) does not open on today`);
      await p.goto(`${ORIGIN}/game/neon-knight`, { waitUntil: 'networkidle' });
      const card = p.locator('.leaderboard-card').first();
      const middle = () => card.evaluate((c) => c.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await middle(); await p.waitForTimeout(500);
      await shot(p, 'score-board-phone');
      const next = await p.locator('.lb-best-next').innerText();
      await p.click('.lb-tab[data-tab="global"]');
      await p.waitForSelector('.lb-list .lb-row', { timeout: 6000 });
      await middle(); await p.waitForTimeout(400);
      await shot(p, 'score-board-phone-top');
      const wide = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      // A gold score hands out its badge at once, and the profile shows what is earned and how far the rest is
      const f = await p.waitForSelector('#nexora-game-frame', { timeout: 8000 }).then((h) => h.contentFrame());
      await f.waitForFunction(() => Boolean(window.NexoraSDK), null, { timeout: 15000 });
      await p.evaluate(() => document.getElementById('nexora-game-frame').scrollIntoView({ block: 'center', behavior: 'instant' }));
      await f.evaluate(() => window.NexoraSDK.gameplayStart());
      await p.waitForTimeout(2500);
      await f.evaluate(() => window.NexoraSDK.gameOver({ score: 26000 }));
      const gold = await p.waitForFunction(() => (localStorage.getItem('nexora_badges') || '').includes('MEDAL_GOLD'), null, { timeout: 6000 }).then(() => true, () => false);
      await p.waitForFunction(() => typeof window.openProfileModal === 'function');
      await p.evaluate(() => window.openProfileModal());
      await p.waitForTimeout(700);
      const done = await p.locator('.badge-card.unlocked .badge-title').allInnerTexts();
      await p.locator('.achievements-grid').evaluate((g) => g.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await p.waitForTimeout(400);
      await shot(p, 'badges-phone');
      // The menu knows the score made a moment ago, with its medal, as a way back into the game
      await p.keyboard.press('Escape');
      await p.evaluate(() => document.querySelector('.brand-logo-link').click()); // no reload: the menu must have heard of it
      await p.waitForURL(`${ORIGIN}/`, { timeout: 8000 });
      await p.waitForTimeout(800);
      await p.locator('#header-vault-btn').click();
      await p.locator('#scoreboard-toggle').click();
      await comeTo(p.locator('#scoreboard-scores-list'));
      await p.waitForTimeout(400);
      await shot(p, 'menu-scores-phone');
      const menu = await p.locator('#scoreboard-scores-list').innerText();
      expect(/Aegis Rampart/.test(menu) && /26,000/.test(menu) && await p.locator('#scoreboard-scores-list a[href="/game/neon-knight"] .medal-mark--gold').count() === 1, `the menu lists: ${menu}`);
      // The installed app's shortcut
      await p.goto(`${ORIGIN}/?action=shuffle`, { waitUntil: 'networkidle' });
      const landed = await p.waitForFunction(() => /^\/game\//.test(location.pathname), null, { timeout: 6000 }).then(() => true, () => false);
      await ctx.close();
      expect(gold, 'a gold score gave no badge while playing');
      expect(done.includes('Gold medal') && done.includes('Grid Runner') && !done.includes('Grand tour'), `badges shown as earned: ${done.join(', ')}`);
      expect(landed, 'the "Play a random game" shortcut does not open a game');
      expect(rows.length === 4 && /Ember Drift/.test(rows[0]) && /New badge: Grid Runner/.test(rows[1]), `the window lists: ${rows.join(' | ')}`);
      expect(new Set(badges).size === 1 && badges[0] === 'RANK_5', `rank badges held: ${badges.join(', ')}`);
      expect(/Silver: 2,600 points to go/.test(next), `the board says: ${next}`);
      expect(wide <= 0, `the page is ${wide}px too wide on a phone`);
      return rows.join(' | ');
    });

    await step('Score board panel on a built-in game page', async () => {
      await page.goto(`${ORIGIN}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      const board = page.locator('#player-leaderboard-mount .leaderboard-card').first();
      await board.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(400);
      await shot(page, 'score-board');
      const heading = (await board.locator('h2').first().innerText().catch(() => '')).trim();
      const techLabel = await page.locator('.lb-mode-pill').count();
      expect(techLabel === 0, 'a technical server label shows on the score board');
      return `heading="${heading}"`;
    });

    await step('No placeholder ad under a published game when no sponsor is booked', async () => {
      await page.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      const slots = await page.locator('#cartridge-sponsor-slot').count();
      const house = await page.locator('[data-sponsor-id="house-advertise"]').count();
      await page.evaluate(() => window.scrollTo(0, 600));
      await page.waitForTimeout(400);
      await shot(page, 'game-sponsor-banner');
      expect(house === 0, 'the "your banner here" placeholder shows to players under a game');
      return `sponsor slots=${slots} placeholder=${house}`;
    });

    await step('Advertise page and tool landing pages render', async () => {
      await page.goto(`${ORIGIN}/advertise`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      await shot(page, 'advertise', { fullPage: true });
      const body = await page.locator('body').innerText();
      expect(body.includes('Advertise on NexoraPlay'), 'advertise page heading missing');
      await page.goto(`${ORIGIN}/explore`, { waitUntil: 'networkidle' });
      await page.locator('a[href="/best-ai-for-games"]').first().click();
      await page.waitForSelector('.tool-ranking .tool-rank', { timeout: 10000 });
      await page.waitForTimeout(500);
      await shot(page, 'ai-ranking');
      const ranks = await page.locator('.tool-rank-counts').allInnerTexts();
      expect(ranks.length > 0 && ranks.every((t) => /plays?/.test(t)), `the ranking says ${JSON.stringify(ranks)}`);
      await page.goto(`${ORIGIN}/made-with/claude`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      await shot(page, 'made-with-claude');
      const tool = await page.locator('h1').first().innerText();
      const raw = await (await fetch(`${ORIGIN}/made-with/claude`)).text();
      expect(!raw.includes('byog-hero'), 'tool page HTML still carries the home page');
      return `tool h1="${tool}"`;
    });

    await step('Category page: one heading, category chips, more games below', async () => {
      await page.goto(`${ORIGIN}/category/racing`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      await shot(page, 'category-racing', { fullPage: true });
      const info = await page.evaluate(() => ({
        h1: document.querySelectorAll('h1').length,
        own: document.querySelectorAll('#category-grid .game-card, #category-grid [data-game-id]').length,
        more: document.querySelectorAll('#category-more-grid .game-card, #category-more-grid [data-game-id]').length,
        current: document.querySelector('.category-chip[aria-current="page"]')?.textContent?.trim() || ''
      }));
      expect(info.h1 === 1, `category page has ${info.h1} h1 headings`);
      expect(info.own >= 1, 'racing category shows no games');
      expect(info.more >= 3, `only ${info.more} games under "more games"`);
      expect(info.current.length > 0, 'no category chip is marked as the current page');
      return JSON.stringify(info);
    });

    await step('Legal, about and 404 pages render', async () => {
      for (const p of ['/about', '/privacy', '/terms']) {
        await page.goto(`${ORIGIN}${p}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(400);
      }
      await shot(page, 'terms');
      await page.goto(`${ORIGIN}/this-page-does-not-exist`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      await shot(page, 'not-found');
      const status = (await fetch(`${ORIGIN}/this-page-does-not-exist`)).status;
      return `404 status ${status}`;
    });

    await step('Dark (OLED) theme', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.click('#header-prefs-btn').catch(() => {});
      await page.click('.theme-dot[data-theme="oled"]', { timeout: 4000 });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      await shot(page, 'home-oled');
      await page.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      await shot(page, 'game-oled');
    });

    await step('Light (sunlit) theme', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.click('#header-prefs-btn').catch(() => {});
      await page.click('.theme-dot[data-theme="sunlit"]', { timeout: 4000 });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      await shot(page, 'home-sunlit');
      await page.goto(`${ORIGIN}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      await shot(page, 'game-sunlit');
      // The light look is there before the page's own code: no dark flash first
      const bare = (r) => (/\/assets\/.*\.js/.test(r.request().url()) ? r.abort() : r.continue());
      await page.route('**/*', bare);
      await page.goto(`${ORIGIN}/category/puzzle`, { waitUntil: 'domcontentloaded' });
      const early = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      await page.unroute('**/*', bare);
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      expect(early === 'sunlit', `without its code the page is ${early}`);
      // Back to the default theme so later steps look as before
      await page.click('#header-prefs-btn').catch(() => {});
      await page.click('.theme-dot[data-theme="oled"]', { timeout: 4000 }).catch(() => {});
      await page.keyboard.press('Escape');
      return 'light theme home and game page captured';
    });

    await step('Link previews: /g/ page HTML has the game title', async () => {
      const html = await (await fetch(`${ORIGIN}/g/${games.nova}`)).text();
      const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
      const og = (html.match(/property="og:title" content="([^"]*)"/) || [])[1] || '';
      const robotsUnlisted = ((await (await fetch(`${ORIGIN}/g/${games.phaser}`)).text()).match(/name="robots" content="([^"]*)"/) || [])[1];
      expect(title.includes('Nova Dash'), `title="${title}"`);
      // Sky Hopper's start screen is nearly empty: its link shows its name instead, drawn large
      const plain = await (await fetch(`${ORIGIN}/g/${games.hopper}`)).text();
      const card = (plain.match(/property="og:image" content="([^"]*)"/) || [])[1] || '';
      expect(/\/cover\?v=-?\d+$/.test(card), `the picture of a shared link: ${card}`);
      await page.goto(`${ORIGIN}/about`, { waitUntil: 'load' });
      const wide = await page.evaluate(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode().catch(() => {});
        document.body.replaceChildren(img);
        return img.naturalWidth;
      }, card.replace(/^https?:\/\/[^/]+/, ''));
      expect(wide >= 400, `the picture is ${wide} wide`);
      await shot(page, 'link-card');
      return `picture ${card.split('/').pop()} title="${title}" og="${og}" unlisted robots="${robotsUnlisted}"`;
    });

    // ---------- Second player: reports ----------
    // The first player's game would go on drawing beside this one; Safari's engine without a graphics card then crawls
    await page.goto('about:blank');
    const other = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p2 = await other.newPage();
    watchPage(p2, 'player2', problems);
    await step('Another player reports a game', async () => {
      await p2.goto(`${ORIGIN}/g/${games.hopper}`, { waitUntil: 'networkidle' });
      await p2.click('#cartridge-report-btn');
      await p2.waitForSelector('#ask-sheet input[name="why"]', { timeout: 8000 });
      await p2.locator('#ask-sheet .creator-tool-chip').nth(4).click();
      await p2.fill('#ask-sheet textarea', 'Playthrough check');
      await shot(p2, 'report-dialog');
      await p2.click('#ask-sheet button[type="submit"]');
      await p2.waitForFunction(() => /A person will look/.test(document.body.innerText), null, { timeout: 8000 });
      await shot(p2, 'after-report');
    });

    await step('Another player remixes a game, and both games name each other', async () => {
      await p2.goto(`${ORIGIN}/g/${games.hopper}`, { waitUntil: 'networkidle' });
      await p2.waitForSelector('#cartridge-remix-btn', { timeout: 8000 });
      await p2.waitForTimeout(800);
      await p2.click('#cartridge-remix-btn');
      await p2.waitForSelector('#remix-sheet #remix-wish', { timeout: 8000 });
      await p2.click('#remix-copy');
      expect((await textOf(p2, '#remix-copied')).includes('Say what'), 'an empty wish was copied');
      await p2.locator('[data-idea]').first().click();
      await p2.fill('#remix-wish', `${await p2.inputValue('#remix-wish')}. Call it Star Hopper.`);
      await p2.click('#remix-copy');
      await p2.waitForTimeout(400);
      expect((await textOf(p2, '#remix-copied')).startsWith('Copied'), `after copying: ${await textOf(p2, '#remix-copied')}`);
      expect((await p2.locator('#remix-sheet .tool-link').count()) === 3, 'no links to the AI tools after copying');
      await shot(p2, 'remix-sheet');
      const before = fs.readFileSync(path.join(fixtures, 'sky-hopper.html'), 'utf8');
      const after = `Sure! Here is the changed game:\n\n\`\`\`html\n${before.replace(/<title>[^<]*<\/title>/, '<title>Star Hopper</title>').replace(/#[0-9a-f]{6}/i, '#1b0b3a')}\n\`\`\`\n`;
      await p2.fill('#remix-code', after);
      await p2.click('#remix-back button[type="submit"]');
      await p2.waitForURL(/\/cartridge\//, { timeout: 15000 });
      await p2.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
      await p2.waitForTimeout(800);
      const id = await publish(p2, { title: 'Star Hopper', author: 'Second Player', tool: 'copilot', description: 'Hop between the stars.', listed: true });
      const from = await textOf(p2, '.creator-panel-from');
      expect(from.includes('Remix of Sky Hopper'), `the remix says: ${from}`);
      await comeTo(p2.locator('.creator-panel-from'));
      await shot(p2, 'remix-page');
      // Firefox's test browser loses a press on a page that still scrolls, once in many runs
      const arrived = () => p2.waitForFunction((there) => location.pathname.endsWith(there), `/g/${games.hopper}`, { timeout: 4000 }).then(() => true, () => false);
      await p2.locator('.creator-panel-from a').click();
      if (!(await arrived())) {
        log('  the press on the first game\'s name was lost, pressed again');
        await p2.locator('.creator-panel-from a').click();
      }
      await p2.waitForSelector('#cartridge-remixes-grid .ugc-card', { timeout: 10000 });
      const made = await p2.locator('#cartridge-remixes-grid').innerText();
      expect(made.includes('Star Hopper'), `the first game lists: ${made}`);
      await comeTo(p2.locator('#cartridge-remixes-grid'));
      await shot(p2, 'remix-original');
      const page0 = await (await fetch(`${ORIGIN}/g/${id}`)).text();
      expect(page0.includes('Remix of <a href='), 'the page for search engines does not name the first game');
      return from;
    });

    await step('A newcomer starts from a finished little game and changes it twice', async () => {
      await p2.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await comeTo(p2.locator('.starters'));
      await p2.waitForTimeout(700);
      expect((await p2.locator('.starters .starter-card').count()) === 4, 'the home page does not show four starters');
      expect((await p2.locator('.home-small .starter-card').count()) === 40, 'the home page does not show the small games');
      await shot(p2, 'starters');
      for (const [id, press] of [['roof-runner', 1], ['brick-pop', 1], ['pairs', 0], ['marble-tray', 1], ['four-in-line', 0], ['puck-duel', 0], ['paper-plane', 0], ['solitaire', 0], ['sudoku', 0], ['mole-patch', 1], ['garden-snake', 0], ['checkers', 0], ['double-up', 0], ['bubble-reef', 1], ['tile-garden', 0],
        ['reversi', 0], ['spider', 0], ['nonogram', 0], ['word-search', 0], ['tower-stack', 1], ['cloud-hop', 1], ['rock-storm', 1], ['flower-pipes', 1],
        ['freecell', 0], ['tic-tac-toe', 0], ['sea-battle', 0], ['balloon-words', 0], ['road-hop', 1], ['mini-golf', 1], ['pool-table', 1], ['hedge-maze', 1],
        ['fruit-swap', 1], ['fruit-drop', 1], ['block-fit', 1], ['ludo', 0], ['five-dice', 1], ['traffic-run', 1], ['snow-slope', 1], ['hill-cart', 1], ['cave-bat', 1]]) {
        await p2.goto(`${ORIGIN}/mini/${id}`, { waitUntil: 'domcontentloaded' });
        await p2.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
        await p2.waitForTimeout(1500);
        const box = await p2.locator('#nexora-cartridge-frame').boundingBox();
        if (press) await p2.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await p2.waitForTimeout(900);
        await shot(p2, `starter-${id}`);
        expect(!(await p2.locator('#cartridge-problem').isVisible()), `${id} stopped: ${await textOf(p2, '#cartridge-problem-text')}`);
        if (id === 'pairs') { // the page says what the game is, for a reader and for a search engine that runs no code
          expect((await textOf(p2, '.small-about')).includes('Turn over two cards') && await p2.locator('.small-more .starter-card').count() === 4, 'the page of Pairs says nothing about it');
          expect((await p2.title()).startsWith('Pairs: memory card game'), `its title is "${await p2.title()}"`);
          await shot(p2, 'mini-pairs', { fullPage: true });
          const plain = await (await p2.request.get(`${ORIGIN}/de/mini/pairs`)).text();
          expect(plain.includes('Dreh zwei Karten um') && /<title>Pairs: Memory-Kartenspiel/.test(plain) && !/noindex/.test(plain), 'the German page of Pairs is empty without its code');
          await p2.goto(`${ORIGIN}/de/mini/pairs`, { waitUntil: 'networkidle' }); // and the game itself speaks German there
          await p2.frameLocator('#nexora-cartridge-frame').getByText('Dreh zwei Karten um').waitFor({ timeout: 15000 });
          await shot(p2, 'mini-pairs-de');
          await p2.goto(`${ORIGIN}/ar/mini/brick-pop`, { waitUntil: 'networkidle' });
          await p2.waitForTimeout(1200);
          await shot(p2, 'mini-brick-pop-ar');
          await p2.evaluate(() => localStorage.setItem('nexora_locale', 'en')); // the language stays otherwise
        }
        if (id === 'sudoku') {
          const pad = p2.frameLocator('#nexora-cartridge-frame').locator('#pad button');
          expect(await pad.count() === 12 && await pad.last().isVisible(), 'the numbers of the sudoku cannot be reached');
          await pad.last().click(); // a hint fills one square
          await p2.setViewportSize({ width: 390, height: 844 });
          await p2.waitForTimeout(500);
          await shot(p2, 'starter-sudoku-phone');
          await p2.setViewportSize({ width: 1440, height: 900 });
        }
        if (id === 'solitaire') {
          // The board of the day under the game: a run's points stand on it, and a friend is dared by a link
          await p2.waitForTimeout(2500);
          await (await (await p2.$('#nexora-cartridge-frame')).contentFrame()).evaluate(() => NexoraCartridge.reportScore(1210));
          await p2.waitForFunction(() => /1,210/.test(document.querySelector('.creator-board-row')?.innerText || ''), null, { timeout: 20000 })
            .catch(async () => { throw new Error(`no score on the board of a small game: ${await textOf(p2, '#creator-board')}`); });
          await comeTo(p2.locator('.small-about'));
          await p2.waitForTimeout(500);
          await shot(p2, 'small-board');
          await p2.evaluate(() => { document.querySelector('.main-viewport')?.scrollTo(0, 0); window.scrollTo(0, 0); });
          await p2.keyboard.press('Space'); // the stock turns a card
          await p2.frameLocator('#nexora-cartridge-frame').getByText('Moves 1').waitFor({ timeout: 5000 });
          await p2.setViewportSize({ width: 390, height: 844 });
          await p2.waitForTimeout(500);
          await shot(p2, 'starter-solitaire-phone');
          await p2.setViewportSize({ width: 1440, height: 900 });
          const first = await p2.evaluate(() => JSON.parse(localStorage.getItem('nexora_small_played') || '[]')[0]);
          expect(first === 'solitaire', `the small game played last is not remembered: ${first}`);
          await p2.setViewportSize({ width: 390, height: 844 });
          await p2.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
          const tile = await textOf(p2, '#home-daily a[href="/mini/solitaire"]');
          expect(/1,210/.test(tile), `the home page does not tell today's points: "${tile}"`);
          await comeTo(p2.locator('#home-daily'));
          await p2.waitForTimeout(500);
          await shot(p2, 'phone-home-daily');
          await p2.locator('.home-small a[href="/mini"]').click(); // all of them on one page, the one just played first
          await p2.waitForSelector('#mini-page', { timeout: 10000 });
          await p2.waitForTimeout(700);
          const onPage = await p2.locator('#mini-page .starter-card').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
          expect(new Set(onPage).size === 40 && onPage[0] === '/mini/solitaire', `the page of all small games lists ${onPage.join(' ')}`);
          await shot(p2, 'phone-mini-all', { fullPage: true });
          await p2.setViewportSize({ width: 1440, height: 900 });
          await p2.waitForTimeout(500);
          await shot(p2, 'mini-all', { fullPage: true });
          await p2.goto(`${ORIGIN}/mini/solitaire?beat=900&by=Sam`, { waitUntil: 'networkidle' });
          const dare = await textOf(p2, '.small-about .creator-challenge-banner');
          expect(/Sam/.test(dare) && /900/.test(dare), `the dare a friend sent is not told: "${dare}"`);
        }
        // One real move in the new ones, and how they look on a phone
        const game = p2.frameLocator('#nexora-cartridge-frame');
        if (id === 'reversi') {
          await game.locator('#one').click();
          const at = await (await (await p2.$('#nexora-cartridge-frame')).contentFrame()).evaluate(() => ({ x: left + size * 3.5, y: top0 + size * 2.5 }));
          await game.locator('#game').click({ position: at }); // one of the four first moves
          await game.getByText(/● 4/).waitFor({ timeout: 6000 }).catch(async () => { throw new Error(`Reversi took no move: "${await game.locator('#say').innerText()}"`); });
        }
        if (id === 'word-search' || id === 'nonogram') await game.locator('#hint').click();
        if (id === 'tower-stack' || id === 'cloud-hop' || id === 'rock-storm') await p2.waitForTimeout(1500);
        if (id === 'tic-tac-toe' || id === 'sea-battle') await game.locator('#one').click();
        if (id === 'balloon-words') await game.locator('#keys button').first().click();
        if (id === 'road-hop') for (let i = 0; i < 3; i += 1) { await p2.keyboard.press('ArrowUp'); await p2.waitForTimeout(260); }
        if (id === 'hedge-maze') await p2.keyboard.press('ArrowLeft');
        if (id === 'ludo') await game.locator('#one').click();
        if (id === 'five-dice') await p2.keyboard.press('Space');
        if (id === 'hill-cart') { await p2.keyboard.down('ArrowRight'); await p2.waitForTimeout(1500); await p2.keyboard.up('ArrowRight'); }
        if (id === 'fruit-drop') for (let i = 0; i < 4; i += 1) { await p2.mouse.click(box.x + box.width * (0.44 + i * 0.04), box.y + box.height * 0.5); await p2.waitForTimeout(700); }
        if (id === 'mini-golf' || id === 'pool-table') { // pull back, aim, let go
          await p2.waitForTimeout(400);
          const [x, y] = [box.x + box.width / 2, box.y + box.height / 2], back = id === 'mini-golf' ? [0, 40] : [-150, 6];
          await p2.mouse.move(x, y);
          await p2.mouse.down();
          await p2.mouse.move(x + back[0], y + back[1], { steps: 6 });
          await shot(p2, `starter-${id}-aim`);
          await p2.mouse.up();
          await p2.waitForTimeout(900);
          const played = await (await (await p2.$('#nexora-cartridge-frame')).contentFrame()).evaluate((golf) => (golf ? strokes : shots), id === 'mini-golf');
          expect(played === 1, `${id} counted ${played} shots after one`);
        }
        if (['reversi', 'spider', 'nonogram', 'word-search', 'cloud-hop', 'rock-storm', 'flower-pipes', 'freecell', 'tic-tac-toe', 'sea-battle', 'balloon-words', 'road-hop', 'mini-golf', 'pool-table', 'hedge-maze', 'fruit-swap', 'fruit-drop', 'block-fit', 'ludo', 'five-dice', 'traffic-run', 'snow-slope', 'hill-cart'].includes(id)) {
          await p2.setViewportSize({ width: 390, height: 844 });
          await p2.waitForTimeout(900);
          await shot(p2, `starter-${id}-phone`);
          await p2.setViewportSize({ width: 1440, height: 900 });
        }
        if (id === 'paper-plane') { // in the air as well: its card shows the flight
          await p2.keyboard.press('Enter');
          await p2.waitForTimeout(2600);
          await shot(p2, 'starter-paper-plane-air');
        }
      }
      const change = async (button, title) => {
        await p2.locator(button).first().click();
        await p2.waitForSelector('#remix-sheet #remix-wish', { timeout: 8000 });
        const code = fs.readFileSync(path.resolve('public/starters/cave-bat.txt'), 'utf8')
          .replace('<title>Cave Bat</title>', `<title>${title}</title>`).replace("name: 'Cave Bat'", `name: '${title}'`);
        const from = p2.url();
        await p2.fill('#remix-code', code);
        await p2.click('#remix-back button[type="submit"]');
        await p2.waitForURL((url) => String(url) !== from, { timeout: 15000 });
        await p2.waitForFunction((t) => document.querySelector('.cartridge-player-wrapper')?.innerText.includes(t), title, { timeout: 15000 });
      };
      await change('#cartridge-remix-btn', 'Night Owl');
      await p2.waitForTimeout(600);
      await shot(p2, 'starter-draft');
      await change('.creator-nudge-actions [data-remix]', 'Night Owl 2');
      await p2.waitForTimeout(600); // the new page is still sliding in, and a press would land on the slide
      await p2.click('#cartridge-publish-nudge-btn');
      await p2.waitForSelector('.creator-sheet', { timeout: 8000 });
      expect(!(await p2.locator('.creator-sheet').innerText()).includes('Remix of'), 'a game made from a starter names a first game');
      await p2.keyboard.press('Escape');
      return 'Cave Bat, Night Owl, Night Owl 2';
    });

    await step('A maker changes a published game with an AI tool, and its page keeps link and plays', async () => {
      const about = async () => (await (await fetch(`${ORIGIN}/api/games/${games.phaser}?fresh=${Date.now()}`)).json()).game;
      const old = await about();
      await page.goto(`${ORIGIN}/g/${games.phaser}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      expect((await textOf(page, '#cartridge-remix-btn')).includes('Change with AI'), 'the maker is offered a remix of their own game');
      await page.click('#cartridge-remix-btn');
      await page.waitForSelector('#remix-sheet #remix-code', { timeout: 8000 });
      const changed = fs.readFileSync(path.join(fixtures, 'sky-hopper.html'), 'utf8').replace(/<title>[^<]*<\/title>/, '<title>Star Catcher</title>');
      await page.fill('#remix-code', changed);
      await page.click('#remix-back button[type="submit"]');
      await page.waitForURL(/\/cartridge\//, { timeout: 15000 });
      await page.waitForSelector('#cartridge-update-btn', { timeout: 15000 });
      await comeTo(page.locator('#cartridge-update-btn'));
      await page.waitForTimeout(500);
      await shot(page, 'update-offer');
      await page.click('#cartridge-update-btn');
      await page.waitForSelector('#creator-sheet-form', { timeout: 8000 });
      await page.waitForTimeout(300);
      await shot(page, 'update-sheet');
      await page.click('#creator-sheet-submit');
      await page.waitForURL((url) => String(url).endsWith(`/g/${games.phaser}`), { timeout: 20000 });
      const now = await about();
      expect(now.build !== old.build && now.plays >= old.plays, `before ${JSON.stringify(old)}, after ${JSON.stringify(now)}`);
      return `${old.build} to ${now.build}, ${now.plays} plays`;
    });

    // ---------- Delete ----------
    await step('Creator deletes the Phaser game and its link stops working', async () => {
      await page.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      await page.locator('a[href^="/g/"]').filter({ hasText: 'Star Catcher' }).first().click();
      await page.waitForSelector('#cartridge-edit-btn', { timeout: 10000 });
      await page.click('#cartridge-edit-btn');
      await page.waitForSelector('[data-sheet-delete]', { timeout: 6000 });
      await page.click('[data-sheet-delete]');
      await page.waitForSelector('#ask-sheet', { timeout: 6000 });
      await shot(page, 'delete-question');
      await page.click('#ask-sheet .creator-danger-btn');
      await page.waitForTimeout(1500);
      await shot(page, 'after-delete');
      const res = await fetch(`${ORIGIN}/api/games/${games.phaser}`);
      expect(res.status === 404 || res.status === 410, `API still answers ${res.status}`);
      return `API ${res.status}`;
    });

    // ---------- Admin ----------
    await step('Admin page opens with the token', async () => {
      await page.goto(`${ORIGIN}/admin`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      const input = page.locator('input[type="password"], input[name*="token" i]').first();
      if (await input.count()) {
        await input.fill(ADMIN_TOKEN);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(1200);
      }
      await shot(page, 'admin');
    });

    await step('Admin: pick a game after playing it; the gallery opens on Picks', async () => {
      await page.locator('[data-queue="listed"]').click();
      await page.waitForSelector('.admin-pick-form, .admin-pick', { timeout: 8000 });
      const row = page.locator('.admin-row', { hasText: 'Nova Dash' }).first();
      await row.locator('input[name="note"]').fill('One thumb, real tension: every dash is a bet you can feel.');
      await shot(page, 'admin-pick');
      await row.locator('.admin-pick-form button').click();
      await page.waitForSelector('.admin-pick-note', { timeout: 8000 });
      await page.goto(`${ORIGIN}/explore`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#explore-results .ugc-card', { timeout: 8000 });
      await page.waitForTimeout(500);
      await shot(page, 'explore-picks');
      const grid = await page.locator('#explore-results').innerText();
      expect(grid.includes('Nova Dash') && !grid.includes('Sky Hopper'), `Picks shows the wrong games: ${grid.slice(0, 160)}`);
      expect(await page.getAttribute('[data-sort="picks"]', 'aria-checked') === 'true', 'gallery did not open on Picks');
      const week = await textOf(page, '.explore-week-head');
      expect(/this week/i.test(week), `Picks are not grouped under this week: ${week}`);
      const note = await textOf(page, '.ugc-card-pick-note');
      expect(note.includes('every dash is a bet'), `the Picks card does not say why it was picked: ${note}`);
      await page.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
      const why = await textOf(page, '.creator-panel-pick');
      expect(why.includes('every dash is a bet'), `game page does not say why it was picked: ${why}`);
      expect(await page.locator('.player-pick-chip').count() === 1, 'the game title row does not show the Picked chip');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#home-fresh-strip:not(.hidden) .ugc-card', { timeout: 8000 });
      const firstCard = await page.locator('#home-fresh-track .ugc-card').first().innerText();
      expect(firstCard.includes('Nova Dash') && firstCard.includes('every dash is a bet'), `home row does not lead with the pick and its reason: ${firstCard.slice(0, 160)}`);
      await page.goto(`${ORIGIN}/admin`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-queue="makers"]', { timeout: 8000 });
      return 'picked, Picks view, reason on the game page';
    });

    await step('Admin: the maker return numbers load', async () => {
      await page.locator('[data-queue="makers"]').click();
      await page.waitForSelector('.admin-stats', { timeout: 8000 });
      await shot(page, 'admin-makers');
      const text = await page.locator('#admin-results').innerText();
      expect(/Makers who published a game\s*\d+/.test(text), `maker numbers missing: ${text.slice(0, 160)}`);
      expect(/Makers who shared a prompt\s*1\b/.test(text), `shared prompt count missing: ${text.slice(0, 240)}`);
      return text.split('\n').slice(0, 4).join(' | ');
    });

    await step('Admin: a game nobody looked at waits, and a score comes off its board', async () => {
      await page.locator('[data-queue="changed"]').click();
      const waiting = page.locator('.admin-row', { hasText: 'Sky Hopper' });
      await waiting.waitFor({ timeout: 8000 });
      await shot(page, 'admin-changed');
      await waiting.locator('[data-admin-action="seen"]').click();
      await waiting.waitFor({ state: 'detached', timeout: 8000 });
      await page.locator('[data-queue="scores"]').click();
      await page.locator('.admin-board-form select[name="game"]').selectOption('quantum-pinball');
      await page.locator('.admin-board-form button').click();
      await page.waitForSelector('[data-remove-score]', { timeout: 8000 });
      await shot(page, 'admin-scores');
      const before = await page.locator('[data-remove-score]').count();
      await page.locator('[data-remove-score]').first().click();
      await page.waitForFunction((n) => document.querySelectorAll('[data-remove-score]').length === n - 1, before, { timeout: 8000 });
      const left = await (await fetch(`${ORIGIN}/api/leaderboard?gameId=quantum-pinball&scope=all&limit=10`)).json();
      expect(left.entries.length === before - 1, `the public board still shows ${left.entries.length} of ${before}`);
      return `${before} scores, one taken off`;
    });

    await step('Admin: look up a bad game by its link, take it down, block its maker', async () => {
      const creatorKey = 'nxk_' + 'troublemaker'.padEnd(43, 'x');
      const post = (title, body) => page.evaluate(async ([t, b, k]) => {
        const res = await fetch('/api/games', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ creatorKey: k, title: t, author: 'Trouble', tool: 'other', html: b }) });
        return { status: res.status, ...(await res.json()) };
      }, [title, body, creatorKey]);
      const html = (word) => `<!DOCTYPE html><html><head><title>${word}</title></head><body><canvas id="c"></canvas><script>let ${word.toLowerCase()} = 0; setInterval(() => { ${word.toLowerCase()}++; }, 50);</script></body></html>`;
      const bad = await post('Bad Game', html('Badgame'));
      expect(bad.game?.id, `the test game was not published: ${JSON.stringify(bad).slice(0, 200)}`);
      await page.locator('#admin-find-form input').fill(`${ORIGIN}/g/${bad.game.id}?x=1`);
      await page.locator('#admin-find-form button').click();
      const row = page.locator('.admin-row', { hasText: 'Bad Game' });
      await row.waitFor({ timeout: 8000 });
      await shot(page, 'admin-lookup');
      await row.locator('[data-admin-action="block"]').click();
      await row.locator('[data-admin-action="unblock"]').waitFor({ timeout: 8000 });
      const remove = row.locator('[data-admin-action="remove"]');
      await remove.click();
      expect(/again/i.test(await remove.innerText()), 'one press was enough to remove a game for good');
      expect((await fetch(`${ORIGIN}/api/games/${bad.game.id}`)).status === 200, 'the first press removed the game');
      await remove.click();
      await page.waitForFunction(() => /Removed · Maker blocked/.test(document.querySelector('.admin-row')?.innerText || ''), null, { timeout: 8000 });
      await shot(page, 'admin-removed');
      const more = await post('Another', html('Another'));
      expect(more.status === 403, `a blocked maker still publishes: ${more.status}`);
      const mine = await page.evaluate((k) => { const had = localStorage.getItem('nexora_creator_key_v1'); localStorage.setItem('nexora_creator_key_v1', k); return had; }, creatorKey);
      try {
        await page.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
        await page.locator('.mygames-gone-note', { hasText: 'Bad Game' }).waitFor({ timeout: 8000 });
        await shot(page, 'my-games-taken-down');
      } finally {
        await page.evaluate((k) => (k ? localStorage.setItem('nexora_creator_key_v1', k) : localStorage.removeItem('nexora_creator_key_v1')), mine);
      }
      return 'looked up, two presses to remove, maker blocked and told';
    });

    await step('Fourteen engines hear the arrows, Space and the mouse, each press once', async () => {
      const wrong = [];
      for (const [name, html] of Object.entries(ENGINE_GAMES)) {
        if (no3d && NEEDS_3D.includes(name)) continue;
        await pasteGame(page, html);
        const frame = await (await page.$('#nexora-cartridge-frame')).contentFrame();
        const ready = await frame.waitForFunction(() => /^-?\d+ \d+ \d+$/.test(document.title), null, { timeout: 12000 }).then(() => true, () => false);
        const now = async () => (await frame.evaluate(() => document.title)).split(' ').map(Number);
        if (!ready) { wrong.push(`${name} did not start`); continue; }
        await page.waitForTimeout(500);
        const canvas = await frame.locator('canvas').first().boundingBox();
        await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(120);
        await page.mouse.up();
        await page.waitForTimeout(250);
        const [from, , presses] = await now();
        await page.keyboard.down('ArrowRight');
        await frame.waitForFunction((x) => Number(document.title.split(' ')[0]) > x + 20, from, { timeout: 5000 }).catch(() => {});
        await page.keyboard.up('ArrowRight');
        await page.keyboard.press('Space', { delay: 150 });
        await page.waitForTimeout(300);
        const [x, jumps] = await now();
        if (presses !== 1 || x < from + 20 || jumps !== 1) wrong.push(`${name}: ${presses} presses, ${jumps} jumps, moved ${x - from}`);
        // The cover is taken in a frame of the game: whatever engine draws it, there has to be a picture then
        const colours = await frame.evaluate(() => new Promise((done) => requestAnimationFrame(() => {
          const small = document.createElement('canvas');
          small.width = 120; small.height = 80;
          const g = small.getContext('2d');
          g.fillStyle = '#0b0f19';
          g.fillRect(0, 0, 120, 80);
          g.fillStyle = getComputedStyle(document.body).backgroundColor;
          g.fillRect(0, 0, 120, 80);
          document.querySelectorAll('canvas').forEach((c) => { if (c.width) g.drawImage(c, 0, 0, 120, 80); });
          const px = g.getImageData(0, 0, 120, 80).data;
          const seen = new Set();
          for (let i = 0; i < px.length; i += 4) seen.add(`${px[i] >> 5},${px[i + 1] >> 5},${px[i + 2] >> 5}`);
          done(seen.size);
        })));
        if (colours < 2) wrong.push(`${name}: no picture for a cover, ${colours} colours`);
        if (['KAPLAY', 'Babylon.js'].includes(name)) await shot(page, `engine-${name.replace(/\W+/g, '-').toLowerCase()}`);
      }
      expect(!wrong.length, wrong.join('; '));
      return Object.keys(ENGINE_GAMES).join(', ');
    });

    await step('A game drawn at one size is shown whole on a computer, and a small one larger', async () => {
      const size = async () => {
        await page.waitForTimeout(2500);
        const frame = await (await page.$('#nexora-cartridge-frame')).contentFrame();
        const inner = await frame.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, high: innerHeight, wide: r.width }; });
        const scale = await page.locator('#nexora-cartridge-frame').evaluate((f) => f.getBoundingClientRect().height / f.offsetHeight);
        return { ...inner, scale };
      };
      await pasteGame(page, fs.readFileSync(path.join(fixtures, 'brick-wall.html'), 'utf8'));
      const tall = await size();
      expect(tall.top > -3 && tall.bottom < tall.high + 3 && tall.scale < 0.9, `the tall game is cut off: ${JSON.stringify(tall)}`);
      await shot(page, 'made-tall-game');
      await pasteGame(page, fs.readFileSync(path.join(fixtures, 'brick-wall.html'), 'utf8').replace('width="720" height="960"', 'width="300" height="240"').replace('Brick Wall', 'Tiny Wall'));
      const small = await size();
      expect(small.scale > 1.5 && small.top > -3 && small.bottom < small.high + 3, `the small game stays small: ${JSON.stringify(small)}`);
      await shot(page, 'made-small-game');
      // A game on A, D and Space is played with a controller all the same
      await pasteGame(page, fs.readFileSync(path.join(fixtures, 'cave-runner.html'), 'utf8'));
      await page.waitForTimeout(1500);
      expect((await page.locator('.cartridge-keys').innerText()).replace(/\s+/g, ' ').trim() === 'Keys A D Space Enter R', `the keys on the page: ${await page.locator('.cartridge-keys').innerText()}`);
      await shot(page, 'made-keys-line');
      await page.evaluate(() => {
        const pad = { id: 'Test pad', index: 0, connected: true, mapping: 'standard', axes: [-1, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 9, value: 0 })) };
        navigator.getGamepads = () => [pad];
        window.dispatchEvent(new Event('gamepadconnected'));
      });
      const cave = await (await page.$('#nexora-cartridge-frame')).contentFrame();
      // Slow machines take a while over the first steps
      await cave.waitForFunction(() => /^play /.test(document.title) && Number(document.title.split(' ')[1]) < 340, null, { timeout: ENGINE === 'webkit' ? 20000 : 8000 }).catch(() => {});
      const run = await cave.evaluate(() => document.title);
      expect(/^play /.test(run) && Number(run.split(' ')[1]) < 340, `the controller does not play it: ${run}`);
      await page.evaluate(() => { navigator.getGamepads = () => []; window.dispatchEvent(new Event('gamepaddisconnected')); });
      return `${tall.scale.toFixed(2)} and ${small.scale.toFixed(2)}`;
    });

    await step('A game that only keeps a best score for itself gets its daily board', async () => {
      await pasteGame(page, `<!DOCTYPE html><html><head><title>Tap Ten</title></head><body style="margin:0"><canvas id="c" width="600" height="400"></canvas><script>
let score = 0; const c = document.getElementById('c'), g = c.getContext('2d');
const draw = () => { g.fillStyle = '#134074'; g.fillRect(0, 0, 600, 400); g.fillStyle = '#fff'; g.font = '40px sans-serif'; g.fillText('Taps ' + score + '  Best ' + (localStorage.getItem('tapTenHighScore') || 0), 60, 200); };
c.addEventListener('mousedown', () => { score += 10; if (score === 50) { localStorage.setItem('tapTenHighScore', score); } draw(); });
draw();
</script></body></html>`);
      await page.locator('#cartridge-publish-btn, #cartridge-publish-nudge-btn').first().click();
      await page.waitForSelector('#creator-sheet-form', { timeout: 8000 });
      expect(await page.isChecked('#creator-sheet-form input[name="hasScores"]'), 'the sheet does not offer the board');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      const id = await publish(page, { title: 'Tap Ten', author: 'Playthrough', tool: 'chatgpt', description: 'Tap five times.', listed: false });
      // The page fits the frame to the game once the game has told how much room it takes
      let box, stage;
      for (let i = 0; i < 40; i++) {
        await page.waitForTimeout(500);
        box = await page.locator('#nexora-cartridge-frame').boundingBox();
        stage = await page.locator('#cartridge-viewport-frame').boundingBox();
        if (i > 3 && box && stage && box.width < stage.width * 0.9) break;
      }
      expect(Math.abs((box.x + box.width / 2) - (stage.x + stage.width / 2)) < 4 && box.width < stage.width * 0.9, `the board stands in the corner: ${JSON.stringify([box, stage])}`);
      for (let i = 0; i < 5; i += 1) { await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(150); }
      // It is sent once it has stopped rising, about six seconds later; a busy Safari takes longer
      let board = null;
      for (let i = 0; i < 25 && !board?.scores?.length; i += 1) {
        await page.waitForTimeout(1000);
        board = await (await fetch(`${ORIGIN}/api/games/${id}/board`)).json();
      }
      expect(board.scores?.[0]?.score === 50, `the board: ${JSON.stringify(board).slice(0, 200)}`);
      await shot(page, 'board-from-save');
      return JSON.stringify(board.scores[0]);
    });

    await step('Mute silences a made game however it makes its sound, and nothing plays in a hidden tab', async () => {
      await pasteGame(page, `<!DOCTYPE html><html><head><title>Loud One</title></head><body><button id="go">Start</button><p id="say"></p><script>
let ctx, outs = []; const make = BaseAudioContext.prototype.createGain;
BaseAudioContext.prototype.createGain = function () { const g = make.call(this); outs.push(g); return g; };
const wav = () => { const n = 8000 * 20, b = new Uint8Array(44 + n), v = new DataView(b.buffer), put = (at, t) => [...t].forEach((c, i) => { b[at + i] = c.charCodeAt(0); });
  put(0, 'RIFF'); v.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); put(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };
const song = new Audio(wav());
document.getElementById('go').onclick = () => {
  if (!ctx) { ctx = new AudioContext(); const o = ctx.createOscillator(); o.connect(ctx.destination); o.start(); song.play(); }
  ctx.resume();
};
setInterval(() => { document.getElementById('say').textContent = ctx ? ctx.state + ' ' + outs.map((g) => g.gain.value).join() + ' ' + (song.muted ? 'muted' : 'heard') + ' ' + (song.paused ? 'stopped' : 'playing') : 'quiet'; }, 100);
</script></body></html>`);
      const game = page.frameLocator('#nexora-cartridge-frame');
      const says = async (want, when) => {
        let text = '';
        // Without a sound card, which no test computer has, Firefox never starts the sound clock: the rest counts
        const same = () => (ENGINE === 'firefox' ? text.replace(/^\w+/, '') === want.replace(/^\w+/, '') : text === want);
        for (let i = 0; i < 25 && !same(); i += 1) { await page.waitForTimeout(300); text = await game.locator('#say').innerText(); }
        expect(same(), `${when}: the game says "${text}", not "${want}"`);
      };
      await game.locator('#go').click();
      await says('running 1 heard playing', 'started');
      await page.click('#cartridge-mute-btn');
      await game.locator('#go').click();
      await says('running 0 muted playing', 'muted, and pressed again');
      await page.click('#cartridge-mute-btn');
      await says('running 1 heard playing', 'sound back on');
      const frame = await (await page.$('#nexora-cartridge-frame')).contentFrame();
      const hide = (yes) => frame.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, yes);
      await hide(true);
      await says('suspended 1 heard stopped', 'tab hidden');
      await hide(false);
      await says('running 1 heard playing', 'tab back');
      return 'sound made and sound played as a file';
    });

    await step('A marble game steered by tilting the phone rolls, on an iPhone after a yes', async () => {
      const seen = [];
      for (const kind of ['android', 'iphone']) {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, ...(ENGINE === 'firefox' ? {} : { isMobile: true }), serviceWorkers: 'block' });
        try {
          // An iPhone asks its player; no test browser does, so this one is taught to
          if (kind === 'iphone') {
            await ctx.addInitScript(() => {
              for (const name of ['DeviceOrientationEvent', 'DeviceMotionEvent']) {
                window[name] = window[name] || class extends Event {};
                window[name].requestPermission = async () => { window.__asked = (window.__asked || 0) + 1; return 'granted'; };
              }
            });
          }
          const p = await ctx.newPage();
          watchPage(p, kind, []);
          await pasteGame(p, `<!DOCTYPE html><html><head><title>Marble Roll</title><meta name="viewport" content="width=device-width"></head><body><canvas id="c" width="360" height="480"></canvas><button id="go">Start</button><p id="say"></p><script>
const g = document.getElementById('c').getContext('2d'); let x = 180, y = 240, vx = 0, vy = 0, state = 'wait';
const listen = () => { state = 'play'; window.addEventListener('deviceorientation', (e) => { vx = e.gamma / 10; vy = (e.beta - 45) / 10; }); };
document.getElementById('go').onclick = () => {
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then((a) => { if (a === 'granted') listen(); else state = a; });
  else listen();
};
(function draw() { x = Math.max(16, Math.min(344, x + vx)); y = Math.max(16, Math.min(464, y + vy)); g.fillStyle = '#26331f'; g.fillRect(0, 0, 360, 480); g.fillStyle = '#ffd166'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); document.getElementById('say').textContent = state + ' ' + Math.round(x) + ' ' + Math.round(y); requestAnimationFrame(draw); })();
</script></body></html>`);
          const game = p.frameLocator('#nexora-cartridge-frame');
          await game.locator('#go').click();
          const ask = p.locator('#cartridge-tilt-btn');
          expect(await ask.count() === (kind === 'iphone' ? 1 : 0), `${kind}: ${await ask.count()} questions about tilting`);
          if (kind === 'iphone') { await shot(p, 'tilt-ask'); await ask.click(); await p.waitForTimeout(300); }
          expect(await ask.count() === 0, 'the question stays after the answer');
          for (let i = 0; i < 12; i += 1) {
            await p.evaluate(() => { const e = new Event('deviceorientation'); Object.assign(e, { alpha: 0, beta: 45, gamma: 30, absolute: false }); window.dispatchEvent(e); });
            await p.waitForTimeout(80);
          }
          const now = await game.locator('#say').innerText();
          expect(/^play /.test(now) && Number(now.split(' ')[1]) > 200, `${kind}: the marble says "${now}"`);
          if (kind === 'iphone') await shot(p, 'tilt-play');
          seen.push(`${kind} ${now}`);
        } finally { await ctx.close(); }
      }
      return seen.join(', ');
    });

    await step('A game that makes its sound before the first press is heard, and its own pause holds', async () => {
      await pasteGame(page, `<!DOCTYPE html><html><head><title>Early Sound</title></head><body><canvas id="c" width="400" height="300"></canvas><p id="say"></p><script>
const ctx = new AudioContext(), o = ctx.createOscillator(); o.connect(ctx.destination); o.start(); let paused = false;
document.addEventListener('keydown', (e) => { if (e.key === 'p') { paused = !paused; paused ? ctx.suspend() : ctx.resume(); } });
setInterval(() => { document.getElementById('say').textContent = ctx.state; const g = document.getElementById('c').getContext('2d'); g.fillStyle = paused ? '#345' : '#5a7'; g.fillRect(0, 0, 400, 300); }, 100);
</script></body></html>`);
      const game = page.frameLocator('#nexora-cartridge-frame');
      const state = async () => { await page.waitForTimeout(700); return game.locator('#say').innerText(); };
      await game.locator('#c').click();
      const first = await state();
      await page.keyboard.press('p');
      const held = await state();
      await game.locator('#c').click();
      const still = await state();
      await page.keyboard.press('p');
      const back = await state();
      const want = ENGINE === 'firefox' ? [first, 'suspended', 'suspended', back] : ['running', 'suspended', 'suspended', 'running']; // no sound card, no clock in Firefox
      expect([first, held, still, back].join() === want.join(), `the sound clock: ${[first, held, still, back].join()}`);
      return [first, held, still, back].join(', ');
    });

    await step('A word game hears Enter in its form, and its Copy and Share buttons work', async () => {
      await pasteGame(page, `<!DOCTYPE html><html><head><title>Guess It</title><link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet"></head><body class="container py-4">
<form id="guess"><input id="word" class="form-control mb-3" required placeholder="Your guess"></form>
<form id="name" class="input-group mb-3"><input id="who" class="form-control"><button class="btn btn-primary">OK</button></form>
<button id="copy" class="btn btn-success">Copy result</button> <button id="share" class="btn btn-outline-secondary">Share</button> <button id="photo" class="btn btn-link">Save picture</button> <a id="notes" download="my notes.exe" href="data:text/plain,five%20letters">Notes</a><p id="say"></p><p id="thought"></p><script>
const mind = new Worker(URL.createObjectURL(new Blob(['onmessage = (e) => { let n = 0; for (let i = 0; i <= e.data; i++) n += i; self.postMessage({ sum: n, page: typeof document }); };'], { type: 'text/javascript' })));
mind.onmessage = (e) => { document.getElementById('thought').textContent = 'thought ' + e.data.sum + ' ' + e.data.page; }; mind.postMessage(100);
const said = []; const say = (t) => { said.push(t); document.getElementById('say').textContent = said.join('|'); };
document.getElementById('guess').addEventListener('submit', (e) => { e.preventDefault(); say('guess ' + document.getElementById('word').value); });
document.getElementById('name').addEventListener('submit', (e) => { e.preventDefault(); say('name ' + document.getElementById('who').value); });
document.getElementById('copy').onclick = () => navigator.clipboard.writeText('Guess It 3/6').then(() => say('copied'), (err) => say(err.name));
document.getElementById('share').onclick = () => navigator.share({ title: 'Guess It', text: 'I got it in 3', url: location.href }).then(() => say('shared'));
document.getElementById('photo').onclick = () => { const c = document.createElement('canvas'); c.width = 80; c.height = 60; c.getContext('2d').fillRect(9, 9, 40, 40); c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my board.png'; a.click(); URL.revokeObjectURL(a.href); }); };
</script></body></html>`);
      const game = page.frameLocator('#nexora-cartridge-frame');
      await game.locator('#word').click();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(400); // the browser points at the empty field first
      await game.locator('#word').click();
      await page.keyboard.type('crane');
      await page.keyboard.press('Enter');
      await game.locator('#who').click();
      await page.keyboard.type('Ada');
      await page.keyboard.press('Enter');
      await game.locator('#name button').click();
      await page.waitForTimeout(400);
      const heard = await game.locator('#say').innerText();
      expect(heard === 'guess crane|name Ada|name Ada', `the game heard "${heard}"`);
      const look = await game.locator('#copy').evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(look === 'rgb(25, 135, 84)', `the Bootstrap button is ${look}`);
      expect(await game.locator('#thought').innerText() === 'thought 5050 undefined', `its thread says: ${await game.locator('#thought').innerText()}`);
      await shot(page, 'word-game');
      const saved = async (sel) => { const [file] = await Promise.all([page.waitForEvent('download', { timeout: 9000 }), game.locator(sel).click()]); return { name: file.suggestedFilename(), size: fs.statSync(await file.path()).size }; };
      const photo = await saved('#photo');
      expect(photo.name === 'my board.png' && photo.size > 60, `its picture is saved as ${JSON.stringify(photo)}`);
      await page.waitForTimeout(1000);
      const notes = await saved('#notes');
      expect(notes.name === 'my notes.txt' && notes.size === 12, `its notes are saved as ${JSON.stringify(notes)}`);
      await game.locator('#copy').click();
      await page.waitForTimeout(400);
      expect((await game.locator('#say').innerText()).endsWith('|copied'), `copying: ${await game.locator('#say').innerText()}`);
      // Not every test browser can share, and none may open a window of the system: the page copies instead
      await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); });
      await game.locator('#share').click();
      await page.waitForTimeout(700);
      expect((await textOf(page, '.toast-container') || '').includes('Copied'), 'sharing says nothing');
      return heard;
    });

    await step('Four in Line: a starter that two people play by link', async () => {
      await page.goto(`${ORIGIN}/cartridge/starter-four-in-line`, { waitUntil: 'load' });
      const game = page.frameLocator('#nexora-cartridge-frame');
      await game.getByText('Play a friend by link').click({ timeout: 15000 });
      await game.locator('.column').nth(3).click();
      await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (what) => { window.__what = what; } }); });
      await game.getByText('Send my move').click();
      await page.waitForFunction(() => window.__what, null, { timeout: 8000 });
      const { url } = await page.evaluate(() => window.__what);
      expect(url === `${ORIGIN}/mini/four-in-line?match=3`, `the page hands over ${url}`);
      await p2.goto(url, { waitUntil: 'load' });
      const theirs = p2.frameLocator('#nexora-cartridge-frame');
      await theirs.locator('#say', { hasText: 'You are Red' }).waitFor({ timeout: 15000 });
      await theirs.locator('.column').nth(3).click();
      await p2.waitForTimeout(1200);
      await shot(p2, 'four-in-line-by-link');
      return url;
    });

    await step('A made game played by link: the match in its own address reaches the other player', async () => {
      await pasteGame(page, `<!DOCTYPE html><html><head><title>Three Row</title><style>body{margin:0;display:grid;place-items:center;height:100vh;background:#1d2440;color:#fff;font:600 22px sans-serif}#b{display:grid;grid-template-columns:repeat(3,96px);gap:8px}#b button{height:96px;font-size:44px;border:0;border-radius:14px;background:#33407a;color:#fff}#send{margin-top:14px;padding:12px 22px;font:inherit;border:0;border-radius:12px}</style></head><body><main><div id="b"></div><p id="say"></p><button id="send">Send my move</button></main><script>
const cells = (new URLSearchParams(location.search).get('match') || '.........').split('');
const me = cells.filter((c) => c !== '.').length % 2 ? 'O' : 'X';
let moved = false;
const draw = () => { document.getElementById('b').innerHTML = cells.map((c, i) => '<button data-i="' + i + '">' + (c === '.' ? '' : c) + '</button>').join(''); document.getElementById('say').textContent = 'You are ' + me + ', board ' + cells.join('') + ' ' + location.hash; };
document.getElementById('b').onclick = (e) => { const i = e.target.dataset.i; if (moved || cells[i] !== '.') return; cells[i] = me; moved = true; draw(); };
document.getElementById('send').onclick = () => { const url = new URL(location.href); url.searchParams.set('match', cells.join('')); url.hash = 'round-1'; navigator.share({ title: 'Three Row', text: 'Your move!', url: url.toString() }); };
draw();
</script></body></html>`);
      const id = await publish(page, { title: 'Three Row', author: 'Playthrough', tool: 'claude', description: 'Noughts and crosses by link.', listed: false });
      const game = page.frameLocator('#nexora-cartridge-frame');
      await game.locator('[data-i="4"]').click();
      let handed = '';
      await page.exposeFunction('__handed', (t) => { handed = t; }).catch(() => {});
      await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (what) => { window.__handed(JSON.stringify(what)); } }); });
      await game.locator('#send').click();
      for (let i = 0; i < 20 && !handed; i++) await page.waitForTimeout(200);
      const what = JSON.parse(handed || '{}');
      expect(what.url === `${ORIGIN}/g/${id}?match=....X....#round-1` && what.text === 'Your move!', `the page hands over ${handed}`);
      await p2.goto(what.url, { waitUntil: 'load' });
      const say = p2.frameLocator('#nexora-cartridge-frame').locator('#say');
      await say.waitFor({ timeout: 15000 });
      const text = await say.innerText();
      expect(text === 'You are O, board ....X.... #round-1', `the other player sees "${text}"`);
      await p2.waitForTimeout(1200);
      await shot(p2, 'made-by-link');
      return text;
    });

    await step('A game that wants pictures from another site says so, and hands over what to ask the AI', async () => {
      await pasteGame(page, `<!DOCTYPE html><html><head><title>Far Away</title></head><body><canvas id="c" width="500" height="300"></canvas><script>
const sky = new Image(); sky.onload = () => document.getElementById('c').getContext('2d').drawImage(sky, 0, 0); sky.src = 'https://labs.example.com/assets/sky.png';
fetch('https://labs.example.com/assets/level1.json').then((r) => r.json()).then((l) => { window.level = l; });
</script></body></html>`);
      await page.waitForSelector('#cartridge-problem:not(.hidden)', { timeout: 12000 });
      await page.waitForTimeout(1500);
      const panel = await page.locator('#cartridge-problem').innerText();
      expect(panel.includes('loads files from another site') && panel.includes('labs.example.com'), `the page says: ${panel}`);
      await comeTo(page.locator('#cartridge-problem'));
      await shot(page, 'outside-files');
      await page.click('#cartridge-problem-btn');
      await page.waitForTimeout(400);
      const asked = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
      expect(asked.includes('https://labs.example.com/assets/sky.png') && asked.includes('level1.json'), `copied: ${asked.slice(0, 200)}`);
      await pasteGame(page, `<!DOCTYPE html><html><head><title>Half Here</title></head><body><img src="art/hero.png" alt=""><p>Go!</p></body></html>`);
      await page.waitForSelector('#cartridge-problem:not(.hidden)', { timeout: 12000 });
      const lacking = await page.locator('#cartridge-problem').innerText();
      expect(lacking.includes('missing files') && lacking.includes('art/hero.png'), `the page says: ${lacking}`);
      return 'files from another site and files left at home';
    });

    await step('A game caught in a loop: the page says so, and Restart brings it back', async () => {
      // Chrome keeps such a frame in a process of its own; the small browser of this check has to be told to
      const alone = ENGINE === 'chromium' ? await launchBrowser({ args: ['--site-per-process', '--enable-features=IsolateSandboxedIframes,CDPScreenshotNewSurface'] }) : null;
      const page2 = alone ? await (await alone.newContext({ viewport: { width: 1280, height: 800 } })).newPage() : page;
      try {
        return await caught(page2);
      } finally {
        await alone?.close().catch(() => {});
      }
      async function caught(page) {
        if (alone) await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await pasteGame(page, `<!DOCTYPE html><html><head><title>Round and Round</title></head><body style="background:#2b2d42;color:#fff;font:24px sans-serif">
<button id="long">Fourteen seconds</button> <button id="ever">For ever</button> <b id="say">0</b><script>
let n = 0; setInterval(() => { document.getElementById('say').textContent = ++n; }, 100);
document.getElementById('long').onclick = () => setTimeout(() => { const end = performance.now() + 14000; while (performance.now() < end); }, 50);
document.getElementById('ever').onclick = () => setTimeout(() => { let x = 1; while (x) x = x % 7 + 1; }, 50);
</script></body></html>`);
        const game = page.frameLocator('#nexora-cartridge-frame');
        await game.locator('#long').waitFor();
        await page.waitForTimeout(2500);
        const from = Date.now();
        await game.locator('#long').click();
        const said = await page.waitForSelector('#cartridge-problem:not(.hidden)', { timeout: 13000 }).then(() => Date.now() - from, () => 0);
        const apart = said && said < 13500;
        if (apart) {
          expect((await page.locator('#cartridge-problem').innerText()).includes('stopped answering'), await page.locator('#cartridge-problem').innerText());
          await shot(page, 'game-stuck');
        }
        await page.waitForFunction(() => document.getElementById('cartridge-problem').classList.contains('hidden'), null, { timeout: 25000 });
        const count = async () => Number(await game.locator('#say').innerText({ timeout: 8000 }));
        await page.waitForTimeout(2500);
        expect(await count() > 0, 'the game does not go on after the pause');
        expect(await page.locator('#cartridge-problem').isHidden(), 'the page still says it is stuck');
        if (!apart) return 'this browser runs game and page together: the page stood still too, and goes on';
        await game.locator('#ever').click();
        await page.waitForSelector('#cartridge-problem:not(.hidden)', { timeout: 16000 });
        const place = page.url();
        await page.click('#cartridge-restart-btn');
        const again = Date.now();
        const back = await page.waitForFunction(() => /restarted/i.test(document.body.innerText), null, { timeout: 26000 }).then(() => page.waitForTimeout(1500)).then(count).catch(() => -1);
        log(`  Restart took ${Math.round((Date.now() - again) / 1000)} seconds`);
        if (!(back > 0)) await shot(page, 'game-stuck-restart').catch(() => {});
        expect(page.url() === place, `Restart ends on ${page.url()}`);
        log(`  after Restart the game counts ${back}`);
        expect(back > 0, 'Restart does not bring it back');
        expect(await page.locator('#cartridge-problem').isHidden(), 'the page still says it is stuck after Restart');
        return `said so after ${Math.round(said / 1000)} seconds, Restart brought it back`;
      }
    });

    await step('A made game can fill the screen, and its keys never move the page', async () => {
      await pasteGame(page, `<!DOCTYPE html><html><head><title>Wide Awake</title></head><body style="margin:0;background:#1d3557;color:#fff;font:20px sans-serif">
<canvas id="c" width="700" height="360" style="background:#457b9d"></canvas><br><button id="big">Fullscreen</button> <b id="say"></b><script>
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
history.pushState({ level: 1 }, '', '/level/1');
let jumps = 0; const say = document.getElementById('say');
const tell = () => { say.textContent = 'jumps ' + jumps + ', full ' + Boolean(document.fullscreenElement); };
addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'ArrowDown') { jumps += 1; tell(); } });
document.getElementById('big').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); };
document.addEventListener('fullscreenchange', tell); tell();
</script></body></html>`);
      const game = page.frameLocator('#nexora-cartridge-frame');
      const heard = async (want) => {
        await page.waitForTimeout(700);
        const text = await game.locator('#say').innerText();
        expect(text === want, `the game says "${text}", not "${want}"`);
      };
      // Its keys work without a click first, and after a press on a button of the page
      await game.locator('#say').waitFor();
      await page.waitForTimeout(900);
      await page.keyboard.press('Space');
      await heard('jumps 1, full false');
      await page.click('#cartridge-mute-btn');
      await page.keyboard.press('Space');
      await heard('jumps 2, full false');
      await page.click('#cartridge-restart-btn');
      await game.locator('#say').waitFor();
      await page.waitForTimeout(1200);
      await page.click('#cartridge-mute-btn');
      await game.locator('#c').click();
      const before = await page.evaluate(() => scrollY);
      for (const key of ['Space', 'ArrowDown', 'Space', 'ArrowDown']) await page.keyboard.press(key);
      await heard('jumps 4, full false');
      const moved = await page.evaluate((y) => scrollY - y, before);
      const room = await (await (await page.$('#nexora-cartridge-frame')).contentFrame()).evaluate(() => [document.documentElement.scrollHeight, innerHeight, scrollY]);
      expect(moved === 0, `the page moved ${moved} under the game (${room})`);
      await game.locator('#big').click();
      await heard('jumps 4, full true');
      await shot(page, 'made-game-full');
      await game.locator('#big').click();
      await heard('jumps 4, full false');
      // An iPhone has no whole screen for a part of a page: the game covers the page and gets a way back
      await page.evaluate(() => { Element.prototype.requestFullscreen = undefined; });
      await game.locator('#big').click();
      await heard('jumps 4, full true');
      const box = await page.locator('#cartridge-viewport-frame').boundingBox();
      const view = page.viewportSize();
      expect(box.width >= view.width - 20 && box.height >= view.height - 2, `covers ${JSON.stringify(box)}`);
      await shot(page, 'made-game-full-iphone-way');
      await page.click('#cartridge-fs-exit');
      await heard('jumps 4, full false');
      expect(await page.locator('#cartridge-problem:not(.hidden)').count() === 0, 'the page reports an error of the game');
      return 'whole screen both ways, page stands still';
    });

    // ---------- Phone ----------
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    });
    const m = await phone.newPage();
    watchPage(m, 'phone', problems);
    await step('Phone: home', async () => {
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await m.waitForTimeout(800);
      await shot(m, 'phone-home');
      await shot(m, 'phone-home-full', { fullPage: true });
      const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow <= 1, `page is ${overflow}px wider than the screen`);
      // The bottom bar offers Install on phones, so the header pill should leave its room to search.
      const pill = await m.evaluate(() => {
        const b = document.getElementById('header-install-btn');
        if (!b) return { found: false };
        return { found: true, display: getComputedStyle(b).display, cls: b.className, body: document.body.className };
      });
      expect(!pill.found || pill.display === 'none', `phone header still shows Install: ${JSON.stringify(pill)}`);
      return `header install pill: ${JSON.stringify(pill)}`;
    });
    await step('Phone: play a published game', async () => {
      await m.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
      await m.waitForTimeout(2500);
      await shot(m, 'phone-game');
      await shot(m, 'phone-game-full', { fullPage: true });
      await m.click('#cartridge-keep-btn');
      expect(await m.getAttribute('#cartridge-keep-btn', 'aria-pressed') === 'true', 'save star did not turn on');
      const rows = await m.evaluate(() => ['#cartridge-like-btn', '#cartridge-fullscreen-btn'].map(sel => Math.round(document.querySelector(sel)?.getBoundingClientRect().top || -1)));
      expect(rows[0] === rows[1], `game buttons wrap to a second row on phones: ${rows.join(' vs ')}`);
    });
    await step('Phone and desk: home shows what a player has built in five games', async () => {
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      expect(await m.evaluate(() => document.getElementById('home-built').classList.contains('hidden')), 'the row shows for a player who has built nothing');
      await m.evaluate((words) => {
        const keep = (key, v) => localStorage.setItem(`nexora_store_${key}`, JSON.stringify(v));
        keep('retro-blocks_city_floors', 47); keep('word-block_word_block_library', words.split(' ')); keep('neon-chess_neon_chess_beaten', { pip: 3, momo: 2, gus: 1 });
      }, 'GARDEN RIVER LANTERN STORM APPLE VIOLET HARBOR MOON TIGER CANDLE BRAVE WINTER MAPLE THUNDER PEARL FOREST COMET SUGAR DRAGON ISLAND QUILT ROCKET LEMON SHADOW OCEAN MARBLE HONEY FALCON BREEZE TREASURE KITE PUZZLE SPARK MEADOW CRYSTAL FROST PLANET WHISPER CORAL TEAPOT MAGIC ORBIT COTTAGE SWAN GINGER ECHO');
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await m.waitForSelector('#home-built:not(.hidden) .built-card', { timeout: 6000 });
      const said = await m.$$eval('.built-count', (all) => all.map((el) => el.textContent.trim()));
      expect(said.join(' | ') === 'Floors: 47 | Books: 46 | Beaten: 3 of 8 | Solve a puzzle to light the first star | Sort a level to fill the first bottle', `the row says ${said.join(' | ')}`);
      await comeTo(m.locator('#home-built'));
      await m.waitForTimeout(700);
      await shot(m, 'phone-home-built');
      const was = m.viewportSize();
      await m.setViewportSize({ width: 1280, height: 800 });
      await comeTo(m.locator('#home-built'));
      await m.waitForTimeout(700);
      await shot(m, 'home-built');
      // the picture to send: with no share window on this browser it is saved as a file
      await m.evaluate(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }); });
      const [saved] = await Promise.all([m.waitForEvent('download', { timeout: 8000 }), m.click('[data-share-built="word-block"]')]);
      const png = fs.readFileSync(await saved.path());
      expect(/library\.png$/.test(saved.suggestedFilename()) && png.readUInt32BE(16) === 1200 && png.length > 40000, `the shared picture is ${saved.suggestedFilename()}, ${png.length} bytes`);
      await m.setViewportSize(was);
      await m.click('.built-card[data-built="word-block"]');
      await m.waitForURL(/\/game\/word-block/, { timeout: 6000 });
      await m.evaluate(() => { for (const key of ['retro-blocks_city_floors', 'word-block_word_block_library', 'neon-chess_neon_chess_beaten']) localStorage.removeItem(`nexora_store_${key}`); });
    });
    await step('Phone: home offers the AI game this player just played', async () => {
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await m.waitForSelector('#home-played-strip:not(.hidden)', { timeout: 6000 });
      await comeTo(m.locator('#home-played-strip'));
      await m.waitForTimeout(400);
      await shot(m, 'phone-home-played');
      const row = await m.locator('#home-played-track').innerText();
      expect(row.includes('Nova Dash'), `played row is missing the game: ${row.slice(0, 120)}`);
      await m.click('#home-played-clear');
      await m.waitForTimeout(200);
      expect(await m.locator('#home-played-strip.hidden').count() === 1, 'Clear did not hide the played row');
      const stored = await m.evaluate(() => localStorage.getItem('nexora_played_ugc'));
      expect(stored === null, 'Clear left the list in storage');
      return 'shown, then cleared';
    });
    await step('Phone: built-in game page, whole page', async () => {
      await m.goto(`${ORIGIN}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
      await m.waitForTimeout(2000);
      await shot(m, 'phone-builtin-game-full', { fullPage: true });
      const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow <= 1, `built-in game page is ${overflow}px wider than the screen`);
    });
    await step('Phone: "Add a game" takes code pasted from a chat, and keeps it when something is wrong', async () => {
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await m.evaluate(() => window.openCartridgeStudio());
      await m.waitForSelector('#cartridge-studio-modal:not(.hidden) #byog-paste-btn', { timeout: 8000 });
      await m.click('#byog-paste-btn');
      await m.fill('#byog-paste-text', 'can you make it blue?');
      await shot(m, 'phone-studio-paste');
      expect(await m.locator('#byog-paste-form button[type="submit"]').evaluate((b) => b.getBoundingClientRect().bottom < innerHeight - 20), 'Play is below the edge of the screen');
      await m.click('#byog-paste-form button[type="submit"]');
      await m.waitForSelector('.byog-status-banner--error', { timeout: 8000 });
      expect(await m.inputValue('#byog-paste-text') === 'can you make it blue?', 'the pasted words are gone after an error');
      await shot(m, 'phone-studio-error');
      await m.fill('#byog-paste-text', fs.readFileSync(path.join(fixtures, 'chat-answer.txt'), 'utf8'));
      await m.click('#byog-paste-form button[type="submit"]');
      await m.waitForURL(/\/cartridge\//, { timeout: 15000 });
      await m.frameLocator('#nexora-cartridge-frame').locator('canvas').first().waitFor({ timeout: 12000 });
      await shot(m, 'phone-studio-playing');
      return await m.title();
    });
    await step('Phone: a keyboard game gets the buttons it needs, a mouse game a finger, and both are seen whole', async () => {
      const bring = async (name, sel = 'canvas') => {
        await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await m.evaluate(() => window.openCartridgeStudio());
        await m.click('#byog-paste-btn');
        await m.fill('#byog-paste-text', fs.readFileSync(path.join(fixtures, name), 'utf8'));
        await m.click('#byog-paste-form button[type="submit"]');
        await m.waitForURL(/\/cartridge\//, { timeout: 15000 });
        await m.frameLocator('#nexora-cartridge-frame').locator(sel).first().waitFor({ timeout: 12000 });
        await m.waitForTimeout(2200);
        const frame = await (await m.$('#nexora-cartridge-frame')).contentFrame();
        const seen = await frame.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), bottom: Math.round(r.bottom), wide: innerWidth, high: innerHeight }; }, sel);
        expect(seen.left >= -2 && seen.right <= seen.wide + 2 && seen.bottom <= seen.high + 2, `${name} is cut off: ${JSON.stringify(seen)}`);
        return frame;
      };
      // The test Chromium answers touches but says it has no fingers; a real phone says how many
      if (ENGINE === 'chromium') await (await phone.newCDPSession(m)).send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      let frame = await bring('cave-runner.html');
      const pad = '#cartridge-touch-overlay:not(.hidden)';
      const labels = (await m.locator(`${pad} .pad-key`).allInnerTexts()).join(' ');
      const kind = await m.evaluate(() => `coarse ${matchMedia('(pointer: coarse)').matches}, any ${matchMedia('(any-pointer: coarse)').matches}, fingers ${navigator.maxTouchPoints}, events ${'ontouchstart' in window}, width ${innerWidth}, overlay ${document.getElementById('cartridge-touch-overlay')?.className}`);
      expect(labels === 'Enter R Space', `the buttons are: ${labels} (${kind})`);
      expect(!(await m.locator('.cartridge-keys').isVisible()), 'the line for keyboards shows on a phone');
      const press = async (sel, at, ms) => {
        const box = await m.locator(sel).boundingBox();
        const init = (x) => ({ pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: box.x + box.width * x, clientY: box.y + box.height / 2 });
        await m.dispatchEvent(sel, 'pointerdown', init(at[0]));
        await m.waitForTimeout(ms);
        for (const x of at.slice(1)) { await m.dispatchEvent(sel, 'pointermove', init(x)); await m.waitForTimeout(ms); }
        await m.dispatchEvent(sel, 'pointerup', init(at[at.length - 1]));
        await m.waitForTimeout(120);
      };
      const now = () => frame.evaluate(() => document.title);
      await press(`${pad} [data-code="Enter"]`, [0.5], 80);
      expect((await now()).startsWith('play '), `Enter did not start it: ${await now()}`);
      await press(`${pad} .pad-cross`, [0.12], 500);
      const left = Number((await now()).split(' ')[1]);
      expect(left < 370, `left did not run left: ${await now()}`);
      await shot(m, 'phone-keys-game');
      await press(`${pad} .pad-cross`, [0.12, 0.88], 700);
      const right = Number((await now()).split(' ')[1]);
      expect(right !== left, 'a thumb that slides from left to right does nothing');
      const before = await now();
      await m.waitForTimeout(300);
      expect(await now() === before, `it runs on after the thumb is lifted: ${before} -> ${await now()}`);
      await m.setViewportSize({ width: 844, height: 390 });
      await m.waitForTimeout(1500);
      await shot(m, 'phone-keys-sideways');
      const side = await frame.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { bottom: Math.round(r.bottom), high: innerHeight }; });
      await m.setViewportSize({ width: 390, height: 844 });
      expect(side.bottom <= side.high + 2, `turned sideways the game is cut off: ${JSON.stringify(side)}`);
      frame = await bring('paddle-duel.html');
      // Both hold the phone: the first player's cross is on the left, as in the game, the other's on the right
      const thumb = async (who, x, y, moved) => {
        const box = await m.locator(`${pad} .pad-cross[data-who="${who}"]`).boundingBox();
        const at = { pointerId: 7 + who, pointerType: 'touch', isPrimary: who === 1, bubbles: true, cancelable: true, clientX: box.x + box.width * x, clientY: box.y + box.height * y };
        await m.dispatchEvent(`${pad} .pad-cross[data-who="${who}"]`, 'pointerdown', at);
        // Held until it moves: right after a picture a slow machine draws nothing for a while
        await frame.waitForFunction(moved, null, { timeout: 5000 }).catch(() => {});
        await m.dispatchEvent(`${pad} .pad-cross[data-who="${who}"]`, 'pointerup', at);
        await m.waitForTimeout(120);
        return box;
      };
      const one = await thumb(1, 0.5, 0.12, () => Number(document.title.split(' ')[0]) < 160);
      const first = (await now()).split(' ').map(Number);
      expect(first[0] < 160 && first[1] === 160, `player one's cross: ${await now()}`);
      await shot(m, 'phone-duel');
      const two = await thumb(2, 0.5, 0.88, () => Number(document.title.split(' ')[1]) > 160);
      expect(Number((await now()).split(' ')[1]) > 160, `player two's cross: ${await now()}`);
      expect(one.x + one.width < two.x, `the crosses stand at ${one.x} and ${two.x}`);

      // Phaser listens in its own way, and leaves alone any key that somebody else has used up
      frame = await bring('star-catcher.html');
      await press(`${pad} .pad-cross`, [0.88], 2200);
      await frame.waitForFunction(() => Number(document.body.dataset.got) > 0, null, { timeout: 6000 }).catch(() => { throw new Error('the cross does not steer a Phaser game'); });
      await shot(m, 'phone-phaser');

      frame = await bring('tank-duel.html');
      const tanks = async () => (await now()).split(' ');
      await thumb(1, 0.88, 0.5, () => Number(document.title.split(' ')[0]) > 130);
      await thumb(2, 0.12, 0.5, () => Number(document.title.split(' ')[1]) < 670);
      await press(`${pad} [data-code="Space"]`, [0.5], 60);
      await press(`${pad} [data-code="Enter"]`, [0.5], 60);
      expect(Number((await tanks())[0]) > 130 && Number((await tanks())[3]) >= 1, `the tanks: ${await now()}`);
      const rows = await m.locator(`${pad} :is(.pad-cross, .pad-key)`).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { is: e.dataset.code || `cross ${e.dataset.who}`, l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
      const wide = await m.evaluate(() => innerWidth);
      for (const a of rows) {
        expect(a.l >= 0 && a.r <= wide, `${a.is} stands outside the screen: ${Math.round(a.l)} to ${Math.round(a.r)}`);
        for (const b of rows) if (a.is < b.is) expect(a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1, `${a.is} lies on ${b.is}`);
      }
      await shot(m, 'phone-tanks');
      await m.setViewportSize({ width: 844, height: 390 });
      await m.waitForTimeout(1500);
      await shot(m, 'phone-tanks-sideways');
      await m.setViewportSize({ width: 390, height: 844 });
      // A keyboard joins in: the buttons that came by themselves clear the game
      await m.locator('#nexora-cartridge-frame').focus();
      await m.keyboard.press('KeyR');
      await m.waitForSelector(pad, { state: 'detached', timeout: 4000 }).catch(() => { throw new Error('the buttons stay when a real key is pressed'); });
      frame = await bring('brick-wall.html');
      expect(await m.locator(pad).count() === 0, 'a mouse game got key buttons');
      const area = await m.locator('#nexora-cartridge-frame').boundingBox();
      await m.touchscreen.tap(area.x + area.width * 0.3, area.y + area.height * 0.6);
      await m.waitForTimeout(300);
      expect(/ flying$/.test(await now()), `the tap did not send the ball off: ${await now()}`);
      await m.touchscreen.tap(area.x + area.width * 0.7, area.y + area.height * 0.6);
      for (let i = 0; i < 15 && !(Number.parseInt(await now(), 10) > 330); i += 1) await m.waitForTimeout(200); // a slow machine draws late
      expect(Number.parseInt(await now(), 10) > 330, `the paddle did not follow the finger: ${await now()}`);
      await shot(m, 'phone-mouse-game');
      // Finger events by hand: the test browser itself only knows a tap
      const finger = (sel, points) => frame.evaluate(async ([sel, points]) => {
        const el = document.querySelector(sel);
        const at = (p) => { const r = document.querySelector(p[0]).getBoundingClientRect(); return { identifier: 3, clientX: r.left + r.width * p[1], clientY: r.top + r.height * p[2], screenX: 0, screenY: 0 }; };
        const fire = (type, p) => { const e = new Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'changedTouches', { value: [at(p)] }); el.dispatchEvent(e); };
        fire('touchstart', points[0]);
        for (const p of points.slice(1)) { fire('touchmove', p); await new Promise((r) => setTimeout(r, 60)); }
        fire('touchend', points[points.length - 1]);
        await new Promise((r) => setTimeout(r, 120));
      }, [sel, points]);
      frame = await bring('sort-shapes.html', '.bin');
      await finger('.circle', [['.circle', 0.5, 0.5], ['.square', 0.5, 0.9], ['.bin', 0.5, 0.5], ['.bin', 0.6, 0.6]]);
      expect(await frame.locator('#left').innerText() === '1', 'a shape dragged into its box did not stay there');
      await shot(m, 'phone-drag-game');
      if (ENGINE === 'chromium') {
        // A real finger draws down the board: neither the browser nor the page may take the stroke for a scroll
        frame = await bring('paint-line.html');
        await m.waitForTimeout(900);
        const board = await m.locator('#nexora-cartridge-frame').boundingBox();
        const hand = await phone.newCDPSession(m);
        const touch = (type, y) => hand.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: board.x + board.width / 2, y: board.y + y, id: 1 }] });
        await touch('touchStart', 60);
        for (let y = 70; y <= 260; y += 10) await touch('touchMove', y);
        await touch('touchEnd');
        await m.waitForTimeout(300);
        const [moves, lost] = (await frame.locator('#say').innerText()).split(' ').map(Number);
        expect(moves >= 15 && lost === 0, `a stroke of 20 steps: ${moves} heard, broken off ${lost} times`);
        expect(await m.evaluate(() => window.scrollY) === 0, 'the page moved along with the finger');
        await shot(m, 'phone-paint-game');
      }
      frame = await bring('look-around.html');
      await finger('canvas', [['canvas', 0.5, 0.5]]);
      await finger('canvas', [['canvas', 0.3, 0.5], ['canvas', 0.5, 0.5], ['canvas', 0.7, 0.5]]);
      const [looking, yaw, shots] = (await now()).split(' ');
      expect(looking === 'true' && Number(yaw) > 0.2 && shots === '0', `looking around with a finger: ${await now()}`);
      await finger('canvas', [['canvas', 0.5, 0.5]]);
      expect((await now()).split(' ')[2] === '1', `a tap does not shoot: ${await now()}`);
      await shot(m, 'phone-look-game');
      frame = await bring('mine-field.html', '#board');
      await frame.evaluate(async () => {
        const cell = document.querySelectorAll('.cell')[0];
        const r = cell.getBoundingClientRect();
        const fire = (type) => { const e = new Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'changedTouches', { value: [{ identifier: 1, clientX: r.left + 9, clientY: r.top + 9 }] }); cell.dispatchEvent(e); };
        fire('touchstart');
        await new Promise((done) => setTimeout(done, 700));
        fire('touchend');
      });
      expect(await now() === 'opened 0 flags 1', `a finger held still: ${await now()}`);
      const cell = await frame.evaluate(() => { const r = document.querySelectorAll('.cell')[7].getBoundingClientRect(); return [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight]; });
      const field = await m.locator('#nexora-cartridge-frame').boundingBox();
      await m.waitForTimeout(700);
      await m.touchscreen.tap(field.x + field.width * cell[0], field.y + field.height * cell[1]);
      await m.waitForTimeout(300);
      expect(await now() === 'opened 1 flags 1', `a tap after it: ${await now()}`);
      await shot(m, 'phone-mine-field');
      // One that opens a square on the press itself, and is drawn by p5, which hears fingers in a way of its own
      frame = await bring('flag-field.html');
      const touch = (col, row, ms) => frame.evaluate(async ([col, row, ms]) => {
        const c = document.querySelector('canvas'), r = c.getBoundingClientRect(), at = { identifier: 1, clientX: r.left + r.width * (col + 0.5) / 6, clientY: r.top + r.height * (row + 0.5) / 6 };
        const fire = (type) => { const e = new Event(type, { bubbles: true, cancelable: true }); ['changedTouches', 'touches', 'targetTouches'].forEach((n) => Object.defineProperty(e, n, { value: type === 'touchend' && n !== 'changedTouches' ? [] : [at] })); c.dispatchEvent(e); };
        fire('touchstart');
        await new Promise((done) => setTimeout(done, ms));
        fire('touchend');
        await new Promise((done) => setTimeout(done, 700));
      }, [col, row, ms]);
      await touch(1, 1, 700);
      expect(await now() === 'presses 1 open 0 flags 1', `a flag by holding still: ${await now()}`);
      await touch(3, 2, 60);
      expect(await now() === 'presses 2 open 1 flags 1', `a square opened by a tap: ${await now()}`);
      await shot(m, 'phone-flag-field');
      return `buttons ${labels}; ran to ${left} and ${right}`;
    });
    await step('Phone: the thumb cross, a button and a tap reach fourteen engines, each once', async () => {
      const wrong = [];
      const pad = '#cartridge-touch-overlay:not(.hidden)';
      for (const [name, html] of Object.entries(ENGINE_GAMES)) {
        if (no3d && NEEDS_3D.includes(name)) continue;
        await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await m.evaluate(() => window.openCartridgeStudio());
        await m.click('#byog-paste-btn');
        await m.fill('#byog-paste-text', html);
        await m.click('#byog-paste-form button[type="submit"]');
        await m.waitForURL(/\/cartridge\//, { timeout: 15000 });
        const frame = await (await m.waitForSelector('#nexora-cartridge-frame')).contentFrame();
        const ready = await frame.waitForFunction(() => /^-?\d+ \d+ \d+$/.test(document.title), null, { timeout: 12000 }).then(() => true, () => false);
        const now = async () => (await frame.evaluate(() => document.title)).split(' ').map(Number);
        if (!ready) { wrong.push(`${name} did not start`); continue; }
        await m.waitForTimeout(1200);
        const canvas = await frame.locator('canvas').first().boundingBox();
        await m.touchscreen.tap(canvas.x + canvas.width / 2, canvas.y + Math.min(canvas.height / 2, 120));
        await m.waitForTimeout(600);
        const [from, , presses] = await now();
        if (!await m.locator(`${pad} .pad-cross`).count()) { wrong.push(`${name}: no cross, ${presses} presses`); continue; }
        const hold = async (sel, at, ms, until) => {
          const box = await m.locator(sel).boundingBox();
          const init = { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: box.x + box.width * at, clientY: box.y + box.height / 2 };
          await m.dispatchEvent(sel, 'pointerdown', init);
          await (until ? until() : m.waitForTimeout(ms));
          await m.dispatchEvent(sel, 'pointerup', init);
        };
        await hold(`${pad} .pad-cross`, 0.88, 0, () => frame.waitForFunction((x) => Number(document.title.split(' ')[0]) > x + 20, from, { timeout: 5000 }).catch(() => {}));
        await hold(`${pad} [data-code="Space"]`, 0.5, 150);
        await m.waitForTimeout(300);
        const [x, jumps] = await now();
        if (presses !== 1 || x < from + 20 || jumps !== 1) wrong.push(`${name}: ${presses} presses, ${jumps} jumps, moved ${x - from}`);
        if (name === 'KAPLAY') await shot(m, 'phone-engine-kaplay');
      }
      expect(!wrong.length, wrong.join('; '));
      return Object.keys(ENGINE_GAMES).join(', ');
    });

    await step('Phone: gallery', async () => {
      await m.goto(`${ORIGIN}/explore`, { waitUntil: 'networkidle' });
      await m.waitForTimeout(1000);
      await shot(m, 'phone-explore');
      const overflowRight = await m.evaluate(() => {
        const r = document.getElementById('explore-prompts')?.getBoundingClientRect();
        return r ? Math.round(r.right - window.innerWidth) : 0;
      });
      expect(overflowRight <= 0, `the With prompt button runs ${overflowRight}px off the phone screen`);
      const firstChipLeft = await m.evaluate(() => Math.round(document.querySelector('.creator-tool-filter .creator-filter-chip')?.getBoundingClientRect().left ?? -1));
      expect(firstChipLeft >= 8, `the first tool chip sits ${firstChipLeft}px from the screen edge`);
    });
    await step('Phone: category page', async () => {
      await m.goto(`${ORIGIN}/category/puzzle`, { waitUntil: 'networkidle' });
      await m.waitForTimeout(800);
      await shot(m, 'phone-category');
      const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow <= 1, `category page is ${overflow}px wider than the screen`);
    });
    await step('Phone: a game night asks whose turn it is and says who took the round', async () => {
      const round = (game, scores = [null, null], won = null) => ({ game, seed: 'night-a', scores, won });
      await m.goto(`${ORIGIN}/night`, { waitUntil: 'networkidle' });
      await m.evaluate((night) => localStorage.setItem('nexora_game_night', JSON.stringify(night)), {
        v: 1, names: ['Alexandrina W.', 'Ben'], faces: ['neon-knight', 'grid-overload'], length: 5, at: 1, done: false,
        rounds: [round('stickman-rope', [null, null], 0), round('quantum-pinball', [4200, null]), round('retro-blocks'), round('neon-knight'), round('synthwave-tennis')]
      });
      await m.reload({ waitUntil: 'networkidle' });
      await shot(m, 'phone-night-board', { fullPage: true });
      await m.locator('.night-start').tap();
      await m.waitForFunction(() => /Ben/.test(document.querySelector('.night-cover .night-line')?.textContent || ''), null, { timeout: 15000 });
      await m.waitForTimeout(700);
      await shot(m, 'phone-night-turn');
      await m.waitForFunction(() => document.getElementById('player-loading-overlay')?.classList.contains('hidden'), null, { timeout: 20000 });
      await m.locator('[data-night-go]').tap();
      const frame = await builtInFrame(m, 'quantum-pinball');
      await frame.evaluate(() => window.NexoraSDK.gameOver({ score: 5100, gameId: 'quantum-pinball' }));
      await m.waitForSelector('.night-cover .night-board', { timeout: 8000 });
      await m.waitForTimeout(500);
      await shot(m, 'phone-night-result');
      const go = await m.locator('[data-night-go]').boundingBox(), size = m.viewportSize();
      expect(go && go.y + go.height <= size.height && go.x >= 0 && go.x + go.width <= size.width, `the way on lies at ${JSON.stringify(go)} on a screen of ${JSON.stringify(size)}`);
      await m.evaluate(() => localStorage.removeItem('nexora_game_night'));
    });
    await step("Phone: this week's theme", async () => {
      await m.goto(`${ORIGIN}/jam`, { waitUntil: 'networkidle' });
      await m.waitForSelector('.jam-entries-grid, .jam-empty', { timeout: 8000 });
      await shot(m, 'phone-jam', { fullPage: true });
      const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow <= 1, `theme page is ${overflow}px wider than the screen`);
    });
    await step('Phone: start from a little game and change it', async () => {
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await comeTo(m.locator('.home-small'));
      await m.waitForTimeout(700);
      await shot(m, 'phone-home-small');
      await comeTo(m.locator('.starters'));
      await m.waitForTimeout(700);
      await shot(m, 'phone-starters');
      await m.locator('.starters .starter-card').nth(3).tap();
      await m.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
      await m.waitForTimeout(1800);
      await shot(m, 'phone-starter-pairs');
      await m.locator('#cartridge-remix-btn').tap();
      await m.waitForSelector('#remix-sheet #remix-wish', { timeout: 8000 });
      await m.locator('[data-idea]').nth(1).tap();
      await m.locator('#remix-copy').tap();
      await m.waitForTimeout(500);
      await shot(m, 'phone-remix-sheet');
      const wide = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(wide <= 1, `the sheet is ${wide}px wider than the screen`);
      const said = await textOf(m, '#remix-copied');
      await m.locator('[data-remix-close]').tap();
      return said;
    });
    await step('Phone: saved games page', async () => {
      await m.goto(`${ORIGIN}/favorites`, { waitUntil: 'networkidle' });
      await m.waitForTimeout(800);
      await shot(m, 'phone-saved', { fullPage: true });
      const savedText = await m.locator('.favorites-ugc').innerText().catch(() => '');
      expect(savedText.includes('Nova Dash'), `saved AI game missing from Saved games: ${savedText.slice(0, 120)}`);
    });
    await step('Phone: daily quests sheet', async () => {
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await m.locator('[data-action="daily"]').first().click();
      await m.waitForTimeout(700);
      await shot(m, 'phone-daily');
      const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow <= 1, `daily quests sheet is ${overflow}px wider than the screen`);
      await m.keyboard.press('Escape');
      await m.waitForTimeout(300);
    });
    await step('Phone: the Back button closes a window, and none stays over the page before', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: ENGINE !== 'firefox', hasTouch: true });
      try {
        await ctx.addInitScript(() => {
          window.__backs = [];
          window.CloseWatcher = class { constructor() { window.__backs.push(this); } destroy() { window.__backs = window.__backs.filter((w) => w !== this); } };
        });
        const p = await ctx.newPage();
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await p.locator('a[href="/explore"][data-link]:visible').first().click();
        await p.waitForURL(/\/explore/, { timeout: 8000 });
        const done = [];
        for (const [name, open, box] of [
          ['quests', () => window.openDailyQuests(), '#daily-quests-modal'],
          ['profile', () => window.openProfileModal(), '#profile-modal'],
          ['studio', () => window.openCartridgeStudio(), '#cartridge-studio-modal'],
          ['menu', () => document.getElementById('header-vault-btn').click(), '#sidebar-node']]) {
          const isOpen = () => p.evaluate((sel) => { const el = document.querySelector(sel); return Boolean(el) && (sel === '#sidebar-node' ? el.classList.contains('open') : sel === '#daily-quests-modal' ? window.dailyQuestsModal.isOpen() : !el.classList.contains('hidden')); }, box);
          await p.evaluate(open);
          await p.waitForTimeout(700);
          expect(await isOpen(), `${name} did not open`);
          const heard = await p.evaluate(() => { const w = window.__backs.at(-1); if (!w) return false; w.onclose?.(); return true; });
          await p.waitForTimeout(400);
          expect(heard && !(await isOpen()), `Back does not close ${name}`);
          done.push(name);
        }
        await p.evaluate(() => window.openDailyQuests());
        await p.waitForTimeout(600);
        await p.goBack();
        await p.waitForTimeout(900);
        expect(await p.evaluate(() => !window.dailyQuestsModal.isOpen()), 'the quests stayed open over the page before');
        return done.join(', ');
      } finally {
        await ctx.close().catch(() => {});
      }
    });
    await step('Phone: menu', async () => {
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await m.locator('#header-vault-btn').click();
      await m.waitForTimeout(500);
      const open = await m.evaluate(() => document.getElementById('sidebar-node')?.classList.contains('open'));
      await shot(m, 'phone-menu');
      if (!open) throw new Error('the menu drawer did not open');
    });
    await step('Progress: a file carries it to another browser, and a reset leaves a maker their key', async () => {
      const one = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
      await one.addInitScript(() => {
        if (window.top !== window || sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('nexora_player_xp', '4000');
        localStorage.setItem('nexora_highscore_neon-knight', '7400');
        localStorage.setItem('nexora_star_road_v1', JSON.stringify({ v: 1, games: { 'neon-knight': { count: 9, goals: { a: 3, b: 2 } } } }));
        localStorage.setItem('nexora_creator_key_v1', 'the-key-of-a-maker');
        localStorage.setItem('nexora_favorites', '["neon-knight"]');
      });
      const p = await one.newPage();
      await p.goto(`${ORIGIN}/game/glitch-dungeon`, { waitUntil: 'networkidle' });
      const f = await p.waitForSelector('#nexora-game-frame', { timeout: 8000 }).then((h) => h.contentFrame());
      await f.waitForFunction(() => Boolean(window.NexoraSDK), null, { timeout: 15000 });
      await f.evaluate(() => window.NexoraSDK.storage.set('probe', 'room twelve'));
      await p.waitForTimeout(1500);
      const held = (pg) => pg.evaluate(() => new Promise((done) => {
        const open = indexedDB.open('nexora_vault_v1');
        open.onsuccess = () => {
          const all = open.result.transaction('game_saves').objectStore('game_saves').getAll();
          all.onsuccess = () => done({ saves: JSON.stringify(all.result), best: localStorage.getItem('nexora_highscore_neon-knight'), stars: localStorage.getItem('nexora_star_road_v1') || '', key: localStorage.getItem('nexora_creator_key_v1'), fav: localStorage.getItem('nexora_favorites') });
        };
      }));
      const before = await held(p);
      expect(before.saves.includes('room twelve'), 'the game save never reached the vault');
      await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await p.waitForFunction(() => typeof window.openProfileModal === 'function');
      await p.evaluate(() => window.openProfileModal());
      await comeTo(p.locator('.profile-backup'));
      await p.waitForTimeout(400);
      await shot(p, 'progress-file');
      const [file] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('#profile-backup-save')]);
      const saved = await file.path();
      const text = fs.readFileSync(saved, 'utf8');
      expect(!text.includes('the-key-of-a-maker'), 'the progress file carries the private key of a maker');
      // Another browser opens the file
      const two = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const q = await two.newPage();
      q.on('dialog', (d) => d.accept().catch(() => {}));
      await q.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await q.waitForFunction(() => typeof window.openProfileModal === 'function');
      await q.evaluate(() => window.openProfileModal());
      await q.setInputFiles('#profile-backup-file', { name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(text) });
      await q.waitForSelector('#ask-sheet button[type="submit"]', { timeout: 8000 });
      await Promise.all([q.waitForEvent('load', { timeout: 30000 }), q.click('#ask-sheet button[type="submit"]')]);
      await q.waitForTimeout(800);
      const there = await held(q);
      const level = await q.locator('.vault-lvl-label').first().innerText();
      await two.close();
      // And the first one resets
      await p.keyboard.press('Escape');
      await p.locator('#header-vault-btn').click();
      await p.locator('#profile-reboot-btn').click();
      await Promise.all([p.waitForEvent('load', { timeout: 30000 }), p.click('#reset-confirm-btn')]);
      await p.waitForTimeout(500);
      const after = await held(p);
      await one.close();
      expect(there.saves.includes('room twelve') && there.best === '7400' && /neon-knight/.test(there.stars), `the other browser holds ${JSON.stringify(there).slice(0, 300)}`);
      expect(/[2-9]/.test(level), `the other browser shows ${level}`);
      expect(!after.saves.includes('room twelve') && after.best === null && !after.stars, `after a reset there is still ${JSON.stringify(after).slice(0, 300)}`);
      expect(after.key === 'the-key-of-a-maker' && /neon-knight/.test(after.fav || ''), 'a reset threw away the key of a maker or the saved list');
      return `other browser: ${level}, reset clean`;
    });

    await step('Phone: profile, badges and a new rank', async () => {
      await m.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      await m.waitForFunction(() => typeof window.openProfileModal === 'function');
      await m.evaluate(() => window.openProfileModal());
      await m.waitForTimeout(500);
      await shot(m, 'phone-profile');
      const badges = await m.locator('#profile-modal .badge-card').count();
      expect(badges >= 10, `the profile lists ${badges} badges`);
      const wide = await m.evaluate(() => document.querySelector('.profile-modal-box').scrollWidth - document.querySelector('.profile-modal-box').clientWidth);
      expect(wide <= 1, `the profile window is ${wide}px too narrow for what it holds`);
      await m.keyboard.press('Escape');
      // A bronze medal hands over that game's hero, and wearing it shows in the top bar.
      const before = await m.evaluate(() => localStorage.getItem('nexora_highscore_neon-chess'));
      await m.waitForFunction(() => typeof window.openProfileModal === 'function');
      await m.evaluate(() => window.openProfileModal());
      await m.fill('#profile-modal-name', '  Zoë <b>Müller</b>  ');
      await m.press('#profile-modal-name', 'Enter');
      const called = await m.evaluate(() => JSON.parse(localStorage.getItem('nexora_user_profile')).username);
      expect(called === 'Zoë bMüller', `the new name was saved as "${called}"`);
      await m.keyboard.press('Escape');
      await m.evaluate(() => { localStorage.setItem('nexora_highscore_neon-chess', '900'); window.openProfileModal(); });
      await m.click('.avatar-card[data-locked="water-sort"]');
      expect(/1,500/.test(await m.locator('#avatar-note').innerText()), `a locked hero says "${await m.locator('#avatar-note').innerText()}"`);
      await m.click('.avatar-card[data-hero="neon-chess"]');
      await m.waitForTimeout(500);
      await shot(m, 'phone-avatars');
      expect(await m.locator('#header-face img[src="/avatars/neon-chess.webp"]').count() === 1, 'the chosen hero does not show in the top bar');
      await m.evaluate((was) => { if (was === null) localStorage.removeItem('nexora_highscore_neon-chess'); else localStorage.setItem('nexora_highscore_neon-chess', was); }, before);
      await m.keyboard.press('Escape');
      await m.waitForTimeout(400);
      // A player whose saved progress sits just under level 5, then one normal reward.
      await m.evaluate(() => {
        Object.keys(localStorage).filter(k => k.startsWith('nexora_progression_ledger')).forEach(k => localStorage.removeItem(k));
        localStorage.setItem('nexora_player_xp', '2360');
      });
      await m.reload({ waitUntil: 'networkidle' });
      await m.evaluate(() => window.addPlayerXp(50));
      const shown = await m.locator('#nexora-level-up-overlay').count();
      await m.waitForTimeout(900);
      await shot(m, 'phone-new-rank');
      expect(shown === 1, 'reaching level 5 did not show the new rank window');
      {
        const box = await m.locator('.level-up-card').boundingBox();
        const view = m.viewportSize();
        expect(box && box.x >= 0 && box.x + box.width <= view.width + 1 && box.y >= 0 && box.y + box.height <= view.height + 1, `the new rank window is off screen: ${JSON.stringify(box)}`);
        await m.click('#level-up-claim-btn');
      }
      return `badges=${badges} new rank shown=${shown}`;
    });
    // The rest of the pages a phone reaches: none may be wider than the screen.
    await step('Phone: my games, maker page, search, advertise and 404 fit the screen', async () => {
      await m.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
      const maker = await m.locator('a[href^="/u/"]').first().getAttribute('href').catch(() => null);
      const pages = [['/me', 'phone-mygames'], [maker || '/explore', 'phone-maker'], ['/search?q=dash', 'phone-search'], ['/best-ai-for-games', 'phone-ranking'], ['/night', 'phone-night'], ['/builds', 'phone-builds'], ['/advertise', 'phone-advertise'], ['/no-such-page', 'phone-404']];
      const notes = [];
      for (const [url, name] of pages) {
        await m.goto(`${ORIGIN}${url}`, { waitUntil: 'networkidle' });
        await m.waitForTimeout(700);
        await shot(m, name, { fullPage: true });
        const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow <= 1, `${url} is ${overflow}px wider than the phone`);
        notes.push(url);
      }
      return notes.join(', ');
    });

    // What a visitor on a slow phone sees before the app has started: with scripts off, that first
    // picture stays. It must be the page they asked for, never the home page.
    await step('First paint: a shared game, my games and the gallery never show the home page first', async () => {
      const still = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, javaScriptEnabled: false });
      const p = await still.newPage();
      const notes = [];
      try {
        for (const [url, name] of [[`/g/${games.nova}`, 'first-paint-game'], ['/me', 'first-paint-mygames'], ['/explore', 'first-paint-gallery'], [`/ja/g/${games.nova}`, 'first-paint-game-ja'],
          ['/game/neon-drift-3d', 'first-paint-touge'], ['/de/game/retro-blocks', 'first-paint-blocks']]) {
          const res = await p.goto(`${ORIGIN}${url}`, { waitUntil: 'load' });
          expect(res.status() === 200, `${url} answered ${res.status()}`);
          expect(new URL(p.url()).pathname === url, `${url} was sent on to ${p.url()}`);
          await shot(p, name);
          expect(await p.locator('#home-stage').count() === 0, `${url} shows the home page first`);
          const hints = await p.locator('link[rel="modulepreload"]').evaluateAll(els => els.map(e => e.getAttribute('href').split('/').pop().split('.')[0]));
          expect(!hints.includes('view-home'), `${url} asks for the home page's code: ${hints.join(', ')}`);
          if (url.includes('/game/')) expect(hints.includes('view-player'), `${url} does not ask early for the player: ${hints.join(', ')}`);
          if (url.includes('/g/')) {
            expect(hints.includes('CartridgePlay'), `${url} does not ask early for its own code: ${hints.join(', ')}`);
            expect(await p.locator('.shell-stage-name').innerText() !== '', 'the stage has no name on it');
          }
          notes.push(url);
        }
      } finally {
        await still.close();
      }
      return notes.join(', ');
    });

    // The two numbers a search engine and an impatient thumb judge a page by, on a slow phone line.
    if (ENGINE === 'chromium') await step('Slow phone: every page shows its main thing soon and nothing jumps about', async () => {
      const notes = [];
      const bad = [];
      for (const url of ['/', '/game/neon-drift-3d', `/g/${games.nova}`, '/explore', '/category/puzzle', '/de/', '/ar/']) {
        const slow = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
        const p = await slow.newPage();
        try {
          const cdp = await slow.newCDPSession(p);
          await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 });
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
          await p.addInitScript(() => {
            const nameOf = (el) => (el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/)[0]}` : ''}` : 'gone');
            window.__vitals = { lcp: 0, what: '', cls: 0, jumps: [] };
            new PerformanceObserver((list) => { for (const e of list.getEntries()) Object.assign(window.__vitals, { lcp: Math.round(e.startTime), what: nameOf(e.element) }); }).observe({ type: 'largest-contentful-paint', buffered: true });
            new PerformanceObserver((list) => {
              for (const e of list.getEntries()) {
                if (e.hadRecentInput) continue;
                window.__vitals.cls += e.value;
                if (e.value > 0.005) window.__vitals.jumps.push(`${e.value.toFixed(3)} at ${Math.round(e.startTime)} by ${[...new Set(e.sources.map((x) => nameOf(x.node)))].slice(0, 4).join(' ')}`);
              }
            }).observe({ type: 'layout-shift', buffered: true });
          });
          await p.goto(`${ORIGIN}${url}`, { waitUntil: 'load', timeout: 40000 });
          await p.waitForTimeout(3500);
          const v = await p.evaluate(() => window.__vitals);
          notes.push(`${url} ${v.lcp} ms (${v.what}), moved ${v.cls.toFixed(3)}`);
          if (v.cls > 0.1) bad.push(`${url} moved ${v.cls.toFixed(3)}: ${v.jumps.join('; ')}`);
          else if (v.jumps.length) notes.push(`[${v.jumps.join('; ')}]`);
        } finally {
          await slow.close();
        }
      }
      expect(!bad.length, `${bad.join(' | ')} || ${notes.join(', ')}`);
      return notes.join(', ');
    });

    // Links inside a language keep its prefix, so every such address has to answer a reload too.
    await step('Every page of a language can be reloaded and shared', async () => {
      const bad = [];
      const paths = ['/explore', '/jam', '/night', '/word', '/mini', '/builds', '/advertise', '/made-with/claude', '/me', '/create', '/search', '/favorites', '/privacy', '/game/neon-chess', '/category/puzzle', `/g/${games.nova}`];
      for (const lang of ['de', 'pt-br', 'ar', 'hi']) {
        const answers = await Promise.all(paths.map(async path => [path, await fetch(`${ORIGIN}/${lang}${path}`, { redirect: 'manual' })]));
        for (const [path, res] of answers) {
          const html = await res.text();
          if (res.status !== 200) bad.push(`/${lang}${path} answered ${res.status}`);
          else if (!html.includes(`<html lang="${lang}"`)) bad.push(`/${lang}${path} is not in its language`);
        }
      }
      // A wrong address says so in the same language, on static and on database-backed pages.
      for (const url of ['/de/no-such-page', '/ar/game/no-such-game', '/ja/g/nosuchgame']) {
        const res = await fetch(`${ORIGIN}${url}`);
        const html = await res.text();
        const lang = url.split('/')[1];
        if (res.status !== 404) bad.push(`${url} answered ${res.status}`);
        else if (!html.includes(`<html lang="${lang}"`)) bad.push(`${url} is not in its language`);
      }
      await m.goto(`${ORIGIN}/ar/no-such-page`, { waitUntil: 'networkidle' });
      await shot(m, 'phone-404-ar');
      expect(!bad.length, bad.join('; '));
      return `${paths.length} pages and the not-found page in 3 languages`;
    });

    // Picks are chosen on a phone, so the moderator's page has to work at phone size.
    await step('Phone: admin page and the To pick list fit the screen', async () => {
      await m.goto(`${ORIGIN}/admin`, { waitUntil: 'networkidle' });
      await m.waitForTimeout(600);
      const input = m.locator('input[type="password"], input[name*="token" i]').first();
      if (await input.count()) {
        await input.fill(ADMIN_TOKEN);
        await m.keyboard.press('Enter');
        await m.waitForTimeout(1200);
      }
      await m.locator('[data-queue="listed"]').click();
      await m.waitForSelector('.admin-pick-form, .admin-pick', { timeout: 8000 });
      await m.waitForTimeout(400);
      await shot(m, 'phone-admin-picks', { fullPage: true });
      const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow <= 1, `admin page is ${overflow}px wider than the phone`);
      const tabs = await m.evaluate(() => [...document.querySelectorAll('[data-queue]')].map(b => Math.round(b.getBoundingClientRect().height)));
      expect(Math.max(...tabs) <= 40, `admin queue tabs wrap onto two lines on a phone: ${tabs.join(', ')}px tall`);
      const form = await m.evaluate(() => {
        const f = document.querySelector('.admin-pick-form');
        if (!f) return null;
        const input = f.querySelector('input[name="note"]');
        const btn = f.querySelector('button');
        const r = input.getBoundingClientRect();
        return { inputWidth: Math.round(r.width), btnHeight: Math.round(btn.getBoundingClientRect().height) };
      });
      if (form) {
        expect(form.inputWidth >= 180, `the pick reason box is too narrow on a phone: ${form.inputWidth}px`);
        expect(form.btnHeight >= 36, `the Pick button is too small to tap: ${form.btnHeight}px`);
      }
      return form ? `reason box ${form.inputWidth}px, Pick button ${form.btnHeight}px tall` : 'every listed game is picked';
    });

    // A new release removes the code files of the old one. Whoever still has the old page open must
    // not end on an error card.
    await step('A tab left open over a release: the page whose code is gone opens anyway', async () => {
      const old = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
      try {
        const p = await old.newPage();
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        let gone = 0;
        await p.route('**/assets/Explore*.js', (r) => { gone += 1; return gone === 1 ? r.fulfill({ status: 404, body: 'not found' }) : r.continue(); });
        await p.locator('header a[href="/explore"]').first().click();
        // The home page has a heading too: wait until the code was asked for again and the gallery itself stands there
        const from = Date.now();
        const gallery = () => p.evaluate(() => Boolean(document.querySelector('#nexora-ugc-grid, .ugc-grid'))).catch(() => false);
        while (Date.now() - from < 25000 && !(gone >= 2 && await gallery())) await p.waitForTimeout(150);
        const took = ((Date.now() - from) / 1000).toFixed(1);
        expect(took < 6, `the gallery needs ${took} s to open, asked ${gone} times`);
        await p.waitForTimeout(400);
        const now = await p.evaluate(() => ({ path: window.location.pathname, title: document.querySelector('main h1, #app-viewport-mount h1')?.innerText || '', error: document.body.innerText.includes('Something went wrong') }));
        expect(gone >= 2 && now.path === '/explore' && now.title && !now.error, `asked ${gone} times, then: ${JSON.stringify(now)}`);
        return `the code was missing once, then "${now.title}" opened after ${took} s`;
      } finally {
        await old.close().catch(() => {});
      }
    });

    // The footer says NexoraPlay works offline: a phone that loses its connection still opens
    // home and a built-in game it played before. Its own context, so the offline requests do not
    // count as errors of the other steps.
    await step('Phone: offline, home and a game played before still open', async () => {
      const off = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const line = ENGINE === 'chromium' ? null : await cuttableLine();
      const HERE = line ? line.origin : ORIGIN;
      try {
        // The browser's own word for it, navigator.onLine, follows the cut as it does on a phone
        if (line) await off.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => localStorage.getItem('check-line-cut') !== '1' }); } catch { /* a frame without storage */ } });
        // The shelf was saved this week, so the weekly quiet saving stays out of what is counted here.
        await off.addInitScript(() => { try { localStorage.setItem('nexora_vault_synced_at', String(Date.now())); } catch { /* storage is closed */ } });
        const p = await off.newPage();
        const cut = async (on) => {
          if (!line) { await off.setOffline(on); return; }
          line.cut(on);
          await p.evaluate((gone) => { localStorage.setItem('check-line-cut', gone ? '1' : '0'); window.dispatchEvent(new Event(gone ? 'offline' : 'online')); }, on);
        };
        await p.goto(`${HERE}/`, { waitUntil: 'networkidle' });
        const ready = await p.evaluate(() => Promise.race([
          navigator.serviceWorker.ready.then(() => true),
          new Promise(res => setTimeout(() => res(false), 15000))
        ]));
        expect(ready, 'the offline worker never became ready');
        await p.goto(`${HERE}/game/neon-knight`, { waitUntil: 'networkidle' });
        await p.waitForTimeout(3000);
        await p.reload({ waitUntil: 'networkidle' });
        await p.waitForTimeout(8000);
        // A game that was never saved says so without internet, and opens by itself when the line is back.
        await cut(true);
        await p.goto(`${HERE}/game/retro-blocks`, { waitUntil: 'domcontentloaded' });
        await p.waitForSelector('#player-not-saved', { timeout: 6000 });
        await p.waitForTimeout(500);
        await shot(p, 'phone-offline-unsaved');
        await cut(false);
        await p.waitForSelector('#nexora-game-frame', { timeout: 10000 });
        // Save the rest by hand, then open one that was never played with the line cut.
        await p.goto(`${HERE}/`, { waitUntil: 'networkidle' });
        await p.click('#pill-filter-offline');
        await p.waitForTimeout(400);
        await shot(p, 'phone-offline-shelf');
        const before = await p.locator('#home-offline-text').innerText();
        expect(/^1 of 16/.test(before), `after one game played the shelf says "${before}"`);
        await p.click('#home-offline-save');
        await p.waitForFunction(() => /^All 16/.test(document.getElementById('home-offline-text')?.textContent || ''), null, { timeout: 60000 });
        await cut(true);
        await p.goto(`${HERE}/game/water-sort`, { waitUntil: 'domcontentloaded' });
        await p.waitForTimeout(3500);
        const unplayed = await builtInFrame(p, 'water-sort');
        const whole = unplayed ? await unplayed.evaluate(() => Boolean(window.NexoraScreens && window.NexoraSDK)).catch(() => false) : false;
        expect(whole, 'a saved game that was never opened is not whole offline');
        await p.goto(`${HERE}/mini/sudoku`, { waitUntil: 'domcontentloaded' });
        await p.frameLocator('#nexora-cartridge-frame').locator('#pad button').last().waitFor({ timeout: 10000 })
          .catch(async () => { 
            const kept = await p.evaluate(async () => Promise.all(['/starters/sudoku.txt', '/starters/words-en.json', '/starters/sudoku.webp'].map(async (f) => `${f.slice(10)} ${Boolean(await caches.match(f))}`)));
            const frame = await p.frameLocator('#nexora-cartridge-frame').locator('body').innerHTML({ timeout: 2000 }).catch((e) => e.message.split('\n')[0]);
            throw new Error(`a small game that was never opened does not open offline: ${kept.join(', ')}, saved ${await p.evaluate(() => localStorage.getItem('nexora_small_saved'))}, frame: ${frame.slice(0, 120)}`);
          });
        await shot(p, 'phone-offline-sudoku');
        await p.goto(`${HERE}/`, { waitUntil: 'domcontentloaded' });
        await p.waitForTimeout(1500);
        await shot(p, 'phone-offline-home');
        const home = await p.evaluate(() => ({ mount: Boolean(document.getElementById('app-viewport-mount')), text: document.body.innerText.slice(0, 160) }));
        expect(home.mount, `home did not open offline: ${home.text}`);
        await p.goto(`${HERE}/game/neon-knight`, { waitUntil: 'domcontentloaded' });
        await p.waitForTimeout(3500);
        await shot(p, 'phone-offline-game');
        const inGame = p.url();
        const workerCut = await p.evaluate(() => fetch(`/no-such-page-${Date.now()}`, { headers: { Accept: 'text/html' } }).then((r) => r.text()).then((t) => t.includes('offline-game'), () => true));
        expect(workerCut, 'the worker still has a line while the browser is offline');
        // Firefox also reports the worker's own failed look at the network here; what is on the page counts
        await p.goto(`${HERE}/ar/explore`, { waitUntil: 'domcontentloaded' }).catch((err) => { if (ENGINE !== 'firefox') throw err; });
        await p.waitForTimeout(ENGINE === 'firefox' ? 2500 : 700);
        await shot(p, 'phone-offline-ar');
        expect(await p.locator('html[lang="ar"] #offline-game').count() === 1, `a page never visited does not open the Arabic offline page: ${(await p.locator('body').innerText()).slice(0, 80)}`);
        await p.locator('#stage').dispatchEvent('pointerdown');
        await p.waitForTimeout(500);
        await p.evaluate(() => window.dispatchEvent(new Event('pointerup')));
        await p.waitForFunction(() => /\d/.test(document.getElementById('said').textContent), null, { timeout: 20000 });
        await shot(p, 'phone-offline-flight');
        await p.goto(inGame, { waitUntil: 'domcontentloaded' });
        await p.waitForTimeout(3500);
        const frame = p.frames().find(f => f.url().includes('/games/'));
        expect(Boolean(frame), 'the game frame did not load offline');
        const inside = await frame.evaluate(() => document.body ? document.body.children.length : 0).catch(() => 0);
        expect(inside > 0, 'the game frame is empty offline');
        return `home and game opened offline (${inside} elements in the game)`;
      } finally {
        await off.close().catch(() => {});
        line?.close();
      }
    });
    // Sizes between a phone and a computer, and a phone held sideways, have their own layouts.
    await step('Tablet, small phone and sideways phone: pages fit the screen', async () => {
      const sizes = [
        ['tablet', { width: 820, height: 1180 }, [['/', 'home'], ['/game/neon-knight', 'game'], ['/explore', 'explore']]],
        ['small-phone', { width: 360, height: 640 }, [['/', 'home'], ['/game/word-block', 'game']]],
        ['sideways-phone', { width: 844, height: 390 }, [['/', 'home'], ['/game/cyber-drifter-2099', 'game']]]
      ];
      const notes = [];
      for (const [name, viewport, pages] of sizes) {
        const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
        try {
          const p = await ctx.newPage();
          for (const [url, label] of pages) {
            await p.goto(`${ORIGIN}${url}`, { waitUntil: 'networkidle' });
            await p.waitForTimeout(1500);
            await shot(p, `${name}-${label}`);
            const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            expect(overflow <= 1, `${url} is ${overflow}px wider than a ${name}`);
            notes.push(`${name} ${url} ok`);
          }
        } finally {
          await ctx.close().catch(() => {});
        }
      }
      return notes.join(', ');
    });
    await step('Search: the list under the box and the quick search window', async () => {
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const box = page.locator('#global-search-input');
      await box.click();
      await box.pressSequentially('gr', { delay: 60 });
      await page.waitForTimeout(700);
      await shot(page, 'search-dropdown');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Control+k');
      await page.waitForTimeout(600);
      await shot(page, 'quick-search');
      // Enter that picks the characters of a Japanese word is not yet Enter for the search
      const here = page.url();
      await page.locator('#cp-search').evaluate((el) => {
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }));
      });
      await page.waitForTimeout(300);
      expect(page.url() === here && await page.locator('#cp-search').isVisible(), 'a half-written word started a game');
      await page.keyboard.press('Escape');
      return 'opened both';
    });
    // Arabic reads right to left: the pages must flip and still fit a phone.
    await step('Phone: Arabic, right to left (home, gallery, game page)', async () => {
      await m.evaluate(() => localStorage.setItem('nexora_locale', 'ar'));
      const pages = [['/', 'phone-rtl-home'], ['/explore', 'phone-rtl-explore'], [`/g/${games.nova}`, 'phone-rtl-game'], ['/game/neon-drift-3d', 'phone-rtl-builtin']];
      const notes = [];
      try {
        for (const [url, name] of pages) {
          await m.goto(`${ORIGIN}${url}`, { waitUntil: 'networkidle' });
          await m.waitForTimeout(900);
          await shot(m, name, { fullPage: true });
          const state = await m.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang, overflow: document.documentElement.scrollWidth - window.innerWidth }));
          expect(state.dir === 'rtl', `${url} is not right to left: dir=${state.dir} lang=${state.lang}`);
          expect(state.overflow <= 1, `${url} in Arabic is ${state.overflow}px wider than the screen`);
          if (url === '/') {
            const fade = await m.evaluate(() => {
              const el = document.querySelector('.category-chips');
              return el ? (getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage || '') : 'none';
            });
            expect(!/to right/.test(fade), `the chip row fades on the wrong edge in Arabic: ${fade}`);
          }
          if (url.startsWith('/game/')) {
            const chip = await textOf(m, '.player-title-row .player-category-chip');
            expect(!/racing/i.test(chip), `built-in game category is not translated: ${chip}`);
          }
          notes.push(`${url} ok`);
        }
      } finally {
        await m.evaluate(() => { try { localStorage.setItem('nexora_locale', 'en'); } catch (_) {} });
      }
      return notes.join(', ');
    });
    // The home banner is sharp on a fine-pixelled laptop, and phones do not pay for that size.
    await step('Home banner picks the picture that fits the screen', async () => {
      const seen = [];
      for (const [name, viewport, scale, big] of [['laptop', { width: 1440, height: 900 }, 2, true], ['plain', { width: 1280, height: 860 }, 1, false], ['phone', { width: 390, height: 844 }, 3, false]]) {
        const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, isMobile: name === 'phone', hasTouch: name === 'phone', serviceWorkers: 'block' });
        try {
          const p = await ctx.newPage();
          const asked = [];
          p.on('request', (r) => { if (r.url().includes('/hero/')) asked.push(r.url().split('/').pop()); });
          // Firefox can still be shrinking its window to the phone's size when the first page opens
          await p.waitForFunction((w) => innerWidth === w, viewport.width, { timeout: 5000 }).catch(() => {});
          await p.goto(`${ORIGIN}/`, { waitUntil: 'load' });
          await p.waitForFunction(() => { const i = document.querySelector('.home-stage-slide.is-active .home-stage-img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 10000 });
          await p.waitForTimeout(1800);
          expect(asked.length > 0 && asked.every(f => f.includes('-xl') === big), `${name} fetched ${asked.join(' ')}`);
          expect(new Set(asked.map(f => f.replace('-xl', ''))).size === asked.length, `${name} fetched one picture in two sizes: ${asked.join(' ')}`);
          if (big) await shot(p, 'home-sharp');
          seen.push(`${name} ${asked[0]}`);
        } finally { await ctx.close(); }
      }
      return seen.join(', ');
    });
    // Nobody walks a site the way its tests do. Six visitors press whatever they see, go back in the
    // middle of things, scroll, type and hit keys; the page must stay whole after every move.
    await step('Six restless visitors press whatever they see', async () => {
      const visit = async (seed, phone) => {
        let s = seed;
        const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
        const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 860 };
        const ctx = await browser.newContext({ viewport, serviceWorkers: 'block', ...(phone ? { isMobile: true, hasTouch: true } : {}) });
        const wrong = [], trail = [];
        const who = `visitor ${seed}${phone ? ' (phone)' : ''}`;
        try {
          const p = await ctx.newPage();
          ctx.on('page', (other) => { if (other !== p) other.close().catch(() => {}); });
          p.on('dialog', (d) => { wrong.push(`a grey browser box: ${d.message().slice(0, 80)}`); d.dismiss().catch(() => {}); });
          let flat = false; // this test browser has no 3D graphics, so a 3D game cannot start in it
          p.on('pageerror', (e) => { if (!/Service worker is disabled/i.test(e.message) && !(flat && /creating WebGL context/i.test(e.message))) wrong.push(String(e.message).slice(0, 200)); });
          await p.goto(`${ORIGIN}/`, { waitUntil: 'load' });
          flat = await p.evaluate(() => !document.createElement('canvas').getContext('webgl2'));
          const until = Date.now() + (ENGINE === 'chromium' ? 45000 : 28000);
          let moves = 0;
          while (Date.now() < until && !wrong.length) {
            const r = rnd();
            let what;
            if (r < 0.72) {
              const target = await p.evaluate((pick) => {
                const shows = (e) => {
                  const b = e.getBoundingClientRect();
                  if (b.width < 8 || b.height < 8 || b.bottom < 4 || b.top > innerHeight - 4 || b.right < 4 || b.left > innerWidth - 4) return null;
                  const x = Math.min(innerWidth - 3, Math.max(3, b.left + b.width / 2)), y = Math.min(innerHeight - 3, Math.max(3, b.top + b.height / 2));
                  const top = document.elementFromPoint(x, y);
                  return top && (top === e || e.contains(top)) ? { x, y, name: (e.getAttribute('aria-label') || e.innerText || e.id || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40) } : null;
                };
                const all = [...document.querySelectorAll('button:not([disabled]), a[href], summary, [role="button"], [role="tab"], select, input:not([type="file"]), textarea')]
                  .filter((e) => !(e.tagName === 'A' && (e.target === '_blank' || !e.href.startsWith(location.origin) || e.hasAttribute('download')))).map(shows).filter(Boolean);
                return all.length ? all[Math.floor(pick * all.length)] : null;
              }, rnd()).catch(() => null);
              if (target) {
                what = `press "${target.name}"`;
                await (phone ? p.touchscreen.tap(target.x, target.y) : p.mouse.click(target.x, target.y)).catch(() => {});
              } else what = 'nothing to press';
            } else if (r < 0.82) {
              what = 'scroll';
              await p.evaluate((d) => { (document.querySelector('.main-viewport') || document.scrollingElement).scrollBy(0, d); window.scrollBy(0, d); }, (rnd() - 0.35) * 900).catch(() => {});
            } else if (r < 0.89) {
              what = 'go back';
              if (await p.evaluate(() => history.length > 2).catch(() => false)) await p.goBack({ timeout: 4000, waitUntil: 'commit' }).catch(() => {});
              // Another site, or the news feed, which is a file for feed readers and not a page
              if (!p.url().startsWith(ORIGIN) || /\.xml$/.test(p.url())) await p.goto(`${ORIGIN}/`, { waitUntil: 'load' });
            } else {
              const key = ['Escape', 'Enter', 'Tab', '/', 'ArrowDown', 'k', 'Space', 'Backspace'][Math.floor(rnd() * 8)];
              what = `key ${key}`;
              await p.keyboard.press(key).catch(() => {});
            }
            trail.push(what);
            moves++;
            await p.waitForTimeout(60 + rnd() * 260);
            if (moves % 6 === 0) {
              await p.waitForTimeout(500);
              // The feed can open a moment after its press
              if (/\.xml$/.test(p.url())) await p.goto(`${ORIGIN}/`, { waitUntil: 'load' });
              const look = () => p.evaluate(() => {
                const mount = document.getElementById('app-viewport-mount');
                const open = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], dialog[open]')].some((d) => { const b = d.getBoundingClientRect(); return b.width > 40 && b.height > 40 && getComputedStyle(d).visibility !== 'hidden'; })
                  // the menu and other panels that carry no such mark: anything large that floats and takes presses
                  || [...document.querySelectorAll('body *')].some((d) => { const c = getComputedStyle(d); if (c.position !== 'fixed' || c.visibility === 'hidden' || c.pointerEvents === 'none' || Number(c.opacity) < 0.2 || d.closest('[inert]')) return false; const b = d.getBoundingClientRect(); return b.width > 200 && b.height > 200 && b.right > 40 && b.left < innerWidth - 40; });
                const words = (mount?.innerText || '').trim().length + (mount?.querySelector('iframe') ? 100 : 0);
                if (/Something went wrong on this page/.test(document.body.innerText)) return 'the error page';
                if (words < 40) return `an empty page (${words} letters)`;
                if (!open && mount?.closest('[inert]')) return 'a page that takes no press, with no window open';
                if (!open && document.body.classList.contains('modal-open')) return 'a page that thinks a window is open';
                if (document.documentElement.scrollWidth > innerWidth + 2) return `a page wider than the screen (${document.documentElement.scrollWidth})`;
                return '';
              }).catch(() => '');
              let state = await look();
              // A page on its way may be empty for a moment; one that stays so is broken
              for (let i = 0; i < 12 && state; i++) { await p.waitForTimeout(400); state = await look(); }
              if (state) wrong.push(state);
            }
          }
          if (wrong.length) await shot(p, `restless-${seed}`).catch(() => {});
          expect(!wrong.length, `${who} at ${new URL(p.url()).pathname}: ${wrong[0]}; the last moves: ${trail.slice(-9).join(', ')}`);
          return moves;
        } finally { await ctx.close(); }
      };
      const counts = [];
      const faults = [];
      for (const pair of [[11, 12], [23, 24], [35, 36]]) {
        for (const done of await Promise.allSettled([visit(pair[0], false), visit(pair[1], true)])) done.status === 'fulfilled' ? counts.push(done.value) : faults.push(done.reason.message);
      }
      expect(!faults.length, faults.join(' || '));
      return `${counts.join(' + ')} moves, nothing broke`;
    });
    // The picture players send to friends: cover art, their score and a dare, in their language.
    await step('Share card shows the game, the score and a dare', async () => {
      const seen = [];
      for (const [lang, game, score, viewport] of [['en', 'neon-knight', 8450, { width: 1280, height: 860 }], ['tr', 'neon-drift-3d', 1284500, { width: 390, height: 844 }],
        ['ar', 'quantum-pinball', 96300, { width: 1280, height: 860 }], ['hi', 'stickman-rope', 2140, { width: 390, height: 844 }], ['en', 'laser-path', 0, { width: 390, height: 844 }]]) {
        const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: viewport.width < 500, hasTouch: viewport.width < 500 });
        try {
          await ctx.addInitScript(([l, g, n]) => {
            try {
              localStorage.setItem('nexora_locale', l);
              if (n) localStorage.setItem(`nexora_highscore_${g}`, String(n));
            } catch (_) {}
          }, [lang, game, score]);
          const p = await ctx.newPage();
          await p.goto(`${ORIGIN}/game/${game}`, { waitUntil: 'load' });
          await p.waitForTimeout(3500);
          await p.evaluate(() => document.getElementById('ctrl-share-btn').click());
          await p.waitForSelector('#share-card-modal:not(.hidden) #share-canvas', { timeout: 8000 });
          await p.waitForTimeout(1500);
          await shot(p, `share-card-${lang}-${game}`);
          const card = await p.evaluate(() => {
            const c = document.getElementById('share-canvas');
            const px = c.getContext('2d').getImageData(c.width - 420, 40, 300, 200).data;
            const tones = new Set();
            for (let i = 0; i < px.length; i += 160) tones.add((px[i] >> 4) * 256 + (px[i + 1] >> 4) * 16 + (px[i + 2] >> 4));
            const r = c.getBoundingClientRect();
            return { size: `${c.width}x${c.height}`, tones: tones.size, shown: Math.round(r.width), inView: r.left >= 0 && r.right <= innerWidth + 1 };
          });
          expect(card.size === '1200x630', `share card is ${card.size}`);
          expect(lang === 'ar' || card.tones > 12, `no cover art on the ${game} card (${card.tones} tones)`);
          expect(card.inView, `the ${game} card runs off the screen`);
          seen.push(`${lang} ${game}: ${card.tones} tones, ${card.shown}px wide`);
        } finally {
          await ctx.close().catch(() => {});
        }
      }
      return seen.join('; ');
    });
    // German has the longest words and Japanese the widest letters: nothing may be cut or push the page wide.
    await step('Every page and window can be read: contrast, names, touch size, one main heading', async () => {
      const maker = await page.evaluate(async () => {
        const res = await fetch('/api/games?sort=new').then((r) => r.json()).catch(() => null);
        return res?.games?.[0]?.creatorId || '';
      }).catch(() => '');
      const found = await readableCheck(browser, ORIGIN, [
        ['/'], ['/explore'], ['/category/puzzle'], ['/jam'], ['/night'], ['/word'], ['/mini'], ['/builds'], ['/me'], ['/favorites'], ['/search?q=dash'], ['/game/neon-knight'], [`/g/${games.nova}`],
        ...(maker ? [[`/u/${maker}`]] : []), ['/advertise'], ['/about'], ['/privacy'], ['/made-with/claude'], ['/best-ai-for-games'], ['/no-such-page'],
        ['/mini/pairs'],
        [`/g/${games.nova}`, () => document.getElementById('cartridge-report-btn')?.click()],
        ['/mini/pairs', () => document.getElementById('cartridge-remix-btn')?.click()],
        ['/', () => window.openProfileModal()],
        ['/', () => (window.dailyQuestsModal ? window.dailyQuestsModal.open() : window.openDailyQuests?.())],
        ['/', () => window.openCartridgeStudio?.()],
        ['/', () => window.openCommandPalette?.()],
        ['/', () => document.getElementById('header-vault-btn')?.click()],
        ['/', () => document.querySelector('#home-today [data-crew-open]')?.click()],
        ['/', () => window.NexoraConsent?.openPreferences()]
      ], log);
      found.forEach((l) => log(`  read: ${l}`));
      expect(found.length === 0, `${found.length} things to fix (listed above): ${found.slice(0, 3).join(' | ')}`);
      return 'all pages, two themes, phone and desktop';
    });

    await step('Tab stays inside every open window, Escape closes it, and the focus goes back', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
      const wrong = [];
      let seen = 0;
      try {
        const p = await ctx.newPage();
        const windows = [
          ['profile', '/', '#header-vault-btn', () => window.openProfileModal()],
          ['quests', '/', '#header-quests-badge'],
          ['add a game', '/', '#header-byog-btn'],
          ['quick search', '/', '#home-cmd-palette-btn'],
          ['crew', '/', '#home-today [data-crew-open]'],
          ['privacy', '/', '[data-action="open-consent"]'],
          ['remix', '/mini/pairs', '#cartridge-remix-btn'],
          ['report', `/g/${games.nova}`, '#cartridge-report-btn'],
          ['share card', '/game/word-block', '#ctrl-share-btn'],
          ['phone code', '/game/word-block', '#ctrl-phone-btn']
        ];
        const inside = () => p.evaluate(() => {
          const open = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].filter((d) => d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden' && !d.classList.contains('hidden')).pop();
          if (!open) return 'no window';
          const at = document.activeElement;
          return open.contains(at) ? '' : `${at?.tagName}#${at?.id || at?.className}`;
        });
        for (const [name, where, button, call] of windows) {
          await p.goto(`${ORIGIN}${where}`, { waitUntil: 'networkidle' });
          const opener = p.locator(button).first();
          if (!(await opener.count())) { wrong.push(`${name}: no button to open it`); continue; }
          await opener.scrollIntoViewIfNeeded().catch(() => {});
          await opener.focus();
          if (call) await p.evaluate(call); else await p.keyboard.press('Enter');
          for (let i = 0; i < 30 && await inside() !== ''; i += 1) await p.waitForTimeout(150);
          const first = await inside();
          if (first) { wrong.push(`${name}: the keyboard is not in it (${first})`); continue; }
          seen += 1;
          for (const key of [...Array(30).fill('Tab'), ...Array(30).fill('Shift+Tab')]) {
            await p.keyboard.press(key);
            const out = await inside();
            if (out) { wrong.push(`${name}: ${key} leaves for ${out}`); break; }
          }
          await p.keyboard.press('Escape');
          await p.waitForTimeout(500);
          if (await inside() !== 'no window') { wrong.push(`${name}: Escape does not close it`); continue; }
          const back = await p.evaluate((sel) => Boolean(document.activeElement?.matches(sel)) || `${document.activeElement?.tagName}#${document.activeElement?.id}`, button);
          if (back !== true) wrong.push(`${name}: the focus goes to ${back}`);
        }
      } finally {
        await ctx.close().catch(() => {});
      }
      expect(!wrong.length, wrong.join(' | '));
      return `${seen} windows`;
    });

    // The free plan answers 100,000 questions a day, pictures of made games included. Pages, games and
    // everything else in files cost nothing.
    await step('What a visit asks of the server: few questions, and every cover is seen', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        let asked = [];
        let keeps = true;
        p.on('request', (r) => {
          const { pathname, search } = new URL(r.url());
          if (/^\/(?:api|g|u|c|made-with|jam|explore|best-ai-for-games|advertise)(?:\/|$)/.test(pathname)) asked.push(`${r.method()} ${pathname}${search.slice(0, 60)}`);
        });
        const visit = async (name, href, most) => {
          await p.goto('about:blank'); // a late question of the page before is not this page's
          asked = [];
          await p.goto(`${ORIGIN}${href}`, { waitUntil: 'networkidle' });
          await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          await p.waitForTimeout(1500);
          log(`  ${name}: ${asked.length} questions (${asked.join(', ')})`);
          const files = await p.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/payload')).map((e) => `${e.initiatorType} from ${Math.round(e.startTime)} to ${Math.round(e.responseEnd)} ms, ${e.transferSize} bytes`));
          if (files.length > 1) log(`  its file: ${files.join('; ')}`);
          // Without a store the same address counts once: a real Safari takes it from there
          const paid = keeps ? asked : [...new Set(asked)];
          expect(paid.length <= most, `${name} asks ${paid.length} times: ${paid.join(', ')}`);
          return `${name} ${asked.length}`;
        };
        const said = [await visit('home', '/', 5), await visit('gallery', '/explore', 6)];
        const covers = await p.locator('.ugc-cover-img').evaluateAll((all) => all.map((i) => i.naturalWidth));
        expect(covers.length && covers.every((w) => w > 0), `widths of the covers: ${covers.join(', ')}`);
        // Two or more at once come in one pack; the test gallery has a real picture for one game only
        const pack = await p.evaluate(async () => {
          const [, id, v] = /games\/([^/]+)\/cover\?v=(\d+)/.exec(document.querySelector('.ugc-cover-img').dataset.cover);
          const bytes = new Uint8Array(await (await fetch(`/api/games/covers?g=${id}.${v}`)).arrayBuffer());
          const picture = await createImageBitmap(new Blob([bytes.slice(15)]));
          return `${String.fromCharCode(...bytes.slice(0, 10)) === id} ${picture.width}`;
        });
        expect(pack === 'true 480', `the pack of covers: ${pack}`);
        // Safari's engine does not take a file that was asked for early from the page's own list, in any spelling.
        // The file may be kept for a year though, so the second look costs nothing where the browser has a store.
        // Has this one? The answer's date tells whether it was made just now.
        if (ENGINE === 'webkit') {
          // A file of the site, kept for a year like a game's: the store of games keeps its own old dates
          const file = await p.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/assets\/[^?]+\.js$/.test(n)));
          const ages = await p.evaluate(async (base) => {
            const out = {};
            const look = async (u) => { const a = await fetch(u); await a.arrayBuffer(); return Date.now() - Date.parse(a.headers.get('date')); };
            for (const way of ['twice', 'early']) {
              const u = `${base}?way=${way}`;
              if (way === 'twice') await look(u);
              else document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', href: u, crossOrigin: 'anonymous' }));
              await new Promise((done) => setTimeout(done, 3200));
              out[way] = await look(u);
            }
            return out;
          }, file);
          keeps = ages.twice > 2000;
          log(`  asked again after 3.2 s, a file is ${JSON.stringify(ages)} ms old: this browser ${keeps ? 'keeps files' : 'keeps nothing'}, a file asked for early ${ages.early > 2000 ? 'is used' : 'is fetched again'}`);
        }
        said.push(await visit('built-in game', '/game/word-block', 8), await visit('made game', `/g/${games.nova}`, 6));
        return `${said.join(', ')}; ${covers.length} covers`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    // Android hands what is shared to the installed app over as a form; only Chrome does that
    if (ENGINE === 'chromium') await step('The installed app: a game shared to it plays, and a shortcut works while it is open', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
      try {
        await ctx.addInitScript(() => {
          Object.defineProperty(window, 'launchQueue', { configurable: true, value: { setConsumer: (fn) => { window.__launched = fn; } } });
        });
        const p = await ctx.newPage();
        await p.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' });
        await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 20000 });
        const share = (what) => p.evaluate((given) => {
          const form = document.createElement('form');
          form.method = 'POST';
          form.action = '/share-game';
          form.enctype = 'multipart/form-data';
          const field = document.createElement('input');
          if (given.file) {
            const box = new DataTransfer();
            box.items.add(new File([given.file], 'moon hop.html', { type: 'text/html' }));
            field.type = 'file';
            field.name = 'files';
            field.files = box.files;
          } else {
            field.type = 'hidden';
            field.name = 'text';
            field.value = given.text;
          }
          form.append(field);
          document.body.append(form);
          form.submit();
        }, what);
        const game = (word) => `<!DOCTYPE html><html><body><h1 id="hi">${word}</h1><canvas></canvas><script>document.getElementById('hi').textContent += ' runs';</script></body></html>`;
        for (const [name, what] of [['file', { file: game('Moon') }], ['text', { text: `Here is your game:\n\`\`\`html\n${game('Sun')}\n\`\`\`\nHave fun!` }]]) {
          await share(what);
          await p.waitForURL(/\/cartridge\//, { timeout: 20000 }).catch(async () => { throw new Error(`the shared ${name} did not open: ${p.url()} "${(await p.locator('.byog-status-banner').textContent().catch(() => '')) || ''}"`); });
          await p.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
          await p.waitForTimeout(800);
          await shot(p, `shared-${name}`);
        }
        const title = await p.locator('.player-game-title').textContent();
        // Started again from its own icon the page stays; from a shortcut it goes there
        await p.waitForFunction(() => Boolean(window.__launched), null, { timeout: 10000 });
        await p.waitForTimeout(5200);
        const before = p.url();
        await p.evaluate(() => window.__launched({ targetURL: `${location.origin}/?source=pwa`, files: [] }));
        await p.waitForTimeout(600);
        expect(p.url() === before, 'the icon of the open app closed the game in it');
        await p.evaluate(() => window.__launched({ targetURL: `${location.origin}/?action=favorites`, files: [] }));
        await p.waitForURL((u) => !u.pathname.startsWith('/cartridge/'), { timeout: 10000 });
        return `a file and a chat answer; ${title.trim()}`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    // More visitors than the free plan serves in a day: Cloudflare then runs no Function and hands out files only
    await step('A day with too many visitors: the pages open and say so, our own games play on', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        const shell = await (await fetch(`${ORIGIN}/app-shell/`)).text();
        const missing = await (await fetch(`${ORIGIN}/404.html`)).text();
        await p.route((u) => /^\/(?:api|g|explore)(?:\/|$)/.test(u.pathname), (route) => route.fulfill(route.request().isNavigationRequest()
          ? { status: 200, contentType: 'text/html', body: shell } : { status: 404, contentType: 'text/html', body: missing }));
        for (const [name, href] of [['gallery', '/explore'], ['made-game', `/g/${games.nova}`]]) {
          await p.goto(`${ORIGIN}${href}`, { waitUntil: 'domcontentloaded' });
          await p.getByText('Too many visitors').first().waitFor({ timeout: ENGINE === 'webkit' ? 25000 : 10000 });
          expect(await p.locator('.more-to-play a[href^="/game/"], .related-scroller a[href^="/game/"]').count() >= 4, `${name}: no games of our own are offered`);
          expect(/back at \d{1,2}:\d\d/.test(await p.locator('main').innerText()), `${name}: it does not say when the server is back`);
          await shot(p, `busy-day-${name}`);
        }
        await p.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' });
        await p.waitForSelector('#home-game-grid a', { timeout: 8000 });
        await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'domcontentloaded' });
        await p.waitForFunction(() => document.getElementById('player-loading-overlay')?.classList.contains('hidden'), null, { timeout: 15000 });
        // Midnight: the server is back, and one press on the page is enough
        await p.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'domcontentloaded' });
        await p.waitForSelector('[data-try-again]', { timeout: 10000 });
        await p.unrouteAll?.({ behavior: 'ignoreErrors' });
        await p.click('[data-try-again]');
        await p.waitForSelector('#nexora-cartridge-frame', { timeout: 20000 });
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('What only shows when something breaks: a page, a list, a game, a made game; and the quiet pages', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        const breaks = async (name, href, when, how, sel) => {
          await p.route(when, how);
          await p.goto(`${ORIGIN}${href}`, { waitUntil: 'domcontentloaded' });
          await p.locator(sel).first().waitFor({ timeout: 30000 });
          await p.waitForTimeout(500);
          await shot(p, `broken-${name}`);
          await p.unrouteAll?.({ behavior: 'ignoreErrors' });
          const button = p.locator('[data-try-again]:visible').first();
          expect(await button.count(), `${name}: no button to try again`);
          return button;
        };
        // The page's own code breaks: a card, and one press brings the page
        const again = await breaks('page', '/about', (u) => /\/assets\/view-legal\.[^/]*\.js$/.test(u.pathname), (route) => route.fulfill({ contentType: 'text/javascript', headers: { 'cache-control': 'no-store' }, body: 'export const nothing = 0;' }), 'main [role="alert"]');
        expect((await p.locator('main').innerText()).includes('went wrong'), await p.locator('main').innerText());
        await again.click();
        // The reloaded page is empty until its script has run: the page itself is waited for, not a moment
        const says = () => p.locator('main').innerText({ timeout: 2000 }).catch(() => '');
        let back = '';
        for (let i = 0; i < 40; i++) {
          back = await says();
          if (back.trim() && !back.includes('went wrong')) break;
          await p.waitForTimeout(400);
        }
        expect(back.trim() && !back.includes('went wrong'), `the page does not come back: ${back.slice(0, 120)}`);
        await breaks('list', '/explore', (u) => u.pathname.startsWith('/api/'), (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }), '[data-try-again]');
        await breaks('made-game', `/g/${games.nova}`, (u) => u.pathname.startsWith('/api/'), (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }), '[data-try-again]');
        for (const page2 of ['about', 'contact', 'privacy', 'dmca']) {
          await p.goto(`${ORIGIN}/${page2}`, { waitUntil: 'networkidle' });
          await shot(p, `quiet-${page2}`);
        }
        await p.route((u) => u.pathname.startsWith('/games/active/word-block/'), (route) => route.abort());
        await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'domcontentloaded' });
        await p.waitForTimeout(14000);
        await shot(p, 'broken-game');
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    // An iPhone 6s or 7 stops at iOS 15, and many are still in use. No such browser runs here, so this
    // one is made to forget what it does not know: the page, our games and the made games' frame alike.
    await step('An iPhone that stopped at iOS 15 plays our games and published ones, and can publish', async () => {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, ...(ENGINE === 'firefox' ? {} : { isMobile: true }), serviceWorkers: 'block' });
      await ctx.addInitScript(() => {
        const forget = (owner, ...names) => names.forEach((n) => { try { delete owner[n]; } catch (_) {} });
        forget(window, 'CompressionStream', 'DecompressionStream', 'OffscreenCanvas', 'requestIdleCallback', 'cancelIdleCallback');
        for (const Kind of ['CanvasRenderingContext2D', 'Path2D']) forget(window[Kind].prototype, 'roundRect', 'createConicGradient');
        forget(Array.prototype, 'toSorted', 'toReversed', 'toSpliced', 'with');
        forget(Object, 'groupBy');
        forget(Promise, 'withResolvers');
        forget(HTMLFormElement.prototype, 'requestSubmit');
        forget(Document.prototype, 'startViewTransition');
        forget(Navigator.prototype, 'userActivation');
        forget(HTMLScriptElement, 'supports');
        // Only its answer about import maps matters: with this one the site must do without them
        HTMLScriptElement.supports = (kind) => kind === 'classic' || kind === 'module';
      });
      try {
        const p = await ctx.newPage();
        const wrong = [];
        // Safari words a request that the page walked away from this way; it is not a fault of the next game
        p.on('pageerror', (e) => { if (!/due to access control checks/.test(String(e))) wrong.push(String(e).slice(0, 160)); });
        for (const { id } of GAMES_DATABASE) {
          await p.goto(`${ORIGIN}/game/${id}`, { waitUntil: 'domcontentloaded' });
          await p.waitForFunction(() => document.getElementById('player-loading-overlay')?.classList.contains('hidden'), null, { timeout: 20000 });
          const frame = await builtInFrame(p, id);
          expect(await frame.evaluate(() => typeof CompressionStream) === 'undefined', 'the browser still knows what it should have forgotten');
          await frame.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^play$/i.test(b.textContent.trim()) && b.getClientRects().length)?.click());
          await p.waitForTimeout(1500);
          if (id === 'neon-knight') await shot(p, 'old-iphone-game');
          expect(!wrong.length, `${id}: ${wrong.join(' | ').slice(0, 400)}`);
        }
        await p.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
        await p.frameLocator('#nexora-cartridge-frame').locator('canvas').first().waitFor({ timeout: 12000 });
        await p.waitForTimeout(1500);
        await shot(p, 'old-iphone-published-game');
        const drawn = [];
        await uploadGame(p, 'lights-react.tsx');
        await p.frameLocator('#nexora-cartridge-frame').locator('button').first().waitFor({ timeout: 15000 });
        drawn.push('React');
        expect(await p.frameLocator('#nexora-cartridge-frame').locator('script[type="importmap"]').count() === 0, 'an import map was used');
        await shot(p, 'old-iphone-react-game');
        const id = await publish(p, { title: 'From an old phone', author: 'Playthrough', tool: 'claude', description: 'Sent without the packing of newer browsers.', listed: false });
        expect(id, 'nothing was published');
        if (ENGINE !== 'firefox') {
          await uploadGame(p, 'three-cube.html');
          await p.waitForTimeout(3500);
          const frames = await p.frameLocator('#nexora-cartridge-frame').locator('body').evaluate(() => Number(document.body.dataset.frames || 0));
          expect(frames > 2, `the 3D game drew ${frames} times: ${wrong.join(' | ').slice(0, 400)}`);
          drawn.push(`3D (${frames} pictures)`);
        }
        return `all 16, a published one, ${drawn.join(', ')}`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    // An evening of play: from game to game without ever loading the page again. What a game leaves
    // behind when it is closed adds up, and a phone with little memory then drops the whole tab.
    if (ENGINE === 'chromium') await step('Sixteen games one after another leave nothing behind', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
      try {
        ctx.uncounted = true; // counting which code ran keeps every page it saw in memory
        const p = await ctx.newPage();
        const cdp = await ctx.newCDPSession(p);
        await cdp.send('Performance.enable');
        const measure = async () => {
          for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(250); }
          const { metrics } = await cdp.send('Performance.getMetrics');
          const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
          return { mb: Math.round(m.JSHeapUsedSize / 1e5) / 10, documents: m.Documents, frames: m.Frames, nodes: m.Nodes, listeners: m.JSEventListeners };
        };
        const go = async (href) => {
          await p.evaluate((h) => { const a = Object.assign(document.createElement('a'), { href: h }); a.setAttribute('data-link', ''); document.body.append(a); a.click(); a.remove(); }, href);
        };
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        const ids = GAMES_DATABASE.map((g) => g.id);
        const round = async () => {
          for (const id of ids) {
            await go(`/game/${id}`);
            await p.waitForFunction((g) => location.pathname.endsWith(g) && document.getElementById('player-loading-overlay')?.classList.contains('hidden'), id, { timeout: 15000 }).catch(() => {});
            const frame = await builtInFrame(p, id);
            await frame?.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^play$/i.test(b.textContent.trim()) && b.getClientRects().length)?.click()).catch(() => {});
            await p.waitForTimeout(700);
          }
          await go('/');
          await p.waitForSelector('#home-game-grid', { timeout: 10000 });
          await p.waitForTimeout(1500);
          return measure();
        };
        const first = await round(); // everything the site itself keeps is loaded after this
        const second = await round();
        const say = (m) => `${m.mb} MB, ${m.documents} documents, ${m.frames} frames, ${m.nodes} nodes, ${m.listeners} listeners`;
        log(`  memory: after 16 games ${say(first)}; after 32 games ${say(second)}`);
        expect(second.mb < first.mb + 8 && second.documents <= first.documents + 2, `after 16 games ${say(first)}; after 32 games ${say(second)}`);
        return `after 16 games ${say(first)}; after 32 games ${say(second)}`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    // Many people set their phone to larger letters. At one and a half times the size nothing may be
    // cut off, lie on top of something else or push the page wide.
    // Every word on the page that is cut off without dots, and a page wider than its window.
    const cutWords = () => {
      const out = [];
      const wide = document.documentElement.scrollWidth - window.innerWidth;
      if (wide > 1) out.push(`the page is ${wide}px too wide`);
      const own = (n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      for (const el of document.querySelectorAll('body *')) {
        if (!own(el) || el.closest('[aria-hidden="true"], .sr-only, iframe, svg')) continue;
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        if (r.width < 2 || r.height < 2 || st.visibility === 'hidden' || Number(st.opacity) < 0.1) continue;
        const words = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
        const range = document.createRange();
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        for (let box = el; box && box !== document.body; box = box.parentElement) {
          const bs = getComputedStyle(box);
          if (/auto|scroll/.test(bs.overflowX) && box.scrollWidth > box.clientWidth + 1) break; // a row to swipe
          if (!/hidden|clip/.test(`${bs.overflowX} ${bs.overflowY}`)) continue;
          if (bs.textOverflow === 'ellipsis' || bs.webkitLineClamp !== 'none') break; // cut on purpose, with dots
          const b = box.getBoundingClientRect();
          if (/hidden|clip/.test(bs.overflowY) && t.bottom > b.bottom + 3 && t.top < b.bottom) { out.push(`"${words}" is cut at the bottom of .${String(box.className).split(' ')[0]}`); break; }
          if (/hidden|clip/.test(bs.overflowX) && t.right > b.right + 3 && t.left < b.right) { out.push(`"${words}" is cut at the side of .${String(box.className).split(' ')[0]}`); break; }
        }
      }
      // Nor may two pieces of writing on a tile lie on each other
      for (const tile of document.querySelectorAll('.game-card, .ugc-cover')) {
        const chips = [...tile.querySelectorAll('.card-badge, .card-info-title, .ugc-cover-row > span')].map((s) => [s.textContent.trim(), s.getBoundingClientRect()]).filter(([, r]) => r.width && r.height);
        chips.forEach(([a, r], i) => chips.slice(i + 1).forEach(([b, q]) => {
          if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(`"${a}" and "${b}" lie on each other`);
        }));
      }
      return [...new Set(out)];
    };

    await step('Large letters on a phone: nothing cut, nothing pushed out', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const cut = [];
      try {
        const p = await ctx.newPage();
        const places = [['home', '/'], ['game', '/game/word-block'], ['explore', '/explore'], ['mygames', '/me'], ['profile', '/', () => window.openProfileModal()], ['quests', '/', () => window.openDailyQuests?.()], ['menu', '/', () => document.getElementById('header-vault-btn')?.click()]];
        for (const [name, url, open] of places) {
          await p.goto(`${ORIGIN}${url}`, { waitUntil: 'networkidle' });
          await p.addStyleTag({ content: 'html { font-size: 150%; }' });
          if (open) await p.evaluate(open);
          await p.waitForTimeout(700);
          await shot(p, `large-letters-${name}`);
          for (const line of await p.evaluate(cutWords)) cut.push(`${name}: ${line}`);
        }
      } finally {
        await ctx.close().catch(() => {});
      }
      cut.forEach((l) => log(`  large: ${l}`));
      expect(cut.length === 0, `${cut.length} things to fix (listed above): ${cut.slice(0, 3).join(' | ')}`);
      return 'home, game, explore, my games, profile, quests and menu at 150%';
    });

    await step('Drop a game file on the home page, and on the Add a game window', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        const drop = (selector, title) => p.evaluate(([where, name]) => {
          const file = new File([`<!DOCTYPE html><html><head><title>${name}</title></head><body><canvas id="c" width="300" height="200"></canvas><script>let x=0;setInterval(()=>{x=(x+3)%300;const g=document.getElementById('c').getContext('2d');g.fillStyle='#123';g.fillRect(0,0,300,200);g.fillStyle='#fd4';g.fillRect(x,90,20,20)},30)<\/script></body></html>`], 'dropped.html', { type: 'text/html' });
          const data = new DataTransfer();
          data.items.add(file);
          const at = document.querySelector(where);
          for (const type of ['dragenter', 'dragover', 'drop']) at.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
        }, [selector, title]);
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await drop('#byog-hero-drop', 'Dropped at home');
        await p.waitForURL(/\/cartridge\//, { timeout: 15000 });
        await p.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await p.evaluate(() => window.openCartridgeStudio());
        await p.waitForSelector('#byog-dropzone', { timeout: 8000 });
        await drop('#byog-dropzone', 'Dropped in the window');
        await p.waitForFunction(() => /\/cartridge\//.test(location.pathname) || /Dropped in the window/.test(document.getElementById('cartridge-studio-modal')?.innerText || ''), null, { timeout: 15000 });
        return 'both take it';
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    if (ENGINE === 'chromium') await step('A minute of play counts: XP, the playtime quest and the game in the list of played ones', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'networkidle' });
        const frame = await builtInFrame(p, 'word-block');
        const held = () => p.evaluate(() => ({ minutes: Number(localStorage.getItem('nexora_total_playtime') || 0), xp: JSON.parse(localStorage.getItem('nexora_xp_ledger') || '{}').xp || 0, recent: localStorage.getItem('nexora_recent_games') || '' }));
        const before = await held();
        await frame.evaluate(() => window.NexoraSDK.gameplayStart());
        // One finger that moves and never lifts, as in a steering game
        for (let i = 0; i < 16; i += 1) {
          await frame.evaluate((x) => window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: 300, pointerType: 'touch', buttons: 1, bubbles: true })), 100 + i * 10);
          await p.waitForTimeout(4300);
        }
        const after = await held();
        expect(after.minutes === before.minutes + 1, `minutes went from ${before.minutes} to ${after.minutes}`);
        expect(/word-block/.test(after.recent), 'the game is not among the played ones');
        const quest = await p.evaluate(() => Object.keys(localStorage).filter((k) => /quest/.test(k)).map((k) => localStorage.getItem(k)).join(' '));
        const time = quest.match(/"id":"play_5_mins"[^}]*"progress":(\d+)/);
        expect(time && Number(time[1]) >= 1, 'the playtime quest did not move');
        return `${after.minutes} minute, quest at ${time[1]} of 5`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('A browser that may keep nothing: every page opens and a game plays', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
      const errors = [];
      try {
        await ctx.addInitScript(() => {
          for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } });
          Object.defineProperty(window, 'indexedDB', { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } });
        });
        const p = await ctx.newPage();
        // The test browser itself asks every frame for its service worker, and a sandboxed one says no;
        // and Safari's engine calls a page fetched ahead and left unread a matter of access
        p.on('pageerror', (e) => { if (!/Service worker is disabled because the context is sandboxed|due to access control checks/i.test(e.message)) errors.push(`${new URL(p.url()).pathname}: ${String(e.message).slice(0, 140)}`); });
        for (const where of ['/', '/explore', '/me', '/favorites', '/jam', '/category/puzzle', '/search?q=touge', '/privacy', `/g/${games.nova}`]) {
          await p.goto(`${ORIGIN}${where}`, { waitUntil: 'networkidle' });
          const words = (await textOf(p, '#app-viewport-mount')).length;
          if (words < 80) errors.push(`${where}: only ${words} letters on the page`);
        }
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await p.locator('#home-game-grid [data-fav-id]').first().click();
        await p.click('#header-quests-badge');
        await p.waitForSelector('#daily-quests-modal.show, #daily-quests-modal:not(.hidden)', { timeout: 5000 }).catch(() => errors.push('the quests do not open'));
        await p.keyboard.press('Escape');
        await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'networkidle' });
        const frame = await builtInFrame(p, 'word-block').catch((e) => { throw new Error([...errors, e.message].slice(0, 6).join(' | ')); });
        await frame.waitForFunction(() => window.NexoraSDK?._gameReadySent, null, { timeout: 15000 }).catch(() => errors.push('the game does not get ready'));
        await frame.evaluate(() => { window.NexoraSDK.gameplayStart(); window.NexoraSDK.gameOver({ score: 40 }); });
        await p.waitForTimeout(800);
        await p.click('#ctrl-like-btn');
        await shot(p, 'nothing-kept-game');
        await pasteGame(p, '<!DOCTYPE html><title>Short Life</title><canvas id="c"></canvas><script>document.title="ok"</script>').catch((e) => errors.push(`pasting a game: ${String(e.message).split('\n')[0].slice(0, 120)}`));
        await p.waitForTimeout(1200);
        await shot(p, 'nothing-kept-made');
        expect(!errors.length, [...new Set(errors)].slice(0, 6).join(' | '));
        return 'nine pages, a game and a pasted one';
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('The bar under a built-in game, pressed button by button', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        watchPage(p, 'bar', problems);
        await p.addInitScript(() => { try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { sessionStorage.setItem('copied', t); } } }); } catch (_) { /* a frame without storage */ } });
        await p.goto(`${ORIGIN}/game/neon-knight`, { waitUntil: 'networkidle' });
        const on = (id) => p.locator(`#${id}`).getAttribute('aria-pressed');
        const press = async (id, want) => {
          await p.click(`#${id}`);
          await p.waitForFunction(([i, w]) => document.getElementById(i)?.getAttribute('aria-pressed') === w, [id, want], { timeout: 5000 });
        };
        const width = () => p.evaluate(() => document.getElementById('player-viewport-frame').getBoundingClientRect().width);

        await press('ctrl-mute-btn', 'true');
        await p.reload({ waitUntil: 'networkidle' });
        expect(await on('ctrl-mute-btn') === 'true', 'a muted game is loud again after a reload');
        await press('ctrl-mute-btn', 'false');

        const narrow = await width();
        await press('ctrl-theater-btn', 'true');
        await p.waitForTimeout(500);
        const wide = await width();
        await shot(p, 'bar-theater');
        expect(wide > narrow, `theater mode is no wider: ${narrow} to ${wide}`);
        await press('ctrl-theater-btn', 'false');

        await press('ctrl-cinema-btn', 'true');
        await p.waitForTimeout(500);
        await shot(p, 'bar-lights-out');
        await p.mouse.click(12, 450);
        await p.waitForFunction(() => document.getElementById('ctrl-cinema-btn').getAttribute('aria-pressed') === 'false', null, { timeout: 5000 });

        await press('ctrl-favorite-btn', 'true');
        await press('ctrl-dislike-btn', 'true');
        await press('ctrl-like-btn', 'true');
        expect(await on('ctrl-dislike-btn') === 'false', 'a game is liked and disliked at once');

        await p.click('#ctrl-phone-btn');
        await p.waitForSelector('#phone-code-overlay svg', { timeout: 5000 });
        await p.click('[data-phone-copy]');
        await p.waitForFunction(() => /\/game\/neon-knight$/.test(sessionStorage.getItem('copied') || ''), null, { timeout: 5000 });
        await p.keyboard.press('Escape');
        await p.waitForSelector('#phone-code-overlay', { state: 'detached', timeout: 5000 });

        await p.click('#ctrl-reload-btn');
        await p.waitForFunction(() => document.querySelector('#player-viewport-frame iframe')?.contentWindow, null, { timeout: 15000 });
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        const saved = await p.evaluate(() => localStorage.getItem('nexora_favorites') || '');
        expect(/neon-knight/.test(saved), 'the star did not save the game');
        return `theater ${Math.round(narrow)} to ${Math.round(wide)} px, all buttons answer`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('The search box, the language list and the tag pages by keyboard', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        watchPage(p, 'keys', []);
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        const at = () => p.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
        const list = '#header-search-dropdown:not(.hidden)';
        await p.keyboard.press('/');
        expect(await at() === 'global-search-input', `the slash key leads to ${await at()}`);
        await p.keyboard.type('zzqqxx');
        await p.waitForSelector(`${list} .search-look-ai`, { timeout: 5000 });
        await shot(p, 'search-nothing');
        await p.fill('#global-search-input', 'o');
        await p.waitForSelector(`${list} .search-dropdown-item`, { timeout: 5000 });
        await p.keyboard.press('ArrowDown');
        await p.keyboard.press('ArrowDown');
        await p.keyboard.press('ArrowUp');
        const marked = await p.locator(`${list} .search-dropdown-item.selected`).evaluateAll((els) => els.map((e) => e.dataset.gameId));
        expect(marked.length === 1, `${marked.length} games are marked`);
        await shot(p, 'search-list');
        await p.keyboard.press('Escape');
        expect(await p.locator(list).count() === 0, 'Escape leaves the list open');
        await p.fill('#global-search-input', 'or');
        await p.waitForSelector(`${list} .search-dropdown-item`, { timeout: 5000 });
        await p.keyboard.press('ArrowDown');
        const first = await p.locator(`${list} .search-dropdown-item.selected`).getAttribute('data-game-id');
        await p.keyboard.press('Enter');
        await p.waitForFunction((id) => location.pathname === `/game/${id}`, first, { timeout: 8000 });

        // A tag is a page of its own, and one with no games says so
        await p.locator('.player-tags-list a.player-tag').first().click({ timeout: 8000 });
        await p.waitForSelector('.filter-pills .btn-filter.active', { timeout: ENGINE === 'webkit' ? 25000 : 8000 });
        const tag = await p.evaluate(() => `${location.pathname} ${document.querySelectorAll('.game-grid .game-card').length}`);
        expect(!/ 0$/.test(tag), `a tag page without games: ${tag}`);
        await shot(p, 'tag');
        await p.goto(`${ORIGIN}/tag/no-such-tag`, { waitUntil: 'networkidle' });
        await p.waitForSelector('.empty-state-panel, .not-found, h1', { timeout: 8000 });
        await shot(p, 'tag-none');

        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await p.click('#header-prefs-btn');
        const lang = p.locator('#header-lang-btn');
        await lang.focus();
        await p.keyboard.press('ArrowDown');
        await p.waitForSelector('#header-lang-dropdown:not(.hidden)', { timeout: 4000 });
        await p.keyboard.press('ArrowUp');
        await p.keyboard.press('Escape');
        expect(await at() === 'header-lang-btn', `Escape in the language list leads to ${await at()}`);
        await p.keyboard.press('Enter');
        const german = p.locator('#header-lang-dropdown .lang-dropdown-item[data-locale="de"]');
        for (let i = 0; i < 9 && !(await german.evaluate((e) => e === document.activeElement)); i++) await p.keyboard.press('ArrowDown');
        await p.keyboard.press('Enter');
        await p.waitForFunction(() => document.documentElement.lang === 'de' && location.pathname.startsWith('/de'), null, { timeout: 8000 });
        await p.waitForTimeout(600);
        const after = await at();
        expect(after !== 'BODY', 'choosing a language leaves the keyboard nowhere');
        return `${first}, ${tag.trim()}, then ${after}`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('A French and a Russian keyboard steer the games, and the caps on the page match', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block', locale: 'fr-FR' });
      try {
        // Nothing is known of the keyboard at first, so the language of the browser decides
        await ctx.addInitScript(() => { try { Object.defineProperty(navigator, 'keyboard', { configurable: true, value: undefined }); } catch (_) {} });
        const p = await ctx.newPage();
        watchPage(p, 'layout', []);
        await uploadGame(p, 'paddle-duel.html');
        await p.waitForTimeout(800);
        const made = await (await p.$('#nexora-cartridge-frame')).contentFrame();
        const heard = (code, key) => made.evaluate(([c, k]) => {
          document.body.dispatchEvent(new KeyboardEvent('keydown', { code: c, key: k, bubbles: true, cancelable: true }));
          // eslint-disable-next-line no-eval
          return (0, eval)('Object.keys(keys).filter((x) => keys[x]).join(" ")');
        }, [code, key]);
        const up = await heard('KeyW', 'z');
        const down = await heard('KeyS', 'ы');
        expect(/\bw\b/.test(up) && !/z/.test(up) && /\bs\b/.test(down), `the game heard "${up}", then "${down}"`);
        const madeCaps = await p.locator('.cartridge-keys').innerText();
        expect(/Z/.test(madeCaps) && !/W/.test(madeCaps), `the made game's page says ${madeCaps}`);
        await p.goto(`${ORIGIN}/fr/game/neon-knight`, { waitUntil: 'networkidle' });
        const caps = await p.locator('.controls-diagram-card .cyber-keycap:not([data-pad-key])').allInnerTexts();
        const src = await p.evaluate(() => document.getElementById('nexora-game-frame').src);
        expect(caps.includes('Q') && !caps.includes('A') && /[?&]kb=azerty/.test(src), `caps ${caps.join(' ')}, game opened with ${src.split('?')[1]}`);
        // A key that tells: this one is American after all
        await p.locator('h1').first().click();
        await p.keyboard.press('KeyW');
        await p.reload({ waitUntil: 'networkidle' });
        const after = await p.locator('.controls-diagram-card .cyber-keycap:not([data-pad-key])').allInnerTexts();
        expect(after.includes('A') && !after.includes('Q'), `after a W the caps still say ${after.join(' ')}`);
        return `heard ${down}; caps ${caps.slice(0, 6).join(' ')}, later ${after.slice(0, 6).join(' ')}`;
      } finally { await ctx.close(); }
    });

    await step('Two tabs: what is played in one shows in the other, and the level in the corner goes up at once', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block' });
      try {
        const home = await ctx.newPage();
        watchPage(home, 'tab one', []);
        await home.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        const level = (p) => p.locator('.vault-lvl-label').first().innerText();
        const recent = () => home.locator('#shelf-recent:not(.hidden) #shelf-recent-track').innerText().catch(() => '');
        const [was, before] = [await level(home), await recent()];
        const play = await ctx.newPage();
        watchPage(play, 'tab two', []);
        await play.goto(`${ORIGIN}/game/water-sort`, { waitUntil: 'networkidle' });
        await play.click('#ctrl-favorite-btn');
        const game = await builtInFrame(play, 'water-sort');
        await game.waitForFunction(() => window.NexoraSDK?._gameReadySent, null, { timeout: 15000 });
        await game.evaluate(() => { window.NexoraSDK.gameplayStart(); window.NexoraSDK.gameOver({ score: 4000 }); });
        await play.evaluate(() => localStorage.setItem('nexora_recent_games', '["water-sort"]')); // what 15 seconds of play write
        await play.waitForTimeout(1500);
        const [here, there] = [await level(play), await level(home)];
        const after = await recent();
        const kept = await home.locator('#shelf-favorites:not(.hidden) #shelf-fav-track').innerText().catch(() => '');
        const mark = await play.evaluate(() => JSON.parse(localStorage.getItem('nexora_progression_ledger') || '{}').xp);
        expect(!before && /Color Fluid Lab/i.test(after), `"Jump back in" says "${after}" after a game in another tab`);
        expect(/Color Fluid Lab/i.test(kept), `the saved shelf says "${kept}"`);
        expect(here === there, `level ${here} in the tab that played, ${there} in the other; ${mark} XP`);
        return `${was} to ${there} with ${mark} XP`;
      } finally { await ctx.close(); }
    });

    await step('An app left open over night wakes up with the new day: game, quests and streak', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        watchPage(p, 'overnight', []);
        await p.clock.install({ time: new Date('2026-12-24T20:00:00Z') });
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        const now = () => p.evaluate(() => ({
          game: document.getElementById('home-today').dataset.game,
          line: document.querySelector('#home-today .today-kicker').innerText,
          streak: JSON.parse(localStorage.getItem('nexora_progression_ledger') || '{}').streak || 1,
          quests: JSON.parse(localStorage.getItem('nexora_daily_quests') || '{}').date
        }));
        await p.evaluate(() => window.addPlayerXp(10)); // a day counts once something was played
        const evening = await now();
        await p.clock.setSystemTime(new Date('2026-12-25T06:00:00Z'));
        await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        await p.waitForTimeout(700);
        const morning = await now();
        await shot(p, 'overnight-home');
        expect(morning.game !== evening.game && morning.line !== evening.line, `the card stayed: ${JSON.stringify([evening, morning])}`);
        expect(morning.streak === evening.streak + 1, `the streak went from ${evening.streak} to ${morning.streak}`);
        expect(morning.quests === '2026-12-25', `the quests are from ${morning.quests}`);
        return `${evening.game} (${evening.line}) to ${morning.game} (${morning.line}), streak ${morning.streak}`;
      } finally { await ctx.close(); }
    });

    await step('Small laptop and large monitor: the game and its bar fill the first screen', async () => {
      const seen = [];
      // The light behind a page goes on to the edge of the screen and pushes nothing out
      const light = async (p, sel, width, name) => {
        const at = await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), document.documentElement.scrollWidth]; }, sel);
        expect(at[0] <= 0 && at[1] >= width - 20 && at[2] <= width, `${name}: the light goes from ${at[0]} to ${at[1]}, the page is ${at[2]} wide`);
      };
      for (const [name, width, height] of [['laptop', 1366, 625], ['full-hd', 1920, 950], ['large', 2560, 1300]]) {
        const ctx = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
        try {
          const p = await ctx.newPage();
          watchPage(p, name, []);
          await p.goto(`${ORIGIN}/game/neon-drift-3d`, { waitUntil: 'networkidle' });
          await p.waitForTimeout(600);
          const now = await p.evaluate(() => {
            const stage = document.getElementById('player-viewport-frame').getBoundingClientRect();
            const bar = document.querySelector('.control-bar').getBoundingClientRect();
            return { w: Math.round(stage.width), h: Math.round(stage.height), bar: Math.round(bar.bottom), wide: document.documentElement.scrollWidth };
          });
          await shot(p, `screen-${name}-game`);
          await light(p, '.player-ambient', width, `${name} game`);
          expect(now.bar <= height + 1 && now.wide <= width, `${name}: ${JSON.stringify(now)}`);
          for (const [what, where] of [['home', '/'], ['gallery', '/explore'], ['made', `/g/${games.nova}`]]) {
            await p.goto(`${ORIGIN}${where}`, { waitUntil: 'networkidle' });
            await p.waitForTimeout(400);
            if (what === 'made') {
              const bar = await p.evaluate(() => Math.round(document.querySelector('.control-bar').getBoundingClientRect().bottom));
              if (bar > height + 1) seen.push(`${name}: a made game's bar ends at ${bar}`);
            }
            await shot(p, `screen-${name}-${what}`);
            if (what === 'home') await light(p, '.home-stage-glow', width, `${name} home`);
          }
          seen.push(`${name} ${now.w}x${now.h}`);
        } finally { await ctx.close(); }
      }
      return seen.join(', ');
    });

    await step('"Increase contrast" on a phone: brighter words, lines around cards, solid bars', async () => {
      const look = async (contrast) => {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, serviceWorkers: 'block', contrast });
        try {
          const p = await ctx.newPage();
          await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
          if (contrast === 'more') {
            await shot(p, 'more-contrast-home');
            await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'networkidle' });
            await shot(p, 'more-contrast-game', { fullPage: true });
          }
          return await p.evaluate(() => {
            const of = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
            return { asked: matchMedia('(prefers-contrast: more)').matches, words: of('--text-dim'), edge: of('--border-subtle'), bar: of('--bg-glass') };
          });
        } finally { await ctx.close().catch(() => {}); }
      };
      const [plain, more] = [await look('no-preference'), await look('more')];
      if (!more.asked) return 'this test browser cannot ask for it';
      for (const what of ['words', 'edge', 'bar']) expect(plain[what] && plain[what] !== more[what], `${what} stay ${plain[what]}`);
      return `${more.words}, ${more.edge}`;
    });

    if (ENGINE !== 'webkit') await step('A Windows contrast theme: choices, bars and card edges are still seen, games keep their colors', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block', forcedColors: 'active', colorScheme: 'dark' });
      try {
        const p = await ctx.newPage();
        watchPage(p, 'contrast', []);
        const ground = (sel, n = 0) => p.locator(sel).nth(n).evaluate((el) => getComputedStyle(el).backgroundColor);
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        expect(await p.evaluate(() => matchMedia('(forced-colors: active)').matches), 'the test browser shows no contrast theme');
        const [on, off] = [await ground('.filter-pills .category-pill-tab.active'), await ground('.filter-pills .category-pill-tab:not(.active)')];
        expect(on !== off, `the chosen kind looks like the others: ${on}`);
        const edge = await p.locator('#home-game-grid .game-card').first().evaluate((el) => getComputedStyle(el).borderTopWidth);
        expect(parseFloat(edge) >= 1, 'a game card has no edge');
        await shot(p, 'contrast-home');
        await p.click('#header-quests-badge');
        await p.waitForTimeout(700);
        await shot(p, 'contrast-quests');
        await p.keyboard.press('Escape');
        await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'networkidle' });
        const game = await builtInFrame(p, 'word-block');
        const kept = await game.evaluate(() => getComputedStyle(document.documentElement).forcedColorAdjust);
        expect(kept === 'none', `the game gives up its colors (${kept})`);
        await shot(p, 'contrast-game');
        await p.goto(`${ORIGIN}/explore`, { waitUntil: 'networkidle' });
        await shot(p, 'contrast-gallery');
        return `on ${on}, off ${off}`;
      } finally { await ctx.close(); }
    });

    await step('A game page by keyboard: full screen, Shift keys, Tab past the game, the share card and the board', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block', acceptDownloads: true });
      try {
        const p = await ctx.newPage();
        watchPage(p, 'keys', []);
        await p.addInitScript(() => {
          navigator.canShare = () => true;
          navigator.share = async (what) => { window.__shared = { url: what.url || '', text: what.text || '', files: (what.files || []).map((f) => `${f.type} ${f.size}`) }; };
        });
        await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'networkidle' });
        const at = () => p.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
        // Tab goes into the game and out of it again, both ways
        await p.locator('#skip-canvas-btn').focus();
        await p.keyboard.press('Tab');
        expect(await at() === 'nexora-game-frame', `Tab from the skip button stands on ${await at()}`);
        await p.locator('#ctrl-mute-btn').focus();
        await p.keyboard.press('Shift+Tab');
        const back = await at();
        expect(/nexora-game-frame|ctrl-|skip-canvas/.test(back), `Shift+Tab from the bar stands on ${back}`);
        await p.locator('#skip-canvas-btn').focus();
        await p.keyboard.press('Enter');
        expect(await at() === 'ctrl-mute-btn', `the skip button leads to ${await at()}`);

        // The page's own keys, as "How to play" lists them
        await p.evaluate(() => document.activeElement.blur());
        for (const [key, id] of [['Shift+T', 'ctrl-theater-btn'], ['Shift+C', 'ctrl-cinema-btn'], ['Shift+M', 'ctrl-mute-btn']]) {
          for (const want of ['true', 'false']) {
            await p.evaluate(() => document.activeElement?.blur());
            await p.keyboard.press(key);
            await p.waitForFunction(([i, w]) => document.getElementById(i).getAttribute('aria-pressed') === w, [id, want], { timeout: 4000 }).catch(() => { throw new Error(`${key} does nothing the ${want === 'true' ? 'first' : 'second'} time`); });
          }
        }
        if (ENGINE === 'chromium') {
          await p.click('#ctrl-fs-btn');
          await p.waitForFunction(() => document.fullscreenElement?.id === 'player-viewport-frame' && document.getElementById('ctrl-fs-btn').getAttribute('aria-pressed') === 'true', null, { timeout: 5000 });
          await shot(p, 'full-screen');
          await p.evaluate(() => document.exitFullscreen());
          await p.waitForFunction(() => document.getElementById('ctrl-fs-btn').getAttribute('aria-pressed') === 'false', null, { timeout: 5000 });
        }

        await p.evaluate(() => document.activeElement?.blur());
        await p.keyboard.press('Shift+S');
        await p.waitForSelector('#btn-web-share', { state: 'visible', timeout: 6000 });
        await p.waitForTimeout(800);
        await p.click('#btn-web-share');
        await p.waitForFunction(() => window.__shared, null, { timeout: 6000 });
        const shared = await p.evaluate(() => window.__shared);
        expect(/\/game\/word-block/.test(shared.url + shared.text), `the shared link: ${JSON.stringify(shared)}`);
        expect(!/\b0\b/.test(shared.text), `it dares a friend to beat nothing: ${shared.text}`);
        if (!(await p.locator('#btn-download-png').isVisible())) { await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.press('Shift+S'); await p.waitForTimeout(800); }
        const [png] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }), p.click('#btn-download-png')]);
        expect(/\.png$/.test(png.suggestedFilename()), `the picture is called ${png.suggestedFilename()}`);
        await p.keyboard.press('Escape');

        // The board: arrow keys between its two sides, and a server that does not answer at first
        await p.route('**/api/leaderboard?*', (r) => r.fulfill({ status: 503, body: '{}' }));
        await comeTo(p.locator('.lb-tab[data-tab="global"]'));
        await p.locator('.lb-tab[aria-selected="true"]').focus();
        await p.keyboard.press('ArrowRight');
        await p.waitForTimeout(400);
        if (await p.locator('.lb-tab[data-tab="global"]').getAttribute('aria-selected') !== 'true') await p.keyboard.press('ArrowRight');
        await p.locator('.lb-scope-btn[aria-pressed="false"]').first().click(); // the first list came with the page
        await p.waitForSelector('.lb-error-state [data-action="retry-lb"]', { timeout: 8000 });
        await shot(p, 'board-down');
        await p.unroute('**/api/leaderboard?*');
        await p.click('[data-action="retry-lb"]');
        await p.waitForFunction(() => !document.querySelector('.lb-error-state') && document.querySelector('.leaderboard-container .lb-score, .lb-empty-title'), null, { timeout: 8000 });
        await p.click('.lb-scope-btn[data-scope="daily"]');
        await p.waitForFunction(() => document.querySelector('.lb-scope-btn[data-scope="daily"]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 5000 });

        await p.click('#ctrl-favorite-btn');
        await p.goto(`${ORIGIN}/favorites`, { waitUntil: 'networkidle' });
        await p.waitForSelector('.game-card', { timeout: 6000 });
        await p.locator('.quick-action-fav').first().click();
        await p.waitForFunction(() => !document.querySelector('.game-card.is-saved, .quick-action-fav.active'), null, { timeout: 5000 });
        await shot(p, 'saved-emptied');
        return `${png.suggestedFilename()}, shared ${shared.files.join(', ') || 'a link'}`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('The header menu by hand and by keyboard: theme, music, language', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        watchPage(p, 'header', problems);
        await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'networkidle' });
        await p.click('#header-prefs-btn');
        await p.click('.theme-dot[data-theme="sunlit"]');
        expect(await p.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'sunlit', 'the light theme does not come on');
        await p.keyboard.press('ArrowRight');
        expect(await p.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'oled', 'the arrow keys do not change the theme');
        await p.click('#header-synth-btn');
        expect(await p.locator('#header-synth-btn').getAttribute('aria-pressed') === 'true', 'the music does not start');
        await p.click('#header-synth-btn');
        expect(await p.locator('#header-synth-btn').getAttribute('aria-pressed') === 'false', 'the music does not stop');
        await shot(p, 'header-menu');
        await p.locator('#header-lang-btn').focus();
        await p.keyboard.press('Enter');
        await p.waitForSelector('#header-lang-dropdown:not(.hidden)', { timeout: 5000 });
        await p.keyboard.press('Escape');
        await p.waitForSelector('#header-lang-dropdown.hidden', { state: 'attached', timeout: 5000 });
        if (!(await p.locator('#header-prefs-popover').isVisible())) await p.click('#header-prefs-btn');
        await p.click('#header-lang-btn');
        await p.click('.lang-dropdown-item[data-locale="de"]');
        await p.waitForFunction(() => location.pathname === '/de/game/word-block' && document.documentElement.lang === 'de', null, { timeout: 10000 });
        await p.waitForTimeout(800);
        const shown = await p.evaluate(() => `${document.querySelector('.header-nav-pill')?.textContent.trim()} | ${document.getElementById('ctrl-share-btn')?.textContent.trim()} | ${document.title}`);
        await shot(p, 'header-german');
        expect(!/Share/.test(shown), `the page is still English: ${shown}`);
        await p.reload({ waitUntil: 'networkidle' });
        expect(await p.evaluate(() => document.documentElement.lang) === 'de', 'the language is forgotten after a reload');
        return shown;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('Saved games: keep a copy, share, remove, bring back', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', acceptDownloads: true });
      try {
        const p = await ctx.newPage();
        watchPage(p, 'vault', problems);
        await p.addInitScript(() => { try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { sessionStorage.setItem('copied', t); } } }); } catch (_) { /* a frame without storage */ } });
        const copied = () => p.evaluate(() => sessionStorage.getItem('copied') || '');
        const game = (name) => `<!DOCTYPE html><html><head><title>${name}</title></head><body><canvas id="c" width="300" height="200"></canvas><script>let x=0;setInterval(()=>{x=(x+3)%300;const g=document.getElementById('c').getContext('2d');g.fillStyle='#124';g.fillRect(0,0,300,200);g.fillStyle='#fd4';g.fillRect(x,90,20,20)},30)<\/script></body></html>`;
        await pasteGame(p, game('Vault One'));
        const manage = async () => {
          await p.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
          await p.click('#mygames-saved-manage');
          await p.waitForSelector('#byog-vault-list [data-action]', { timeout: 8000 });
        };
        const kept = () => p.locator('#byog-vault-list [data-action="delete"]').count();
        const down = async (press) => { const [file] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }), p.click(press)]); const at = path.join(outDir, `kept-${file.suggestedFilename()}`); await file.saveAs(at); return at; };
        await manage();
        expect(await kept() === 1, `${await kept()} saved games in the list`);
        await shot(p, 'saved-games-window');
        const one = await down('#byog-vault-list [data-action="export"]');
        const all = await down('#byog-export-vault-btn');
        await p.click('#byog-vault-list [data-action="share"]');
        await p.waitForFunction(() => /cart/.test(sessionStorage.getItem('copied') || '') || /\/c\//.test(sessionStorage.getItem('copied') || ''), null, { timeout: 10000 });
        const link = await copied();
        await p.click('#byog-copy-prompt-btn');
        await p.waitForFunction(() => (sessionStorage.getItem('copied') || '').length > 300, null, { timeout: 5000 });
        await p.click('#byog-vault-list [data-action="delete"]');
        await p.click('#ask-sheet .creator-danger-btn');
        await p.waitForFunction(() => !document.querySelector('#byog-vault-list [data-action="delete"]'), null, { timeout: 5000 });
        await p.setInputFiles('#byog-vault-file-input', all);
        await p.waitForFunction(() => document.querySelector('#byog-vault-list [data-action="delete"]'), null, { timeout: 8000 });
        await p.click('#byog-vault-list [data-action="delete"]');
        await p.click('#ask-sheet .creator-danger-btn');
        await p.waitForFunction(() => !document.querySelector('#byog-vault-list [data-action="delete"]'), null, { timeout: 5000 });
        await p.setInputFiles('#byog-file-input', one);
        await p.waitForURL(/\/cartridge\//, { timeout: 10000 });
        await p.waitForSelector('#nexora-cartridge-frame', { timeout: 10000 });
        await manage();
        await p.click('#byog-vault-list [data-action="play"]');
        await p.waitForURL(/\/cartridge\//, { timeout: 10000 });
        // The link opens the game for somebody who does not have it, who can keep it, save the file or report it
        const guest = await ctx.browser().newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', acceptDownloads: true });
        try {
          const q = await guest.newPage();
          await q.goto(link, { waitUntil: 'networkidle' });
          await q.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
          await shot(q, 'shared-draft');
          const [file] = await Promise.all([q.waitForEvent('download', { timeout: 10000 }), q.click('#cartridge-export-btn')]);
          expect(/\.html$/.test(file.suggestedFilename()), `the file is called ${file.suggestedFilename()}`);
          await q.click('#cartridge-save-btn');
          await q.waitForTimeout(1200);
          await q.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
          await q.waitForSelector('#mygames-saved:not(.hidden) .ugc-card', { timeout: 8000 });
        } finally {
          await guest.close().catch(() => {});
        }
        return link.replace(ORIGIN, '').slice(0, 24);
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('The creator key moves to another browser, and a dare on a made game is told', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
      try {
        await page.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
        const [file] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.click('#mygames-backup-btn')]);
        const at = path.join(outDir, 'creator-key.json');
        await file.saveAs(at);
        const p = await ctx.newPage();
        watchPage(p, 'key', problems);
        await p.addInitScript(() => { try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { sessionStorage.setItem('copied', t); } } }); } catch (_) { /* a frame without storage */ } });
        // First as a visitor who was dared
        await p.goto(`${ORIGIN}/g/${games.nova}?beat=3&by=Sam`, { waitUntil: 'networkidle' });
        expect(/Sam/.test(await textOf(p, '.creator-challenge-banner')), 'the dare does not say who sent it');
        await p.waitForSelector('#nexora-cartridge-frame', { timeout: 15000 });
        const frame = p.frames().find((f) => f !== p.mainFrame() && f.parentFrame() === p.mainFrame());
        await frame.evaluate(() => window.NexoraCartridge.reportScore(40));
        await p.waitForFunction(() => !document.getElementById('creator-challenge-btn')?.disabled, null, { timeout: 8000 });
        await shot(p, 'dare-on-made-game');
        await p.click('#creator-challenge-btn');
        await p.waitForFunction(() => /beat=40/.test(sessionStorage.getItem('copied') || ''), null, { timeout: 5000 });
        // Then as the maker, on a browser that has never seen the games
        await p.goto(`${ORIGIN}/me`, { waitUntil: 'networkidle' });
        await p.setInputFiles('#mygames-restore-input', at);
        await p.waitForFunction(() => /Nova Dash/.test(document.querySelector('#mygames-results')?.innerText || ''), null, { timeout: 12000 });
        await shot(p, 'key-restored');
        return 'the games are there';
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('Home banner, gallery chips, command window and share buttons by hand', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
      try {
        const p = await ctx.newPage();
        watchPage(p, 'hands', problems);
        await p.addInitScript(() => { try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { sessionStorage.setItem('copied', t); } } }); } catch (_) { /* a frame without storage */ } });
        const active = () => p.locator('.home-stage-slide.is-active').getAttribute('data-index');
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await p.click('#home-stage-pause');
        expect(await p.locator('#home-stage-pause').getAttribute('aria-pressed') === 'true', 'the banner does not pause');
        const before = await active();
        await p.locator('.home-stage-pick').first().focus();
        await p.keyboard.press('ArrowRight');
        await p.waitForTimeout(400);
        expect(await active() !== before, 'the arrow keys do not move the banner');
        await p.evaluate(() => {
          const slide = document.querySelector('.home-stage-frame');
          if (typeof TouchEvent !== 'function') return;
          const at = (x) => { try { return new Touch({ identifier: 1, target: slide, clientX: x, clientY: 200 }); } catch (_) { return null; } };
          const [from, to] = [at(600), at(300)];
          if (!from) return;
          slide.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [from], changedTouches: [from] }));
          slide.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [to] }));
        });
        await p.waitForTimeout(400);
        // A star on a card brings the shelf of saved games
        await p.locator('#home-game-grid [data-fav-id]').first().click();
        await p.waitForSelector('#shelf-favorites:not(.hidden)', { timeout: 5000 });

        await p.evaluate(() => window.openCommandPalette());
        await p.waitForSelector('#cp-search', { timeout: 5000 });
        await p.click('.cp-cat-btn[data-cat="racing"]');
        await p.waitForTimeout(300);
        await p.focus('.cp-cat-btn[data-cat="racing"]');
        await p.keyboard.press('ArrowRight');
        await p.waitForTimeout(300);
        expect(await p.locator('.cp-cat-btn[data-cat="puzzle"]').getAttribute('aria-selected') === 'true', 'the arrow keys do not move between kinds');
        await shot(p, 'command-window');
        await p.focus('#cp-search');
        await p.keyboard.press('ArrowDown');
        await p.keyboard.press('Enter');
        await p.waitForURL(/\/game\//, { timeout: 8000 });

        await p.goto(`${ORIGIN}/explore`, { waitUntil: 'networkidle' });
        await p.click('[data-sort="new"]');
        await p.waitForFunction(() => document.querySelectorAll('#explore-results .ugc-card:not(.ugc-card--skeleton)').length > 1, null, { timeout: 8000 });
        await p.click('.creator-filter-chip[data-tool="gemini"]');
        await p.waitForFunction(() => /Gemini/.test(document.getElementById('explore-heading').textContent), null, { timeout: 8000 });

        await p.locator('[data-action="open-consent"]').first().click();
        await p.waitForSelector('#nexora-consent-modal', { timeout: 5000 });
        // Nothing to choose today, so no switch pretends otherwise; with a collector set there is one
        const switches = await p.locator('#nexora-consent-modal .consent-switch').count();
        expect(switches === 0, `${switches} switches that switch nothing`);
        await shot(p, 'privacy-choices');
        await p.click('#modal-btn-done');
        await p.waitForFunction(() => !document.getElementById('nexora-consent-modal'), null, { timeout: 5000 });
        await p.evaluate(() => { window.__NEXORA_TELEMETRY_URL__ = `${location.origin}/api/none`; });
        await p.locator('[data-action="open-consent"]').first().click();
        await p.locator('#nexora-consent-modal .consent-switch').first().click();
        await p.click('#modal-btn-save');
        await p.waitForFunction(() => !document.getElementById('nexora-consent-modal') && JSON.parse(localStorage.getItem('nexora_consent_v1') || '{}').analytics === true, null, { timeout: 5000 });

        await p.goto(`${ORIGIN}/best-ai-for-games`, { waitUntil: 'networkidle' });
        await p.click('#ranking-share');
        await p.waitForFunction(() => /best-ai-for-games/.test(sessionStorage.getItem('copied') || ''), null, { timeout: 5000 });
        await p.goto(`${ORIGIN}/game/word-block`, { waitUntil: 'domcontentloaded' });
        await p.goto(`${ORIGIN}/contact`, { waitUntil: 'networkidle' });
        expect(/Write to us/.test(await textOf(p, 'main, #app')), 'the contact page is empty');
        await p.goto(`${ORIGIN}/privacy`, { waitUntil: 'networkidle' });
        await p.click('#legal-gdpr-delete-btn');
        await p.waitForFunction(() => document.getElementById('legal-gdpr-status')?.textContent.trim(), null, { timeout: 8000 });
        return (await textOf(p, '#legal-gdpr-status')).slice(0, 80);
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('Playing a friend on another device: a link, eight games live, a pause, a rematch, and one who leaves', async () => {
      const open = async (phone) => {
        const ctx = await browser.newContext(phone
          ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: ENGINE !== 'firefox', hasTouch: true, serviceWorkers: 'block' }
          : { viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
        const p = await ctx.newPage();
        p.on('pageerror', (err) => log(`   live ${phone ? 'guest' : 'host'}: ${err.message}`));
        return { ctx, p };
      };
      const ann = await open(false), ben = await open(true);
      const inGame = async (p, id, wanted, arg) => {
        const until = Date.now() + 40_000;
        let last = '';
        while (Date.now() < until) {
          const frame = await builtInFrame(p, id).catch(() => null);
          const ok = frame && await frame.evaluate(wanted, arg).catch((err) => { last = err.message; return false; });
          if (ok) return frame;
          await p.waitForTimeout(150);
        }
        throw new Error(`${id}: ${String(wanted).slice(0, 90)} never came true ${last.slice(0, 120)}`);
      };
      const invite = async (game) => {
        await ann.p.goto(`${ORIGIN}/game/${game}?online=1`, { waitUntil: 'networkidle' });
        await ann.p.fill('#live-name', 'Ann');
        await ann.p.click('#live-sheet button[type="submit"]');
        const url = await ann.p.locator('.live-link input').inputValue({ timeout: 10_000 });
        if (game === 'retro-blocks') await shot(ann.p, 'live-invite');
        await ben.p.goto(url, { waitUntil: 'networkidle' });
        await ben.p.fill('#live-name', 'Ben');
        if (game === 'retro-blocks') await shot(ben.p, 'live-invited-phone');
        await ben.p.click('#live-sheet button[type="submit"]');
        await Promise.all([ann, ben].map(({ p }) => p.waitForSelector('.live-strip', { state: 'attached', timeout: 45_000 }).catch(async () => { throw new Error(`${game}: no line. ${await p.locator('#live-sheet').innerText().catch(() => '')}`.replace(/\s+/g, ' ')); })));
        return url;
      };
      try {
        await ann.p.goto(`${ORIGIN}/game/retro-blocks`, { waitUntil: 'networkidle' });
        if (!await ann.p.evaluate(() => typeof RTCPeerConnection === 'function')) {
          expect(await ann.p.locator('#ctrl-live-btn').count() === 0, 'a browser that cannot connect two devices offers it all the same');
          return 'this browser engine cannot connect two devices, and the page does not offer it';
        }
        expect(await ann.p.locator('#ctrl-live-btn').isVisible(), 'no button for playing a friend online');
        const url = await invite('retro-blocks');
        const racing = () => gameState === 'PLAYING' && duel && duel.wait <= 0;
        const a = await inGame(ann.p, 'retro-blocks', racing), b = await inGame(ben.p, 'retro-blocks', racing);
        expect(await a.evaluate(() => WHO.join()) === 'Ann,Ben' && await b.evaluate(() => WHO.join()) === 'Ben,Ann', 'each is not on the left on their own device');
        // Ann drops three pieces: Ben's phone shows the same well
        for (let i = 0; i < 3; i++) { await a.evaluate(() => atSeat(0, () => duelAct('drop', true))); await ann.p.waitForTimeout(350); }
        const annsWell = await a.evaluate(() => grid.map((r) => r.join('')).join(''));
        await inGame(ben.p, 'retro-blocks', (well) => duel.other.grid.map((r) => r.join('')).join('') === well, annsWell);
        await ann.p.click('[data-cheer="1"]');
        await ben.p.waitForSelector('.live-cheer.is-theirs', { timeout: 5000 });
        await ann.p.waitForTimeout(350);
        await shot(ann.p, 'live-blocks');
        await shot(ben.p, 'live-blocks-phone');
        await b.evaluate(() => openPause(false));
        await inGame(ann.p, 'retro-blocks', () => NexoraSDK.live.held);
        await shot(ann.p, 'live-held');
        await b.evaluate(() => closePause());
        await inGame(ann.p, 'retro-blocks', () => !NexoraSDK.live.held);
        // Ben tops out, and both want another round
        await b.evaluate(() => atSeat(0, triggerGameOver));
        await inGame(ann.p, 'retro-blocks', () => gameState === 'GAMEOVER' && endShown && duelWins[0] === 1);
        await inGame(ben.p, 'retro-blocks', () => gameState === 'GAMEOVER' && endShown && duelWins[1] === 1);
        await shot(ann.p, 'live-won');
        await a.evaluate(() => askAgain());
        await inGame(ben.p, 'retro-blocks', () => Boolean(NexoraSDK.live._theirs));
        await ben.p.waitForTimeout(300);
        await shot(ben.p, 'live-rematch-phone');
        await b.evaluate(() => askAgain());
        await Promise.all([ann, ben].map(({ p }) => inGame(p, 'retro-blocks', racing)));
        // Ben's page is gone: Ann is told, and lets him in again through the same link
        await ben.p.goto('about:blank');
        await ann.p.waitForSelector('.live-cover', { timeout: 15_000 });
        await ann.p.waitForTimeout(400);
        await shot(ann.p, 'live-left');
        await ben.p.goto(url, { waitUntil: 'networkidle' });
        await ben.p.click('#live-sheet button[type="submit"]');
        await Promise.all([ann, ben].map(({ p }) => inGame(p, 'retro-blocks', racing)));

        // The other two, just far enough to see the friend move
        await invite('stickman-rope');
        const run = () => document.body.classList.contains('duel') && !NexoraSDK.live.asked;
        await inGame(ann.p, 'stickman-rope', run);
        const wire = await inGame(ben.p, 'stickman-rope', run);
        await wire.evaluate(() => NexoraSDK.live.onMessage((m) => { if (m.t === 'p') window.__annAt = m.x; }));
        await inGame(ben.p, 'stickman-rope', () => window.__annAt > 300);
        await shot(ann.p, 'live-rope');
        await shot(ben.p, 'live-rope-phone');
        await invite('neon-chess');
        const board = () => gameState === 'PLAYING' && linkMode;
        const whites = await inGame(ann.p, 'neon-chess', board), blacks = await inGame(ben.p, 'neon-chess', board);
        expect(await whites.evaluate(() => mySide === WHITE) && await blacks.evaluate(() => mySide === BLACK), 'both have the same pieces');
        const move = (from, to) => { const m = getLegalMovesForPosition(board, currentTurn, castlingRights, enPassantSquare).find((x) => x.from === from && x.to === to); executePlayerMove(m); };
        await whites.evaluate(`(${move})(52, 36)`);
        await inGame(ben.p, 'neon-chess', () => currentTurn === mySide && moveHistory.length === 1);
        await blacks.evaluate(`(${move})(12, 28)`);
        await inGame(ann.p, 'neon-chess', () => currentTurn === mySide && moveHistory.length === 2);
        await ann.p.waitForTimeout(1300);
        await shot(ann.p, 'live-chess');
        await shot(ben.p, 'live-chess-phone');
        expect(await whites.evaluate(() => liveClock[0] < 600), 'the clock does not run');
        await blacks.evaluate(() => { document.getElementById('menuBtn').click(); document.getElementById('restartBtn').click(); });
        await inGame(ann.p, 'neon-chess', () => gameState === 'GAMEOVER' && isResultOpen() && liveWins[0] === 1);
        await shot(ann.p, 'live-chess-won');
        await invite('synthwave-tennis');
        const court = () => gameState === 'PLAYING' && roundState === 'LIVE';
        const near = await inGame(ann.p, 'synthwave-tennis', court), far = await inGame(ben.p, 'synthwave-tennis', court);
        // Both run to every ball: a rally goes back and forth over the line
        const run2 = () => { setInterval(() => { if (window.__tired) player1.x = ball.x > 0 ? -430 : 430; else if (ball.vz < 0) player1.x = Math.max(-430, Math.min(430, ball.x + ball.vx * Math.max(0, (ball.z - player1.z) / Math.abs(ball.vz)))); }, 16); };
        await near.evaluate(run2); await far.evaluate(run2);
        await inGame(ann.p, 'synthwave-tennis', () => rallyCount >= 4);
        await inGame(ben.p, 'synthwave-tennis', () => rallyCount >= 4);
        await shot(ann.p, 'live-tennis');
        await shot(ben.p, 'live-tennis-phone');
        await far.evaluate(() => { p1Score = 6; p2Score = 5; });
        await near.evaluate(() => { p1Score = 5; p2Score = 6; window.__tired = true; });
        await inGame(ann.p, 'synthwave-tennis', () => gameState === 'GAMEOVER' && p2Score === 7);
        await inGame(ben.p, 'synthwave-tennis', () => gameState === 'GAMEOVER' && p1Score === 7);
        // One sea on two devices: the same swarm, two subs, one clock
        await invite('grid-overload');
        const diving = () => document.body.classList.contains('crew') && /^\d+:(0[4-9]|[1-5]\d)$/.test(document.getElementById('time-val').textContent);
        await ann.p.locator('iframe').first().focus().catch(() => {});
        const sea = await inGame(ann.p, 'grid-overload', diving), seaToo = await inGame(ben.p, 'grid-overload', diving);
        await shot(ann.p, 'live-swarm');
        await shot(ben.p, 'live-swarm-phone');
        const clock = () => { const [m, s] = document.getElementById('time-val').textContent.split(':').map(Number); return m * 60 + s; };
        expect(Math.abs(await sea.evaluate(clock) - await seaToo.evaluate(clock)) <= 2, 'the two dives do not share one clock');
        await seaToo.evaluate(() => document.getElementById('pause-btn').click());
        await inGame(ann.p, 'grid-overload', () => NexoraSDK.live.held);
        await seaToo.evaluate(() => document.getElementById('pause-resume').click());
        await inGame(ann.p, 'grid-overload', () => !NexoraSDK.live.held);
        // The mountain: the same traffic on both, one friend a little ahead
        await invite('neon-drift-3d');
        const pass = () => gamePhase === 'play' && liveCount <= 0 && raceElapsedSec > 3 && liveFar;
        const lane = await inGame(ann.p, 'neon-drift-3d', pass), laneToo = await inGame(ben.p, 'neon-drift-3d', pass);
        await shot(ann.p, 'live-touge');
        await shot(ben.p, 'live-touge-phone');
        const cars = () => trafficCars.filter((c) => !c.rival).slice(0, 12).map((c) => Math.round(c.baseSpeed * 100));
        expect(JSON.stringify(await lane.evaluate(cars)) === JSON.stringify(await laneToo.evaluate(cars)), 'the two roads hold different traffic');
        await laneToo.evaluate(() => { position = (NUM_SEGMENTS - 60) * SEGMENT_LENGTH; stagesCleared = STAGES - 1; });
        await inGame(ann.p, 'neon-drift-3d', () => gamePhase === 'over' && liveWins[1] === 1);
        await inGame(ben.p, 'neon-drift-3d', () => gamePhase === 'over' && liveWins[0] === 1 && NexoraScreens.isOpen());
        await shot(ben.p, 'live-touge-won');
        // A word duel: the same letters, and a long word throws stones onto the other board
        await invite('word-block');
        const letters = () => gameState === 'PLAYING' && duel.on && boardSettled();
        const desk = await inGame(ann.p, 'word-block', letters), deskToo = await inGame(ben.p, 'word-block', letters);
        const tiles = () => grid.map((row) => row.map((t) => t.char).join('')).join('/');
        expect(await desk.evaluate(tiles) === await deskToo.evaluate(tiles), 'the two boards hold different letters');
        await desk.evaluate(() => { let p = null; for (let n = 6; n >= 3 && !p; n--) p = findWordPath(n, n); selectedPath = p; submitSelectedWord(); LIVE.send({ t: 'w', w: 'PLANET', s: score, n: 1, k: 2 }); });
        await inGame(ben.p, 'word-block', () => duel.theirs > 0 && countTiles('stone') >= 2);
        await shot(ann.p, 'live-words');
        await shot(ben.p, 'live-words-phone');
        await desk.evaluate(() => { timeRemaining = 1; }); await deskToo.evaluate(() => { timeRemaining = 1; });
        await inGame(ann.p, 'word-block', () => duel.wins[0] === 1 && NexoraScreens.isOpen());
        await shot(ann.p, 'live-words-won');
        await invite('cyber-drifter-2099');
        const road = () => gameState === 'PLAYING' && duel && raceCountdown <= 0;
        await inGame(ann.p, 'cyber-drifter-2099', road);
        const phone = await inGame(ben.p, 'cyber-drifter-2099', road);
        await inGame(ben.p, 'cyber-drifter-2099', () => duel.far && duel.other.car.speed > 60);
        expect(await phone.evaluate(() => selectedCircuitId) === 'canyon', 'the first race is not in the canyon');
        await shot(ann.p, 'live-drift');
        await shot(ben.p, 'live-drift-phone');
        // On to another game over the same line, without a new link; and back by the friend's choice
        await ann.p.click('.live-strip .live-other');
        await ann.p.waitForSelector('[data-live-go="word-block"]');
        await shot(ann.p, 'live-next');
        await ann.p.click('[data-live-go="word-block"]');
        await inGame(ann.p, 'word-block', () => gameState === 'PLAYING' && duel.on && WHO.join() === 'Ann,Ben');
        await inGame(ben.p, 'word-block', () => gameState === 'PLAYING' && duel.on && WHO.join() === 'Ben,Ann');
        expect(await ann.p.locator('.live-strip').count() === 1 && await ben.p.locator('.live-strip').count() === 1, 'the bar did not come along to the next game');
        await ben.p.click('.live-strip .live-other');
        await shot(ben.p, 'live-next-phone');
        await ben.p.click('[data-live-go="cyber-drifter-2099"]');
        await inGame(ann.p, 'cyber-drifter-2099', road);
        await inGame(ben.p, 'cyber-drifter-2099', road);
        // Leaving takes you back to the game for one, and the other hears of it
        await ben.p.evaluate(() => document.querySelector('.live-strip [data-live-leave]').click());
        await ann.p.waitForSelector('.live-cover', { timeout: 15_000 });
        await ann.p.click('[data-live-alone]');
        await inGame(ann.p, 'cyber-drifter-2099', () => gameState === 'START' && !NexoraSDK.live);
        await inGame(ben.p, 'cyber-drifter-2099', () => gameState === 'START' && !NexoraSDK.live);
        return 'blocks, wire, chess, tennis, sea, mountain, words and road';
      } finally {
        await ann.ctx.close().catch(() => {});
        await ben.ctx.close().catch(() => {});
      }
    });

    await step('Playing a friend live in a game somebody made: the link, a goal, a rematch, a restart, and one who leaves', async () => {
      const open = async (phone) => {
        const ctx = await browser.newContext(phone
          ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: ENGINE !== 'firefox', hasTouch: true, serviceWorkers: 'block' }
          : { viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
        const p = await ctx.newPage();
        p.on('pageerror', (err) => log(`   made live ${phone ? 'guest' : 'host'}: ${err.message}`));
        return { ctx, p };
      };
      const ann = await open(false), ben = await open(true);
      const until = async ({ p }, wanted, arg) => {
        const end = Date.now() + 30_000;
        let last = '';
        while (Date.now() < end) {
          const frame = await (await p.$('#nexora-cartridge-frame'))?.contentFrame().catch(() => null);
          if (frame && await frame.evaluate(wanted, arg).catch((err) => { last = err.message; return false; })) return frame;
          await p.waitForTimeout(150);
        }
        throw new Error(`${String(wanted).slice(0, 90)} never came true ${last.slice(0, 120)}`);
      };
      try {
        await ann.p.goto(`${ORIGIN}/cartridge/starter-puck-duel`, { waitUntil: 'networkidle' });
        await until(ann, () => mode === 'menu' && document.getElementById('one').textContent);
        const button = ann.p.locator('#cartridge-live-btn');
        if (!await ann.p.evaluate(() => typeof RTCPeerConnection === 'function')) {
          expect(!await button.isVisible(), 'a browser that cannot connect two devices offers it all the same');
          return 'this browser engine cannot connect two devices, and the page does not offer it';
        }
        await button.waitFor({ state: 'visible', timeout: 8000 });
        // The game's own button opens the same window as the page's
        await ann.p.frameLocator('#nexora-cartridge-frame').locator('#two').click();
        await ann.p.fill('#live-name', 'Ann');
        await ann.p.click('#live-sheet button[type="submit"]');
        const url = await ann.p.locator('.live-link input').inputValue({ timeout: 10_000 });
        expect(url.startsWith(`${ORIGIN}/mini/puck-duel?live=`), `the link leads to ${url}`);
        await ben.p.goto(url, { waitUntil: 'networkidle' });
        await ben.p.fill('#live-name', 'Ben', { timeout: 15_000 });
        await shot(ben.p, 'made-live-invited');
        await ben.p.click('#live-sheet button[type="submit"]');
        const on = () => friend && mode === 'play';
        const a = await until(ann, on), b = await until(ben, on);
        expect(await a.evaluate(() => names.join()) === 'Ann,Ben' && await b.evaluate(() => names.join()) === 'Ben,Ann', 'the names are not where they belong');
        expect(!(await b.evaluate(() => location.search)).includes('live='), 'the invitation reached the game');
        await b.evaluate(() => { me.aimX = 420; me.aimY = 560; });
        await until(ann, () => Math.abs(other.x - 180) < 3 && Math.abs(other.y - 340) < 3);
        expect(await ann.p.locator('.live-strip [data-cheer]').count() === 5 && await ben.p.locator('.live-strip .night-leave').isVisible(), 'the bar with the reactions and Leave is missing');
        await shot(ann.p, 'made-live');
        await shot(ben.p, 'made-live-phone');
        const shoot = () => { me.aimX = 60; waitFor = 0; puck = { x: 300, y: 860, vx: 0, vy: 900 }; };
        await until(ann, () => mine || puck.y < 450);
        await a.evaluate(() => { mine = true; });
        await a.evaluate(shoot);
        await until(ben, () => score.join() === '1,0');
        await until(ann, () => score.join() === '0,1');
        await b.evaluate(() => NexoraCartridge.live.rematch());
        await until(ann, () => score.join() === '0,0' && mode === 'play');
        await until(ben, () => score.join() === '0,0' && mode === 'play');
        // A game that loads itself again begins again, for both
        await a.evaluate(() => { score = [3, 3]; });
        await b.evaluate(() => { score = [3, 3]; });
        await ann.p.waitForTimeout(1600);
        await b.evaluate(() => { setTimeout(() => location.reload(), 0); });
        await until(ann, () => score.join() === '0,0' && friend);
        await until(ben, () => score.join() === '0,0' && friend);
        await ben.p.evaluate(() => document.querySelector('.live-strip .night-leave').click());
        await ann.p.waitForSelector('.live-cover', { timeout: 15_000 });
        await ann.p.waitForTimeout(300);
        await shot(ann.p, 'made-live-left');
        await ann.p.click('[data-live-alone]');
        await until(ann, () => !friend && mode === 'menu');
        await until(ben, () => !friend && mode === 'menu');

        // Checkers, Reversi and Tic Tac Toe send whole moves: after four of them both boards are the same one, seen from two sides.
        // Sea Battle sends a shot and hears what it hit; whoever hits goes on.
        for (const [id, move, seen, turned, done] of [
          ['checkers', () => mayMove() && options.length > 0 && (options[0].path.slice().forEach(press), true), () => board.join(), () => board.map((v, i) => -board[63 - i] || 0).join()],
          ['reversi', () => mayMove() && options.length > 0 && (press(options[0].at), true), () => board.join(), () => board.map((v, i) => -board[i ^ 7] || 0).join()],
          ['tic-tac-toe', () => mayMove() && (press([4, 0, 8, 2].find((i) => !sideAt(marks, i))), true), () => marks.map((m) => [m.at, m.side]).join(), () => marks.map((m) => [m.at, -m.side]).join()],
          ['sea-battle', () => turn > 0 && !asked && (press(their.indexOf(0)), true), () => [their, my].join('|'), () => [my, their].join('|'), () => !asked]
        ]) {
          const asked = Boolean(done); // from the list of games for friends elsewhere the sheet opens by itself
          await ann.p.goto(`${ORIGIN}/mini/${id}${asked ? '?online=1' : ''}`, { waitUntil: 'networkidle' });
          await until(ann, () => mode === 'menu');
          if (!asked) await ann.p.frameLocator('#nexora-cartridge-frame').locator('#two').click();
          await ann.p.fill('#live-name', 'Ann');
          await ann.p.click('#live-sheet button[type="submit"]');
          await ben.p.goto(await ann.p.locator('.live-link input').inputValue({ timeout: 10_000 }), { waitUntil: 'networkidle' });
          await ben.p.fill('#live-name', 'Ben', { timeout: 15_000 });
          await ben.p.click('#live-sheet button[type="submit"]');
          const begun = () => against === 'friend' && mode === 'play';
          const board1 = await until(ann, begun), board2 = await until(ben, begun);
          const order = await board1.evaluate(() => turn === 1) ? [ann, ben] : [ben, ann];
          for (let k = 0; k < 4; k += 1) {
            const who = done ? (await board1.evaluate(() => turn > 0) ? ann : ben) : order[k % 2];
            await until(who, move);
            if (done) await until(who, done);
          }
          if (!done) await until(order[0], () => mayMove());
          await until(order[1], () => typeof gliding === 'undefined' || !gliding);
          const [seen1, seen2] = [await board1.evaluate(seen), await board2.evaluate(turned)];
          expect(seen1 === seen2, `the two boards of ${id} differ: ${seen1} | ${seen2}`);
          await shot(ann.p, `made-live-${id}`);
          await shot(ben.p, `made-live-${id}-phone`);
        }
        return `${url.split('?')[0].split('/').pop()}, checkers, reversi, tic-tac-toe, sea-battle`;
      } finally {
        await ann.ctx.close().catch(() => {});
        await ben.ctx.close().catch(() => {});
      }
    });

    await step('Crews: one friend starts one, another joins by its link, and both see how the day stands', async () => {
      const open = async (phone) => {
        const ctx = await browser.newContext(phone
          ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: ENGINE !== 'firefox', hasTouch: true, serviceWorkers: 'block' }
          : { viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
        const p = await ctx.newPage();
        // A run of today's game on this device, sent the way the game page sends it
        const play = (score) => p.evaluate(async (points) => {
          const { StorageVault } = window;
          const deviceId = JSON.parse(localStorage.getItem('nexora_audit_device') || 'null') || await StorageVault?.getOrCreateDeviceId?.();
          const gameId = document.getElementById('home-today').dataset.game;
          const send = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
          const run = await send('/api/run/start', { gameId, deviceId });
          await new Promise((go) => setTimeout(go, 2200));
          return send('/api/scores', { gameId, deviceId, playerName: 'Audit', score: points, durationMs: 2000, runToken: run.runToken });
        }, score);
        return { ctx, p, play };
      };
      const ana = await open(false);
      const ben = await open(true);
      try {
        for (const { p } of [ana, ben]) {
          p.on('request', (req) => {
            if (!req.url().endsWith('/api/crew')) return;
            const id = JSON.parse(req.postData() || '{}').deviceId;
            if (id) p.evaluate((d) => localStorage.setItem('nexora_audit_device', JSON.stringify(d)), id).catch(() => {});
          });
        }
        await ana.p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await ana.p.locator('#home-today .today-actions [data-crew-open]').click();
        await ana.p.waitForSelector('#crew-name', { timeout: 8000 });
        await shot(ana.p, 'crew-start');
        await ana.p.fill('#crew-name', 'Ana');
        await ana.p.click('.crew-form button');
        await ana.p.waitForSelector('[data-crew-invite]', { timeout: 8000 });
        const { code } = await ana.p.evaluate(() => JSON.parse(localStorage.getItem('nexora_crew_v1')));
        const sent = await ana.play(300);
        expect(sent.ok, `Ana's score was refused: ${JSON.stringify(sent).slice(0, 160)}`);

        // A chat asks for the link first, to show who is inviting
        const preview = await (await fetch(`${ORIGIN}/crew/${code}`)).text();
        expect(/<meta property="og:title" content="Join Ana&#39;s crew|og:title" content="Join Ana's crew/.test(preview) && /og:image" content="[^"]+\/og\/[a-z0-9-]+\.jpg/.test(preview), 'the link shows no invitation in a chat');
        await ben.p.goto(`${ORIGIN}/crew/${code}`, { waitUntil: 'networkidle' });
        await ben.p.waitForSelector('#crew-name', { timeout: 10000 });
        expect(/Ana/.test(await ben.p.locator('#crew-title').innerText()), 'the invite does not say whose crew it is');
        expect(new URL(ben.p.url()).pathname === '/', 'the code stays in the address');
        await shot(ben.p, 'crew-invite-phone');
        await ben.p.fill('#crew-name', 'Ben');
        await ben.p.click('.crew-form button');
        await ben.p.waitForSelector('[data-crew-invite]', { timeout: 8000 });
        const second = await ben.play(200);
        expect(second.ok, `Ben's score was refused: ${JSON.stringify(second).slice(0, 160)}`);
        await ben.p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await ben.p.waitForSelector('.today-crew:not(.hidden)', { timeout: 8000 });
        const line = await ben.p.locator('.today-crew').innerText();
        expect(/Ana.*300/.test(line.replace(/\s+/g, ' ')) && /place 2 of 2/.test(line), `the card says: ${line}`);
        await comeTo(ben.p.locator('.today-crew'));
        await shot(ben.p, 'crew-line-phone');
        await ben.p.locator('.today-crew').click();
        await ben.p.waitForSelector('.crew-row.is-you', { timeout: 8000 });
        const rows = await ben.p.locator('.crew-row').allInnerTexts();
        await shot(ben.p, 'crew-table-phone');
        expect(rows.length === 4 && /Ana/.test(rows[0]) && /Ben/.test(rows[1]), `the tables read ${rows.join(' | ')}`);
        await ana.p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        await ana.p.waitForSelector('.today-crew:not(.hidden)', { timeout: 8000 });
        await comeTo(ana.p.locator('#home-today'));
        await shot(ana.p, 'crew-line');
        await ana.p.locator('.today-crew').click();
        await ana.p.waitForSelector('.crew-row.is-you', { timeout: 8000 });
        await shot(ana.p, 'crew-table');
        await ana.p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copied = t; } } }); });
        await ana.p.click('[data-crew-invite]');
        await ana.p.waitForFunction((c) => (window.__copied || '').includes(`/crew/${c}`), code, { timeout: 5000 });
        // Today's game opens on the friends' table, and a new best moves it
        const today = await ana.p.evaluate(() => document.getElementById('home-today').dataset.game);
        await ana.p.goto(`${ORIGIN}/game/${today}`, { waitUntil: 'domcontentloaded' });
        await ana.p.waitForFunction(() => /Ben/.test(document.querySelector('.lb-list')?.textContent || ''), null, { timeout: 15000 });
        expect(await ana.p.locator('.lb-scope-btn.active').getAttribute('data-scope') === 'crew', 'the board does not open on the crew');
        expect(/Ana/.test(await ana.p.locator('.lb-row--me').innerText()), 'her own row is not marked');
        await comeTo(ana.p.locator('.leaderboard-card'));
        await shot(ana.p, 'crew-on-game-page');
        // Somebody without a crew can start one right there
        const cleo = await open(false);
        try {
          await cleo.p.goto(`${ORIGIN}/game/${today}`, { waitUntil: 'domcontentloaded' });
          await cleo.p.locator('.lb-crew [data-crew-window]').click();
          await cleo.p.waitForSelector('#crew-name', { timeout: 8000 });
          await cleo.p.fill('#crew-name', 'Cleo');
          await cleo.p.click('.crew-form button');
          await cleo.p.waitForSelector('[data-crew-invite]', { timeout: 8000 });
          await cleo.p.keyboard.press('Escape');
          await cleo.p.waitForSelector('.lb-scope-btn.active[data-scope="crew"]', { timeout: 8000 });
          await comeTo(cleo.p.locator('.leaderboard-card'));
          await shot(cleo.p, 'crew-from-game-page');
        } finally {
          await cleo.ctx.close().catch(() => {});
        }
        await ben.p.click('[data-crew-leave]');
        await ben.p.waitForFunction(() => !localStorage.getItem('nexora_crew_v1'), null, { timeout: 8000 });
        return line.replace(/\s+/g, ' ');
      } finally {
        await ana.ctx.close().catch(() => {});
        await ben.ctx.close().catch(() => {});
      }
    });

    await step('Follow a maker: their new games come first at home, and the gallery shows just theirs', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
      try {
        const p = await ctx.newPage();
        await p.goto(`${ORIGIN}/g/${games.nova}`, { waitUntil: 'networkidle' });
        const maker = await p.locator('.creator-maker-link').getAttribute('href');
        await p.click('.follow-chip');
        await p.waitForSelector('.follow-chip[aria-pressed="true"]', { timeout: 6000 });
        await shot(p, 'follow-game-page');
        await p.goto(`${ORIGIN}${maker}`, { waitUntil: 'networkidle' });
        expect(await p.locator('[data-follow]').getAttribute('aria-pressed') === 'true', 'the maker page does not know that the player follows');
        await shot(p, 'follow-maker-page');
        await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
        const first = p.locator('#home-fresh-track .ugc-card').first();
        await first.waitFor({ timeout: 10000 });
        await comeTo(first);
        await p.waitForTimeout(600);
        await shot(p, 'follow-home');
        expect(await first.locator('.ugc-cover-follow').count() === 1, 'the first game in the home row is not from the maker followed');
        await p.goto(`${ORIGIN}/explore`, { waitUntil: 'networkidle' });
        await p.click('#explore-following');
        await p.waitForURL(/following=1/, { timeout: 6000 });
        await p.waitForTimeout(1200);
        await shot(p, 'follow-gallery');
        const authors = [...new Set(await p.locator('#explore-results .ugc-card-author').allTextContents())];
        expect(authors.length === 1, `the gallery shows games by ${authors.join(', ') || 'nobody'}`);
        await p.goto(`${ORIGIN}/favorites`, { waitUntil: 'networkidle' });
        await p.waitForSelector(`.follow-chip[href="${maker}"]`, { timeout: 6000 });
        await shot(p, 'follow-saved');
        await p.goto(`${ORIGIN}${maker}`, { waitUntil: 'networkidle' });
        await p.click('[data-follow]');
        await p.waitForSelector('[data-follow][aria-pressed="false"]', { timeout: 6000 });
        await p.goto(`${ORIGIN}/explore`, { waitUntil: 'networkidle' });
        expect(await p.locator('#explore-following').count() === 0, 'the filter stays with nobody to follow');
        return `${authors[0]} followed and let go`;
      } finally {
        await ctx.close().catch(() => {});
      }
    });

    await step('Awkward names: one long word, Arabic beside English, emoji and stacked letters fit every page', async () => {
      const names = [
        ['Donaudampfschifffahrtselektrizitaetenhauptbetriebswerkbauunterbeamtengesellschaft', 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW'],
        ['\u0644\u0639\u0628\u0629 \u0633\u0628\u0627\u0642 (3D) \u{1F3CE}\uFE0F Turbo 2', '\u0645\u062D\u0645\u062F!'],
        ['Z' + '\u0300\u0301\u0302\u0303\u0304\u0305\u0306\u0307'.repeat(6) + 'algo Run', '\u200B\u200B\u3164'],
        ['Family trip '.repeat(6) + 'abc \u{1F468}\u200D\u{1F469}\u200D\u{1F467}', '\u{1F3AE}'.repeat(24)]
      ];
      const ids = [];
      const cut = [];
      const key = (n) => `nxk_awkward${n}`.padEnd(47, 'y');
      const send = async (n, title, author) => {
        const res = await fetch(`${ORIGIN}/api/games${ids[n] ? `/${ids[n].id}` : ''}`, { method: ids[n] ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN }, body: JSON.stringify({
          creatorKey: key(n), title, author, tool: 'claude', requestListing: true, description: title,
          ...(ids[n] ? {} : { html: `<!DOCTYPE html><html><head><title>Awkward ${n}</title></head><body><canvas id="c"></canvas><script>let awkward${n} = 0; setInterval(() => { awkward${n}++; }, 50);</script></body></html>` }) }) });
        const out = await res.json();
        expect(out.game?.id, `"${title.slice(0, 20)}" was not taken: ${JSON.stringify(out).slice(0, 200)}`);
        ids[n] = out.game;
      };
      const views = [
        ['phone', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, ''],
        ['computer', { viewport: { width: 1280, height: 860 } }, ''],
        ['phone-ar', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, '/ar']
      ];
      // An hour has room for two more games from this address: the other two names go onto the same two
      for (const round of [0, 1]) {
        for (const n of [0, 1]) await send(n, ...names[round * 2 + n]);
        if (round) expect(ids[0].author === 'Anonymous', `a maker with only unseen letters is called "${ids[0].author}"`);
        for (const [view, options, lang] of views) {
          const ctx = await browser.newContext({ ...options, reducedMotion: 'reduce' });
          try {
            const p = await ctx.newPage();
            const places = [['home', `${lang}/`], ['gallery', `${lang}/explore`], ...ids.map((g, n) => [`game-${round * 2 + n}`, `${lang}/g/${g.id}`]), ['maker', `${lang}/u/${ids[0].creatorId}`], ['ranking', `${lang}/best-ai-for-games`]];
            for (const [name, url] of places) {
              if (round && /home|ranking/.test(name)) continue;
              await p.goto(`${ORIGIN}${url}`, { waitUntil: 'networkidle' });
              await p.waitForTimeout(500);
              if (view !== 'phone-ar' || name.startsWith('game')) await shot(p, `awkward-${round}-${view}-${name}`, { fullPage: name === 'gallery' || name.startsWith('game') });
              for (const line of await p.evaluate(cutWords)) cut.push(`${view} ${name}: ${line}`);
            }
          } finally { await ctx.close().catch(() => {}); }
        }
      }
      cut.forEach((l) => log(`  awkward: ${l}`));
      expect(cut.length === 0, `${cut.length} things to fix (listed above): ${cut.slice(0, 3).join(' | ')}`);
      return `${names.length} names on ${views.length} screens`;
    });

    await step('Every game: title, end card and buttons can be read and pressed', async () => {
      const ids = fs.readdirSync(path.join(rootDir, 'games/active')).filter((d) => fs.existsSync(path.join(rootDir, 'games/active', d, 'index.html')));
      const card = () => window.NexoraScreens?.end({ outcome: 'win', kicker: 'Stage 3', title: 'Level complete', line: 'Cleared with time to spare', stars: 2, score: 12480, best: 9020, newBest: true, stats: [['Time', '1:42']], primary: { label: 'Next level', run: () => {} }, secondary: [{ label: 'Replay', run: () => {} }] });
      const levels = () => { if (typeof window.openLevelSelect === 'function') window.openLevelSelect(); };
      const found = await readableCheck(browser, ORIGIN, ids.flatMap((id) => [[`/games/active/${id}/index.html`, null, true], [`/games/active/${id}/index.html`, card, true], [`/games/active/${id}/index.html`, levels, true]]), log);
      found.forEach((l) => log(`  read: ${l}`));
      expect(found.length === 0, `${found.length} things to fix (listed above): ${found.slice(0, 3).join(' | ')}`);
      return `${ids.length} games`;
    });

    await step('Every language: no cut words, no page wider than the screen', async () => {
      const cut = [];
      for (const lang of ['de', 'fr', 'es', 'pt-br', 'tr', 'ja', 'ar', 'hi']) {
        for (const [device, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 800 }]]) {
          const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: device === 'phone', hasTouch: device === 'phone' });
          try {
            await ctx.addInitScript((l) => { try { localStorage.setItem('nexora_locale', l); } catch (_) {} }, lang);
            const p = await ctx.newPage();
            for (const [url, label] of [['/', 'home'], ['/explore', 'explore'], ['/game/water-sort', 'game']]) {
              await p.goto(`${ORIGIN}${url}`, { waitUntil: 'load' });
              await p.waitForTimeout(900);
              const found = await p.evaluate(() => {
                const out = [];
                const wide = document.documentElement.scrollWidth - innerWidth;
                if (wide > 1) out.push(`page ${wide}px too wide`);
                for (const el of document.querySelectorAll('button, a, h1, h2, h3, .chip, [class*="label"], [class*="title"]')) {
                  const r = el.getBoundingClientRect();
                  if (!r.width || !r.height || el.children.length > 0 || !el.textContent.trim()) continue;
                  const st = getComputedStyle(el);
                  if (st.overflowX === 'visible' || st.visibility === 'hidden' || r.width <= 2) continue;
                  if (el.scrollWidth > el.clientWidth + 1) out.push(`"${el.textContent.trim().slice(0, 40)}" cut (${el.className || el.tagName})`);
                }
                return [...new Set(out)].slice(0, 6);
              });
              if (found.length) cut.push(`${lang} ${device} ${url}: ${found.join('; ')}`);
              if (['de', 'ja', 'hi'].includes(lang) && label !== 'explore') await shot(p, `${lang}-${device}-${label}`);
            }
          } finally {
            await ctx.close().catch(() => {});
          }
        }
      }
      cut.forEach((c) => log(`  cut: ${c}`));
      expect(!cut.some((c) => /too wide/.test(c)), cut.filter((c) => /too wide/.test(c)).join(' | '));
      return cut.length ? `${cut.length} places with shortened words (listed above)` : 'all fit';
    });

    await step('The smallest phone in German and French: pages and windows fit, no button out of reach', async () => {
      const cut = [];
      await Promise.all(['de', 'fr'].map(async (lang) => {
        const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 1.5, ...(ENGINE === 'firefox' ? {} : { isMobile: true }), hasTouch: true });
        try {
          await ctx.addInitScript((l) => { try { localStorage.setItem('nexora_locale', l); } catch (_) {} }, lang);
          const p = await ctx.newPage();
          const look = async (name) => {
            const found = await p.evaluate(() => {
              const out = [];
              const wide = document.documentElement.scrollWidth - innerWidth;
              if (wide > 1) out.push(`${wide}px too wide`);
              for (const b of document.querySelectorAll('button, a, input, textarea')) {
                const r = b.getBoundingClientRect();
                if (r.width < 3 || r.height < 3 || b.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false || (r.left >= -1 && r.right <= innerWidth + 1)) continue;
                let slides = b.parentElement;
                while (slides && !(slides.scrollWidth > slides.clientWidth + 1 && /auto|scroll|hidden|clip/.test(getComputedStyle(slides).overflowX))) slides = slides.parentElement;
                if (slides && slides !== document.body && slides !== document.documentElement) continue;
                if (r.right <= 0 || r.left >= innerWidth) continue; // a closed drawer waits beside the page
                out.push(`"${(b.textContent || b.id || b.className).trim().slice(0, 24)}" ${Math.round(r.left)}..${Math.round(r.right)}`);
              }
              return out.slice(0, 5);
            });
            if (found.length) { cut.push(`${lang} ${name}: ${found.join('; ')}`); await shot(p, `tiny-${lang}-${name}`); }
          };
          for (const [name, href] of [['home', '/'], ['gallery', '/explore'], ['game', '/game/water-sort'], ['made-game', `/g/${games.nova}`], ['mine', '/me'], ['theme', '/jam'], ['night', '/night'], ['builds', '/builds?of=traps'], ['ranking', '/best-ai-for-games'], ['category', '/category/racing'], ['saved', '/favorites'], ['search', '/search?q=zombie'], ['contact', '/contact'], ['missing', '/nowhere-at-all']]) {
            await p.goto(`${ORIGIN}${href}`, { waitUntil: 'load' });
            await p.waitForTimeout(1000);
            await look(name);
          }
          await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
          await p.locator('[data-action="daily"]').first().click();
          await p.waitForTimeout(700);
          await look('quests');
          if (lang === 'de') await shot(p, 'tiny-de-quests');
          await p.keyboard.press('Escape');
          await p.waitForTimeout(400);
          await p.locator('#header-vault-btn').click();
          await p.waitForTimeout(600);
          await look('menu');
          await p.keyboard.press('Escape');
          await p.waitForTimeout(400);
          await p.evaluate(() => window.openProfileModal());
          await p.waitForTimeout(600);
          await look('profile');
          if (lang === 'de') await shot(p, 'tiny-de-profile');
          await p.keyboard.press('Escape');
          await p.waitForTimeout(400);
          await p.evaluate(() => window.openCartridgeStudio());
          await p.waitForTimeout(700);
          await look('add-a-game');
          if (lang === 'de') await shot(p, 'tiny-de-add-a-game');
          // An Android phone that shows a second app below: half the height is gone
          if (lang === 'fr') {
            await p.keyboard.press('Escape');
            await p.setViewportSize({ width: 390, height: 400 });
            for (const [name, href] of [['home', '/'], ['game', '/game/water-sort'], ['touge', '/game/neon-drift-3d'], ['made-game', `/g/${games.nova}`]]) {
              await p.goto(`${ORIGIN}${href}`, { waitUntil: 'load' });
              await p.waitForTimeout(1500);
              await look(`half-${name}`);
              await shot(p, `half-${name}`);
              const stage = p.locator('#nexora-game-frame, #nexora-cartridge-frame').first();
              if (name === 'home' || !(await stage.count())) continue;
              const box = await stage.boundingBox();
              if (box.height > 400 || box.height < 200) cut.push(`half ${name}: the game is ${Math.round(box.height)} px tall in a window of 400`);
            }
          }
        } finally {
          await ctx.close().catch(() => {});
        }
      }));
      cut.forEach((c) => log(`  ${c}`));
      expect(!cut.length, cut.join(' | '));
    });
  } finally {
    await unused?.report(log).catch((err) => log(`unused code: ${err.message}`));
    if (browser) await browser.close().catch(() => {});
    server.kill('SIGTERM');
    relay?.close();
  }

  log('\n================ PLAYTHROUGH SUMMARY ================');
  for (const r of results) log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.note ? `: ${r.note}` : ''}`);
  const unique = [...new Set(problems)];
  log(`\nConsole errors, page errors, failed requests and HTTP errors (${unique.length}):`);
  unique.slice(0, 80).forEach(p => log(`  - ${p}`));
  if (!results.every(r => r.ok) || process.env.PLAYTHROUGH_DEBUG) {
    log('\nwrangler output (last lines):');
    log(server.tail.join('').split('\n').slice(-40).join('\n'));
  }
  fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify({ results, problems: unique, games }, null, 2));
  const failed = results.filter(r => !r.ok).length;
  log(`\n${results.length - failed}/${results.length} steps passed.`);
  process.exit(failed ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
