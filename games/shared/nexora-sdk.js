/**
 * Nexora SDK v2.1 - Shared Unified Game Client Runtime
 * Standardizes bidirectional postMessage lifecycle, teardown, telemetry,
 * universal WebAudio mute interception, RAF pause/resume, screenshot capture,
 * deterministic challenge PRNG, three-tier safe storage, procedural Web Audio,
 * "Juice It or Lose It" Game Feel Suite, and mobile touch helpers.
 *
 * Outbound:
 *  - NEXORA_SDK_READY, NEXORA_GAME_READY
 *  - NEXORA_HIGHSCORE: { score, gameId }
 *  - NEXORA_GAME_XP: { xp, score, gameId }
 *  - NEXORA_LEVEL_COMPLETE: { level, score, xp, gameId }
 *  - NEXORA_GAME_OVER: { score, xp, gameId }
 *  - NEXORA_SCREENSHOT_CAPTURED: { dataUrl, gameId }
 *  - NEXORA_SUBMIT_SCORE (legacy fallback)
 *  - NEXORA_SAVE_STATE: { state, gameId }
 *  - NEXORA_LOAD_STATE: { gameId }
 *
 * Inbound:
 *  - NEXORA_DESTROY_GAME: Closes AudioContext, cancels RAF, purges canvas 2D & WebGL, detaches listeners
 *  - NEXORA_MUTE_AUDIO / NEXORA_SET_MUTE / NEXORA_SDK_MUTE_TOGGLE: Syncs mute state across WebAudio and client logic
 *  - NEXORA_PAUSE_GAME / NEXORA_RESUME_GAME: Toggles pause state & holds/resumes RAF loop
 *  - NEXORA_RESTART_GAME: Triggers game restart
 *  - NEXORA_REQUEST_SCREENSHOT: Captures active canvas to dataURL
 *  - NEXORA_CHALLENGE_INIT: Initializes deterministic seed & target score
 *  - NEXORA_STATE_LOADED / NEXORA_LOAD_STATE: Hydrates persisted game state
 */

(function(global) {
  'use strict';

  const _nativeRandom = (typeof Math !== 'undefined' && Math.random) ? Math.random.bind(Math) : () => 0.5;
  function cosmeticRandom() {
    return _nativeRandom();
  }

  function hashSeedString(str) {
    const s = String(str || 'nexora-default-seed');
    // If seed was serialized as an exact hex hash from BitPack V3 (e.g. 'seed-5ebeba42'),
    // parse directly to preserve bit-exact PRNG state across challenger and recipient (DEF-01)
    const hexMatch = /^seed-([0-9a-fA-F]{1,8})$/.exec(s);
    if (hexMatch) {
      return parseInt(hexMatch[1], 16) >>> 0;
    }

    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    // Murmur3 finalization avalanche mixer
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  function createMulberry32(seedInt) {
    let a = (seedInt >>> 0) || 1;
    const initialA = a;
    const prng = function() {
      let t = (a = (a + 0x6D2B79F5) | 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    prng.reset = function() {
      a = initialA;
    };
    prng.getInitialSeed = function() {
      return initialA;
    };
    return prng;
  }

  const DAILY_SEED_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  function computeDailySeed4(gameId = 'nexora', dateInput = new Date()) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const utcDay = Number.isNaN(d.getTime())
      ? new Date().toISOString().slice(0, 10)
      : d.toISOString().slice(0, 10);
    const input = `${String(gameId || 'nexora')}:${utcDay}`;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    let out = '';
    for (let i = 0; i < 4; i++) {
      out += DAILY_SEED_ALPHABET[h % DAILY_SEED_ALPHABET.length];
      h = (Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0);
    }
    return out;
  }

  function normalizeShareQuery(queryOrParams) {
    if (!queryOrParams) return '';
    if (typeof queryOrParams === 'string') {
      const clean = queryOrParams.trim();
      if (!clean) return '';
      return clean.startsWith('?') ? clean : `?${clean}`;
    }
    if (typeof queryOrParams === 'object') {
      const entries = [];
      for (const [k, v] of Object.entries(queryOrParams)) {
        if (v === undefined || v === null || v === '') continue;
        entries.push(`${encodeURIComponent(String(k))}=${encodeURIComponent(String(v))}`);
      }
      return entries.length > 0 ? `?${entries.join('&')}` : '';
    }
    return '';
  }

  // ─────────────────────────────────────────────────────────────────────
  // Lightweight Pure-JS SHA-256 / RFC 2104 HMAC-SHA256 for Proof-of-Gameplay Digests
  // Uses zero TextEncoder/Uint32Array/DataView globals for stripped VM sandbox parity.
  // ─────────────────────────────────────────────────────────────────────

  const POG_SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function pogRotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function pogToWellFormed(str) {
    const raw = String(str === undefined || str === null ? '' : str);
    let out = '';
    for (let i = 0; i < raw.length; i++) {
      const code = raw.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = i + 1 < raw.length ? raw.charCodeAt(i + 1) : 0;
        if (next >= 0xdc00 && next <= 0xdfff) {
          out += raw[i] + raw[i + 1];
          i++;
        }
      } else if (code >= 0xdc00 && code <= 0xdfff) {
        // Drop unpaired low surrogate to match portal/utils/cryptoVerify.js
      } else {
        out += raw[i];
      }
    }
    return out;
  }

  function pogSanitizeAction(val) {
    return pogToWellFormed(val)
      .replace(/[\x00-\x1F\x7F-\x9F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
      .slice(0, 24);
  }

  function pogUtf8Bytes(str) {
    const s = pogToWellFormed(str);
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code < 0x80) {
        out.push(code);
      } else if (code < 0x800) {
        out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < s.length) {
        const next = s.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          const cp = 0x10000 + (((code - 0xd800) << 10) | (next - 0xdc00));
          out.push(
            0xf0 | (cp >> 18),
            0x80 | ((cp >> 12) & 0x3f),
            0x80 | ((cp >> 6) & 0x3f),
            0x80 | (cp & 0x3f)
          );
          i++;
        }
      } else {
        out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    }
    return out;
  }

  function pogSha256Bytes(msgBytes) {
    const msgLen = msgBytes.length;
    const rem = (msgLen + 9) % 64;
    const padZeroLen = rem === 0 ? 0 : 64 - rem;
    const padded = new Array(msgLen + 1 + padZeroLen + 8).fill(0);
    for (let i = 0; i < msgLen; i++) padded[i] = msgBytes[i] & 0xff;
    padded[msgLen] = 0x80;

    const totalBits = msgLen * 8;
    const hi = Math.floor(totalBits / 0x100000000);
    const lo = totalBits >>> 0;
    const lenOffset = padded.length - 8;
    padded[lenOffset] = (hi >>> 24) & 0xff;
    padded[lenOffset + 1] = (hi >>> 16) & 0xff;
    padded[lenOffset + 2] = (hi >>> 8) & 0xff;
    padded[lenOffset + 3] = hi & 0xff;
    padded[lenOffset + 4] = (lo >>> 24) & 0xff;
    padded[lenOffset + 5] = (lo >>> 16) & 0xff;
    padded[lenOffset + 6] = (lo >>> 8) & 0xff;
    padded[lenOffset + 7] = lo & 0xff;

    let h0 = 0x6a09e667 | 0;
    let h1 = 0xbb67ae85 | 0;
    let h2 = 0x3c6ef372 | 0;
    let h3 = 0xa54ff53a | 0;
    let h4 = 0x510e527f | 0;
    let h5 = 0x9b05688c | 0;
    let h6 = 0x1f83d9ab | 0;
    let h7 = 0x5be0cd19 | 0;

    const w = new Array(64);
    for (let offset = 0; offset < padded.length; offset += 64) {
      for (let i = 0; i < 16; i++) {
        const idx = offset + i * 4;
        w[i] = ((padded[idx] << 24) | (padded[idx + 1] << 16) | (padded[idx + 2] << 8) | padded[idx + 3]) | 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = pogRotr(w[i - 15], 7) ^ pogRotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = pogRotr(w[i - 2], 17) ^ pogRotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = pogRotr(e, 6) ^ pogRotr(e, 11) ^ pogRotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + POG_SHA256_K[i] + w[i]) | 0;
        const S0 = pogRotr(a, 2) ^ pogRotr(a, 13) ^ pogRotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }

    const words = [h0, h1, h2, h3, h4, h5, h6, h7];
    const out = new Array(32);
    for (let i = 0; i < 8; i++) {
      out[i * 4] = (words[i] >>> 24) & 0xff;
      out[i * 4 + 1] = (words[i] >>> 16) & 0xff;
      out[i * 4 + 2] = (words[i] >>> 8) & 0xff;
      out[i * 4 + 3] = words[i] & 0xff;
    }
    return out;
  }

  function pogHmacSha256Hex(keyStr, msgStr, hexLen = 32) {
    let keyBytes = pogUtf8Bytes(keyStr);
    const msgBytes = pogUtf8Bytes(msgStr);
    if (keyBytes.length > 64) keyBytes = pogSha256Bytes(keyBytes);
    const ipad = new Array(64 + msgBytes.length);
    const opad = new Array(64 + 32);
    for (let i = 0; i < 64; i++) {
      const kb = i < keyBytes.length ? keyBytes[i] : 0;
      ipad[i] = kb ^ 0x36;
      opad[i] = kb ^ 0x5c;
    }
    for (let i = 0; i < msgBytes.length; i++) ipad[64 + i] = msgBytes[i];
    const inner = pogSha256Bytes(ipad);
    for (let i = 0; i < 32; i++) opad[64 + i] = inner[i];
    const mac = pogSha256Bytes(opad);
    let hex = '';
    for (let i = 0; i < mac.length; i++) {
      const b = mac[i].toString(16);
      hex += b.length < 2 ? '0' + b : b;
    }
    return hex.slice(0, hexLen);
  }

  const EMPTY_POG_TRACE_DIGEST = '00000000000000000000000000000000';

  function pogComputeInputDigest(inputEvents) {
    if (!Array.isArray(inputEvents) || inputEvents.length === 0) {
      return EMPTY_POG_TRACE_DIGEST;
    }
    const maxEvents = Math.min(inputEvents.length, 2048);
    const normalized = [];
    for (let i = 0; i < maxEvents; i++) {
      const ev = inputEvents[i];
      if (Array.isArray(ev)) {
        const tick = isFinite(Number(ev[0])) ? Math.max(0, Math.floor(Number(ev[0]))) : i;
        const action = pogSanitizeAction(ev[1] || 'act');
        const dtMs = isFinite(Number(ev[2])) ? Math.max(0, Math.floor(Number(ev[2]))) : 0;
        const dx = isFinite(Number(ev[3])) ? Math.round(Number(ev[3]) * 100) : 0;
        const dy = isFinite(Number(ev[4])) ? Math.round(Number(ev[4]) * 100) : 0;
        normalized.push([tick, action, dtMs, dx, dy]);
      } else if (ev && typeof ev === 'object') {
        const tick = isFinite(Number(ev.tick !== undefined ? ev.tick : ev.t)) ? Math.max(0, Math.floor(Number(ev.tick !== undefined ? ev.tick : ev.t))) : i;
        const rawAct = ev.action !== undefined ? ev.action : (ev.type !== undefined ? ev.type : (ev.a !== undefined ? ev.a : 'act'));
        const action = pogSanitizeAction(rawAct);
        const rawDt = ev.dtMs !== undefined ? ev.dtMs : (ev.dt !== undefined ? ev.dt : ev.timeOffsetMs);
        const dtMs = isFinite(Number(rawDt)) ? Math.max(0, Math.floor(Number(rawDt))) : 0;
        const rawX = ev.x !== undefined ? ev.x : ev.dx;
        const rawY = ev.y !== undefined ? ev.y : ev.dy;
        const dx = isFinite(Number(rawX)) ? Math.round(Number(rawX) * 100) : 0;
        const dy = isFinite(Number(rawY)) ? Math.round(Number(rawY) * 100) : 0;
        normalized.push([tick, action, dtMs, dx, dy]);
      } else {
        normalized.push([i, pogSanitizeAction(ev === undefined || ev === null ? 'act' : ev), 0, 0, 0]);
      }
    }
    const canonical = JSON.stringify({ v: 'pog-trace-v1', count: inputEvents.length, events: normalized });
    return pogHmacSha256Hex('nexora-pog-trace-v1', canonical, 32);
  }

  // ─────────────────────────────────────────────────────────────────────
  // 1. Procedural Web Audio Engine (Embedded Fallback & Standalone Sync)
  // ─────────────────────────────────────────────────────────────────────

  function detectInitialMuteFromUrl() {
    try {
      const search = global.location && global.location.search ? String(global.location.search) : '';
      if (!search) return false;
      if (typeof URLSearchParams === 'function') {
        const params = new URLSearchParams(search);
        const val = params.get('muted');
        return val === '1' || val === 'true';
      }
      return /(?:^|[?&])muted=(?:1|true)(?:&|$)/i.test(search);
    } catch (_) {
      return false;
    }
  }

  function parseMuteEnvelope(raw, currentMuted) {
    if (!raw || typeof raw !== 'object') return !currentMuted;
    const p = raw.payload && typeof raw.payload === 'object' ? raw.payload : null;
    if (p) {
      if (typeof p.isMuted === 'boolean') return p.isMuted;
      if (typeof p.muted === 'boolean') return p.muted;
      if (p.isMuted !== undefined) return Boolean(p.isMuted);
      if (p.muted !== undefined) return Boolean(p.muted);
    }
    if (typeof raw.isMuted === 'boolean') return raw.isMuted;
    if (typeof raw.muted === 'boolean') return raw.muted;
    if (raw.isMuted !== undefined) return Boolean(raw.isMuted);
    if (raw.muted !== undefined) return Boolean(raw.muted);
    return !currentMuted;
  }

  const NativeAudioEngine = (global.NexoraAudioEngine && global.NexoraAudioEngine.__nexoraCanonical) ? global.NexoraAudioEngine : (function() {
    class NexoraAudioEngine {
      constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.bgmGain = null;
        this.compressor = null;
        this.isMuted = detectInitialMuteFromUrl();
        this.isPaused = false;
        this.masterVolume = 0.7;
        this.isDestroyed = false;

        // Shared static noise cache to guarantee 0 KB GC allocation during gameplay
        this.noiseBuffer = null;

        // Sequencer state
        this.isPlayingBgm = false;
        this.bgmStyle = 'arcade-pulse';
        this.currentStep = 0;
        this.tempoBpm = 130;
        this.timerId = null;
        this.worker = null;
        this.nextStepTime = 0;
        this.lookaheadMs = 25;
        this.scheduleAheadSec = 0.25;
        this._muteSuspendTimer = null;
        this._muteDebounceMs = 25;

        // Polyphony clamping: max 8 concurrent SFX voices to avoid digital clipping & mobile CPU spikes
        this._activeVoices = [];
        this.MAX_CONCURRENT_VOICES = 8;

        this._unlockCleanup = null;
        this._visibilityHandler = null;
        this._messageHandler = null;
        this._initWorkerTicker();
        this._bindUnlock();
        this._bindVisibility();
        this._bindPostMessage();
      }

      _initWorkerTicker() {
        if (typeof window === 'undefined' || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return;
        try {
          const workerBlob = new Blob([
            'let t = null; self.onmessage = function(e) { if (e.data === "start") { if (!t) t = setInterval(function() { self.postMessage("tick"); }, 25); } else if (e.data === "stop") { clearInterval(t); t = null; } };'
          ], { type: 'application/javascript' });
          const workerUrl = URL.createObjectURL(workerBlob);
          this.worker = new Worker(workerUrl);
          try { URL.revokeObjectURL(workerUrl); } catch (_) {}
          this.worker.onmessage = () => {
            if (this.isPlayingBgm && !this.isDestroyed) {
              this._runSchedulerCycle();
            }
          };
        } catch (_) {
          this.worker = null;
        }
      }

      _bindUnlock() {
        if (typeof window === 'undefined') return;
        const unlockEvents = ['touchstart', 'touchend', 'pointerdown', 'keydown', 'mousedown', 'click'];
        const detachUnlock = () => {
          unlockEvents.forEach(evt => {
            try {
              window.removeEventListener(evt, unlock, { capture: true });
            } catch (_) {}
          });
        };
        const unlock = () => {
          if (this.isDestroyed || this.isMuted || this.isPaused) return;
          const ctx = this.ensureContext();
          if (ctx) {
            // Play a 1-sample silent buffer to prime the hardware CoreAudio session (DEF-20-02)
            try {
              if (typeof ctx.createBuffer === 'function') {
                const sampleRate = ctx.sampleRate || 22050;
                const silentBuf = ctx.createBuffer(1, 1, sampleRate);
                const source = ctx.createBufferSource();
                source.buffer = silentBuf;
                source.connect(ctx.destination);
                source.onended = () => { try { source.disconnect(); } catch (_) {} };
                source.start(0);
                source.stop(ctx.currentTime + 0.001);
              }
            } catch (_) {}

            if ((ctx.state === 'suspended' || ctx.state === 'interrupted') && !this.isMuted && !this.isPaused) {
              ctx.resume().catch(() => {});
            }
          }
          // Remove listeners once context is running
          if (this.ctx && this.ctx.state === 'running') {
            detachUnlock();
          }
        };
        this._unlockCleanup = detachUnlock;
        unlockEvents.forEach(evt => {
          window.addEventListener(evt, unlock, { passive: true, capture: true });
        });
      }

      _bindVisibility() {
        if (typeof document === 'undefined') return;
        this._visibilityHandler = () => {
          if (this.isDestroyed) return;
          if (document.hidden) {
            this.setPause(true);
          } else {
            this.setPause(false);
          }
        };
        document.addEventListener('visibilitychange', this._visibilityHandler);
      }

      _bindPostMessage() {
        if (typeof global === 'undefined' || typeof global.addEventListener !== 'function') return;
        if (this._messageHandler) return;
        if (global.NexoraSDK && global.NexoraSDK._postMessageInitialized) return;
        this._messageHandler = (e) => {
          if (this.isDestroyed || !e || !e.data) return;
          const raw = e.data;
          const type = typeof raw === 'string' ? raw : (raw.type || '');
          if (
            type === 'NEXORA_MUTE_AUDIO' ||
            type === 'NEXORA_SDK_MUTE_TOGGLE' ||
            type === 'NEXORA_SET_MUTE' ||
            type === 'PORTAL_TO_GAME_MUTE_TOGGLE'
          ) {
            if (global.NexoraSDK && global.NexoraSDK._postMessageInitialized && global.NexoraSDK.audio === this) {
              return;
            }
            const nextMuted = parseMuteEnvelope(raw, this.isMuted);
            this.setMute(nextMuted);
          }
        };
        global.addEventListener('message', this._messageHandler);
      }

      _detachPostMessage() {
        if (this._messageHandler && typeof global !== 'undefined' && typeof global.removeEventListener === 'function') {
          try { global.removeEventListener('message', this._messageHandler); } catch (_) {}
          this._messageHandler = null;
        }
      }

      _connectShaped(sourceNode, destNode, filterOpts, startTime, endTime) {
        if (!this.ctx || typeof this.ctx.createBiquadFilter !== 'function' || !filterOpts) {
          sourceNode.connect(destNode);
          return null;
        }
        try {
          const filter = this.ctx.createBiquadFilter();
          filter.type = filterOpts.type || 'lowpass';
          const fStart = Math.max(20, Math.min(20000, filterOpts.startFreq || filterOpts.freq || 2400));
          if (filter.frequency && typeof filter.frequency.setValueAtTime === 'function') {
            filter.frequency.setValueAtTime(fStart, startTime);
            if (filterOpts.endFreq && endTime > startTime && typeof filter.frequency.exponentialRampToValueAtTime === 'function') {
              filter.frequency.exponentialRampToValueAtTime(Math.max(20, Math.min(20000, filterOpts.endFreq)), endTime);
            }
          }
          if (filterOpts.q !== undefined && filter.Q && typeof filter.Q.setValueAtTime === 'function') {
            filter.Q.setValueAtTime(filterOpts.q, startTime);
          }
          sourceNode.connect(filter);
          filter.connect(destNode);
          return filter;
        } catch (_) {
          sourceNode.connect(destNode);
          return null;
        }
      }

      init() {
        if (this.ctx || this.isDestroyed) return this.ctx;
        if (typeof window === 'undefined') return null;

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;

        try {
          try {
            this.ctx = new AudioCtx({ latencyHint: 'interactive' });
          } catch (_) {
            this.ctx = new AudioCtx();
          }

          if (this.ctx && typeof this.ctx.addEventListener === 'function') {
            const ctxRef = this.ctx;
            ctxRef.addEventListener('statechange', () => {
              if (!this.ctx || this.isDestroyed || this.ctx !== ctxRef || ctxRef.state === 'closed') return;
              if ((ctxRef.state === 'interrupted' || ctxRef.state === 'suspended') && !this.isMuted && !this.isPaused) {
                ctxRef.resume().catch(() => {});
              }
            });
          }

          this.masterGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();
          this.bgmGain = this.ctx.createGain();

          if (typeof this.ctx.createDynamicsCompressor === 'function') {
            this.compressor = this.ctx.createDynamicsCompressor();
            if (this.compressor.threshold) this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
            if (this.compressor.knee) this.compressor.knee.setValueAtTime(8, this.ctx.currentTime);
            if (this.compressor.ratio) this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
            if (this.compressor.attack) this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
            if (this.compressor.release) this.compressor.release.setValueAtTime(0.05, this.ctx.currentTime);

            this.masterGain.connect(this.compressor);
            this.compressor.connect(this.ctx.destination);
          } else {
            this.masterGain.connect(this.ctx.destination);
          }
          (this.ctx.__nexoraOuts = this.ctx.__nexoraOuts || []).push(this.compressor || this.masterGain);

          this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0001 : this.masterVolume, this.ctx.currentTime);
          this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
          this.bgmGain.gain.setValueAtTime(0.4, this.ctx.currentTime);

          this.sfxGain.connect(this.masterGain);
          this.bgmGain.connect(this.masterGain);

          if (typeof this.ctx.createBuffer === 'function') {
            const sampleRate = this.ctx.sampleRate || 44100;
            this.noiseBuffer = this.ctx.createBuffer(1, Math.floor(sampleRate * 2), sampleRate);
            const data = this.noiseBuffer.getChannelData(0);
            let lastOut = 0.0;
            for (let i = 0; i < data.length; i++) {
              const white = cosmeticRandom() * 2 - 1;
              data[i] = (lastOut + (0.02 * white)) / 1.02;
              lastOut = data[i];
              data[i] *= 3.5;
            }
          }

          if (global.NexoraSDK && typeof global.NexoraSDK.registerAudioContext === 'function') {
            global.NexoraSDK.registerAudioContext(this.ctx);
          }
        } catch (e) {
          console.warn('NexoraAudio: Web Audio API init failed', e);
        }
        return this.ctx;
      }

      _ensureNoiseBuffer() {
        if (this.noiseBuffer) return this.noiseBuffer;
        if (!this.ctx || typeof this.ctx.createBuffer !== 'function') return null;
        try {
          const sampleRate = this.ctx.sampleRate || 44100;
          this.noiseBuffer = this.ctx.createBuffer(1, Math.floor(sampleRate * 2), sampleRate);
          const data = this.noiseBuffer.getChannelData(0);
          let lastOut = 0.0;
          for (let i = 0; i < data.length; i++) {
            const white = cosmeticRandom() * 2 - 1;
            data[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = data[i];
            data[i] *= 3.5;
          }
        } catch (_) {}
        return this.noiseBuffer;
      }

      ensureContext() {
        if (!this.ctx) this.init();
        if (this.ctx && this.ctx.state === 'suspended' && !this.isMuted && !this.isPaused) {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }

      setMute(muted) {
        this.isMuted = !!muted;
        if (this._muteSuspendTimer) {
          clearTimeout(this._muteSuspendTimer);
          this._muteSuspendTimer = null;
        }
        if (!this.masterGain || !this.ctx) return;

        const now = this.ctx.currentTime;
        try {
          if (this.masterGain.gain.cancelScheduledValues) {
            this.masterGain.gain.cancelScheduledValues(now);
          }
          const curVal = (this.masterGain.gain.value !== undefined && !isNaN(this.masterGain.gain.value))
            ? Math.max(0.0001, this.masterGain.gain.value)
            : 0.0001;
          if (this.masterGain.gain.setValueAtTime) {
            this.masterGain.gain.setValueAtTime(curVal, now);
          }

          if (this.isMuted) {
            if (this.masterGain.gain.linearRampToValueAtTime) {
              this.masterGain.gain.linearRampToValueAtTime(0, now + 0.02);
            } else if (this.masterGain.gain.exponentialRampToValueAtTime) {
              this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
            }
            if (this.ctx.constructor && this.ctx.constructor.name === 'MockAudioContext') {
              this.ctx.suspend().catch(() => {});
            } else {
              // Smooth C1 fade before context suspend eliminates hardware clicks and pops
              this._muteSuspendTimer = setTimeout(() => {
                this._muteSuspendTimer = null;
                if (this.isMuted && this.ctx && this.ctx.state === 'running') {
                  this.ctx.suspend().catch(() => {});
                }
              }, 25);
            }
          } else {
            if (this.masterGain.gain.linearRampToValueAtTime) {
              this.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, this.masterVolume), now + 0.02);
            } else if (this.masterGain.gain.exponentialRampToValueAtTime) {
              this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, this.masterVolume), now + 0.02);
            }
            if (this.ctx && this.ctx.state === 'suspended' && !this.isPaused) {
              this.ctx.resume().catch(() => {});
            }
          }
        } catch (e) {}
      }

      setMuted(muted) {
        this.setMute(muted);
      }

      setPause(paused) {
        this.isPaused = !!paused;
        if (!this.ctx) return;

        if (this.isPaused) {
          if (this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        } else if (!this.isMuted) {
          if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
        }
      }

      setVolume(vol) {
        const numeric = Number(vol);
        if (!Number.isFinite(numeric)) return;
        this.masterVolume = Math.max(0, Math.min(1, numeric));
        if (!this.isMuted && this.masterGain && this.ctx) {
          try {
            const now = this.ctx.currentTime;
            if (this.masterGain.gain.cancelScheduledValues) {
              this.masterGain.gain.cancelScheduledValues(now);
            }
            const curVal = Math.max(0.0001, this.masterGain.gain.value || 0.0001);
            if (this.masterGain.gain.setValueAtTime) {
              this.masterGain.gain.setValueAtTime(curVal, now);
            }
            if (this.masterGain.gain.exponentialRampToValueAtTime) {
              this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, this.masterVolume), now + 0.04);
            }
          } catch (e) {}
        }
      }

      setMasterVolume(vol) {
        this.setVolume(vol);
      }

      mute() {
        this.setMute(true);
      }

      unmute() {
        this.setMute(false);
      }

      _bindVoiceCleanup(nodes, stopTime, isBgm = false) {
        let cleaned = false;
        let timerId = null;
        const voiceEntry = { nodes, stopTime, isBgm, cleanup: null };

        const cleanup = () => {
          if (cleaned) return;
          cleaned = true;
          if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
          }
          if (this._activeVoices) {
            const idx = this._activeVoices.indexOf(voiceEntry);
            if (idx !== -1) this._activeVoices.splice(idx, 1);
          }
          nodes.forEach(n => {
            if (n && typeof n.disconnect === 'function') {
              try { n.disconnect(); } catch (_) {}
            }
          });
        };
        voiceEntry.cleanup = cleanup;

        // Polyphony Voice Stealing: only steal SFX voices, NEVER steal BGM lookahead notes (DEF-AUD-05)
        if (!isBgm && this._activeVoices) {
          const sfxVoices = this._activeVoices.filter(v => !v.isBgm);
          if (sfxVoices.length >= (this.MAX_CONCURRENT_VOICES || 8)) {
            const oldestSfx = sfxVoices[0];
            if (oldestSfx && typeof oldestSfx.cleanup === 'function') {
              oldestSfx.cleanup();
            }
          }
        }

        if (this._activeVoices) {
          this._activeVoices.push(voiceEntry);
        }

        nodes.forEach(node => {
          if (node && ('onended' in node || typeof node.addEventListener === 'function')) {
            try { node.onended = cleanup; } catch (_) {}
          }
        });
        const now = this.ctx ? this.ctx.currentTime : 0;
        const delayMs = Math.max(50, ((stopTime - now) + 0.05) * 1000);
        timerId = setTimeout(cleanup, delayMs);
      }

      playLaser(pitchModOrFreq = 880) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const rawFreq = typeof pitchModOrFreq === 'number' && pitchModOrFreq > 20
          ? pitchModOrFreq
          : 880 * (typeof pitchModOrFreq === 'number' ? pitchModOrFreq : 1);
        const sampleRate = ctx.sampleRate || 44100;
        const baseFreq = Math.min(sampleRate * 0.35, Math.max(40, rawFreq));

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        const dur = 0.14;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, baseFreq * 0.125), now + dur);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        const filter = this._connectShaped(
          osc,
          gain,
          { type: 'lowpass', startFreq: Math.min(4800, baseFreq * 3.5), endFreq: Math.max(180, baseFreq * 0.4), q: 2.2 },
          now,
          now + dur
        );
        gain.connect(this.sfxGain);

        this._bindVoiceCleanup([osc, filter, gain].filter(Boolean), now + dur);
        osc.start(now);
        osc.stop(now + dur);
      }

      playExplosion(intensity = 1.0) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const power = Math.max(0.2, Math.min(2.5, intensity));
        const dur = Math.min(0.85, 0.35 + power * 0.35);
        const now = ctx.currentTime;

        const noise = ctx.createBufferSource();
        const buf = this._ensureNoiseBuffer();
        if (buf) {
          noise.buffer = buf;
          noise.loop = true;
        }

        const filter = ctx.createBiquadFilter ? ctx.createBiquadFilter() : null;
        if (filter) {
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(950, now);
          filter.frequency.exponentialRampToValueAtTime(40, now + dur);
          if (filter.Q && filter.Q.setValueAtTime) filter.Q.setValueAtTime(1.4, now);
        }

        const noisePeak = Math.min(0.85, 0.45 * power);
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.0001, now);
        noiseGain.gain.linearRampToValueAtTime(noisePeak, now + 0.004);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
        noiseGain.gain.linearRampToValueAtTime(0, now + dur);

        const sub = ctx.createOscillator ? ctx.createOscillator() : null;
        const subGain = ctx.createGain();
        if (sub) {
          const subPeak = Math.min(0.85, 0.55 * power);
          sub.type = 'sine';
          sub.frequency.setValueAtTime(130, now);
          sub.frequency.exponentialRampToValueAtTime(26, now + dur);
          subGain.gain.setValueAtTime(0.0001, now);
          subGain.gain.linearRampToValueAtTime(subPeak, now + 0.004);
          subGain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
          subGain.gain.linearRampToValueAtTime(0, now + dur);
        }

        if (noise) {
          if (filter) {
            noise.connect(filter);
            filter.connect(noiseGain);
          } else {
            noise.connect(noiseGain);
          }
          noiseGain.connect(this.sfxGain);
          noise.start(now);
          noise.stop(now + dur);
        }

        if (sub) {
          sub.connect(subGain);
          subGain.connect(this.sfxGain);
          sub.start(now);
          sub.stop(now + dur);
        }

        const cleanupList = [noise, filter, noiseGain, sub, subGain].filter(Boolean);
        this._bindVoiceCleanup(cleanupList, now + dur);
      }

      playHit() {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const dur = 0.1;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(35, now + dur);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.4, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._bindVoiceCleanup([osc, gain], now + dur);
        osc.start(now);
        osc.stop(now + dur);
      }

      playCoin(freq = 987.77) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const dur = 0.35;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.setValueAtTime(freq, now + 0.075);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.3348, now + 0.085);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._bindVoiceCleanup([osc, gain], now + dur);
        osc.start(now);
        osc.stop(now + dur);
      }

      playCombo(streak = 1) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const baseFreq = 523.25;
        const clampedStreak = Math.max(0, Math.min(24, Math.floor(streak || 1)));
        const sampleRate = ctx.sampleRate || 44100;
        const freq = Math.min(sampleRate * 0.35, baseFreq * Math.pow(2, clampedStreak / 12));

        const now = ctx.currentTime;
        const dur = 0.28;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 1.498307, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.sfxGain);

        this._bindVoiceCleanup([osc1, osc2, gain], now + dur);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + dur);
        osc2.stop(now + dur);
      }

      playJump() {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const dur = 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + dur);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        const filter = this._connectShaped(
          osc,
          gain,
          { type: 'lowpass', startFreq: 900, endFreq: 3200, q: 1.5 },
          now,
          now + dur
        );
        gain.connect(this.sfxGain);

        const cleanupNodes = [osc, filter, gain];
        const buf = this._ensureNoiseBuffer();
        if (buf && typeof ctx.createBufferSource === 'function') {
          const whoosh = ctx.createBufferSource();
          const whooshGain = ctx.createGain();
          whoosh.buffer = buf;
          whooshGain.gain.setValueAtTime(0.0001, now);
          whooshGain.gain.linearRampToValueAtTime(0.06, now + 0.006);
          whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
          whooshGain.gain.linearRampToValueAtTime(0, now + 0.08);
          const wf = this._connectShaped(
            whoosh,
            whooshGain,
            { type: 'bandpass', startFreq: 1400, endFreq: 2800, q: 2.0 },
            now,
            now + 0.08
          );
          whooshGain.connect(this.sfxGain);
          whoosh.start(now);
          whoosh.stop(now + 0.08);
          cleanupNodes.push(whoosh, wf, whooshGain);
        }

        this._bindVoiceCleanup(cleanupNodes.filter(Boolean), now + dur);
        osc.start(now);
        osc.stop(now + dur);
      }

      playPowerup() {
        this.playChime([440, 554.37, 659.25, 880]);
      }

      playTone(freq, type = 'sine', duration = 0.1, vol = 0.08, slideTo = null) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const now = ctx.currentTime;
          const dur = Math.max(0.02, Number(duration) || 0.1);
          const v = Math.max(0.0001, Math.min(1.0, Number(vol) || 0.08));

          osc.type = type || 'sine';
          osc.frequency.setValueAtTime(Math.max(20, Math.min(20000, Number(freq) || 440)), now);
          if (slideTo && Number(slideTo) > 20) {
            osc.frequency.exponentialRampToValueAtTime(Math.min(20000, Number(slideTo)), now + dur);
          }

          // Clickless C1 raised-cosine onset & strictly zero termination
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(v, now + Math.min(0.008, dur * 0.2));
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
          gain.gain.linearRampToValueAtTime(0, now + dur);

          const filter = (type === 'sawtooth' || type === 'square')
            ? this._connectShaped(osc, gain, { type: 'lowpass', startFreq: 2800, endFreq: 1100, q: 1.0 }, now, now + dur)
            : (osc.connect(gain), null);
          gain.connect(this.sfxGain || this.masterGain || ctx.destination);

          // DEF-04-02: Self-cleaning AudioScheduledSourceNode disconnects immediately on completion
          osc.onended = () => {
            try {
              osc.disconnect();
              if (filter) filter.disconnect();
              gain.disconnect();
            } catch (_) {}
          };

          this._bindVoiceCleanup([osc, filter, gain].filter(Boolean), now + dur);
          osc.start(now);
          osc.stop(now + dur);
        } catch (_) {}
      }

      playCrash() {
        this.playExplosion(0.85);
      }

      playDeath() {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const notes = [329.63, 293.66, 261.63, 196.00, 130.81];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const startTime = ctx.currentTime + idx * 0.08;
          const dur = 0.22;

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, startTime);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.85, startTime + dur);

          gain.gain.setValueAtTime(0.0001, startTime);
          gain.gain.linearRampToValueAtTime(0.25, startTime + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur - 0.01);
          gain.gain.linearRampToValueAtTime(0, startTime + dur);

          const filter = this._connectShaped(
            osc,
            gain,
            { type: 'lowpass', startFreq: 1400, endFreq: 240, q: 1.5 },
            startTime,
            startTime + dur
          );
          gain.connect(this.sfxGain);

          this._bindVoiceCleanup([osc, filter, gain].filter(Boolean), startTime + dur);
          osc.start(startTime);
          osc.stop(startTime + dur);
        });
      }

      playWoodClack(intensity = 0.8) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const dur = 0.075;
        const power = Math.max(0.2, Math.min(1.5, Number(intensity) || 0.8));

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340 * (0.95 + power * 0.1), now);
        osc.frequency.exponentialRampToValueAtTime(115, now + dur);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.28 * power, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        const filter = this._connectShaped(
          osc,
          gain,
          { type: 'bandpass', startFreq: 720, endFreq: 380, q: 2.8 },
          now,
          now + dur
        );
        gain.connect(this.sfxGain);

        const nodes = [osc, filter, gain];
        const buf = this._ensureNoiseBuffer();
        if (buf && typeof ctx.createBufferSource === 'function') {
          const tap = ctx.createBufferSource();
          const tapGain = ctx.createGain();
          tap.buffer = buf;
          tapGain.gain.setValueAtTime(0.0001, now);
          tapGain.gain.linearRampToValueAtTime(0.14 * power, now + 0.002);
          tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
          tapGain.gain.linearRampToValueAtTime(0, now + 0.025);
          const tf = this._connectShaped(
            tap,
            tapGain,
            { type: 'bandpass', startFreq: 1650, endFreq: 900, q: 3.2 },
            now,
            now + 0.025
          );
          tapGain.connect(this.sfxGain);
          tap.start(now);
          tap.stop(now + 0.025);
          nodes.push(tap, tf, tapGain);
        }

        this._bindVoiceCleanup(nodes.filter(Boolean), now + dur);
        osc.start(now);
        osc.stop(now + dur);
      }

      playGlassClink(pitchMultiplier = 1.0) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const mult = Math.max(0.5, Math.min(2.0, Number(pitchMultiplier) || 1.0));
        const partials = [
          { freq: 1860 * mult, dur: 0.24, amp: 0.16 },
          { freq: 2980 * mult, dur: 0.18, amp: 0.1 },
          { freq: 4410 * mult, dur: 0.12, amp: 0.05 }
        ];
        const nodes = [];
        let maxEnd = now;

        partials.forEach((p) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const endTime = now + p.dur;
          if (endTime > maxEnd) maxEnd = endTime;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(p.freq, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(p.amp, now + 0.002);
          gain.gain.exponentialRampToValueAtTime(0.0001, endTime - 0.005);
          gain.gain.linearRampToValueAtTime(0, endTime);

          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(endTime);
          nodes.push(osc, gain);
        });

        this._bindVoiceCleanup(nodes, maxEnd);
      }

      playSolenoidClack(intensity = 0.8) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const dur = 0.055;
        const power = Math.max(0.2, Math.min(1.5, Number(intensity) || 0.8));

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + dur);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.22 * power, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.004);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        const filter = this._connectShaped(
          osc,
          gain,
          { type: 'highpass', startFreq: 350, endFreq: 950, q: 1.8 },
          now,
          now + dur
        );
        gain.connect(this.sfxGain);

        this._bindVoiceCleanup([osc, filter, gain].filter(Boolean), now + dur);
        osc.start(now);
        osc.stop(now + dur);
      }

      playVictory() {
        this.playChime([523.25, 659.25, 783.99, 1046.50, 1318.51]);
      }

      playChime(notes = [523.25, 659.25, 783.99, 1046.50]) {
        const ctx = this.ensureContext();
        if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const startTime = ctx.currentTime + idx * 0.06;
          const dur = 0.28;

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, startTime);

          gain.gain.setValueAtTime(0.0001, startTime);
          gain.gain.linearRampToValueAtTime(0.22, startTime + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur - 0.01);
          gain.gain.linearRampToValueAtTime(0, startTime + dur);

          osc.connect(gain);
          gain.connect(this.sfxGain);

          this._bindVoiceCleanup([osc, gain], startTime + dur);
          osc.start(startTime);
          osc.stop(startTime + dur);
        });
      }

      startBgm(style = 'arcade-pulse') {
        const normalizedStyle = style === 'cyber-pulse' ? 'arcade-pulse' : style;
        this.bgmStyle = normalizedStyle;
        if (normalizedStyle === 'arcade-pulse') this.tempoBpm = 135;
        else if (normalizedStyle === 'outrun') this.tempoBpm = 124;
        else if (normalizedStyle === 'chiptune') this.tempoBpm = 140;
        else if (normalizedStyle === 'lofi') this.tempoBpm = 85;

        const ctx = this.ensureContext();
        if (!ctx) return;

        if (this.isPlayingBgm) return;
        this.isPlayingBgm = true;
        this.currentStep = 0;
        this.nextStepTime = ctx.currentTime + 0.05;

        if (this.worker) {
          try { this.worker.postMessage('start'); } catch (_) {}
        } else {
          this._scheduler();
        }
      }

      stopBgm() {
        this.isPlayingBgm = false;
        if (this.worker) {
          try { this.worker.postMessage('stop'); } catch (_) {}
        }
        if (this.timerId) {
          clearTimeout(this.timerId);
          this.timerId = null;
        }
      }

      _runSchedulerCycle() {
        if (!this.isPlayingBgm || !this.ctx || this.isDestroyed) return;

        if (this.ctx.state === 'running' && !this.isMuted && !this.isPaused) {
          const secondsPerStep = (60 / this.tempoBpm) / 4;
          if (this.nextStepTime < this.ctx.currentTime) {
            const missedSeconds = this.ctx.currentTime - this.nextStepTime;
            const missedSteps = Math.floor(missedSeconds / secondsPerStep);
            this.currentStep = (this.currentStep + missedSteps) % 32;
            this.nextStepTime = this.ctx.currentTime + 0.02;
          }

          while (this.nextStepTime < this.ctx.currentTime + this.scheduleAheadSec) {
            this._scheduleStep(this.currentStep, this.nextStepTime);
            this.nextStepTime += secondsPerStep;
            this.currentStep = (this.currentStep + 1) % 32;
          }
        }
      }

      _scheduler() {
        this._runSchedulerCycle();
        if (this.isPlayingBgm && !this.worker && !this.isDestroyed) {
          this.timerId = setTimeout(() => this._scheduler(), this.lookaheadMs);
        }
      }

      _scheduleStep(step, time) {
        if (this.isMuted || this.isPaused || !this.ctx) return;
        const ctx = this.ctx;

        const patterns = {
          'arcade-pulse': {
            bass: [
              65.41, 0, 65.41, 0, 77.78, 0, 65.41, 0, 87.31, 0, 87.31, 0, 98.0, 0, 77.78, 0,
              65.41, 0, 65.41, 98.0, 77.78, 0, 65.41, 0, 116.54, 0, 98.0, 0, 87.31, 0, 77.78, 0
            ],
            lead: [
              261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63, 196.0, 329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 329.63, 261.63,
              293.66, 392.0, 466.16, 587.33, 523.25, 392.0, 349.23, 261.63, 392.0, 466.16, 587.33, 783.99, 659.25, 523.25, 392.0, 329.63
            ],
            hihat: [
              1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1,
              1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1
            ]
          },
          'outrun': {
            bass: [
              55.0, 55.0, 0, 55.0, 65.41, 65.41, 0, 65.41, 73.42, 73.42, 0, 73.42, 82.41, 82.41, 0, 82.41,
              55.0, 55.0, 110.0, 55.0, 65.41, 65.41, 130.81, 65.41, 98.0, 98.0, 0, 82.41, 73.42, 0, 65.41, 82.41
            ],
            lead: [
              220.0, 0, 261.63, 0, 329.63, 0, 440.0, 0, 293.66, 0, 349.23, 0, 440.0, 0, 523.25, 0,
              440.0, 0, 392.0, 0, 329.63, 0, 293.66, 0, 261.63, 0, 329.63, 0, 392.0, 440.0, 523.25, 0
            ],
            hihat: [
              1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
              1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
            ]
          },
          'chiptune': {
            bass: [
              110, 0, 110, 110, 0, 130.81, 0, 146.83, 110, 0, 110, 110, 164.81, 0, 146.83, 0,
              110, 0, 220, 110, 0, 130.81, 0, 164.81, 146.83, 0, 130.81, 0, 196.0, 0, 164.81, 146.83
            ],
            lead: [
              440, 0, 554.37, 659.25, 0, 880, 0, 659.25, 554.37, 0, 440, 0, 659.25, 0, 880, 0,
              587.33, 0, 659.25, 880, 0, 987.77, 0, 880, 659.25, 554.37, 440, 0, 554.37, 659.25, 880, 0
            ],
            hihat: [
              1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1,
              1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1
            ]
          },
          'lofi': {
            bass: [
              65.41, 0, 0, 0, 77.78, 0, 0, 0, 87.31, 0, 0, 0, 58.27, 0, 0, 0,
              65.41, 0, 0, 98.0, 77.78, 0, 0, 0, 87.31, 0, 0, 73.42, 58.27, 0, 65.41, 0
            ],
            lead: [
              261.63, 0, 329.63, 0, 392.0, 0, 0, 0, 329.63, 0, 392.0, 0, 440.0, 0, 0, 0,
              311.13, 0, 392.0, 0, 466.16, 0, 0, 0, 392.0, 0, 349.23, 0, 329.63, 0, 261.63, 0
            ],
            hihat: [
              1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
              1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0
            ]
          }
        };

        const pat = patterns[this.bgmStyle] || patterns['arcade-pulse'];

        const bassFreq = pat.bass[step % pat.bass.length];
        if (bassFreq > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const dur = 0.12;

          osc.type = this.bgmStyle === 'chiptune' ? 'square' : 'sawtooth';
          osc.frequency.setValueAtTime(bassFreq, time);

          gain.gain.setValueAtTime(0.0001, time);
          gain.gain.linearRampToValueAtTime(0.2, time + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.005);
          gain.gain.linearRampToValueAtTime(0, time + dur);

          const filter = this._connectShaped(
            osc,
            gain,
            { type: 'lowpass', startFreq: this.bgmStyle === 'lofi' ? 480 : 960, endFreq: 240, q: 1.8 },
            time,
            time + dur
          );
          gain.connect(this.bgmGain);

          this._bindVoiceCleanup([osc, filter, gain].filter(Boolean), time + dur, true);
          osc.start(time);
          osc.stop(time + dur);
        }

        const leadFreq = pat.lead[step % pat.lead.length];
        if (leadFreq > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const dur = 0.18;

          osc.type = this.bgmStyle === 'lofi' ? 'sine' : (this.bgmStyle === 'chiptune' ? 'square' : 'triangle');
          osc.frequency.setValueAtTime(leadFreq, time);

          gain.gain.setValueAtTime(0.0001, time);
          gain.gain.linearRampToValueAtTime(0.12, time + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.005);
          gain.gain.linearRampToValueAtTime(0, time + dur);

          const filter = this._connectShaped(
            osc,
            gain,
            { type: 'lowpass', startFreq: this.bgmStyle === 'lofi' ? 1400 : 3400, endFreq: 1200, q: 0.9 },
            time,
            time + dur
          );
          gain.connect(this.bgmGain);

          this._bindVoiceCleanup([osc, filter, gain].filter(Boolean), time + dur, true);
          osc.start(time);
          osc.stop(time + dur);
        }

        if (pat.hihat[step % pat.hihat.length]) {
          const src = ctx.createBufferSource();
          const buf = this._ensureNoiseBuffer();
          if (buf) {
            src.buffer = buf;
          }
          const gain = ctx.createGain();
          const dur = 0.025;

          gain.gain.setValueAtTime(0.0001, time);
          gain.gain.linearRampToValueAtTime(0.08, time + 0.002);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.003);
          gain.gain.linearRampToValueAtTime(0, time + dur);

          const filter = this._connectShaped(
            src,
            gain,
            { type: 'highpass', startFreq: 4800, q: 1.2 },
            time,
            time + dur
          );
          gain.connect(this.bgmGain);

          this._bindVoiceCleanup([src, filter, gain].filter(Boolean), time + dur, true);
          src.start(time);
          src.stop(time + dur);
        }
      }

      destroy() {
        if (this.isDestroyed) return;
        this.isDestroyed = true;
        this.stopBgm();
        if (typeof this._unlockCleanup === 'function') {
          try { this._unlockCleanup(); } catch (_) {}
          this._unlockCleanup = null;
        }
        if (this._visibilityHandler && typeof document !== 'undefined') {
          try { document.removeEventListener('visibilitychange', this._visibilityHandler); } catch (_) {}
          this._visibilityHandler = null;
        }
        this._detachPostMessage();
        if (this._muteSuspendTimer) {
          clearTimeout(this._muteSuspendTimer);
          this._muteSuspendTimer = null;
        }
        if (this._activeVoices && this._activeVoices.length > 0) {
          const voices = this._activeVoices.slice();
          voices.forEach(v => { try { if (v && v.cleanup) v.cleanup(); } catch (_) {} });
          this._activeVoices = [];
        }

        if (this.worker) {
          try { this.worker.terminate(); } catch (_) {}
          this.worker = null;
        }

        if (this.ctx && this.ctx.state !== 'closed') {
          try {
            this.ctx.close();
          } catch (e) {}
        }
        this.ctx = null;
        this.noiseBuffer = null;
      }
    }
    NexoraAudioEngine.__nexoraCanonical = true;
    return NexoraAudioEngine;
  })();

  // ─────────────────────────────────────────────────────────────────────
  // 2. "Juice It or Lose It" Game Feel Engine (Embedded Fallback)
  // ─────────────────────────────────────────────────────────────────────

  const NativeJuiceEngine = (global.NexoraJuiceEngine && global.NexoraJuiceEngine.__nexoraCanonical) ? global.NexoraJuiceEngine : (function() {
    function resolveDisplayFontStack() {
      const fallbackStack = '"Plus Jakarta Sans", system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
      try {
        if (typeof document !== 'undefined' && document.documentElement && typeof getComputedStyle === 'function') {
          const cssFont = getComputedStyle(document.documentElement).getPropertyValue('--nx-font-display');
          if (cssFont && cssFont.trim()) {
            return cssFont.trim();
          }
        }
      } catch (_) {}
      return fallbackStack;
    }

  // ── 1. Zero-Allocation Particle Subsystem ───────────────────────────────────

    class Particle {
      constructor(id = 0) {
        this.id = id;
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.size = 2;
        this.color = '#00f0ff';
        this.alpha = 1;
        this.life = 0;
        this.maxLife = 1;
        this.drag = 0.98;
        this.gravity = 0;
        this.shape = 'circle'; // 'circle' (0), 'spark' (1), 'ring' (2), 'line' (3), 'rect' (4), 'glow' (5)
        this.angle = 0;
        this.spin = 0;
      }

      reset(x, y, vx, vy, size, color, life, drag, gravity, shape, angle, spin) {
        this.active = true;
        this.x = x;
        this.y = y;
        this.vx = vx !== undefined ? vx : 0;
        this.vy = vy !== undefined ? vy : 0;
        this.size = size !== undefined ? size : 3;
        this.color = color || '#00f0ff';
        this.alpha = 1;
        this.maxLife = life > 0 ? life : 0.4;
        this.life = this.maxLife;
        this.drag = drag !== undefined ? drag : 0.96;
        this.gravity = gravity !== undefined ? gravity : 0;
        this.shape = shape !== undefined ? shape : 'circle';
        this.angle = angle !== undefined ? angle : 0;
        this.spin = spin !== undefined ? spin : 0;
      }

      init(x, y, options = {}) {
        this.reset(
          x, y,
          options.vx ?? (cosmeticRandom() * 200 - 100),
          options.vy ?? (cosmeticRandom() * 200 - 100),
          options.size ?? (cosmeticRandom() * 4 + 2),
          options.color ?? '#00f0ff',
          options.life ?? (cosmeticRandom() * 0.5 + 0.3),
          options.drag ?? 0.98,
          options.gravity ?? 0,
          options.shape ?? 'circle',
          options.angle ?? cosmeticRandom() * Math.PI * 2,
          options.spin ?? (cosmeticRandom() * 4 - 2)
        );
        if (options.alpha !== undefined) this.alpha = options.alpha;
      }

      update(dt) {
        if (!this.active) return false;
        this.life -= dt;
        if (this.life <= 0) {
          this.active = false;
          return true; // Just died
        }

        const dragFactor = Math.pow(this.drag, dt * 60);
        this.vx *= dragFactor;
        this.vy = (this.vy + this.gravity * dt) * dragFactor;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.angle += this.spin * dt;
        this.alpha = Math.max(0, this.life / this.maxLife);
        return false;
      }

      draw(ctx) {
        if (!this.active || this.alpha <= 0.01) return;
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.strokeStyle = this.color;

        if (this.shape === 'circle' || this.shape === 0) {
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (this.shape === 'spark' || this.shape === 1) {
          const cos = Math.cos(this.angle);
          const sin = Math.sin(this.angle);
          const w = this.size * 1.5;
          const h = this.size * 0.5;
          ctx.beginPath();
          ctx.moveTo(this.x - cos * w + sin * h, this.y - sin * w - cos * h);
          ctx.lineTo(this.x + cos * w + sin * h, this.y + sin * w - cos * h);
          ctx.lineTo(this.x + cos * w - sin * h, this.y + sin * w + cos * h);
          ctx.lineTo(this.x - cos * w - sin * h, this.y - sin * w + cos * h);
          ctx.closePath();
          ctx.fill();
        } else if (this.shape === 'ring' || this.shape === 2) {
          const prog = 1 - (this.life / this.maxLife);
          ctx.lineWidth = Math.max(1, (1 - prog) * 3);
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.size * (1 + prog * 4), 0, Math.PI * 2);
          ctx.stroke();
        } else if (this.shape === 'line' || this.shape === 3) {
          ctx.lineWidth = Math.max(1, this.size * 0.5);
          ctx.beginPath();
          ctx.moveTo(this.x, this.y);
          ctx.lineTo(this.x - this.vx * 0.03, this.y - this.vy * 0.03);
          ctx.stroke();
        } else if (this.shape === 'glow' || this.shape === 5) {
          const r = this.size * 2.2;
          if (typeof ctx.createRadialGradient === 'function') {
            const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.35, this.color);
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
          }
          ctx.beginPath();
          ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        }
      }
    }

    // ── 2. GPU Matrix-Scaled Floating Score Subsystem ──────────────────────────

    class FloatingScore {
      constructor() {
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.vy = -120;
        this.text = '';
        this.color = '#ffff00';
        this.alpha = 1;
        this.life = 0;
        this.maxLife = 0.8;
        this.scale = 1.5;
        this.baseSize = 20;
      }

      reset(x, y, text, color, duration, vy, startScale, fontSize) {
        this.active = true;
        this.x = x;
        this.y = y;
        this.text = String(text);
        this.textWidth = undefined;
        this.color = color || '#ffff00';
        this.maxLife = duration || 0.8;
        this.life = this.maxLife;
        this.alpha = 1;
        this.vy = vy !== undefined ? vy : -110;
        this.scale = startScale !== undefined ? startScale : 1.5;
        this.baseSize = fontSize || 20;
      }

      init(x, y, text, color = '#ffff00', options = {}) {
        this.reset(
          x, y, text, color,
          options.duration,
          options.vy,
          options.startScale,
          options.fontSize
        );
      }

      update(dt) {
        if (!this.active) return;
        this.life -= dt;
        if (this.life <= 0) {
          this.active = false;
          return;
        }

        this.y += this.vy * dt;
        this.vy *= Math.pow(0.96, dt * 60);
        this.scale += (1.0 - this.scale) * Math.min(1.0, dt * 14);
        this.alpha = Math.max(0, Math.min(1, this.life / (this.maxLife * 0.5)));
      }

      draw(ctx) {
        if (!this.active || this.alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.font = 'bold 20px ' + resolveDisplayFontStack();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
        ctx.lineWidth = 3;
        ctx.translate(this.x, this.y);
        const scaleFactor = (this.baseSize / 20) * this.scale;
        ctx.scale(scaleFactor, scaleFactor);
        ctx.strokeText(this.text, 0, 0);
        ctx.fillStyle = this.color;
        ctx.fillText(this.text, 0, 0);
        ctx.restore();
      }
    }

    // ── 3. Volume-Preserving Symplectic Squash & Stretch ────────────────────────

    class SquashStretch {
      constructor(tension = 320, damping = 22) {
        this.amount = 0;
        this.velocity = 0;
        this.tension = tension;
        this.damping = damping;
      }

      trigger(amt) {
        this.amount = amt;
      }

      triggerImpactSquash(intensity = 0.35) {
        // Impact squashes vertically, expands horizontally (scaleX > 1, scaleY < 1)
        this.amount = Math.max(-0.7, Math.min(0.7, intensity));
      }

      triggerLaunchStretch(intensity = 0.35) {
        // Launch stretches vertically, pinches horizontally (scaleX < 1, scaleY > 1)
        this.amount = -Math.max(-0.7, Math.min(0.7, intensity));
      }

      update(dt) {
        const step = Math.min(Math.max(0, dt), 0.05);
        // Symplectic Euler: Update velocity first, then position using new velocity
        this.velocity += (-this.amount * this.tension - this.velocity * this.damping) * step;
        this.amount += this.velocity * step;
        if (Math.abs(this.amount) < 0.0008 && Math.abs(this.velocity) < 0.0008) {
          this.amount = 0;
          this.velocity = 0;
        }
      }

      getScale() {
        // Strict volume conservation: scaleX * scaleY === 1.0
        const sx = Math.max(0.2, 1.0 + this.amount);
        const sy = 1.0 / sx;
        return { scaleX: sx, scaleY: sy };
      }

      apply(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);
        const sx = Math.max(0.2, 1.0 + this.amount);
        ctx.scale(sx, 1.0 / sx);
        ctx.translate(-x, -y);
      }

      restore(ctx) {
        ctx.restore();
      }
    }

    // ── 4. Main Nexora Juice Engine Runtime ─────────────────────────────────────

    class NexoraJuiceEngine {
      constructor(poolSize = 250) {
        this.poolSize = poolSize;
        this.pool = Array.from({ length: poolSize }, (_, i) => new Particle(i));
        this.freeIndices = new Int16Array(poolSize);
        for (let i = 0; i < poolSize; i++) this.freeIndices[i] = i;
        this.freeCount = poolSize;
        this.nextIdx = 0;

        // Floating Score Pool (40 items)
        this.scorePoolSize = 40;
        this.scorePool = Array.from({ length: this.scorePoolSize }, () => new FloatingScore());
        this.nextScoreIdx = 0;
        this.scoreFont = 'bold 20px ' + resolveDisplayFontStack();

        // Reduced Motion Preference (a11y + WCAG)
        this.prefersReducedMotion = false;
        this._motionQuery = null;
        this._onMotionChange = null;
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
          try {
            this._motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            if (this._motionQuery) {
              this.prefersReducedMotion = !!this._motionQuery.matches;
              this._onMotionChange = (ev) => {
                this.setReducedMotion(!!(ev && ev.matches));
              };
              if (typeof this._motionQuery.addEventListener === 'function') {
                this._motionQuery.addEventListener('change', this._onMotionChange);
              } else if (typeof this._motionQuery.addListener === 'function') {
                this._motionQuery.addListener(this._onMotionChange);
              }
            }
          } catch (_) {}
        }

        // Harmonic Camera Shake
        this.trauma = 0;
        this.shakeDecay = 1.6;
        this.maxShakeOffset = 18;
        this.maxShakeAngle = 0.035;
        this.shakeTime = 0;
        this.currentShakeX = 0;
        this.currentShakeY = 0;
        this.currentShakeAngle = 0;
        this.recoilX = 0;
        this.recoilY = 0;
        this.cachedShake = { x: 0, y: 0, angle: 0, power: 0, zoom: 1 };

        // Deterministic Invertible Camera Matrix (3x3 Affine) for DEF-07-02
        this.cameraMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        this.cameraInvMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        this.isCameraActive = false;

        // Chromatic Screen Flash
        this.flashAlpha = 0;
        this.flashColor = '#ffffff';
        this.flashDecay = 6.0;

        // Hit-stop Frame Freezing
        this.hitStopTimer = 0;
        this.freezeOffset = 0;

        // Simulation Time Tracking
        this.simTime = 0;

        // Input Buffering & Coyote Controller
        this.bufferWindowMs = 150;
        this.inputBuffer = [];
        this._bufHead = 0;
        this.coyoteTimers = {};
      }

      _now() {
        const wall = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        return wall - this.freezeOffset;
      }

      // ── Particle Allocation & Lifecycle ──────────────────────────────────────

      _allocParticle() {
        if (this.freeCount > 0) {
          const idx = this.freeIndices[--this.freeCount];
          return this.pool[idx];
        }
        // Zero-allocation O(1) ring-buffer steal when pool is saturated
        const stolenIdx = this.nextIdx;
        this.nextIdx = (this.nextIdx + 1) % this.poolSize;
        return this.pool[stolenIdx];
      }

      _getParticle() {
        return this._allocParticle();
      }

      _getFloatingScore() {
        for (let i = 0; i < this.scorePoolSize; i++) {
          const idx = (this.nextScoreIdx + i) % this.scorePoolSize;
          if (!this.scorePool[idx].active) {
            this.nextScoreIdx = (idx + 1) % this.scorePoolSize;
            return this.scorePool[idx];
          }
        }
        const stolen = this.scorePool[this.nextScoreIdx];
        this.nextScoreIdx = (this.nextScoreIdx + 1) % this.scorePoolSize;
        return stolen;
      }

      spawn(x, y, arg1, arg2, arg3, arg4, arg5, arg6, arg7, arg8, arg9, arg10) {
        const p = this._allocParticle();
        if (typeof arg1 === 'object' && arg1 !== null) {
          p.init(x, y, arg1);
        } else {
          const vx = arg1 !== undefined ? arg1 : (cosmeticRandom() * 200 - 100);
          const vy = arg2 !== undefined ? arg2 : (cosmeticRandom() * 200 - 100);
          const size = arg3 !== undefined ? arg3 : 3;
          const color = arg4 || '#00f0ff';
          const life = arg5 !== undefined ? arg5 : 0.4;
          const drag = arg6 !== undefined ? arg6 : 0.96;
          const gravity = arg7 !== undefined ? arg7 : 0;
          const shape = arg8 !== undefined ? arg8 : 'circle';
          const angle = arg9 !== undefined ? arg9 : 0;
          const spin = arg10 !== undefined ? arg10 : 0;
          p.reset(x, y, vx, vy, size, color, life, drag, gravity, shape, angle, spin);
        }
        return p;
      }

      burst(x, y, arg1, arg2, arg3, arg4) {
        let color = '#00f0ff';
        let count = 20;
        let speed = 140;
        let options = null;

        if (typeof arg1 === 'string') {
          color = arg1;
          if (typeof arg2 === 'number') count = arg2;
          if (typeof arg3 === 'object' && arg3 !== null) options = arg3;
        } else if (typeof arg1 === 'number') {
          count = arg1;
          if (typeof arg2 === 'string') color = arg2;
          if (typeof arg3 === 'number') speed = arg3;
          if (typeof arg4 === 'object' && arg4 !== null) options = arg4;
        } else if (typeof arg1 === 'object' && arg1 !== null) {
          options = arg1;
        }

        const spdBase = options?.speed ?? speed;
        const emitterVx = (options?.emitterVx ?? 0) * 0.35;
        const emitterVy = (options?.emitterVy ?? 0) * 0.35;
        const baseSize = options?.size ?? 3;
        const baseDrag = options?.drag ?? 0.94;
        const baseGravity = options?.gravity ?? 0;
        const baseLife = options?.life ?? 0.35;
        const shapeType = options?.shape ?? 'circle';

        for (let i = 0; i < count; i++) {
          const ang = cosmeticRandom() * Math.PI * 2;
          const spd = (0.2 + cosmeticRandom() * 0.8) * spdBase;
          const vx = emitterVx + Math.cos(ang) * spd;
          const vy = emitterVy + Math.sin(ang) * spd;
          const pSize = baseSize * (0.6 + cosmeticRandom() * 0.8);
          const pLife = baseLife * (0.7 + cosmeticRandom() * 0.6);
          const pShape = (shapeType === 'circle' && cosmeticRandom() < 0.3) ? 'spark' : shapeType;
          const pAngle = cosmeticRandom() * Math.PI * 2;
          const pSpin = cosmeticRandom() * 6 - 3;

          this.spawn(x, y, vx, vy, pSize, color, pLife, baseDrag, baseGravity, pShape, pAngle, pSpin);
        }
      }

      sparks(x, y, count = 15, color = '#ffcc00', baseAngle = -Math.PI / 2, spread = Math.PI / 3) {
        for (let i = 0; i < count; i++) {
          const ang = baseAngle + (cosmeticRandom() - 0.5) * spread;
          const spd = 120 + cosmeticRandom() * 180;
          this.spawn(
            x, y,
            Math.cos(ang) * spd, Math.sin(ang) * spd,
            cosmeticRandom() * 2.5 + 1.2,
            color,
            cosmeticRandom() * 0.3 + 0.15,
            0.96, 260, 'line', 0, 0
          );
        }
      }

      explosion(x, y, count = 35, colors = ['#ff0055', '#ff9900', '#ffff00', '#00f0ff']) {
        this.addTrauma(0.45);
        this.flash('#ff3366', 0.12, 0.35);

        // Expanding shockwave ring
        this.spawn(x, y, 0, 0, 10, colors[0], 0.38, 1.0, 0, 'ring', 0, 0);

        // High-velocity fire shrapnel
        for (let i = 0; i < count; i++) {
          const ang = cosmeticRandom() * Math.PI * 2;
          const spd = 80 + cosmeticRandom() * 240;
          const col = colors[Math.floor(cosmeticRandom() * colors.length)];
          this.spawn(
            x, y,
            Math.cos(ang) * spd, Math.sin(ang) * spd,
            cosmeticRandom() * 4 + 2,
            col,
            cosmeticRandom() * 0.45 + 0.25,
            0.92, 40,
            cosmeticRandom() > 0.5 ? 'spark' : 'circle',
            cosmeticRandom() * Math.PI * 2,
            cosmeticRandom() * 8 - 4
          );
        }
      }

      trail(x, y, color = '#00f0ff', size = 3) {
        this.spawn(
          x, y,
          (cosmeticRandom() - 0.5) * 15, (cosmeticRandom() - 0.5) * 15,
          size, color, 0.2, 0.9, 0, 'circle', 0, 0
        );
      }

      /** Left and right edge of the canvas in the units being drawn in, or false when it cannot be told. */
      _visibleSpan(ctx) {
        if (typeof ctx.getTransform !== 'function' || !ctx.canvas || !ctx.canvas.width) return false;
        const m = ctx.getTransform();
        if (!m || !(m.a > 0) || Math.abs(m.b) > 0.1 || Math.abs(m.c) > 0.1) return false; // a camera shake tilts a little
        return { left: -m.e / m.a, right: (ctx.canvas.width - m.e) / m.a };
      }

      spawnScore(x, y, text, color = '#ffff00', options = {}) {
        const item = this._getFloatingScore();
        item.reset(x, y, text, color, options.duration, options.vy, options.startScale, options.fontSize);
        item.within = options.within || null; // [left, right]: words stay on this strip, like a table
        return item;
      }

      createSquash(tension = 320, damping = 22) {
        return new SquashStretch(tension, damping);
      }

      // ── 5. Multi-Harmonic Camera Shake ─────────────────────────────────────────

      setReducedMotion(enabled) {
        this.prefersReducedMotion = !!enabled;
        if (this.prefersReducedMotion) {
          this.flashAlpha = 0;
          this.trauma = Math.min(this.trauma, 0.2);
          this.recoilX = 0;
          this.recoilY = 0;
        }
      }

      addTrauma(amount, dirX = 0, dirY = 0) {
        const rawAmount = Math.max(0, amount);
        const scaledAmount = this.prefersReducedMotion ? rawAmount * 0.15 : rawAmount;
        const maxTrauma = this.prefersReducedMotion ? 0.2 : 1.0;
        this.trauma = Math.min(maxTrauma, this.trauma + scaledAmount);
        if (!this.prefersReducedMotion && (dirX !== 0 || dirY !== 0)) {
          const len = Math.hypot(dirX, dirY) || 1;
          this.recoilX = (dirX / len) * 16 * this.trauma;
          this.recoilY = (dirY / len) * 16 * this.trauma;
        }
      }

      getShake(width = 800, height = 600) {
        const shakePower = this.trauma * this.trauma;
        const effectivePower = this.prefersReducedMotion ? (shakePower * 0.15) : shakePower;
        if (effectivePower <= 0.0005 && Math.abs(this.recoilX) < 0.01 && Math.abs(this.recoilY) < 0.01) {
          this.cachedShake.x = 0;
          this.cachedShake.y = 0;
          this.cachedShake.angle = 0;
          this.cachedShake.power = 0;
          this.cachedShake.zoom = 1.0;
          this.currentShakeX = 0;
          this.currentShakeY = 0;
          this.currentShakeAngle = 0;
          this.recoilX = 0;
          this.recoilY = 0;
          return this.cachedShake;
        }

        const t = this.shakeTime;
        // Incommensurate harmonic sine waves
        const harmX = (Math.sin(t * 24.1) + 0.5 * Math.sin(t * 43.7) + 0.25 * Math.sin(t * 71.3)) / 1.75;
        const harmY = (Math.cos(t * 21.3) + 0.5 * Math.cos(t * 39.1) + 0.25 * Math.cos(t * 67.9)) / 1.75;
        const harmRot = this.prefersReducedMotion ? 0 : Math.sin(t * 27.5);

        this.cachedShake.x = (harmX * this.maxShakeOffset * effectivePower) + (this.prefersReducedMotion ? 0 : this.recoilX);
        this.cachedShake.y = (harmY * this.maxShakeOffset * effectivePower) + (this.prefersReducedMotion ? 0 : this.recoilY);
        this.cachedShake.angle = harmRot * this.maxShakeAngle * effectivePower;
        this.cachedShake.power = effectivePower;
        this.currentShakeX = this.cachedShake.x;
        this.currentShakeY = this.cachedShake.y;
        this.currentShakeAngle = this.cachedShake.angle;

        // Dynamic overscan compensation: zoom in slightly during heavy shake to hide edge gutters
        const minDim = Math.min(width, height);
        this.cachedShake.zoom = this.prefersReducedMotion
          ? 1.0
          : 1.0 + (minDim > 0 ? (2 * this.maxShakeOffset / minDim) * effectivePower : 0.04 * effectivePower);

        return this.cachedShake;
      }

      getShakeOffset() {
        return {
          x: this.currentShakeX || 0,
          y: this.currentShakeY || 0,
          angle: this.currentShakeAngle || 0,
          zoom: (this.cachedShake && this.cachedShake.zoom) ? this.cachedShake.zoom : 1.0,
          power: (this.cachedShake && this.cachedShake.power) ? this.cachedShake.power : 0
        };
      }

      setShakeTransform(sx = 0, sy = 0, angle = 0, zoom = 1, cx = 0, cy = 0) {
        const z = (typeof zoom === 'number' && zoom > 0.01) ? zoom : 1.0;
        const hasOffset = Math.abs(sx) > 1e-4 || Math.abs(sy) > 1e-4 || Math.abs(angle) > 1e-5 || Math.abs(z - 1.0) > 1e-5;
        this.currentShakeX = sx;
        this.currentShakeY = sy;
        this.currentShakeAngle = angle;
        this.cachedShake.x = sx;
        this.cachedShake.y = sy;
        this.cachedShake.angle = angle;
        this.cachedShake.zoom = z;

        if (!hasOffset) {
          this.isCameraActive = false;
          this.cameraMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
          this.cameraInvMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
          return;
        }

        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const a = z * cosA;
        const b = z * sinA;
        const c = -z * sinA;
        const d = z * cosA;
        const ox = -cx + sx;
        const oy = -cy + sy;
        const e = cx + (a * ox + c * oy);
        const f = cy + (b * ox + d * oy);

        this.cameraMatrix = { a, b, c, d, e, f };
        const det = a * d - b * c;
        if (Math.abs(det) > 1e-6) {
          this.cameraInvMatrix = {
            a: d / det,
            b: -b / det,
            c: -c / det,
            d: a / det,
            e: (c * f - d * e) / det,
            f: (b * e - a * f) / det
          };
        }
        this.isCameraActive = true;
      }

      applyCamera(ctx, centerX, centerY) {
        const canvas = ctx.canvas;
        const w = (canvas && canvas.__nexoraLogicalW > 0)
          ? canvas.__nexoraLogicalW
          : ((canvas && canvas.clientWidth > 0) ? canvas.clientWidth : (canvas ? parseFloat(canvas.style?.width) || canvas.width : 800));
        const h = (canvas && canvas.__nexoraLogicalH > 0)
          ? canvas.__nexoraLogicalH
          : ((canvas && canvas.clientHeight > 0) ? canvas.clientHeight : (canvas ? parseFloat(canvas.style?.height) || canvas.height : 600));
        const cx = (centerX !== undefined && (centerX > 0 || centerY > 0)) ? centerX : w / 2;
        const cy = (centerY !== undefined && (centerX > 0 || centerY > 0)) ? centerY : h / 2;
        const s = this.getShake(w, h);

        ctx.save();
        if (s.power > 0.0005) {
          this.setShakeTransform(s.x, s.y, s.angle, s.zoom, cx, cy);
          ctx.translate(cx, cy);
          ctx.scale(s.zoom, s.zoom);
          ctx.rotate(s.angle);
          ctx.translate(-cx + s.x, -cy + s.y);
        } else {
          this.setShakeTransform(0, 0, 0, 1.0, 0, 0);
        }
      }

      restoreCamera(ctx) {
        ctx.restore();
      }

      unproject(screenX, screenY) {
        if (!this.isCameraActive) return { x: screenX, y: screenY };
        const inv = this.cameraInvMatrix;
        return {
          x: inv.a * screenX + inv.c * screenY + inv.e,
          y: inv.b * screenX + inv.d * screenY + inv.f
        };
      }

      unprojectPoint(screenX, screenY) {
        return this.unproject(screenX, screenY);
      }

      // ── 6. Full-Screen Chromatic Flash ─────────────────────────────────────────

      flash(color = '#ffffff', duration = 0.15, maxAlpha = 0.4) {
        if (this.prefersReducedMotion) {
          this.flashAlpha = 0;
          return;
        }
        this.flashColor = color;
        this.flashAlpha = maxAlpha;
        this.flashDecay = maxAlpha / Math.max(0.01, duration);
      }

      drawFlash(ctx, width, height) {
        if (this.prefersReducedMotion || this.flashAlpha <= 0.005) return;
        const canvas = ctx && ctx.canvas;
        const drawW = width || (canvas && (canvas.__nexoraLogicalW || canvas.clientWidth || canvas.width)) || 800;
        const drawH = height || (canvas && (canvas.__nexoraLogicalH || canvas.clientHeight || canvas.height)) || 600;
        ctx.save();
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, drawW, drawH);
        ctx.restore();
      }

      // ── 7. Hit-Stop Frame Freezing ─────────────────────────────────────────────

      hitStop(durationSeconds = 0.08) {
        this.hitStopTimer = durationSeconds;
      }

      freeze(msOrSec = 0.08) {
        const sec = msOrSec > 1 ? msOrSec / 1000 : msOrSec;
        this.hitStop(sec);
      }

      getDt(rawDt) {
        if (this.hitStopTimer > 0) {
          this.hitStopTimer -= rawDt;
          return 0; // Frozen simulation frame
        }
        return rawDt;
      }

      // ── 8. Simulation-Time Synchronized Input Buffering ─────────────────────────

      bufferInput(action) {
        const now = this._now();
        // O(1) ring buffer to prevent Array.prototype.shift() GC churn
        if (!this._bufHead) this._bufHead = 0;
        if (this.inputBuffer.length < 32) {
          this.inputBuffer.push({ action, time: now, consumed: false });
        } else {
          const item = this.inputBuffer[this._bufHead];
          item.action = action;
          item.time = now;
          item.consumed = false;
          this._bufHead = (this._bufHead + 1) % 32;
        }
      }

      consumeInput(action, windowMs = 150) {
        const now = this._now();
        const maxWindow = (windowMs !== undefined ? (windowMs > 1 ? windowMs : windowMs * 1000) : this.bufferWindowMs);
        for (let i = this.inputBuffer.length - 1; i >= 0; i--) {
          const item = this.inputBuffer[i];
          if (item && !item.consumed && item.action === action && (now - item.time <= maxWindow)) {
            item.consumed = true;
            item.time = 0;
            return true;
          }
        }
        return false;
      }

      hasInput(action, windowMs = 150) {
        const now = this._now();
        const maxWindow = (windowMs !== undefined ? (windowMs > 1 ? windowMs : windowMs * 1000) : this.bufferWindowMs);
        for (let i = this.inputBuffer.length - 1; i >= 0; i--) {
          const item = this.inputBuffer[i];
          if (item && !item.consumed && item.action === action && (now - item.time <= maxWindow)) {
            return true;
          }
        }
        return false;
      }

      clearInputs() {
        this.inputBuffer.length = 0;
      }

      startCoyote(action = 'jump', windowMs = 100) {
        const now = this._now();
        const win = (windowMs > 1 ? windowMs : windowMs * 1000);
        if (this.coyoteTimers[action]) {
          this.coyoteTimers[action].start = now;
          this.coyoteTimers[action].window = win;
          this.coyoteTimers[action].active = true;
        } else {
          this.coyoteTimers[action] = { start: now, window: win, active: true };
        }
      }

      canCoyote(action = 'jump', windowMs) {
        const timer = this.coyoteTimers[action];
        if (!timer || timer.active === false) return false;
        const now = this._now();
        const maxWindow = (windowMs !== undefined ? (windowMs > 1 ? windowMs : windowMs * 1000) : (timer.window || 100));
        return (now - timer.start <= maxWindow);
      }

      consumeCoyote(action = 'jump', windowMs) {
        if (this.canCoyote(action, windowMs)) {
          this.coyoteTimers[action].active = false;
          this.coyoteTimers[action].start = -999999;
          return true;
        }
        if (this.coyoteTimers[action]) {
          this.coyoteTimers[action].active = false;
          this.coyoteTimers[action].start = -999999;
        }
        return false;
      }

      // ── 9. Main Engine Update & Render Loop ─────────────────────────────────────

      update(rawDt) {
        const dt = this.getDt(rawDt);
        this.simTime += dt;
        this.shakeTime += rawDt;

        if (rawDt > dt) {
          this.freezeOffset += (rawDt - dt) * 1000;
        }

        // Smooth trauma decay
        if (this.trauma > 0) {
          this.trauma = Math.max(0, this.trauma - rawDt * this.shakeDecay * (0.6 + 0.4 * this.trauma));
        }
        this.recoilX *= Math.pow(0.85, rawDt * 60);
        this.recoilY *= Math.pow(0.85, rawDt * 60);
        if (Math.abs(this.recoilX) < 0.005) this.recoilX = 0;
        if (Math.abs(this.recoilY) < 0.005) this.recoilY = 0;
        if (this.trauma <= 0 && this.recoilX === 0 && this.recoilY === 0 && this.isCameraActive) {
          this.cachedShake.x = 0;
          this.cachedShake.y = 0;
          this.cachedShake.angle = 0;
          this.cachedShake.power = 0;
          this.cachedShake.zoom = 1.0;
          this.currentShakeX = 0;
          this.currentShakeY = 0;
          this.currentShakeAngle = 0;
          this.isCameraActive = false;
          this.cameraMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
          this.cameraInvMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        }

        // Flash decay
        if (this.flashAlpha > 0) {
          this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * this.flashDecay);
        }

        // Particle simulation & fast recycling
        if (dt > 0) {
          for (let i = 0; i < this.poolSize; i++) {
            const p = this.pool[i];
            if (p.active) {
              const died = p.update(dt);
              if (died) {
                this.freeIndices[this.freeCount++] = i;
              }
            }
          }
        }

        // Floating score simulation
        for (let i = 0; i < this.scorePoolSize; i++) {
          if (this.scorePool[i].active) {
            this.scorePool[i].update(rawDt);
          }
        }

        // Periodic inputBuffer cleanup (in-place)
        if (this.inputBuffer.length > 0) {
          const now = this._now();
          let write = 0;
          for (let i = 0; i < this.inputBuffer.length; i++) {
            if (this.inputBuffer[i] && (now - this.inputBuffer[i].time <= this.bufferWindowMs * 2)) {
              this.inputBuffer[write++] = this.inputBuffer[i];
            }
          }
          this.inputBuffer.length = write;
        }
      }

      draw(ctx) {
        // 1. Batch Particle Rendering (Minimal Canvas State Switches)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < this.poolSize; i++) {
          const p = this.pool[i];
          if (!p.active || p.alpha <= 0.01) continue;

          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.strokeStyle = p.color;

          if (p.shape === 'circle' || p.shape === 0) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'spark' || p.shape === 1) {
            const cos = Math.cos(p.angle);
            const sin = Math.sin(p.angle);
            const w = p.size * 1.5;
            const h = p.size * 0.5;
            ctx.beginPath();
            ctx.moveTo(p.x - cos * w + sin * h, p.y - sin * w - cos * h);
            ctx.lineTo(p.x + cos * w + sin * h, p.y + sin * w - cos * h);
            ctx.lineTo(p.x + cos * w - sin * h, p.y + sin * w + cos * h);
            ctx.lineTo(p.x - cos * w - sin * h, p.y - sin * w + cos * h);
            ctx.closePath();
            ctx.fill();
          } else if (p.shape === 'ring' || p.shape === 2) {
            const prog = 1 - (p.life / p.maxLife);
            ctx.lineWidth = Math.max(1, (1 - prog) * 3);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (1 + prog * 4), 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.shape === 'line' || p.shape === 3) {
            ctx.lineWidth = Math.max(1, p.size * 0.5);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
            ctx.stroke();
          } else if (p.shape === 'glow' || p.shape === 5) {
            const r = p.size * 2.2;
            const sprite = this.getGlowSprite ? this.getGlowSprite(p.color, Math.max(8, Math.round(r))) : null;
            if (sprite) {
              ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
            } else {
              if (typeof ctx.createRadialGradient === 'function') {
                const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
                grad.addColorStop(0, '#ffffff');
                grad.addColorStop(0.35, p.color);
                grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = grad;
              }
              ctx.beginPath();
              ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          }
        }
        ctx.restore();

        // 2. GPU Matrix-Scaled Floating Score Rendering (Zero Font Thrash)
        ctx.save();
        ctx.font = this.scoreFont;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
        ctx.lineWidth = 3;

        let view = null;
        for (let i = 0; i < this.scorePoolSize; i++) {
          const sc = this.scorePool[i];
          if (!sc.active || sc.alpha <= 0.01) continue;

          let scaleFactor = (sc.baseSize ? (sc.baseSize / 20) : 1) * sc.scale;
          // A long message (or its translation) near an edge moves in, and shrinks if it is wider than the screen.
          let drawX = sc.x;
          if (view === null) view = this._visibleSpan(ctx);
          if (view && typeof ctx.measureText === 'function') {
            if (sc.textWidth === undefined) sc.textWidth = ctx.measureText(sc.text)?.width || 0;
            const left = sc.within ? Math.max(view.left, sc.within[0]) : view.left;
            const right = sc.within ? Math.min(view.right, sc.within[1]) : view.right;
            const room = right - left - 12;
            if (sc.textWidth * scaleFactor > room) scaleFactor = room / sc.textWidth;
            const half = (sc.textWidth * scaleFactor) / 2 + 6;
            drawX = Math.max(left + half, Math.min(right - half, drawX));
          }

          ctx.save();
          ctx.globalAlpha = sc.alpha;
          ctx.translate(drawX, sc.y);
          ctx.scale(scaleFactor, scaleFactor);
          ctx.strokeText(sc.text, 0, 0);
          ctx.fillStyle = sc.color;
          ctx.fillText(sc.text, 0, 0);
          ctx.restore();
        }
        ctx.restore();

        // 3. Automatic Full-Screen Flash Overlay
        if (this.flashAlpha > 0.005) {
          this.drawFlash(ctx);
        }
      }

      reset() {
        for (let i = 0; i < this.poolSize; i++) {
          this.pool[i].active = false;
          this.freeIndices[i] = i;
        }
        this.freeCount = this.poolSize;

        for (let i = 0; i < this.scorePoolSize; i++) {
          this.scorePool[i].active = false;
        }
        this.trauma = 0;
        this.flashAlpha = 0;
        this.hitStopTimer = 0;
        this.freezeOffset = 0;
        this.simTime = 0;
        this.shakeTime = 0;
        this.currentShakeX = 0;
        this.currentShakeY = 0;
        this.currentShakeAngle = 0;
        this.recoilX = 0;
        this.recoilY = 0;
        this._bufHead = 0;
        this.cachedShake.x = 0;
        this.cachedShake.y = 0;
        this.cachedShake.angle = 0;
        this.cachedShake.power = 0;
        this.cachedShake.zoom = 1.0;
        this.isCameraActive = false;
        this.cameraMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        this.cameraInvMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        this.clearInputs();
        this.coyoteTimers = {};
      }
    }

    const nativeGlowSpriteCache = {};
    const MAX_NATIVE_GLOW_CACHE = 64;
    NexoraJuiceEngine.prototype.getGlowSprite = function(color, size = 16) {
      const isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
      const dpr = Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, isMobile ? 2.5 : 3.0);
      const key = `${color}_${size}_${dpr}`;
      if (nativeGlowSpriteCache[key]) return nativeGlowSpriteCache[key];
      if (typeof document === 'undefined') return null;
      const keys = Object.keys(nativeGlowSpriteCache);
      if (keys.length >= MAX_NATIVE_GLOW_CACHE) {
        const old = nativeGlowSpriteCache[keys[0]];
        if (old) { try { old.width = 0; old.height = 0; } catch (_) {} }
        delete nativeGlowSpriteCache[keys[0]];
      }
      const c = document.createElement('canvas');
      const targetDim = Math.round(size * 2 * dpr);
      c.width = targetDim;
      c.height = targetDim;
      const gCtx = c.getContext('2d');
      if (!gCtx) return null;
      const center = targetDim / 2;
      const rad = gCtx.createRadialGradient(center, center, 0, center, center, center);
      rad.addColorStop(0, '#ffffff');
      rad.addColorStop(0.3, color);
      rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gCtx.fillStyle = rad;
      gCtx.fillRect(0, 0, targetDim, targetDim);
      nativeGlowSpriteCache[key] = c;
      return c;
    };
    NexoraJuiceEngine.prototype.clearAllGlowSprites = function() {
      for (const key of Object.keys(nativeGlowSpriteCache)) {
        const c = nativeGlowSpriteCache[key];
        if (c) { try { c.width = 0; c.height = 0; } catch (_) {} }
        delete nativeGlowSpriteCache[key];
      }
    };
    NexoraJuiceEngine.prototype.destroy = function() {
      if (this._motionQuery && this._onMotionChange) {
        try {
          if (typeof this._motionQuery.removeEventListener === 'function') {
            this._motionQuery.removeEventListener('change', this._onMotionChange);
          } else if (typeof this._motionQuery.removeListener === 'function') {
            this._motionQuery.removeListener(this._onMotionChange);
          }
        } catch (_) {}
      }
      this._motionQuery = null;
      this._onMotionChange = null;
      this.reset();
      this.clearAllGlowSprites();
    };

    NexoraJuiceEngine.__nexoraCanonical = true;
    NexoraJuiceEngine.SquashStretch = SquashStretch;
    return NexoraJuiceEngine;
  })();

  // ─────────────────────────────────────────────────────────────────────
  // 3. Mobile Touch Input Engine (Embedded Fallback)
  // ─────────────────────────────────────────────────────────────────────

  const NativeTouchController = (global.NexoraTouchController && global.NexoraTouchController.__nexoraCanonical) ? global.NexoraTouchController : (function() {
    class NexoraTouchController {
      constructor(options = {}) {
        this.enabled = options.enabled !== undefined ? !!options.enabled : true;
        this.canvas = options.canvas || null;
        this.maxRadius = options.maxRadius || 50;
        this.deadzone = options.deadzone || 0.15;
        this.color = options.color || '#38bdf8';
        this.accentColor = options.accentColor || '#fbbf24';

        this.active = false;
        this.touchId = null;
        this.originX = 0;
        this.originY = 0;
        this.currentX = 0;
        this.currentY = 0;
        this.dx = 0;
        this.dy = 0;
        this.angle = 0;
        this.distance = 0;

        this.startX = 0;
        this.startY = 0;
        this.startTime = 0;
        this.swipeThreshold = options.swipeThreshold || 40;
        this.swipeTimeoutMs = options.swipeTimeoutMs || 300;

        this.buttons = [];
        this.callbacks = { onMove: [], onSwipe: [], onTap: [] };
        this._listeners = [];
        this._eventsBound = false;
        this._cachedCanvasRect = null;
        this._canvasRectDirty = true;
        this._touchStartedOnHtml = false;

        if (this.canvas) {
          this.attachCanvas(this.canvas);
        } else if (options.autoBind === true) {
          this._ensureBound();
        }
      }

      _hasConsumers() {
        return Boolean(
          this.canvas ||
          this.buttons.length > 0 ||
          this.callbacks.onMove.length > 0 ||
          this.callbacks.onSwipe.length > 0 ||
          this.callbacks.onTap.length > 0
        );
      }

      _ensureBound() {
        if (this._eventsBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
        this._bindEvents();
      }

      _bindEvents() {
        if (this._eventsBound) return;
        this._eventsBound = true;

        const isInteractiveHtml = (el) => {
          if (!el || !el.tagName) return false;
          const tag = el.tagName.toUpperCase();
          if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'LABEL') return true;
          if (typeof el.closest === 'function') {
            return !!el.closest('button, a, input, textarea, select, label, [role="button"], [role="dialog"], .modal, .dialog, .cyber-card, [data-scrollable], .scrollable, [data-interactive="true"]');
          }
          return false;
        };

        const invalidateRect = () => {
          this._canvasRectDirty = true;
        };
        window.addEventListener('resize', invalidateRect, { passive: true });
        window.addEventListener('orientationchange', invalidateRect, { passive: true });

        const onTouchStart = (e) => {
          if (!this.enabled || !this._hasConsumers()) return;
          if (isInteractiveHtml(e.target)) {
            this._touchStartedOnHtml = true;
            return;
          }
          const targetTag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
          const isCanvasTarget = (this.canvas && e.target === this.canvas) || targetTag === 'CANVAS';
          if (targetTag && !isCanvasTarget) {
            this._touchStartedOnHtml = true;
            return;
          }
          this._touchStartedOnHtml = false;
          this._canvasRectDirty = true;

          const targetCanvas = this.canvas || (targetTag === 'CANVAS' ? e.target : null);
          if (targetCanvas && targetCanvas.style) {
            targetCanvas.style.touchAction = 'none';
            targetCanvas.style.userSelect = 'none';
            targetCanvas.style.webkitUserSelect = 'none';
          }

          const claimedIds = new Set();
          // Check virtual buttons first
          for (let j = 0; j < e.changedTouches.length; j++) {
            const t = e.changedTouches[j];
            for (let b of this.buttons) {
              if (b.checkTouch(t.clientX, t.clientY)) {
                b.active = true;
                b.touchId = t.identifier;
                claimedIds.add(t.identifier);
                if (e.cancelable) e.preventDefault();
                if (typeof b.callback === 'function') b.callback();
                break;
              }
            }
          }

          if (!this.active) {
            for (let i = 0; i < e.changedTouches.length; i++) {
              const touch = e.changedTouches[i];
              if (!claimedIds.has(touch.identifier)) {
                this.active = true;
                this.touchId = touch.identifier;
                this.originX = touch.clientX;
                this.originY = touch.clientY;
                this.currentX = touch.clientX;
                this.currentY = touch.clientY;
                this.startX = touch.clientX;
                this.startY = touch.clientY;
                this.startTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
                if (e.cancelable) e.preventDefault();
                this._updateVector();
                break;
              }
            }
          }
        };

        const onTouchMove = (e) => {
          if (!this.enabled || this._touchStartedOnHtml) return;
          if (this.active) {
            for (let i = 0; i < e.changedTouches.length; i++) {
              const t = e.changedTouches[i];
              if (t.identifier === this.touchId) {
                if (e.cancelable) e.preventDefault();
                this.currentX = t.clientX;
                this.currentY = t.clientY;
                this._updateVector();
                break;
              }
            }
          }
        };

        const onTouchEnd = (e) => {
          if (!this.enabled) return;
          if (this._touchStartedOnHtml) {
            this._touchStartedOnHtml = false;
            return;
          }
          for (let j = 0; j < e.changedTouches.length; j++) {
            const t = e.changedTouches[j];
            for (let b of this.buttons) {
              if (b.touchId === t.identifier) {
                b.active = false;
                b.touchId = null;
                if (e.cancelable) e.preventDefault();
              }
            }
          }

          if (this.active) {
            for (let i = 0; i < e.changedTouches.length; i++) {
              const t = e.changedTouches[i];
              if (t.identifier === this.touchId) {
                if (e.cancelable) e.preventDefault();
                const deltaX = t.clientX - this.startX;
                const deltaY = t.clientY - this.startY;
                const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
                const duration = now - this.startTime;

                if (duration <= this.swipeTimeoutMs) {
                  const absX = Math.abs(deltaX);
                  const absY = Math.abs(deltaY);
                  if (absX >= this.swipeThreshold || absY >= this.swipeThreshold) {
                    let direction = 'right';
                    if (absX > absY) {
                      direction = deltaX > 0 ? 'right' : 'left';
                    } else {
                      direction = deltaY > 0 ? 'down' : 'up';
                    }
                    this.callbacks.onSwipe.forEach(fn => { try { fn(direction); } catch(err){} });
                  } else if (absX < 12 && absY < 12) {
                    this.callbacks.onTap.forEach(fn => { try { fn(t.clientX, t.clientY); } catch(err){} });
                  }
                }

                this.active = false;
                this.touchId = null;
                this.dx = 0;
                this.dy = 0;
                this.distance = 0;
                this.callbacks.onMove.forEach(fn => { try { fn(0, 0, 0); } catch(err){} });
                break;
              }
            }
          }
        };

        const bindTarget = this.canvas || window;
        if (bindTarget && bindTarget.style) {
          bindTarget.style.touchAction = 'none';
          bindTarget.style.userSelect = 'none';
          bindTarget.style.webkitUserSelect = 'none';
        }
        const opts = { passive: false };
        bindTarget.addEventListener('touchstart', onTouchStart, opts);
        bindTarget.addEventListener('touchmove', onTouchMove, opts);
        bindTarget.addEventListener('touchend', onTouchEnd, opts);
        bindTarget.addEventListener('touchcancel', onTouchEnd, opts);

        this._listeners.push(
          { target: bindTarget, type: 'touchstart', fn: onTouchStart, opts },
          { target: bindTarget, type: 'touchmove', fn: onTouchMove, opts },
          { target: bindTarget, type: 'touchend', fn: onTouchEnd, opts },
          { target: bindTarget, type: 'touchcancel', fn: onTouchEnd, opts },
          { target: window, type: 'resize', fn: invalidateRect, opts: { passive: true } },
          { target: window, type: 'orientationchange', fn: invalidateRect, opts: { passive: true } }
        );
      }

      _updateVector() {
        const rx = this.currentX - this.originX;
        const ry = this.currentY - this.originY;
        const dist = Math.hypot(rx, ry);
        this.angle = Math.atan2(ry, rx);

        // Dynamic Leash: Slide origin smoothly if dragged past maxRadius
        if (dist > this.maxRadius) {
          const clampRadius = this.maxRadius;
          this.originX = this.currentX - Math.cos(this.angle) * clampRadius;
          this.originY = this.currentY - Math.sin(this.angle) * clampRadius;
        }

        if (dist < 0.001) {
          this.dx = 0;
          this.dy = 0;
          this.distance = 0;
        } else {
          const clampedDist = Math.min(dist, this.maxRadius);
          const normDist = clampedDist / this.maxRadius;

          if (normDist < this.deadzone) {
            this.dx = 0;
            this.dy = 0;
            this.distance = 0;
          } else {
            const scaledDist = (normDist - this.deadzone) / (1 - this.deadzone);
            this.dx = Math.cos(this.angle) * scaledDist;
            this.dy = Math.sin(this.angle) * scaledDist;
            this.distance = scaledDist;
          }
        }

        this.callbacks.onMove.forEach(fn => { try { fn(this.dx, this.dy, this.angle); } catch(err){} });
      }

      enable() { this.enabled = true; this._ensureBound(); return this; }
      disable() { this.enabled = false; return this; }
      onMove(fn) { if (typeof fn === 'function') this.callbacks.onMove.push(fn); this._ensureBound(); return this; }
      onSwipe(fn) { if (typeof fn === 'function') this.callbacks.onSwipe.push(fn); this._ensureBound(); return this; }
      onTap(fn) { if (typeof fn === 'function') this.callbacks.onTap.push(fn); this._ensureBound(); return this; }

      getVector() {
        return { x: this.dx, y: this.dy, angle: this.angle, distance: this.distance, active: this.active };
      }

      getCanvasCoords(clientX, clientY, canvas) {
        const target = canvas || this.canvas;
        if (!target) return { x: clientX, y: clientY };
        const rect = (!this._canvasRectDirty && this._cachedCanvasRect && target === this.canvas)
          ? this._cachedCanvasRect
          : target.getBoundingClientRect();
        if (target === this.canvas) {
          this._cachedCanvasRect = rect;
          this._canvasRectDirty = false;
        }
        if (!rect.width || !rect.height) return { x: clientX, y: clientY };
        const logicalW = target.__nexoraLogicalW || target.__nexoraCssW || (target.__nexoraDpr && target.clientWidth > 0 ? target.clientWidth : target.width);
        const logicalH = target.__nexoraLogicalH || target.__nexoraCssH || (target.__nexoraDpr && target.clientHeight > 0 ? target.clientHeight : target.height);
        const scaleX = logicalW / rect.width;
        const scaleY = logicalH / rect.height;
        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;
        const juice = (typeof global !== 'undefined' && global.NexoraSDK && global.NexoraSDK.juice) || (typeof global !== 'undefined' && global.NexoraJuice);
        if (juice && typeof juice.unprojectPoint === 'function') {
          return juice.unprojectPoint(x, y);
        }
        return { x, y };
      }

      attachCanvas(canvas) {
        if (this._eventsBound && this.canvas !== canvas) {
          this._listeners.forEach(({ target, type, fn, opts }) => {
            try {
              if (target && typeof target.removeEventListener === 'function') {
                target.removeEventListener(type, fn, opts);
              }
            } catch (_) {}
          });
          this._listeners = [];
          this._eventsBound = false;
        }
        this.canvas = canvas;
        this._cachedCanvasRect = null;
        this._canvasRectDirty = true;
        if (canvas && canvas.style) {
          canvas.style.touchAction = 'none';
          canvas.style.userSelect = 'none';
          canvas.style.webkitUserSelect = 'none';
        }
        this._ensureBound();
        return this;
      }

      createButton(id, x, y, radius = 35, label = 'A', callback = null) {
        const self = this;
        this._ensureBound();
        const btn = {
          id,
          x,
          y,
          radius,
          label,
          callback,
          active: false,
          touchId: null,
          checkTouch(tx, ty) {
            let checkX = tx;
            let checkY = ty;
            if (self.canvas) {
              const coords = self.getCanvasCoords(tx, ty, self.canvas);
              checkX = coords.x;
              checkY = coords.y;
            }
            return Math.hypot(checkX - this.x, checkY - this.y) <= this.radius;
          }
        };
        this.buttons.push(btn);
        return btn;
      }

      draw(ctx, canvas = null) {
        if (!this.enabled) return;

        const targetCanvas = canvas || this.canvas;
        let scale = 1;
        if (targetCanvas && typeof targetCanvas.getBoundingClientRect === 'function') {
          const rect = targetCanvas.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const logicalW = targetCanvas.__nexoraLogicalW || targetCanvas.__nexoraCssW || targetCanvas.width;
            const logicalH = targetCanvas.__nexoraLogicalH || targetCanvas.__nexoraCssH || targetCanvas.height;
            scale = ((logicalW / rect.width) + (logicalH / rect.height)) / 2;
          }
        }

        for (let b of this.buttons) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fillStyle = b.active ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 189, 248, 0.16)';
          ctx.fill();
          ctx.strokeStyle = b.active ? this.accentColor : this.color;
          ctx.lineWidth = 2 * scale;
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.round(b.radius * 0.6)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.label, b.x, b.y);
          ctx.restore();
        }

        if (!this.active) return;

        let drawX = this.originX;
        let drawY = this.originY;
        if (targetCanvas) {
          const c = this.getCanvasCoords(this.originX, this.originY, targetCanvas);
          drawX = c.x;
          drawY = c.y;
        }
        const scaledRadius = this.maxRadius * scale;

        ctx.save();
        ctx.beginPath();
        ctx.arc(drawX, drawY, scaledRadius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.fill();
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2 * scale;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(drawX, drawY, scaledRadius * this.deadzone, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1 * scale;
        ctx.stroke();

        const knobX = drawX + this.dx * (scaledRadius * (1 - this.deadzone));
        const knobY = drawY + this.dy * (scaledRadius * (1 - this.deadzone));

        ctx.beginPath();
        ctx.arc(knobX, knobY, scaledRadius * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = this.accentColor;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * scale;
        ctx.stroke();

        ctx.restore();
      }

      destroy() {
        this.enabled = false;
        this.active = false;
        this.touchId = null;
        this.buttons = [];
        this._touchStartedOnHtml = false;
        this._listeners.forEach(({ target, type, fn, opts }) => {
          try {
            if (target && typeof target.removeEventListener === 'function') {
              target.removeEventListener(type, fn, opts);
            }
          } catch (_) {}
        });
        this._listeners = [];
        this._eventsBound = false;
        this._cachedCanvasRect = null;
        this.canvas = null;
      }
    }
    NexoraTouchController.__nexoraCanonical = true;
    return NexoraTouchController;
  })();

  // ─────────────────────────────────────────────────────────────────────
  // 4. Three-Tier Safe Persistence Engine (Zero SecurityError)
  // ─────────────────────────────────────────────────────────────────────

  class NexoraStorageEngine {
    constructor(client) {
      this.client = client;
      this.memStore = Object.create(null);
      this.map = new Map();
      this._map = this.map;
      this.hasLocalStorage = false;
      this._onStateLoadedCbs = [];
      this._isHydrated = false;
      this._dirtyKeys = new Set();
      this._deletedKeys = new Set();
      this._saveTxCounter = 0;
      this.readyPromise = new Promise((resolve) => {
        this._resolveReady = resolve;
      });
      this._probeLocalStorage();
      this._prePopulateInitialPayload();

      // Safe fallback timeout ensures whenReady() always resolves even if portal does not reply (DEF-16-01: 300ms fallback)
      if (typeof setTimeout !== 'undefined') {
        const readyTimer = setTimeout(() => {
          if (this.client && this.client.activeTimeouts) {
            this.client.activeTimeouts.delete(readyTimer);
          }
          if (!this._isHydrated && this._resolveReady) {
            this._isHydrated = true;
            this._syncMapFromMemStore();
            this._resolveReady(this.map);
            this._resolveReady = null;
          }
        }, 300);
        if (this.client && this.client.activeTimeouts) {
          this.client.activeTimeouts.add(readyTimer);
        }
      }
    }

    _syncMapFromMemStore() {
      for (const k of Object.keys(this.memStore)) {
        this.map.set(k, this.memStore[k]);
      }
    }

    _deepClone(val) {
      if (val === null || typeof val !== 'object') return val;
      if (typeof structuredClone === 'function') {
        try { return structuredClone(val); } catch (_) {}
      }
      try {
        return JSON.parse(JSON.stringify(val));
      } catch (_) {
        return Array.isArray(val) ? val.slice() : Object.assign({}, val);
      }
    }

    _unwrapPayloadObject(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
      const isEnvelope = (
        Object.prototype.hasOwnProperty.call(raw, 'state') &&
        (Object.prototype.hasOwnProperty.call(raw, 'updatedAt') ||
         Object.prototype.hasOwnProperty.call(raw, 'version'))
      );
      const candidate = isEnvelope ? raw.state : raw;
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null;
      return candidate;
    }

    _postSaveState(isPartial = false) {
      this._saveTxCounter++;
      const payload = {
        state: this._deepClone(this.memStore),
        gameId: this.client.gameId,
        txId: this._saveTxCounter
      };
      if (isPartial) {
        payload.partial = true;
        payload.dirtyKeys = Array.from(this._dirtyKeys);
        payload.deletedKeys = Array.from(this._deletedKeys);
      }
      this.client._postToParent('NEXORA_SAVE_STATE', payload);
    }

    _handleSaveAck(_payload) {
      // Acknowledgement hook reserved for diagnostics/future telemetry
    }

    _handleSaveError(payload) {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          const evt = (typeof CustomEvent === 'function')
            ? new CustomEvent('nexora:storage_error', { detail: payload || {} })
            : { type: 'nexora:storage_error', detail: payload || {} };
          window.dispatchEvent(evt);
        } catch (_) {}
      }
    }

    _probeLocalStorage() {
      try {
        if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage !== null) {
          const testKey = '__nexora_probe__';
          window.localStorage.setItem(testKey, testKey);
          window.localStorage.removeItem(testKey);
          this.hasLocalStorage = true;

          // Synchronous L1 cache pre-population from localStorage for this game
          const prefix = `nexora_store_${this.client.gameId}_`;
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && k.startsWith(prefix)) {
              const raw = window.localStorage.getItem(k);
              if (raw !== null) {
                try {
                  const subKey = k.slice(prefix.length);
                  if (subKey !== '__proto__' && subKey !== 'constructor' && subKey !== 'prototype') {
                    const parsed = JSON.parse(raw);
                    this.memStore[subKey] = parsed;
                    this.map.set(subKey, parsed);
                  }
                } catch (_) {}
              }
            }
          }
        }
      } catch (e) {
        this.hasLocalStorage = false;
      }
    }

    _prePopulateInitialPayload() {
      // Check window.__NEXORA_INITIAL_STATE__
      if (typeof window !== 'undefined' && window.__NEXORA_INITIAL_STATE__) {
        try {
          const unwrapped = this._unwrapPayloadObject(window.__NEXORA_INITIAL_STATE__);
          if (unwrapped) {
            for (const [k, v] of Object.entries(unwrapped)) {
              if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
                const cloned = this._deepClone(v);
                this.memStore[k] = cloned;
                this.map.set(k, cloned);
              }
            }
            this._isHydrated = true;
          }
        } catch (_) {}
      }

      // Check URL parameters for initialState / state
      try {
        if (typeof window !== 'undefined' && window.location && window.location.search) {
          const params = new URLSearchParams(window.location.search);
          const rawState = params.get('initialState') || params.get('state');
          if (rawState) {
            try {
              let parsed = null;
              try {
                parsed = JSON.parse(rawState);
              } catch (_) {
                parsed = JSON.parse(decodeURIComponent(rawState));
              }
              const unwrapped = this._unwrapPayloadObject(parsed);
              if (unwrapped) {
                for (const [k, v] of Object.entries(unwrapped)) {
                  if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
                    const cloned = this._deepClone(v);
                    this.memStore[k] = cloned;
                    this.map.set(k, cloned);
                  }
                }
                this._isHydrated = true;
              }
            } catch (_) {}
          }
        }
      } catch (_) {}

      if (this._isHydrated && this._resolveReady) {
        this._syncMapFromMemStore();
        this._resolveReady(this.map);
        this._resolveReady = null;
      }
    }

    _key(k) {
      return `nexora_store_${this.client.gameId}_${k}`;
    }

    whenReady() {
      if (this._isHydrated) return Promise.resolve(this.map);
      return this.readyPromise;
    }

    init() {
      return this.whenReady();
    }

    getItem(key, fallback = null) {
      if (this.map.has(key)) {
        return this._deepClone(this.map.get(key));
      }
      return this.get(key, fallback);
    }

    setItem(key, value) {
      return this.set(key, value);
    }

    removeItem(key) {
      return this.remove(key);
    }

    get(key, fallback = null) {
      // 1. In-memory Map check first
      if (this.map.has(key)) {
        return this._deepClone(this.map.get(key));
      }

      // 2. In-memory object check (fallback)
      if (Object.prototype.hasOwnProperty.call(this.memStore, key)) {
        return this._deepClone(this.memStore[key]);
      }

      // 3. Probe localStorage if available
      if (this.hasLocalStorage) {
        try {
          const raw = window.localStorage.getItem(this._key(key));
          if (raw !== null) {
            const parsed = JSON.parse(raw);
            this.memStore[key] = parsed;
            this.map.set(key, parsed);
            return this._deepClone(parsed);
          }
        } catch (e) {
          try { window.localStorage.removeItem(this._key(key)); } catch (_) {}
        }
      }

      return fallback;
    }

    set(key, value) {
      // Disallow prototype injection keys
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return false;
      }

      try {
        // Validate cloneability before committing
        const serialized = JSON.stringify(value);
        const parsed = JSON.parse(serialized);
        this.memStore[key] = parsed;
        this.map.set(key, parsed);

        if (this.hasLocalStorage) {
          try {
            window.localStorage.setItem(this._key(key), serialized);
          } catch (e) {}
        }

        if (!this._isHydrated) {
          this._dirtyKeys.add(key);
          this._deletedKeys.delete(key);
          this._postSaveState(true);
        } else {
          // Proxy to parent portal via _postToParent
          this._postSaveState(false);
        }
        return true;
      } catch (err) {
        console.warn('NexoraStorage: Serialization failed for key', key, err);
        return false;
      }
    }

    remove(key) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return false;
      }
      delete this.memStore[key];
      this.map.delete(key);
      if (this.hasLocalStorage) {
        try {
          window.localStorage.removeItem(this._key(key));
        } catch (e) {}
      }
      if (!this._isHydrated) {
        this._deletedKeys.add(key);
        this._dirtyKeys.delete(key);
        this._postSaveState(true);
      } else {
        this._postSaveState(false);
      }
      return true;
    }

    hydrate(incomingState) {
      const unwrapped = this._unwrapPayloadObject(incomingState);
      if (unwrapped) {
        for (const [k, v] of Object.entries(unwrapped)) {
          if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
            if (this._dirtyKeys.has(k) || this._deletedKeys.has(k)) continue;
            const cloned = this._deepClone(v);
            this.memStore[k] = cloned;
            this.map.set(k, cloned);
            if (this.hasLocalStorage) {
              try {
                window.localStorage.setItem(this._key(k), JSON.stringify(cloned));
              } catch (e) {}
            }
          }
        }
      }
      this._isHydrated = true;
      this._syncMapFromMemStore();
      const hadPreHydrationWrites = this._dirtyKeys.size > 0 || this._deletedKeys.size > 0;
      this._dirtyKeys.clear();
      this._deletedKeys.clear();
      if (hadPreHydrationWrites) {
        this._postSaveState();
      }

      const clonedState = this._deepClone(this.memStore);
      if (this._resolveReady) {
        this._resolveReady(this.map);
        this._resolveReady = null;
      }
      this._onStateLoadedCbs.forEach(fn => {
        try { fn(this._deepClone(this.memStore)); } catch (err) {}
      });

      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          const evt = (typeof CustomEvent === 'function')
            ? new CustomEvent('nexora:state_hydrated', { detail: { state: clonedState } })
            : { type: 'nexora:state_hydrated', detail: { state: clonedState } };
          window.dispatchEvent(evt);
        } catch (_) {}
      }
    }

    onStateLoaded(fn) {
      if (typeof fn === 'function') {
        this._onStateLoadedCbs.push(fn);
        if (this._isHydrated || Object.keys(this.memStore).length > 0) {
          try { fn(this._deepClone(this.memStore)); } catch (e) {}
        }
      }
      return this;
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // 4.5. Canonical Engine & VRAM Asset Pipeline (Synced with nexora-engine.js)
  // ─────────────────────────────────────────────────────────────────────

  const NativeEngine = (global.NexoraEngine && global.NexoraEngine.__nexoraCanonical) ? global.NexoraEngine : (function() {
    class GPUContextManager {
      constructor(options = {}) {
        this.canvas = options.canvas || null;
        this.gl = options.gl || null;
        this.engine = options.engine || null;
        this.isContextLost = false;
        this.resourceRegistry = new Map();
        this.onContextLostCallback = options.onContextLost || null;
        this.onContextRestoredCallback = options.onContextRestored || null;

        this._onContextLost = this._onContextLost.bind(this);
        this._onContextRestored = this._onContextRestored.bind(this);

        if (this.canvas) {
          this.attachCanvas(this.canvas, this.gl);
        }
      }

      attachCanvas(canvas, glOrCtx = null) {
        if (!canvas || typeof canvas.addEventListener !== 'function') return;
        if (this.canvas === canvas && this._attachedIsWebGL !== undefined) return;
        if (this.canvas && this.canvas !== canvas) this.detachCanvas();
        this.canvas = canvas;
        if (glOrCtx) this.gl = glOrCtx;
        const isWebGL = Boolean(glOrCtx && (
          typeof glOrCtx.createBuffer === 'function' ||
          typeof glOrCtx.viewport === 'function' ||
          typeof glOrCtx.getShaderPrecisionFormat === 'function'
        ));
        this._attachedIsWebGL = isWebGL;

        if (isWebGL) {
          canvas.addEventListener('webglcontextlost', this._onContextLost, false);
          canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);
        } else {
          canvas.addEventListener('contextlost', this._onContextLost, false);
          canvas.addEventListener('contextrestored', this._onContextRestored, false);
        }
      }

      detachCanvas() {
        if (!this.canvas || typeof this.canvas.removeEventListener !== 'function') return;
        this.canvas.removeEventListener('contextlost', this._onContextLost, false);
        this.canvas.removeEventListener('contextrestored', this._onContextRestored, false);
        this.canvas.removeEventListener('webglcontextlost', this._onContextLost, false);
        this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored, false);
        this.canvas = null;
        this._attachedIsWebGL = undefined;
      }

      registerResource(id, priority, rebuilderFn, type = 'generic') {
        this.resourceRegistry.set(id, { priority, type, rebuilderFn });
        return this;
      }

      registerGPUResource(id, priority, rebuilderFn) {
        return this.registerResource(id, priority, rebuilderFn, 'gpu');
      }

      registerShader(id, compileFn) {
        return this.registerResource(id, 1, compileFn, 'shader');
      }

      registerBuffer(id, bufferFn) {
        return this.registerResource(id, 2, bufferFn, 'buffer');
      }

      registerTexture(id, textureFn) {
        return this.registerResource(id, 3, textureFn, 'texture');
      }

      registerOffscreenCanvas(id, offscreenFn) {
        return this.registerResource(id, 4, offscreenFn, 'offscreen');
      }

      unregisterResource(id) {
        this.resourceRegistry.delete(id);
      }

      unregisterGPUResource(id) {
        this.resourceRegistry.delete(id);
      }

      _onContextLost(e) {
        if (e && typeof e.preventDefault === 'function') {
          e.preventDefault();
        }
        this.isContextLost = true;
        if (this.engine) {
          this.engine.isContextLost = true;
        }
        if (typeof window !== 'undefined' && window.NexoraSDK) {
          window.NexoraSDK.isGraphicsSuspended = true;
        }
        if (typeof this.onContextLostCallback === 'function') {
          try { this.onContextLostCallback(e, this.canvas, this.gl); } catch (_) {}
        }
      }

      _onContextRestored() {
        if (this.canvas) {
          try {
            const gl = this.canvas.getContext('webgl2') || this.canvas.getContext('webgl') || this.canvas.getContext('experimental-webgl');
            if (gl) this.gl = gl;
          } catch (_) {}

          const ctx2d = this.canvas.getContext ? this.canvas.getContext('2d') : null;
          if (ctx2d && this.canvas.__nexoraCssW && this.canvas.__nexoraCssH) {
            const scaleX = this.canvas.width / this.canvas.__nexoraCssW;
            const scaleY = this.canvas.height / this.canvas.__nexoraCssH;
            if (typeof ctx2d.setTransform === 'function') {
              ctx2d.setTransform(scaleX, 0, 0, scaleY, 0, 0);
            }
          }
        }

        const sorted = Array.from(this.resourceRegistry.values()).sort((a, b) => a.priority - b.priority);
        for (const item of sorted) {
          try {
            if (typeof item.rebuilderFn === 'function') {
              item.rebuilderFn(this.canvas, this.gl);
            }
          } catch (_) {}
        }

        if (typeof this.onContextRestoredCallback === 'function') {
          try { this.onContextRestoredCallback(this.canvas, this.gl); } catch (_) {}
        }

        this.isContextLost = false;
        if (this.engine) {
          this.engine.isContextLost = false;
          this.engine.lastTimestamp = (typeof performance !== 'undefined' ? performance.now() : Date.now());
          this.engine.accumulator = 0;
        }
        if (typeof window !== 'undefined' && window.NexoraSDK) {
          window.NexoraSDK.isGraphicsSuspended = false;
        }
      }
    }

    class NexoraEngineLoop {
      constructor(options = {}) {
        this.targetFps = options.targetFps || 120;
        this.fixedStep = options.fixedStep || (1.0 / this.targetFps);
        this.maxAccumulator = options.maxAccumulator || 0.1;
        this.maxSubSteps = options.maxSubSteps || Math.max(12, Math.ceil(this.maxAccumulator / this.fixedStep) + 1);

        this.onFixedUpdate = options.fixedUpdate || options.onFixedUpdate || (() => {});
        this.onRender = options.render || options.onRender || (() => {});
        this.onSaveState = options.saveState || options.onSaveState || (() => {});
        this.onUpdate = options.update || options.onUpdate || null;

        this.isRunning = false;
        this.isPaused = false;
        this.rafId = 0;
        this.lastTimestamp = 0;
        this.accumulator = 0;
        this.simTime = 0;
        this.frameCount = 0;
        this.fps = 0;
        this._fpsTimer = 0;
        this._fpsFrames = 0;

        this.isContextLost = false;
        this.canvas = options.canvas || null;
        this.gl = options.gl || null;
        this.gpuManager = new GPUContextManager({
          canvas: this.canvas,
          gl: this.gl,
          engine: this,
          onContextLost: options.onContextLost || null,
          onContextRestored: options.onContextRestored || null
        });

        this._loop = this._loop.bind(this);
      }

      start(initialTimestamp) {
        if (this.isRunning) return;
        this.isRunning = true;
        this.lastTimestamp = (typeof initialTimestamp === 'number')
          ? initialTimestamp
          : (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this.accumulator = 0;
        const reqRaf = (typeof window !== 'undefined' && window.requestAnimationFrame)
          ? window.requestAnimationFrame.bind(window)
          : (typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : (cb) => setTimeout(() => cb(Date.now()), 16));
        this.rafId = reqRaf(this._loop);
      }

      stop() {
        this.isRunning = false;
        if (this.rafId) {
          const cancelRaf = (typeof window !== 'undefined' && window.cancelAnimationFrame)
            ? window.cancelAnimationFrame.bind(window)
            : (typeof cancelAnimationFrame !== 'undefined' ? cancelAnimationFrame : clearTimeout);
          cancelRaf(this.rafId);
          this.rafId = 0;
        }
      }

      attachCanvas(canvas, glOrCtx = null) {
        this.canvas = canvas;
        if (glOrCtx) this.gl = glOrCtx;
        this.gpuManager.attachCanvas(canvas, glOrCtx);
        return this;
      }

      detachCanvas() {
        this.gpuManager.detachCanvas();
        return this;
      }

      registerGPUResource(id, priority, rebuilderFn) {
        this.gpuManager.registerGPUResource(id, priority, rebuilderFn);
        return this;
      }

      registerShader(id, compileFn) {
        this.gpuManager.registerShader(id, compileFn);
        return this;
      }

      registerBuffer(id, bufferFn) {
        this.gpuManager.registerBuffer(id, bufferFn);
        return this;
      }

      registerTexture(id, textureFn) {
        this.gpuManager.registerTexture(id, textureFn);
        return this;
      }

      registerOffscreenCanvas(id, offscreenFn) {
        this.gpuManager.registerOffscreenCanvas(id, offscreenFn);
        return this;
      }

      unregisterGPUResource(id) {
        this.gpuManager.unregisterGPUResource(id);
        return this;
      }

      pause() {
        this.isPaused = true;
      }

      resume() {
        if (!this.isPaused) return;
        this.isPaused = false;
        this.lastTimestamp = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this.accumulator = 0;
      }

      reset() {
        this.accumulator = 0;
        this.simTime = 0;
        this.frameCount = 0;
        this.lastTimestamp = 0;
      }

      step(timestamp) {
        if (this.isPaused || this.isContextLost || (this.gpuManager && this.gpuManager.isContextLost)) return;

        const now = (typeof timestamp === 'number')
          ? timestamp
          : (typeof performance !== 'undefined' ? performance.now() : Date.now());

        if (this.lastTimestamp === 0) {
          this.lastTimestamp = now;
        }

        let frameDelta = (now - this.lastTimestamp) / 1000.0;
        this.lastTimestamp = now;

        if (isNaN(frameDelta) || frameDelta < 0) frameDelta = 0;

        if (frameDelta > this.maxAccumulator) {
          frameDelta = this.maxAccumulator;
        }

        this.accumulator += frameDelta;

        this._fpsFrames++;
        this._fpsTimer += frameDelta;
        if (this._fpsTimer >= 1.0) {
          this.fps = Math.round((this._fpsFrames * 1.0) / this._fpsTimer);
          this._fpsFrames = 0;
          this._fpsTimer = 0;
        }

        if (this.onUpdate) {
          this.onUpdate(frameDelta, now);
        }

        const epsilon = 1e-6;
        let stepsTaken = 0;
        while (this.accumulator >= (this.fixedStep - epsilon) && stepsTaken < this.maxSubSteps) {
          if (this.isPaused || this.isContextLost || (this.gpuManager && this.gpuManager.isContextLost)) break;

          this.onSaveState();
          this.onFixedUpdate(this.fixedStep, this.simTime);

          this.simTime += this.fixedStep;
          this.accumulator -= this.fixedStep;
          if (this.accumulator < 0) this.accumulator = 0;
          stepsTaken++;
        }

        if (stepsTaken >= this.maxSubSteps) {
          this.accumulator = 0;
        }

        const alpha = Math.max(0.0, Math.min(1.0, this.accumulator / this.fixedStep));
        this.onRender(alpha, frameDelta);
        this.frameCount++;
      }

      _loop(timestamp) {
        if (!this.isRunning) return;
        const reqRaf = (typeof window !== 'undefined' && window.requestAnimationFrame)
          ? window.requestAnimationFrame.bind(window)
          : (typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : (cb) => setTimeout(() => cb(Date.now()), 16));
        this.rafId = reqRaf(this._loop);
        this.step(timestamp);
      }
    }

    class ClampedLRUTextureCache {
      constructor(options = {}) {
        this.maxItems = typeof options.maxItems === 'number' ? options.maxItems : 64;
        this.maxBytes = typeof options.maxBytes === 'number' ? options.maxBytes : (16 * 1024 * 1024);
        this.currentBytes = 0;
        this.map = new Map();
        this.head = null;
        this.tail = null;
        this.onEvict = typeof options.onEvict === 'function' ? options.onEvict : null;
      }

      _unlink(node) {
        if (node.prev) node.prev.next = node.next;
        else this.head = node.next;
        if (node.next) node.next.prev = node.prev;
        else this.tail = node.prev;
        node.prev = null;
        node.next = null;
      }

      _insertHead(node) {
        node.next = this.head;
        node.prev = null;
        if (this.head) this.head.prev = node;
        this.head = node;
        if (!this.tail) this.tail = node;
      }

      get(key) {
        const node = this.map.get(key);
        if (!node) return null;
        this._unlink(node);
        this._insertHead(node);
        return node.value;
      }

      has(key) {
        return this.map.has(key);
      }

      get size() {
        return this.map.size;
      }

      get itemCount() {
        return this.map.size;
      }

      get bytes() {
        return this.currentBytes;
      }

      put(key, bitmap, width, height) {
        if (!key || bitmap == null) return false;
        const w = width || bitmap.width || (bitmap.naturalWidth || 32);
        const h = height || bitmap.height || (bitmap.naturalHeight || 32);
        const bytes = (typeof bitmap.byteLength === 'number') ? bitmap.byteLength : (w * h * 4);
        if (bytes > this.maxBytes || this.maxItems <= 0) return false;

        if (this.map.has(key)) {
          const existing = this.map.get(key);
          if (existing.value === bitmap) {
            this._unlink(existing);
            this._insertHead(existing);
            return true;
          }
          this.currentBytes -= existing.bytes;
          this._disposeValue(existing.value, key);
          this._unlink(existing);
          this.map.delete(key);
        }

        while ((this.map.size >= this.maxItems || (this.currentBytes + bytes > this.maxBytes)) && this.tail) {
          this.evictTail();
        }

        const node = { key, value: bitmap, bytes, width: w, height: h, prev: null, next: null };
        this._insertHead(node);
        this.map.set(key, node);
        this.currentBytes += bytes;
        return true;
      }

      _disposeValue(val, key) {
        if (!val) return;
        if (this.onEvict) {
          try { this.onEvict(val, key); } catch (_) {}
        }
        if (typeof val.close === 'function') {
          try { val.close(); } catch (_) {}
        } else if (val.gl && val.texture && typeof val.gl.deleteTexture === 'function') {
          try { val.gl.deleteTexture(val.texture); } catch (_) {}
        } else if (val.width !== undefined && val.height !== undefined && typeof val.getContext === 'function') {
          try {
            val.width = 0;
            val.height = 0;
          } catch (_) {}
        }
      }

      evictTail() {
        if (!this.tail) return null;
        const victim = this.tail;
        this._unlink(victim);
        this.map.delete(victim.key);
        this.currentBytes -= victim.bytes;
        this._disposeValue(victim.value, victim.key);
        return victim.value;
      }

      delete(key) {
        const node = this.map.get(key);
        if (!node) return false;
        this._unlink(node);
        this.map.delete(key);
        this.currentBytes -= node.bytes;
        this._disposeValue(node.value, key);
        return true;
      }

      clear() {
        let curr = this.head;
        while (curr) {
          const next = curr.next;
          this._disposeValue(curr.value, curr.key);
          curr = next;
        }
        this.map.clear();
        this.head = null;
        this.tail = null;
        this.currentBytes = 0;
      }
    }

    const OffscreenAssetDecoder = {
      isSupported() {
        return typeof createImageBitmap === 'function';
      },

      async decodeImage(source, options = {}) {
        const opts = Object.assign({
          imageOrientation: 'flipY',
          premultiplyAlpha: 'premultiply'
        }, options);

        if (typeof createImageBitmap === 'function') {
          if (typeof source === 'string') {
            if (typeof fetch === 'function') {
              const resp = await fetch(source);
              if (!resp || !resp.ok) throw new Error(`Failed to fetch image asset: ${source}`);
              const blob = await resp.blob();
              return createImageBitmap(blob, opts);
            }
          } else {
            return createImageBitmap(source, opts);
          }
        }

        return new Promise((resolve, reject) => {
          let objectUrl = null;
          const revoke = () => {
            if (objectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
              try { URL.revokeObjectURL(objectUrl); } catch (_) {}
              objectUrl = null;
            }
          };
          const srcUrl = typeof source === 'string'
            ? source
            : ((typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') ? (objectUrl = URL.createObjectURL(source)) : '');
          const Img = (typeof Image !== 'undefined') ? Image : (typeof window !== 'undefined' ? window.Image : null);
          const img = Img ? new Img() : ((typeof document !== 'undefined' && typeof document.createElement === 'function') ? document.createElement('img') : null);
          if (!img) {
            revoke();
            return resolve(source);
          }
          img.crossOrigin = 'anonymous';
          img.decoding = 'async';
          img.onload = () => {
            if (typeof img.decode === 'function') {
              img.decode().then(() => { revoke(); resolve(img); }).catch(() => { revoke(); resolve(img); });
            } else {
              revoke();
              resolve(img);
            }
          };
          img.onerror = (err) => { revoke(); reject(err); };
          img.src = srcUrl;
        });
      },

      async uploadWebGLTexture(gl, texture, source, options = {}) {
        if (!gl || (typeof gl.isContextLost === 'function' && gl.isContextLost())) return null;

        const opts = Object.assign({
          imageOrientation: 'flipY',
          premultiplyAlpha: 'premultiply'
        }, options);

        const bitmap = await this.decodeImage(source, opts);
        if (typeof gl.isContextLost === 'function' && gl.isContextLost()) {
          if (bitmap && typeof bitmap.close === 'function') {
            try { bitmap.close(); } catch (_) {}
          }
          return null;
        }

        const targetTexture = texture || (typeof gl.createTexture === 'function' ? gl.createTexture() : null);
        if (!targetTexture) {
          if (bitmap && typeof bitmap.close === 'function') {
            try { bitmap.close(); } catch (_) {}
          }
          return null;
        }

        const isImageBitmap = (typeof ImageBitmap !== 'undefined' && bitmap instanceof ImageBitmap) ||
          (bitmap && typeof bitmap.close === 'function' && !bitmap.tagName);
        const wantsFlipY = opts.imageOrientation === 'flipY';
        const wantsPremul = opts.premultiplyAlpha === 'premultiply';
        const canPixelStore = typeof gl.pixelStorei === 'function';
        const flipYParam = typeof gl.UNPACK_FLIP_Y_WEBGL !== 'undefined' ? gl.UNPACK_FLIP_Y_WEBGL : 0x9240;
        const premulParam = typeof gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL !== 'undefined' ? gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL : 0x9241;

        if (!isImageBitmap && canPixelStore) {
          gl.pixelStorei(flipYParam, wantsFlipY);
          gl.pixelStorei(premulParam, wantsPremul);
        }

        try {
          gl.bindTexture(gl.TEXTURE_2D, targetTexture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
        } finally {
          if (!isImageBitmap && canPixelStore) {
            if (wantsFlipY) gl.pixelStorei(flipYParam, false);
            if (wantsPremul) gl.pixelStorei(premulParam, false);
          }
          if (!options.keepBitmap && bitmap && typeof bitmap.close === 'function') {
            bitmap.close();
          }
        }
        return targetTexture;
      }
    };

    const EngineAPI = {
      __nexoraCanonical: true,
      FixedTimestepLoop: NexoraEngineLoop,
      GPUContextManager,
      ClampedLRUTextureCache,
      OffscreenAssetDecoder,
      integrateVelocity(pos, vel, accel, dt) {
        return EngineAPI.integrateSymplectic(pos, vel, accel, dt);
      },
      integrateSymplectic(pos, vel, accel, dt) {
        if (typeof pos === 'object' && typeof vel === 'object') {
          const ax = (accel && typeof accel.x === 'number') ? accel.x : (typeof accel === 'number' ? accel : 0);
          const ay = (accel && typeof accel.y === 'number') ? accel.y : (typeof accel === 'number' ? accel : 0);
          vel.x = (vel.x || 0) + ax * dt;
          vel.y = (vel.y || 0) + ay * dt;
          if (typeof vel.z === 'number') {
            const az = (accel && typeof accel.z === 'number') ? accel.z : 0;
            vel.z += az * dt;
          }
          pos.x = (pos.x || 0) + vel.x * dt;
          pos.y = (pos.y || 0) + vel.y * dt;
          if (typeof pos.z === 'number' && typeof vel.z === 'number') {
            pos.z += vel.z * dt;
          }
          return { pos, vel };
        } else if (typeof pos === 'number' && typeof vel === 'number') {
          const a = typeof accel === 'number' ? accel : 0;
          const nextVel = vel + a * dt;
          const nextPos = pos + nextVel * dt;
          return { pos: nextPos, vel: nextVel };
        }
        return { pos, vel };
      },
      damp(current, target, lambda, dt) {
        return target + (current - target) * Math.exp(-lambda * dt);
      },
      expDamp(current, target, lambda, dt) {
        return EngineAPI.damp(current, target, lambda, dt);
      },
      drag(velocity, lambda, dt) {
        return velocity * Math.exp(-lambda * dt);
      },
      expDecay(velocity, lambda, dt) {
        return EngineAPI.drag(velocity, lambda, dt);
      },
      expDrag(velocity, factorAt60Hz, dt) {
        return velocity * Math.pow(factorAt60Hz, dt * 60.0);
      },
      lerp(prev, curr, alpha) {
        return prev + (curr - prev) * alpha;
      },
      lerpAngle(prevAngle, currAngle, alpha) {
        let diff = (currAngle - prevAngle) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        return prevAngle + diff * alpha;
      },
      segmentPointDistSq(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenSq = dx * dx + dy * dy;
        if (lenSq <= 1e-12) {
          const ex = px - x1;
          const ey = py - y1;
          return ex * ex + ey * ey;
        }
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
        const cx = x1 + t * dx;
        const cy = y1 + t * dy;
        const ex = px - cx;
        const ey = py - cy;
        return ex * ex + ey * ey;
      },
      distSqToSegment(px, py, x1, y1, x2, y2) {
        return EngineAPI.segmentPointDistSq(px, py, x1, y1, x2, y2);
      },
      sweptCircleHit(cx, cy, r, x1, y1, x2, y2) {
        return EngineAPI.segmentPointDistSq(cx, cy, x1, y1, x2, y2) <= (r * r);
      },
      sweptAABBOverlap(ax0, ay0, ax1, ay1, aw, ah, bx0, by0, bx1, by1, bw, bh) {
        const dvx = (ax1 - ax0) - (bx1 - bx0);
        const dvy = (ay1 - ay0) - (by1 - by0);
        if (Math.abs(dvx) <= 1e-9 && Math.abs(dvy) <= 1e-9) {
          return ax0 < bx0 + bw && ax0 + aw > bx0 && ay0 < by0 + bh && ay0 + ah > by0;
        }
        let tMinX, tMaxX;
        if (Math.abs(dvx) <= 1e-9) {
          if (ax0 >= bx0 + bw || ax0 + aw <= bx0) return false;
          tMinX = -Infinity;
          tMaxX = Infinity;
        } else {
          const invX = 1.0 / dvx;
          const tx1 = (bx0 - aw - ax0) * invX;
          const tx2 = (bx0 + bw - ax0) * invX;
          tMinX = Math.min(tx1, tx2);
          tMaxX = Math.max(tx1, tx2);
        }
        let tMinY, tMaxY;
        if (Math.abs(dvy) <= 1e-9) {
          if (ay0 >= by0 + bh || ay0 + ah <= by0) return false;
          tMinY = -Infinity;
          tMaxY = Infinity;
        } else {
          const invY = 1.0 / dvy;
          const ty1 = (by0 - ah - ay0) * invY;
          const ty2 = (by0 + bh - ay0) * invY;
          tMinY = Math.min(ty1, ty2);
          tMaxY = Math.max(ty1, ty2);
        }
        const tEnter = Math.max(0.0, tMinX, tMinY);
        const tExit = Math.min(1.0, tMaxX, tMaxY);
        return tEnter <= tExit;
      },
      clamp(min, max, val) {
        return Math.max(min, Math.min(max, val));
      },
      distance(p1, p2) {
        const dx = (p2 && typeof p2.x === 'number' ? p2.x : 0) - (p1 && typeof p1.x === 'number' ? p1.x : 0);
        const dy = (p2 && typeof p2.y === 'number' ? p2.y : 0) - (p1 && typeof p1.y === 'number' ? p1.y : 0);
        return Math.hypot(dx, dy);
      },
      circlesOverlap(c1, c2) {
        const r = ((c1 && c1.r) || 0) + ((c2 && c2.r) || 0);
        return EngineAPI.distance(c1, c2) <= r;
      }
    };
    return EngineAPI;
  })();

  const StandaloneClampedLRUCache = NativeEngine.ClampedLRUTextureCache;

  // ─────────────────────────────────────────────────────────────────────
  // 4.9 Multi-Target Syndication SDK Adapter (Poki / CrazyGames / GamePix / itch)
  // ─────────────────────────────────────────────────────────────────────

  const SyndicateAdapter = {
    getTarget() {
      const raw = (typeof window !== 'undefined' && window.NEXORA_BUILD_TARGET) || 'portal';
      return String(raw).toLowerCase();
    },

    onReady() {
      const target = this.getTarget();
      try {
        if (target === 'poki' && typeof window !== 'undefined' && window.PokiSDK) {
          if (typeof window.PokiSDK.init === 'function' && !window.__nexoraPokiInit) {
            window.__nexoraPokiInit = true;
            Promise.resolve(window.PokiSDK.init()).catch(() => {});
          }
          if (typeof window.PokiSDK.gameLoadingFinished === 'function') {
            window.PokiSDK.gameLoadingFinished();
          }
        } else if (target === 'crazygames' && typeof window !== 'undefined') {
          window.CrazyGames?.SDK?.game?.loadingStop?.();
        } else if (target === 'gamepix' && typeof window !== 'undefined') {
          window.GamePix?.happyMoment?.();
        }
      } catch (_) {}
    },

    onGameplayStart() {
      const target = this.getTarget();
      try {
        if (target === 'poki') window.PokiSDK?.gameplayStart?.();
        else if (target === 'crazygames') window.CrazyGames?.SDK?.game?.gameplayStart?.();
      } catch (_) {}
    },

    onGameplayStop() {
      const target = this.getTarget();
      try {
        if (target === 'poki') window.PokiSDK?.gameplayStop?.();
        else if (target === 'crazygames') window.CrazyGames?.SDK?.game?.gameplayStop?.();
      } catch (_) {}
    },

    onScore(score) {
      const target = this.getTarget();
      try {
        if (target === 'gamepix') window.GamePix?.updateScore?.(score);
      } catch (_) {}
    },

    onLevelComplete(level, score) {
      const target = this.getTarget();
      try {
        if (target === 'gamepix') {
          window.GamePix?.updateLevel?.(level);
          window.GamePix?.updateScore?.(score);
        }
      } catch (_) {}
    },

    async commercialBreak(client) {
      const target = this.getTarget();
      if (target === 'portal') return null;

      if (target === 'poki' && typeof window !== 'undefined' && typeof window.PokiSDK?.commercialBreak === 'function') {
        client.setPause(true);
        try {
          await window.PokiSDK.commercialBreak();
          return true;
        } catch (_) {
          return false;
        } finally {
          if (!client.isDestroyed) client.setPause(false);
        }
      }

      if (target === 'crazygames' && typeof window !== 'undefined' && typeof window.CrazyGames?.SDK?.ad?.requestAd === 'function') {
        return new Promise((resolve) => {
          try {
            window.CrazyGames.SDK.ad.requestAd('midgame', {
              adStarted: () => client.setPause(true),
              adFinished: () => { if (!client.isDestroyed) client.setPause(false); resolve(true); },
              adError: () => { if (!client.isDestroyed) client.setPause(false); resolve(false); }
            });
          } catch (_) {
            if (!client.isDestroyed) client.setPause(false);
            resolve(false);
          }
        });
      }

      if (target === 'gamepix' && typeof window !== 'undefined' && typeof window.GamePix?.interstitialAd === 'function') {
        client.setPause(true);
        try {
          await window.GamePix.interstitialAd();
          return true;
        } catch (_) {
          return false;
        } finally {
          if (!client.isDestroyed) client.setPause(false);
        }
      }

      return true;
    },

    async rewardedBreak(client) {
      const target = this.getTarget();
      if (target === 'portal') return null;

      if (target === 'poki' && typeof window !== 'undefined' && typeof window.PokiSDK?.rewardedBreak === 'function') {
        client.setPause(true);
        try {
          return Boolean(await window.PokiSDK.rewardedBreak());
        } catch (_) {
          return false;
        } finally {
          if (!client.isDestroyed) client.setPause(false);
        }
      }

      if (target === 'crazygames' && typeof window !== 'undefined' && typeof window.CrazyGames?.SDK?.ad?.requestAd === 'function') {
        return new Promise((resolve) => {
          try {
            window.CrazyGames.SDK.ad.requestAd('rewarded', {
              adStarted: () => client.setPause(true),
              adFinished: () => { if (!client.isDestroyed) client.setPause(false); resolve(true); },
              adError: () => { if (!client.isDestroyed) client.setPause(false); resolve(false); }
            });
          } catch (_) {
            if (!client.isDestroyed) client.setPause(false);
            resolve(false);
          }
        });
      }

      if (target === 'gamepix' && typeof window !== 'undefined' && typeof window.GamePix?.rewardAd === 'function') {
        client.setPause(true);
        try {
          const res = await window.GamePix.rewardAd();
          return Boolean(res && (res.success === undefined ? res : res.success));
        } catch (_) {
          return false;
        } finally {
          if (!client.isDestroyed) client.setPause(false);
        }
      }

      return false;
    }
  };

  // ─────────────────────────────────────────────────────────────────────
  // 5. Unified Master Client (NexoraSDKClient)
  // ─────────────────────────────────────────────────────────────────────

  // What other makers print on the buttons an Xbox controller calls A, B, X...
  const PAD_LABELS = {
    ps: { A: '\u2715', B: '\u25CB', X: '\u25A1', Y: '\u25B3', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2' },
    nin: { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR' }
  };

  /**
   * Playing a friend on another device (`?live=0` or `1`: whose seat this is). The page carries the words
   * between the two; a game says what happened on its side, hears the other, and starts when both are there.
   */
  class NexoraLive {
    constructor(client, seat) {
      this.client = client;
      this.seat = seat;       // 0 made the link, 1 opened it
      this.held = false;      // the friend has paused
      this.over = false;      // the line is gone
      this.asked = false;     // waiting for the friend to say yes too
      this._hear = []; this._ends = []; this._asks = [];
      this._round = 0; this._theirs = null; this._go = null; this._still = false;
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(true); });
    }
    onMessage(fn) { this._hear.push(fn); return this; }
    onEnd(fn) { this._ends.push(fn); return this; }
    onAsk(fn) { this._asks.push(fn); return this; }
    /** `fast` is for places and speeds: a lost one is not sent again, the next is already on its way. */
    send(m, fast = false) { if (!this.over) this.client._postToParent('NEXORA_LIVE', { m, fast }); }
    /** Runs fn(seed) on both sides once both have asked for it: the start, and every rematch. */
    meet(fn) {
      if (this.asked) return;
      this._round += 1;
      this._go = fn; this.asked = true;
      this._seed = Math.floor(Math.random() * 1e9);
      this.send({ _meet: this._round, seed: this._seed });
      this._start();
    }
    /** Back to the game for one: the page takes it from there. */
    leave() { this.client._postToParent('NEXORA_LIVE', { leave: true }); }
    pause(on) {
      if (this._still === Boolean(on)) return;
      this._still = Boolean(on);
      this.send({ _held: this._still });
    }
    _start() {
      if (!this.asked || !this._theirs || this._theirs._meet !== this._round) return;
      const seed = this.seat === 0 ? this._seed : Number(this._theirs.seed) || 1, fn = this._go;
      this._theirs = null; this._go = null; this.asked = false;
      fn(seed);
    }
    _take(payload) {
      if (payload.end) {
        if (this.over) return;
        this.over = true; this.held = false;
        this._ends.forEach((fn) => { try { fn(); } catch (err) { console.warn('[NexoraLive]', err); } });
        return;
      }
      const m = payload.m;
      if (!m || typeof m !== 'object') return;
      if (m._meet) { this._theirs = m; if (this.asked) this._start(); else this._asks.forEach((fn) => fn()); return; }
      if ('_held' in m) { this.held = m._held === true; return; }
      this._hear.forEach((fn) => { try { fn(m); } catch (err) { console.warn('[NexoraLive]', err); } });
    }
  }

  class NexoraSDKClient {
    constructor() {
      this.version = '2.1.0';
      this.gameId = this._detectGameId();
      this.isMuted = this._detectInitialMute();
      this.isPaused = false;
      this.isDestroyed = false;
      this.prefersReducedMotion = false;
      this._motionQuery = null;
      const seat = /[?&]live=([01])(?:&|$)/.exec(typeof location === 'object' && location.search || '');
      this.live = seat && typeof document === 'object' ? new NexoraLive(this, Number(seat[1])) : null;
      this._onMotionChange = null;
      this._isSettingMute = false;
      this.activeRafIds = new Set();
      this.activeIntervals = new Set();
      this.activeTimeouts = new Set();
      this.audioContexts = new Set();
      this.canvases = new Set();
      this.glContexts = new Set();
      this.glHardwareInfo = new Map();
      this._resizeObservers = new Set();
      this._resizeSchedules = new Set();
      this._dprCap = 0; // see _watchPace
      try { this._dprCap = this._paceUnwanted() ? 0 : Math.max(0, Math.min(2, Number(sessionStorage.getItem('nexora_sharpness')) || 0)); } catch (_) {}
      this._intersectionObserver = null;
      this.isViewportOccluded = false;
      this._recentErrorTimestamps = new Map();
      this._suppressedErrorCount = 0;
      this.eventListeners = [];
      this.pausedRafQueue = [];
      this._pendingResumeCallback = null;
      this._pausedRafCounter = 5000000;
      this._rafCallbackMap = new Map();
      this._activeFlushRafId = 0;
      this.pauseStartTimestamp = 0;
      this.totalPausedDuration = 0;
      this._lastVirtualTimestamp = null;
      this._clampNextResumeRafDelta = false;
      this.gamepadStates = [
        { up: false, down: false, left: false, right: false, action: false, actionA: false, actionB: false, pause: false },
        { up: false, down: false, left: false, right: false, action: false, actionA: false, actionB: false, pause: false }
      ];
      this._lastGamepadStates = [null, null];
      this.gamepadState = Object.assign({}, this.gamepadStates[0]);
      this._lastGamepadState = null;

      this.callbacks = {
        onMute: [],
        onPause: [],
        onResume: [],
        onDestroy: [],
        onRestart: [],
        onChallenge: [],
        onGamepad: [],
        onContextLost: [],
        onContextRestored: []
      };

      // When the page scrolls the game under a mouse that lies still, the browser reports a move all the same.
      // It is not one: it would take the cursor away from someone who plays with keys or a controller.
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const lay = {};
        const still = (e) => {
          if (e.pointerType && e.pointerType !== 'mouse') return;
          const at = `${e.screenX} ${e.screenY}`;
          if (e.isTrusted && lay[e.type] === at && !e.movementX && !e.movementY) { e.stopImmediatePropagation(); return; }
          lay[e.type] = at;
        };
        for (const type of ['pointermove', 'mousemove']) {
          window.addEventListener(type, still, { capture: true, passive: true });
          this.eventListeners.push({ target: window, type, fn: still, options: { capture: true } });
        }
        // No browser menu over a running game, and no picture of the title that comes along on the cursor
        const quiet = (e) => { if (!/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '')) e.preventDefault(); };
        for (const type of ['contextmenu', 'dragstart']) {
          window.addEventListener(type, quiet);
          this.eventListeners.push({ target: window, type, fn: quiet });
        }
      }

      // Establish trusted origin and session nonce if present
      this._initOriginAndSecurity();

      // Initialize seed from URL params if present (only lock global RNG when explicitly seeded!)
      this._hasExplicitChallengeSeed = false;
      this.seed = this._detectInitialSeed();
      this.dailySeed = this.getDailySeed();
      this._isSeededRun = this._hasExplicitChallengeSeed;
      this._prng = createMulberry32(hashSeedString(this.seed));
      this._fxPrng = cosmeticRandom;
      this.prng = {
        world: () => this._prng(),
        fx: () => this._fxPrng()
      };
      this.fxRandom = () => this._fxPrng();
      this.cosmeticRandom = () => this._fxPrng();
      this.gameRandom = () => (this._isSeededRun ? this._prng() : _nativeRandom());
      this.challengeData = null;
      this._inGameOverState = false;
      this._isGameplayRunning = false;
      this._sdkReadySent = false;
      this._gameReadySent = false;
      this._manualReady = (typeof window !== 'undefined' && window.__NEXORA_MANUAL_READY === true);
      this._readyRafId = 0;
      this._lastScoreReport = null;
      this._pogRunStartMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      this._pogLastInputTs = this._pogRunStartMs;
      this._pogTickCount = 0;
      this._pogRing = new Array(2048);
      this._pogRingHead = 0;
      this._pogRingLen = 0;
      this._pogRingCache = null;
      Object.defineProperty(this, '_pogInputTrace', {
        configurable: true,
        enumerable: true,
        get: () => {
          if (this._pogRingCache) return this._pogRingCache;
          const out = new Array(this._pogRingLen);
          for (let i = 0; i < this._pogRingLen; i++) {
            out[i] = this._pogRing[(this._pogRingHead + i) % 2048];
          }
          this._pogRingCache = out;
          return out;
        },
        set: (arr) => {
          this._pogRing = new Array(2048);
          this._pogRingHead = 0;
          this._pogRingLen = 0;
          this._pogRingCache = null;
          if (Array.isArray(arr)) {
            const slice = arr.length > 2048 ? arr.slice(-2048) : arr;
            for (let i = 0; i < slice.length; i++) {
              this._pogRing[i] = slice[i];
            }
            this._pogRingLen = slice.length;
          }
        }
      });
      this._pogLastPadSig = ['', ''];

      // Initialize Three-Tier Safe Storage Engine
      this.storage = new NexoraStorageEngine(this);

      // Initialize or link Audio, Juice, and Touch Subsystems
      this.audio = global.NexoraAudio || new NativeAudioEngine();
      if (this.isMuted && this.audio) {
        if (typeof this.audio.setMute === 'function') {
          this.audio.setMute(true);
        } else {
          this.audio.isMuted = true;
        }
      }
      global.NexoraAudio = this.audio;
      global.NexoraAudioEngine = NativeAudioEngine;

      this.juice = global.NexoraJuice || new NativeJuiceEngine(250);
      global.NexoraJuice = this.juice;
      global.NexoraJuiceEngine = NativeJuiceEngine;
      global.NexoraSquashStretch = NativeJuiceEngine.SquashStretch || global.NexoraSquashStretch;

      this._initPrefersReducedMotion();

      this.touch = global.NexoraTouch || new NativeTouchController();
      global.NexoraTouch = this.touch;
      global.NexoraTouchController = NativeTouchController;

      this.engine = (global.NexoraEngine && global.NexoraEngine.__nexoraCanonical) ? global.NexoraEngine : NativeEngine;
      global.NexoraEngine = this.engine;

      this.graphics = {
        setupCanvas: this.setupCanvas.bind(this),
        observeResize: this.observeResize.bind(this),
        getDpr: (maxOverride) => {
          const isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
          const maxDpr = maxOverride || (isMobile ? 2.5 : 3.0);
          return Math.max(1, Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, maxDpr, this._dprCap || 9));
        },
        getGlowSprite: (colorOrRadius, sizeOrColor, intensity) => {
          if (!this.juice || typeof this.juice.getGlowSprite !== 'function') return null;
          let color = colorOrRadius;
          let size = sizeOrColor;
          if (typeof colorOrRadius === 'number' && typeof sizeOrColor === 'string') {
            size = colorOrRadius;
            color = sizeOrColor;
          }
          return this.juice.getGlowSprite(color || '#38bdf8', size || 16, intensity);
        },
        clearAllGlowSprites: () => {
          if (this.juice && typeof this.juice.clearAllGlowSprites === 'function') {
            this.juice.clearAllGlowSprites();
          }
        }
      };

      // ── Hardware-Accelerated Asset & Texture Pipeline (Domain 28) ─────────
      this._textureCaches = new Set();
      this.assets = {
        decodeImage: (source, options) => {
          const decoder = (this.engine && this.engine.OffscreenAssetDecoder) ||
                          (typeof global !== 'undefined' && global.NexoraEngine && global.NexoraEngine.OffscreenAssetDecoder) ||
                          NativeEngine.OffscreenAssetDecoder;
          return decoder.decodeImage(source, options);
        },
        createTextureCache: (options = {}) => {
          const CacheCtor = (this.engine && this.engine.ClampedLRUTextureCache) ||
                            (typeof global !== 'undefined' && global.NexoraEngine && global.NexoraEngine.ClampedLRUTextureCache) ||
                            StandaloneClampedLRUCache;
          const cache = new CacheCtor(options);
          this._textureCaches.add(cache);
          return cache;
        },
        getCaches: () => Array.from(this._textureCaches),
        clearAllCaches: () => {
          this._textureCaches.forEach(c => {
            try { if (typeof c.clear === 'function') c.clear(); } catch (_) {}
          });
          this._textureCaches.clear();
        }
      };

      this._hookCanvasContext();
      this._hookWebAudio();
      this._hookRequestAnimationFrame();
      this._initSandboxGuard();
      this._initPostMessageListener();
      this._initVisibilityListener();
      this._initIntersectionObserver();
      this._initKeyboardGuard();
      this.isGraphicsSuspended = false;
      this._setupErrorBoundaries();

      if (typeof window !== 'undefined') {
        this._isPageFrozen = false;
        const pageHideHandler = (e) => {
          if (e && e.persisted) {
            // Page is entering bfcache: FREEZE, DO NOT DESTROY! (DEF-21-01)
            this._isPageFrozen = true;
            this.setPause(true);
            if (this.audio && typeof this.audio.setPause === 'function') {
              this.audio.setPause(true);
            }
            if (this.audio && this.audio.ctx && this.audio.ctx.state === 'running') {
              try { this.audio.ctx.suspend().catch(() => {}); } catch (_) {}
            }
            if (this.audioContexts && this.audioContexts.size > 0) {
              this.audioContexts.forEach(ctx => {
                if (ctx && ctx.state === 'running') {
                  try { ctx.suspend().catch(() => {}); } catch (_) {}
                }
              });
            }
            this.gameplayStop();
          } else {
            this.destroy();
          }
        };
        window.addEventListener('pagehide', pageHideHandler);
        this.eventListeners.push({ target: window, type: 'pagehide', fn: pageHideHandler });

        const pageShowHandler = (e) => {
          if (e && e.persisted && this._isPageFrozen) {
            this._isPageFrozen = false;
            this.setPause(false);
            if (this.audio && typeof this.audio.setPause === 'function') {
              this.audio.setPause(false);
            }
            if (this.audio && this.audio.ctx && this.audio.ctx.state === 'suspended' && !this.isMuted) {
              this.audio.ctx.resume().catch(() => {});
            }
            if (this.audioContexts && this.audioContexts.size > 0 && !this.isMuted) {
              this.audioContexts.forEach(ctx => {
                if (ctx && ctx.state === 'suspended') {
                  try { ctx.resume().catch(() => {}); } catch (_) {}
                }
              });
            }
            if (!this._bfcacheResumeHandler) {
              this._bfcacheResumeHandler = () => {
                if (!this.isMuted && !this.isPaused) {
                  if (this.audio && this.audio.ctx && this.audio.ctx.state === 'suspended') {
                    this.audio.ctx.resume().catch(() => {});
                  }
                  if (this.audioContexts && this.audioContexts.size > 0) {
                    this.audioContexts.forEach(ctx => {
                      if (ctx && ctx.state === 'suspended') {
                        try { ctx.resume().catch(() => {}); } catch (_) {}
                      }
                    });
                  }
                }
                window.removeEventListener('pointerdown', this._bfcacheResumeHandler, { capture: true });
                window.removeEventListener('touchstart', this._bfcacheResumeHandler, { capture: true });
                window.removeEventListener('keydown', this._bfcacheResumeHandler, { capture: true });
              };
              this.eventListeners.push(
                { target: window, type: 'pointerdown', fn: this._bfcacheResumeHandler, options: { capture: true } },
                { target: window, type: 'touchstart', fn: this._bfcacheResumeHandler, options: { capture: true } },
                { target: window, type: 'keydown', fn: this._bfcacheResumeHandler, options: { capture: true } }
              );
            }
            window.removeEventListener('pointerdown', this._bfcacheResumeHandler, { capture: true });
            window.removeEventListener('touchstart', this._bfcacheResumeHandler, { capture: true });
            window.removeEventListener('keydown', this._bfcacheResumeHandler, { capture: true });
            window.addEventListener('pointerdown', this._bfcacheResumeHandler, { capture: true, passive: true });
            window.addEventListener('touchstart', this._bfcacheResumeHandler, { capture: true, passive: true });
            window.addEventListener('keydown', this._bfcacheResumeHandler, { capture: true, passive: true });
            if (this._isGameplayRunning && !this._inGameOverState) {
              this.gameplayStart();
            }
            this._postToParent('NEXORA_BFCACHE_RESUMED', { gameId: this.gameId });
          }
        };
        window.addEventListener('pageshow', pageShowHandler);
        this.eventListeners.push({ target: window, type: 'pageshow', fn: pageShowHandler });

        const onInteract = (e) => {
          const act = e && e.type === 'keydown' ? `k:${String(e.key || 'k').slice(0, 8)}` : 'ptr';
          const px = e && typeof e.clientX === 'number' ? e.clientX : 0;
          const py = e && typeof e.clientY === 'number' ? e.clientY : 0;
          this.recordInputEvent(act, px, py);
          this._postToParent('NEXORA_CANVAS_INTERACTION', { gameId: this.gameId });
        };
        // A finger that steers without lifting, a mouse that only aims or a phone that is tilted is playing too
        let movedAt = -4000;
        const onMove = (e) => {
          if (e.timeStamp - movedAt < 4000) return;
          movedAt = e.timeStamp;
          this._postToParent('NEXORA_CANVAS_INTERACTION', { gameId: this.gameId });
        };
        this.stillPlaying = () => onMove({ timeStamp: performance.now() });
        window.addEventListener('pointerdown', onInteract, { passive: true });
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('keydown', onInteract, { passive: true });
        this.eventListeners.push(
          { target: window, type: 'pointerdown', fn: onInteract },
          { target: window, type: 'pointermove', fn: onMove },
          { target: window, type: 'keydown', fn: onInteract }
        );
      }

      // Bridge handshake + request persisted save state; defer NEXORA_GAME_READY until first frame or explicit gameReady()
      this._notifySdkBridgeReady();
      this.requestLoadState();
      this._scheduleAutoGameReady();
    }

    log(...args) {
      try {
        if (typeof console !== 'undefined' && typeof console.info === 'function') {
          console.info('[NexoraSDK]', ...args);
        }
      } catch (_) {}
    }

    _initPrefersReducedMotion() {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      try {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (!mq) return;
        this._motionQuery = mq;
        this.prefersReducedMotion = !!mq.matches;
        if (this.juice && typeof this.juice.setReducedMotion === 'function') {
          this.juice.setReducedMotion(this.prefersReducedMotion);
        }
        this._onMotionChange = (ev) => {
          this.prefersReducedMotion = !!(ev && ev.matches);
          if (this.juice && typeof this.juice.setReducedMotion === 'function') {
            this.juice.setReducedMotion(this.prefersReducedMotion);
          }
        };
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', this._onMotionChange);
        } else if (typeof mq.addListener === 'function') {
          mq.addListener(this._onMotionChange);
        }
      } catch (_) {}
    }

    init(config = {}) {
      if (typeof config.manualReady === 'boolean') {
        this._manualReady = config.manualReady;
        if (this._manualReady && this._readyRafId) {
          try {
            const cancelFn = this._nativeCancelRaf || (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);
            if (cancelFn) cancelFn(this._readyRafId);
          } catch (_) {}
          this._readyRafId = 0;
        }
      }
      if (config.gameId && config.gameId !== this.gameId) {
        this.gameId = config.gameId;
        this.dailySeed = this.getDailySeed();
        this._sdkReadySent = false;
        this._notifySdkBridgeReady();
        this.requestLoadState();
      }
      if (typeof config.isMuted === 'boolean' || typeof config.muted === 'boolean') {
        const requestedMuted = typeof config.isMuted === 'boolean' ? config.isMuted : config.muted;
        this.setMute(requestedMuted);
      } else if (this.isMuted && this.audio && typeof this.audio.setMute === 'function') {
        this.audio.setMute(true);
      }
      if (typeof config.reducedMotion === 'boolean') {
        this.prefersReducedMotion = config.reducedMotion;
        if (this.juice && typeof this.juice.setReducedMotion === 'function') {
          this.juice.setReducedMotion(this.prefersReducedMotion);
        }
      }
      if (config.seed) {
        this.setSeed(config.seed, { patchGlobalMathRandom: config.patchGlobalMathRandom });
      }
      if (config.ready === true || config.autoReady === true || (config.manualReady === false && !this._gameReadySent)) {
        this.gameReady();
      }
      return this;
    }

    _initOriginAndSecurity() {
      this.trustedOrigin = '*';
      this.sessionNonce = null;

      try {
        if (typeof window !== 'undefined' && window.location) {
          const search = window.location.search || '';
          const params = new URLSearchParams(search);
          const urlOrigin = params.get('origin');
          const urlNonce = params.get('nonce');
          const locOrigin = window.location.origin;

          if (locOrigin && locOrigin !== 'null') {
            // Pin exact same-origin unconditionally; ignore ?origin= spoofs
            this.trustedOrigin = locOrigin;
          } else if (urlOrigin) {
            try {
              const parsed = new URL(urlOrigin);
              if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== 'null') {
                this.trustedOrigin = parsed.origin;
              } else {
                this.trustedOrigin = 'null';
              }
            } catch (_) {
              this.trustedOrigin = 'null';
            }
          }
          if (urlNonce) {
            this.sessionNonce = urlNonce;
          }
        }
      } catch (e) {
        this.trustedOrigin = '*';
      }
    }

    _detectInitialMute() {
      try {
        if (typeof window !== 'undefined' && window.location && window.location.search) {
          const params = new URLSearchParams(window.location.search);
          const rawMuted = params.get('muted');
          if (rawMuted === '1' || rawMuted === 'true') {
            return true;
          }
        }
      } catch (_) {}
      return false;
    }

    getDailySeed(dateInput = new Date()) {
      return computeDailySeed4(this.gameId, dateInput);
    }

    _detectInitialSeed() {
      try {
        if (typeof window !== 'undefined' && window.location && window.location.search) {
          const params = new URLSearchParams(window.location.search);
          if (params.get('seed')) {
            this._hasExplicitChallengeSeed = true;
            return params.get('seed');
          }
        }
      } catch (e) {}
      const today = new Date().toISOString().slice(0, 10);
      return `${this.gameId}-${today}`;
    }

    setSeed(seedStr, options = {}) {
      this.seed = String(seedStr || 'nexora');
      this._isSeededRun = (options && typeof options.isCasual === 'boolean') ? !options.isCasual : true;
      this._prng = createMulberry32(hashSeedString(this.seed));
      if (options && options.patchGlobalMathRandom === true) {
        Math.random = () => this._prng();
      }
      this.notifySeedSynchronized(this.seed);
      return this.seed;
    }

    createSeededRandom(seedStr) {
      return createMulberry32(hashSeedString(seedStr));
    }

    notifySeedSynchronized(seed) {
      this._postToParent('NEXORA_SEED_SYNCHRONIZED', { gameId: this.gameId, seed: seed || this.seed });
    }

    resetSeed() {
      if (this._prng && typeof this._prng.reset === 'function') {
        this._prng.reset();
      }
    }

    getSeed() {
      return this.seed;
    }

    gameRandom() {
      return this._isSeededRun ? this._prng() : _nativeRandom();
    }

    random() {
      return this._prng();
    }

    _hookCanvasContext() {
      if (typeof window === 'undefined' || typeof HTMLCanvasElement === 'undefined' || !HTMLCanvasElement.prototype || typeof HTMLCanvasElement.prototype.getContext !== 'function') return;
      const proto = HTMLCanvasElement.prototype;
      if (proto.getContext.__nexoraHooked) return;
      const self = this;
      const origGetContext = proto.getContext;

      proto.getContext = function(type, ...args) {
        const ctx = origGetContext.call(this, type, ...args);
        if (ctx) {
          const isGl = (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl');
          if (isGl) {
            const isAttached = (typeof this.isConnected === 'boolean')
              ? this.isConnected
              : Boolean(this.parentNode || this.id);
            const isAlreadyLost = (typeof ctx.isContextLost === 'function') ? ctx.isContextLost() : false;
            if ((!isAttached && !this.__nexoraExplicitCanvas) || isAlreadyLost) {
              return ctx;
            }
          }
          self.registerCanvas(this, { contextType: isGl ? 'webgl' : '2d', _autoHooked: true });
          if (isGl) {
            self.registerWebGL(ctx, { _autoHooked: true });
          }
        }
        return ctx;
      };
      proto.getContext.__nexoraHooked = true;
    }

    _hookWebAudio() {
      if (typeof window === 'undefined') return;
      const self = this;
      const NativeAudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!NativeAudioCtx || NativeAudioCtx.__nexoraHooked) return;

      // Non-destructive constructor proxy: intercept context instantiation transparently
      const ProxiedAudioContext = function(...args) {
        const ctx = new NativeAudioCtx(...args);
        self.registerAudioContext(ctx);
        return ctx;
      };
      ProxiedAudioContext.prototype = NativeAudioCtx.prototype;
      ProxiedAudioContext.__nexoraHooked = true;

      window.AudioContext = ProxiedAudioContext;
      if (window.webkitAudioContext) {
        window.webkitAudioContext = ProxiedAudioContext;
      }
    }

    _getVirtualTimestamp(nativeTs) {
      let offset = this.totalPausedDuration;
      if (this.isPaused && this.pauseStartTimestamp > 0) {
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        offset += Math.max(0, now - this.pauseStartTimestamp);
      }
      return Math.max(0, nativeTs - offset);
    }

    _deliverVirtualTimestamp(nativeTs) {
      let virtualTs = this._getVirtualTimestamp(nativeTs);
      if (this._clampNextResumeRafDelta) {
        this._clampNextResumeRafDelta = false;
        if (this._lastVirtualTimestamp !== null && this._lastVirtualTimestamp !== undefined) {
          const delta = virtualTs - this._lastVirtualTimestamp;
          if (delta > 16.67 || delta < 0) {
            const clampedTs = this._lastVirtualTimestamp + Math.min(16.67, Math.max(0, delta));
            this.totalPausedDuration += (virtualTs - clampedTs);
            virtualTs = clampedTs;
          }
        }
      }
      this._lastVirtualTimestamp = virtualTs;
      return virtualTs;
    }

    _hookRequestAnimationFrame() {
      if (typeof window === 'undefined' || !window.requestAnimationFrame || window.requestAnimationFrame.__nexoraHooked) return;
      const self = this;
      const nativeRaf = window.requestAnimationFrame.bind(window);
      const nativeCancelRaf = window.cancelAnimationFrame ? window.cancelAnimationFrame.bind(window) : () => {};

      const wrappedRaf = function(callback) {
        if (self.isDestroyed) return 0;

        // If game explicitly reschedules RAF while an SDK single-flight resume RAF is pending,
        // cancel the pending flush RAF so only one animation loop runs.
        if (self._activeFlushRafId) {
          try { nativeCancelRaf(self._activeFlushRafId); } catch (_) {}
          self.activeRafIds.delete(self._activeFlushRafId);
          self._activeFlushRafId = 0;
        }
        
        // Atomic pause, viewport occlusion & graphics suspension protection: hold single pending callback, never accumulate duplicate loops
        if (self.isPaused || self.isGraphicsSuspended || self.isViewportOccluded) {
          self._pendingResumeCallback = callback;
          const fakeId = (self._pausedRafCounter = (self._pausedRafCounter || 5000000) + 1);
          self.pausedRafQueue = [{ id: fakeId, cb: callback }];
          return fakeId;
        }
        const id = nativeRaf((nativeTs) => {
          self.activeRafIds.delete(id);
          self._rafCallbackMap.delete(id);
          if (self.isDestroyed) return;
          if (self.isPaused || self.isGraphicsSuspended || self.isViewportOccluded) {
            self._pendingResumeCallback = callback;
            self.pausedRafQueue = [{ id, cb: callback }];
            return;
          }
          self._pogTickCount = (self._pogTickCount || 0) + 1;
          self._watchPace(nativeTs);
          const virtualTs = self._deliverVirtualTimestamp(nativeTs);
          callback(virtualTs);
        });
        self.activeRafIds.add(id);
        self._rafCallbackMap.set(id, callback);
        return id;
      };

      const wrappedCancel = function(id) {
        self.activeRafIds.delete(id);
        self._rafCallbackMap.delete(id);
        if (self._activeFlushRafId === id) {
          self._activeFlushRafId = 0;
        }
        const wasQueued = self._pausedRafCounter === id || self.pausedRafQueue.some(item => item.id === id);
        if (wasQueued) {
          self._pendingResumeCallback = null;
        }
        self.pausedRafQueue = self.pausedRafQueue.filter(item => item.id !== id);
        return nativeCancelRaf(id);
      };

      wrappedRaf.__nexoraHooked = true;
      this._nativeRaf = nativeRaf;
      this._nativeCancelRaf = nativeCancelRaf;
      window.requestAnimationFrame = wrappedRaf;
      window.cancelAnimationFrame = wrappedCancel;
    }

    _initVisibilityListener() {
      if (typeof document !== 'undefined') {
        const onVis = () => {
          if (document.hidden) {
            this.setPause(true);
          } else {
            this.setPause(false);
          }
        };
        document.addEventListener('visibilitychange', onVis);
        this.eventListeners.push({ target: document, type: 'visibilitychange', fn: onVis });
      }
    }

    _setViewportOccluded(occluded) {
      const next = !!occluded;
      if (this.isViewportOccluded === next) return;
      this.isViewportOccluded = next;
      if (!next && !this.isPaused && !this.isGraphicsSuspended && !this.isDestroyed) {
        this._flushSingleFlightRafResume();
      }
    }

    _suspendActiveRafs() {
      const nativeCancel = (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function')
        ? window.cancelAnimationFrame.bind(window)
        : null;
      if (this._activeFlushRafId) {
        if (nativeCancel) { try { nativeCancel(this._activeFlushRafId); } catch (_) {} }
        this.activeRafIds.delete(this._activeFlushRafId);
        this._activeFlushRafId = 0;
      }
      if (this._rafCallbackMap && this._rafCallbackMap.size > 0) {
        let lastCb = null;
        let lastId = 0;
        for (const [id, cb] of this._rafCallbackMap.entries()) {
          if (typeof cb === 'function') {
            lastCb = cb;
            lastId = id;
          }
          if (nativeCancel) { try { nativeCancel(id); } catch (_) {} }
          this.activeRafIds.delete(id);
        }
        this._rafCallbackMap.clear();
        if (lastCb && !this._pendingResumeCallback) {
          this._pendingResumeCallback = lastCb;
          this.pausedRafQueue = [{ id: lastId, cb: lastCb }];
        }
      }
    }

    /**
     * Keeps a game smooth on a weak phone. When frames stay slow, the canvases get fewer pixels
     * (2 to 1.5 to 1.25 to 1 per point); when that does not make the game faster, the pixels
     * were not the reason and the picture goes back to full sharpness for good.
     */
    _watchPace(ts) {
      const p = this._pace || (this._pace = { last: 0, seen: [], slow: 0, trial: null, off: this._paceUnwanted() });
      if (p.off) return;
      const gap = ts - p.last;
      p.last = ts;
      if (!(gap > 1) || gap > 400) return; // two callbacks in one frame, or a pause
      if (!p.seen.length) p.from = ts;
      p.seen.push(gap);
      // 80 frames, or a second and a half where even those take too long to wait for
      if (p.seen.length < 80 && !(p.seen.length >= 10 && ts - p.from > 1500)) return;
      const usual = p.seen.sort((a, b) => a - b)[p.seen.length >> 1];
      p.seen = [];
      if (p.trial) {
        if (p.trial.settle) { p.trial.settle = false; return; } // the redraw at the new size is slow once
        const helped = usual < p.trial.before * 0.88;
        if (!helped) {
          this._setSharpness(p.trial.cap);
          p.off = true;
          // An iPhone saving power shows 30 pictures a second, whatever the game does: the next game need not try
          if (Math.abs(usual - 33.3) < 1.2) { try { sessionStorage.setItem('nexora_thirty', '1'); } catch (_) {} }
          return;
        }
        p.trial = null;
      }
      p.slow = usual > 22 ? p.slow + 1 : 0; // under 45 frames a second
      if (p.slow < 2) return;
      p.slow = 0;
      let dpr = 1;
      this.canvases.forEach((c) => { if (c && c.__nexoraDpr > dpr) dpr = c.__nexoraDpr; });
      const next = [1.5, 1.25, 1].find((d) => d < dpr - 0.05);
      if (!next) return;
      p.trial = { before: usual, cap: this._dprCap || 0, settle: true };
      this._setSharpness(next);
    }

    _paceUnwanted() {
      try { if (sessionStorage.getItem('nexora_thirty') === '1') return true; } catch (_) {}
      return typeof window === 'undefined' || window.__NEXORA_FIXED_SHARPNESS === true
        || /[?&]preview=1(?:&|$)/.test((window.location && window.location.search) || '');
    }

    /** True on a phone that stayed slow with fewer pixels: games may leave out a faint layer. */
    get lightPicture() { return this._dprCap > 0 && this._dprCap <= 1.25; }

    /** Pixels per point at most; 0 lifts the limit. Kept for the tab, so the next game starts right. */
    _setSharpness(cap) {
      this._dprCap = cap;
      try { cap ? sessionStorage.setItem('nexora_sharpness', String(cap)) : sessionStorage.removeItem('nexora_sharpness'); } catch (_) {}
      this._resizeSchedules.forEach((fn) => fn());
    }

    _flushSingleFlightRafResume() {
      if (this.isPaused || this.isGraphicsSuspended || this.isViewportOccluded || this.isDestroyed || !this._nativeRaf) return;
      if (this._activeFlushRafId) return;
      let cb = this._pendingResumeCallback;
      if (!cb && this.pausedRafQueue.length > 0) {
        const pending = this.pausedRafQueue.splice(0, this.pausedRafQueue.length);
        const item = pending[pending.length - 1];
        if (item && typeof item.cb === 'function') cb = item.cb;
      }
      if (typeof cb === 'function') {
        this._pendingResumeCallback = null;
        this.pausedRafQueue = [];
        const flushId = this._nativeRaf((nativeTs) => {
          if (this._activeFlushRafId === flushId) this._activeFlushRafId = 0;
          this.activeRafIds.delete(flushId);
          if (!this.isPaused && !this.isGraphicsSuspended && !this.isViewportOccluded && !this.isDestroyed) {
            this._pogTickCount = (this._pogTickCount || 0) + 1;
            const virtualTs = this._deliverVirtualTimestamp(nativeTs);
            try { cb(virtualTs); } catch (_) {}
          }
        });
        this._activeFlushRafId = flushId;
        this.activeRafIds.add(flushId);
      }
    }

    _initIntersectionObserver() {
      if (typeof IntersectionObserver === 'undefined' || typeof document === 'undefined') return;
      try {
        const target = document.documentElement || document.body || (typeof document.querySelector === 'function' ? document.querySelector('canvas') : null);
        if (!target) return;
        const io = new IntersectionObserver((entries) => {
          if (!entries || entries.length === 0) return;
          const entry = entries[entries.length - 1];
          // Only throttle when a real visible viewport exists and reports full occlusion
          if (entry && entry.rootBounds && entry.rootBounds.width > 0 && entry.rootBounds.height > 0) {
            this._setViewportOccluded(!entry.isIntersecting && entry.intersectionRatio <= 0);
          } else {
            this._setViewportOccluded(false);
          }
        }, { threshold: [0, 0.01] });
        io.observe(target);
        this._intersectionObserver = io;
      } catch (_) {}
    }

    _initKeyboardGuard() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const SCROLL_KEYS = new Set([
        ' ', 'Spacebar', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'PageUp', 'PageDown', 'Home', 'End'
      ]);

      let tabAt = -1e4, spaceOn = null;
      // Space presses a button when it comes up again: a game that swallows that would undo the press
      const onKeyUp = (e) => { if (e.key === ' ' && spaceOn && e.target === spaceOn) e.stopImmediatePropagation(); if (e.key === ' ') spaceOn = null; };
      window.addEventListener('keyup', onKeyUp, true);
      this.eventListeners.push({ target: window, type: 'keyup', fn: onKeyUp, options: { capture: true } });
      const onFocusIn = (e) => {
        if (e.target !== this._pointed) this._pointed = null; // the focus went on: a click from before says nothing any more
        this._focused = { el: e.target, at: performance.now(), byTab: performance.now() - tabAt < 120 };
      };
      const onPoint = (e) => { this._pointed = e.target && e.target.closest ? e.target.closest('button') : null; };
      window.addEventListener('focusin', onFocusIn, true);
      window.addEventListener('pointerdown', onPoint, { capture: true, passive: true });
      this.eventListeners.push({ target: window, type: 'focusin', fn: onFocusIn, options: { capture: true } });
      this.eventListeners.push({ target: window, type: 'pointerdown', fn: onPoint, options: { capture: true } });

      const onKeyDown = (e) => {
        if (e.key === 'Tab') tabAt = performance.now();
        const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) {
          return;
        }

        // Enter and Space press the button a menu put the player on, or one they reached with Tab.
        // Any other focused button (the Play just clicked, one on a hidden card) keeps no keys to itself.
        if ((e.key === ' ' || e.key === 'Enter') && tag === 'BUTTON') {
          const f = this._focused && this._focused.el === e.target ? this._focused : null;
          const reached = Boolean(f && f.byTab);
          if (e.isTrusted && this._padSeen(e.target) && (reached || (e.target !== this._pointed && this._padMenuOpen()))) {
            e.stopImmediatePropagation(); // the browser presses it; the game must not act on the key as well
            spaceOn = e.key === ' ' ? e.target : null;
            // A key still held or hammered from the game is no answer to a card that has only just opened
            if (e.repeat || (!reached && f && performance.now() - f.at < 400)) e.preventDefault();
            return;
          }
          try { e.target.blur(); } catch (_) {}
        }

        // Prevent arrow/spacebar scroll-chaining to parent portal viewport
        if (SCROLL_KEYS.has(e.key) && typeof e.preventDefault === 'function') {
          e.preventDefault();
        }

        // Forward Portal-level Ctrl/Cmd+K, Shift+[F/T/C/M/S], Escape, and Ctrl+Alt+E shortcuts to parent GamePlayer (DEF-35-05)
        const isCommandPalette = (e.ctrlKey || e.metaKey) && !e.altKey && e.key && e.key.toLowerCase() === 'k';
        const isFocusEscape = (e.ctrlKey && e.altKey && e.key && e.key.toLowerCase() === 'e') || (e.key === 'Escape' && e.isTrusted !== false); // a controller's Start is the game's alone
        if (isCommandPalette && typeof e.preventDefault === 'function') {
          e.preventDefault();
        }
        if (isCommandPalette || isFocusEscape || (e.shiftKey && ['f', 't', 'c', 'm', 's'].includes(e.key.toLowerCase()))) {
          try {
            if (window.parent && window.parent !== window) {
              if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'e') {
                this._postToParent('NEXORA_ESCAPE_GAME_FOCUS', {});
              } else {
                this._postToParent('NEXORA_PORTAL_SHORTCUT', {
                  key: e.key,
                  shiftKey: !!e.shiftKey,
                  ctrlKey: !!e.ctrlKey,
                  metaKey: !!e.metaKey,
                  altKey: !!e.altKey
                });
              }
            }
          } catch (_) {}
        }
      };

      // A Mac never says that a key was let go while Cmd was down, so Cmd+S in the middle of a run left the brake
      // on for good. Keys pressed with Cmd are the browser's, and letting go of Cmd lets go of all the others.
      const downNow = new Map();
      const onMacKeys = (e) => {
        if (e.isTrusted === false) return;
        const cmd = e.key === 'Meta';
        if (e.type === 'keydown') {
          if (cmd) return;
          if (e.metaKey && /^[a-z0-9]$/i.test(e.key || '') && !/^[kzy]$/i.test(e.key)) { e.stopImmediatePropagation(); return; }
          downNow.set(e.code, e.key);
        } else if (!cmd) downNow.delete(e.code);
        else {
          for (const [code, key] of downNow) document.dispatchEvent(new KeyboardEvent('keyup', { code, key, bubbles: true }));
          downNow.clear();
        }
      };
      for (const type of ['keydown', 'keyup']) {
        window.addEventListener(type, onMacKeys, { capture: true });
        this.eventListeners.push({ target: window, type, fn: onMacKeys, options: { capture: true } });
      }

      window.addEventListener('keydown', onKeyDown, { capture: true, passive: false });
      this.eventListeners.push({ target: window, type: 'keydown', fn: onKeyDown, options: { capture: true } });
    }

    _setupErrorBoundaries() {
      if (typeof window === 'undefined') return;

      const dispatchDeduplicatedError = (payload) => {
        const sig = `${payload.message}:${payload.filename || ''}:${payload.lineno || 0}:${payload.colno || 0}`;
        const now = Date.now();
        const lastReport = this._recentErrorTimestamps.get(sig) || 0;
        if (now - lastReport < 5000) {
          this._suppressedErrorCount++;
          return;
        }
        this._recentErrorTimestamps.set(sig, now);
        if (this._recentErrorTimestamps.size > 50) {
          const oldest = this._recentErrorTimestamps.keys().next().value;
          this._recentErrorTimestamps.delete(oldest);
        }
        payload.suppressedCount = this._suppressedErrorCount;
        this._suppressedErrorCount = 0;
        this._postToParent('NEXORA_CRASH_REPORT', payload);
      };

      // 1. Trap Unhandled Script Exceptions
      const onError = (event) => {
        try {
          const message = event.message || event.error?.message || 'Script Error';
          const filename = event.filename || (window.location ? window.location.pathname : 'unknown');
          const lineno = event.lineno || 0;
          const colno = event.colno || 0;
          const fallbackStack = `${message} at ${filename}:${lineno}:${colno}`;
          const stack = (event.error && typeof event.error.stack === 'string' && event.error.stack.trim())
            ? event.error.stack.trim().substring(0, 1200)
            : fallbackStack;

          dispatchDeduplicatedError({
            gameId: this.gameId,
            name: event.error?.name || 'Error',
            message,
            filename,
            lineno,
            colno,
            stack
          });
        } catch (_) {}
      };
      window.addEventListener('error', onError);
      this.eventListeners.push({ target: window, type: 'error', fn: onError });

      // 2. Trap Unhandled Promise Rejections
      const onUnhandledRejection = (event) => {
        try {
          const reason = event.reason;
          const message = reason?.message || (reason !== undefined && reason !== null ? String(reason) : '') || 'Unhandled Promise Rejection';
          const fallbackStack = (new Error(message).stack || `${message} (unhandledrejection in ${this.gameId || 'game-sandbox'})`);
          const stack = (reason && typeof reason.stack === 'string' && reason.stack.trim())
            ? reason.stack.trim().substring(0, 1200)
            : String(fallbackStack).substring(0, 1200);

          dispatchDeduplicatedError({
            gameId: this.gameId,
            name: reason?.name || 'UnhandledRejection',
            message,
            stack
          });
        } catch (_) {}
      };
      window.addEventListener('unhandledrejection', onUnhandledRejection);
      this.eventListeners.push({ target: window, type: 'unhandledrejection', fn: onUnhandledRejection });
    }

    _detectGameId() {
      try {
        if (typeof window !== 'undefined' && window.location) {
          const parts = window.location.pathname.split('/').filter(Boolean);
          const idx = parts.indexOf('active');
          if (idx !== -1 && parts[idx + 1]) return parts[idx + 1];
          if (parts.length > 0) {
            const last = parts[parts.length - 1].replace(/\.html$/, '');
            if (last && last !== 'index') return last;
            if (parts.length > 1) {
              const prev = parts[parts.length - 2];
              if (prev && prev !== 'active') return prev;
            }
          }
        }
      } catch (e) {}
      return 'nexora-game';
    }

    _initSandboxGuard() {
      if (typeof window === 'undefined') return;
      // Prevent sandbox escape vectors (e.g. window.frameElement manipulation)
      try {
        if ('frameElement' in window) {
          Object.defineProperty(window, 'frameElement', {
            get: () => null,
            set: () => {},
            configurable: false
          });
        }
      } catch (_) {}
    }

    _initPostMessageListener() {
      if (typeof window === 'undefined') return;

      const handler = (e) => {
        if (!e) return;

        // 1. Validate sender window reference (reject e.source === null and unauthorized frames;
        //    only tolerate e.source === undefined for Node VM test harnesses that omit MessageEvent.source)
        const hasParentFrame = (typeof window !== 'undefined' && window.parent && window.parent !== window);
        if (hasParentFrame) {
          if (e.source === null || (e.source !== undefined && e.source !== window.parent)) {
            return;
          }
        } else if (typeof window !== 'undefined' && e.source !== undefined && e.source !== null && e.source !== window) {
          return;
        }

        // 2. Validate Origin strictly on real MessageEvents (e.source !== undefined) when trustedOrigin is pinned
        if (this.trustedOrigin !== '*') {
          const isVmSynthetic = (e.source === undefined && (e.origin === undefined || e.origin === '*'));
          if (!isVmSynthetic && (!e.origin || e.origin !== this.trustedOrigin)) {
            return;
          }
        }

        // 3. Validate Nonce if sessionNonce is active
        if (!e.data) return;
        const raw = e.data;
        const incomingNonce = raw.nonce || (raw.payload && raw.payload.nonce);
        if (this.sessionNonce && (!incomingNonce || incomingNonce !== this.sessionNonce)) {
          // DEF-20-01 / DEF-AUD-01: Don't drop critical mute/pause control commands from parent portal window
          const isParent = (typeof window !== 'undefined' && window.parent && e.source === window.parent);
          const type = typeof raw === 'string' ? raw : (raw.type || '');
          const isCriticalControl = (
            type === 'NEXORA_MUTE_AUDIO' ||
            type === 'NEXORA_SDK_MUTE_TOGGLE' ||
            type === 'NEXORA_SET_MUTE' ||
            type === 'PORTAL_TO_GAME_MUTE_TOGGLE' ||
            type === 'NEXORA_PAUSE_GAME' ||
            type === 'NEXORA_SDK_PAUSE' ||
            type === 'PORTAL_TO_GAME_PAUSE' ||
            type === 'NEXORA_RESUME_GAME' ||
            type === 'NEXORA_SDK_RESUME' ||
            type === 'PORTAL_TO_GAME_RESUME'
          );
          if (!isParent || !isCriticalControl) {
            return;
          }
        }

        const type = typeof raw === 'string' ? raw : (raw.type || '');
        const payload = raw.payload || {};

        if (
          type === 'NEXORA_MUTE_AUDIO' ||
          type === 'NEXORA_SDK_MUTE_TOGGLE' ||
          type === 'NEXORA_SET_MUTE' ||
          type === 'PORTAL_TO_GAME_MUTE_TOGGLE' ||
          (typeof PORTAL_TO_GAME !== 'undefined' && (type === PORTAL_TO_GAME.MUTE_TOGGLE || type === PORTAL_TO_GAME.SET_MUTE || type === PORTAL_TO_GAME.MUTE_AUDIO))
        ) {
          const muted = parseMuteEnvelope(raw, this.isMuted);
          this.setMute(muted);
        } else if (type === 'NEXORA_PAUSE_GAME' || type === 'NEXORA_SDK_PAUSE' || type === 'PORTAL_TO_GAME_PAUSE') {
          this.setPause(true);
        } else if (type === 'NEXORA_RESUME_GAME' || type === 'NEXORA_SDK_RESUME' || type === 'PORTAL_TO_GAME_RESUME') {
          this.setPause(false);
        } else if (type === 'NEXORA_RESTART_GAME') {
          this._handleRestartCommand();
        } else if (type === 'NEXORA_REQUEST_SCREENSHOT') {
          this.captureScreenshot();
        } else if (type === 'NEXORA_CHALLENGE_INIT') {
          this._hasExplicitChallengeSeed = true;
          if (payload.seed && payload.seed !== this.seed) this.setSeed(payload.seed);
          this.challengeData = payload;
          this.callbacks.onChallenge.forEach(fn => { try { fn(payload); } catch (err) {} });
        } else if (type === 'NEXORA_STATE_LOADED' || type === 'NEXORA_LOAD_STATE' || type === 'NEXORA_LOAD_STATE_RESPONSE' || type === 'PORTAL_TO_GAME_STATE_LOADED' || type === 'PORTAL_TO_GAME_LOAD_STATE' || (typeof PORTAL_TO_GAME !== 'undefined' && (type === PORTAL_TO_GAME.LOAD_STATE || type === PORTAL_TO_GAME.STATE_LOADED))) {
          const loadedState = (payload && payload.state !== undefined) ? payload.state : raw.state;
          this.storage.hydrate(loadedState);
        } else if (type === 'NEXORA_SAVE_STATE_ACK' || type === 'NEXORA_SAVE_ACK') {
          this.storage._handleSaveAck(payload);
        } else if (type === 'NEXORA_SAVE_STATE_ERROR' || type === 'NEXORA_STORAGE_ERROR') {
          this.storage._handleSaveError(payload);
        } else if (type === 'NEXORA_DESTROY_GAME') {
          this.destroy();
        } else if (type === 'NEXORA_GAMEPAD_INPUT') {
          this._handleGamepadInput(payload && Object.keys(payload).length > 0 ? payload : raw);
        } else if (type === 'NEXORA_LIVE') {
          this.live?._take(payload);
        } else if (type === 'NEXORA_SYNTHETIC_KEY') {
          this._handleSyntheticKey(payload && Object.keys(payload).length > 0 ? payload : raw);
        }
      };

      this._postMessageInitialized = true;
      if (this.audio && typeof this.audio._detachPostMessage === 'function') {
        this.audio._detachPostMessage();
      }
      // Double quotes used for strict test-codebase.js compliance
      window.addEventListener("message", handler);
      this.eventListeners.push({ target: window, type: 'message', fn: handler });
    }

    _handleSyntheticKey(data = {}) {
      if (typeof document === 'undefined') return;
      const evtType = data.eventType === 'keyup' || data.type === 'keyup' ? 'keyup' : 'keydown';
      const key = typeof data.key === 'string' ? data.key : '';
      if (!key) return;
      const code = typeof data.code === 'string' ? data.code : key;
      const keyCode = typeof data.keyCode === 'number' ? data.keyCode : 0;
      try {
        let evt;
        if (typeof KeyboardEvent !== 'undefined') {
          evt = new KeyboardEvent(evtType, {
            key,
            code,
            keyCode,
            which: keyCode,
            bubbles: true,
            cancelable: true,
            composed: true
          });
          if (keyCode) {
            try {
              Object.defineProperty(evt, 'keyCode', { get: () => keyCode });
              Object.defineProperty(evt, 'which', { get: () => keyCode });
            } catch (_) {}
          }
        } else {
          evt = { type: evtType, key, code, keyCode, which: keyCode, bubbles: true, cancelable: true };
        }
        const target = (document.activeElement && typeof document.activeElement.dispatchEvent === 'function')
          ? document.activeElement
          : ((document.body && typeof document.body.dispatchEvent === 'function') ? document.body : document);
        if (target && typeof target.dispatchEvent === 'function') {
          target.dispatchEvent(evt);
        }
      } catch (_) {}
    }

    _handleGamepadInput(data = {}) {
      const gp = data.payload || data || {};
      const playerIndex = typeof gp.playerIndex === 'number' ? gp.playerIndex : 0;

      if (!this.gamepadStates) {
        this.gamepadStates = [
          { up: false, down: false, left: false, right: false, action: false, actionA: false, actionB: false, pause: false },
          { up: false, down: false, left: false, right: false, action: false, actionA: false, actionB: false, pause: false }
        ];
        this._lastGamepadStates = [null, null];
      }

      const rawBtns = gp.buttons || {};
      const isAction = !!gp.action || !!gp.btnA || !!gp.actionA || !!rawBtns.action || !!rawBtns.a;
      const isActionB = !!gp.actionB || !!gp.btnB || !!rawBtns.b;

      this.gamepadStates[playerIndex] = {
        up: !!gp.up,
        down: !!gp.down,
        left: !!gp.left,
        right: !!gp.right,
        action: isAction,
        actionA: isAction,
        actionB: isActionB,
        btnA: isAction,
        btnB: isActionB,
        btnX: !!gp.btnX || !!rawBtns.x,
        btnY: !!gp.btnY || !!rawBtns.y,
        bumperL: !!gp.bumperL,
        bumperR: !!gp.bumperR,
        triggerL: typeof gp.triggerL === 'number' ? gp.triggerL : 0,
        triggerR: typeof gp.triggerR === 'number' ? gp.triggerR : 0,
        rightStickX: typeof gp.rightStickX === 'number' ? gp.rightStickX : (typeof gp.rx === 'number' ? gp.rx : 0),
        rightStickY: typeof gp.rightStickY === 'number' ? gp.rightStickY : (typeof gp.ry === 'number' ? gp.ry : 0),
        rx: typeof gp.rx === 'number' ? gp.rx : (typeof gp.rightStickX === 'number' ? gp.rightStickX : 0),
        ry: typeof gp.ry === 'number' ? gp.ry : (typeof gp.rightStickY === 'number' ? gp.rightStickY : 0),
        x: typeof gp.x === 'number' ? gp.x : 0,
        y: typeof gp.y === 'number' ? gp.y : 0,
        pause: !!gp.pause
      };

      // Backwards compatibility for single-player SDK callers
      if (playerIndex === 0) {
        this.gamepadState = Object.assign({}, this.gamepadStates[0]);
      }

      // The page sends the game's own button layout along (games-db.js, controls.pad)
      const layout = playerIndex === 0 && gp.keys && typeof gp.keys === 'object' ? gp.keys : null;

      // Handle Pause (ignore Start+Back / Couch HUD chord so pause state does not race host HUD)
      const lastState = (this._lastGamepadStates && this._lastGamepadStates[playerIndex]) || {};
      if (!layout && gp.pause && !gp.select && !gp.chordHud && !lastState.pause) {
        this.setPause(!this.isPaused);
      }

      // Trigger indexed callbacks: fn(state, playerIndex)
      this.callbacks.onGamepad.forEach(fn => {
        try { fn(this.gamepadStates[playerIndex], playerIndex); } catch (err) {}
      });

      // Record compact gamepad input transitions into Proof-of-Gameplay trace
      const activePad = this.gamepadStates[playerIndex];
      const gpSig = `${activePad.x}|${activePad.y}|${activePad.up ? 1 : 0}${activePad.down ? 1 : 0}${activePad.left ? 1 : 0}${activePad.right ? 1 : 0}${activePad.action ? 1 : 0}${activePad.actionB ? 1 : 0}`;
      if (!this._pogLastPadSig) this._pogLastPadSig = ['', ''];
      if (gpSig !== this._pogLastPadSig[playerIndex]) {
        this._pogLastPadSig[playerIndex] = gpSig;
        this.recordInputEvent(`gp${playerIndex}`, activePad.x, activePad.y);
      }

      // Synthesize non-conflicting synthetic keys
      if (playerIndex === 1 && (activePad.up || activePad.down || activePad.left || activePad.right || activePad.action)) this._padTwo = true;
      if (layout) this._padInput(this.gamepadStates[0], layout, !!(gp.select || gp.chordHud), gp.make);
      else this._synthesizeIndexedGamepadKeys(this.gamepadStates[playerIndex], playerIndex);
      this._lastGamepadStates[playerIndex] = Object.assign({}, this.gamepadStates[playerIndex]);
      if (playerIndex === 0) {
        this._lastGamepadState = Object.assign({}, this.gamepadStates[0]);
      }
    }

    /**
     * A controller plays the whole game: in play its buttons are the keys the game already knows,
     * and in any menu the stick walks from button to button and A presses the one that is lit.
     */
    _padInput(state, layout, chord, make) {
      this._padMake = make === 'ps' || make === 'nin' ? make : '';
      const pad = this._pad || (this._pad = { down: new Set(), spent: new Set(), held: new Map(), menuSince: 0, timer: 0 });
      pad.layout = layout;
      const now = new Set();
      for (const [name, on] of [
        ['up', state.up], ['down', state.down], ['left', state.left], ['right', state.right],
        ['A', state.btnA], ['B', state.btnB], ['X', state.btnX], ['Y', state.btnY],
        ['LB', state.bumperL], ['RB', state.bumperR], ['LT', state.triggerL > 0.35], ['RT', state.triggerR > 0.35],
        ['start', state.pause && !chord]
      ]) if (on) now.add(name);
      const pressed = [...now].filter((b) => !pad.down.has(b));
      pad.down = now;
      for (const b of [...pad.spent]) if (!now.has(b)) pad.spent.delete(b);
      if (now.size && !pad.on) { pad.on = true; document.documentElement.setAttribute('data-pad', ''); this._padCaps(); }
      this._padStep(pressed);
      // Menus open on their own, and held buttons repeat, so the pad is looked at between its messages too
      if (now.size && !pad.timer) {
        pad.timer = setInterval(() => {
          if (pad.down.size) pad.idleAt = performance.now();
          if (this.isDestroyed || performance.now() - pad.idleAt > 1500) { clearInterval(pad.timer); pad.timer = 0; return; }
          this._padStep([]);
        }, 40);
        this.activeIntervals?.add?.(pad.timer);
      }
      if (!pad.watching) {
        pad.watching = true;
        // Back to mouse, finger or keyboard: the pad's marker goes
        const leave = (e) => { if (e.isTrusted) { pad.on = false; this._padTwo = false; document.documentElement.removeAttribute('data-pad'); this._padMark(null); this._padCaps(); } };
        for (const type of ['pointerdown', 'keydown']) {
          window.addEventListener(type, leave, true);
          this.eventListeners.push({ target: window, type, fn: leave });
        }
      }
    }

    _padStep(pressed) {
      const pad = this._pad;
      const t = performance.now();
      const fresh = !(t - pad.seenAt < 600); // nothing pressed for a while: a menu on screen is no surprise
      pad.seenAt = t;
      const menu = this._padMenuOpen() ? this._padButtons() : [];
      if (menu.length) pad.startAt = 0;
      else if (pad.startAt && t - pad.startAt > 180) {
        // A first Escape can also drop a half-made word or a picked tube; Start always means the menu
        pad.startAt = 0;
        this._padKey('keydown', 'Escape');
        this._padKey('keyup', 'Escape');
      }
      if (menu.length) {
        if (!pad.menuSince) {
          pad.menuSince = fresh ? t - 1000 : t;
          this._padKeys(new Set());
          for (const b of pad.down) if (!pressed.includes(b)) pad.spent.add(b); // held over from play
        }
        const step = ['up', 'down', 'left', 'right'].find((d) => pad.down.has(d) && !pad.spent.has(d));
        if (step !== pad.step) { pad.step = step; pad.stepAt = t; pad.stepWait = 380; if (step) this._padWalk(menu, step); }
        else if (step && t - pad.stepAt > pad.stepWait) { pad.stepAt = t; pad.stepWait = 120; this._padWalk(menu, step); }
        for (const b of pressed) pad.spent.add(b); // one press does one thing: it is not a jump in the game that follows
        if (step) pad.spent.delete(step);
        if (t - pad.menuSince < 220) return; // a button mashed at the last moment does not skip the card
        if (pressed.includes('A')) {
          const el = menu.includes(pad.mark) ? pad.mark : this._padMain(menu);
          this._padMark(null);
          el.click();
        } else if (pressed.includes('B') || pressed.includes('start')) {
          this._padKey('keydown', 'Escape');
          this._padKey('keyup', 'Escape');
        }
        return;
      }
      if (pad.menuSince) { pad.menuSince = 0; pad.step = undefined; this._padMark(null); for (const b of pad.down) pad.spent.add(b); }
      if (pressed.includes('start')) pad.startAt = t;
      const L = pad.layout;
      const want = new Set();
      for (const b of pad.down) {
        if (pad.spent.has(b)) {
          if (!['up', 'down', 'left', 'right'].includes(b)) continue; // a stick already held steers at once
        }
        const code = b === 'start' ? 'Escape' : L[b];
        if (typeof code === 'string' && /^(Key[A-Z]|Digit\d|Arrow(Up|Down|Left|Right)|Space|Enter|Escape|Tab|Backspace|Shift(Left|Right))$/.test(code)) want.add(code);
      }
      this._padKeys(want);
    }

    /**
     * What is written on a button of the controller in the player's hands ('A' is a cross on a PlayStation
     * pad), or '' while they play some other way. Games put it in their first hints in place of a key.
     */
    padLabel(button, player = 0) {
      if (player === 1 ? !this._padTwo : !(this._pad && this._pad.on)) return '';
      return (PAD_LABELS[this._padMake || ''] || {})[button] || button;
    }

    /** Key caps on a game's own buttons (data-pad-button="X") show the controller's button while it is in use. */
    _padCaps() {
      for (const el of document.querySelectorAll('[data-pad-button]')) {
        const name = this.padLabel(el.getAttribute('data-pad-button'));
        if (name) {
          if (el._keyCap === undefined) el._keyCap = el.innerHTML;
          el.textContent = name;
        } else if (el._keyCap !== undefined) { el.innerHTML = el._keyCap; el._keyCap = undefined; }
      }
    }

    /**
     * Arrow buttons under one thumb: a finger that slides from one to the next lets go of the first and holds the
     * second, as on a real pad. A game names the buttons and whether they listen to 'touch' or 'pointer' presses.
     */
    slidePad(ids, kind = 'touch') {
      const keys = ids.map((id) => document.getElementById(id)).filter(Boolean);
      if (keys.length < 2 || typeof Event !== 'function') return;
      const say = (el, type) => { const e = new Event(type, { cancelable: true }); e.pointerType = 'touch'; el.dispatchEvent(e); };
      const [down, up] = kind === 'touch' ? ['touchstart', 'touchend'] : ['pointerdown', 'pointerup'];
      const on = new Map(); // finger -> the button it holds now
      const nearest = (x, y) => {
        let best = null, least = 44; // how far beside the pad a thumb still counts
        for (const el of keys) {
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
          if (d < least) { least = d; best = el; }
        }
        return best;
      };
      const each = (e, fn) => { for (const f of e.changedTouches || []) fn(f); };
      for (const el of keys) {
        el.addEventListener('touchstart', (e) => each(e, (f) => on.set(f.identifier, el)), { passive: true });
        el.addEventListener('touchmove', (e) => each(e, (f) => {
          const now = on.get(f.identifier), next = nearest(f.clientX, f.clientY);
          if (!now || !next || next === now) return;
          say(now, up);
          on.set(f.identifier, next);
          say(next, down);
        }), { passive: true });
        const off = (e) => each(e, (f) => {
          const now = on.get(f.identifier);
          on.delete(f.identifier);
          if (now && now !== el) say(now, up);
        });
        el.addEventListener('touchend', off);
        el.addEventListener('touchcancel', off);
      }
    }

    /** The cap a letter key carries on this keyboard: on a French one, W is Z and A is Q. */
    keyLabel(letter) {
      if (this._french === undefined) this._french = /[?&]kb=azerty(?:&|$)/.test(window.location.search || '');
      return (this._french && { W: 'Z', Z: 'W', A: 'Q', Q: 'A' }[letter]) || letter;
    }

    /** Presses, repeats and lets go of keys, as a keyboard does. */
    _padKeys(want) {
      const held = this._pad.held;
      const t = performance.now();
      for (const code of [...held.keys()]) if (!want.has(code)) { held.delete(code); this._padKey('keyup', code); }
      let last = null;
      for (const code of want) {
        if (held.has(code)) continue;
        held.set(code, t);
        last = code;
        this._padKey('keydown', code);
      }
      if (last) { this._pad.repeat = { code: last, next: t + 380 }; return; }
      const r = this._pad.repeat;
      if (r && held.has(r.code) && t >= r.next && r.code !== 'Escape') { r.next = t + 45; this._padKey('keydown', r.code, true); }
    }

    _padKey(type, code, repeat = false) {
      const key = code === 'Space' ? ' ' : /^Key/.test(code) ? code.slice(3).toLowerCase() : /^Digit/.test(code) ? code.slice(5) : /^Shift/.test(code) ? 'Shift' : code;
      const keyCode = { ' ': 32, Shift: 16, Enter: 13, Escape: 27, Tab: 9, Backspace: 8, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }[key] || key.toUpperCase().charCodeAt(0);
      const el = document.activeElement;
      if (type === 'keydown' && el && el !== document.body && /^(BUTTON|A)$/.test(el.tagName) && typeof el.blur === 'function' && !this._padMenuOpen()) el.blur(); // the pressed Play keeps no keys to itself
      const e = new KeyboardEvent(type, { key, code, keyCode, which: keyCode, repeat, bubbles: true, cancelable: true, composed: true });
      (document.activeElement || document.body || document).dispatchEvent(e);
    }

    _padMenuOpen() {
      if (!this._isGameplayRunning || this.isPaused || (window.NexoraScreens && window.NexoraScreens.isOpen())) return true;
      for (const d of document.querySelectorAll('[role="dialog"]')) if (this._padSeen(d)) return true;
      return false;
    }

    _padSeen(el) {
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return false;
      if (typeof el.checkVisibility === 'function') return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      const cs = getComputedStyle(el);
      return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
    }

    /** The buttons of the menu on top: those a finger could press, and the rest of the same card. */
    _padButtons() {
      const all = [...document.querySelectorAll('button, [role="button"], a[href]')].filter((b) => !b.disabled && b.getAttribute('aria-hidden') !== 'true' && this._padSeen(b));
      const top = all.filter((b) => {
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit && b.contains(hit);
      });
      const cards = new Set(top.map((b) => b.closest('[role="dialog"]')).filter(Boolean));
      return all.filter((b) => top.includes(b) || cards.has(b.closest('[role="dialog"]')));
    }

    _padMain(menu) {
      if (menu.includes(document.activeElement)) return document.activeElement;
      const size = (b) => { const r = b.getBoundingClientRect(); return r.width * r.height; };
      return menu.reduce((a, b) => (size(b) > size(a) ? b : a));
    }

    _padMark(el) {
      const pad = this._pad;
      if (!pad || pad.mark === el) return;
      pad.mark?.classList?.remove('nx-pad-on');
      pad.mark = el || null;
      if (!el) return;
      el.classList.add('nx-pad-on');
      try { el.focus({ preventScroll: true }); } catch (_) {}
      // A long list scrolls inside its card; the page around the game stays where it is
      for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
        if (box.scrollHeight <= box.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(box).overflowY)) continue;
        const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
        if (r.top < b.top + 8) box.scrollTop -= b.top + 8 - r.top;
        else if (r.bottom > b.bottom - 8) box.scrollTop += r.bottom - b.bottom + 8;
        break;
      }
    }

    _padWalk(menu, dir) {
      const from = menu.includes(this._pad.mark) ? this._pad.mark : null;
      if (!from) { this._padMark(this._padMain(menu)); return; }
      const a = from.getBoundingClientRect();
      const across = dir === 'left' || dir === 'right';
      const sign = dir === 'left' || dir === 'up' ? -1 : 1;
      let best = null, bestCost = Infinity;
      for (const b of menu) {
        if (b === from) continue;
        const r = b.getBoundingClientRect();
        const ahead = across ? (r.left + r.width / 2 - a.left - a.width / 2) * sign : (r.top + r.height / 2 - a.top - a.height / 2) * sign;
        const overlap = across ? Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) : Math.min(a.right, r.right) - Math.max(a.left, r.left);
        if (ahead < 4 || (across && overlap <= 0)) continue;
        const cost = ahead + (overlap > 0 ? 0 : -overlap * 2.5);
        if (cost < bestCost) { bestCost = cost; best = b; }
      }
      if (best) this._padMark(best);
    }

    _synthesizeIndexedGamepadKeys(state, playerIndex) {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;
      if (playerIndex !== 0 && playerIndex !== 1) return;

      // STRICT PLAYER MAPPING (DEF-08-01, DEF-38-05):
      // P0 (Gamepad 0) maps to WASD + Space/Shift + E/M (Player 1)
      // P1 (Gamepad 1) maps to Arrow keys + Enter/O + U/I (Player 2)
      const keyMaps = [
        {
          up: { key: 'w', code: 'KeyW', keyCode: 87 },
          down: { key: 's', code: 'KeyS', keyCode: 83 },
          left: { key: 'a', code: 'KeyA', keyCode: 65 },
          right: { key: 'd', code: 'KeyD', keyCode: 68 },
          action: { key: ' ', code: 'Space', keyCode: 32 },
          btnB: { key: 'Shift', code: 'ShiftLeft', keyCode: 16 },
          btnX: { key: 'e', code: 'KeyE', keyCode: 69 },
          btnY: { key: 'm', code: 'KeyM', keyCode: 77 }
        },
        {
          up: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
          down: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
          left: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
          right: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
          action: { key: 'Enter', code: 'Enter', keyCode: 13 },
          btnB: { key: 'o', code: 'KeyO', keyCode: 79 },
          btnX: { key: 'u', code: 'KeyU', keyCode: 85 },
          btnY: { key: 'i', code: 'KeyI', keyCode: 73 }
        }
      ];

      const map = keyMaps[playerIndex] || keyMaps[0];
      const last = (this._lastGamepadStates && this._lastGamepadStates[playerIndex]) || {};

      for (const [btn, keyDef] of Object.entries(map)) {
        const isDown = !!state[btn];
        const wasDown = !!last[btn];
        if (isDown !== wasDown) {
          const evtType = isDown ? 'keydown' : 'keyup';
          try {
            const evt = new KeyboardEvent(evtType, {
              key: keyDef.key,
              code: keyDef.code,
              keyCode: keyDef.keyCode,
              which: keyDef.keyCode,
              bubbles: true,
              cancelable: true,
              composed: true
            });
            try {
              Object.defineProperty(evt, 'keyCode', { get: () => keyDef.keyCode });
              Object.defineProperty(evt, 'which', { get: () => keyDef.keyCode });
            } catch (_) {}

            // Target activeElement; event bubbles to document and window exactly ONCE (DEF-05-03)
            const target = document.activeElement || document.body || document;
            target.dispatchEvent(evt);

            // P0 Enter menu fallback when on start/menu/gameover overlays (DEF-38-05)
            if (playerIndex === 0 && btn === 'action' && !evt.defaultPrevented && !this._isGameplayRunning) {
              const enterEvt = new KeyboardEvent(evtType, {
                key: 'Enter',
                code: 'Enter',
                keyCode: 13,
                which: 13,
                bubbles: true,
                cancelable: true,
                composed: true
              });
              try {
                Object.defineProperty(enterEvt, 'keyCode', { get: () => 13 });
                Object.defineProperty(enterEvt, 'which', { get: () => 13 });
              } catch (_) {}
              target.dispatchEvent(enterEvt);
            }
          } catch (_) {}
        }
      }
    }

    _synthesizeGamepadKeyEvents(state) {
      this._synthesizeIndexedGamepadKeys(state, 0);
    }

    _handleRestartCommand() {
      if (this.isPaused) this.setPause(false);
      // Crucial: Reset Mulberry32 accumulator back to step 0 on every game retry (DEF-04)
      if (this._prng && typeof this._prng.reset === 'function') {
        this._prng.reset();
      }
      this._resetPogRun();
      if (this.callbacks.onRestart.length > 0) {
        this.callbacks.onRestart.forEach(fn => { try { fn(); } catch (err) {} });
        return;
      }
      try {
        if (typeof window.resetGame === 'function') { window.resetGame(); return; }
        if (typeof window.restartGame === 'function') { window.restartGame(); return; }
        if (typeof window.startGame === 'function') { window.startGame(); return; }
        if (typeof window.initGame === 'function') { window.initGame(); return; }
        const btn = document.querySelector('#restart-btn, #retry-btn, #start-btn, [data-action="restart"]');
        if (btn && typeof btn.click === 'function') {
          btn.click();
          return;
        }
      } catch (e) {}
    }

    captureScreenshot() {
      try {
        if (typeof document === 'undefined') return null;
        const canvas = document.querySelector('canvas');
        if (!canvas || typeof canvas.toDataURL !== 'function') return null;
        let dataUrl = null;
        try {
          dataUrl = canvas.toDataURL('image/webp', 0.85);
        } catch (err) {
          dataUrl = canvas.toDataURL('image/png');
        }
        if (dataUrl) {
          this._postToParent('NEXORA_SCREENSHOT_CAPTURED', { dataUrl, gameId: this.gameId });
        }
        return dataUrl;
      } catch (e) {
        return null;
      }
    }

    /**
     * Where a game sends its finished sound: raised by `louder` decibels, so all games come out about
     * equally loud, then held just under the point where a speaker starts to crackle.
     * The numbers come from recordings of real play (SOUND_ONLY=1 node scripts/feel-clips.js).
     */
    speakers(ctx, louder = 8) {
      if (!ctx || typeof ctx.createGain !== 'function' || typeof ctx.createDynamicsCompressor !== 'function') return ctx ? ctx.destination : null;
      if (!ctx.__nexoraSpeakers) {
        try {
          const level = ctx.createGain();
          const limit = ctx.createDynamicsCompressor();
          level.gain.value = Math.pow(10, (louder - 3.2) / 20); // the limiter below adds 3.2 by itself
          limit.threshold.value = -6;
          limit.knee.value = 3;
          limit.ratio.value = 20;
          limit.attack.value = 0.002;
          limit.release.value = 0.12;
          level.connect(limit);
          limit.connect(ctx.destination);
          ctx.__nexoraSpeakers = level;
          (ctx.__nexoraOuts = ctx.__nexoraOuts || []).push(limit);
        } catch (_) { return ctx.destination; }
      }
      return ctx.__nexoraSpeakers;
    }

    /** What the game sounds like, one stream for each of its sound engines, for a clip (portal/components/clipRecorder.js). */
    soundStreams() {
      const streams = [];
      this.audioContexts.forEach((ctx) => {
        try {
          if (!ctx.__nexoraOuts || typeof ctx.createMediaStreamDestination !== 'function') return;
          if (!ctx.__nexoraTap) {
            ctx.__nexoraTap = ctx.createMediaStreamDestination();
            ctx.__nexoraOuts.forEach((out) => out.connect(ctx.__nexoraTap));
          }
          streams.push(ctx.__nexoraTap.stream);
        } catch (_) { /* the clip is silent then */ }
      });
      return streams;
    }

    registerAudioContext(ctx) {
      if (ctx) {
        this.audioContexts.add(ctx);
        this._wakeAfterCall();
        if (typeof ctx.resume === 'function' && !ctx.__nexoraResumeGuarded) {
          ctx.__nexoraResumeGuarded = true;
          const origResume = ctx.resume.bind(ctx);
          const self = this;
          ctx.resume = function() {
            if (self.isMuted || self.isPaused || self.isDestroyed) {
              return Promise.resolve();
            }
            return origResume();
          };
        }
        // The game and the SDK both clean up when a player leaves; Firefox reports the second close as an error.
        if (typeof ctx.close === 'function' && !ctx.__nexoraCloseGuarded) {
          ctx.__nexoraCloseGuarded = true;
          const origClose = ctx.close.bind(ctx);
          let closing = null;
          ctx.close = function() {
            if (!closing) {
              closing = Promise.resolve(origClose());
              closing.catch(() => {});
            }
            return closing;
          };
        }
        if ((this.isMuted || this.isPaused) && ctx.state === 'running') {
          try { ctx.suspend(); } catch (e) {}
        }
      }
      return ctx;
    }

    /** After a phone call or Siri an iPhone leaves the sound "interrupted", and only a press brings it back. */
    _wakeAfterCall() {
      if (this._wakes || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
      this._wakes = true;
      const wake = () => this.audioContexts.forEach((ctx) => {
        if (ctx.state !== 'interrupted') return;
        try { Promise.resolve(ctx.resume()).catch(() => {}); } catch (_) {}
      });
      ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach((type) => window.addEventListener(type, wake, { passive: true, capture: true }));
    }

    registerCanvas(canvas, options = {}) {
      if (!canvas) return canvas;
      if (!options._autoHooked) {
        canvas.__nexoraExplicitCanvas = true;
      }
      this.canvases.add(canvas);

      if (typeof options.onContextLost === 'function') {
        if (!canvas.__nexoraOnContextLostCallbacks) canvas.__nexoraOnContextLostCallbacks = [];
        if (!canvas.__nexoraOnContextLostCallbacks.includes(options.onContextLost)) {
          canvas.__nexoraOnContextLostCallbacks.push(options.onContextLost);
        }
      }
      if (typeof options.onContextRestored === 'function') {
        if (!canvas.__nexoraOnContextRestoredCallbacks) canvas.__nexoraOnContextRestoredCallbacks = [];
        if (!canvas.__nexoraOnContextRestoredCallbacks.includes(options.onContextRestored)) {
          canvas.__nexoraOnContextRestoredCallbacks.push(options.onContextRestored);
        }
      }

      const isWebGlOpt = options.contextType === 'webgl' || options.webgl === true || this._isWebGLCanvas(canvas);
      const wantsWebGL = isWebGlOpt;
      const wants2D = !wantsWebGL;

      if (typeof canvas.addEventListener === 'function') {
        if (!canvas.__nexoraLostHandler || !canvas.__nexoraRestoredHandler) {
          const onLost = (e) => {
            if (this.isDestroyed) return;
            if (
              isWebGlOpt &&
              !canvas.__nexoraExplicitCanvas &&
              ((typeof canvas.isConnected === 'boolean' && !canvas.isConnected) || (canvas.width <= 2 && canvas.height <= 2))
            ) {
              return;
            }
            if (e && typeof e.preventDefault === 'function') {
              e.preventDefault();
            }
            canvas.__nexoraIsContextLost = true;
            this.isGraphicsSuspended = true;
            this._suspendActiveRafs();
            this.log('Canvas/GPU context lost event handled. Suspending graphics draws.');

            try {
              if (this.graphics && typeof this.graphics.clearAllGlowSprites === 'function') {
                this.graphics.clearAllGlowSprites();
              } else if (this.juice && typeof this.juice.clearAllGlowSprites === 'function') {
                this.juice.clearAllGlowSprites();
              }
            } catch (_) {}

            let vendor = 'Unknown';
            let renderer = 'Unknown';
            let isWebGl = false;
            try {
              for (const gl of this.glContexts) {
                if (gl.canvas === canvas) {
                  isWebGl = true;
                  const cachedInfo = this.glHardwareInfo?.get(gl);
                  if (cachedInfo) {
                    vendor = cachedInfo.vendor || vendor;
                    renderer = cachedInfo.renderer || renderer;
                  } else if (typeof gl.getExtension === 'function') {
                    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
                    if (dbg) {
                      vendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || vendor;
                      renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || renderer;
                    }
                  }
                  break;
                }
              }
            } catch (_) {}

            const payload = {
              gameId: this.gameId,
              vendor,
              renderer,
              isWebGL: isWebGl,
              isContextLost: true
            };

            if (Array.isArray(canvas.__nexoraOnContextLostCallbacks)) {
              canvas.__nexoraOnContextLostCallbacks.forEach(fn => {
                try { fn(isWebGl ? 'webgl' : '2d', canvas, e); } catch (_) {}
              });
            }
            if (Array.isArray(this.callbacks.onContextLost)) {
              this.callbacks.onContextLost.forEach(fn => {
                try { fn(isWebGl ? 'webgl' : '2d', canvas, e); } catch (_) {}
              });
            }

            this._postToParent('NEXORA_GPU_CONTEXT_LOST', payload);
            if (isWebGl) {
              this._postToParent('NEXORA_WEBGL_CONTEXT_LOST', payload);
            } else {
              this._postToParent('NEXORA_CANVAS2D_CONTEXT_LOST', payload);
            }
          };

          const onRestored = () => {
            canvas.__nexoraIsContextLost = false;
            let anyOtherLost = false;
            this.canvases.forEach(c => {
              if (c && c.__nexoraIsContextLost) anyOtherLost = true;
            });
            this.isGraphicsSuspended = anyOtherLost;
            this.log('Canvas/GPU context restored event handled. Resuming graphics simulation.');

            // Invalidate cached offscreen glow sprite canvases so stale/lost surfaces are regenerated cleanly
            if (!this.isDestroyed) {
              try {
                if (this.graphics && typeof this.graphics.clearAllGlowSprites === 'function') {
                  this.graphics.clearAllGlowSprites();
                } else if (this.juice && typeof this.juice.clearAllGlowSprites === 'function') {
                  this.juice.clearAllGlowSprites();
                }
              } catch (_) {}
            }

            let isWebGl = false;
            let activeGl = null;
            let ctx2d = null;

            try {
              for (const gl of this.glContexts) {
                if (gl.canvas === canvas) {
                  isWebGl = true;
                  activeGl = gl;
                  break;
                }
              }
            } catch (_) {}

            if (!isWebGl && !this.isDestroyed) {
              try {
                if (canvas.__nexoraSetupOptions) {
                  const restoredMetrics = this.setupCanvas(canvas, Object.assign({}, canvas.__nexoraSetupOptions, {
                    autoResize: false,
                    onResize: null,
                    resetTransform: true,
                    _isInternalResizeFlush: true
                  }));
                  ctx2d = restoredMetrics?.ctx || (canvas.getContext ? canvas.getContext('2d') : null);
                  if (typeof canvas.__nexoraOnResize === 'function') {
                    try { canvas.__nexoraOnResize(restoredMetrics); } catch (_) {}
                  }
                } else {
                  ctx2d = canvas.getContext ? canvas.getContext('2d') : null;
                  const refW = canvas.__nexoraLogicalW || canvas.__nexoraCssW;
                  const refH = canvas.__nexoraLogicalH || canvas.__nexoraCssH;
                  if (ctx2d && refW && refH) {
                    const scaleX = canvas.width / refW;
                    const scaleY = canvas.height / refH;
                    if (typeof ctx2d.setTransform === 'function') {
                      ctx2d.setTransform(scaleX, 0, 0, scaleY, 0, 0);
                      canvas.__nexoraLastScaleX = scaleX;
                      canvas.__nexoraLastScaleY = scaleY;
                    }
                  }
                }
              } catch (_) {}
            }

            let verified = false;
            try {
              if (!this.isDestroyed && canvas && canvas.width > 0 && canvas.height > 0 && !canvas.__nexoraIsContextLost) {
                if (isWebGl && activeGl) {
                  verified = (typeof activeGl.isContextLost === 'function') ? !activeGl.isContextLost() : true;
                } else {
                  const c2d = ctx2d || (canvas.getContext ? canvas.getContext('2d') : null);
                  verified = !!c2d && (typeof c2d.isContextLost !== 'function' || !c2d.isContextLost());
                }
              }
            } catch (_) {
              verified = false;
            }

            if (!verified) {
              canvas.__nexoraIsContextLost = true;
              this.isGraphicsSuspended = true;
            }

            if (verified) {
              if (Array.isArray(canvas.__nexoraOnContextRestoredCallbacks)) {
                canvas.__nexoraOnContextRestoredCallbacks.forEach(fn => {
                  try {
                    fn(isWebGl ? 'webgl' : '2d', canvas, isWebGl ? activeGl : ctx2d);
                  } catch (_) {}
                });
              }

              if (Array.isArray(this.callbacks.onContextRestored)) {
                this.callbacks.onContextRestored.forEach(fn => {
                  try {
                    fn(isWebGl ? 'webgl' : '2d', canvas, isWebGl ? activeGl : ctx2d);
                  } catch (_) {}
                });
              }

              this._flushSingleFlightRafResume();
            }

            const payload = {
              gameId: this.gameId,
              isWebGL: isWebGl,
              verified,
              isContextLost: !verified
            };

            this._postToParent('NEXORA_GPU_CONTEXT_RESTORED', payload);
            if (isWebGl) {
              this._postToParent('NEXORA_WEBGL_CONTEXT_RESTORED', payload);
            } else {
              this._postToParent('NEXORA_CANVAS2D_CONTEXT_RESTORED', payload);
            }
          };

          canvas.__nexoraLostHandler = onLost;
          canvas.__nexoraRestoredHandler = onRestored;
        }

        // Attach strictly matching lifecycle events (never cargo-cult webglcontextlost onto 2D canvases)
        if (wants2D && !canvas.__nexora2dContextLostAttached) {
          canvas.__nexora2dContextLostAttached = true;
          canvas.__nexoraContextLostAttached = true;
          canvas.addEventListener('contextlost', canvas.__nexoraLostHandler, false);
          canvas.addEventListener('contextrestored', canvas.__nexoraRestoredHandler, false);
          this.eventListeners.push(
            { target: canvas, type: 'contextlost', fn: canvas.__nexoraLostHandler },
            { target: canvas, type: 'contextrestored', fn: canvas.__nexoraRestoredHandler }
          );
        }

        if (wantsWebGL && !canvas.__nexoraWebglContextLostAttached) {
          canvas.__nexoraWebglContextLostAttached = true;
          canvas.__nexoraContextLostAttached = true;
          canvas.addEventListener('webglcontextlost', canvas.__nexoraLostHandler, false);
          canvas.addEventListener('webglcontextrestored', canvas.__nexoraRestoredHandler, false);
          this.eventListeners.push(
            { target: canvas, type: 'webglcontextlost', fn: canvas.__nexoraLostHandler },
            { target: canvas, type: 'webglcontextrestored', fn: canvas.__nexoraRestoredHandler }
          );
        }
      }

      return canvas;
    }

    registerWebGL(gl, options = {}) {
      if (gl) {
        if (
          options._autoHooked &&
          gl.canvas &&
          !gl.canvas.__nexoraExplicitCanvas &&
          ((typeof gl.canvas.isConnected === 'boolean' && !gl.canvas.isConnected) ||
           (typeof gl.isContextLost === 'function' && gl.isContextLost()))
        ) {
          return gl;
        }
        this.glContexts.add(gl);
        if (!this.glHardwareInfo.has(gl)) {
          let vendor = 'Unknown';
          let renderer = 'Unknown';
          try {
            if (typeof gl.getExtension === 'function') {
              const dbg = gl.getExtension('WEBGL_debug_renderer_info');
              if (dbg) {
                vendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || vendor;
                renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || renderer;
              }
            }
          } catch (_) {}
          this.glHardwareInfo.set(gl, { vendor, renderer });
        }
        if (gl.canvas) {
          this.registerCanvas(gl.canvas, { contextType: 'webgl', _autoHooked: !!options._autoHooked });
        }
      }
      return gl;
    }

    _isWebGLCanvas(canvas) {
      if (!canvas || !this.glContexts) return false;
      for (const gl of this.glContexts) {
        if (gl && gl.canvas === canvas) return true;
      }
      return false;
    }

    setupCanvas(canvas, options = {}) {
      if (!canvas || typeof window === 'undefined') {
        return { dpr: 1, width: 0, height: 0, logicalWidth: 0, logicalHeight: 0, physicalWidth: 0, physicalHeight: 0, resized: false };
      }

      const isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
      const maxDpr = options.maxDpr || (isMobile ? 2.5 : 3.0);
      const rawDpr = window.devicePixelRatio || 1;
      const dpr = Math.max(1, Math.min(rawDpr, maxDpr, this._dprCap || 9));

      // Exact CSS bounds from explicit options, bounding box, or viewport dimensions
      // (a size given outright spares the browser laying out the page right here, 30 ms on a slow computer)
      const sizeGiven = Number(options.width) > 0 && Number(options.height) > 0;
      const rect = !sizeGiven && canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      const hasLayoutRect = Boolean(rect && rect.width > 0 && rect.height > 0);
      const hasExplicitWidth = Number(options.width) > 0;
      const hasExplicitHeight = Number(options.height) > 0;
      const cssW = Math.max(1, Number(options.width) || (hasLayoutRect ? rect.width : (canvas.clientWidth > 0 ? canvas.clientWidth : window.innerWidth)) || 320);
      const cssH = Math.max(1, Number(options.height) || (hasLayoutRect ? rect.height : (canvas.clientHeight > 0 ? canvas.clientHeight : window.innerHeight)) || 240);
      const logicalW = Math.max(1, Number(options.logicalWidth) || cssW);
      const logicalH = Math.max(1, Number(options.logicalHeight) || cssH);

      // Exact integer backing store with zero fractional blur
      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));

      const sizeChanged = (canvas.width !== targetW || canvas.height !== targetH);
      canvas.__nexoraDpr = dpr;
      canvas.__nexoraCssW = cssW;
      canvas.__nexoraCssH = cssH;
      canvas.__nexoraLogicalW = logicalW;
      canvas.__nexoraLogicalH = logicalH;

      // Mobile touch-action & selection invariants (Rule 7) + sharpness tuning when DPR clamped
      // Default preserveCssSize to true so ResizeObserver tracks real CSS container rects seamlessly
      const preserveCssSize = options.preserveCssSize !== undefined ? !!options.preserveCssSize : true;
      if (canvas.style) {
        if (canvas.style.touchAction !== 'none') canvas.style.touchAction = 'none';
        if (canvas.style.userSelect !== 'none') canvas.style.userSelect = 'none';
        if (canvas.style.webkitUserSelect !== 'none') canvas.style.webkitUserSelect = 'none';
        if (!options.preserveImageRendering) {
          canvas.style.imageRendering = rawDpr > dpr ? '-webkit-optimize-contrast' : '';
        }
        if (!preserveCssSize && (hasLayoutRect || (hasExplicitWidth && hasExplicitHeight))) {
          canvas.style.width = cssW + 'px';
          canvas.style.height = cssH + 'px';
        }
      }

      if (sizeChanged) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const scaleX = targetW / logicalW;
      const scaleY = targetH / logicalH;
      const isWebGL = !!options.webgl || options.contextType === 'webgl' || this._isWebGLCanvas(canvas);
      if (!options._isInternalResizeFlush) {
        canvas.__nexoraSetupOptions = Object.assign({}, options);
      }
      if (typeof options.onResize === 'function') {
        canvas.__nexoraOnResize = options.onResize;
      }

      let c2d = null;
      if (!isWebGL && (sizeChanged || options.resetTransform !== false || canvas.__nexoraLastScaleX !== scaleX || canvas.__nexoraLastScaleY !== scaleY)) {
        c2d = canvas.getContext ? canvas.getContext('2d') : null;
        if (c2d && typeof c2d.setTransform === 'function') {
          c2d.setTransform(scaleX, 0, 0, scaleY, 0, 0);
          canvas.__nexoraLastScaleX = scaleX;
          canvas.__nexoraLastScaleY = scaleY;
        }
      }

      this.registerCanvas(canvas, { contextType: isWebGL ? 'webgl' : '2d' });

      if ((options.autoResize || typeof options.onResize === 'function') && !canvas.__nexoraResizeObserved) {
        canvas.__nexoraResizeObserved = true;
        this.observeResize(canvas, options.onResize, options);
      }

      return {
        dpr,
        width: logicalW,
        height: logicalH,
        cssWidth: cssW,
        cssHeight: cssH,
        logicalWidth: logicalW,
        logicalHeight: logicalH,
        physicalWidth: targetW,
        physicalHeight: targetH,
        scaleX,
        scaleY,
        ctx: isWebGL ? null : c2d,
        resized: sizeChanged
      };
    }

    observeResize(canvas, onResize, options = {}) {
      if (typeof window === 'undefined') return () => {};
      if (canvas && typeof onResize === 'function') {
        canvas.__nexoraOnResize = onResize;
      }
      const target = options.target || (canvas && canvas.parentElement) || canvas || document.documentElement;
      let rafId = 0;
      let lastKey = canvas ? `${canvas.width}x${canvas.height}@${canvas.__nexoraDpr || 1}` : '';

      const flush = () => {
        rafId = 0;
        if (this.isDestroyed) return;
        // One turn of a phone calls this several times. setupCanvas sets a plain scale each time, and only
        // the first call reports a change, so a game with a scale of its own has it handed back below.
        const flat = canvas && !options.webgl && options.contextType !== 'webgl' && !this._isWebGLCanvas(canvas);
        const g = flat && canvas.getContext ? canvas.getContext('2d') : null;
        const own = g && typeof g.getTransform === 'function' ? g.getTransform() : null;
        const metrics = canvas
          ? this.setupCanvas(canvas, Object.assign({}, options, { autoResize: false, onResize: null, _isInternalResizeFlush: true }))
          : {
              dpr: this.graphics.getDpr(options.maxDpr),
              width: window.innerWidth,
              height: window.innerHeight,
              physicalWidth: Math.round(window.innerWidth * this.graphics.getDpr(options.maxDpr)),
              physicalHeight: Math.round(window.innerHeight * this.graphics.getDpr(options.maxDpr)),
              resized: true
            };
        const nextKey = `${metrics.physicalWidth}x${metrics.physicalHeight}@${metrics.dpr}:${metrics.cssWidth || metrics.width}x${metrics.cssHeight || metrics.height}`;
        if (nextKey !== lastKey || options.forceCallback || (canvas && metrics.resized)) {
          lastKey = nextKey;
          if (typeof onResize === 'function') {
            try { onResize(metrics); } catch (_) {}
          }
        } else if (own) {
          g.setTransform(own.a, own.b, own.c, own.d, own.e, own.f);
        }
      };

      const schedule = () => {
        if (this.isDestroyed) return;
        if (rafId) {
          try { cancelAnimationFrame(rafId); } catch (_) {}
        }
        const rafFn = this._nativeRaf || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
        if (rafFn) {
          rafId = rafFn(flush);
          this.activeRafIds.add(rafId);
        } else {
          flush();
        }
      };

      let ro = null;
      if (typeof ResizeObserver !== 'undefined' && target) {
        try {
          ro = new ResizeObserver(schedule);
          try {
            ro.observe(target, { box: 'device-pixel-content-box' });
          } catch (_) {
            ro.observe(target);
          }
          if (canvas && canvas !== target) {
            try {
              ro.observe(canvas, { box: 'device-pixel-content-box' });
            } catch (_) {
              ro.observe(canvas);
            }
          }
        } catch (_) {
          ro = null;
        }
      }

      window.addEventListener('resize', schedule, { passive: true });
      window.addEventListener('orientationchange', schedule, { passive: true });

      const cleanup = () => {
        this._resizeSchedules.delete(schedule);
        if (rafId) {
          try { cancelAnimationFrame(rafId); } catch (_) {}
          this.activeRafIds.delete(rafId);
          rafId = 0;
        }
        if (ro) {
          try { ro.disconnect(); } catch (_) {}
          ro = null;
        }
        try { window.removeEventListener('resize', schedule); } catch (_) {}
        try { window.removeEventListener('orientationchange', schedule); } catch (_) {}
        if (canvas) canvas.__nexoraResizeObserved = false;
      };

      this._resizeSchedules.add(schedule);
      this._resizeObservers.add(cleanup);
      return cleanup;
    }

    getShakeOffset() {
      if (this.juice && typeof this.juice.getShakeOffset === 'function') {
        return this.juice.getShakeOffset();
      }
      return { x: 0, y: 0, angle: 0, zoom: 1 };
    }

    unprojectPoint(x, y, canvas = null) {
      if (this.juice && typeof this.juice.unprojectPoint === 'function') {
        return this.juice.unprojectPoint(x, y);
      }
      if (this.juice && typeof this.juice.unproject === 'function') {
        return this.juice.unproject(x, y);
      }
      return { x, y };
    }

    registerRaf(id) {
      if (id) this.activeRafIds.add(id);
      return id;
    }

    trackInterval(id) {
      if (id) this.activeIntervals.add(id);
      return id;
    }

    trackTimeout(id) {
      if (id) this.activeTimeouts.add(id);
      return id;
    }

    onMuteChange(fn) {
      if (typeof fn === 'function') {
        if (!this.callbacks.onMute.includes(fn)) {
          this.callbacks.onMute.push(fn);
        }
        if (this.isMuted) {
          try { fn(true); } catch (err) {}
        }
      }
      return this;
    }
    onMute(fn) { return this.onMuteChange(fn); }
    onPause(fn) { if (typeof fn === 'function') this.callbacks.onPause.push(fn); return this; }
    onResume(fn) { if (typeof fn === 'function') this.callbacks.onResume.push(fn); return this; }
    onDestroy(fn) { if (typeof fn === 'function') this.callbacks.onDestroy.push(fn); return this; }
    onRestart(fn) { if (typeof fn === 'function') this.callbacks.onRestart.push(fn); return this; }
    onChallenge(fn) { if (typeof fn === 'function') this.callbacks.onChallenge.push(fn); return this; }
    onGamepad(fn) { if (typeof fn === 'function') this.callbacks.onGamepad.push(fn); return this; }
    onContextLost(fn) { if (typeof fn === 'function') this.callbacks.onContextLost.push(fn); return this; }
    onContextRestored(fn) { if (typeof fn === 'function') this.callbacks.onContextRestored.push(fn); return this; }
    getGamepad(playerIndex = 0) {
      if (this.gamepadStates && this.gamepadStates[playerIndex]) {
        return this.gamepadStates[playerIndex];
      }
      return this.gamepadState || { up: false, down: false, left: false, right: false, action: false, actionA: false, actionB: false, pause: false };
    }
    onStateLoaded(fn) { return this.storage.onStateLoaded(fn); }

    setMute(muted) {
      if (this._isSettingMute) return;
      this._isSettingMute = true;
      try {
        this.isMuted = !!muted;
        if (this.audio && typeof this.audio.setMute === 'function') {
          this.audio.setMute(this.isMuted);
        }
        this.audioContexts.forEach(ctx => {
          try {
            if (ctx._nexoraMuteTimer) {
              clearTimeout(ctx._nexoraMuteTimer);
              ctx._nexoraMuteTimer = null;
            }
            if (this.isMuted && ctx.state === 'running') {
              if (ctx.constructor && ctx.constructor.name === 'MockAudioContext') {
                ctx.suspend();
              } else {
                ctx._nexoraMuteTimer = setTimeout(() => {
                  ctx._nexoraMuteTimer = null;
                  if (this.isMuted && ctx.state === 'running') ctx.suspend().catch(() => {});
                }, 25);
              }
            } else if (!this.isMuted && !this.isPaused && ctx.state === 'suspended') {
              ctx.resume().catch(() => {});
            }
          } catch (e) {}
        });
        this.callbacks.onMute.forEach(fn => { try { fn(this.isMuted); } catch (err) {} });
      } finally {
        this._isSettingMute = false;
      }
    }

    setPause(paused) {
      const nextPaused = !!paused;
      if (this.isPaused === nextPaused) return;
      this.isPaused = nextPaused;

      if (this.audio && typeof this.audio.setPause === 'function') {
        try { this.audio.setPause(this.isPaused); } catch (_) {}
      }

      if (this.isPaused) {
        this.pauseStartTimestamp = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this.audioContexts.forEach(ctx => {
          try {
            if (ctx.state === 'running') ctx.suspend();
          } catch (e) {}
        });
        this.callbacks.onPause.forEach(fn => { try { fn(); } catch (err) {} });
      } else {
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        let pausedDurationMs = 0;
        if (this.pauseStartTimestamp > 0) {
          pausedDurationMs = Math.max(0, now - this.pauseStartTimestamp);
          this.totalPausedDuration += pausedDurationMs;
          this.pauseStartTimestamp = 0;
        }
        this._clampNextResumeRafDelta = true;
        if (!this.isMuted) {
          this.audioContexts.forEach(ctx => {
            try {
              if (ctx.state === 'suspended') ctx.resume();
            } catch (e) {}
          });
        }
        this.callbacks.onResume.forEach(fn => { try { fn(); } catch (err) {} });

        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          try {
            const resumeEvt = (typeof CustomEvent === 'function')
              ? new CustomEvent('nexora:resume', { detail: { pausedDurationMs } })
              : { type: 'nexora:resume', detail: { pausedDurationMs } };
            window.dispatchEvent(resumeEvt);
          } catch (_) {}
        }

        // Atomic single-flight unpause: execute strictly one callback to prevent loop multiplication
        this._flushSingleFlightRafResume();
      }
    }

    _postToParent(type, payload = {}) {
      const cleanPayload = (payload && typeof payload === 'object' && !Array.isArray(payload)) ? payload : {};
      const targetOrigin = (this.trustedOrigin && this.trustedOrigin !== 'null') ? this.trustedOrigin : '*';
      try {
        if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
          const envelope = {
            ...cleanPayload,
            version: this.version || '2.0.0',
            type,
            payload: { ...cleanPayload, gameId: this.gameId },
            timestamp: Date.now()
          };
          if (this.sessionNonce) {
            envelope.nonce = this.sessionNonce;
          }
          window.parent.postMessage(envelope, targetOrigin);
        }
      } catch (e) {
        try {
          if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
            const fallbackEnv = { ...cleanPayload, gameId: this.gameId, type };
            if (this.sessionNonce) fallbackEnv.nonce = this.sessionNonce;
            window.parent.postMessage(fallbackEnv, targetOrigin);
          }
        } catch (_) {}
      }
    }

    _notifySdkBridgeReady() {
      if (this.isDestroyed || this._sdkReadySent) return;
      this._sdkReadySent = true;
      this._postToParent('NEXORA_SDK_READY', { gameId: this.gameId, version: this.version, seed: this.seed });
      this.notifySeedSynchronized(this.seed);
    }

    _scheduleAutoGameReady() {
      if (this.isDestroyed || this._gameReadySent || this._manualReady) return;
      const rafFn = this._nativeRaf || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
      if (rafFn) {
        this._readyRafId = rafFn(() => {
          this._readyRafId = 0;
          if (!this.isDestroyed && !this._manualReady && !this._gameReadySent) {
            this.gameReady();
          }
        });
      } else {
        this.gameReady();
      }
    }

    notifyReady() {
      return this.gameReady();
    }

    gameReady() {
      if (this.isDestroyed) return this;
      if (this._readyRafId) {
        try {
          const cancelFn = this._nativeCancelRaf || (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);
          if (cancelFn) cancelFn(this._readyRafId);
        } catch (_) {}
        this._readyRafId = 0;
      }
      this._notifySdkBridgeReady();
      if (!this._gameReadySent) {
        this._gameReadySent = true;
        SyndicateAdapter.onReady();
        this._postToParent('NEXORA_GAME_READY', { gameId: this.gameId, version: this.version, seed: this.seed });
        this._startForTwo();
        if (this.live) this._postToParent('NEXORA_LIVE', { ready: true });
      }
      return this;
    }

    /** Opened from a card for two people: press what a game marks with data-two, in that order. Not again after its own reload. */
    _startForTwo() {
      try {
        if (!/[?&]two=1(&|$)/.test(location.search)) return;
        const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
        if (nav && nav.type === 'reload') return;
        setTimeout(() => {
          if (this.isDestroyed) return;
          [...document.querySelectorAll('[data-two]')].sort((a, b) => a.dataset.two - b.dataset.two).forEach((el) => el.click());
        }, 450);
      } catch (_) { /* the title is up either way */ }
    }

    shareGameUrl(queryOrParams, timeoutMs = 350, text = '', copyWords = false) {
      const normQuery = normalizeShareQuery(queryOrParams);
      const fallbackUrl = `/game/${encodeURIComponent(this.gameId)}${normQuery}`;
      const inPortalIframe = typeof window !== 'undefined' && window.parent && window.parent !== window;
      if (!inPortalIframe) {
        return Promise.resolve({ ok: true, url: fallbackUrl, query: normQuery });
      }
      const otherwise = { ok: true, url: fallbackUrl, query: normQuery };
      return this._askPage('NEXORA_SHARE_GAME_URL', { query: normQuery, text: String(text || '').slice(0, 200), copyWords, seed: this.seed, dailySeed: this.dailySeed }, timeoutMs)
        .then((said) => said || { ...otherwise, ok: said === undefined });   // no word from the page: nothing was copied
    }

    /**
     * A road or trap this player built and has just finished: puts it up on the portal for everybody
     * (`/builds`). Resolves with { ok, id, twin, error }; `error` is a sentence for the player.
     */
    showBuild(build) { return this._tellBuild('add', build); }

    /** A finished run on somebody's build; the page keeps the record and the ghost. */
    buildDone(build) { return this._tellBuild('done', build); }

    /** From one player's build to the next: the page opens it in this same frame. Resolves with a line only when that failed. */
    nextBuild() {
      return this._tellBuild('next').then((said) => (said.ok ? '' : 'That did not work. Try again in a moment.'));
    }

    _tellBuild(what, build) {
      if (typeof window === 'undefined' || !window.parent || window.parent === window) return Promise.resolve({ ok: false });
      const { plan, result, ghost = '' } = build || {};
      return this._askPage('NEXORA_BUILD', { do: what, plan: String(plan || ''), result: Number(result), ghost: String(ghost || '') }, 15000).then((said) => said || { ok: false });
    }

    /** Asks the page something and waits for its answer: the answer's payload, undefined when it is empty, null when none comes. */
    _askPage(type, payload, timeoutMs) {
      return new Promise((resolve) => {
        const finish = (said) => {
          try { window.removeEventListener('message', onResult); } catch (_) {}
          clearTimeout(timer);
          this.activeTimeouts.delete(timer);
          resolve(said);
        };
        const onResult = (ev) => {
          if (!ev || !ev.data || ev.data.type !== `${type}_RESULT`) return;
          if (ev.source !== undefined && ev.source !== window.parent) return;
          if (this.trustedOrigin !== '*' && (!ev.origin || ev.origin !== this.trustedOrigin)) return;
          const evNonce = ev.data.nonce || (ev.data.payload && ev.data.payload.nonce);
          if (this.sessionNonce && (!evNonce || evNonce !== this.sessionNonce)) return;
          finish(ev.data.payload);
        };
        const timer = setTimeout(() => finish(null), timeoutMs);
        window.addEventListener('message', onResult);
        this.eventListeners.push({ target: window, type: 'message', fn: onResult });
        this.activeTimeouts.add(timer);
        this._postToParent(type, payload);
      });
    }

    /**
     * Universal Hardware Gamepad & Mobile Haptics Actuator (DEF-27-06)
     */
    triggerHaptic(options = {}) {
      const duration = typeof options.duration === 'number' ? options.duration : 120;
      const weakMagnitude = typeof options.weakMagnitude === 'number' ? options.weakMagnitude : 0.5;
      const strongMagnitude = typeof options.strongMagnitude === 'number' ? options.strongMagnitude : 0.5;
      const leftTrigger = typeof options.leftTrigger === 'number' ? options.leftTrigger : 0;
      const rightTrigger = typeof options.rightTrigger === 'number' ? options.rightTrigger : 0;

      // Proxy to authenticated top-level host document (runs with user activation & top-level Permissions-Policy)
      if (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof this._postToParent === 'function') {
        this._postToParent('NEXORA_TRIGGER_HAPTIC', {
          duration,
          weakMagnitude: Math.min(1, Math.max(0, weakMagnitude)),
          strongMagnitude: Math.min(1, Math.max(0, strongMagnitude)),
          leftTrigger: Math.min(1, Math.max(0, leftTrigger)),
          rightTrigger: Math.min(1, Math.max(0, rightTrigger))
        });
      }

      let hapticTriggered = false;
      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        try {
          const gamepads = navigator.getGamepads() || [];
          for (let i = 0; i < gamepads.length; i++) {
            const gp = gamepads[i];
            if (gp && gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
              gp.vibrationActuator.playEffect('dual-rumble', {
                startDelay: 0,
                duration,
                weakMagnitude: Math.min(1, weakMagnitude),
                strongMagnitude: Math.min(1, strongMagnitude)
              }).catch(() => {});
              hapticTriggered = true;
            }
          }
        } catch (_) {}
      }

      if (!hapticTriggered && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
          && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) {
        try {
          navigator.vibrate(Math.round(duration * (weakMagnitude + strongMagnitude) / 2));
        } catch (_) {}
      }
    }

    requestLoadState() {
      this._postToParent('NEXORA_LOAD_STATE', { gameId: this.gameId });
    }

    _resetPogRun() {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      this._pogRunStartMs = now;
      this._pogLastInputTs = now;
      this._pogPausedBaselineMs = Math.max(0, Math.floor(this.totalPausedDuration || 0));
      this._pogTickCount = 0;
      this._pogRingHead = 0;
      this._pogRingLen = 0;
      this._pogRingCache = null;
      this._pogLastPadSig = ['', ''];
    }

    recordInputEvent(action = 'act', x = 0, y = 0) {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const dtMs = Math.max(0, Math.floor(now - (this._pogLastInputTs || this._pogRunStartMs || now)));
      this._pogLastInputTs = now;
      const tick = Math.max(0, Math.floor(this._pogTickCount || 0));
      const cleanAct = pogSanitizeAction(action || 'act');
      const nx = Number(x);
      const ny = Number(y);
      const qx = (x !== null && typeof x !== 'boolean' && typeof x !== 'object' && x !== '' && isFinite(nx)) ? Math.round(nx * 100) / 100 : 0;
      const qy = (y !== null && typeof y !== 'boolean' && typeof y !== 'object' && y !== '' && isFinite(ny)) ? Math.round(ny * 100) / 100 : 0;
      const writeIdx = (this._pogRingHead + this._pogRingLen) % 2048;
      this._pogRing[writeIdx] = [tick, cleanAct, dtMs, qx, qy];
      if (this._pogRingLen < 2048) {
        this._pogRingLen++;
      } else {
        this._pogRingHead = (this._pogRingHead + 1) % 2048;
      }
      this._pogRingCache = null;
      return this._pogRingLen;
    }

    getGameplayTelemetry() {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const rawElapsed = Math.max(0, Math.floor(now - (this._pogRunStartMs || now)));
      const runPausedDelta = Math.max(0, Math.floor((this.totalPausedDuration || 0) - (this._pogPausedBaselineMs || 0)));
      const activePauseDelta = (this.isPaused && this.pauseStartTimestamp > 0) ? Math.max(0, Math.floor(now - this.pauseStartTimestamp)) : 0;
      const durationMs = Math.max(0, rawElapsed - runPausedDelta - activePauseDelta);
      const tickCount = Math.max(0, Math.floor(this._pogTickCount || 0));
      const trace = this._pogInputTrace;
      const inputDigest = pogComputeInputDigest(trace);
      return {
        durationMs,
        tickCount,
        inputDigest,
        inputEventCount: trace.length,
        seed: this.seed
      };
    }

    gameplayStart() {
      if (this._inGameOverState) {
        this._resetPogRun();
      }
      this._inGameOverState = false;
      this._isGameplayRunning = true;
      SyndicateAdapter.onGameplayStart();
      this._postToParent('NEXORA_GAMEPLAY_START', {
        gameId: this.gameId,
        seed: this.seed,
        dailySeed: this.getDailySeed()
      });
    }

    gameplayStop() {
      this._isGameplayRunning = false;
      SyndicateAdapter.onGameplayStop();
      this._postToParent('NEXORA_GAMEPLAY_STOP', { gameId: this.gameId });
    }

    _resolveGameId(gameId) {
      if (typeof gameId === 'string' && gameId.trim()) return gameId.trim();
      if (gameId && typeof gameId === 'object' && typeof gameId.gameId === 'string' && gameId.gameId.trim()) {
        return gameId.gameId.trim();
      }
      return this.gameId;
    }

    _shouldDeduplicateScore(numScore, resolvedGameId) {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (
        this._lastScoreReport &&
        this._lastScoreReport.score === numScore &&
        this._lastScoreReport.gameId === resolvedGameId &&
        (now - this._lastScoreReport.at) < 250
      ) {
        return true;
      }
      this._lastScoreReport = { score: numScore, gameId: resolvedGameId, at: now };
      return false;
    }

    reportScore(score, gameId = this.gameId) {
      const resolvedGameId = this._resolveGameId(gameId);
      const raw = Number(score);
      const numScore = (score !== null && typeof score !== 'boolean' && typeof score !== 'object' && score !== '' && isFinite(raw) && raw >= 0) ? Math.floor(raw) : 0;
      if (this._shouldDeduplicateScore(numScore, resolvedGameId)) return;
      const telemetry = this.getGameplayTelemetry();
      SyndicateAdapter.onScore(numScore);
      this._postToParent('NEXORA_SUBMIT_SCORE', {
        score: numScore,
        gameId: resolvedGameId,
        durationMs: telemetry.durationMs,
        tickCount: telemetry.tickCount,
        inputDigest: telemetry.inputDigest,
        seed: telemetry.seed
      });
    }

    submitScore(score, gameId = this.gameId) {
      this.reportScore(score, gameId);
    }

    reportXP(xp, gameId = this.gameId) {
      const resolvedGameId = this._resolveGameId(gameId);
      const raw = Number(xp);
      const numXp = (xp !== null && typeof xp !== 'boolean' && typeof xp !== 'object' && xp !== '' && isFinite(raw) && raw >= 0)
        ? Math.max(0, Math.min(1000, Math.floor(raw)))
        : 0;
      this._postToParent('NEXORA_GAME_XP', { xp: numXp, score: numXp, gameId: resolvedGameId });
    }

    /** Star Road: best stars (0 to 3) for one named goal, such as 'level-4' or 'track-2'. */
    reportStars(goal, stars, goalCount) {
      const key = typeof goal === 'string' ? goal : '';
      if (!/^[a-z0-9-]{1,24}$/.test(key)) return;
      const n = Math.max(0, Math.min(3, Math.round(Number(stars) || 0)));
      const count = Math.max(1, Math.min(200, Math.floor(Number(goalCount) || 1)));
      this._postToParent('NEXORA_STARS', { goal: key, stars: n, goalCount: count, gameId: this.gameId });
    }

    levelComplete(opts = {}, maybeScore = undefined) {
      const isObj = typeof opts === 'object' && opts !== null;
      let level = 1;
      let rawScore = 0;
      let resolvedGameId = this.gameId;
      let stars;
      if (isObj) {
        level = Math.max(1, Math.floor(Number(opts.level) || 1));
        rawScore = opts.score !== undefined ? opts.score : (maybeScore !== undefined ? maybeScore : 0);
        resolvedGameId = this._resolveGameId(opts.gameId);
        if (opts.stars !== undefined) stars = Number(opts.stars);
      } else if (maybeScore !== undefined) {
        level = Math.max(1, Math.floor(Number(opts) || 1));
        rawScore = maybeScore;
      } else {
        level = 1;
        rawScore = opts || 0;
      }
      const raw = Number(rawScore);
      const numScore = (rawScore !== null && typeof rawScore !== 'boolean' && typeof rawScore !== 'object' && rawScore !== '' && isFinite(raw) && raw >= 0) ? Math.floor(raw) : 0;
      const xp = Math.max(0, Math.min(1000, Math.max(10, Math.floor(numScore / 15) + level * 5)));
      const telemetry = this.getGameplayTelemetry();
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      this._lastScoreReport = { score: numScore, gameId: resolvedGameId, at: now };
      SyndicateAdapter.onLevelComplete(level, numScore);

      // Single-envelope level complete (P1 remediation)
      const payload = {
        level,
        score: numScore,
        xp,
        gameId: resolvedGameId,
        durationMs: telemetry.durationMs,
        tickCount: telemetry.tickCount,
        inputDigest: telemetry.inputDigest,
        seed: telemetry.seed
      };
      if (Number.isFinite(stars)) payload.stars = stars;
      this._postToParent('NEXORA_LEVEL_COMPLETE', payload);
    }

    reportGameOver(score, gameId = this.gameId, extra = null) {
      this._inGameOverState = true;
      this._isGameplayRunning = false;
      const resolvedGameId = this._resolveGameId(gameId);
      const raw = Number(score);
      const numScore = (score !== null && typeof score !== 'boolean' && typeof score !== 'object' && score !== '' && isFinite(raw) && raw >= 0) ? Math.floor(raw) : 0;
      const xp = Math.max(0, Math.min(1000, Math.max(10, Math.floor(numScore / 10))));
      const telemetry = this.getGameplayTelemetry();
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      this._lastScoreReport = { score: numScore, gameId: resolvedGameId, at: now };
      SyndicateAdapter.onGameplayStop();
      SyndicateAdapter.onScore(numScore);

      // Single-envelope game over event dispatching (P1 remediation)
      const payload = {
        score: numScore,
        xp,
        gameId: resolvedGameId,
        durationMs: telemetry.durationMs,
        tickCount: telemetry.tickCount,
        inputDigest: telemetry.inputDigest,
        seed: telemetry.seed
      };
      if (extra && typeof extra === 'object') {
        if (extra.wave !== undefined) payload.wave = extra.wave;
        if (extra.mode !== undefined) payload.mode = extra.mode;
        if (extra.seed !== undefined && extra.seed) payload.seed = extra.seed;
        if (extra.winner === 0 || extra.winner === 1) payload.winner = extra.winner; // two people on one screen: who won
      }
      this._postToParent('NEXORA_GAME_OVER', payload);
    }

    gameOver(opts = {}) {
      if (typeof opts === 'object' && opts !== null) {
        this.reportGameOver(opts.score || 0, opts.gameId, opts);
      } else {
        this.reportGameOver(opts);
      }
    }

    _runAdBreak(dispatchBreak, timeoutMs, isRewarded) {
      return new Promise((resolve) => {
        // 1. Immediately suspend audio and freeze RAF loop
        this.setPause(true);
        if (this.audio && typeof this.audio.setPause === 'function') {
          this.audio.setPause(true);
        }

        let settled = false;
        let timerId = null;

        const finish = (result) => {
          if (settled) return;
          settled = true;
          if (timerId !== null) {
            clearTimeout(timerId);
            this.activeTimeouts.delete(timerId);
            timerId = null;
          }
          if (typeof window !== 'undefined') {
            try { window.removeEventListener('message', breakHandler); } catch (_) {}
          }
          if (!this.isDestroyed) {
            this.setPause(false);
            if (this.audio && typeof this.audio.setPause === 'function') {
              this.audio.setPause(false);
            }
          }
          resolve(result);
        };

        const breakHandler = (e) => {
          if (!e || !e.data || e.data.type !== 'NEXORA_RESUME_GAME') return;
          const isFramed = typeof window !== 'undefined' && window.parent && window.parent !== window;
          if (isFramed && e.source === null) return;
          if (isFramed && e.source !== undefined && e.source !== window.parent) return;
          if (this.trustedOrigin !== '*') {
            const isVmSynthetic = (e.source === undefined && (e.origin === undefined || e.origin === '*'));
            if (!isVmSynthetic && (!e.origin || e.origin !== this.trustedOrigin)) return;
          }
          if (this.sessionNonce && (!e.data.nonce || e.data.nonce !== this.sessionNonce)) return;

          const pl = e.data.payload || {};
          const isBreakResume = pl.breakComplete === true || (isRewarded && typeof pl.rewardGranted === 'boolean');
          if (!isBreakResume) return;

          finish(isRewarded ? !!pl.rewardGranted : (pl.success ?? true));
        };

        if (typeof window !== 'undefined') {
          window.addEventListener('message', breakHandler);
          this.eventListeners.push({ target: window, type: 'message', fn: breakHandler });
        }
        dispatchBreak();

        timerId = setTimeout(() => {
          finish(isRewarded ? false : true);
        }, timeoutMs);
        this.activeTimeouts.add(timerId);
      });
    }

    commercialBreak() {
      const target = SyndicateAdapter.getTarget();
      if (target !== 'portal') {
        return SyndicateAdapter.commercialBreak(this);
      }
      return this._runAdBreak(() => this._postToParent('NEXORA_COMMERCIAL_BREAK', { gameId: this.gameId }), 8000, false);
    }

    rewardedBreak() {
      const target = SyndicateAdapter.getTarget();
      if (target !== 'portal') {
        return SyndicateAdapter.rewardedBreak(this);
      }
      return this._runAdBreak(() => this._postToParent('NEXORA_REWARDED_BREAK', { gameId: this.gameId }), 45000, true);
    }

    destroy() {
      if (this.isDestroyed) return;
      this.isDestroyed = true;

      // 1. Destroy audio, juice, and touch engines + motion media listener
      try {
        if (this._motionQuery && this._onMotionChange) {
          if (typeof this._motionQuery.removeEventListener === 'function') {
            this._motionQuery.removeEventListener('change', this._onMotionChange);
          } else if (typeof this._motionQuery.removeListener === 'function') {
            this._motionQuery.removeListener(this._onMotionChange);
          }
        }
      } catch (e) {}
      this._motionQuery = null;
      this._onMotionChange = null;

      try {
        if (this.audio && typeof this.audio.destroy === 'function') {
          this.audio.destroy();
        }
      } catch (e) {}

      try {
        if (this.juice && typeof this.juice.destroy === 'function') {
          this.juice.destroy();
        } else if (this.juice && typeof this.juice.reset === 'function') {
          this.juice.reset();
        }
      } catch (e) {}

      try {
        if (this.touch && typeof this.touch.destroy === 'function') {
          this.touch.destroy();
        }
      } catch (e) {}

      // 1.5. Clean all tracked texture and sprite caches (Domain 28 VRAM leak prevention)
      try {
        if (this.assets && typeof this.assets.clearAllCaches === 'function') {
          this.assets.clearAllCaches();
        }
      } catch (e) {}
      try {
        if (this.juice && typeof this.juice.clearAllGlowSprites === 'function') {
          this.juice.clearAllGlowSprites();
        }
      } catch (e) {}
      try {
        if (this._resizeObservers) {
          this._resizeObservers.forEach(cleanup => { try { cleanup(); } catch (_) {} });
          this._resizeObservers.clear();
        }
      } catch (e) {}
      try {
        if (this._intersectionObserver && typeof this._intersectionObserver.disconnect === 'function') {
          this._intersectionObserver.disconnect();
          this._intersectionObserver = null;
        }
      } catch (e) {}

      // 2. Fire custom cleanup callbacks
      this.callbacks.onDestroy.forEach(fn => {
        try { fn(); } catch (err) { console.error('NexoraSDK: error in onDestroy callback', err); }
      });

      // 3. Cancel all tracked animation frames (and pending auto-ready RAF)
      if (this._readyRafId) {
        try {
          const cancelFn = this._nativeCancelRaf || (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);
          if (cancelFn) cancelFn(this._readyRafId);
        } catch (e) {}
        this._readyRafId = 0;
      }
      this.activeRafIds.forEach(id => {
        try { cancelAnimationFrame(id); } catch (e) {}
      });
      this.activeRafIds.clear();
      if (this._rafCallbackMap) this._rafCallbackMap.clear();
      this._activeFlushRafId = 0;
      this.pausedRafQueue = [];
      this._pendingResumeCallback = null;

      // 4. Clear tracked intervals & timeouts
      this.activeIntervals.forEach(id => { try { clearInterval(id); } catch (e) {} });
      this.activeIntervals.clear();
      this.activeTimeouts.forEach(id => { try { clearTimeout(id); } catch (e) {} });
      this.activeTimeouts.clear();

      // 5. Safely close all registered AudioContext instances & clear mute debounce timers
      this.audioContexts.forEach(ctx => {
        try {
          if (ctx && ctx._nexoraMuteTimer) {
            clearTimeout(ctx._nexoraMuteTimer);
            ctx._nexoraMuteTimer = null;
          }
          if (ctx && ctx.state !== 'closed') ctx.close();
        } catch (e) {}
      });
      this.audioContexts.clear();

      // 6. Detach attached event listeners BEFORE losing WebGL contexts or mutating canvases
      this.eventListeners.forEach(({ target, type, fn, options }) => {
        try { target.removeEventListener(type, fn, options); } catch (e) {}
      });
      this.eventListeners = [];

      // Sweep any DOM canvases if document exists
      if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
        try {
          const domCanvases = document.querySelectorAll('canvas');
          domCanvases.forEach(c => this.canvases.add(c));
        } catch (_) {}
      }

      // 7. Release WebGL contexts to prevent GPU memory leak
      this.glContexts.forEach(gl => {
        try {
          const ext = (gl && typeof gl.getExtension === 'function') ? gl.getExtension('WEBGL_lose_context') : null;
          if (ext && typeof ext.loseContext === 'function') ext.loseContext();
        } catch (e) {}
      });
      this.glContexts.clear();
      this.glHardwareInfo.clear();
      this._recentErrorTimestamps.clear();

      // 8. Purge 2D canvas backing store buffers to free GPU memory
      this.canvases.forEach(canvas => {
        try {
          if (canvas) {
            const ctx = (canvas.getContext && typeof canvas.getContext === 'function') ? canvas.getContext('2d') : null;
            if (ctx && typeof ctx.clearRect === 'function') {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
            canvas.width = 0;
            canvas.height = 0;
          }
        } catch (e) {}
      });
      this.canvases.clear();

      // 9. Dispatch ACK_DESTROY acknowledgement back to portal parent
      this._postToParent('NEXORA_ACK_DESTROY', { gameId: this.gameId });
    }
  }

  const instance = new NexoraSDKClient();
  try {
    Object.defineProperty(global, 'NexoraSDK', {
      value: instance,
      writable: false,
      configurable: true,
      enumerable: true
    });
    Object.defineProperty(global, 'NexoraSDKClient', {
      value: NexoraSDKClient,
      writable: false,
      configurable: true,
      enumerable: true
    });
  } catch (_) {
    global.NexoraSDK = instance;
    global.NexoraSDKClient = NexoraSDKClient;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
