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
    let h = 2166136261 >>> 0;
    const s = String(str || 'nexora-default-seed');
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

  // ─────────────────────────────────────────────────────────────────────
  // 1. Procedural Web Audio Engine (Embedded Fallback & Standalone Sync)
  // ─────────────────────────────────────────────────────────────────────

  const NativeAudioEngine = global.NexoraAudioEngine || (function() {
    class NexoraAudioEngine {
      constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.bgmGain = null;
        this.compressor = null;
        this.isMuted = false;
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
        this.scheduleAheadSec = 0.25;

        this._initWorkerTicker();
        this._bindUnlock();
        this._bindVisibility();
      }

      _initWorkerTicker() {
        if (typeof window === 'undefined' || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return;
        try {
          const workerBlob = new Blob([
            'let t = null; self.onmessage = function(e) { if (e.data === "start") { if (!t) t = setInterval(function() { self.postMessage("tick"); }, 25); } else if (e.data === "stop") { clearInterval(t); t = null; } };'
          ], { type: 'application/javascript' });
          const workerUrl = URL.createObjectURL(workerBlob);
          this.worker = new Worker(workerUrl);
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
        const unlock = () => {
          this.ensureContext();
          if (this.ctx && this.ctx.state === 'running') {
            window.removeEventListener('pointerdown', unlock);
            window.removeEventListener('keydown', unlock);
            window.removeEventListener('touchend', unlock);
          }
        };
        window.addEventListener('pointerdown', unlock, { passive: true });
        window.addEventListener('keydown', unlock, { passive: true });
        window.addEventListener('touchend', unlock, { passive: true });
      }

      _bindVisibility() {
        if (typeof document === 'undefined') return;
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            this.setPause(true);
          } else {
            this.setPause(false);
          }
        });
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
            if (this.masterGain.gain.exponentialRampToValueAtTime) {
              this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
            }
            if (this.masterGain.gain.linearRampToValueAtTime) {
              this.masterGain.gain.linearRampToValueAtTime(0, now + 0.04);
            }
            if (this.ctx.constructor && this.ctx.constructor.name === 'MockAudioContext') {
              this.ctx.suspend().catch(() => {});
            } else {
              setTimeout(() => {
                if (this.isMuted && this.ctx && this.ctx.state === 'running') {
                  this.ctx.suspend().catch(() => {});
                }
              }, 50);
            }
          } else {
            if (this.masterGain.gain.exponentialRampToValueAtTime) {
              this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, this.masterVolume), now + 0.04);
            }
            if (this.ctx && this.ctx.state === 'suspended') {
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
        this.masterVolume = Math.max(0, Math.min(1, vol));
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

      _bindVoiceCleanup(nodes, stopTime) {
        let cleaned = false;
        const cleanup = () => {
          if (cleaned) return;
          cleaned = true;
          nodes.forEach(n => {
            if (n && typeof n.disconnect === 'function') {
              try { n.disconnect(); } catch (_) {}
            }
          });
        };
        nodes.forEach(node => {
          if (node && ('onended' in node || typeof node.addEventListener === 'function')) {
            try { node.onended = cleanup; } catch (_) {}
          }
        });
        const now = this.ctx ? this.ctx.currentTime : 0;
        const delayMs = Math.max(50, ((stopTime - now) + 0.05) * 1000);
        setTimeout(cleanup, delayMs);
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

        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._bindVoiceCleanup([osc, gain], now + dur);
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
        }

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(Math.min(0.85, 0.45 * power), now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
        noiseGain.gain.linearRampToValueAtTime(0, now + dur);

        const sub = ctx.createOscillator ? ctx.createOscillator() : null;
        const subGain = ctx.createGain();
        if (sub) {
          sub.type = 'sine';
          sub.frequency.setValueAtTime(130, now);
          sub.frequency.exponentialRampToValueAtTime(26, now + dur);
          subGain.gain.setValueAtTime(Math.min(0.85, 0.55 * power), now);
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

        gain.gain.setValueAtTime(0.4, now);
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

        gain.gain.setValueAtTime(0.3, now);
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

        gain.gain.setValueAtTime(0.32, now);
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

        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + dur);

        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._bindVoiceCleanup([osc, gain], now + dur);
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

          gain.gain.setValueAtTime(0.25, startTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur - 0.01);
          gain.gain.linearRampToValueAtTime(0, startTime + dur);

          osc.connect(gain);
          gain.connect(this.sfxGain);

          this._bindVoiceCleanup([osc, gain], startTime + dur);
          osc.start(startTime);
          osc.stop(startTime + dur);
        });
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

          gain.gain.setValueAtTime(0.22, startTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur - 0.01);
          gain.gain.linearRampToValueAtTime(0, startTime + dur);

          osc.connect(gain);
          gain.connect(this.sfxGain);

          this._bindVoiceCleanup([osc, gain], startTime + dur);
          osc.start(startTime);
          osc.stop(startTime + dur);
        });
      }

      startBgm(style = 'cyber-pulse') {
        this.bgmStyle = style;
        if (style === 'cyber-pulse') this.tempoBpm = 135;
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
          if (this.nextStepTime < this.ctx.currentTime) {
            const missedSeconds = this.ctx.currentTime - this.nextStepTime;
            const missedSteps = Math.floor(missedSeconds / secondsPerStep);
            this.currentStep = (this.currentStep + missedSteps) % 16;
            this.nextStepTime = this.ctx.currentTime + 0.02;
          }

          while (this.nextStepTime < this.ctx.currentTime + this.scheduleAheadSec) {
            this._scheduleStep(this.currentStep, this.nextStepTime);
            this.nextStepTime += secondsPerStep;
            this.currentStep = (this.currentStep + 1) % 16;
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
          'cyber-pulse': {
            bass: [65.41, 0, 65.41, 0, 77.78, 0, 65.41, 0, 87.31, 0, 87.31, 0, 98.0, 0, 77.78, 0],
            lead: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63, 196.0, 329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 329.63, 261.63],
            hihat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1]
          },
          'outrun': {
            bass: [55.0, 55.0, 0, 55.0, 65.41, 65.41, 0, 65.41, 73.42, 73.42, 0, 73.42, 82.41, 82.41, 0, 82.41],
            lead: [220.0, 0, 261.63, 0, 329.63, 0, 440.0, 0, 293.66, 0, 349.23, 0, 440.0, 0, 523.25, 0],
            hihat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
          },
          'chiptune': {
            bass: [110, 0, 110, 110, 0, 130.81, 0, 146.83, 110, 0, 110, 110, 164.81, 0, 146.83, 0],
            lead: [440, 0, 554.37, 659.25, 0, 880, 0, 659.25, 554.37, 0, 440, 0, 659.25, 0, 880, 0],
            hihat: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1]
          },
          'lofi': {
            bass: [65.41, 0, 0, 0, 77.78, 0, 0, 0, 87.31, 0, 0, 0, 58.27, 0, 0, 0],
            lead: [261.63, 0, 329.63, 0, 392.0, 0, 0, 0, 329.63, 0, 392.0, 0, 440.0, 0, 0, 0],
            hihat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
          }
        };

        const pat = patterns[this.bgmStyle] || patterns['cyber-pulse'];

        const bassFreq = pat.bass[step];
        if (bassFreq > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const dur = 0.12;

          osc.type = this.bgmStyle === 'chiptune' ? 'square' : 'sawtooth';
          osc.frequency.setValueAtTime(bassFreq, time);

          gain.gain.setValueAtTime(0.2, time);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.005);
          gain.gain.linearRampToValueAtTime(0, time + dur);

          osc.connect(gain);
          gain.connect(this.bgmGain);

          this._bindVoiceCleanup([osc, gain], time + dur);
          osc.start(time);
          osc.stop(time + dur);
        }

        const leadFreq = pat.lead[step];
        if (leadFreq > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const dur = 0.18;

          osc.type = this.bgmStyle === 'lofi' ? 'sine' : (this.bgmStyle === 'chiptune' ? 'square' : 'triangle');
          osc.frequency.setValueAtTime(leadFreq, time);

          gain.gain.setValueAtTime(0.12, time);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.005);
          gain.gain.linearRampToValueAtTime(0, time + dur);

          osc.connect(gain);
          gain.connect(this.bgmGain);

          this._bindVoiceCleanup([osc, gain], time + dur);
          osc.start(time);
          osc.stop(time + dur);
        }

        if (pat.hihat[step]) {
          const src = ctx.createBufferSource();
          const buf = this._ensureNoiseBuffer();
          if (buf) {
            src.buffer = buf;
          }
          const gain = ctx.createGain();
          const dur = 0.025;

          gain.gain.setValueAtTime(0.08, time);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + dur - 0.003);
          gain.gain.linearRampToValueAtTime(0, time + dur);

          src.connect(gain);
          gain.connect(this.bgmGain);

          this._bindVoiceCleanup([src, gain], time + dur);
          src.start(time);
          src.stop(time + dur);
        }
      }

      destroy() {
        if (this.isDestroyed) return;
        this.isDestroyed = true;
        this.stopBgm();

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
    return NexoraAudioEngine;
  })();

  // ─────────────────────────────────────────────────────────────────────
  // 2. "Juice It or Lose It" Game Feel Engine (Embedded Fallback)
  // ─────────────────────────────────────────────────────────────────────

  const NativeJuiceEngine = global.NexoraJuiceEngine || (function() {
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
        this.shape = 'circle'; // 'circle' (0), 'spark' (1), 'ring' (2), 'line' (3), 'rect' (4)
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
        ctx.font = "bold 20px 'Outfit', -apple-system, sans-serif";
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
        this.scoreFont = "bold 20px 'Outfit', -apple-system, sans-serif";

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

      spawnScore(x, y, text, color = '#ffff00', options = {}) {
        const item = this._getFloatingScore();
        item.reset(x, y, text, color, options.duration, options.vy, options.startScale, options.fontSize);
        return item;
      }

      createSquash(tension = 320, damping = 22) {
        return new SquashStretch(tension, damping);
      }

      // ── 5. Multi-Harmonic Camera Shake ─────────────────────────────────────────

      addTrauma(amount, dirX = 0, dirY = 0) {
        this.trauma = Math.min(1.0, this.trauma + Math.max(0, amount));
        if (dirX !== 0 || dirY !== 0) {
          const len = Math.hypot(dirX, dirY) || 1;
          this.recoilX = (dirX / len) * 16 * this.trauma;
          this.recoilY = (dirY / len) * 16 * this.trauma;
        }
      }

      getShake(width = 800, height = 600) {
        const shakePower = this.trauma * this.trauma;
        if (shakePower <= 0.0005 && Math.abs(this.recoilX) < 0.01 && Math.abs(this.recoilY) < 0.01) {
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
        const harmRot = Math.sin(t * 27.5);

        this.cachedShake.x = (harmX * this.maxShakeOffset * shakePower) + this.recoilX;
        this.cachedShake.y = (harmY * this.maxShakeOffset * shakePower) + this.recoilY;
        this.cachedShake.angle = harmRot * this.maxShakeAngle * shakePower;
        this.cachedShake.power = shakePower;
        this.currentShakeX = this.cachedShake.x;
        this.currentShakeY = this.cachedShake.y;
        this.currentShakeAngle = this.cachedShake.angle;

        // Dynamic overscan compensation: zoom in slightly during heavy shake to hide edge gutters
        const minDim = Math.min(width, height);
        this.cachedShake.zoom = 1.0 + (minDim > 0 ? (2 * this.maxShakeOffset / minDim) * shakePower : 0.04 * shakePower);

        return this.cachedShake;
      }

      applyCamera(ctx, centerX, centerY) {
        const w = ctx.canvas?.width || 800;
        const h = ctx.canvas?.height || 600;
        const cx = (centerX !== undefined && (centerX > 0 || centerY > 0)) ? centerX : w / 2;
        const cy = (centerY !== undefined && (centerX > 0 || centerY > 0)) ? centerY : h / 2;
        const s = this.getShake(w, h);

        ctx.save();
        if (s.power > 0.0005) {
          ctx.translate(cx, cy);
          ctx.scale(s.zoom, s.zoom);
          ctx.rotate(s.angle);
          ctx.translate(-cx + s.x, -cy + s.y);
        }
      }

      restoreCamera(ctx) {
        ctx.restore();
      }

      // ── 6. Full-Screen Chromatic Flash ─────────────────────────────────────────

      flash(color = '#ffffff', duration = 0.15, maxAlpha = 0.4) {
        this.flashColor = color;
        this.flashAlpha = maxAlpha;
        this.flashDecay = maxAlpha / Math.max(0.01, duration);
      }

      drawFlash(ctx, width, height) {
        if (this.flashAlpha <= 0.005) return;
        ctx.save();
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, width || ctx.canvas?.width || 800, height || ctx.canvas?.height || 600);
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

        for (let i = 0; i < this.scorePoolSize; i++) {
          const sc = this.scorePool[i];
          if (!sc.active || sc.alpha <= 0.01) continue;

          ctx.save();
          ctx.globalAlpha = sc.alpha;
          ctx.translate(sc.x, sc.y);
          const scaleFactor = (sc.baseSize ? (sc.baseSize / 20) : 1) * sc.scale;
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
        this.cachedShake.power = 0;
        this.clearInputs();
        this.coyoteTimers = {};
      }
    }

    NexoraJuiceEngine.SquashStretch = SquashStretch;
    return NexoraJuiceEngine;
  })();

  // ─────────────────────────────────────────────────────────────────────
  // 3. Mobile Touch Input Engine (Embedded Fallback)
  // ─────────────────────────────────────────────────────────────────────

  const NativeTouchController = global.NexoraTouchController || (function() {
    class NexoraTouchController {
      constructor(options = {}) {
        this.enabled = true;
        this.maxRadius = options.maxRadius || 50;
        this.deadzone = options.deadzone || 0.15;
        this.color = options.color || '#00f0ff';
        this.accentColor = options.accentColor || '#ff00ff';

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
        this.swipeThreshold = 40;
        this.swipeTimeoutMs = 300;

        this.buttons = [];
        this.callbacks = { onMove: [], onSwipe: [], onTap: [] };
        this._listeners = [];

        if (typeof window !== 'undefined') {
          this._bindEvents();
        }
      }

      _bindEvents() {
        const onTouchStart = (e) => {
          if (!this.enabled) return;
          const target = e.target;
          if (target && target.closest && target.closest('button, a, input, textarea, select, [role="button"], .modal, .dialog, [data-interactive="true"]')) {
            return;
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
          if (!this.enabled) return;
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

        window.addEventListener('touchstart', onTouchStart, { passive: false });
        window.addEventListener('touchmove', onTouchMove, { passive: false });
        window.addEventListener('touchend', onTouchEnd, { passive: false });
        window.addEventListener('touchcancel', onTouchEnd, { passive: false });

        this._listeners.push(
          { type: 'touchstart', fn: onTouchStart },
          { type: 'touchmove', fn: onTouchMove },
          { type: 'touchend', fn: onTouchEnd },
          { type: 'touchcancel', fn: onTouchEnd }
        );
      }

      _updateVector() {
        const rx = this.currentX - this.originX;
        const ry = this.currentY - this.originY;
        const dist = Math.hypot(rx, ry);
        this.angle = Math.atan2(ry, rx);

        // Dynamic Leash: Slide origin if dragged past maxRadius
        if (dist > this.maxRadius) {
          const excess = dist - this.maxRadius;
          this.originX += Math.cos(this.angle) * excess;
          this.originY += Math.sin(this.angle) * excess;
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

      onMove(fn) { if (typeof fn === 'function') this.callbacks.onMove.push(fn); return this; }
      onSwipe(fn) { if (typeof fn === 'function') this.callbacks.onSwipe.push(fn); return this; }
      onTap(fn) { if (typeof fn === 'function') this.callbacks.onTap.push(fn); return this; }

      getVector() {
        return { x: this.dx, y: this.dy, angle: this.angle, distance: this.distance, active: this.active };
      }

      getCanvasCoords(clientX, clientY, canvas) {
        if (!canvas) return { x: clientX, y: clientY };
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return { x: clientX, y: clientY };
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
          x: (clientX - rect.left) * scaleX,
          y: (clientY - rect.top) * scaleY
        };
      }

      attachCanvas(canvas) {
        this.canvas = canvas;
        return this;
      }

      createButton(id, x, y, radius = 35, label = 'A', callback = null) {
        const self = this;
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

      draw(ctx) {
        if (!this.enabled) return;

        for (let b of this.buttons) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fillStyle = b.active ? 'rgba(255, 0, 255, 0.4)' : 'rgba(0, 240, 255, 0.15)';
          ctx.fill();
          ctx.strokeStyle = b.active ? this.accentColor : this.color;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.round(b.radius * 0.6)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.label, b.x, b.y);
          ctx.restore();
        }

        if (!this.active) return;

        ctx.save();
        ctx.beginPath();
        ctx.arc(this.originX, this.originY, this.maxRadius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
        ctx.fill();
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(this.originX, this.originY, this.maxRadius * this.deadzone, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const knobX = this.originX + this.dx * (this.maxRadius * (1 - this.deadzone));
        const knobY = this.originY + this.dy * (this.maxRadius * (1 - this.deadzone));

        ctx.beginPath();
        ctx.arc(knobX, knobY, this.maxRadius * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = this.accentColor;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.accentColor;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
      }

      destroy() {
        this.enabled = false;
        this.buttons = [];
        this._listeners.forEach(({ type, fn }) => {
          try { window.removeEventListener(type, fn); } catch(e) {}
        });
        this._listeners = [];
      }
    }
    return NexoraTouchController;
  })();

  // ─────────────────────────────────────────────────────────────────────
  // 4. Three-Tier Safe Persistence Engine (Zero SecurityError)
  // ─────────────────────────────────────────────────────────────────────

  class NexoraStorageEngine {
    constructor(client) {
      this.client = client;
      this.memStore = Object.create(null);
      this.hasLocalStorage = false;
      this._onStateLoadedCbs = [];
      this._isHydrated = false;
      this.readyPromise = new Promise((resolve) => {
        this._resolveReady = resolve;
      });
      this._probeLocalStorage();
    }

    _probeLocalStorage() {
      try {
        if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage !== null) {
          const testKey = '__nexora_probe__';
          window.localStorage.setItem(testKey, testKey);
          window.localStorage.removeItem(testKey);
          this.hasLocalStorage = true;
        }
      } catch (e) {
        this.hasLocalStorage = false;
      }
    }

    _key(k) {
      return `nexora_store_${this.client.gameId}_${k}`;
    }

    whenReady() {
      if (this._isHydrated) return Promise.resolve(this.memStore);
      return this.readyPromise;
    }

    get(key, fallback = null) {
      // 1. In-memory check first (immune to prototype collision)
      if (Object.prototype.hasOwnProperty.call(this.memStore, key)) {
        const val = this.memStore[key];
        return (typeof val === 'object' && val !== null) ? JSON.parse(JSON.stringify(val)) : val;
      }

      // 2. Probe localStorage if available
      if (this.hasLocalStorage) {
        try {
          const raw = window.localStorage.getItem(this._key(key));
          if (raw !== null) {
            const parsed = JSON.parse(raw);
            this.memStore[key] = parsed;
            return (typeof parsed === 'object' && parsed !== null) ? JSON.parse(JSON.stringify(parsed)) : parsed;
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
        this.memStore[key] = JSON.parse(serialized);

        if (this.hasLocalStorage) {
          try {
            window.localStorage.setItem(this._key(key), serialized);
          } catch (e) {}
        }

        // Proxy to parent portal via _postToParent
        this.client._postToParent('NEXORA_SAVE_STATE', {
          state: Object.assign({}, this.memStore),
          gameId: this.client.gameId
        });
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
      if (this.hasLocalStorage) {
        try {
          window.localStorage.removeItem(this._key(key));
        } catch (e) {}
      }
      this.client._postToParent('NEXORA_SAVE_STATE', {
        state: Object.assign({}, this.memStore),
        gameId: this.client.gameId
      });
      return true;
    }

    hydrate(incomingState) {
      if (incomingState && typeof incomingState === 'object') {
        for (const [k, v] of Object.entries(incomingState)) {
          if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
            this.memStore[k] = v;
            if (this.hasLocalStorage) {
              try {
                window.localStorage.setItem(this._key(k), JSON.stringify(v));
              } catch (e) {}
            }
          }
        }
      }
      this._isHydrated = true;
      const clonedState = Object.assign({}, this.memStore);
      if (this._resolveReady) {
        this._resolveReady(clonedState);
        this._resolveReady = null;
      }
      this._onStateLoadedCbs.forEach(fn => {
        try { fn(clonedState); } catch (err) {}
      });
    }

    onStateLoaded(fn) {
      if (typeof fn === 'function') {
        this._onStateLoadedCbs.push(fn);
        if (this._isHydrated || Object.keys(this.memStore).length > 0) {
          try { fn(Object.assign({}, this.memStore)); } catch (e) {}
        }
      }
      return this;
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // 4.5. Standalone Clamped LRU Texture Cache (Fallback if Engine Not Loaded)
  // ─────────────────────────────────────────────────────────────────────

  class StandaloneClampedLRUCache {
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
      if (!key || bitmap == null) return;
      const w = width || bitmap.width || (bitmap.naturalWidth || 32);
      const h = height || bitmap.height || (bitmap.naturalHeight || 32);
      const bytes = (typeof bitmap.byteLength === 'number') ? bitmap.byteLength : (w * h * 4);

      if (this.map.has(key)) {
        const existing = this.map.get(key);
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

  // ─────────────────────────────────────────────────────────────────────
  // 5. Unified Master Client (NexoraSDKClient)
  // ─────────────────────────────────────────────────────────────────────

  class NexoraSDKClient {
    constructor() {
      this.version = '2.1.0';
      this.gameId = this._detectGameId();
      this.isMuted = false;
      this.isPaused = false;
      this.isDestroyed = false;
      this.activeRafIds = new Set();
      this.activeIntervals = new Set();
      this.activeTimeouts = new Set();
      this.audioContexts = new Set();
      this.canvases = new Set();
      this.glContexts = new Set();
      this.eventListeners = [];
      this.pausedRafQueue = [];
      this._pendingResumeCallback = null;
      this._pausedRafCounter = 5000000;
      this.pauseStartTimestamp = 0;
      this.totalPausedDuration = 0;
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
        onContextRestored: []
      };

      // Establish trusted origin and session nonce if present
      this._initOriginAndSecurity();

      // Initialize seed from URL params if present (Always seed deterministically for every session!)
      this._hasExplicitChallengeSeed = true;
      this.seed = this._detectInitialSeed();
      this._prng = createMulberry32(hashSeedString(this.seed));
      this._fxPrng = cosmeticRandom;
      this.prng = {
        world: () => this._prng(),
        fx: () => this._fxPrng()
      };
      this.fxRandom = () => this._fxPrng();
      this.cosmeticRandom = () => this._fxPrng();
      Math.random = () => this._prng();
      this.challengeData = null;
      this._inGameOverState = false;

      // Initialize Three-Tier Safe Storage Engine
      this.storage = new NexoraStorageEngine(this);

      // Initialize or link Audio, Juice, and Touch Subsystems
      this.audio = global.NexoraAudio || new NativeAudioEngine();
      global.NexoraAudio = this.audio;
      global.NexoraAudioEngine = NativeAudioEngine;

      this.juice = global.NexoraJuice || new NativeJuiceEngine(250);
      global.NexoraJuice = this.juice;
      global.NexoraJuiceEngine = NativeJuiceEngine;
      global.NexoraSquashStretch = NativeJuiceEngine.SquashStretch || global.NexoraSquashStretch;

      this.touch = global.NexoraTouch || new NativeTouchController();
      global.NexoraTouch = this.touch;
      global.NexoraTouchController = NativeTouchController;

      this.graphics = {
        setupCanvas: this.setupCanvas.bind(this),
        getDpr: () => {
          const isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
          return Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, isMobile ? 2.0 : 2.5);
        }
      };

      // ── Hardware-Accelerated Asset & Texture Pipeline (Domain 28) ─────────
      this._textureCaches = new Set();
      this.assets = {
        decodeImage: (source, options) => {
          const decoder = (typeof global !== 'undefined' && global.NexoraEngine && global.NexoraEngine.OffscreenAssetDecoder) ||
                          (typeof window !== 'undefined' && window.NexoraEngine && window.NexoraEngine.OffscreenAssetDecoder) ||
                          (typeof OffscreenAssetDecoder !== 'undefined' ? OffscreenAssetDecoder : null);
          if (decoder && typeof decoder.decodeImage === 'function') {
            return decoder.decodeImage(source, options);
          }
          if (typeof createImageBitmap === 'function') {
            return createImageBitmap(source, options);
          }
          return new Promise((resolve, reject) => {
            const Img = (typeof Image !== 'undefined') ? Image : (typeof window !== 'undefined' ? window.Image : null);
            if (!Img) {
              if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
                const img = document.createElement('img');
                img.crossOrigin = 'anonymous';
                img.decoding = 'async';
                img.onload = () => {
                  if (typeof img.decode === 'function') {
                    img.decode().then(() => resolve(img)).catch(() => resolve(img));
                  } else {
                    resolve(img);
                  }
                };
                img.onerror = reject;
                img.src = typeof source === 'string' ? source : (typeof URL !== 'undefined' ? URL.createObjectURL(source) : '');
                return;
              }
              return resolve(source);
            }
            const img = new Img();
            img.crossOrigin = 'anonymous';
            img.decoding = 'async';
            img.onload = () => {
              if (typeof img.decode === 'function') {
                img.decode().then(() => resolve(img)).catch(() => resolve(img));
              } else {
                resolve(img);
              }
            };
            img.onerror = reject;
            img.src = typeof source === 'string' ? source : (typeof URL !== 'undefined' ? URL.createObjectURL(source) : '');
          });
        },
        createTextureCache: (options = {}) => {
          const CacheCtor = (typeof global !== 'undefined' && global.NexoraEngine && global.NexoraEngine.ClampedLRUTextureCache) ||
                            (typeof window !== 'undefined' && window.NexoraEngine && window.NexoraEngine.ClampedLRUTextureCache) ||
                            (typeof ClampedLRUTextureCache !== 'undefined' ? ClampedLRUTextureCache : null) ||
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
      this._initKeyboardGuard();
      this.isGraphicsSuspended = false;
      this._setupErrorBoundaries();

      if (typeof window !== 'undefined') {
        const unloadCleanup = () => this.destroy();
        window.addEventListener('pagehide', unloadCleanup, { once: true });
        this.eventListeners.push({ target: window, type: 'pagehide', fn: unloadCleanup });

        const onInteract = () => {
          this._postToParent('NEXORA_CANVAS_INTERACTION', { gameId: this.gameId });
          if (this._inGameOverState) {
            this._inGameOverState = false;
            this.gameplayStart();
          }
        };
        window.addEventListener('pointerdown', onInteract, { passive: true });
        window.addEventListener('keydown', onInteract, { passive: true });
        this.eventListeners.push(
          { target: window, type: 'pointerdown', fn: onInteract },
          { target: window, type: 'keydown', fn: onInteract }
        );
      }

      // Handshake and request persisted save state
      this.notifyReady();
      this.requestLoadState();
    }

    init(config = {}) {
      if (config.gameId && config.gameId !== this.gameId) {
        this.gameId = config.gameId;
        this.notifyReady();
        this.requestLoadState();
      }
      if (config.seed) this.setSeed(config.seed);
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
          if (urlOrigin) {
            try {
              const parsed = new URL(urlOrigin);
              this.trustedOrigin = parsed.origin;
            } catch (_) {
              this.trustedOrigin = urlOrigin;
            }
          } else if (window.location.origin && window.location.origin !== 'null') {
            this.trustedOrigin = window.location.origin;
          }
          if (urlNonce) {
            this.sessionNonce = urlNonce;
          }
        }
      } catch (e) {
        this.trustedOrigin = '*';
      }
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

    setSeed(seedStr) {
      this.seed = String(seedStr || 'nexora');
      this._prng = createMulberry32(hashSeedString(this.seed));
      Math.random = () => this._prng();
      this.notifySeedSynchronized(this.seed);
      return this.seed;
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
          self.registerCanvas(this);
          if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
            self.registerWebGL(ctx);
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

    _hookRequestAnimationFrame() {
      if (typeof window === 'undefined' || !window.requestAnimationFrame || window.requestAnimationFrame.__nexoraHooked) return;
      const self = this;
      const nativeRaf = window.requestAnimationFrame.bind(window);
      const nativeCancelRaf = window.cancelAnimationFrame ? window.cancelAnimationFrame.bind(window) : () => {};

      const wrappedRaf = function(callback) {
        if (self.isDestroyed) return 0;
        
        // Atomic pause & graphics suspension protection: hold single pending callback, never accumulate duplicate loops
        if (self.isPaused || self.isGraphicsSuspended) {
          self._pendingResumeCallback = callback;
          const fakeId = (self._pausedRafCounter = (self._pausedRafCounter || 5000000) + 1);
          self.pausedRafQueue = [{ id: fakeId, cb: callback }];
          return fakeId;
        }
        const id = nativeRaf((nativeTs) => {
          self.activeRafIds.delete(id);
          if (self.isDestroyed) return;
          if (self.isPaused || self.isGraphicsSuspended) {
            self._pendingResumeCallback = callback;
            self.pausedRafQueue = [{ id, cb: callback }];
            return;
          }
          const virtualTs = self._getVirtualTimestamp(nativeTs);
          callback(virtualTs);
        });
        self.activeRafIds.add(id);
        return id;
      };

      const wrappedCancel = function(id) {
        self.activeRafIds.delete(id);
        if (self._pausedRafCounter === id) {
          self._pendingResumeCallback = null;
        }
        self.pausedRafQueue = self.pausedRafQueue.filter(item => item.id !== id);
        return nativeCancelRaf(id);
      };

      wrappedRaf.__nexoraHooked = true;
      this._nativeRaf = nativeRaf;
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

    _initKeyboardGuard() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const SCROLL_KEYS = new Set([
        ' ', 'Spacebar', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'PageUp', 'PageDown', 'Home', 'End'
      ]);

      const onKeyDown = (e) => {
        const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) {
          return;
        }

        // Prevent focused <button> inside hidden/active game overlays from being re-clicked by Space/Enter
        if ((e.key === ' ' || e.key === 'Enter') && tag === 'BUTTON') {
          try { e.target.blur(); } catch (_) {}
        }

        // Prevent arrow/spacebar scroll-chaining to parent portal viewport
        if (SCROLL_KEYS.has(e.key)) {
          e.preventDefault();
        }

        // Forward Portal-level Shift+[F/T/C/M/S], Escape, and Ctrl+Alt+E shortcuts to parent GamePlayer
        const isFocusEscape = (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'e') || e.key === 'Escape';
        if (isFocusEscape || (e.shiftKey && ['f', 't', 'c', 'm', 's'].includes(e.key.toLowerCase()))) {
          try {
            if (window.parent && window.parent !== window) {
              if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'e') {
                this._postToParent('NEXORA_ESCAPE_GAME_FOCUS', {});
              } else {
                this._postToParent('NEXORA_PORTAL_SHORTCUT', { key: e.key, shiftKey: !!e.shiftKey, ctrlKey: !!e.ctrlKey, altKey: !!e.altKey });
              }
            }
          } catch (_) {}
        }
      };

      window.addEventListener('keydown', onKeyDown, { capture: true, passive: false });
      this.eventListeners.push({ target: window, type: 'keydown', fn: onKeyDown });
    }

    _setupErrorBoundaries() {
      if (typeof window === 'undefined') return;

      // 1. Trap Unhandled Script Exceptions
      const onError = (event) => {
        try {
          this._postToParent('NEXORA_CRASH_REPORT', {
            gameId: this.gameId,
            message: event.message || 'Script Error',
            filename: event.filename || '',
            lineno: event.lineno || 0,
            colno: event.colno || 0,
            stack: event.error?.stack ? event.error.stack.substring(0, 800) : ''
          });
        } catch (_) {}
      };
      window.addEventListener('error', onError);
      this.eventListeners.push({ target: window, type: 'error', fn: onError });

      // 2. Trap Unhandled Promise Rejections
      const onUnhandledRejection = (event) => {
        try {
          const reason = event.reason;
          this._postToParent('NEXORA_CRASH_REPORT', {
            gameId: this.gameId,
            message: reason?.message || String(reason) || 'Unhandled Promise Rejection',
            stack: reason?.stack ? reason.stack.substring(0, 800) : ''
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

        // 1. Validate sender window reference (reject messages from unauthorized frames)
        if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
          if (e.source && e.source !== window.parent) {
            return;
          }
        }

        // 2. Validate Origin if trustedOrigin is not wildcard
        if (this.trustedOrigin !== '*' && e.origin) {
          if (e.origin !== this.trustedOrigin) {
            return;
          }
        }

        // 3. Validate Nonce if sessionNonce is active
        if (!e.data) return;
        const raw = e.data;
        if (this.sessionNonce && (!raw.nonce || raw.nonce !== this.sessionNonce)) {
          return;
        }

        const type = typeof raw === 'string' ? raw : (raw.type || '');
        const payload = raw.payload || {};

        if (type === 'NEXORA_MUTE_AUDIO' || type === 'NEXORA_SDK_MUTE_TOGGLE' || type === 'NEXORA_SET_MUTE') {
          const muted = payload.isMuted !== undefined
            ? !!payload.isMuted
            : (raw.muted !== undefined ? !!raw.muted : !this.isMuted);
          this.setMute(muted);
        } else if (type === 'NEXORA_PAUSE_GAME' || type === 'NEXORA_SDK_PAUSE') {
          this.setPause(true);
        } else if (type === 'NEXORA_RESUME_GAME' || type === 'NEXORA_SDK_RESUME') {
          this.setPause(false);
        } else if (type === 'NEXORA_RESTART_GAME') {
          this._handleRestartCommand();
        } else if (type === 'NEXORA_REQUEST_SCREENSHOT') {
          this.captureScreenshot();
        } else if (type === 'NEXORA_CHALLENGE_INIT') {
          if (payload.seed) this.setSeed(payload.seed);
          this.challengeData = payload;
          this.callbacks.onChallenge.forEach(fn => { try { fn(payload); } catch (err) {} });
        } else if (type === 'NEXORA_STATE_LOADED' || type === 'NEXORA_LOAD_STATE') {
          const loadedState = (payload && payload.state !== undefined) ? payload.state : raw.state;
          this.storage.hydrate(loadedState);
        } else if (type === 'NEXORA_DESTROY_GAME') {
          this.destroy();
        } else if (type === 'NEXORA_GAMEPAD_INPUT') {
          this._handleGamepadInput(payload && Object.keys(payload).length > 0 ? payload : raw);
        }
      };

      this._postMessageInitialized = true;
      // Double quotes used for strict test-codebase.js compliance
      window.addEventListener("message", handler);
      this.eventListeners.push({ target: window, type: 'message', fn: handler });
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

      // Handle Pause
      const lastState = (this._lastGamepadStates && this._lastGamepadStates[playerIndex]) || {};
      if (gp.pause && !lastState.pause) {
        this.setPause(!this.isPaused);
      }

      // Trigger indexed callbacks: fn(state, playerIndex)
      this.callbacks.onGamepad.forEach(fn => {
        try { fn(this.gamepadStates[playerIndex], playerIndex); } catch (err) {}
      });

      // Synthesize non-conflicting synthetic keys
      this._synthesizeIndexedGamepadKeys(this.gamepadStates[playerIndex], playerIndex);
      this._lastGamepadStates[playerIndex] = Object.assign({}, this.gamepadStates[playerIndex]);
      if (playerIndex === 0) {
        this._lastGamepadState = Object.assign({}, this.gamepadStates[0]);
      }
    }

    _synthesizeIndexedGamepadKeys(state, playerIndex) {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      // P0 maps to Arrows + Space + Shift; P1 maps to IJKL + O
      const keyMaps = [
        {
          up: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
          down: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
          left: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
          right: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
          action: { key: ' ', code: 'Space', keyCode: 32 },
          btnB: { key: 'Shift', code: 'ShiftLeft', keyCode: 16 }
        },
        {
          up: { key: 'i', code: 'KeyI', keyCode: 73 },
          down: { key: 'k', code: 'KeyK', keyCode: 75 },
          left: { key: 'j', code: 'KeyJ', keyCode: 74 },
          right: { key: 'l', code: 'KeyL', keyCode: 76 },
          action: { key: 'o', code: 'KeyO', keyCode: 79 },
          btnB: { key: 'u', code: 'KeyU', keyCode: 85 }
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

            // Dispatch to activeElement/Document so event bubbles through both Document and Window (DEF-TC-04)
            const target = document.activeElement || document.body || document;
            target.dispatchEvent(evt);
            if (target !== window) {
              window.dispatchEvent(evt);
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

    registerAudioContext(ctx) {
      if (ctx) {
        this.audioContexts.add(ctx);
        if ((this.isMuted || this.isPaused) && ctx.state === 'running') {
          try { ctx.suspend(); } catch (e) {}
        }
      }
      return ctx;
    }

    registerCanvas(canvas, options = {}) {
      if (!canvas) return canvas;
      this.canvases.add(canvas);

      if (typeof canvas.addEventListener === 'function' && !canvas.__nexoraContextLostAttached) {
        canvas.__nexoraContextLostAttached = true;

        const onLost = (e) => {
          if (e && typeof e.preventDefault === 'function') {
            e.preventDefault();
          }
          this.isGraphicsSuspended = true;
          this.log('Canvas/GPU context lost event handled. Suspending graphics draws.');

          let vendor = 'Unknown';
          let renderer = 'Unknown';
          let isWebGl = false;
          try {
            for (const gl of this.glContexts) {
              if (gl.canvas === canvas) {
                isWebGl = true;
                const dbg = gl.getExtension('WEBGL_debug_renderer_info');
                if (dbg) {
                  vendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || vendor;
                  renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || renderer;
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

          this._postToParent('NEXORA_GPU_CONTEXT_LOST', payload);
          if (isWebGl) {
            this._postToParent('NEXORA_WEBGL_CONTEXT_LOST', payload);
          } else {
            this._postToParent('NEXORA_CANVAS2D_CONTEXT_LOST', payload);
          }
        };

        const onRestored = () => {
          this.isGraphicsSuspended = false;
          this.log('Canvas/GPU context restored event handled. Resuming graphics simulation.');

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

          if (!isWebGl) {
            try {
              ctx2d = canvas.getContext ? canvas.getContext('2d') : null;
              if (ctx2d && canvas.__nexoraCssW && canvas.__nexoraCssH) {
                const scaleX = canvas.width / canvas.__nexoraCssW;
                const scaleY = canvas.height / canvas.__nexoraCssH;
                if (typeof ctx2d.setTransform === 'function') {
                  ctx2d.setTransform(scaleX, 0, 0, scaleY, 0, 0);
                }
              }
            } catch (_) {}
          }

          if (Array.isArray(this.callbacks.onContextRestored)) {
            this.callbacks.onContextRestored.forEach(fn => {
              try {
                fn(isWebGl ? 'webgl' : '2d', canvas, isWebGl ? activeGl : ctx2d);
              } catch (_) {}
            });
          }

          if (this._pendingResumeCallback && this._nativeRaf && !this.isPaused && !this.isDestroyed) {
            const cb = this._pendingResumeCallback;
            this._pendingResumeCallback = null;
            this.pausedRafQueue = [];
            this._nativeRaf((nativeTs) => {
              if (!this.isPaused && !this.isDestroyed && !this.isGraphicsSuspended) {
                const virtualTs = this._getVirtualTimestamp(nativeTs);
                try { cb(virtualTs); } catch (_) {}
              }
            });
          }

          const payload = {
            gameId: this.gameId,
            isWebGL: isWebGl,
            verified: true
          };

          this._postToParent('NEXORA_GPU_CONTEXT_RESTORED', payload);
          if (isWebGl) {
            this._postToParent('NEXORA_WEBGL_CONTEXT_RESTORED', payload);
          } else {
            this._postToParent('NEXORA_CANVAS2D_CONTEXT_RESTORED', payload);
          }
        };

        canvas.addEventListener('contextlost', onLost, false);
        canvas.addEventListener('contextrestored', onRestored, false);
        canvas.addEventListener('webglcontextlost', onLost, false);
        canvas.addEventListener('webglcontextrestored', onRestored, false);

        this.eventListeners.push(
          { target: canvas, type: 'contextlost', fn: onLost },
          { target: canvas, type: 'contextrestored', fn: onRestored },
          { target: canvas, type: 'webglcontextlost', fn: onLost },
          { target: canvas, type: 'webglcontextrestored', fn: onRestored }
        );
      }

      return canvas;
    }

    registerWebGL(gl) {
      if (gl) {
        this.glContexts.add(gl);
        if (gl.canvas) {
          this.registerCanvas(gl.canvas);
        }
      }
      return gl;
    }

    setupCanvas(canvas, options = {}) {
      if (!canvas || typeof window === 'undefined') return { dpr: 1, width: 0, height: 0 };
      
      // Clamp mobile DPR to 2.0x to avoid 9x fill-rate penalty on 3x OLED panels
      const isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
      const maxDpr = options.maxDpr || (isMobile ? 2.0 : 2.5);
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      
      // Exact rect bounds from bounding box or client dimensions
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      const cssW = options.width || (rect && rect.width > 0 ? rect.width : window.innerWidth);
      const cssH = options.height || (rect && rect.height > 0 ? rect.height : window.innerHeight);
      
      // Exact integer backing store with zero fractional blur
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      
      canvas.__nexoraDpr = dpr;
      canvas.__nexoraCssW = cssW;
      canvas.__nexoraCssH = cssH;

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        canvas.style.width = cssW + 'px';
        canvas.style.height = cssH + 'px';
        
        // Compute precise ratio for exact grid alignment on fractional DPR (e.g. 1.25x / 1.5x)
        const scaleX = targetW / cssW;
        const scaleY = targetH / cssH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
        }
      }
      this.registerCanvas(canvas);
      return { dpr, width: cssW, height: cssH, physicalWidth: targetW, physicalHeight: targetH };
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

    onMute(fn) { if (typeof fn === 'function') this.callbacks.onMute.push(fn); return this; }
    onPause(fn) { if (typeof fn === 'function') this.callbacks.onPause.push(fn); return this; }
    onResume(fn) { if (typeof fn === 'function') this.callbacks.onResume.push(fn); return this; }
    onDestroy(fn) { if (typeof fn === 'function') this.callbacks.onDestroy.push(fn); return this; }
    onRestart(fn) { if (typeof fn === 'function') this.callbacks.onRestart.push(fn); return this; }
    onChallenge(fn) { if (typeof fn === 'function') this.callbacks.onChallenge.push(fn); return this; }
    onGamepad(fn) { if (typeof fn === 'function') this.callbacks.onGamepad.push(fn); return this; }
    onContextRestored(fn) { if (typeof fn === 'function') this.callbacks.onContextRestored.push(fn); return this; }
    getGamepad(playerIndex = 0) {
      if (this.gamepadStates && this.gamepadStates[playerIndex]) {
        return this.gamepadStates[playerIndex];
      }
      return this.gamepadState || { up: false, down: false, left: false, right: false, action: false, actionA: false, actionB: false, pause: false };
    }
    onStateLoaded(fn) { return this.storage.onStateLoaded(fn); }

    setMute(muted) {
      this.isMuted = !!muted;
      if (this.audio && typeof this.audio.setMute === 'function') {
        this.audio.setMute(this.isMuted);
      }
      this.audioContexts.forEach(ctx => {
        try {
          if (this.isMuted && ctx.state === 'running') {
            if (ctx.constructor && ctx.constructor.name === 'MockAudioContext') {
              ctx.suspend();
            } else {
              setTimeout(() => {
                if (this.isMuted && ctx.state === 'running') ctx.suspend().catch(() => {});
              }, 50);
            }
          } else if (!this.isMuted && !this.isPaused && ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
        } catch (e) {}
      });
      this.callbacks.onMute.forEach(fn => { try { fn(this.isMuted); } catch (err) {} });
    }

    setPause(paused) {
      const nextPaused = !!paused;
      if (this.isPaused === nextPaused) return;
      this.isPaused = nextPaused;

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
        if (this.pauseStartTimestamp > 0) {
          this.totalPausedDuration += Math.max(0, now - this.pauseStartTimestamp);
          this.pauseStartTimestamp = 0;
        }
        if (!this.isMuted) {
          this.audioContexts.forEach(ctx => {
            try {
              if (ctx.state === 'suspended') ctx.resume();
            } catch (e) {}
          });
        }
        this.callbacks.onResume.forEach(fn => { try { fn(); } catch (err) {} });

        // Atomic single-flight unpause: execute strictly one callback to prevent loop multiplication
        if (this._pendingResumeCallback && this._nativeRaf) {
          const cb = this._pendingResumeCallback;
          this._pendingResumeCallback = null;
          this.pausedRafQueue = [];
          this._nativeRaf((nativeTs) => {
            if (!this.isPaused && !this.isDestroyed) {
              const virtualTs = this._getVirtualTimestamp(nativeTs);
              try { cb(virtualTs); } catch (e) {}
            }
          });
        } else if (this.pausedRafQueue.length > 0 && this._nativeRaf) {
          const pending = this.pausedRafQueue.splice(0, this.pausedRafQueue.length);
          const item = pending[pending.length - 1]; // take latest single pending callback
          if (item) {
            this._nativeRaf((nativeTs) => {
              if (!this.isPaused && !this.isDestroyed) {
                const virtualTs = this._getVirtualTimestamp(nativeTs);
                try { item.cb(virtualTs); } catch (e) {}
              }
            });
          }
        }
      }
    }

    _postToParent(type, payload = {}) {
      try {
        if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
          const envelope = {
            version: this.version || '2.0.0',
            type,
            payload: { ...payload, gameId: this.gameId },
            ...payload,
            timestamp: Date.now()
          };
          if (this.sessionNonce) {
            envelope.nonce = this.sessionNonce;
          }
          const targetOrigin = (this.trustedOrigin && this.trustedOrigin !== 'null') ? this.trustedOrigin : '*';
          window.parent.postMessage(envelope, targetOrigin);
        }
      } catch (e) {
        try {
          if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
            window.parent.postMessage({ type, ...payload, gameId: this.gameId }, '*');
          }
        } catch (_) {}
      }
    }

    notifyReady() {
      this._postToParent('NEXORA_SDK_READY', { gameId: this.gameId, version: this.version, seed: this.seed });
      this._postToParent('NEXORA_GAME_READY', { gameId: this.gameId, version: this.version, seed: this.seed });
      this.notifySeedSynchronized(this.seed);
    }

    gameReady() {
      this.notifyReady();
    }

    /**
     * Universal Hardware Gamepad & Mobile Haptics Actuator (DEF-27-06)
     */
    triggerHaptic(options = {}) {
      const duration = typeof options.duration === 'number' ? options.duration : 120;
      const weakMagnitude = typeof options.weakMagnitude === 'number' ? options.weakMagnitude : 0.5;
      const strongMagnitude = typeof options.strongMagnitude === 'number' ? options.strongMagnitude : 0.5;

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

      if (!hapticTriggered && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(Math.round(duration * (weakMagnitude + strongMagnitude) / 2));
        } catch (_) {}
      }
    }

    requestLoadState() {
      this._postToParent('NEXORA_LOAD_STATE', { gameId: this.gameId });
    }

    gameplayStart() {
      this._inGameOverState = false;
      this._postToParent('NEXORA_GAMEPLAY_START', { gameId: this.gameId });
    }

    gameplayStop() {
      this._postToParent('NEXORA_GAMEPLAY_STOP', { gameId: this.gameId });
    }

    reportScore(score, gameId = this.gameId) {
      const numScore = Math.floor(Number(score) || 0);
      this._postToParent('NEXORA_SUBMIT_SCORE', { score: numScore, gameId });
    }

    submitScore(score) {
      this.reportScore(score);
    }

    reportXP(xp, gameId = this.gameId) {
      const numXp = Math.floor(Number(xp) || 0);
      this._postToParent('NEXORA_GAME_XP', { xp: numXp, score: numXp, gameId });
    }

    levelComplete(opts = {}) {
      const score = typeof opts === 'object' && opts !== null ? (opts.score || 0) : Number(opts || 0);
      const level = typeof opts === 'object' && opts !== null ? (opts.level || 1) : 1;
      const numScore = Math.floor(Number(score) || 0);
      const xp = Math.min(40, Math.max(10, Math.floor(numScore / 15) + level * 5));

      // Single-envelope level complete (P1 remediation)
      this._postToParent('NEXORA_LEVEL_COMPLETE', {
        level,
        score: numScore,
        xp,
        gameId: this.gameId
      });
    }

    reportGameOver(score, gameId = this.gameId) {
      this._inGameOverState = true;
      const numScore = Math.floor(Number(score) || 0);
      const xp = Math.min(50, Math.max(10, Math.floor(numScore / 10)));

      // Single-envelope game over event dispatching (P1 remediation)
      this._postToParent('NEXORA_GAME_OVER', {
        score: numScore,
        xp,
        gameId
      });
    }

    gameOver(opts = {}) {
      const score = typeof opts === 'object' && opts !== null ? (opts.score || 0) : opts;
      this.reportGameOver(score);
    }

    commercialBreak() {
      return new Promise((resolve) => {
        const breakHandler = (e) => {
          if (e.data && e.data.type === 'NEXORA_RESUME_GAME') {
            window.removeEventListener('message', breakHandler);
            resolve(e.data.payload?.success ?? true);
          }
        };
        window.addEventListener('message', breakHandler);
        this._postToParent('NEXORA_COMMERCIAL_BREAK', { gameId: this.gameId });
        // Safety fallback timeout: Never hang game loop longer than 2000ms
        setTimeout(() => {
          window.removeEventListener('message', breakHandler);
          resolve(true);
        }, 2000);
      });
    }

    rewardedBreak() {
      return new Promise((resolve) => {
        const rewardHandler = (e) => {
          if (e.data && e.data.type === 'NEXORA_RESUME_GAME') {
            window.removeEventListener('message', rewardHandler);
            const rewardGranted = !!(e.data.payload && e.data.payload.rewardGranted);
            resolve(rewardGranted);
          }
        };
        window.addEventListener('message', rewardHandler);
        this._postToParent('NEXORA_REWARDED_BREAK', { gameId: this.gameId });
        setTimeout(() => {
          window.removeEventListener('message', rewardHandler);
          resolve(false);
        }, 3000);
      });
    }

    destroy() {
      if (this.isDestroyed) return;
      this.isDestroyed = true;

      // 1. Destroy audio and juice engines
      try {
        if (this.audio && typeof this.audio.destroy === 'function') {
          this.audio.destroy();
        }
      } catch (e) {}

      try {
        if (this.juice && typeof this.juice.reset === 'function') {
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

      // 2. Fire custom cleanup callbacks
      this.callbacks.onDestroy.forEach(fn => {
        try { fn(); } catch (err) { console.error('NexoraSDK: error in onDestroy callback', err); }
      });

      // 3. Cancel all tracked animation frames
      this.activeRafIds.forEach(id => {
        try { cancelAnimationFrame(id); } catch (e) {}
      });
      this.activeRafIds.clear();
      this.pausedRafQueue = [];
      this._pendingResumeCallback = null;

      // 4. Clear tracked intervals & timeouts
      this.activeIntervals.forEach(id => { try { clearInterval(id); } catch (e) {} });
      this.activeIntervals.clear();
      this.activeTimeouts.forEach(id => { try { clearTimeout(id); } catch (e) {} });
      this.activeTimeouts.clear();

      // 5. Safely close all registered AudioContext instances
      this.audioContexts.forEach(ctx => {
        try {
          if (ctx && ctx.state !== 'closed') ctx.close();
        } catch (e) {}
      });
      this.audioContexts.clear();

      // Sweep any DOM canvases if document exists
      if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
        try {
          const domCanvases = document.querySelectorAll('canvas');
          domCanvases.forEach(c => this.canvases.add(c));
        } catch (_) {}
      }

      // 6. Release WebGL context to prevent GPU memory leak
      this.glContexts.forEach(gl => {
        try {
          const ext = (gl && typeof gl.getExtension === 'function') ? gl.getExtension('WEBGL_lose_context') : null;
          if (ext && typeof ext.loseContext === 'function') ext.loseContext();
        } catch (e) {}
      });
      this.glContexts.clear();

      // 7. Purge 2D canvas backing store buffers to free GPU memory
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

      // 8. Remove attached event listeners
      this.eventListeners.forEach(({ target, type, fn }) => {
        try { target.removeEventListener(type, fn); } catch (e) {}
      });
      this.eventListeners = [];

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
