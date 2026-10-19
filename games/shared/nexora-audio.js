/**
 * Nexora Audio - Shared Procedural Web Audio Synth & SFX Engine
 * Multi-track 16-step sequencer (Cyber-Pulse, Outrun, Chiptune, Lo-Fi) and
 * dynamic procedural sound effects with combo pitch-shifting, volume/mute controls,
 * and safe AudioContext lifecycle management. Zero external audio file dependencies.
 */

(function(global) {
  'use strict';

  class NexoraAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.bgmGain = null;
      this.isMuted = false;
      this.masterVolume = 0.5;
      this.isDestroyed = false;

      // Sequencer state
      this.isPlayingBgm = false;
      this.bgmStyle = 'cyber-pulse';
      this.currentStep = 0;
      this.tempoBpm = 130;
      this.timerId = null;
      this.nextStepTime = 0;
      this.lookaheadMs = 25;
      this.scheduleAheadSec = 0.1;

      // Listen for first interaction to unlock AudioContext
      this._bindUnlock();
      this._bindPostMessage();
    }

    _bindUnlock() {
      if (typeof window === 'undefined') return;
      const unlock = () => {
        this.init();
        if (this.ctx && this.ctx.state === 'suspended' && !this.isMuted && !this.isPaused) {
          this.ctx.resume().catch(() => {});
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
        window.removeEventListener('touchstart', unlock);
      };
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
      window.addEventListener('touchstart', unlock, { once: true });
    }

    _bindPostMessage() {
      if (typeof window === 'undefined') return;
      const onMsg = (e) => {
        if (!e || !e.data) return;
        const raw = e.data;
        const type = typeof raw === 'string' ? raw : (raw.type || '');
        const payload = raw.payload || {};

        if (type === 'NEXORA_MUTE_AUDIO' || type === 'NEXORA_SDK_MUTE_TOGGLE' || type === 'NEXORA_SET_MUTE') {
          const muted = payload.isMuted !== undefined
            ? !!payload.isMuted
            : (raw.muted !== undefined ? !!raw.muted : !this.isMuted);
          this.setMute(muted);
        } else if (type === 'NEXORA_DESTROY_GAME') {
          this.destroy();
        }
      };
      window.addEventListener("message", onMsg);
    }

    init() {
      if (this.ctx || this.isDestroyed) return this.ctx;
      if (typeof window === 'undefined') return null;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();

        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
        this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
        this.bgmGain.gain.setValueAtTime(0.4, this.ctx.currentTime);

        this.sfxGain.connect(this.masterGain);
        this.bgmGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Register with NexoraSDK if present
        if (typeof global.NexoraSDK !== 'undefined' && typeof global.NexoraSDK.registerAudioContext === 'function') {
          global.NexoraSDK.registerAudioContext(this.ctx);
        }
      } catch (e) {
        console.warn('NexoraAudio: Web Audio API init failed', e);
      }
      return this.ctx;
    }

    ensureContext() {
      if (!this.ctx) this.init();
      if (this.ctx && this.ctx.state === 'suspended' && !this.isMuted) {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMute(muted) {
      this.isMuted = !!muted;
      if (this.masterGain && this.ctx) {
        const val = this.isMuted ? 0 : this.masterVolume;
        try {
          this.masterGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.03);
          if (this.isMuted && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          } else if (!this.isMuted && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
        } catch (e) {}
      }
    }

    setMuted(muted) {
      this.setMute(muted);
    }

    setVolume(vol) {
      this.masterVolume = Math.max(0, Math.min(1, vol));
      if (!this.isMuted && this.masterGain && this.ctx) {
        try {
          this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.03);
        } catch (e) {}
      }
    }

    // ── Procedural Dynamic SFX ─────────────────────────────────────────

    playLaser(pitchModOrFreq = 880) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted) return;

      const baseFreq = typeof pitchModOrFreq === 'number' && pitchModOrFreq > 20
        ? pitchModOrFreq
        : 880 * (typeof pitchModOrFreq === 'number' ? pitchModOrFreq : 1);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, baseFreq * 0.125), now + 0.14);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.14);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.14);
    }

    playExplosion(intensity = 1.0) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted) return;

      const power = Math.max(0.2, Math.min(2.5, intensity));
      const dur = Math.min(0.85, 0.35 + power * 0.35);
      const now = ctx.currentTime;

      // Noise buffer for blast crunch
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(60, now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.min(1.0, 0.42 * power), now);
      gain.gain.exponentialRampToValueAtTime(0.008, now + dur);

      // Low bass sub-boom
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(120, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + dur);
      subGain.gain.setValueAtTime(Math.min(1.0, 0.55 * power), now);
      subGain.gain.exponentialRampToValueAtTime(0.008, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      sub.connect(subGain);
      subGain.connect(this.sfxGain);

      noise.start(now);
      noise.stop(now + dur);
      sub.start(now);
      sub.stop(now + dur);
    }

    playHit() {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.1);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.1);
    }

    playCoin(freq = 987.77) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.setValueAtTime(freq * 1.335, now + 0.08); // B5 -> E6 chime

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.008, now + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.35);
    }

    playCombo(streak = 1) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted) return;

      const baseFreq = 523.25; // C5
      const clampedStreak = Math.max(0, Math.min(24, Math.floor(streak || 1)));
      // Equal temperament semitone pitch transposition: f0 * (1.05946)^streak
      const freq = Math.min(baseFreq * 2.5, baseFreq * Math.pow(1.05946, clampedStreak));

      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.5, now); // Fifth harmonic

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.28);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.sfxGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.28);
      osc2.stop(now + 0.28);
    }

    playJump() {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.14);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.14);
    }

    playPowerup() {
      this.playChime([440, 554.37, 659.25, 880]);
    }

    playCrash() {
      this.playExplosion(0.85);
    }

    playDeath() {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted) return;

      // Downward chromatic failure cascade
      const notes = [329.63, 293.66, 261.63, 196.00, 130.81];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + idx * 0.08;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, startTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.85, startTime + 0.2);

        gain.gain.setValueAtTime(0.25, startTime);
        gain.gain.exponentialRampToValueAtTime(0.005, startTime + 0.22);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(startTime);
        osc.stop(startTime + 0.22);
      });
    }

    playVictory() {
      // Ascending major 7th / 9th victory fanfare
      this.playChime([523.25, 659.25, 783.99, 1046.50, 1318.51]);
    }

    playChime(notes = [523.25, 659.25, 783.99, 1046.50]) {
      const ctx = this.ensureContext();
      if (!ctx || this.isMuted) return;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + idx * 0.06;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.22, startTime);
        gain.gain.exponentialRampToValueAtTime(0.005, startTime + 0.28);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(startTime);
        osc.stop(startTime + 0.28);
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

      this._scheduler();
    }

    stopBgm() {
      this.isPlayingBgm = false;
      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
    }

    _scheduler() {
      if (!this.isPlayingBgm || !this.ctx || this.isDestroyed) return;

      if (this.ctx.state === 'running' && !this.isMuted) {
        if (this.nextStepTime < this.ctx.currentTime) {
          this.nextStepTime = this.ctx.currentTime + 0.02;
        }
        while (this.nextStepTime < this.ctx.currentTime + this.scheduleAheadSec) {
          this._scheduleStep(this.currentStep, this.nextStepTime);
          const secondsPerStep = (60 / this.tempoBpm) / 4; // 16th notes
          this.nextStepTime += secondsPerStep;
          this.currentStep = (this.currentStep + 1) % 16;
        }
      }

      this.timerId = setTimeout(() => this._scheduler(), this.lookaheadMs);
    }

    _scheduleStep(step, time) {
      if (this.isMuted || !this.ctx) return;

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
        osc.type = this.bgmStyle === 'chiptune' ? 'square' : 'sawtooth';
        osc.frequency.setValueAtTime(bassFreq, time);

        gain.gain.setValueAtTime(0.2, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);

        osc.connect(gain);
        gain.connect(this.bgmGain);
        osc.start(time);
        osc.stop(time + 0.12);
      }

      // Lead melody note
      const leadFreq = pat.lead[step];
      if (leadFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = this.bgmStyle === 'lofi' ? 'sine' : (this.bgmStyle === 'chiptune' ? 'square' : 'triangle');
        osc.frequency.setValueAtTime(leadFreq, time);

        gain.gain.setValueAtTime(0.12, time);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 0.18);

        osc.connect(gain);
        gain.connect(this.bgmGain);
        osc.start(time);
        osc.stop(time + 0.18);
      }

      // Percussion hihat tick
      if (pat.hihat[step]) {
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.02), ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.15;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.08, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.02);
        src.connect(gain);
        gain.connect(this.bgmGain);
        src.start(time);
        src.stop(time + 0.02);
      }
    }

    destroy() {
      if (this.isDestroyed) return;
      this.isDestroyed = true;
      this.stopBgm();

      if (this.ctx && this.ctx.state !== 'closed') {
        try {
          this.ctx.close();
        } catch (e) {}
      }
      this.ctx = null;
    }
  }

  const instance = new NexoraAudioEngine();
  global.NexoraAudio = instance;
  global.NexoraAudioEngine = NexoraAudioEngine;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
