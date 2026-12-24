/**
 * Feel clips: records a short gameplay clip of some built-in games with their real sound, so the
 * music, hit sounds and screen effects can be judged by eye and ear, not only by tests.
 *
 *   npm run build && node scripts/feel-clips.js                (clips in feel-clips/)
 *   NEXORA_AUDIT_INLINE=1 node scripts/feel-clips.js           (also prints them into the log for CI)
 *   GAMES=stickman-rope,grid-overload node scripts/feel-clips.js
 *   SOUND_ONLY=1 node scripts/feel-clips.js                    (every game, sound without the picture:
 *                                                               to compare how loud they are)
 *
 * The browser records the picture. The sound is taken from the game's own audio graph: every node
 * the game connects to its speakers is also connected to a recorder inside the page. ffmpeg then
 * joins the two. It reports how loud each clip is, so a silent clip shows up in the log.
 * It never fails the build: it only produces media to look at and listen to.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'feel-clips');
const INLINE = process.env.NEXORA_AUDIT_INLINE === '1';
const SOUND_ONLY = process.env.SOUND_ONLY === '1';
const DEFAULT_GAMES = ['stickman-rope', 'grid-overload', 'cyber-drifter-2099', 'quantum-pinball', 'glitch-dungeon', 'water-sort'];
const ONLY = (process.env.GAMES || '').split(',').map(s => s.trim()).filter(Boolean);
const PORT = Number(process.env.FEEL_CLIPS_PORT || 8812);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const SIZE = { width: 960, height: 540 };
const PLAY_MS = Number(process.env.PLAY_MS || 14000);
/** A racing clip runs long enough to show more than one lap. */
const PLAY_MS_FOR = { 'cyber-drifter-2099': 34000 };

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.wasm': 'application/wasm'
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

/**
 * Runs in the page before any game code: mirrors everything sent to the speakers into a recorder.
 * A page can hold more than one audio context (the shared SDK makes its own), so each gets one.
 */
function tapAudio() {
  const connect = AudioNode.prototype.connect;
  const taps = new Map();
  window.__nxClip = { tracks: [], cues: [], notes: [] };
  AudioNode.prototype.connect = function (dest, ...rest) {
    const out = connect.call(this, dest, ...rest);
    try {
      if (typeof AudioDestinationNode !== 'undefined' && dest instanceof AudioDestinationNode) {
        const ctx = this.context;
        let tap = taps.get(ctx);
        if (!tap) {
          tap = ctx.createMediaStreamDestination();
          taps.set(ctx, tap);
          const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) || '';
          const rec = new MediaRecorder(tap.stream, type ? { mimeType: type, audioBitsPerSecond: 128000 } : {});
          const track = { rec, chunks: [], bytes: 0, started: Date.now() };
          rec.ondataavailable = e => { if (e.data && e.data.size) { track.chunks.push(e.data); track.bytes += e.data.size; } };
          rec.onerror = e => window.__nxClip.notes.push('recorder error ' + String(e.error && e.error.name));
          rec.start(250);
          window.__nxClip.tracks.push(track);
        }
        connect.call(this, tap);
      }
    } catch (e) { window.__nxClip.notes.push(String(e && e.message || e).slice(0, 160)); }
    return out;
  };
}

async function pressStart(page) {
  const handle = await page.evaluateHandle(() => {
    const re = /^(play|start|launch|enter|serve|dive|descend|race|begin|tap to play|new game|continue)/i;
    return [...document.querySelectorAll('button, [role="button"], a')].find(el => {
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return r.width > 20 && r.height > 14 && style.visibility !== 'hidden' && style.display !== 'none'
        && Number(style.opacity) > 0.2 && re.test((el.textContent || '').trim());
    }) || null;
  }).catch(() => null);
  const el = handle && handle.asElement();
  if (!el) return false;
  const box = await el.boundingBox().catch(() => null);
  if (!box) return false;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
  return true;
}

async function hold(page, key, ms) {
  await page.keyboard.down(key).catch(() => {});
  await page.waitForTimeout(ms);
  await page.keyboard.up(key).catch(() => {});
}

/** A few seconds of play per game, with the inputs its own controls list. */
const PLANS = {
  'stickman-rope': async (page, until) => {
    while (Date.now() < until) {
      await page.mouse.move(SIZE.width * 0.6, SIZE.height * 0.4);
      await page.mouse.down();
      await page.waitForTimeout(650);
      await page.mouse.up();
      await page.waitForTimeout(420);
    }
  },
  'grid-overload': async (page, until) => {
    const seq = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
    let i = 0;
    while (Date.now() < until) {
      await hold(page, seq[i++ % 4], 650);
      if (i % 6 === 0) await page.keyboard.press('1').catch(() => {});
    }
  },
  // Drives like a player would: follows the racing line, drifts through tight corners and uses nitro
  // on straights. Reads the game's own track and car, and only presses the same inputs the keys do.
  'cyber-drifter-2099': async (page, until) => {
    const ok = await page.evaluate(() => {
      /* global car, input, TRACK_WAYPOINTS, nitroCharge, gameState */
      if (typeof car === 'undefined' || typeof input === 'undefined' || typeof TRACK_WAYPOINTS === 'undefined') return false;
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
      return true;
    }).catch(() => false);
    if (!ok) return PLANS.default(page, until);
    while (Date.now() < until) await page.waitForTimeout(250);
    await page.evaluate(() => clearInterval(window.__nxPilot)).catch(() => {});
  },
  'cyber-drifter-2099-keys': async (page, until) => {
    await page.keyboard.down('ArrowUp');
    let i = 0;
    while (Date.now() < until) {
      await hold(page, i % 2 ? 'ArrowLeft' : 'ArrowRight', 420);
      if (i % 3 === 0) await hold(page, 'Shift', 300);
      if (i % 4 === 1) await hold(page, 'Space', 260);
      i += 1;
    }
    await page.keyboard.up('ArrowUp');
  },
  'quantum-pinball': async (page, until) => {
    await hold(page, 'Space', 1100);
    let i = 0;
    while (Date.now() < until) {
      await hold(page, i % 2 ? 'ArrowLeft' : 'ArrowRight', 140);
      await page.waitForTimeout(260);
      if (i % 8 === 7) await hold(page, 'Space', 900);
      i += 1;
    }
  },
  'glitch-dungeon': async (page, until) => {
    while (Date.now() < until) {
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(380);
      await page.keyboard.press('Space').catch(() => {});
      await page.waitForTimeout(420);
      await page.keyboard.up('ArrowRight');
      await page.waitForTimeout(120);
    }
  },
  default: async (page, until) => {
    let i = 0;
    while (Date.now() < until) {
      if (SOUND_ONLY) {
        // A bit of everything the games listen to: a drag, the arrows and the action keys.
        const x = SIZE.width * (0.3 + 0.08 * (i % 5));
        await page.mouse.move(x, SIZE.height * 0.4);
        await page.mouse.down();
        await page.mouse.move(SIZE.width - x, SIZE.height * 0.62, { steps: 4 });
        await page.mouse.up();
        await hold(page, i % 2 ? 'ArrowLeft' : 'ArrowRight', 260);
        await hold(page, ['Space', 'ArrowUp', 'KeyJ', 'ArrowDown'][i % 4], 180);
      }
      await page.mouse.click(SIZE.width * (0.2 + 0.12 * (i % 6)), SIZE.height * (0.45 + 0.1 * (i % 3))).catch(() => {});
      await page.waitForTimeout(420);
      i += 1;
    }
  }
};

function describeLoudness(file) {
  const res = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  const text = `${res.stdout || ''}${res.stderr || ''}`;
  const mean = /mean_volume: (-?[\d.]+) dB/.exec(text);
  const max = /max_volume: (-?[\d.]+) dB/.exec(text);
  return mean ? `mean ${mean[1]} dB, peak ${max ? max[1] : '?'} dB` : 'no audio stream';
}

/**
 * How hard the picture flickers: the most light-to-dark swings within one second in any patch of the
 * screen (WCAG 2.3.1: no more than three flashes, so six swings, in a patch larger than 1/36 of it).
 */
function describeFlicker(file) {
  const W = 6, H = 4;
  const res = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-vf', `fps=30,scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 });
  const px = res.stdout;
  if (!px || !px.length) return '';
  const lin = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const frames = Math.floor(px.length / (W * H * 3));
  let worst = { n: 0, at: 0, cell: 0 };
  for (let cell = 0; cell < W * H; cell++) {
    const turns = [];
    let lo = Infinity, hi = -Infinity, dir = 0;
    for (let f = 0; f < frames; f++) {
      const o = (f * W * H + cell) * 3;
      const v = 0.2126 * lin(px[o]) + 0.7152 * lin(px[o + 1]) + 0.0722 * lin(px[o + 2]);
      lo = Math.min(lo, v); hi = Math.max(hi, v);
      if (dir >= 0 && hi - v >= 0.1 && v < 0.8) { turns.push(f); dir = -1; lo = v; hi = v; }
      else if (dir <= 0 && v - lo >= 0.1 && lo < 0.8) { turns.push(f); dir = 1; lo = v; hi = v; }
    }
    turns.forEach((f) => {
      const n = turns.filter((g) => g >= f && g < f + 30).length;
      if (n > worst.n) worst = { n, at: f / 30, cell };
    });
  }
  return `, flicker ${worst.n} swings a second${worst.n ? ` (at ${worst.at.toFixed(1)}s, patch ${worst.cell})` : ''}${worst.n > 6 ? ' TOO MUCH' : ''}`;
}

async function recordGame(browser, game) {
  const dir = path.join(outDir, game.id);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: SIZE, ...(SOUND_ONLY ? {} : { recordVideo: { dir, size: SIZE } }) });
  await ctx.addInitScript(tapAudio);
  const videoStart = Date.now();
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 160)));
  await page.goto(`${ORIGIN}${game.src}`, { waitUntil: 'load' });
  await page.evaluate(() => {
    const f = window.NexoraFeel;
    if (f && f.cue) {
      const orig = f.cue;
      f.cue = (name) => { window.__nxClip.cues.push(name); return orig(name); };
    }
  }).catch(() => {});
  await page.waitForTimeout(1200);
  await page.mouse.click(SIZE.width / 2, SIZE.height / 2).catch(() => {});
  if (await pressStart(page)) {
    await page.waitForTimeout(600);
    await pressStart(page);
  }
  await page.waitForTimeout(400);
  const plan = PLANS[game.id] || PLANS.default;
  await plan(page, Date.now() + (PLAY_MS_FOR[game.id] || PLAY_MS));
  await page.waitForTimeout(600);

  const info = await page.evaluate(async () => {
    const clip = window.__nxClip || { tracks: [], cues: [], notes: ['init script did not run'] };
    const feel = window.NexoraFeel;
    const val = (v) => (typeof v === 'function' ? v() : v);
    const music = feel ? { has: val(feel.hasMusic), playing: val(feel.playing) } : null;
    try {
      /* global currentLap, playerPosRank, driftScore */
      if (typeof currentLap !== 'undefined') clip.notes.push(`lap ${currentLap}, place ${typeof playerPosRank !== 'undefined' ? playerPosRank : '?'}, drift points ${typeof driftScore !== 'undefined' ? Math.round(driftScore) : '?'}`);
    } catch (_) { /* other games */ }
    const tracks = [];
    for (const t of clip.tracks) {
      if (t.rec.state !== 'inactive') {
        await new Promise(resolve => { t.rec.onstop = resolve; t.rec.stop(); setTimeout(resolve, 3000); });
      }
      const blob = new Blob(t.chunks, { type: 'audio/webm' });
      const b64 = await new Promise(resolve => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(',')[1] || '');
        r.readAsDataURL(blob);
      });
      tracks.push({ started: t.started, audio: b64 });
    }
    return { tracks, music, cues: clip.cues, notes: clip.notes };
  }).catch(err => ({ tracks: [], error: String(err.message || err) }));

  const video = page.video();
  await ctx.close();
  const videoPath = video ? await video.path() : null;
  // Opus makes a silent track tiny; keep only tracks that carry sound.
  const tracks = (info.tracks || []).map((t, i) => {
    const file = path.join(dir, `audio-${i}.webm`);
    fs.writeFileSync(file, Buffer.from(t.audio, 'base64'));
    return { file, bytes: fs.statSync(file).size, delayMs: Math.max(0, t.started - videoStart) };
  }).filter(t => t.bytes > 12000);
  const counts = {};
  for (const c of info.cues || []) counts[c] = (counts[c] || 0) + 1;
  const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
  const sound = tracks.length
    ? tracks.map(t => `${Math.round(t.bytes / 1024)}KB from ${(t.delayMs / 1000).toFixed(1)}s${hasFfmpeg ? ` (${describeLoudness(t.file)})` : ''}`).join(' + ')
    : `none (${(info.tracks || []).length} silent tracks)`;
  let joined = null;
  if (hasFfmpeg && videoPath) {
    joined = path.join(outDir, `clip-${game.id}.mp4`);
    const args = ['-y', '-hide_banner', '-loglevel', 'error', '-i', videoPath];
    tracks.forEach(t => args.push('-i', t.file));
    if (tracks.length) {
      const legs = tracks.map((t, i) => `[${i + 1}:a]adelay=${t.delayMs}|${t.delayMs}[a${i}]`).join(';');
      const mix = tracks.length > 1 ? `${tracks.map((_, i) => `[a${i}]`).join('')}amix=inputs=${tracks.length}:normalize=0,apad[a]` : '[a0]apad[a]';
      args.push('-filter_complex', `${legs};${mix}`, '-map', '0:v', '-map', '[a]', '-shortest', '-c:a', 'aac', '-b:a', '128k');
    }
    args.push('-vf', 'scale=720:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', joined);
    execFileSync('ffmpeg', args, { stdio: 'inherit' });
  }
  log(`CLIP ${game.id}: sound ${sound}, music ${JSON.stringify(info.music)}${hasFfmpeg && videoPath ? describeFlicker(videoPath) : ''}, cues ${JSON.stringify(counts)}${info.notes && info.notes.length ? `, notes ${JSON.stringify(info.notes.slice(0, 3))}` : ''}${info.error ? `, failed: ${info.error.slice(0, 200)}` : ''}${errors.length ? `, errors: ${errors.slice(0, 2).join(' | ')}` : ''}`);
  if (INLINE) {
    // Without ffmpeg on the runner, the picture and each sound track are printed separately and joined later.
    const files = joined ? [[`clip-${game.id}.mp4`, joined]]
      : [[`video-${game.id}.webm`, videoPath], ...tracks.map((t, i) => [`audio-${game.id}-${i}-at${t.delayMs}ms.webm`, t.file])];
    for (const [name, file] of files) {
      if (!file || !fs.existsSync(file)) continue;
      log(`=====INLINE-JPEG ${name} BEGIN=====`);
      const b64 = fs.readFileSync(file).toString('base64');
      for (let i = 0; i < b64.length; i += 2000) log(b64.slice(i, i + 2000));
      log(`=====INLINE-JPEG ${name} END=====`);
    }
  }
}

async function main() {
  if (!fs.existsSync(distDir)) throw new Error('Run npm run build first.');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const server = await startServer();
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ids = ONLY.length ? ONLY : SOUND_ONLY ? GAMES_DATABASE.map(g => g.id) : DEFAULT_GAMES;
  for (const id of ids) {
    const game = GAMES_DATABASE.find(g => g.id === id);
    if (!game) { log(`skip ${id}: not in the catalog`); continue; }
    try {
      await recordGame(browser, game);
    } catch (err) {
      log(`CLIP ${id} failed: ${String(err.message || err).split('\n')[0]}`);
    }
  }
  await browser.close();
  server.close();
}

main().catch(err => { console.error(err); process.exit(0); });
