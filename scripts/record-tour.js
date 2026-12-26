/**
 * Films Touge Legends in its 3D version for the hover clip, one short shot per stage.
 *
 * A machine without a graphics card draws the 3D road a few times a second, so a normal
 * recording stutters. Here the page's clock is held still and moved on by exactly one
 * film frame at a time: the clip comes out smooth however long each picture takes.
 *
 * Writes tour-results/<size>-<shot>-<frame>.jpg. With NEXORA_AUDIT_INLINE=1 the frames are also
 * printed to the log, packed as one file, for scripts that turn them into the clip.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'tour-results');
const PORT = 4291;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const FPS = 25;
const SHOTS = 5;
const FROM = [40, 230, 486, 375, 230]; // road step in each stage: the snow stage drives into its tunnel, the cherry stage over its bridge
const WARM = 30;   // frames driven before each shot, so the car is already moving
const FRAMES = 36; // frames kept, a few of them for the fade between two shots

const server = http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, ORIGIN).pathname);
  const file = path.join(name.startsWith('/games/') ? rootDir : path.join(rootDir, 'public'), name);
  if (!file.startsWith(rootDir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  let body = fs.readFileSync(file);
  if (name.endsWith('/neon-drift-3d/index.html')) body = Buffer.from(body.toString('utf8').replace('</body>', '<script>window.__at = (code) => eval(code);</script></body>'));
  res.end(body);
});

// Replaces the page's clock. Until hold() everything runs in real time.
function heldClock() {
  const realNow = performance.now.bind(performance);
  const realRaf = window.requestAnimationFrame.bind(window);
  let held = false;
  let at = 0;
  let queue = new Map();
  let ids = 1e6;
  performance.now = () => (held ? at : realNow());
  window.requestAnimationFrame = (cb) => {
    if (!held) return realRaf((t) => (held ? window.requestAnimationFrame(cb) : cb(t)));
    ids += 1;
    queue.set(ids, cb);
    return ids;
  };
  const realCancel = window.cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (id) => { if (!queue.delete(id)) realCancel(id); };
  window.__hold = () => { at = realNow(); held = true; };
  window.__frame = (ms) => {
    at += ms;
    const run = queue;
    queue = new Map();
    for (const cb of run.values()) cb(at);
  };
}

await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
// Two sizes: the card on the shelf and the wide banner on the home page
const SIZES = { card: { width: 640, height: 480 }, wide: { width: 960, height: 540 } };

async function film(size, viewport) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript(() => { window.__NEXORA_FORCE_WEBGL = true; });
  await context.addInitScript(heldClock);
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log('page error', String(e.message || e).slice(0, 200)));
  await page.goto(`${ORIGIN}/games/active/neon-drift-3d/index.html?preview=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__tougeWebGL && window.__tougeWebGL.ready, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  // The gallery preview always shows the first stage; the film wants each stage in its own light
  await page.evaluate(() => window.__at('{ const own = updateLook; updateLook = () => own(false); }'));
  await page.evaluate(() => window.__hold());
  await page.waitForTimeout(1500); // the last real frame hands its callback over

  const packed = [];
  const began = Date.now();
  for (let s = 0; s < SHOTS; s++) {
    await page.evaluate(([stage, from]) => window.__at(`stagesCleared = ${stage}; position = (${stage} * STAGE_SEGMENTS + ${from}) * SEGMENT_LENGTH; speed = 300; playerX = 0; bumper = true;`), [s, FROM[s]]);
    for (let f = 0; f < WARM + FRAMES; f++) {
      await page.evaluate((ms) => window.__frame(ms), 1000 / FPS);
      if (f < WARM) continue;
      const buf = await page.screenshot({ type: 'jpeg', quality: 82 });
      const name = `${size}-${s}-${String(f - WARM).padStart(2, '0')}.jpg`;
      fs.writeFileSync(path.join(outDir, name), buf);
      packed.push(buf);
    }
    console.log(`${size}: shot ${s} filmed, ${Math.round((Date.now() - began) / 1000)}s so far`);
  }
  await context.close();
  if (process.env.NEXORA_AUDIT_INLINE !== '1') return;
  // Frames one after another, each with its length in front: small enough to read back from the log
  const text = Buffer.concat(packed.flatMap((b) => { const n = Buffer.alloc(4); n.writeUInt32BE(b.length); return [n, b]; })).toString('base64');
  console.log(`=====INLINE-JPEG tour-${size}.frames BEGIN=====`);
  for (let i = 0; i < text.length; i += 2000) console.log(text.slice(i, i + 2000));
  console.log(`=====INLINE-JPEG tour-${size}.frames END=====`);
}

for (const [size, viewport] of Object.entries(SIZES)) await film(size, viewport);
await browser.close();
server.close();
