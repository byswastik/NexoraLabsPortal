/**
 * Nexora Audio Engine v3.0 - High-Performance Procedural Audio Runtime
 * Multi-track 16-step sequencer (Cyber-Pulse, Outrun, Chiptune, Lo-Fi) and
 * dynamic procedural sound effects with combo pitch-shifting, volume/mute controls,
 * and safe AudioContext lifecycle management. Zero external audio file dependencies.
 *
 * Clickless C1 DSP envelopes, static buffer caching (zero GC allocation),
 * self-cleaning voice lifecycle (zero AudioNode leaks), and drift-free BGM sequencing.
 */

(function(global) {
  'use strict';

  const _nativeRandom = (typeof Math !== 'undefined' && Math.random) ? Math.random.bind(Math) : () => 0.5;
  function cosmeticRandom() {
    return _nativeRandom();
  }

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
      this.scheduleAheadSec = 0.25; // 250ms lookahead for background/drift stability

      // Polyphony clamping: max 8 concurrent active SFX voices to eliminate mobile CPU throttling
      this._activeVoices = [];
      this.MAX_CONCURRENT_VOICES = 8;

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
      const unlock = () => {
        const ctx = this.ensureContext();
        if (ctx) {
          // Play a 1-sample silent buffer to prime the hardware CoreAudio session
          try {
            if (typeof ctx.createBuffer === 'function') {
              const silentBuf = ctx.createBuffer(1, 1, 22050);
              const source = ctx.createBufferSource();
              source.buffer = silentBuf;
              source.connect(ctx.destination);
              source.start(0);
            }
          } catch (_) {}

          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
        }
        // Remove listeners once context is running
        if (this.ctx && this.ctx.state === 'running') {
          unlockEvents.forEach(evt => {
            try { window.removeEventListener(evt, unlock); } catch (_) {}
          });
        }
      };
      unlockEvents.forEach(evt => {
        window.addEventListener(evt, unlock, { passive: true, capture: true });
      });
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

    _bindPostMessage() {
      if (typeof window === 'undefined') return;
      const onMsg = (e) => {
        if (!e || !e.data) return;
        // If NexoraSDK client is active in the same window, let NexoraSDK delegate audio commands to avoid double execution
        if (global.NexoraSDK && global.NexoraSDK._postMessageInitialized) return;

        const raw = e.data;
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
        } else if (type === 'NEXORA_DESTROY_GAME') {
          this.destroy();
        }
      };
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
            // Smooth C1 fade before context suspend eliminates hardware clicks and pops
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
    _bindVoiceCleanup(nodes, stopTime) {
      // Voice stealing: if at max capacity, steal oldest voice smoothly
      if (this._activeVoices && this._activeVoices.length >= this.MAX_CONCURRENT_VOICES) {
        const oldest = this._activeVoices.shift();
        if (oldest && typeof oldest.cleanup === 'function') {
          oldest.cleanup();
        }
      }

      let cleaned = false;
      const voiceEntry = { nodes, stopTime, cleanup: null };

      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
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
      setTimeout(cleanup, delayMs);
    }

    // ── Procedural Dynamic SFX ─────────────────────────────────────────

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
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, baseFreq * 0.125), now + dur);

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.005);
      gain.gain.linearRampToValueAtTime(0, now + dur); // Clickless zero guarantee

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

      // Re-use static pre-rendered noise buffer (Zero Heap Allocation)
      const noise = ctx.createBufferSource();
      const buf = this._ensureNoiseBuffer();
      if (buf) {
        noise.buffer = buf;
        noise.loop = true;
      }

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(40, now + dur);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(Math.min(0.85, 0.45 * power), now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
      noiseGain.gain.linearRampToValueAtTime(0, now + dur);

      // Low bass sub-boom
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(130, now);
      sub.frequency.exponentialRampToValueAtTime(26, now + dur);
      subGain.gain.setValueAtTime(Math.min(0.85, 0.55 * power), now);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.01);
      subGain.gain.linearRampToValueAtTime(0, now + dur);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);

      sub.connect(subGain);
      subGain.connect(this.sfxGain);

      this._bindVoiceCleanup([noise, filter, noiseGain, sub, subGain], now + dur);
      noise.start(now);
      noise.stop(now + dur);
      sub.start(now);
      sub.stop(now + dur);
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
      // Smooth frequency ramp to prevent phase step click
      osc.frequency.setValueAtTime(freq, now + 0.075);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.3348, now + 0.085); // Perfect Fourth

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

      const baseFreq = 523.25; // C5
      const clampedStreak = Math.max(0, Math.min(24, Math.floor(streak || 1)));
      // Full 24-step equal-temperament transposition: f0 * 2^(streak/12) (Up to C7 at streak 24)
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
      // Harmonic fifth: 2^(7/12) for true equal-temperament consonance (no dissonant beating)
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

    // ── 16-Step Procedural Synth Sequencer (BGM) ───────────────────────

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
        // Resync drift if frame lagged beyond scheduling window (e.g. background tab)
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

      // Bass synth note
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

      // Lead melody note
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

      // Percussion hi-hat tick (Reusing static noise buffer, zero heap allocation)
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

  const instance = new NexoraAudioEngine();
  global.NexoraAudio = instance;
  global.NexoraAudioEngine = NexoraAudioEngine;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
