/**
 * Feel clips: records a short gameplay clip of some built-in games with their real sound, so the
 * music, hit sounds and screen effects can be judged by eye and ear, not only by tests.
 *
 *   npm run build && node scripts/feel-clips.js                (clips in feel-clips/)
 *   NEXORA_AUDIT_INLINE=1 node scripts/feel-clips.js           (also prints them into the log for CI)
 *   GAMES=stickman-rope,grid-overload node scripts/feel-clips.js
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
const DEFAULT_GAMES = ['stickman-rope', 'grid-overload', 'cyber-drifter-2099', 'quantum-pinball', 'glitch-dungeon', 'water-sort'];
const ONLY = (process.env.GAMES || '').split(',').map(s => s.trim()).filter(Boolean);
const PORT = Number(process.env.FEEL_CLIPS_PORT || 8812);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const SIZE = { width: 960, height: 540 };
const PLAY_MS = 14000;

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

/** Runs in the page before any game code: mirrors everything sent to the speakers into a recorder. */
function tapAudio() {
  const connect = AudioNode.prototype.connect;
  const taps = new Map();
  window.__nxClip = { started: 0, chunks: [], rec: null, cues: [], notes: [] };
  AudioNode.prototype.connect = function (dest, ...rest) {
    const out = connect.call(this, dest, ...rest);
    try {
      if (typeof AudioDestinationNode !== 'undefined' && dest instanceof AudioDestinationNode) {
        const ctx = this.context;
        let tap = taps.get(ctx);
        if (!tap && !window.__nxClip.rec) {
          tap = ctx.createMediaStreamDestination();
          taps.set(ctx, tap);
          const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) || '';
          const rec = new MediaRecorder(tap.stream, type ? { mimeType: type, audioBitsPerSecond: 128000 } : {});
          rec.ondataavailable = e => { if (e.data && e.data.size) window.__nxClip.chunks.push(e.data); };
          rec.onerror = e => window.__nxClip.notes.push('recorder error ' + String(e.error && e.error.name));
          window.__nxClip.notes.push(`recording ${type || 'default'} from a ${ctx.state} context`);
          rec.start(250);
          window.__nxClip.rec = rec;
          window.__nxClip.started = Date.now();
        }
        if (tap) connect.call(this, tap);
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
  'cyber-drifter-2099': async (page, until) => {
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

async function recordGame(browser, game) {
  const dir = path.join(outDir, game.id);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: SIZE, recordVideo: { dir, size: SIZE } });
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
  await plan(page, Date.now() + PLAY_MS);
  await page.waitForTimeout(600);

  const info = await page.evaluate(async () => {
    const clip = window.__nxClip || { cues: [], notes: ['init script did not run'] };
    const feel = window.NexoraFeel;
    const val = (v) => (typeof v === 'function' ? v() : v);
    const music = feel ? { has: val(feel.hasMusic), playing: val(feel.playing) } : null;
    const ctxState = clip.rec ? clip.rec.stream.getAudioTracks().map(t => t.readyState).join(',') : '';
    if (!clip.rec) return { started: 0, audio: '', music, cues: clip.cues, notes: clip.notes };
    clip.notes.push(`recorder ${clip.rec.state}, track ${ctxState}, ${clip.chunks.length} chunks`);
    if (clip.rec.state !== 'inactive') {
      await new Promise(resolve => { clip.rec.onstop = resolve; clip.rec.stop(); setTimeout(resolve, 3000); });
    }
    const blob = new Blob(clip.chunks, { type: 'audio/webm' });
    const b64 = await new Promise(resolve => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.readAsDataURL(blob);
    });
    return { started: clip.started, audio: b64, music, cues: clip.cues, notes: clip.notes };
  }).catch(err => ({ started: 0, audio: '', error: String(err.message || err) }));

  const video = page.video();
  await ctx.close();
  const videoPath = video ? await video.path() : null;
  const audioPath = path.join(dir, 'audio.webm');
  if (info.audio) fs.writeFileSync(audioPath, Buffer.from(info.audio, 'base64'));
  const delayMs = info.started ? Math.max(0, info.started - videoStart) : 0;
  const counts = {};
  for (const c of info.cues || []) counts[c] = (counts[c] || 0) + 1;
  const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
  const loud = !info.audio ? 'no audio captured' : hasFfmpeg ? describeLoudness(audioPath) : `${Math.round(info.audio.length * 0.75 / 1024)}KB recorded`;
  let joined = null;
  if (hasFfmpeg && videoPath) {
    joined = path.join(outDir, `clip-${game.id}.mp4`);
    const args = ['-y', '-hide_banner', '-loglevel', 'error', '-i', videoPath];
    if (info.audio) args.push('-i', audioPath, '-filter_complex', `[1:a]adelay=${delayMs}|${delayMs},apad[a]`, '-map', '0:v', '-map', '[a]', '-shortest');
    args.push('-vf', 'scale=720:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart');
    if (info.audio) args.push('-c:a', 'aac', '-b:a', '128k');
    args.push(joined);
    execFileSync('ffmpeg', args, { stdio: 'inherit' });
  }
  log(`CLIP ${game.id}: sound ${loud}, audio starts at ${(delayMs / 1000).toFixed(1)}s, music ${JSON.stringify(info.music)}, cues ${JSON.stringify(counts)}, notes ${JSON.stringify((info.notes || []).slice(0, 4))}${info.error ? `, failed: ${info.error.slice(0, 200)}` : ''}${errors.length ? `, errors: ${errors.slice(0, 2).join(' | ')}` : ''}`);
  if (INLINE) {
    // Without ffmpeg on the runner, the picture and the sound are printed separately and joined later.
    const files = joined ? [[`clip-${game.id}.mp4`, joined]] : [[`video-${game.id}.webm`, videoPath], [`audio-${game.id}-at${delayMs}ms.webm`, info.audio ? audioPath : null]];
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
  const ids = ONLY.length ? ONLY : DEFAULT_GAMES;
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
