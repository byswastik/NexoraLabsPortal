/**
 * NexoraPlay Unified Host Audio Synthesis & DSP Coordinator (FEEL-P0-03, AUD-P0-03)
 * Enforces a single shared AudioContext across the entire host portal shell.
 * Stays strictly under WebKit/Safari's 4-6 hardware context limit.
 * Completely decouples ambient portal synthesizer from game audio muting per GEMINI.md Rule 6.
 */

/**
 * Returns the host portal's shared AudioContext singleton.
 * Lazily instantiates and multiplexes all host UI audio through this one hardware context.
 * @returns {AudioContext|null}
 */
export function getPortalHostAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!window._nexoraUIAudioCtx || window._nexoraUIAudioCtx.state === 'closed') {
    try {
      window._nexoraUIAudioCtx = new AudioContextClass({ latencyHint: 'interactive' });
    } catch (_) {
      try {
        window._nexoraUIAudioCtx = new AudioContextClass();
      } catch (e) {
        console.warn('Portal AudioContext creation failed:', e);
        return null;
      }
    }
  }
  return window._nexoraUIAudioCtx;
}

if (typeof window !== 'undefined') {
  window.getPortalHostAudioContext = getPortalHostAudioContext;
}

/**
 * Returns the shared master DynamicsCompressorNode bus for the portal host AudioContext,
 * preventing >0 dBFS digital clipping when ambient synth and UI SFX overlap.
 * @param {AudioContext} ctx
 * @returns {AudioNode|null}
 */
export function getPortalHostMasterDestination(ctx) {
  if (!ctx) return null;
  if (ctx._nexoraMasterBus) return ctx._nexoraMasterBus;
  if (typeof ctx.createDynamicsCompressor === 'function') {
    try {
      const comp = ctx.createDynamicsCompressor();
      const now = ctx.currentTime || 0;
      if (comp.threshold && typeof comp.threshold.setValueAtTime === 'function') {
        comp.threshold.setValueAtTime(-12, now);
      }
      if (comp.knee && typeof comp.knee.setValueAtTime === 'function') {
        comp.knee.setValueAtTime(8, now);
      }
      if (comp.ratio && typeof comp.ratio.setValueAtTime === 'function') {
        comp.ratio.setValueAtTime(4, now);
      }
      if (comp.attack && typeof comp.attack.setValueAtTime === 'function') {
        comp.attack.setValueAtTime(0.005, now);
      }
      if (comp.release && typeof comp.release.setValueAtTime === 'function') {
        comp.release.setValueAtTime(0.05, now);
      }
      comp.connect(ctx.destination);
      ctx._nexoraCompressor = comp;
      ctx._nexoraMasterBus = comp;
      return comp;
    } catch (_) {}
  }
  ctx._nexoraMasterBus = ctx.destination;
  return ctx._nexoraMasterBus;
}

export function isUiSoundActive() {
  try {
    return localStorage.getItem('nexora_ui_sound') !== 'false';
  } catch (_) {
    return true;
  }
}

/**
 * Procedural Space Ambient Drone Synthesizer Node
 * Creates breathing reactor hums using low-frequency oscillators.
 * Decoupled strictly from game audio mute (nexora_game_muted) per GEMINI.md Rule 6.
 */
export const synthDrone = {
  audioCtx: null,
  osc1: null,
  osc2: null,
  lfo: null,
  lfoGain: null,
  filter: null,
  gainNode: null,
  analyser: null,
  dataArray: null,
  animationId: null,
  arpInterval: null,
  _stopCleanupTimer: null,
  _boundDrawVisualizer: null,
  isPlaying: false,
  isSuspended: false,

  start: async function() {
    if (this.isPlaying) return;
    try {
      if (this._stopCleanupTimer) {
        clearTimeout(this._stopCleanupTimer);
        this._stopCleanupTimer = null;
      }
      const ctx = getPortalHostAudioContext();
      if (!ctx) return;
      this.audioCtx = ctx;

      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }
      const now = this.audioCtx.currentTime;

      this.osc1 = this.audioCtx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.setValueAtTime(110, now); // A2 root

      this.osc2 = this.audioCtx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.setValueAtTime(164.81, now); // E3 fifth

      this.filter = this.audioCtx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.setValueAtTime(680, now);
      this.filter.Q.setValueAtTime(3.5, now);

      this.gainNode = this.audioCtx.createGain();
      // Ramp up smoothly from zero to prevent transient start click
      this.gainNode.gain.setValueAtTime(0.0001, now);
      this.gainNode.gain.exponentialRampToValueAtTime(0.025, now + 0.1);

      this.lfo = this.audioCtx.createOscillator();
      this.lfo.type = 'sine';
      this.lfo.frequency.setValueAtTime(0.35, now);

      this.lfoGain = this.audioCtx.createGain();
      this.lfoGain.gain.setValueAtTime(280, now);

      this.lfo.connect(this.lfoGain);
      this.lfoGain.connect(this.filter.frequency);

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.75;
      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);

      const masterDest = getPortalHostMasterDestination(this.audioCtx) || this.audioCtx.destination;

      // Connect filter -> analyser -> gainNode -> master compressor bus
      this.osc1.connect(this.filter);
      this.osc2.connect(this.filter);
      this.filter.connect(this.analyser);
      this.analyser.connect(this.gainNode);
      this.gainNode.connect(masterDest);

      this.osc1.start(now);
      this.osc2.start(now);
      this.lfo.start(now);

      // Gentle synthwave chord progression stepper
      const chords = [
        [110.00, 164.81], // Am
        [87.31, 130.81],  // F
        [130.81, 196.00], // C
        [98.00, 146.83]   // G
      ];
      let step = 0;
      this.arpInterval = setInterval(() => {
        if (!this.isPlaying || this.isSuspended || !this.audioCtx || this.audioCtx.state !== 'running') return;
        const onGamePage = document.body?.classList?.contains('on-game-page') ||
          (typeof window !== 'undefined' && (window.location?.hash || window.location?.pathname || '').includes('/game/'));
        if (onGamePage) return;
        step = (step + 1) % chords.length;
        const cur = this.audioCtx.currentTime;
        if (this.osc1 && this.osc1.frequency) {
          if (typeof this.osc1.frequency.setTargetAtTime === 'function') {
            this.osc1.frequency.setTargetAtTime(chords[step][0], cur, 0.15);
          } else {
            this.osc1.frequency.setValueAtTime(chords[step][0], cur);
          }
        }
        if (this.osc2 && this.osc2.frequency) {
          if (typeof this.osc2.frequency.setTargetAtTime === 'function') {
            this.osc2.frequency.setTargetAtTime(chords[step][1], cur, 0.15);
          } else {
            this.osc2.frequency.setValueAtTime(chords[step][1], cur);
          }
        }
      }, 2400);

      this.isPlaying = true;
      this.isSuspended = false;
      try {
        localStorage.setItem('nexora_ambient_on', 'true');
      } catch (_) {}

      if (!this._boundDrawVisualizer) {
        this._boundDrawVisualizer = this.drawVisualizer.bind(this);
      }
      this.drawVisualizer();
    } catch (e) {
      console.warn('Synth drone activation blocked by user gesture requirements:', e);
    }
  },

  suspendDrone: function() {
    if (!this.isPlaying) return;
    this.isSuspended = true;
    if (this.gainNode && this.audioCtx) {
      try {
        const now = this.audioCtx.currentTime;
        if (typeof this.gainNode.gain.cancelScheduledValues === 'function') {
          this.gainNode.gain.cancelScheduledValues(now);
        }
        const curVal = Math.max(0.0001, Number(this.gainNode.gain.value) || 0.0001);
        this.gainNode.gain.setValueAtTime(curVal, now);
        this.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        this.gainNode.gain.linearRampToValueAtTime(0, now + 0.05);
      } catch (_) {}
    }
  },

  resumeDrone: function() {
    if (!this.isPlaying || !this.isSuspended) return;
    const hasGameIframe = typeof document !== 'undefined' && typeof document.querySelector === 'function' && !!document.querySelector('iframe');
    const onGamePage = (typeof document !== 'undefined' && document.body?.classList?.contains('on-game-page')) ||
      (typeof window !== 'undefined' && ((window.location?.hash || window.location?.pathname || '').includes('/game/'))) ||
      hasGameIframe;
    if (onGamePage || (typeof document !== 'undefined' && document.hidden)) {
      this.suspendDrone();
      return;
    }

    this.isSuspended = false;
    if (this.gainNode && this.audioCtx) {
      try {
        const now = this.audioCtx.currentTime;
        if (typeof this.gainNode.gain.cancelScheduledValues === 'function') {
          this.gainNode.gain.cancelScheduledValues(now);
        }
        this.gainNode.gain.setValueAtTime(0.0001, now);
        this.gainNode.gain.exponentialRampToValueAtTime(0.025, now + 0.1);
      } catch (_) {}
    }
  },

  drawVisualizer: function() {
    if (!this.isPlaying || !this.analyser) return;

    if (!this._boundDrawVisualizer) {
      this._boundDrawVisualizer = this.drawVisualizer.bind(this);
    }

    const canvas = document.getElementById('synth-canvas');
    if (!canvas || !canvas.isConnected) {
      this.animationId = requestAnimationFrame(this._boundDrawVisualizer);
      return;
    }
    this.animationId = requestAnimationFrame(this._boundDrawVisualizer);

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    this.analyser.getByteFrequencyData(this.dataArray);
    ctx.clearRect(0, 0, width, height);

    const barWidth = (width / 5);
    let x = 0;

    for (let i = 0; i < 5; i++) {
      const value = this.dataArray[i + 1] || 0;
      const percent = Math.max(0.15, value / 255);
      const barHeight = height * percent;

      ctx.fillStyle = 'hsl(185, 100%, 50%)';
      ctx.fillRect(x, height - barHeight, barWidth - 2, barHeight);
      x += barWidth;
    }
  },

  stop: function() {
    if (!this.isPlaying) return;
    try {
      if (this.arpInterval) { clearInterval(this.arpInterval); this.arpInterval = null; }
      if (this.animationId) { cancelAnimationFrame(this.animationId); this.animationId = null; }
      if (this._stopCleanupTimer) { clearTimeout(this._stopCleanupTimer); this._stopCleanupTimer = null; }

      const ctx = this.audioCtx;
      const nodes = [this.osc1, this.osc2, this.lfo, this.lfoGain, this.filter, this.analyser, this.gainNode];
      const oscs = [this.osc1, this.osc2, this.lfo];
      const gainNode = this.gainNode;

      this.osc1 = null;
      this.osc2 = null;
      this.lfo = null;
      this.lfoGain = null;
      this.filter = null;
      this.gainNode = null;
      this.analyser = null;

      this.isPlaying = false;
      this.isSuspended = false;
      try {
        localStorage.setItem('nexora_ambient_on', 'false');
      } catch (_) {}

      const disconnectAll = () => {
        nodes.forEach(n => {
          if (n && typeof n.disconnect === 'function') {
            try { n.disconnect(); } catch (_) {}
          }
        });
      };

      if (ctx && ctx.state === 'running' && gainNode && gainNode.gain) {
        const now = ctx.currentTime;
        const fadeDur = 0.025;
        try {
          if (typeof gainNode.gain.cancelScheduledValues === 'function') {
            gainNode.gain.cancelScheduledValues(now);
          }
          const curVal = Math.max(0.0001, Number(gainNode.gain.value) || 0.0001);
          gainNode.gain.setValueAtTime(curVal, now);
          gainNode.gain.exponentialRampToValueAtTime(0.0001, now + fadeDur - 0.005);
          gainNode.gain.linearRampToValueAtTime(0, now + fadeDur);
        } catch (_) {}
        oscs.forEach(o => {
          if (o && typeof o.stop === 'function') {
            try { o.stop(now + fadeDur); } catch (_) {}
          }
        });
        if (oscs[0] && 'onended' in oscs[0]) {
          oscs[0].onended = () => {
            if (this._stopCleanupTimer) {
              clearTimeout(this._stopCleanupTimer);
              this._stopCleanupTimer = null;
            }
            disconnectAll();
          };
        }
        this._stopCleanupTimer = setTimeout(() => {
          this._stopCleanupTimer = null;
          disconnectAll();
        }, 50);
      } else {
        oscs.forEach(o => {
          if (o && typeof o.stop === 'function') {
            try { o.stop(); } catch (_) {}
          }
        });
        disconnectAll();
      }

      const canvas = document.getElementById('synth-canvas');
      if (canvas) {
        const c2d = canvas.getContext('2d');
        if (c2d) c2d.clearRect(0, 0, canvas.width, canvas.height);
      }
    } catch (e) {}
  }
};

if (typeof window !== 'undefined') {
  window.synthDrone = synthDrone;
}

/**
 * Global Parent Console click SFX Synthesizer
 * Self-cleaning voice lifecycle guarantees zero native AudioNode memory leaks (DEF-04-02).
 * Decoupled strictly from nexora_game_muted per GEMINI.md Rule 6.
 * @param {'click'|'modal'|'level-up'} type
 */
export function playConsoleBeep(type = 'click') {
  if (!isUiSoundActive()) return;

  try {
    const ctx = getPortalHostAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Guard against ambient synth drone leaking audio if UI sound un-suspends the shared context (DEF-AUD-04)
    const hasGameIframe = typeof document !== 'undefined' && typeof document.querySelector === 'function' && !!document.querySelector('iframe');
    const onGamePage = (typeof document !== 'undefined' && document.body?.classList?.contains('on-game-page')) ||
      (typeof window !== 'undefined' && ((window.location?.hash || window.location?.pathname || '').includes('/game/'))) ||
      hasGameIframe;
    if (synthDrone.isPlaying && (synthDrone.isSuspended || onGamePage)) {
      if (synthDrone.gainNode && synthDrone.gainNode.gain) {
        try {
          synthDrone.gainNode.gain.cancelScheduledValues(ctx.currentTime);
          synthDrone.gainNode.gain.setValueAtTime(0, ctx.currentTime);
        } catch (_) {}
      }
    }

    const now = ctx.currentTime;
    const masterDest = getPortalHostMasterDestination(ctx) || ctx.destination;

    const bindVoiceCleanup = (nodes, delayMs) => {
      let cleaned = false;
      let timerId = null;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (timerId !== null) {
          clearTimeout(timerId);
          timerId = null;
        }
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
      timerId = setTimeout(cleanup, delayMs);
    };

    const connectWithFilter = (osc, gain, filterType, startHz, endHz, dur, startAt) => {
      const nodes = [osc, gain];
      if (typeof ctx.createBiquadFilter === 'function') {
        const f = ctx.createBiquadFilter();
        f.type = filterType || 'lowpass';
        f.frequency.setValueAtTime(startHz, startAt);
        if (endHz && endHz !== startHz && typeof f.frequency.exponentialRampToValueAtTime === 'function') {
          f.frequency.exponentialRampToValueAtTime(Math.max(80, endHz), startAt + dur);
        }
        if (f.Q && typeof f.Q.setValueAtTime === 'function') {
          f.Q.setValueAtTime(1.4, startAt);
        }
        osc.connect(f);
        f.connect(gain);
        nodes.push(f);
      } else {
        osc.connect(gain);
      }
      gain.connect(masterDest);
      return nodes;
    };

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.036);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.018, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
      gain.gain.linearRampToValueAtTime(0, now + 0.042);

      const nodes = connectWithFilter(osc, gain, 'bandpass', 1800, 1200, 0.042, now);
      bindVoiceCleanup(nodes, 75);
      osc.start(now);
      osc.stop(now + 0.042);
    } else if (type === 'modal') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(659.25, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      gain.gain.linearRampToValueAtTime(0, now + 0.12);

      const nodes1 = connectWithFilter(osc, gain, 'lowpass', 2400, 1400, 0.12, now);
      bindVoiceCleanup(nodes1, 160);
      osc.start(now);
      osc.stop(now + 0.12);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(987.77, now + 0.04);
      gain2.gain.setValueAtTime(0.0001, now + 0.04);
      gain2.gain.linearRampToValueAtTime(0.018, now + 0.045);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);
      gain2.gain.linearRampToValueAtTime(0, now + 0.16);

      const nodes2 = connectWithFilter(osc2, gain2, 'lowpass', 2800, 1800, 0.12, now + 0.04);
      bindVoiceCleanup(nodes2, 220);
      osc2.start(now + 0.04);
      osc2.stop(now + 0.16);
    } else if (type === 'level-up') {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const noteStart = now + idx * 0.08;
        const dur = idx === notes.length - 1 ? 0.56 : 0.48;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteStart);

        gain.gain.setValueAtTime(0.0001, noteStart);
        gain.gain.linearRampToValueAtTime(0.11, noteStart + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + dur - 0.02);
        gain.gain.linearRampToValueAtTime(0, noteStart + dur);

        const cutoffHi = idx === notes.length - 1 ? 3600 : 2800;
        const cutoffLo = idx === notes.length - 1 ? 1850 : 1400;
        const nodes = connectWithFilter(osc, gain, 'lowpass', cutoffHi, cutoffLo, dur, noteStart);
        if (idx === notes.length - 1 && nodes[2] && nodes[2].Q && typeof nodes[2].Q.setValueAtTime === 'function') {
          nodes[2].Q.setValueAtTime(2.2, noteStart);
        }
        bindVoiceCleanup(nodes, (idx * 0.08 + dur + 0.05) * 1000);
        osc.start(noteStart);
        osc.stop(noteStart + dur);
      });
    }
  } catch (e) {}
}

if (typeof window !== 'undefined') {
  window.playConsoleBeep = playConsoleBeep;
}
