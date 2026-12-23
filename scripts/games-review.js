/**
 * Built-in games review: opens every game in the catalog in a real browser, on a computer-sized
 * window and on a phone, plays it for a few seconds with real input, and records what a player
 * would see: the title screen, gameplay, the frame rate, and any errors.
 *
 *   npm run build && node scripts/games-review.js            (screenshots in games-review-results/)
 *   NEXORA_AUDIT_INLINE=1 node scripts/games-review.js       (also prints them into the log for CI)
 *   GAMES=neon-knight,water-sort node scripts/games-review.js (only some games)
 *   BROWSER=webkit node scripts/games-review.js               (Safari's engine; or firefox)
 *
 * It fails only when a game throws errors or never draws anything, because how good a game looks
 * is judged from the screenshots, not by a script.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENGINE, launchBrowser } from './lib/engine.js';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'games-review-results');
const INLINE = process.env.NEXORA_AUDIT_INLINE === '1';
const ONLY = (process.env.GAMES || '').split(',').map(s => s.trim()).filter(Boolean);
// GAMES_LANGS=de,ar,ja plays the games in those languages instead, on a small phone
const LANGS = (process.env.GAMES_LANGS || '').split(',').map(s => s.trim()).filter(Boolean);
const PORT = Number(process.env.GAMES_REVIEW_PORT || 8811);
const ORIGIN = `http://127.0.0.1:${PORT}`;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json'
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

let shotIndex = 0;
async function shot(page, name) {
  shotIndex += 1;
  const file = `${String(shotIndex).padStart(2, '0')}-${name}`;
  await page.screenshot({ path: path.join(outDir, `${file}.png`) }).catch(() => {});
  if (INLINE) {
    const buf = await page.screenshot({ type: 'jpeg', quality: 45 }).catch(() => null);
    if (buf) {
      log(`=====INLINE-JPEG ${file} BEGIN=====`);
      log(buf.toString('base64'));
      log(`=====INLINE-JPEG ${file} END=====`);
    }
  }
}

async function measureFps(page) {
  return page.evaluate(() => new Promise(resolve => {
    const deltas = [];
    let last = performance.now();
    function tick(now) {
      deltas.push(now - last);
      last = now;
      if (deltas.length < 90) requestAnimationFrame(tick);
      else {
        const sorted = deltas.slice(5).sort((a, b) => a - b);
        const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
        resolve({ fps: Math.round(1000 / avg), p95: Math.round(sorted[Math.floor(sorted.length * 0.95)]) });
      }
    }
    requestAnimationFrame(tick);
  })).catch(() => ({ fps: 0, p95: 0 }));
}

/** Whether the screen shows a real picture: a flat or empty frame compresses to a tiny JPEG. */
async function screenDetail(page) {
  const buf = await page.screenshot({ type: 'jpeg', quality: 60 }).catch(() => null);
  return buf ? Math.round(buf.length / 1024) : 0;
}

/** Presses the usual "start" inputs, then plays with the keys the game lists. */
const START_WORDS = /^(play|start|launch|enter|serve|dive|descend|race|begin|tap to play|new game|continue)/i;

/** Presses the game's own start button when one is visible, the way a player would. */
async function pressStart(page, { touch = false, words = START_WORDS.source } = {}) {
  const handle = await page.evaluateHandle((pattern) => {
    const re = new RegExp(pattern, 'i');
    return [...document.querySelectorAll('button, [role="button"], a')].find(el => {
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return r.width > 20 && r.height > 14 && style.visibility !== 'hidden' && style.display !== 'none'
        && Number(style.opacity) > 0.2 && re.test((el.textContent || '').replace(/\u200f/g, '').trim());
    }) || null;
  }, words).catch(() => null);
  const el = handle && handle.asElement();
  if (!el) return false;
  const box = await el.boundingBox().catch(() => null);
  if (!box) return false;
  if (touch) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
  return true;
}

async function play(page, game, { touch = false, words } = {}) {
  const box = page.viewportSize();
  const cx = box.width / 2;
  const cy = box.height / 2;
  if (await pressStart(page, { touch, words })) {
    await page.waitForTimeout(700);
    await pressStart(page, { touch, words });
    await page.waitForTimeout(500);
  }
  if (touch) {
    await page.touchscreen.tap(cx, cy).catch(() => {});
    await page.waitForTimeout(500);
    await page.touchscreen.tap(cx, cy + box.height * 0.15).catch(() => {});
    await page.waitForTimeout(400);
    for (let i = 0; i < 6; i++) {
      await page.touchscreen.tap(cx + (i % 2 ? 80 : -80), cy + 60).catch(() => {});
      await page.waitForTimeout(250);
    }
    return;
  }
  await page.mouse.click(cx, cy).catch(() => {});
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter').catch(() => {});
  await page.waitForTimeout(300);
  await page.keyboard.press('Space').catch(() => {});
  await page.waitForTimeout(500);
  const keys = (game.controls?.keyboard || []).join(' ');
  const steer = /Arrow|WASD|A\/D/i.test(keys) || game.category === 'racing' || game.category === 'action';
  if (steer) {
    for (const [key, ms] of [['ArrowUp', 700], ['ArrowRight', 500], ['ArrowLeft', 500], ['ArrowUp', 600], ['Space', 120], ['ArrowRight', 400]]) {
      await page.keyboard.down(key);
      await page.waitForTimeout(ms);
      await page.keyboard.up(key);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      await page.mouse.click(cx + (i - 3) * 60, cy + ((i % 3) - 1) * 70).catch(() => {});
      await page.waitForTimeout(350);
    }
  }
}

async function reviewGame(browser, game) {
  const problems = [];
  const result = { id: game.id, title: game.title };
  const watch = (page, label) => {
    page.on('pageerror', e => problems.push(`${label}: ${String(e.message || e).slice(0, 200)}`));
    // Firefox reports promises that were still open when this check closes the page
    page.on('console', m => { if (m.type() === 'error' && !/Navigated away from page/.test(m.text())) problems.push(`${label} console: ${m.text().slice(0, 200)}`); });
  };

  const desk = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await desk.newPage();
  watch(p, 'desktop');
  await p.goto(`${ORIGIN}${game.src}`, { waitUntil: 'load' });
  await p.waitForTimeout(1800);
  await shot(p, `${game.id}-title`);
  result.title_kb = await screenDetail(p);
  await play(p, game);
  await p.waitForTimeout(600);
  await shot(p, `${game.id}-play`);
  problems.push(...await stillOnStart(p, 'desktop'));
  result.play_kb = await screenDetail(p);
  result.fps = await measureFps(p);
  // Shared screens: show the game's own level picker and a sample end card, themed by the game.
  const hasScreens = await p.evaluate(() => Boolean(window.NexoraScreens)).catch(() => false);
  if (hasScreens) {
    const openedLevels = await p.evaluate(() => {
      if (typeof window.openLevelSelect !== 'function') return false;
      window.openLevelSelect();
      return window.NexoraScreens.isOpen();
    }).catch(() => false);
    if (openedLevels) {
      await p.waitForTimeout(700);
      await shot(p, `${game.id}-levels`);
      await p.evaluate(() => window.NexoraScreens.close(true)).catch(() => {});
    }
    await p.evaluate(() => window.NexoraScreens.end({
      outcome: 'win', kicker: 'Sample end card', title: 'Level complete', line: 'Cleared with time to spare',
      stars: 3, score: 12480, best: 9020, newBest: true,
      stats: [['Time', '1:42'], ['Combo', 'x8']],
      primary: { label: 'Next level', run: () => {} },
      secondary: [{ label: 'Replay', run: () => {} }]
    })).catch(() => {});
    await p.waitForTimeout(2200);
    await shot(p, `${game.id}-end`);
  }
  await desk.close();

  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
  });
  const m = await phone.newPage();
  watch(m, 'phone');
  await m.goto(`${ORIGIN}${game.src}`, { waitUntil: 'load' });
  await m.waitForTimeout(1500);
  await play(m, game, { touch: true });
  await m.waitForTimeout(500);
  await shot(m, `${game.id}-phone`);
  problems.push(...await cutButtons(m, 'phone'), ...await stillOnStart(m, 'phone'));
  // The pause menu on a phone, where the Music switch sits beside Sound.
  // A short run can be over by now: pausing means something only while a run is on, so start the next one.
  const restarted = await m.evaluate(async () => {
    const again = [...document.querySelectorAll('button')].find((b) => b.getClientRects().length > 0
      && getComputedStyle(b).visibility !== 'hidden' && /^(play again|try again|retry)$/i.test((b.textContent || '').trim()));
    // A card does not take a press in its first moment
    if (again) {
      await new Promise((done) => setTimeout(done, 400));
      again.click();
    }
    return Boolean(again);
  }).catch(() => false);
  if (restarted) await m.waitForTimeout(1200);
  const paused = await m.evaluate(() => {
    const seen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const btn = [...document.querySelectorAll('button, [role="button"]')]
      .find((b) => seen(b) && /^(pause|menu \(esc\))$/i.test((b.getAttribute('aria-label') || b.textContent || '').trim()));
    if (!btn) return 'no pause button';
    btn.click();
    return 'opened';
  }).catch((e) => String(e.message || e));
  await m.waitForTimeout(700);
  result.music = await m.evaluate(() => {
    const b = document.getElementById('nx-music-btn');
    if (!b) return 'none';
    return b.getClientRects().length ? `shown "${b.textContent.trim()}"` : 'hidden';
  }).catch(() => 'unknown');
  // A pause button that opens nothing is a dead button: a Resume control must be on screen.
  if (paused === 'opened') {
    const resumable = await m.evaluate(() => [...document.querySelectorAll('button, [role="button"]')].some((b) => {
      const r = b.getBoundingClientRect();
      const inView = r.width > 0 && r.right <= innerWidth + 1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.top >= -1;
      return inView && getComputedStyle(b).visibility !== 'hidden' && /^(resume|continue|keep playing|back to (the )?game)/i.test((b.textContent || '').trim());
    })).catch(() => false);
    // A run can also end in the moment before Pause is pressed: then its end card is what shows.
    // The card waits for the fall to finish, so give it a moment.
    if (!resumable) await m.waitForTimeout(1600);
    const ended = !resumable && await m.evaluate(() => !!document.querySelector('.nx-screen--end')).catch(() => false);
    if (!resumable && !ended) problems.push('phone: Pause opened no menu with a Resume button');
  }
  result.pause = paused;
  await shot(m, `${game.id}-pause`);
  // Leaving from the pause menu must land on the start screen, ready to play.
  if (paused === 'opened') {
    const left = await m.evaluate(() => {
      const shown = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length > 0);
      const named = (re) => shown.find((x) => re.test((x.textContent || '').trim()));
      const b = named(/^(main )?menu$/i) || named(/^(change track|levels)$/i);
      if (!b) return 'no way back';
      const label = b.textContent.trim();
      b.click();
      return label;
    }).catch((e) => String(e.message || e));
    result.menu = left;
    if (left === 'no way back') problems.push('phone: the pause menu has no way back to the start screen');
    else {
      await m.waitForTimeout(1800);
      const ready = await m.evaluate(() => [...document.querySelectorAll('button')].some((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.top < innerHeight && r.bottom > 0 && getComputedStyle(b).visibility !== 'hidden' && !b.disabled;
      })).catch(() => false);
      if (!ready) problems.push(`phone: "${left}" in the pause menu left no button on screen`);
      await shot(m, `${game.id}-menu`);
    }
  }
  await phone.close();

  // The same start screen and play on a phone held sideways, a small old phone and a tablet both ways,
  // at the size the portal's game frame has there.
  const sizes = [['side', 788, 382], ['small', 360, 590]];
  if (ENGINE === 'chromium') sizes.push(['tablet', 1024, 690], ['tablet-up', 768, 930]);
  for (const [name, width, height] of sizes) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
    const s = await ctx.newPage();
    watch(s, name);
    await s.goto(`${ORIGIN}${game.src}`, { waitUntil: 'load' });
    await s.waitForTimeout(1200);
    problems.push(...await cutButtons(s, `${name} start`));
    await shot(s, `${game.id}-${name}-start`);
    await play(s, game, { touch: true });
    await s.waitForTimeout(400);
    await shot(s, `${game.id}-${name}`);
    problems.push(...await cutButtons(s, `${name} play`), ...await stillOnStart(s, `${name} play`));
    await ctx.close();
  }

  result.problems = problems;
  const drew = result.play_kb > 12;
  result.ok = problems.length === 0 && drew;
  return result;
}

/** After pressing Play, a Play button still in reach means that the press did nothing. */
async function stillOnStart(page, where) {
  const stuck = await page.evaluate(() => [...document.querySelectorAll('button')].some((b) => {
    if (!/^play$/i.test((b.textContent || '').trim())) return false;
    const r = b.getBoundingClientRect();
    if (r.width === 0 || getComputedStyle(b).visibility === 'hidden') return false;
    for (let p = b; p; p = p.parentElement) if (Number(getComputedStyle(p).opacity) <= 0.2) return false;
    return r.top < innerHeight && r.bottom > 0;
  })).catch(() => false);
  return stuck ? [`${where}: the Play button did not start the game`] : [];
}

/** Buttons that run off the edge of the screen, where a thumb cannot reach them. */
async function cutButtons(page, where) {
  const found = await page.evaluate(() => {
    // A button inside a list that scrolls may rest below the edge; one that cannot be reached may not.
    const scrolls = (el) => {
      for (let p = el; p; p = p.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 2) return true;
      }
      return false;
    };
    const say = (b) => `${b.id || b.className || 'button'} "${(b.textContent || '').trim().slice(0, 20)}"`;
    const shown = [...document.querySelectorAll('button')].filter((b) => {
      const r = b.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.right <= 0 || r.left >= innerWidth || r.top >= innerHeight || r.bottom <= 0) return false; // parked helpers sit far outside on purpose
      if (getComputedStyle(b).visibility === 'hidden') return false;
      for (let p = b; p; p = p.parentElement) if (Number(getComputedStyle(p).opacity) <= 0.2) return false;
      return true;
    });
    const out = [];
    for (const b of shown) {
      const r = b.getBoundingClientRect();
      if (r.right > innerWidth + 2 || r.left < -2 || ((r.bottom > innerHeight + 2 || r.top < -2) && !scrolls(b.parentElement))) {
        out.push(`${say(b)} runs off the screen (${Math.round(r.left)}..${Math.round(r.right)}, ${Math.round(r.top)}..${Math.round(r.bottom)})`);
      }
    }
    return out;
  }).catch(() => []);
  return found.map((f) => `${where}: ${f}`);
}

/** Words that do not fit the button or label they stand in. */
async function cutWords(page, where) {
  const found = await page.evaluate(() => [...document.querySelectorAll('button, [class*="chip"], [class*="hint"], [class*="tagline"], h1, h2, h3, label, dt, dd')].filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 2 || r.height <= 2 || r.left >= innerWidth || r.top >= innerHeight || r.right <= 0 || r.bottom <= 0) return false;
    if (!(el.textContent || '').trim() || getComputedStyle(el).visibility === 'hidden') return false;
    for (let p = el; p; p = p.parentElement) if (Number(getComputedStyle(p).opacity) <= 0.2) return false;
    return getComputedStyle(el).display !== 'inline';
  }).map((el) => {
    // The words themselves, not a shine or shadow that is wider than its button on purpose
    const r = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    let over = 0;
    const it = document.createTreeWalker(el, 4);
    for (let n = it.nextNode(); n; n = it.nextNode()) {
      if (!n.nodeValue.trim()) continue;
      if (n.parentElement && getComputedStyle(n.parentElement).textOverflow === 'ellipsis') continue; // shortened on purpose
      range.selectNodeContents(n);
      for (const w of range.getClientRects()) {
        over = Math.max(over, w.right - r.right, r.left - w.left, w.right - innerWidth, -w.left);
      }
    }
    return over > 3 ? `${el.id || el.className || el.tagName} "${(el.textContent || '').trim().slice(0, 40)}" runs ${Math.round(over)}px past its edge` : '';
  }).filter(Boolean)).catch(() => []);
  return found.map((f) => `${where}: ${f}`);
}

/** The game in the player's language on a small phone: it starts, its words fit, and little stays in English. */
async function reviewLanguages(browser, game) {
  const problems = [];
  const left = new Set();
  for (const lang of LANGS) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    p.on('pageerror', e => problems.push(`${lang}: ${String(e.message || e).slice(0, 200)}`));
    p.on('console', m => { if (m.type() === 'error') problems.push(`${lang} console: ${m.text().slice(0, 200)}`); });
    await p.goto(`${ORIGIN}${game.src}${game.src.includes('?') ? '&' : '?'}lang=${lang}&langlog=1`, { waitUntil: 'load' });
    await p.waitForTimeout(1300);
    const word = await p.evaluate(() => (window.NexoraLang ? window.NexoraLang.t('Play').replace(/\u200f/g, '') : 'Play'));
    if (word === 'Play') problems.push(`${lang}: the word list did not load`);
    problems.push(...await cutButtons(p, `${lang} start`), ...await cutWords(p, `${lang} start`));
    await shot(p, `${game.id}-${lang}-start`);
    await play(p, game, { touch: true, words: `^${word}$` });
    await p.waitForTimeout(400);
    await shot(p, `${game.id}-${lang}`);
    problems.push(...await cutButtons(p, `${lang} play`), ...await cutWords(p, `${lang} play`));
    const still = await p.evaluate((w) => [...document.querySelectorAll('button')].some((b) => {
      const r = b.getBoundingClientRect();
      if ((b.textContent || '').replace(/\u200f/g, '').trim() !== w || r.width === 0 || r.top >= innerHeight) return false;
      for (let q = b; q; q = q.parentElement) if (Number(getComputedStyle(q).opacity) <= 0.2 || getComputedStyle(q).visibility === 'hidden') return false;
      return true;
    }), word).catch(() => false);
    if (still) problems.push(`${lang}: the start button did not start the game`);
    // Pause, the way a player opens it on a phone, for the words of the pause menu
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /pause|^menuBtn icon-btn/i.test(x.id + ' ' + x.className)); if (b) b.click(); }).catch(() => {});
    await p.waitForTimeout(700);
    await shot(p, `${game.id}-${lang}-pause`);
    problems.push(...await cutButtons(p, `${lang} pause`), ...await cutWords(p, `${lang} pause`));
    (await p.evaluate(() => [...((window.NexoraLang && window.NexoraLang.missed) || [])]).catch(() => [])).forEach((t) => left.add(t));
    await ctx.close();
  }
  return { id: game.id, title: game.title, ok: problems.length === 0, problems, left: [...left] };
}

async function main() {
  if (!fs.existsSync(distDir)) throw new Error('Run npm run build first.');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const server = await startServer();
  const browser = await launchBrowser();
  // This machine paints slowly; the pictures should show what a phone shows
  const plainContext = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const context = await plainContext(options);
    await context.addInitScript(() => { window.__NEXORA_FIXED_SHARPNESS = true; });
    return context;
  };
  const games = GAMES_DATABASE.filter(g => !ONLY.length || ONLY.includes(g.id));
  const results = [];
  if (LANGS.length) {
    for (const game of games) {
      const r = await reviewLanguages(browser, game).catch((err) => ({ id: game.id, ok: false, problems: [String(err.message || err)], left: [] }));
      results.push(r);
      log(`${r.ok ? 'OK  ' : 'BAD '} ${r.id}  ${LANGS.join(', ')}${r.problems.length ? `  problems: ${r.problems.slice(0, 8).join(' | ')}` : ''}`);
      if (r.left.length) log(`      still English: ${JSON.stringify(r.left)}`);
    }
  }
  for (const game of LANGS.length ? [] : games) {
    try {
      const r = await reviewGame(browser, game);
      results.push(r);
      log(`${r.ok ? 'OK  ' : 'BAD '} ${game.id}  fps=${r.fps?.fps} p95=${r.fps?.p95}ms  detail title=${r.title_kb}KB play=${r.play_kb}KB  pause=${r.pause} music=${r.music}${r.problems.length ? `  problems: ${r.problems.slice(0, 3).join(' | ')}` : ''}`);
    } catch (err) {
      results.push({ id: game.id, ok: false, problems: [String(err.message || err)] });
      log(`BAD  ${game.id}  ${String(err.message || err).split('\n')[0]}`);
    }
  }
  await browser.close();
  server.close();
  fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(results, null, 2));
  const bad = results.filter(r => !r.ok);
  log(`\n${results.length - bad.length}/${results.length} games ran cleanly.`);
  process.exit(bad.length ? 1 : 0);
}

main().catch(err => { console.error(err); process.exit(1); });
