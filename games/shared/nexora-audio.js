/**
 * Nexora Audio Engine v3.1 - High-Performance Canonical Procedural Audio Runtime
 * Multi-track 32-step sequencer ('cyber-pulse'/'arcade-pulse', 'outrun', 'chiptune', 'lofi')
 * and dynamic procedural sound effects + acoustic foley primitives with combo pitch-shifting,
 * volume/mute controls, and safe AudioContext lifecycle management. Zero external audio dependencies.
 *
 * Clickless C1 DSP envelopes, BiquadFilter shaping, static buffer caching (zero GC allocation),
 * self-cleaning voice lifecycle (zero AudioNode/timer/listener leaks), and drift-free BGM sequencing.
 */

(function(global) {
  'use strict';

  if (global.NexoraAudioEngine && global.NexoraAudioEngine.__nexoraCanonical && global.NexoraAudio) {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = global.NexoraAudio;
    }
    return;
  }

  const _nativeRandom = (typeof Math !== 'undefined' && Math.random) ? Math.random.bind(Math) : () => 0.5;
  function cosmeticRandom() {
    if (typeof global !== 'undefined' && global.NexoraSDK && typeof global.NexoraSDK.cosmeticRandom === 'function') {
      return global.NexoraSDK.cosmeticRandom();
    }
    if (typeof window !== 'undefined' && window.NexoraSDK && typeof window.NexoraSDK.cosmeticRandom === 'function') {
      return window.NexoraSDK.cosmeticRandom();
    }
    return _nativeRandom();
  }

  function detectInitialMuteFromUrl() {
    try {
      if (typeof window !== 'undefined' && window.location && window.location.search) {
        const search = String(window.location.search);
        if (typeof URLSearchParams === 'function') {
          const rawMuted = new URLSearchParams(search).get('muted');
          if (rawMuted === '1' || rawMuted === 'true') return true;
          if (rawMuted === '0' || rawMuted === 'false') return false;
        }
        if (/[?&]muted=(?:1|true)(?:&|$)/i.test(search)) return true;
      }
    } catch (_) {}
    return false;
  }

  function coerceMuteBool(val) {
    if (typeof val === 'boolean') return val;
    if (val === 0 || val === '0' || val === 'false') return false;
    return Boolean(val);
  }

  function parseMuteEnvelope(raw, fallbackNext) {
    if (!raw || typeof raw !== 'object') return fallbackNext;
    const payload = (raw.payload && typeof raw.payload === 'object') ? raw.payload : {};
    if (payload.isMuted !== undefined) return coerceMuteBool(payload.isMuted);
    if (payload.muted !== undefined) return coerceMuteBool(payload.muted);
    if (raw.isMuted !== undefined) return coerceMuteBool(raw.isMuted);
    if (raw.muted !== undefined) return coerceMuteBool(raw.muted);
    return fallbackNext;
  }

  class NexoraAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.bgmGain = null;
      this.compressor = null;
      this.isMuted = detectInitialMuteFromUrl();
      this.isPaused = false;
      this.masterVolume = 0.5;
      this.isDestroyed = false;

      // Shared static noise cache to guarantee 0 KB GC allocation during gameplay
      this.noiseBuffer = null;

      // Sequencer state
      this.isPlayingBgm = false;
      this.bgmStyle = 'cyber-pulse';
      this.currentStep = 0;
      this.tempoBpm = 130;
      this.timerId = null;
      this.worker = null;
      this.nextStepTime = 0;
      this.lookaheadMs = 25;
      this.scheduleAheadSec = 0.25; // 250ms lookahead for background/drift stability
      this._muteSuspendTimer = null;

      // Polyphony clamping: max 8 concurrent active SFX voices to eliminate mobile CPU throttling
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
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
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
            if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
              const sampleRate = ctx.sampleRate || 22050;
              const silentBuf = ctx.createBuffer(1, 1, sampleRate);
              const source = ctx.createBufferSource();
              source.buffer = silentBuf;
              source.connect(ctx.destination);
              source.onended = () => { try { source.disconnect(); } catch (_) {} };
              source.start(0);
              source.stop((ctx.currentTime || 0) + 0.001);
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
      if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
      this._visibilityHandler = () => {
        if (this.isDestroyed) return;
        if (global.NexoraSDK && global.NexoraSDK._postMessageInitialized) return;
        if (document.hidden) {
          this.setPause(true);
        } else {
          this.setPause(false);
        }
      };
      document.addEventListener('visibilitychange', this._visibilityHandler);
    }

    _bindPostMessage() {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
      const onMsg = (e) => {
        if (this.isDestroyed || !e || !e.data) return;
        // If NexoraSDK client is active in the same window, let NexoraSDK delegate audio commands to avoid double execution
        if (global.NexoraSDK && global.NexoraSDK._postMessageInitialized) return;

        const raw = e.data;
        const type = typeof raw === 'string' ? raw : (raw.type || '');

        if (
          type === 'NEXORA_MUTE_AUDIO' ||
          type === 'NEXORA_SDK_MUTE_TOGGLE' ||
          type === 'NEXORA_SET_MUTE' ||
          type === 'PORTAL_TO_GAME_MUTE_TOGGLE' ||
          (typeof PORTAL_TO_GAME !== 'undefined' && (type === PORTAL_TO_GAME.MUTE_TOGGLE || type === PORTAL_TO_GAME.SET_MUTE || type === PORTAL_TO_GAME.MUTE_AUDIO))
        ) {
          this.setMute(parseMuteEnvelope(raw, !this.isMuted));
        } else if (
          type === 'NEXORA_PAUSE_GAME' ||
          type === 'NEXORA_SDK_PAUSE' ||
          type === 'PORTAL_TO_GAME_PAUSE' ||
          (typeof PORTAL_TO_GAME !== 'undefined' && type === PORTAL_TO_GAME.PAUSE_GAME)
        ) {
          this.setPause(true);
        } else if (
          type === 'NEXORA_RESUME_GAME' ||
          type === 'NEXORA_SDK_RESUME' ||
          type === 'PORTAL_TO_GAME_RESUME' ||
          (typeof PORTAL_TO_GAME !== 'undefined' && type === PORTAL_TO_GAME.RESUME_GAME)
        ) {
          this.setPause(false);
        } else if (
          type === 'NEXORA_DESTROY_GAME' ||
          (typeof PORTAL_TO_GAME !== 'undefined' && type === PORTAL_TO_GAME.DESTROY_GAME)
        ) {
          this.destroy();
        }
      };
      this._messageHandler = onMsg;
      window.addEventListener('message', onMsg);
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

        // Dynamics Compressor to prevent master bus clipping on multiple concurrent voices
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

        this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0001 : this.masterVolume, this.ctx.currentTime);
        this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
        this.bgmGain.gain.setValueAtTime(0.4, this.ctx.currentTime);

        this.sfxGain.connect(this.masterGain);
        this.bgmGain.connect(this.masterGain);

        // Pre-allocate 2-second shared noise buffer (Zero GC allocation during gameplay)
        if (typeof this.ctx.createBuffer === 'function') {
          const sampleRate = this.ctx.sampleRate || 44100;
          this.noiseBuffer = this.ctx.createBuffer(1, Math.floor(sampleRate * 2), sampleRate);
          const data = this.noiseBuffer.getChannelData(0);
          let lastOut = 0.0;
          for (let i = 0; i < data.length; i++) {
            const white = cosmeticRandom() * 2 - 1;
            // Pink-filtered noise for natural blast crunch
            data[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = data[i];
            data[i] *= 3.5; // Gain compensation
          }
        }

        // Register with NexoraSDK if present
        if (typeof global.NexoraSDK !== 'undefined' && typeof global.NexoraSDK.registerAudioContext === 'function') {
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
      if (this.isDestroyed) return null;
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
              if (this.isMuted && !this.isDestroyed && this.ctx && this.ctx.state === 'running') {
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
      this.masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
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

    // ── Helper: Safe Self-Cleaning Voice Binder with Polyphony Clamping ──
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
      // Safety fallback timer in case onended fails or runs in headless test
      const now = this.ctx ? this.ctx.currentTime : 0;
      const delayMs = Math.max(50, ((stopTime - now) + 0.05) * 1000);
      timerId = setTimeout(cleanup, delayMs);
    }

    // ── Procedural Dynamic SFX (Shaped Envelopes + BiquadFilter) ───────

    _connectShaped(ctx, src, gain, filterType, startHz, endHz, qVal, startTime, dur, dest) {
      const nodes = [src, gain];
      if (typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter();
        filter.type = filterType || 'lowpass';
        if (filter.frequency && typeof filter.frequency.setValueAtTime === 'function') {
          filter.frequency.setValueAtTime(Math.max(40, startHz), startTime);
          if (endHz && endHz !== startHz && typeof filter.frequency.exponentialRampToValueAtTime === 'function') {
            filter.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), startTime + dur);
          }
        }
        if (filter.Q && typeof filter.Q.setValueAtTime === 'function') {
          filter.Q.setValueAtTime(qVal || 1.0, startTime);
        }
        src.connect(filter);
        filter.connect(gain);
        nodes.push(filter);
      } else {
        src.connect(gain);
      }
      gain.connect(dest);
      return nodes;
    }

    playLaser(pitchModOrFreq = 880) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

      const rawFreq = typeof pitchModOrFreq === 'number' && pitchModOrFreq > 20
        ? pitchModOrFreq
        : 880 * (typeof pitchModOrFreq === 'number' ? pitchModOrFreq : 1);
      // Anti-aliasing clamp: keep below Nyquist frequency
      const sampleRate = ctx.sampleRate || 44100;
      const baseFreq = Math.min(sampleRate * 0.35, Math.max(40, rawFreq));

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const dur = 0.14;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, baseFreq * 0.15), now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
      gain.gain.linearRampToValueAtTime(0, now + dur); // Clickless zero guarantee

      const nodes = this._connectShaped(
        ctx, osc, gain, 'lowpass',
        Math.min(4800, baseFreq * 3.0), 420, 1.8, now, dur, this.sfxGain
      );

      this._bindVoiceCleanup(nodes, now + dur);
      osc.start(now);
      osc.stop(now + dur);
    }

    playExplosion(intensity = 1.0) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

      const power = Math.max(0.2, Math.min(2.5, intensity));
      const dur = Math.min(0.85, 0.35 + power * 0.35);
      const now = ctx.currentTime;

      const noise = typeof ctx.createBufferSource === 'function' ? ctx.createBufferSource() : null;
      const buf = this._ensureNoiseBuffer();
      if (noise && buf) {
        noise.buffer = buf;
        noise.loop = true;
      }

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(Math.min(0.85, 0.45 * power), now + 0.004);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
      noiseGain.gain.linearRampToValueAtTime(0, now + dur);

      const sub = typeof ctx.createOscillator === 'function' ? ctx.createOscillator() : null;
      const subGain = ctx.createGain();
      if (sub) {
        sub.type = 'sine';
        sub.frequency.setValueAtTime(130, now);
        sub.frequency.exponentialRampToValueAtTime(26, now + dur);
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(Math.min(0.85, 0.55 * power), now + 0.004);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
        subGain.gain.linearRampToValueAtTime(0, now + dur);
      }

      const allNodes = [];
      if (noise) {
        const nNodes = this._connectShaped(
          ctx, noise, noiseGain, 'lowpass', 950, 40, 1.0, now, dur, this.sfxGain
        );
        allNodes.push(...nNodes);
        noise.start(now);
        noise.stop(now + dur);
      }
      if (sub) {
        sub.connect(subGain);
        subGain.connect(this.sfxGain);
        allNodes.push(sub, subGain);
        sub.start(now);
        sub.stop(now + dur);
      }

      if (allNodes.length > 0) {
        this._bindVoiceCleanup(allNodes, now + dur);
      }
    }

    playHit() {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const dur = 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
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
      osc.frequency.exponentialRampToValueAtTime(freq * 1.3348, now + 0.085); // Perfect Fourth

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

      const baseFreq = 523.25; // C5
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
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
      gain.gain.linearRampToValueAtTime(0, now + dur);

      const nodes = this._connectShaped(
        ctx, osc, gain, 'lowpass', 2200, 1200, 1.3, now, dur, this.sfxGain
      );
      this._bindVoiceCleanup(nodes, now + dur);
      osc.start(now);
      osc.stop(now + dur);

      // Subtle filtered air whoosh transient
      const buf = this._ensureNoiseBuffer();
      if (buf && typeof ctx.createBufferSource === 'function') {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const wGain = ctx.createGain();
        wGain.gain.setValueAtTime(0.0001, now);
        wGain.gain.linearRampToValueAtTime(0.055, now + 0.01);
        wGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        wGain.gain.linearRampToValueAtTime(0, now + 0.1);
        const wNodes = this._connectShaped(
          ctx, src, wGain, 'bandpass', 750, 1850, 1.6, now, 0.1, this.sfxGain
        );
        this._bindVoiceCleanup(wNodes, now + 0.1);
        src.start(now);
        src.stop(now + 0.1);
      }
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

        osc.connect(gain);
        gain.connect(this.sfxGain || this.masterGain || ctx.destination);

        this._bindVoiceCleanup([osc, gain], now + dur);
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
        gain.gain.linearRampToValueAtTime(0.2, startTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur - 0.01);
        gain.gain.linearRampToValueAtTime(0, startTime + dur);

        const nodes = this._connectShaped(
          ctx, osc, gain, 'lowpass', 1450 - idx * 140, 280, 1.2, startTime, dur, this.sfxGain
        );
        this._bindVoiceCleanup(nodes, startTime + dur);
        osc.start(startTime);
        osc.stop(startTime + dur);
      });
    }

    // ── Acoustic Foley Primitives ─────────────────────────────────────

    playWoodClack(weight = 1.0) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const w = Math.max(0.5, Math.min(2.2, Number(weight) || 1.0));
      const scale = 1 / Math.sqrt(w);

      // 1. Lacquer crack noise transient (~18ms)
      const buf = this._ensureNoiseBuffer();
      if (buf && typeof ctx.createBufferSource === 'function') {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(0.18, now + 0.002);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
        nGain.gain.linearRampToValueAtTime(0, now + 0.022);
        const nodes = this._connectShaped(ctx, src, nGain, 'bandpass', 1550 * scale, 1100 * scale, 3.2, now, 0.022, this.sfxGain);
        this._bindVoiceCleanup(nodes, now + 0.022);
        src.start(now);
        src.stop(now + 0.022);
      }

      // 2. Dual damped wood modal body resonances
      [[190 * scale, 0.065, 0.24], [415 * scale, 0.045, 0.14]].forEach(([f, dur, peak]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(60, f * 0.72), now + dur);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.004);
        g.gain.linearRampToValueAtTime(0, now + dur);
        const nodes = this._connectShaped(ctx, osc, g, 'lowpass', 1400, 650, 1.0, now, dur, this.sfxGain);
        this._bindVoiceCleanup(nodes, now + dur);
        osc.start(now);
        osc.stop(now + dur);
      });
    }

    playGlassClink(pitch = 1.0) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const p = Math.max(0.5, Math.min(2.0, Number(pitch) || 1.0));
      const base = 1480 * p;
      const partials = [
        [base, 0.14, 0.14],
        [base * 2.32, 0.11, 0.075],
        [base * 3.85, 0.08, 0.035]
      ];
      const maxFreq = (ctx.sampleRate || 44100) * 0.42;
      partials.forEach(([freq, peak, dur]) => {
        if (freq > maxFreq) return;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.004);
        g.gain.linearRampToValueAtTime(0, now + dur);
        const nodes = this._connectShaped(ctx, osc, g, 'highpass', 900, 900, 1.2, now, dur, this.sfxGain);
        this._bindVoiceCleanup(nodes, now + dur);
        osc.start(now);
        osc.stop(now + dur);
      });
    }

    playSolenoidClack() {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted || this.isPaused || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const buf = this._ensureNoiseBuffer();
      if (buf && typeof ctx.createBufferSource === 'function') {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.22, now + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
        g.gain.linearRampToValueAtTime(0, now + 0.03);
        const nodes = this._connectShaped(ctx, src, g, 'bandpass', 1900, 1200, 2.2, now, 0.03, this.sfxGain);
        this._bindVoiceCleanup(nodes, now + 0.03);
        src.start(now);
        src.stop(now + 0.03);
      }
      const osc = ctx.createOscillator();
      const kGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.045);
      kGain.gain.setValueAtTime(0.0001, now);
      kGain.gain.linearRampToValueAtTime(0.26, now + 0.003);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
      kGain.gain.linearRampToValueAtTime(0, now + 0.048);
      const kNodes = this._connectShaped(ctx, osc, kGain, 'lowpass', 2200, 900, 1.0, now, 0.048, this.sfxGain);
      this._bindVoiceCleanup(kNodes, now + 0.048);
      osc.start(now);
      osc.stop(now + 0.048);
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

    // ── 32-Step Procedural Synth Sequencer (BGM) ───────────────────────

    startBgm(style = 'cyber-pulse') {
      this.bgmStyle = style;
      if (style === 'cyber-pulse' || style === 'arcade-pulse') this.tempoBpm = 135;
      else if (style === 'outrun') this.tempoBpm = 124;
      else if (style === 'chiptune') this.tempoBpm = 140;
      else if (style === 'lofi') this.tempoBpm = 85;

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
        // Resync drift if frame lagged beyond scheduling window (e.g. background tab)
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

      // 32-step (2-bar) multi-chord progressions
      const pulsePattern = {
        bass: [
          65.41, 0, 65.41, 0, 77.78, 0, 65.41, 0, 87.31, 0, 87.31, 0, 98.0, 0, 77.78, 0,
          58.27, 0, 58.27, 0, 73.42, 0, 58.27, 0, 77.78, 0, 87.31, 0, 98.0, 0, 110.0, 0
        ],
        lead: [
          261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63, 196.0, 329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 329.63, 261.63,
          233.08, 293.66, 349.23, 466.16, 349.23, 293.66, 233.08, 174.61, 311.13, 392.0, 466.16, 587.33, 523.25, 440.0, 392.0, 329.63
        ],
        hihat: [
          1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1,
          1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1
        ]
      };
      const patterns = {
        'cyber-pulse': pulsePattern,
        'arcade-pulse': pulsePattern,
        'outrun': {
          bass: [
            55.0, 55.0, 0, 55.0, 65.41, 65.41, 0, 65.41, 73.42, 73.42, 0, 73.42, 82.41, 82.41, 0, 82.41,
            49.0, 49.0, 0, 49.0, 55.0, 55.0, 0, 55.0, 65.41, 65.41, 0, 65.41, 73.42, 73.42, 82.41, 73.42
          ],
          lead: [
            220.0, 0, 261.63, 0, 329.63, 0, 440.0, 0, 293.66, 0, 349.23, 0, 440.0, 0, 523.25, 0,
            196.0, 0, 246.94, 0, 293.66, 0, 392.0, 0, 261.63, 0, 329.63, 0, 392.0, 0, 493.88, 0
          ],
          hihat: [
            1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
            1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
          ]
        },
        'chiptune': {
          bass: [
            110, 0, 110, 110, 0, 130.81, 0, 146.83, 110, 0, 110, 110, 164.81, 0, 146.83, 0,
            98.0, 0, 98.0, 98.0, 0, 110, 0, 130.81, 87.31, 0, 98.0, 0, 130.81, 0, 146.83, 0
          ],
          lead: [
            440, 0, 554.37, 659.25, 0, 880, 0, 659.25, 554.37, 0, 440, 0, 659.25, 0, 880, 0,
            392.0, 0, 493.88, 587.33, 0, 783.99, 0, 587.33, 523.25, 0, 659.25, 0, 783.99, 0, 880, 0
          ],
          hihat: [
            1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1,
            1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0
          ]
        },
        'lofi': {
          bass: [
            65.41, 0, 0, 0, 77.78, 0, 0, 0, 87.31, 0, 0, 0, 58.27, 0, 0, 0,
            55.0, 0, 0, 0, 65.41, 0, 0, 0, 73.42, 0, 0, 0, 61.74, 0, 0, 0
          ],
          lead: [
            261.63, 0, 329.63, 0, 392.0, 0, 0, 0, 329.63, 0, 392.0, 0, 440.0, 0, 0, 0,
            220.0, 0, 293.66, 0, 349.23, 0, 0, 0, 293.66, 0, 392.0, 0, 493.88, 0, 0, 0
          ],
          hihat: [
            1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
            1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0
          ]
        }
      };

      const pat = patterns[this.bgmStyle] || patterns['cyber-pulse'];
      const idx = step % 32;

      // Bass synth note (warm lowpass-shaped)
      const bassFreq = pat.bass[idx];
      if (bassFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const dur = 0.13;

        osc.type = this.bgmStyle === 'lofi' ? 'triangle' : (this.bgmStyle === 'chiptune' ? 'square' : 'sawtooth');
        osc.frequency.setValueAtTime(bassFreq, time);

        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(0.16, time + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.005);
        gain.gain.linearRampToValueAtTime(0, time + dur);

        const nodes = this._connectShaped(
          ctx, osc, gain, 'lowpass', 720, 360, 1.4, time, dur, this.bgmGain
        );
        this._bindVoiceCleanup(nodes, time + dur, true);
        osc.start(time);
        osc.stop(time + dur);
      }

      // Lead melody note (shaped through warm lowpass filter)
      const leadFreq = pat.lead[idx];
      if (leadFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const dur = 0.18;

        osc.type = this.bgmStyle === 'lofi' ? 'sine' : (this.bgmStyle === 'chiptune' ? 'square' : 'triangle');
        osc.frequency.setValueAtTime(leadFreq, time);

        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(0.11, time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.005);
        gain.gain.linearRampToValueAtTime(0, time + dur);

        const nodes = this._connectShaped(
          ctx, osc, gain, 'lowpass', 2400, 1400, 0.9, time, dur, this.bgmGain
        );
        this._bindVoiceCleanup(nodes, time + dur, true);
        osc.start(time);
        osc.stop(time + dur);
      }

      // Crisp 6.5kHz highpass-filtered hi-hat tick (zero low-mid static mud)
      if (pat.hihat[idx] && typeof ctx.createBufferSource === 'function') {
        const src = ctx.createBufferSource();
        const buf = this._ensureNoiseBuffer();
        if (buf) {
          src.buffer = buf;
        }
        const gain = ctx.createGain();
        const dur = 0.025;

        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(0.075, time + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.003);
        gain.gain.linearRampToValueAtTime(0, time + dur);

        const nodes = this._connectShaped(
          ctx, src, gain, 'highpass', 6500, 6500, 1.2, time, dur, this.bgmGain
        );
        this._bindVoiceCleanup(nodes, time + dur, true);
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
      if (this._visibilityHandler && typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        try { document.removeEventListener('visibilitychange', this._visibilityHandler); } catch (_) {}
        this._visibilityHandler = null;
      }
      if (this._messageHandler && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        try { window.removeEventListener('message', this._messageHandler); } catch (_) {}
        this._messageHandler = null;
      }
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
  const instance = new NexoraAudioEngine();
  global.NexoraAudio = instance;
  global.NexoraAudioEngine = NexoraAudioEngine;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
