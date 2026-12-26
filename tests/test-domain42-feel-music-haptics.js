/**
 * Domain 42: shared game feel (music, impact layers, phone haptics).
 * Loads games/shared/nexora-feel.js against a fake audio graph for every built-in game and
 * checks that: every game loads and wires it, music plays only where the game has no score
 * of its own, every mapped cue names a real call site, mute and pause stop new notes, and
 * the shared end cards duck the music.
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FEEL_SRC = fs.readFileSync(path.join(ROOT, 'games/shared/nexora-feel.js'), 'utf8');
const SCREENS_SRC = fs.readFileSync(path.join(ROOT, 'games/shared/nexora-screens.js'), 'utf8');
const GAMES = fs.readdirSync(path.join(ROOT, 'games/active')).filter((d) => fs.existsSync(path.join(ROOT, 'games/active', d, 'index.html'))).sort();

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ✔ [PASS] ${name}`);
}

function fakeAudio() {
  const stats = { started: 0, connectedToMaster: 0 };
  const param = () => ({
    value: 1,
    setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { assert(v > 0, 'exponential ramps need a positive target'); },
    setTargetAtTime() {}, cancelScheduledValues() {}
  });
  let master = null;
  const node = (extra) => Object.assign({
    connect(n) { if (n === master) stats.connectedToMaster++; return n; },
    disconnect() {}
  }, extra || {});
  const ctx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 48000,
    destination: node(),
    createGain: () => node({ gain: param() }),
    createOscillator: () => node({ type: 'sine', frequency: param(), detune: param(), start() { stats.started++; }, stop() {} }),
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(), Q: param() }),
    createDelay: () => node({ delayTime: param() }),
    createBufferSource: () => node({ buffer: null, start() { stats.started++; }, stop() {} }),
    createBuffer: (ch, len, rate) => { const d = new Float32Array(len); return { sampleRate: rate, getChannelData: () => d }; }
  };
  master = ctx.createGain();
  return { ctx, master, stats };
}

function loadFeel(id, opts = {}) {
  const vibrations = [];
  const intervals = [];
  const store = new Map();
  const win = {
    location: { pathname: `/games/active/${id}/index.html` },
    navigator: {
      vibrate: (p) => { vibrations.push(p); return true; },
      userActivation: opts.active === undefined ? undefined : { hasBeenActive: opts.active }
    },
    matchMedia: () => ({ matches: opts.coarse !== false }),
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    setInterval: (fn) => { intervals.push(fn); return intervals.length; },
    clearInterval: () => {},
    document: opts.doc || { hidden: false, addEventListener() {} },
    NexoraFeelQ: opts.queue || undefined
  };
  win.window = win;
  vm.runInNewContext(FEEL_SRC, Object.assign(win, { globalThis: win }), { filename: 'nexora-feel.js' });
  return { win, feel: win.NexoraFeel, vibrations, intervals, store };
}

console.log('=== DOMAIN 42: GAME FEEL (MUSIC, IMPACT LAYERS, HAPTICS) ===');

check('Every built-in game loads nexora-feel.js deferred, after the shared screens', () => {
  for (const id of GAMES) {
    const html = fs.readFileSync(path.join(ROOT, 'games/active', id, 'index.html'), 'utf8');
    const screens = html.indexOf('<script src="/games/shared/nexora-screens.js" defer></script>');
    const feel = html.indexOf('<script src="/games/shared/nexora-feel.js" defer></script>');
    assert(screens > 0 && feel > screens, `${id} must load nexora-feel.js deferred after nexora-screens.js`);
  }
});

check('Every game hands its own context and master gain to the feel queue', () => {
  for (const id of GAMES) {
    const html = fs.readFileSync(path.join(ROOT, 'games/active', id, 'index.html'), 'utf8');
    assert(/\(window\.NexoraFeelQ = window\.NexoraFeelQ \|\| \[\]\)\.push\(\[\w+, (masterGain|_masterGain|_lpMaster|master)\b/.test(html), `${id} must push [ctx, master] to NexoraFeelQ`);
  }
});

check('Every mapped cue names a sound the game really plays', () => {
  for (const id of GAMES) {
    const { feel } = loadFeel(id);
    const cues = feel._cues();
    assert(cues && Object.keys(cues).length >= 5, `${id} needs a cue map`);
    const html = fs.readFileSync(path.join(ROOT, 'games/active', id, 'index.html'), 'utf8');
    for (const name of Object.keys(cues)) {
      const used = html.includes(`'${name}'`) || new RegExp(`\\b${name}\\(`).test(html) || new RegExp(`\\.${name}\\(`).test(html);
      assert(used, `${id}: cue "${name}" has no call site`);
      assert(['tap', 'light', 'hit', 'big', 'win', 'lose'].includes(cues[name]), `${id}: bad kind for ${name}`);
    }
  }
});

check('Music starts on attach for every game', () => {
  for (const id of GAMES) {
    const { feel, intervals } = loadFeel(id);
    const a = fakeAudio();
    feel.attach(a.ctx, a.master);
    assert.strictEqual(feel.playing, true, `${id} should have music`);
    // play 40 seconds of song time: drums, bass, pad, arp and lead all schedule without throwing
    for (let t = 0; t < 40; t += 0.04) { a.ctx.currentTime = t; intervals[0](); }
    assert(a.stats.started > 150, `${id} music scheduled only ${a.stats.started} voices in 40 s`);
    assert(a.stats.connectedToMaster >= 1, `${id} music must route through the game's master gain`);
  }
});

check('The music follows the play: good moments fill it in, a lost run empties it, a closed game stops it', () => {
  const { feel, intervals } = loadFeel('stickman-rope');
  const a = fakeAudio();
  feel.attach(a.ctx, a.master);
  let t = 0;
  const run = (secs) => { const n = a.stats.started; const end = t + secs; for (; t < end; t += 0.04) { a.ctx.currentTime = t; intervals[0](); } return a.stats.started - n; };
  run(4.2); // past the two opening bars
  assert.strictEqual(feel.hot, false, 'a quiet run stays calm');
  const calm = run(1.9);
  for (let i = 0; i < 3; i++) { t += 0.5; a.ctx.currentTime = t; feel.cue('milestone'); }
  run(2);
  assert.strictEqual(feel.hot, true, 'three milestones heat it up');
  const hot = run(1.9);
  assert(hot > calm * 1.2, `hot bars carry more voices (${hot} against ${calm})`);
  feel.cue('fall');
  assert.strictEqual(feel.hot, false, 'a fall cools it at once');
  run(0.3);
  assert(run(1.9) < calm, 'and the drums drop out');
  run(30);
  assert.strictEqual(feel.hot, false);
  a.ctx.state = 'closed';
  intervals[0]();
  assert.strictEqual(feel.playing, false, 'a closed context ends the sequencer');
});

check('Every game tells the music where the player is', () => {
  for (const id of GAMES) {
    const html = fs.readFileSync(path.join(ROOT, 'games/active', id, 'index.html'), 'utf8');
    assert(/window\.NexoraScene = \(\) => \(\{ place: /.test(html), `${id} must name its place in window.NexoraScene`);
  }
});

check('Every place and every tense moment has a tune of its own, in key and never shrill', () => {
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10] };
  for (const id of GAMES) {
    const seen = new Set();
    for (let place = 0; place < 6; place++) for (const tense of [false, true]) {
      const { win, feel } = loadFeel(id);
      win.NexoraScene = () => ({ place, tense });
      const a = fakeAudio();
      feel.attach(a.ctx, a.master);
      const song = feel._song();
      const tunes = feel._tunes();
      seen.add(JSON.stringify(tunes[0]));
      [song.prog, song.progB].forEach((prog, k) => tunes[k].forEach((bar, b) => bar.forEach((note, s) => {
        if (!note) return;
        const pc = (((note.n - song.root) % 12) + 12) % 12;
        assert(SCALES[song.scale].includes(pc), `${id} place ${place}: a note outside the key`);
        if (s % 4 === 0) assert([0, 2, 4].some((d) => SCALES[song.scale][(prog[b % 4] + d) % 7] === pc), `${id} place ${place}: a strong beat off the chord`);
        assert(note.n >= 60 && note.n <= 90, `${id} place ${place}: note ${note.n} is out of range`);
      })));
    }
    assert.strictEqual(seen.size, 12, `${id}: twelve tunes, not ${seen.size}`);
  }
});

check('A new place changes the song at the next bar; a tense moment lasts eight bars at least', () => {
  const { win, feel, intervals } = loadFeel('neon-knight');
  let at = { place: 0, tense: false };
  win.NexoraScene = () => at;
  const a = fakeAudio();
  feel.attach(a.ctx, a.master);
  let t = 0;
  const run = (secs) => { const end = t + secs; for (; t < end; t += 0.04) { a.ctx.currentTime = t; intervals[0](); } };
  run(3);
  at = { place: 2, tense: false };
  run(3);
  assert.strictEqual(feel._song().place, 2);
  at = { place: 2, tense: true };
  run(3);
  assert.strictEqual(feel._song().tense, true);
  at = { place: 2, tense: false };
  run(6);
  assert.strictEqual(feel._song().tense, true, 'it does not jump back after a second');
  run(16);
  assert.strictEqual(feel._song().tense, false);
  win.NexoraScene = () => { throw new Error('not set up yet'); };
  run(4);
  assert.strictEqual(feel.playing, true, 'a game that cannot answer yet still has music');
});

check('A queued attach made before the file loads still starts the music', () => {
  const a = fakeAudio();
  const { feel } = loadFeel('water-sort', { queue: [[a.ctx, a.master]] });
  assert.strictEqual(feel.playing, true);
});

check('A suspended context (mute or pause) schedules no new notes', () => {
  const { feel, intervals } = loadFeel('stickman-rope');
  const a = fakeAudio();
  feel.attach(a.ctx, a.master);
  a.ctx.state = 'suspended';
  const before = a.stats.started;
  for (let t = 0; t < 5; t += 0.04) { a.ctx.currentTime = t; intervals[0](); }
  feel.cue('crash');
  assert.strictEqual(a.stats.started, before, 'nothing may be queued while the game is muted or paused');
});

check('Impact layers play on mapped cues and are rate limited', () => {
  const { feel } = loadFeel('quantum-pinball');
  const a = fakeAudio();
  feel.attach(a.ctx, a.master);
  const before = a.stats.started;
  feel.cue('bumper');
  const one = a.stats.started - before;
  assert(one >= 2, 'a hit layers a transient and a body');
  feel.cue('bumper');
  assert.strictEqual(a.stats.started - before, one, 'a second hit in the same instant is dropped');
  feel.cue('not-a-mapped-sound');
  assert.strictEqual(a.stats.started - before, one, 'unmapped sounds add nothing');
});

check('Phones buzz on mapped moments; desktops, the off switch and a page not yet tapped never buzz', () => {
  const phone = loadFeel('neon-knight');
  phone.feel.cue('hammerSlam');
  phone.feel.cue('gameOver');
  assert.strictEqual(phone.vibrations.length, 2);
  assert(Array.isArray(phone.vibrations[0]), 'a heavy hit uses a pattern');
  phone.feel.setHaptics(false);
  phone.feel.cue('hammerSlam');
  assert.strictEqual(phone.vibrations.length, 2);
  assert.strictEqual(phone.store.get('nx_haptics'), '0');
  const desk = loadFeel('neon-knight', { coarse: false });
  desk.feel.cue('hammerSlam');
  assert.strictEqual(desk.vibrations.length, 0);
  const untapped = loadFeel('neon-knight', { active: false });
  untapped.feel.cue('hammerSlam');
  assert.strictEqual(untapped.vibrations.length, 0, 'browsers refuse a buzz before the first tap, so none is sent');
  const tapped = loadFeel('neon-knight', { active: true });
  tapped.feel.cue('hammerSlam');
  assert.strictEqual(tapped.vibrations.length, 1);
});

check('The music switch is remembered and stops the song', () => {
  const { feel, store } = loadFeel('laser-path');
  const a = fakeAudio();
  feel.attach(a.ctx, a.master);
  feel.setMusic(false);
  assert.strictEqual(feel.playing, false);
  assert.strictEqual(store.get('nx_music'), '0');
});

check('The shared end cards duck the music while open and route chimes through the game', () => {
  assert(/feel\(\)\.duck\(true\)/.test(SCREENS_SRC), 'mount must duck the music');
  assert(/feel\(\)\.duck\(false\)/.test(SCREENS_SRC), 'close must bring it back');
  assert(/f\.ui\(kind\)/.test(SCREENS_SRC), 'star and best chimes go through NexoraFeel.ui');
  assert(/pressFeel\(\)/.test(SCREENS_SRC), 'card buttons give a tap');
});

check('The feel file stays free of samples, network calls and Math.random', () => {
  assert(!/fetch\(|XMLHttpRequest|decodeAudioData|\.mp3|\.ogg|\.wav/.test(FEEL_SRC), 'no downloaded audio');
  assert(!/Math\.random/.test(FEEL_SRC), 'cosmetic randomness is seeded');
});

check('Phones: no page bounce, no long-press menu or image sheet on the play field', () => {
  const css = fs.readFileSync(path.join(ROOT, 'games/shared/nexora-game-ui.css'), 'utf8');
  assert(/overscroll-behavior:\s*none/.test(css), 'html and body stop the swipe bounce');
  assert(/canvas\s*\{[^}]*-webkit-touch-callout:\s*none/.test(css), 'canvas has no long-press callout');
  assert(/addEventListener\('contextmenu'[\s\S]{0,120}CANVAS[\s\S]{0,40}preventDefault/.test(SCREENS_SRC), 'long press on a canvas opens no menu');
});

function fakeDoc(soundId, soundText, inRow) {
  const byId = new Map();
  const mk = (tag) => {
    const n = {
      tagName: tag.toUpperCase(), id: '', textContent: '', attrs: {}, children: [], parentNode: null, listeners: {},
      classList: {
        set: new Set(),
        contains(c) { return this.set.has(c); },
        toggle(c, on) { if (on === undefined ? !this.set.has(c) : on) this.set.add(c); else this.set.delete(c); }
      },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      removeAttribute(k) { delete this.attrs[k]; },
      addEventListener(t, fn) { this.listeners[t] = fn; },
      appendChild(c) { c.parentNode = this; this.children.push(c); if (c.id) byId.set(c.id, c); return c; },
      insertBefore(c, ref) {
        c.parentNode = this;
        const i = ref ? this.children.indexOf(ref) : -1;
        if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
        if (c.id) byId.set(c.id, c);
        const walk = (x) => { if (x.id) byId.set(x.id, x); x.children.forEach(walk); };
        walk(c);
        return c;
      },
      cloneNode() { const c = mk(tag); c.classList.set = new Set(n.classList.set); c.attrs = Object.assign({}, n.attrs); return c; },
      get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; }
    };
    return n;
  };
  const menu = mk('div');
  const holder = inRow ? menu.appendChild(mk('div')) : menu;
  if (inRow) holder.classList.set.add('setting-row');
  const sound = mk('button');
  sound.id = soundId; sound.textContent = soundText;
  holder.appendChild(sound);
  return {
    menu, sound,
    doc: { hidden: false, readyState: 'complete', addEventListener() {}, getElementById: (id) => byId.get(id) || null, createElement: mk }
  };
}

check('Every game gets a Music switch beside its Sound button, and it works', () => {
  const ids = (FEEL_SRC.match(/SOUND_BUTTONS = \[([^\]]+)\]/) || [])[1];
  assert(ids, 'the Sound button list is in the feel file');
  const list = ids.split(',').map((x) => x.trim().replace(/'/g, ''));
  GAMES.forEach((g) => {
    const html = fs.readFileSync(path.join(ROOT, 'games/active', g, 'index.html'), 'utf8');
    assert(list.some((id) => html.includes(`id="${id}"`)), `${g} has a Sound button the Music switch can sit beside`);
  });
  const a = fakeDoc('pause-sound', 'Sound: On', false);
  const { feel } = loadFeel('stickman-rope', { doc: a.doc });
  const btn = a.doc.getElementById('nx-music-btn');
  assert(btn && a.sound.nextSibling === btn, 'Music sits right after Sound');
  assert(btn.textContent === 'Music: On' && btn.attrs['aria-pressed'] === 'true', 'it starts on: ' + btn.textContent);
  btn.listeners.click({ stopPropagation() {} });
  assert(btn.textContent === 'Music: Off' && feel.musicOn === false, 'a tap turns the music off');
  const b = fakeDoc('soundBtn', 'On', true);
  loadFeel('neon-chess', { doc: b.doc });
  const row = b.menu.children[1];
  assert(row && row.classList.contains('setting-row') && row.children[0].textContent === 'Music', 'a settings row game gets its own Music row');
  assert(row.children[1].textContent === 'On' && row.children[1].classList.contains('on'), 'the row toggle reads On');
  const touge = fs.readFileSync(path.join(ROOT, 'games/active/neon-drift-3d/index.html'), 'utf8');
  assert(!/querySelectorAll\('\.sound-toggle'\)/.test(touge), 'the Music copy keeps its own label when Sound changes');
});

console.log(`\nDomain 42: ${passed} checks passed.`);
