/**
 * Nexora Feel: background music, impact layers and phone haptics for the built-in games.
 *
 * Everything plays inside the game's own AudioContext and through the game's own master
 * gain, so the game's Sound switch, the portal mute and pause keep full control. All sound
 * is synthesized here at runtime: no samples, no downloads, nothing licensed.
 *
 * Wiring, from a game:
 *   (window.NexoraFeelQ = window.NexoraFeelQ || []).push([audioCtx, masterGain, optionalSfxObject]);
 *   if (window.NexoraFeel) NexoraFeel.cue('eventName');
 * The queue works whichever script runs first, so the game never waits on this file.
 */
(function (global) {
  'use strict';
  if (global.NexoraFeel) return;

  const doc = global.document;
  const nav = global.navigator;

  // ---------- which game ----------
  function gameId() {
    try {
      const m = String(global.location.pathname).match(/\/games\/active\/([a-z0-9-]+)\//);
      return m ? m[1] : '';
    } catch (_) { return ''; }
  }
  const ID = gameId();

  // ---------- per-game music: key, tempo, groove ----------
  // root is a MIDI note for the key's tonic, prog lists scale degrees (0 = I), one per bar.
  const SONGS = {
    'cyber-drifter-2099': { bpm: 104, root: 45, scale: 'minor', prog: [0, 5, 2, 6], drums: 'four', bass: 'pulse', arp: 'up', lead: 'saw', cutoff: 2600, pump: true },
    'cyber-rogue': { bpm: 92, root: 50, scale: 'dorian', prog: [0, 0, 6, 3], drums: 'half', bass: 'sub', arp: 'sparse', lead: 'tri', cutoff: 1800 },
    'draw-to-smash': { bpm: 118, root: 53, scale: 'major', prog: [0, 4, 5, 3], drums: 'back', bass: 'bounce', arp: 'updown', lead: 'square', cutoff: 3200 },
    'glitch-dungeon': { bpm: 126, root: 48, scale: 'minor', prog: [0, 3, 5, 4], drums: 'back', bass: 'pulse', arp: 'up', lead: 'square', cutoff: 3000 },
    'grid-overload': { bpm: 140, root: 47, scale: 'minor', prog: [0, 5, 3, 4], drums: 'four', bass: 'pulse', arp: 'updown', lead: 'saw', cutoff: 2800, pump: true },
    'laser-path': { bpm: 84, root: 55, scale: 'major', prog: [0, 5, 3, 4], drums: 'soft', bass: 'sub', arp: 'sparse', lead: 'tri', cutoff: 1600 },
    'neon-chess': { bpm: 72, root: 50, scale: 'major', prog: [0, 3, 5, 4], drums: 'none', bass: 'sub', arp: 'sparse', lead: 'tri', cutoff: 1300 },
    'neon-drift-3d': { bpm: 150, root: 45, scale: 'minor', prog: [5, 6, 4, 0], drums: 'four', bass: 'octave', arp: 'up', lead: 'saw', cutoff: 3000, pump: true },
    'neon-knight': { bpm: 112, root: 50, scale: 'minor', prog: [0, 5, 6, 4], drums: 'back', bass: 'root8', arp: 'up', lead: 'saw', cutoff: 2400 },
    'pixel-gridiron': { bpm: 126, root: 52, scale: 'mixo', prog: [0, 6, 3, 0], drums: 'back', bass: 'bounce', arp: 'updown', lead: 'square', cutoff: 3000 },
    'quantum-pinball': { bpm: 116, root: 45, scale: 'dorian', prog: [0, 3, 0, 4], drums: 'back', bass: 'walk', arp: 'sparse', lead: 'square', cutoff: 2600 },
    'retro-blocks': { bpm: 112, root: 50, scale: 'dorian', prog: [0, 3, 4, 0], drums: 'soft', bass: 'bounce', arp: 'updown', lead: 'tri', cutoff: 2000 },
    'stickman-rope': { bpm: 124, root: 52, scale: 'major', prog: [0, 4, 5, 3], drums: 'four', bass: 'bounce', arp: 'up', lead: 'tri', cutoff: 3400, pump: true },
    'synthwave-tennis': { bpm: 108, root: 48, scale: 'major', prog: [0, 5, 3, 4], drums: 'four', bass: 'pulse', arp: 'up', lead: 'saw', cutoff: 2400, pump: true },
    'water-sort': { bpm: 80, root: 53, scale: 'major', prog: [0, 2, 3, 4], drums: 'soft', bass: 'sub', arp: 'sparse', lead: 'tri', cutoff: 1500 },
    'word-block': { bpm: 88, root: 55, scale: 'major', prog: [0, 5, 1, 4], drums: 'soft', bass: 'sub', arp: 'updown', lead: 'tri', cutoff: 1700 }
  };

  // ---------- per-game events: which moments get an impact layer and a buzz ----------
  // kinds: tap (menus), light (small game moments), hit (contact), big (crash, damage),
  // win (clear, new best), lose (run over).
  const CUES = {
    'cyber-drifter-2099': { sfxClick: 'tap', sfxGo: 'hit', sfxNitroStart: 'light', sfxWallHit: 'big', sfxScrape: 'hit', sfxRivalBump: 'hit', sfxLap: 'win', sfxFinish: 'win', sfxNewBest: 'win' },
    'cyber-rogue': { spearHit: 'hit', enemyDown: 'hit', hurt: 'big', gameOver: 'lose', shieldBash: 'big', spearThrust: 'light', spearThrow: 'light', land: 'light', fanfare: 'win', chest: 'light', lavaSplash: 'big', portal: 'light', select: 'tap', ui: 'tap', heal: 'light' },
    'draw-to-smash': { boom: 'big', clatter: 'hit', crack: 'hit', king: 'hit', stamp: 'hit', drop: 'light', pop: 'light', portal: 'light', star: 'light', trampoline: 'light', fail: 'lose', ui: 'tap', win: 'win' },
    'glitch-dungeon': { sfxJump: 'light', sfxLand: 'light', sfxDeath: 'lose', sfxDoor: 'win', sfxTrap: 'big', sfxSpring: 'light', sfxSlam: 'big', sfxCrumble: 'hit', sfxSnap: 'hit', sfxUi: 'tap', sfxVictory: 'win', sfxNewBest: 'win' },
    'grid-overload': { bigBoom: 'big', hurt: 'big', gameOver: 'lose', levelup: 'win', evolution: 'win', chest: 'win', newBest: 'win', bossHorn: 'big', lightning: 'hit', click: 'tap' },
    'laser-path': { pick: 'tap', rotate: 'tap', snap: 'light', crystal: 'light', win: 'win', newbest: 'win', ui: 'tap' },
    'neon-chess': { capture: 'hit', check: 'big', select: 'tap', solve: 'win', wrong: 'lose', best: 'win', ui: 'tap' },
    'neon-drift-3d': { playUiClick: 'tap', playNitroWhoosh: 'light', playNearMiss: 'light', playScrape: 'hit', playCrashSound: 'big', playMilestone: 'win', playFinishFanfare: 'win', playNewBest: 'win' },
    'neon-knight': { arrowShot: 'light', dash: 'light', slash: 'light', land: 'light', hit: 'hit', gateHit: 'hit', parry: 'hit', shieldBlock: 'hit', hammerSlam: 'big', plungeImpact: 'big', roar: 'big', hurt: 'big', gameOver: 'lose', wave: 'win', newBest: 'win', ui: 'tap' },
    'pixel-gridiron': { catch: 'hit', tackle: 'big', dive: 'light', firstDown: 'light', touchdown: 'win', kickGood: 'win', kickMiss: 'lose', intercept: 'lose', newBest: 'win', click: 'tap', select: 'tap' },
    'quantum-pinball': { bumper: 'hit', sling: 'hit', plunger: 'hit', flipper: 'light', wall: 'light', award: 'win', multiball: 'win', lose: 'big', gameover: 'lose', newbest: 'win', ui: 'tap' },
    'retro-blocks': { hard_drop: 'big', lock: 'light', clear: 'hit', combo: 'hit', tspin: 'big', levelup: 'win', gameover: 'lose', newbest: 'win', rotate: 'tap', hold: 'tap', ui: 'tap' },
    'stickman-rope': { hook: 'light', release: 'tap', bounce: 'light', ring: 'light', nearMiss: 'light', crumble: 'hit', crash: 'big', fall: 'lose', checkpoint: 'win', milestone: 'win', newBest: 'win', click: 'tap' },
    'synthwave-tennis': { hit: 'hit', smash: 'big', bounce: 'light', net: 'hit', serve: 'light', best: 'win', click: 'tap' },
    'water-sort': { select: 'tap', pour: 'light', land: 'light', unseal: 'light', star: 'light', tube_complete: 'win', win: 'win', newbest: 'win', ui: 'tap' },
    'word-block': { land: 'light', valid: 'hit', shuffle: 'light', levelWin: 'win', gameOver: 'lose', newBest: 'win', ui: 'tap' }
  };

  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    mixo: [0, 2, 4, 5, 7, 9, 10]
  };
  // 16 steps a bar. x = hit, o = soft hit.
  const DRUMS = {
    four: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', g: 'o.o.o.o.o.o.o.o.' },
    back: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', g: '' },
    half: { k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...', g: '..o...o...o...o.' },
    soft: { k: 'o.......o.......', s: '', h: '', g: '..o...o...o...o.' },
    none: { k: '', s: '', h: '', g: '' }
  };
  const BASS = {
    pulse: 'x.x.x.x.x.x.x.x.',
    root8: 'x...x...x...x...',
    bounce: 'x..x..x...x..x..',
    octave: 'x.x.x.x.x.x.x.x.',
    walk: 'x...x...x...x...',
    sub: 'x.......x.......'
  };

  const jitter = rng('nexora-jitter');
  const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // Seeded random so each game's melody is the same every visit.
  function rng(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      return ((h >>> 0) % 10000) / 10000;
    };
  }

  // ---------- state ----------
  let ctx = null;
  let out = null; // the game's master gain
  let noiseBuf = null;
  const st = {
    musicOn: true,
    playing: false,
    duck: false,
    timer: 0,
    step: 0,
    bar: 0,
    nextT: 0,
    bus: null,
    duckGain: null,
    duckFilter: null,
    padBus: null,
    delay: null,
    song: null,
    tuneA: null,
    tuneB: null,
    // The song follows the play: good moments fill the arrangement, a lost run empties it for two bars.
    heat: 0,
    hot: false,
    hush: 0
  };
  const lastCue = Object.create(null);

  function readPref(key, dflt) {
    try { const v = global.localStorage.getItem(key); return v === null ? dflt : v === '1'; } catch (_) { return dflt; }
  }
  function writePref(key, on) {
    try { global.localStorage.setItem(key, on ? '1' : '0'); } catch (_) { /* private mode */ }
  }
  st.musicOn = readPref('nx_music', true);
  let hapticsOn = readPref('nx_haptics', true);

  function live() {
    return !!(ctx && out && ctx.state === 'running');
  }

  function noise() {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 1.0);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    const r = rng('nexora-noise');
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1;
    return noiseBuf;
  }

  function done(nodes) {
    return () => { nodes.forEach((n) => { try { n.disconnect(); } catch (_) { /* gone */ } }); };
  }

  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  // ---------- voices ----------
  function osc(type, f, t, dur, peak, dest, opt) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (opt && opt.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t + (opt.glide || dur));
    if (opt && opt.detune) o.detune.setValueAtTime(opt.detune, t);
    let last = o;
    const nodes = [o, g];
    if (opt && opt.lp) {
      const f2 = ctx.createBiquadFilter();
      f2.type = 'lowpass';
      f2.frequency.setValueAtTime(opt.lp, t);
      if (opt.lpTo) f2.frequency.exponentialRampToValueAtTime(opt.lpTo, t + dur);
      f2.Q.setValueAtTime(opt.q || 0.8, t);
      o.connect(f2);
      last = f2;
      nodes.push(f2);
    }
    last.connect(g);
    env(g, t, (opt && opt.attack) || 0.004, peak, dur);
    g.connect(dest);
    o.onended = done(nodes);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function burst(t, dur, peak, dest, type, f, fTo, q) {
    const s = ctx.createBufferSource();
    s.buffer = noise();
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(f, t);
    if (fTo) flt.frequency.exponentialRampToValueAtTime(fTo, t + dur);
    flt.Q.setValueAtTime(q || 0.7, t);
    const g = ctx.createGain();
    env(g, t, 0.002, peak, dur);
    s.connect(flt);
    flt.connect(g);
    g.connect(dest);
    s.onended = done([s, flt, g]);
    s.start(t, jitter() * 0.5);
    s.stop(t + dur + 0.02);
  }

  function kick(t, v) {
    osc('sine', 150, t, 0.28, 0.7 * v, st.bus, { to: 44, glide: 0.11 });
    burst(t, 0.012, 0.25 * v, st.bus, 'highpass', 1800);
    if (st.song.pump && st.padBus) {
      const g = st.padBus.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(0.35, t);
      g.linearRampToValueAtTime(1, t + 0.22);
    }
  }
  function snare(t, v) {
    burst(t, 0.17, 0.34 * v, st.bus, 'bandpass', 1900, 1200, 0.6);
    osc('triangle', 196, t, 0.09, 0.28 * v, st.bus, { to: 150 });
  }
  function hat(t, v) {
    burst(t, 0.035, 0.16 * v, st.bus, 'highpass', 7500);
  }
  function shaker(t, v) {
    burst(t, 0.06, 0.07 * v, st.bus, 'bandpass', 5200, 4200, 1.2);
  }
  function bass(t, n, dur) {
    const type = st.song.lead === 'square' ? 'square' : 'sawtooth';
    osc(type, midiHz(n), t, dur, 0.32, st.padBus, { lp: 900, lpTo: 260, q: 1.4 });
    osc('sine', midiHz(n - 12), t, dur, 0.22, st.padBus, {});
  }
  function pad(t, notes, dur) {
    notes.forEach((n) => {
      [-7, 7].forEach((cents) => {
        osc('sawtooth', midiHz(n), t, dur, 0.035, st.padBus, { detune: cents, lp: 900, lpTo: 600, attack: 0.35 });
      });
    });
  }
  function pluck(t, n, v) {
    const type = st.song.lead === 'saw' ? 'sawtooth' : st.song.lead === 'square' ? 'square' : 'triangle';
    const peak = (type === 'triangle' ? 0.16 : 0.085) * v;
    osc(type, midiHz(n), t, 0.24, peak, st.bus, { lp: st.song.cutoff, lpTo: 700, q: 2 });
    if (st.delay) osc(type, midiHz(n), t, 0.24, peak * 0.9, st.delay, { lp: st.song.cutoff * 0.7, lpTo: 600 });
  }
  function lead(t, n, dur, v) {
    const type = st.song.lead === 'tri' ? 'triangle' : 'square';
    const peak = (type === 'triangle' ? 0.13 : 0.06) * v;
    osc(type, midiHz(n), t, dur, peak, st.bus, { lp: st.song.cutoff * 1.1, lpTo: st.song.cutoff * 0.5, attack: 0.012 });
    if (st.delay) osc(type, midiHz(n), t, dur, peak * 0.7, st.delay, { lp: st.song.cutoff * 0.6 });
  }

  // ---------- composer ----------
  function chord(deg) {
    const sc = SCALES[st.song.scale] || SCALES.major;
    const tone = (d) => st.song.root + Math.floor(d / 7) * 12 + sc[((d % 7) + 7) % 7];
    return [tone(deg), tone(deg + 2), tone(deg + 4)];
  }

  // Every place in a game has a piece of its own, made from the game's song: another key, other
  // chords, another tune, now and then another groove. The games say where the player is with
  // window.NexoraScene = () => ({ place: 0, tense: false }); tense is for bosses and last laps.
  const CHORDS = {
    major: [[0, 4, 5, 3], [0, 5, 3, 4], [3, 4, 2, 5], [0, 2, 3, 4], [5, 3, 0, 4], [0, 3, 0, 4], [3, 0, 4, 5]],
    minor: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0], [0, 6, 5, 6], [3, 0, 5, 6], [0, 2, 6, 3], [5, 2, 6, 0]]
  };
  const KEYS = [0, 3, -2, 5, 2, -3];
  const TEMPI = [1, 1.03, 0.97, 1.06, 1, 1.04];
  const nth = (list, k) => list[((k % list.length) + list.length) % list.length];

  function scene() {
    let s = null;
    try { s = typeof global.NexoraScene === 'function' ? global.NexoraScene() : null; } catch (_) { /* the game is still being set up */ }
    return { place: s && s.place > 0 ? Math.min(99, Math.floor(s.place)) : 0, tense: !!(s && s.tense) };
  }

  function compose(place, tense) {
    const base = SONGS[ID];
    const song = Object.assign({ place, tense }, base);
    const calm = base.drums === 'soft' || base.drums === 'none';
    const bright = base.scale === 'major' || base.scale === 'mixo';
    const chords = CHORDS[bright ? 'major' : 'minor'].filter((c) => c.join() !== base.prog.join());
    if (place) {
      song.root = base.root + nth(KEYS, place) * (base.root > 50 ? -1 : 1);
      song.bpm = base.bpm * nth(TEMPI, place);
      song.prog = nth(chords, place - 1);
      song.arp = nth(calm ? ['sparse', 'updown'] : ['up', 'updown', 'sparse'], place + (base.arp === 'up' ? 0 : 1));
      if (!calm) {
        song.lead = nth(['saw', 'square', 'tri'], place + ['saw', 'square', 'tri'].indexOf(base.lead));
        song.bass = nth(['pulse', 'bounce', 'octave', 'root8'], place + 1);
      }
    }
    song.progB = nth(chords, place + 2);
    if (tense) {
      if (bright) song.scale = 'minor';
      song.prog = [0, 0, 5, 6];
      song.progB = [3, 3, 5, 4];
      song.bpm = base.bpm * 1.08;
      song.arp = 'updown';
      if (!calm) { song.drums = 'four'; song.bass = 'pulse'; song.lead = 'saw'; }
    }
    return song;
  }

  // Eight bars: a question, the same thought again, and an answer that comes home. The tune keeps to
  // the chord on the beat and walks in between.
  const RHYTHMS = ['x.x.xx..', 'x..x..x.', 'xx.xx.x.', 'x.xx.x..', 'x...x.x.', 'x.x.x.xx', 'x..xx...'];
  function buildMelody(prog, part) {
    const song = st.song;
    const r = rng(`nexora-tune-${ID}-${song.place}-${song.tense ? 1 : 0}-${part}`);
    r(); r();
    const sc = SCALES[song.scale] || SCALES.major;
    const pitch = (d) => song.root + 12 + Math.floor(d / 7) * 12 + sc[((d % 7) + 7) % 7];
    const pick = (list) => list[Math.floor(r() * list.length) % list.length];
    const one = pick(RHYTHMS);
    const two = pick(RHYTHMS.filter((x) => x !== one));
    const walk = Array.from({ length: 16 }, () => pick([-1, 1, 1, -1, 2, -2]));
    const onChord = (from, deg) => {
      let best = deg + (deg + 7 > high ? 0 : 7);
      for (let oct = 0; oct <= 14; oct += 7) for (const add of [0, 2, 4]) {
        const d = deg + add + oct;
        if (d >= low && d <= high && Math.abs(d - from) < Math.abs(best - from)) best = d;
      }
      return best;
    };
    const [low, high] = song.root > 50 ? [3, 11] : [5, 13]; // never shrill
    const bars = [];
    let at = 7 + pick([0, 2, 4]);
    for (let b = 0; b < 8; b++) {
      const deg = prog[b % prog.length];
      const home = b === 7;
      const shape = b % 4 === 3 ? (home ? 'x.x.x...' : 'x..x....') : b % 2 ? two : one;
      const notes = new Array(8).fill(null);
      for (let s = 0; s < 8; s++) {
        if (shape[s] !== 'x') continue;
        if (s % 4 === 0) at = onChord(home && s === 4 ? 7 : at + walk[(b % 4) * 2 + s / 4], deg);
        else at = Math.max(low, Math.min(high, at + walk[8 + ((b % 2) * 4 + s) % 8]));
        let len = 1;
        while (s + len < 8 && shape[s + len] !== 'x') len++;
        notes[s] = { n: pitch(at), under: pitch(at - 2), len: Math.min(4, len) };
      }
      bars.push(notes);
    }
    return bars;
  }

  function setSong(place, tense) {
    st.song = compose(place, tense);
    st.tuneA = buildMelody(st.song.prog, 'a');
    st.tuneB = buildMelody(st.song.progB, 'b');
    if (st.delay && ctx) st.delay.delayTime.setTargetAtTime((60 / st.song.bpm) * 0.75, ctx.currentTime, 0.05);
  }
  // Asked at the start of a bar, so a new place never cuts a phrase in the middle of a beat
  function followScene() {
    const now = scene();
    if (now.place === st.song.place && now.tense === st.song.tense) return;
    // Eight bars at least, so a moment that comes and goes does not make the music jump
    if (now.place === st.song.place && st.song.tense && st.bar < 16 && st.hush < st.bar) return;
    const quiet = st.hush >= st.bar;
    setSong(now.place, now.tense);
    st.bar = now.tense ? 8 : 4; // no slow opening in the middle of a run
    st.hush = quiet ? st.bar + 1 : 0;
  }

  function scheduleStep(step, t) {
    if (step === 0) followScene();
    const song = st.song;
    const bar = st.bar;
    const sixteenth = 60 / song.bpm / 4;
    // 32 bars: a quiet way in, the tune, a middle part on other chords, the tune again in two voices
    const cycle = bar % 32;
    const middle = cycle >= 16 && cycle < 24;
    const prog = middle ? song.progB : song.prog;
    const deg = prog[bar % prog.length];
    const tri = chord(deg);
    if (step === 0) readHeat();
    const intro = bar < 2 || bar <= st.hush;
    const fillBar = cycle % 8 === 7;
    const drums = DRUMS[song.drums] || DRUMS.none;
    const on = (pat, i) => (pat && pat[i] !== '.' && pat[i] !== undefined) ? (pat[i] === 'x' ? 1 : 0.5) : 0;

    if (!intro) {
      let v = on(drums.k, step);
      if (v) kick(t, v);
      v = on(drums.s, step);
      if (v) snare(t, v);
      if (fillBar && step >= 12 && song.drums !== 'soft' && song.drums !== 'none') snare(t, 0.35 + (step - 12) * 0.15);
      v = on(drums.h, step);
      if (v) hat(t, v);
      v = on(drums.g, step);
      if (v) shaker(t, v);
      // Hot: a running shaker lifts the beat without making it louder
      if (st.hot && step % 2 === 1 && song.drums !== 'none') shaker(t, 0.55);
    }

    const bp = BASS[song.bass] || BASS.sub;
    if (bp[step] === 'x') {
      let n = tri[0] - 12;
      if (song.bass === 'walk') n = [tri[0], tri[1], tri[2], tri[1]][step / 4 | 0] - 12;
      if (song.bass === 'bounce' && (step === 3 || step === 13)) n += 12;
      if (song.bass === 'octave' && step % 4 === 2) n += 12;
      const len = song.bass === 'sub' ? sixteenth * 7 : sixteenth * 1.6;
      bass(t, n, len);
    }

    if (step === 0) pad(t, tri, sixteenth * 15.5);

    const arpOn = song.arp !== 'none' && !intro && (cycle >= 4 || st.hot);
    if (arpOn) {
      const notes = [tri[0] + 12, tri[1] + 12, tri[2] + 12, tri[0] + 24];
      if (song.arp === 'up' && step % 2 === 0) pluck(t, notes[(step / 2) % 4], 1);
      else if (song.arp === 'updown' && step % 2 === 0) pluck(t, notes[[0, 1, 2, 3, 2, 1, 0, 1][step / 2]], 1);
      else if (song.arp === 'sparse' && (step === 0 || step === 6 || step === 10)) pluck(t, notes[[0, 2, 1][[0, 6, 10].indexOf(step)]], 0.9);
    }

    const leadOn = (cycle >= 8 || st.hot) && !intro;
    if (leadOn && step % 2 === 0) {
      const note = (middle ? st.tuneB : st.tuneA)[bar % 8][step / 2];
      if (note) {
        lead(t, note.n, sixteenth * 2 * note.len * 0.92, 1);
        if (cycle >= 24) lead(t, note.under, sixteenth * 2 * note.len * 0.92, 0.45);
      }
    }
  }

  function tick() {
    if (!st.playing || !ctx) return;
    if (ctx.state === 'closed') { stopMusic(); return; } // the game is gone
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (st.nextT < now - 0.08) st.nextT = now + 0.06; // came back from a pause or a hidden tab
    const sixteenth = 60 / st.song.bpm / 4;
    while (st.nextT < now + 0.22) {
      const swing = (st.step % 2 === 1) ? sixteenth * (st.song.swing || 0) : 0;
      try { scheduleStep(st.step, st.nextT + swing); } catch (_) { /* one bad note never stops the song */ }
      st.nextT += sixteenth;
      st.step = (st.step + 1) % 16;
      if (st.step === 0) st.bar++;
    }
  }

  function buildMusicBus() {
    st.bus = ctx.createGain();
    st.bus.gain.value = 0;
    st.padBus = ctx.createGain();
    st.padBus.gain.value = 1;
    st.padBus.connect(st.bus);
    st.duckFilter = ctx.createBiquadFilter();
    st.duckFilter.type = 'lowpass';
    st.duckFilter.frequency.value = 18000;
    st.duckGain = ctx.createGain();
    st.duckGain.gain.value = 1;
    st.bus.connect(st.duckFilter);
    st.duckFilter.connect(st.duckGain);
    st.duckGain.connect(out);
    try {
      const d = ctx.createDelay(1.0);
      d.delayTime.value = (60 / st.song.bpm) * 0.75;
      const fb = ctx.createGain();
      fb.gain.value = 0.3;
      const wet = ctx.createGain();
      wet.gain.value = 0.22;
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 2400;
      d.connect(tone);
      tone.connect(fb);
      fb.connect(d);
      tone.connect(wet);
      wet.connect(st.bus);
      st.delay = d;
    } catch (_) { st.delay = null; }
  }

  const MUSIC_LEVEL = 0.22;

  function startMusic() {
    if (!ctx || !out || st.playing || !st.musicOn) return;
    const song = SONGS[ID];
    if (!song) return;
    const at = scene();
    st.song = song;
    if (!st.bus) buildMusicBus();
    setSong(at.place, at.tense);
    st.playing = true;
    st.step = 0;
    st.bar = 0;
    st.heat = 0;
    st.hot = false;
    st.hush = 0;
    st.nextT = ctx.currentTime + 0.1;
    const g = st.bus.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(0.0001, ctx.currentTime);
    g.linearRampToValueAtTime(MUSIC_LEVEL, ctx.currentTime + 2.5);
    tick();
    st.timer = global.setInterval(tick, 40);
  }

  function stopMusic() {
    if (!st.playing) return;
    st.playing = false;
    if (st.timer) { global.clearInterval(st.timer); st.timer = 0; }
    if (ctx && st.bus) {
      const g = st.bus.gain;
      g.cancelScheduledValues(ctx.currentTime);
      g.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
    }
  }

  function duck(on) {
    st.duck = !!on;
    if (!ctx || !st.duckGain) return;
    const t = ctx.currentTime;
    st.duckGain.gain.setTargetAtTime(on ? 0.45 : 1, t, 0.25);
    st.duckFilter.frequency.setTargetAtTime(on ? 900 : 18000, t, 0.25);
  }

  // ---------- impact layers ----------
  const HEAT = { tap: 0, light: 0.07, hit: 0.13, big: 0.13, win: 0.45, lose: 0 };
  const GAP = { tap: 0.03, light: 0.04, hit: 0.05, big: 0.12, win: 0.35, lose: 0.4 };

  function layer(kind) {
    if (!live()) return;
    const t = ctx.currentTime + 0.002;
    if (lastCue[kind] && t - lastCue[kind] < GAP[kind]) return;
    lastCue[kind] = t;
    switch (kind) {
      case 'tap':
        burst(t, 0.012, 0.09, out, 'bandpass', 3200, 2600, 1.4);
        break;
      case 'light':
        burst(t, 0.018, 0.08, out, 'highpass', 4200);
        osc('triangle', 1760, t, 0.05, 0.04, out, { to: 2350, glide: 0.03 });
        break;
      case 'hit':
        burst(t, 0.05, 0.2, out, 'bandpass', 1400, 700, 0.9);
        osc('sine', 150, t, 0.12, 0.28, out, { to: 52, glide: 0.09 });
        break;
      case 'big':
        burst(t, 0.5, 0.3, out, 'lowpass', 2600, 160, 0.7);
        osc('sine', 96, t, 0.42, 0.42, out, { to: 34, glide: 0.35 });
        burst(t, 0.02, 0.22, out, 'highpass', 2500);
        break;
      case 'win': {
        const base = (st.song || SONGS[ID] || { root: 60 }).root + 24;
        [0, 4, 7, 12, 16].forEach((iv, i) => {
          osc('triangle', midiHz(base + iv), t + i * 0.055, 0.32, 0.06, out, {});
          if (st.delay) osc('sine', midiHz(base + iv + 12), t + i * 0.055, 0.2, 0.03, st.delay, {});
        });
        burst(t, 0.6, 0.05, out, 'highpass', 9000);
        break;
      }
      case 'lose':
        osc('sine', 120, t, 0.5, 0.3, out, { to: 40, glide: 0.45 });
        break;
      default:
        break;
    }
    if (kind === 'big' || kind === 'lose') pressMusic();
  }

  // A heavy moment pushes the music down for a beat, so the impact reads.
  function pressMusic() {
    if (!st.duckGain || st.duck) return;
    const t = ctx.currentTime;
    const g = st.duckGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.35, t);
    g.setTargetAtTime(1, t + 0.05, 0.35);
  }

  // ---------- haptics ----------
  const BUZZ = { tap: 8, light: 12, hit: 22, big: [38, 30, 60], win: [16, 60, 16, 60, 40], lose: [70, 50, 110] };
  const coarse = (() => {
    try { return global.matchMedia && global.matchMedia('(pointer: coarse)').matches; } catch (_) { return false; }
  })();
  let lastBuzz = 0;

  function buzz(kind) {
    if (!hapticsOn || !coarse || !nav || typeof nav.vibrate !== 'function') return;
    // Browsers refuse (and log) a vibration before the player's first tap.
    if (nav.userActivation && !nav.userActivation.hasBeenActive) return;
    const now = Date.now();
    const heavy = kind === 'big' || kind === 'win' || kind === 'lose';
    if (!heavy && now - lastBuzz < 70) return;
    lastBuzz = now;
    try { nav.vibrate(BUZZ[kind] || 10); } catch (_) { /* blocked */ }
  }

  function warm(kind) {
    if (!st.playing) return;
    if (kind === 'lose') { st.heat = 0; st.hot = false; st.hush = st.bar + 2; return; }
    st.heat = Math.min(1.4, st.heat + (HEAT[kind] || 0));
  }
  // Read once a bar, so a change always lands on the beat.
  function readHeat() {
    st.hot = st.heat >= (st.hot ? 0.3 : 0.6);
    st.heat *= 0.72;
  }

  // ---------- public ----------
  function cue(name) {
    const map = CUES[ID];
    const kind = map ? map[name] : null;
    if (!kind) return;
    buzz(kind);
    warm(kind);
    try { layer(kind); } catch (_) { /* never break the game's own sound */ }
  }

  function wrapSfx(obj) {
    if (!obj || typeof obj !== 'object' || obj.__nxFeel) return;
    const map = CUES[ID] || {};
    Object.keys(map).forEach((k) => {
      const fn = obj[k];
      if (typeof fn !== 'function') return;
      try {
        obj[k] = function () {
          cue(k);
          return fn.apply(this, arguments);
        };
      } catch (_) { /* frozen object: the game keeps its own sound, just without the extras */ }
    });
    try { Object.defineProperty(obj, '__nxFeel', { value: true }); } catch (_) { /* frozen */ }
  }

  function attach(audioCtx, master, sfxObj) {
    if (sfxObj) wrapSfx(sfxObj);
    if (!audioCtx || !master || typeof audioCtx.createGain !== 'function') return;
    if (ctx === audioCtx && out === master) return;
    if (st.playing) stopMusic();
    ctx = audioCtx;
    out = master;
    st.bus = null;
    noiseBuf = null;
    startMusic();
  }

  // Chimes for the shared end and level cards, through the game's own speakers.
  function ui(kind) {
    if (!live()) return false;
    const t = ctx.currentTime + 0.003;
    const base = (st.song || SONGS[ID] || { root: 60 }).root + 24;
    const notes = kind === 'star' ? [7, 12] : kind === 'best' ? [0, 4, 7, 12] : [12];
    notes.forEach((iv, i) => {
      osc('triangle', midiHz(base + iv), t + i * 0.07, 0.28, 0.09, out, {});
      osc('sine', midiHz(base + iv + 12), t + i * 0.07, 0.18, 0.035, out, {});
    });
    if (kind === 'star') { buzz('light'); burst(t, 0.25, 0.04, out, 'highpass', 8000); }
    if (kind === 'best') buzz('win');
    return true;
  }

  function setMusic(on) {
    st.musicOn = !!on;
    writePref('nx_music', st.musicOn);
    if (st.musicOn) startMusic(); else stopMusic();
  }
  function setHaptics(on) {
    hapticsOn = !!on;
    writePref('nx_haptics', hapticsOn);
  }

  if (doc) {
    doc.addEventListener('visibilitychange', () => {
      if (!doc.hidden && st.playing && ctx) st.nextT = ctx.currentTime + 0.06;
    });
  }

  function tap() {
    buzz('tap');
    try { layer('tap'); } catch (_) { /* optional */ }
  }

  const api = {
    attach,
    cue,
    tap,
    buzz,
    ui,
    duck,
    setMusic,
    setHaptics,
    get musicOn() { return st.musicOn; },
    get hapticsOn() { return hapticsOn; },
    get hasMusic() { return !!SONGS[ID]; },
    get playing() { return st.playing; },
    get hot() { return st.hot; },
    _song: () => st.song || SONGS[ID] || null,
    _tunes: () => [st.tuneA, st.tuneB],
    _cues: () => CUES[ID] || null
  };
  global.NexoraFeel = api;

  // ---------- music switch ----------
  // Every game's pause menu already has a "Sound" button. A "Music" button
  // goes right after it, copied from it so it looks like the game's own.
  const SOUND_BUTTONS = ['pauseSoundBtn', 'btn-pause-sound', 'btnPauseSound', 'pause-sound', 'btn-sound', 'soundBtn'];
  function musicLabel(tpl, on) {
    return tpl
      .replace('Sound', 'Music').replace('sound', 'music')
      .replace(/\b(On|Off)\b/, on ? 'On' : 'Off')
      .replace(/\b(on|off)\b/, on ? 'on' : 'off');
  }
  function mountMusicSwitch() {
    if (!doc || typeof doc.getElementById !== 'function' || !SONGS[ID] || doc.getElementById('nx-music-btn')) return null;
    let sound = null;
    for (const id of SOUND_BUTTONS) { sound = doc.getElementById(id); if (sound) break; }
    if (!sound || !sound.parentNode) return null;
    const row = sound.parentNode.classList && sound.parentNode.classList.contains('setting-row') ? sound.parentNode : null;
    const btn = sound.cloneNode(false);
    btn.id = 'nx-music-btn';
    btn.removeAttribute('aria-label');
    const isToggle = !!row; // a labelled row: the button only says On or Off
    // In another language the label may already be translated: start from the English one
    const label = (sound.textContent || '').trim();
    const tpl = isToggle ? 'On' : (/sound/i.test(label) ? label : 'Sound: On');
    const paint = () => {
      btn.textContent = isToggle ? (st.musicOn ? 'On' : 'Off') : musicLabel(tpl, st.musicOn);
      btn.setAttribute('aria-pressed', st.musicOn ? 'true' : 'false');
      if (isToggle) btn.classList.toggle('on', st.musicOn);
    };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setMusic(!st.musicOn);
      tap();
      paint();
    });
    paint();
    if (row) {
      const r = row.cloneNode(false);
      r.removeAttribute('id');
      r.removeAttribute('hidden');
      const label = doc.createElement('span');
      label.textContent = 'Music';
      r.appendChild(label);
      r.appendChild(btn);
      row.parentNode.insertBefore(r, row.nextSibling);
    } else {
      sound.parentNode.insertBefore(btn, sound.nextSibling);
    }
    return btn;
  }
  if (doc) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mountMusicSwitch);
    else mountMusicSwitch();
  }
  api._mountMusicSwitch = mountMusicSwitch;

  const q = Array.isArray(global.NexoraFeelQ) ? global.NexoraFeelQ : [];
  global.NexoraFeelQ = { push: (args) => { try { attach.apply(null, args || []); } catch (_) { /* ignore */ } return 0; } };
  q.forEach((args) => global.NexoraFeelQ.push(args));
})(typeof window !== 'undefined' ? window : globalThis);
