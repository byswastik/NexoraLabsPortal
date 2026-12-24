/**
 * Nexora Juice v3.1 - Canonical "Juice It or Lose It" Game Feel Suite
 * Pre-allocated zero-allocation particle pooling (250 items with Int16Array free list),
 * multi-octave continuous harmonic camera shake with overscan zoom bleed guard,
 * volume-preserving symplectic squash & stretch (scaleX * scaleY === 1.0),
 * GPU matrix-scaled floating score popups (zero font cache thrashing, CSS --nx-font-display),
 * chromatic flash (logical DPR-scaled dims), hit-stop frame freezes with input buffering & coyote timers,
 * and automatic prefers-reduced-motion attenuation.
 */

(function(global) {
  'use strict';

  if (global.NexoraJuiceEngine && global.NexoraJuiceEngine.__nexoraCanonical && global.NexoraJuice) {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = global.NexoraJuice;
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

  // Resolve var(--nx-font-display, system-ui, sans-serif) for Canvas 2D ctx.font without unbundled 'Outfit'
  const DEFAULT_DISPLAY_FONT_STACK = "'Plus Jakarta Sans', 'Noto Sans Arabic', 'Tahoma', 'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic', system-ui, -apple-system, sans-serif";
  let _cachedDisplayFont = '';
  function resolveDisplayFontStack() {
    if (_cachedDisplayFont) return _cachedDisplayFont;
    try {
      if (typeof window !== 'undefined' && typeof getComputedStyle === 'function' && typeof document !== 'undefined' && document.documentElement) {
        const token = getComputedStyle(document.documentElement).getPropertyValue('--nx-font-display');
        const cleaned = token ? token.trim() : '';
        if (cleaned && !cleaned.includes('var(')) {
          _cachedDisplayFont = cleaned;
          return _cachedDisplayFont;
        }
      }
    } catch (_) {}
    return DEFAULT_DISPLAY_FONT_STACK;
  }

  // ── High-Performance Pre-Rendered Radial Glow Sprite Atlas ────────────────
  const glowSpriteCache = {};
  const MAX_GLOW_SPRITE_CACHE = 64;
  function getJuiceGlowSprite(color, size = 16) {
    const isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    const dpr = Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, isMobile ? 2.5 : 3.0);
    const key = `${color}_${size}_${dpr}`;
    if (glowSpriteCache[key]) return glowSpriteCache[key];
    if (typeof document === 'undefined') return null;
    const keys = Object.keys(glowSpriteCache);
    if (keys.length >= MAX_GLOW_SPRITE_CACHE) {
      const oldest = glowSpriteCache[keys[0]];
      if (oldest) { try { oldest.width = 0; oldest.height = 0; } catch (_) {} }
      delete glowSpriteCache[keys[0]];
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
    glowSpriteCache[key] = c;
    return c;
  }

  function clearAllGlowSprites() {
    for (const key of Object.keys(glowSpriteCache)) {
      const c = glowSpriteCache[key];
      if (c) {
        try { c.width = 0; c.height = 0; } catch (_) {}
      }
      delete glowSpriteCache[key];
    }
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
      this.color = '#38bdf8';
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
      this.color = color || '#38bdf8';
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
        options.color ?? '#38bdf8',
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
        const sprite = getJuiceGlowSprite(this.color, 16);
        if (sprite) {
          const drawSize = this.size * 3.5;
          ctx.drawImage(sprite, this.x - drawSize / 2, this.y - drawSize / 2, drawSize, drawSize);
        } else {
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
          ctx.fill();
        }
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
      this.color = '#fbbf24';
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
      this.color = color || '#fbbf24';
      this.maxLife = duration || 0.8;
      this.life = this.maxLife;
      this.alpha = 1;
      this.vy = vy !== undefined ? vy : -110;
      this.scale = startScale !== undefined ? startScale : 1.5;
      this.baseSize = fontSize || 20;
    }

    init(x, y, text, color = '#fbbf24', options = {}) {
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
      ctx.font = `bold 20px ${resolveDisplayFontStack()}`;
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
      this.scoreFont = `bold 20px ${resolveDisplayFontStack()}`;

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

      // Accessibility: prefers-reduced-motion synchronization
      this.prefersReducedMotion = false;
      this._reducedMotionMql = null;
      this._onReducedMotionChange = null;
      this._initReducedMotion();
    }

    _initReducedMotion() {
      try {
        if (typeof global !== 'undefined' && global.NexoraSDK && typeof global.NexoraSDK.prefersReducedMotion === 'boolean') {
          this.prefersReducedMotion = global.NexoraSDK.prefersReducedMotion;
        }
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
          const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
          if (mql) {
            this.prefersReducedMotion = Boolean(mql.matches) || this.prefersReducedMotion;
            this._reducedMotionMql = mql;
            this._onReducedMotionChange = (e) => {
              this.setReducedMotion(Boolean(e && e.matches));
            };
            if (typeof mql.addEventListener === 'function') {
              mql.addEventListener('change', this._onReducedMotionChange);
            } else if (typeof mql.addListener === 'function') {
              mql.addListener(this._onReducedMotionChange);
            }
          }
        }
      } catch (_) {}
    }

    setReducedMotion(reduced) {
      this.prefersReducedMotion = !!reduced;
      if (this.prefersReducedMotion) {
        this.trauma = 0;
        this.recoilX = 0;
        this.recoilY = 0;
        this.flashAlpha = 0;
        this.setShakeTransform(0, 0, 0, 1.0, 0, 0);
      }
    }

    _isReducedMotion() {
      if (typeof global !== 'undefined' && global.NexoraSDK && typeof global.NexoraSDK.prefersReducedMotion === 'boolean') {
        if (global.NexoraSDK.prefersReducedMotion) return true;
      }
      return !!this.prefersReducedMotion;
    }

    _now() {
      const wall = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      return wall - this.freezeOffset;
    }

    // ── Particle Allocation & Lifecycle ──────────────────────────────────────

    get particles() {
      return this.pool.filter(p => p.active);
    }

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
        const color = arg4 || '#38bdf8';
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
      let color = '#38bdf8';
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

      if (options && typeof options.count === 'number') {
        count = options.count;
      }
      if (options && options.color) {
        color = options.color;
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

    sparks(x, y, count = 15, color = '#fbbf24', baseAngle = -Math.PI / 2, spread = Math.PI / 3) {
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

    explosion(x, y, count = 35, colors = ['#f43f5e', '#f59e0b', '#fbbf24', '#38bdf8']) {
      this.addTrauma(0.45);
      this.flash('#f43f5e', 0.12, 0.35);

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

    trail(x, y, color = '#38bdf8', size = 3) {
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

    spawnScore(x, y, text, color = '#fbbf24', options = {}) {
      const item = this._getFloatingScore();
      item.reset(x, y, text, color, options.duration, options.vy, options.startScale, options.fontSize);
      item.within = options.within || null; // [left, right]: words stay on this strip, like a table
      return item;
    }

    createSquash(tension = 320, damping = 22) {
      return new SquashStretch(tension, damping);
    }

    // ── 5. Multi-Harmonic Camera Shake ─────────────────────────────────────────

    addTrauma(amount, dirX = 0, dirY = 0) {
      if (this._isReducedMotion()) {
        this.trauma = 0;
        this.recoilX = 0;
        this.recoilY = 0;
        return;
      }
      this.trauma = Math.min(1.0, this.trauma + Math.max(0, amount));

      // Physical Controller DualSense Haptics & Mobile Vibration (DEF-27-06)
      const trauma = this.trauma;
      if (trauma > 0.05) {
        const weakMag = Math.min(1, trauma);
        const strongMag = Math.min(1, trauma * 0.8);
        const isFramed = typeof window !== 'undefined' && window.parent && window.parent !== window;
        if (isFramed && window.NexoraSDK && typeof window.NexoraSDK.triggerHaptic === 'function') {
          try {
            window.NexoraSDK.triggerHaptic({
              duration: 120,
              weakMagnitude: weakMag,
              strongMagnitude: strongMag
            });
          } catch (_) {}
        } else {
          let hapticTriggered = false;
          if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
            try {
              const gamepads = navigator.getGamepads() || [];
              for (let i = 0; i < gamepads.length; i++) {
                const gp = gamepads[i];
                if (gp && gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
                  gp.vibrationActuator.playEffect('dual-rumble', {
                    startDelay: 0,
                    duration: 120,
                    weakMagnitude: weakMag,
                    strongMagnitude: strongMag
                  }).catch(() => {});
                  hapticTriggered = true;
                }
              }
            } catch (_) {}
          }
          if (!hapticTriggered && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
          && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) {
            try {
              navigator.vibrate(Math.round(trauma * 80));
            } catch (_) {}
          }
        }
      }

      if (dirX !== 0 || dirY !== 0) {
        const len = Math.hypot(dirX, dirY) || 1;
        this.recoilX = (dirX / len) * 16 * this.trauma;
        this.recoilY = (dirY / len) * 16 * this.trauma;
      }
    }

    getShake(width = 800, height = 600) {
      const shakePower = this.trauma * this.trauma;
      if (this._isReducedMotion() || (shakePower <= 0.0005 && Math.abs(this.recoilX) < 0.01 && Math.abs(this.recoilY) < 0.01)) {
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
      // Determine logical dimensions by reading __nexoraLogicalW/H, client dimensions, or style (DEF-07-03)
      const canvas = ctx.canvas;
      const cssW = (canvas && canvas.__nexoraLogicalW > 0)
        ? canvas.__nexoraLogicalW
        : ((canvas && canvas.clientWidth > 0) ? canvas.clientWidth : (canvas ? parseFloat(canvas.style?.width) || canvas.width : 800));
      const cssH = (canvas && canvas.__nexoraLogicalH > 0)
        ? canvas.__nexoraLogicalH
        : ((canvas && canvas.clientHeight > 0) ? canvas.clientHeight : (canvas ? parseFloat(canvas.style?.height) || canvas.height : 600));

      const cx = (centerX !== undefined && (centerX > 0 || centerY > 0)) ? centerX : cssW / 2;
      const cy = (centerY !== undefined && (centerX > 0 || centerY > 0)) ? centerY : cssH / 2;
      const s = this.getShake(cssW, cssH);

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
      if (this._isReducedMotion()) {
        this.flashAlpha = 0;
        return;
      }
      this.flashColor = color;
      this.flashAlpha = maxAlpha;
      this.flashDecay = maxAlpha / Math.max(0.01, duration);
    }

    drawFlash(ctx, width, height) {
      if (this._isReducedMotion() || this.flashAlpha <= 0.005) return;
      const canvas = ctx.canvas;
      const logicalW = width || (canvas && canvas.__nexoraLogicalW > 0
        ? canvas.__nexoraLogicalW
        : ((canvas && canvas.clientWidth > 0) ? canvas.clientWidth : (canvas ? parseFloat(canvas.style?.width) || canvas.width : 800)));
      const logicalH = height || (canvas && canvas.__nexoraLogicalH > 0
        ? canvas.__nexoraLogicalH
        : ((canvas && canvas.clientHeight > 0) ? canvas.clientHeight : (canvas ? parseFloat(canvas.style?.height) || canvas.height : 600)));
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, logicalW, logicalH);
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
          const sprite = getJuiceGlowSprite(p.color, 16);
          if (sprite) {
            const drawSize = p.size * 3.5;
            ctx.drawImage(sprite, p.x - drawSize / 2, p.y - drawSize / 2, drawSize, drawSize);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
      }
      ctx.restore();

      // 2. GPU Matrix-Scaled Floating Score Rendering (Zero Font Thrash & Zero save/restore Stack Copies)
      ctx.save();
      this.scoreFont = `bold 20px ${resolveDisplayFontStack()}`;
      ctx.font = this.scoreFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
      ctx.lineWidth = 3;

      let view = null;
      for (let i = 0; i < this.scorePoolSize; i++) {
        const sc = this.scorePool[i];
        if (!sc.active || sc.alpha <= 0.01) continue;

        ctx.globalAlpha = sc.alpha;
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
        if (Math.abs(scaleFactor - 1.0) < 0.02) {
          ctx.strokeText(sc.text, drawX, sc.y);
          ctx.fillStyle = sc.color;
          ctx.fillText(sc.text, drawX, sc.y);
        } else {
          ctx.translate(drawX, sc.y);
          ctx.scale(scaleFactor, scaleFactor);
          ctx.strokeText(sc.text, 0, 0);
          ctx.fillStyle = sc.color;
          ctx.fillText(sc.text, 0, 0);
          ctx.scale(1 / scaleFactor, 1 / scaleFactor);
          ctx.translate(-drawX, -sc.y);
        }
      }
      ctx.restore();

      // 3. Automatic Full-Screen Flash Overlay
      if (!this._isReducedMotion() && this.flashAlpha > 0.005) {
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

    destroy() {
      this.reset();
      clearAllGlowSprites();
      if (this._reducedMotionMql && this._onReducedMotionChange) {
        try {
          if (typeof this._reducedMotionMql.removeEventListener === 'function') {
            this._reducedMotionMql.removeEventListener('change', this._onReducedMotionChange);
          } else if (typeof this._reducedMotionMql.removeListener === 'function') {
            this._reducedMotionMql.removeListener(this._onReducedMotionChange);
          }
        } catch (_) {}
      }
      this._reducedMotionMql = null;
      this._onReducedMotionChange = null;
    }
  }

  NexoraJuiceEngine.__nexoraCanonical = true;
  NexoraJuiceEngine.SquashStretch = SquashStretch;
  NexoraJuiceEngine.prototype.getGlowSprite = getJuiceGlowSprite;
  NexoraJuiceEngine.prototype.clearAllGlowSprites = clearAllGlowSprites;

  const instance = new NexoraJuiceEngine(250);
  global.NexoraJuice = instance;
  global.NexoraJuiceEngine = NexoraJuiceEngine;
  global.NexoraSquashStretch = SquashStretch;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
