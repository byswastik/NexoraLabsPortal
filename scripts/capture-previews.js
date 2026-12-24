/**
 * Capture Real Gameplay WebM Hover Loops & Zoomed 3/4 Key Art (Sprint 3)
 *
 * Serves the workspace via a local node:http server on 127.0.0.1:0 and drives
 * each curated game in headless Chromium to record:
 *   - public/previews/<id>.webm   (360x270 active gameplay loop, >4 KB & raw; trimmed later)
 *   - card-stills/<id>.webp     (400x300 zoomed 78% central focal crop, <40 KB)
 *   - card-stills/<id>-lg.webp  (800x600 zoomed 78% central focal crop, <80 KB)
 */

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';
import { pilot } from './drift-pilot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PREVIEWS_DIR = path.join(ROOT_DIR, 'public', 'previews');
// Stills for review only: the cards show drawn covers (scripts/make-covers.py), never these.
const THUMBS_DIR = path.join(ROOT_DIR, 'card-stills');
const HERO_DIR = path.join(ROOT_DIR, 'public', 'hero');
// Wide home-page banner pictures: the whole 16:9 frame of a running game, no crop.
const HERO_SIZE = { width: 1600, height: 900 };
const HERO_MAX_BYTES = 170 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.txt': 'text/plain; charset=utf-8'
};

const START_BUTTON_SELECTORS = [
  '#start-btn',
  '#startBtn',
  '#btn-start',
  '#play-btn',
  '#btn-play',
  '#btn-play-game',
  '#startGameBtn',
  '.start-btn',
  '.play-btn',
  '.btn-quest',
  '.btn-swarm',
  '.btn-race',
  '.btn-action',
  '.btn-gold',
  '.snap-btn',
  '.court-btn',
  '.lab-btn',
  '#overlay button',
  '.overlay button'
];

const EXCLUDED_BTN_RE = /\b(mute|sound|audio|back|home|exit|garage|wardrobe|shop|skin|level|levels|select|reset|undo|retry|shuffle|mode|ai|puzzle|flip|close|restart|pause|rematch|again)\b/i;
const PREFERRED_BTN_RE = /\b(start|play|launch|serve|enter|dive|descend|snap|campaign|begin|go)\b/i;

function startStaticServer(rootDir) {
  const publicDir = path.join(rootDir, 'public');
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let relPath = decodeURIComponent(reqUrl.pathname);
        if (relPath.endsWith('/')) relPath += 'index.html';
        const safePath = path.normalize(path.join(rootDir, relPath));
        const safePublicPath = path.normalize(path.join(publicDir, relPath));
        if (!safePath.startsWith(rootDir) || !safePublicPath.startsWith(publicDir)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        let targetPath = safePath;
        if (fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()) {
          targetPath = path.join(targetPath, 'index.html');
        }
        if ((!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) &&
            fs.existsSync(safePublicPath) && fs.statSync(safePublicPath).isFile()) {
          targetPath = safePublicPath;
        }
        if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        const ext = path.extname(targetPath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType });
        fs.createReadStream(targetPath).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end(err.message);
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function isValidWebp(buf) {
  return (
    Buffer.isBuffer(buf) &&
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

function isValidWebm(buf) {
  return (
    Buffer.isBuffer(buf) &&
    buf.length >= 4 &&
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  );
}

// Games whose hero is small on screen publish window.__nexoraCardFocus in preview
// mode ({ nx, ny, frame }: hero position as a fraction of the viewport and the
// share of the frame to keep). The card picture is then cut around the hero,
// so the character fills the card the way store key art does.
function cardCropFor(focus) {
  const ok = focus && Number.isFinite(focus.nx) && Number.isFinite(focus.ny)
    && focus.nx > -0.1 && focus.nx < 1.1 && focus.ny > -0.1 && focus.ny < 1.1;
  if (!ok) return { frame: 0.78, nx: 0.5, ny: 0.5 };
  const frame = Math.min(0.78, Math.max(0.3, Number(focus.frame) || 0.55));
  return { frame, nx: focus.nx, ny: focus.ny };
}

const CLOSE_UP_CARD_GAMES = new Set(['glitch-dungeon', 'stickman-rope', 'cyber-drifter-2099']);

async function readCardFocus(page) {
  return page.evaluate(() => {
    const f = window.__nexoraCardFocus;
    return f ? { nx: f.nx, ny: f.ny, frame: f.frame } : null;
  }).catch(() => null);
}

async function encodeCroppedWebp(helperPage, pngBuffer, width, height, maxBytes, cropOverride = null) {
  const b64 = pngBuffer.toString('base64');
  const crop = cropOverride || cardCropFor(pngBuffer.cardFocus);
  const qualities = [0.85, 0.78, 0.70, 0.62, 0.54, 0.45];

  for (const quality of qualities) {
    const webpBase64 = await helperPage.evaluate(
      ({ b64, width, height, quality, crop }) => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const cropW = Math.round(img.width * crop.frame);
            const cropH = Math.round(img.height * crop.frame);
            // Centre on the hero, then keep the cut inside the screenshot
            const cropX = Math.round(Math.min(img.width - cropW, Math.max(0, crop.nx * img.width - cropW / 2)));
            const cropY = Math.round(Math.min(img.height - cropH, Math.max(0, crop.ny * img.height - cropH / 2)));

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, width, height);

            const dataUrl = canvas.toDataURL('image/webp', quality);
            resolve(dataUrl.split(',')[1] || '');
          };
          img.onerror = () => reject(new Error('Failed to decode PNG screenshot'));
          img.src = 'data:image/png;base64,' + b64;
        });
      },
      { b64, width, height, quality, crop }
    );

    const outBuf = Buffer.from(webpBase64, 'base64');
    if (isValidWebp(outBuf) && outBuf.length < maxBytes) {
      return outBuf;
    }
  }

  throw new Error(`Unable to encode ${width}x${height} WebP under ${maxBytes} bytes`);
}

async function triggerActiveGameplay(page) {
  let clicked = false;

  for (const selector of START_BUTTON_SELECTORS) {
    const loc = page.locator(selector);
    const count = await loc.count().catch(() => 0);
    for (let i = 0; i < count; i++) {
      const btn = loc.nth(i);
      const visible = await btn.isVisible().catch(() => false);
      if (!visible) continue;
      const text = ((await btn.innerText().catch(() => '')) || '').trim();
      const id = (await btn.getAttribute('id').catch(() => '')) || '';
      if (EXCLUDED_BTN_RE.test(text) || EXCLUDED_BTN_RE.test(id)) continue;
      await btn.click({ timeout: 1500, force: true }).catch(() => {});
      clicked = true;
      break;
    }
    if (clicked) break;
  }

  if (!clicked) {
    const buttons = page.locator('button');
    const count = await buttons.count().catch(() => 0);
    for (let i = 0; i < count; i++) {
      const btn = buttons.nth(i);
      const visible = await btn.isVisible().catch(() => false);
      if (!visible) continue;
      const text = ((await btn.innerText().catch(() => '')) || '').trim();
      const id = (await btn.getAttribute('id').catch(() => '')) || '';
      if (EXCLUDED_BTN_RE.test(text) || EXCLUDED_BTN_RE.test(id)) continue;
      if (PREFERRED_BTN_RE.test(text) || PREFERRED_BTN_RE.test(id)) {
        await btn.click({ timeout: 1500, force: true }).catch(() => {});
        clicked = true;
        break;
      }
    }
  }

  await page.waitForTimeout(120);
  await page.keyboard.press('Space').catch(() => {});
  await page.keyboard.press('Enter').catch(() => {});
  await page.mouse.click(240, 180).catch(() => {});
  await page.waitForTimeout(150);
}

async function simulateActiveGameplayAndCaptureMidFrame(page, durationScale = 1.0) {
  let midActionPng = null;
  // Random keys only put a car in the tyres: Micro-Drift is driven, and pictured in its second bend.
  if (/cyber-drifter-2099/.test(page.url())) {
    await page.evaluate(pilot);
    await page.waitForTimeout(3200);
    const focus = await readCardFocus(page);
    midActionPng = await page.screenshot({ type: 'png' });
    midActionPng.cardFocus = focus;
    await page.waitForTimeout(3600);
    return midActionPng;
  }
  const wait = (ms) => page.waitForTimeout(Math.max(40, Math.round(ms * durationScale)));

  // Hold forward/throttle gently during action phases
  await page.keyboard.down('KeyW').catch(() => {});

  const steps = [
    async () => {
      // Initial drag across center-left to center-right (draws shapes / aims / moves)
      await page.mouse.move(155, 145);
      await page.mouse.down();
      await page.mouse.move(310, 175, { steps: 3 });
      await page.mouse.up();
      await page.keyboard.down('ArrowRight');
      await wait(140);
      await page.keyboard.up('ArrowRight');
    },
    async () => {
      // Targeted board/canvas clicks (e.g. e2->e4 on chess or tube/tile selection)
      await page.keyboard.down('KeyD');
      await page.mouse.click(255, 265);
      await wait(120);
      await page.mouse.click(255, 205);
      await wait(100);
      await page.keyboard.up('KeyD');
    },
    async () => {
      await page.keyboard.press('Space');
      await page.mouse.click(240, 195);
      await wait(150);
    },
    async () => {
      await page.keyboard.down('ArrowLeft');
      await page.mouse.move(285, 225);
      await page.mouse.down();
      await page.mouse.move(195, 155, { steps: 3 });
      await page.mouse.up();
      await wait(140);
      await page.keyboard.up('ArrowLeft');
    },
    async () => {
      await page.keyboard.down('KeyA');
      await page.keyboard.press('KeyJ').catch(() => {});
      await page.mouse.click(210, 175);
      await wait(150);
      await page.keyboard.up('KeyA');
    },
    async () => {
      await page.keyboard.down('ArrowRight');
      await page.keyboard.press('Space');
      await page.mouse.click(275, 185);
      await wait(150);
      await page.keyboard.up('ArrowRight');
    },
    async () => {
      // ~1.4s in: capture sharp mid-action frame
      await page.keyboard.down('KeyD');
      await page.mouse.click(240, 180);
      await wait(90);
      const focus = await readCardFocus(page);
      midActionPng = await page.screenshot({ type: 'png' });
      midActionPng.cardFocus = focus;
      await page.keyboard.up('KeyD');
    },
    async () => {
      await page.keyboard.down('ArrowLeft');
      await page.mouse.move(175, 210);
      await page.mouse.down();
      await page.mouse.move(295, 190, { steps: 3 });
      await page.mouse.up();
      await wait(140);
      await page.keyboard.up('ArrowLeft');
    },
    async () => {
      await page.keyboard.press('Space');
      await page.keyboard.down('KeyA');
      await page.mouse.click(255, 215);
      await wait(150);
      await page.keyboard.up('KeyA');
    },
    async () => {
      await page.keyboard.down('ArrowRight');
      await page.keyboard.press('KeyJ').catch(() => {});
      await page.mouse.click(195, 165);
      await wait(150);
      await page.keyboard.up('ArrowRight');
    },
    async () => {
      await page.keyboard.down('KeyD');
      await page.mouse.move(240, 140);
      await page.mouse.down();
      await page.mouse.move(240, 230, { steps: 3 });
      await page.mouse.up();
      await wait(140);
      await page.keyboard.up('KeyD');
    },
    async () => {
      await page.keyboard.down('ArrowLeft');
      await page.keyboard.press('Space');
      await page.mouse.click(240, 180);
      await wait(150);
      await page.keyboard.up('ArrowLeft');
    }
  ];

  for (const step of steps) {
    await step().catch(() => {});
  }

  await page.keyboard.up('KeyW').catch(() => {});

  if (!midActionPng) {
    const focus = await readCardFocus(page);
    midActionPng = await page.screenshot({ type: 'png' });
    midActionPng.cardFocus = focus;
  }
  return midActionPng;
}

// Runs in the page before first paint: hides menus, HUDs and touch pads for clean pictures.
const hidePreviewUi = () => {
  try {
    // Card pictures show the 3D version of Touge even though this browser renders on the CPU.
    window.__NEXORA_FORCE_WEBGL = true;
    document.documentElement.setAttribute('data-preview-mode', 'true');
    const injectPreviewCss = () => {
      if (document.getElementById('nexora-preview-hide-ui')) return;
      const style = document.createElement('style');
      style.id = 'nexora-preview-hide-ui';
      style.textContent = `
        [data-preview-mode="true"] #hud,
        [data-preview-mode="true"] #hud-layer,
        [data-preview-mode="true"] #hud-stack,
        [data-preview-mode="true"] #hud-dock,
        [data-preview-mode="true"] #ui-hud,
        [data-preview-mode="true"] .hud,
        [data-preview-mode="true"] .hud-bar,
        [data-preview-mode="true"] .hud-header,
        [data-preview-mode="true"] .hud-dock,
        [data-preview-mode="true"] .hud-panel,
        [data-preview-mode="true"] .hud-top,
        [data-preview-mode="true"] .hud-scoreboard,
        [data-preview-mode="true"] .hud-pill,
        [data-preview-mode="true"] .hud-buttons,
        [data-preview-mode="true"] .hud-actions,
        [data-preview-mode="true"] .hud-btn-group,
        [data-preview-mode="true"] .hud-controls,
        [data-preview-mode="true"] .hud-stats,
        [data-preview-mode="true"] .hud-stats-group,
        [data-preview-mode="true"] .stats-bar,
        [data-preview-mode="true"] .top-bar,
        [data-preview-mode="true"] .controls-bar,
        [data-preview-mode="true"] #controls,
        [data-preview-mode="true"] #control-panel,
        [data-preview-mode="true"] #controls-dock,
        [data-preview-mode="true"] .ability-bar,
        [data-preview-mode="true"] #abilityBar,
        [data-preview-mode="true"] .action-bar,
        [data-preview-mode="true"] #action-bar,
        [data-preview-mode="true"] #playbookOverlay,
        [data-preview-mode="true"] #playSelect,
        [data-preview-mode="true"] #fgOverlay,
        [data-preview-mode="true"] #boss-bar,
        [data-preview-mode="true"] #bossHud,
        [data-preview-mode="true"] #nitro-container,
        [data-preview-mode="true"] #gauntlet-pill,
        [data-preview-mode="true"] #shared-challenge-banner,
        [data-preview-mode="true"] #shared-puzzle-banner,
        [data-preview-mode="true"] #mobile-controls,
        [data-preview-mode="true"] #touch-thumbstick-zone,
        [data-preview-mode="true"] #touchControls,
        [data-preview-mode="true"] .touch-controls,
        [data-preview-mode="true"] .mobile-controls,
        [data-preview-mode="true"] .dpad,
        [data-preview-mode="true"] .modal-overlay,
        [data-preview-mode="true"] .overlay-modal,
        [data-preview-mode="true"] .screen-overlay,
        [data-preview-mode="true"] #start-modal,
        [data-preview-mode="true"] #startModal,
        [data-preview-mode="true"] #modal-start,
        [data-preview-mode="true"] #overlay,
        [data-preview-mode="true"] .overlay {
          opacity: 0 !important;
          visibility: hidden !important;
          pointer-events: none !important;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    };
    injectPreviewCss();
    document.addEventListener('DOMContentLoaded', injectPreviewCss, { once: true });
  } catch (_) {}
};

async function captureGame(browser, helperPage, baseUrl, game, durationScale = 1.0) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `nexora-preview-${game.id}-`));
  const webmDest = path.join(PREVIEWS_DIR, `${game.id}.webm`);
  const thumbStdDest = path.join(THUMBS_DIR, `${game.id}.webp`);
  const thumbLgDest = path.join(THUMBS_DIR, `${game.id}-lg.webp`);

  let context = null;
  let page = null;

  try {
    context = await browser.newContext({
      viewport: { width: 480, height: 360 },
      // Card pictures are cut from a screenshot of this page; at 2x the 800x600 picture is
      // drawn from real pixels instead of being scaled up from about 370x280.
      // Close-up games keep about a third of the frame, so they are shot at 4x to stay sharp.
      deviceScaleFactor: CLOSE_UP_CARD_GAMES.has(game.id) ? 4 : 2,
      recordVideo: { dir: tempDir, size: { width: 360, height: 270 } }
    });
    // Hide all menus/HUDs via ?preview=1 + [data-preview-mode="true"] BEFORE first paint so video has 0 Start Menu / button-bar frames
    await context.addInitScript(hidePreviewUi);
    page = await context.newPage();

    const gameUrl = `${baseUrl}/games/active/${game.id}/index.html?preview=1`;
    await page.goto(gameUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(180);

    await triggerActiveGameplay(page);
    await page.waitForTimeout(220);
    const midActionPng = await simulateActiveGameplayAndCaptureMidFrame(page, durationScale);

    const stdWebp = await encodeCroppedWebp(helperPage, midActionPng, 400, 300, 40 * 1024);
    const lgWebp = await encodeCroppedWebp(helperPage, midActionPng, 800, 600, 80 * 1024);

    fs.writeFileSync(thumbStdDest, stdWebp);
    fs.writeFileSync(thumbLgDest, lgWebp);

    const video = page.video();
    await page.close();
    page = null;
    await context.close();
    context = null;

    if (!video) {
      throw new Error(`No video handle created for ${game.id}`);
    }
    const recordedPath = await video.path();
    fs.copyFileSync(recordedPath, webmDest);

    const webmBuf = fs.readFileSync(webmDest);
    if (!isValidWebm(webmBuf)) {
      throw new Error(`Invalid WebM header for ${game.id}`);
    }
    // Raw recordings may be heavy: scripts/trim-previews.py cuts and compresses them before they ship.
    if (webmBuf.length <= 4096 || webmBuf.length >= 4000000) {
      throw new Error(`WebM size out of bounds for ${game.id}: ${webmBuf.length} bytes`);
    }

    return {
      id: game.id,
      webmBytes: webmBuf.length,
      thumbBytes: stdWebp.length,
      thumbLgBytes: lgWebp.length
    };
  } finally {
    if (page) await page.close().catch(() => {});
    if (context) await context.close().catch(() => {});
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

// Home-page banner picture: the game running in a wide 16:9 window, whole frame, no zoom.
async function captureHero(browser, helperPage, baseUrl, game) {
  const dest = path.join(HERO_DIR, `${game.id}.webp`);
  let context = null;
  try {
    context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: HERO_SIZE.width / 1280
    });
    await context.addInitScript(hidePreviewUi);
    const page = await context.newPage();
    await page.goto(`${baseUrl}/games/active/${game.id}/index.html?preview=1`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(250);
    await triggerActiveGameplay(page);
    await page.waitForTimeout(250);
    const png = await simulateActiveGameplayAndCaptureMidFrame(page, 1.0);
    const webp = await encodeCroppedWebp(helperPage, png, HERO_SIZE.width, HERO_SIZE.height, HERO_MAX_BYTES, { frame: 1, nx: 0.5, ny: 0.5 });
    fs.writeFileSync(dest, webp);
    return { id: game.id, bytes: webp.length };
  } finally {
    if (context) await context.close().catch(() => {});
  }
}

async function verifyOutputs(games) {
  const failures = [];
  for (const game of games) {
    const webmPath = path.join(PREVIEWS_DIR, `${game.id}.webm`);
    const thumbPath = path.join(THUMBS_DIR, `${game.id}.webp`);
    const thumbLgPath = path.join(THUMBS_DIR, `${game.id}-lg.webp`);

    if (!fs.existsSync(webmPath)) {
      failures.push(`Missing ${webmPath}`);
    } else {
      const buf = fs.readFileSync(webmPath);
      if (!isValidWebm(buf) || buf.length <= 4096 || buf.length >= 4000000) {
        failures.push(`Invalid WebM ${webmPath} (${buf.length} bytes)`);
      }
    }

    if (!fs.existsSync(thumbPath)) {
      failures.push(`Missing ${thumbPath}`);
    } else {
      const buf = fs.readFileSync(thumbPath);
      if (!isValidWebp(buf) || buf.length <= 512 || buf.length >= 40 * 1024) {
        failures.push(`Invalid std WebP ${thumbPath} (${buf.length} bytes)`);
      }
    }

    if (!fs.existsSync(thumbLgPath)) {
      failures.push(`Missing ${thumbLgPath}`);
    } else {
      const buf = fs.readFileSync(thumbLgPath);
      if (!isValidWebp(buf) || buf.length <= 512 || buf.length >= 80 * 1024) {
        failures.push(`Invalid lg WebP ${thumbLgPath} (${buf.length} bytes)`);
      }
    }
  }

  if (failures.length > 0) {
    throw new Error(`Verification failed:\n${failures.join('\n')}`);
  }
}

async function main() {
  if (!Array.isArray(GAMES_DATABASE) || GAMES_DATABASE.length === 0) {
    throw new Error(`Expected curated games in GAMES_DATABASE, got ${GAMES_DATABASE?.length}`);
  }

  fs.mkdirSync(PREVIEWS_DIR, { recursive: true });
  fs.mkdirSync(THUMBS_DIR, { recursive: true });

  const { server, baseUrl } = await startStaticServer(ROOT_DIR);
  const browser = await chromium.launch({ headless: true });
  const helperContext = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const helperPage = await helperContext.newPage();
  await helperPage.setContent('<!doctype html><html><body></body></html>');

  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const onlySet = onlyArg
    ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
    : null;
  const targetGames = onlySet ? GAMES_DATABASE.filter((g) => onlySet.has(g.id)) : GAMES_DATABASE;

  console.log(`Serving ${ROOT_DIR} at ${baseUrl}`);

  if (process.argv.includes('--hero')) {
    fs.mkdirSync(HERO_DIR, { recursive: true });
    try {
      for (const game of targetGames) {
        const stats = await captureHero(browser, helperPage, baseUrl, game);
        console.log(`hero ${stats.id.padEnd(20)} ${(stats.bytes / 1024).toFixed(1)}KB`);
      }
    } finally {
      await helperContext.close().catch(() => {});
      await browser.close().catch(() => {});
      await new Promise((resolve) => server.close(resolve));
    }
    return;
  }

  console.log(`Capturing ${targetGames.length} games -> WebM previews & zoomed WebP thumbnails...`);

  try {
    for (let i = 0; i < targetGames.length; i++) {
      const game = targetGames[i];
      const stats = await captureGame(browser, helperPage, baseUrl, game);
      console.log(
        `[${String(i + 1).padStart(2, '0')}/${String(targetGames.length).padStart(2, '0')}] ${stats.id.padEnd(20)} ` +
          `webm=${(stats.webmBytes / 1024).toFixed(1)}KB ` +
          `webp=${(stats.thumbBytes / 1024).toFixed(1)}KB ` +
          `lg=${(stats.thumbLgBytes / 1024).toFixed(1)}KB`
      );
    }

    await verifyOutputs(targetGames);
    console.log(`Verified ${targetGames.length} .webm previews and ${targetGames.length * 2} .webp thumbnails successfully.`);
  } finally {
    await helperContext.close().catch(() => {});
    await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('capture-previews failed:', err);
  process.exit(1);
});
