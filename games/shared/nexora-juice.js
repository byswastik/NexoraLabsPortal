/**
 * Nexora Juice - "Juice It or Lose It" Game Feel Suite
 * Pre-allocated particle pooling (250 items), trauma-squared camera shake,
 * squash-and-stretch helpers, bouncy floating score numbers, chromatic flash,
 * hit-stop frame freezes, input buffering, and coyote time.
 */

(function(global) {
  'use strict';

  class Particle {
    constructor() {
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
      this.shape = 'circle'; // 'circle', 'spark', 'ring', 'rect', 'line'
      this.angle = 0;
      this.spin = 0;
    }

    init(x, y, options = {}) {
      this.active = true;
      this.x = x;
      this.y = y;
      this.vx = options.vx ?? (Math.random() * 200 - 100);
      this.vy = options.vy ?? (Math.random() * 200 - 100);
      this.size = options.size ?? (Math.random() * 4 + 2);
      this.color = options.color ?? '#00f0ff';
      this.alpha = options.alpha ?? 1;
      this.maxLife = options.life ?? (Math.random() * 0.5 + 0.3);
      this.life = this.maxLife;
      this.drag = options.drag ?? 0.98;
      this.gravity = options.gravity ?? 0;
      this.shape = options.shape ?? 'circle';
      this.angle = options.angle ?? Math.random() * Math.PI * 2;
      this.spin = options.spin ?? (Math.random() * 4 - 2);
    }

    update(dt) {
      if (!this.active) return;
      this.life -= dt;
      if (this.life <= 0) {
        this.active = false;
        return;
      }

      const dragFactor = Math.pow(this.drag, dt * 60);
      this.vx *= dragFactor;
      this.vy = (this.vy + this.gravity * dt) * dragFactor;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.angle += this.spin * dt;
      this.alpha = Math.max(0, this.life / this.maxLife);
    }

    draw(ctx) {
      if (!this.active || this.alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.fillStyle = this.color;
      ctx.strokeStyle = this.color;

      if (this.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.shape === 'spark') {
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.fillRect(-this.size * 1.5, -this.size * 0.5, this.size * 3, this.size);
      } else if (this.shape === 'ring') {
        const progress = 1 - (this.life / this.maxLife);
        const radius = this.size * (1 + progress * 4);
        ctx.lineWidth = Math.max(1, (1 - progress) * 3);
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (this.shape === 'line') {
        ctx.lineWidth = Math.max(1, this.size * 0.5);
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x - this.vx * 0.03, this.y - this.vy * 0.03);
        ctx.stroke();
      } else {
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
      }
      ctx.restore();
    }
  }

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
      this.baseSize = 18;
    }

    init(x, y, text, color = '#ffff00', options = {}) {
      this.active = true;
      this.x = x;
      this.y = y;
      this.text = String(text);
      this.color = color;
      this.maxLife = options.duration ?? 0.8;
      this.life = this.maxLife;
      this.alpha = 1;
      this.vy = options.vy ?? -110;
      this.scale = options.startScale ?? 1.5;
      this.baseSize = options.fontSize ?? 18;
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

      // Spring bounce down to scale 1.0
      this.scale += (1.0 - this.scale) * Math.min(1.0, dt * 14);

      // Smooth fade out
      this.alpha = Math.max(0, Math.min(1, this.life / (this.maxLife * 0.6)));
    }

    draw(ctx) {
      if (!this.active || this.alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.font = `bold ${Math.round(this.baseSize * this.scale)}px 'Outfit', -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Drop shadow / stroke for high-contrast neon readability
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(this.text, this.x, this.y);

      ctx.fillStyle = this.color;
      ctx.fillText(this.text, this.x, this.y);
      ctx.restore();
    }
  }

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

    update(dt) {
      const step = Math.min(dt, 0.05);
      this.velocity += (0 - this.amount) * this.tension * step - this.velocity * this.damping * step;
      this.amount += this.velocity * step;
      if (Math.abs(this.amount) < 0.001 && Math.abs(this.velocity) < 0.001) {
        this.amount = 0;
        this.velocity = 0;
      }
    }

    getScale() {
      return {
        scaleX: Math.max(0.1, 1 + this.amount),
        scaleY: Math.max(0.1, 1 - this.amount)
      };
    }

    apply(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(Math.max(0.1, 1 + this.amount), Math.max(0.1, 1 - this.amount));
      ctx.translate(-x, -y);
    }

    restore(ctx) {
      ctx.restore();
    }
  }

  class NexoraJuiceEngine {
    constructor(poolSize = 250) {
      this.poolSize = poolSize;
      this.pool = Array.from({ length: poolSize }, () => new Particle());
      this.nextIdx = 0;

      // Floating Score Numbers (Pool of 40)
      this.scorePoolSize = 40;
      this.scorePool = Array.from({ length: this.scorePoolSize }, () => new FloatingScore());
      this.nextScoreIdx = 0;

      // Camera Shake (Trauma-Squared)
      this.trauma = 0;
      this.shakeDecay = 1.6;
      this.maxShakeAngle = 0.04;
      this.maxShakeOffset = 18;
      this.currentShakeX = 0;
      this.currentShakeY = 0;
      this.currentShakeAngle = 0;

      // Chromatic Flash
      this.flashAlpha = 0;
      this.flashColor = '#ffffff';
      this.flashDecay = 6.0;

      // Hit-stop Frame Freezing
      this.hitStopTimer = 0;

      // Input Buffering (150ms buffer)
      this.inputBuffer = [];
      this.bufferWindowMs = 150;

      // Coyote Time (80-120ms window)
      this.coyoteTimers = {};
    }

    _getParticle() {
      for (let i = 0; i < this.poolSize; i++) {
        const idx = (this.nextIdx + i) % this.poolSize;
        if (!this.pool[idx].active) {
          this.nextIdx = (idx + 1) % this.poolSize;
          return this.pool[idx];
        }
      }
      const stolen = this.pool[this.nextIdx];
      this.nextIdx = (this.nextIdx + 1) % this.poolSize;
      return stolen;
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

    // ── Spawning Methods ───────────────────────────────────────────────

    spawn(x, y, options = {}) {
      const p = this._getParticle();
      p.init(x, y, options);
      return p;
    }

    burst(x, y, arg1, arg2, arg3, arg4) {
      // Intelligently supports both:
      // burst(x, y, color = '#00f0ff', count = 20, options = {})
      // burst(x, y, count = 20, color = '#00f0ff', speed = 140, options = {})
      let color = '#00f0ff';
      let count = 20;
      let speed = 140;
      let options = {};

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

      const spdBase = options.speed ?? speed;
      const emitterVx = options.emitterVx ?? 0;
      const emitterVy = options.emitterVy ?? 0;

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = (0.2 + Math.random() * 0.8) * spdBase;
        this.spawn(x, y, {
          vx: emitterVx * 0.35 + Math.cos(angle) * spd,
          vy: emitterVy * 0.35 + Math.sin(angle) * spd,
          size: options.size ?? (Math.random() * 4 + 1.5),
          color: options.color ?? color,
          shape: options.shape ?? (Math.random() > 0.4 ? 'circle' : 'spark'),
          life: options.life ?? (Math.random() * 0.4 + 0.25),
          drag: options.drag ?? 0.94,
          gravity: options.gravity ?? 0
        });
      }
    }

    sparks(x, y, count = 15, color = '#ffcc00', baseAngle = -Math.PI / 2, spread = Math.PI / 3) {
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * spread;
        const speed = 100 + Math.random() * 180;
        this.spawn(x, y, {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 3 + 1,
          color,
          shape: 'line',
          gravity: 260,
          drag: 0.96,
          life: Math.random() * 0.35 + 0.15
        });
      }
    }

    explosion(x, y, count = 35, colors = ['#ff0055', '#ff9900', '#ffff00', '#00f0ff']) {
      this.addTrauma(0.45);
      this.flash('#ff3366', 0.12, 0.35);

      // Expanding shockwave ring
      this.spawn(x, y, {
        size: 8,
        color: colors[0],
        shape: 'ring',
        life: 0.4,
        vx: 0,
        vy: 0
      });

      // Shrapnel / Fire particles
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 240;
        const color = colors[Math.floor(Math.random() * colors.length)];
        this.spawn(x, y, {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 5 + 2,
          color,
          shape: Math.random() > 0.5 ? 'spark' : 'circle',
          drag: 0.92,
          gravity: 50,
          life: Math.random() * 0.5 + 0.25
        });
      }
    }

    trail(x, y, color = '#00f0ff', size = 3) {
      this.spawn(x, y, {
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15,
        size,
        color,
        shape: 'circle',
        life: 0.2,
        drag: 0.9
      });
    }

    spawnScore(x, y, text, color = '#ffff00', options = {}) {
      const item = this._getFloatingScore();
      item.init(x, y, text, color, options);
      return item;
    }

    createSquash(tension = 320, damping = 22) {
      return new SquashStretch(tension, damping);
    }

    // ── Camera Trauma Shake (S = T^2) ──────────────────────────────────

    addTrauma(amount) {
      this.trauma = Math.min(1.0, this.trauma + Math.max(0, amount));
    }

    getShake() {
      const shake = this.trauma * this.trauma; // Trauma-squared rule
      this.currentShakeX = (Math.random() * 2 - 1) * this.maxShakeOffset * shake;
      this.currentShakeY = (Math.random() * 2 - 1) * this.maxShakeOffset * shake;
      this.currentShakeAngle = (Math.random() * 2 - 1) * this.maxShakeAngle * shake;
      return { x: this.currentShakeX, y: this.currentShakeY, angle: this.currentShakeAngle, power: shake };
    }

    applyCamera(ctx, centerX = 0, centerY = 0) {
      const s = this.getShake();
      ctx.save();
      if (s.power > 0.0005) {
        ctx.translate(centerX + s.x, centerY + s.y);
        ctx.rotate(s.angle);
        ctx.translate(-centerX, -centerY);
      }
    }

    restoreCamera(ctx) {
      ctx.restore();
    }

    // ── Screen Flash ───────────────────────────────────────────────────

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
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // ── Hit-Stop (Frame Freeze) ────────────────────────────────────────

    hitStop(durationSeconds = 0.08) {
      this.hitStopTimer = durationSeconds;
    }

    getDt(rawDt) {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= rawDt;
        return 0; // Frozen frame
      }
      return rawDt;
    }

    // ── Input Buffering & Coyote Time ──────────────────────────────────

    bufferInput(action) {
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      this.inputBuffer.push({ action, time: now });
      this.inputBuffer = this.inputBuffer.filter(i => now - i.time <= this.bufferWindowMs);
    }

    consumeInput(action, windowMs = 150) {
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const maxWindow = windowMs || this.bufferWindowMs;
      const idx = this.inputBuffer.findIndex(i => i.action === action && (now - i.time <= maxWindow));
      if (idx !== -1) {
        this.inputBuffer.splice(idx, 1);
        return true;
      }
      return false;
    }

    hasInput(action, windowMs = 150) {
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const maxWindow = windowMs || this.bufferWindowMs;
      return this.inputBuffer.some(i => i.action === action && (now - i.time <= maxWindow));
    }

    clearInputs() {
      this.inputBuffer = [];
    }

    startCoyote(action = 'jump', windowMs = 100) {
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      this.coyoteTimers[action] = { start: now, window: windowMs };
    }

    canCoyote(action = 'jump', windowMs = 100) {
      const timer = this.coyoteTimers[action];
      if (!timer) return false;
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const maxWindow = windowMs || timer.window || 100;
      return (now - timer.start <= maxWindow);
    }

    consumeCoyote(action = 'jump') {
      if (this.canCoyote(action)) {
        delete this.coyoteTimers[action];
        return true;
      }
      delete this.coyoteTimers[action];
      return false;
    }

    // ── Update & Render Loop ───────────────────────────────────────────

    update(rawDt) {
      const dt = this.getDt(rawDt);

      // Decay trauma
      if (this.trauma > 0) {
        this.trauma = Math.max(0, this.trauma - rawDt * this.shakeDecay);
      }

      // Decay flash
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * this.flashDecay);
      }

      // Update particles
      if (dt > 0) {
        for (let i = 0; i < this.poolSize; i++) {
          if (this.pool[i].active) {
            this.pool[i].update(dt);
          }
        }
      }

      // Update floating scores
      for (let i = 0; i < this.scorePoolSize; i++) {
        if (this.scorePool[i].active) {
          this.scorePool[i].update(rawDt);
        }
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter'; // Additive blending for neon glow
      for (let i = 0; i < this.poolSize; i++) {
        if (this.pool[i].active) {
          this.pool[i].draw(ctx);
        }
      }
      ctx.restore();

      // Draw floating score popups (normal blend mode for crisp readability)
      ctx.save();
      for (let i = 0; i < this.scorePoolSize; i++) {
        if (this.scorePool[i].active) {
          this.scorePool[i].draw(ctx);
        }
      }
      ctx.restore();
    }

    reset() {
      for (let i = 0; i < this.poolSize; i++) {
        this.pool[i].active = false;
      }
      for (let i = 0; i < this.scorePoolSize; i++) {
        this.scorePool[i].active = false;
      }
      this.trauma = 0;
      this.flashAlpha = 0;
      this.hitStopTimer = 0;
      this.inputBuffer = [];
      this.coyoteTimers = {};
    }
  }

  const instance = new NexoraJuiceEngine(250);
  global.NexoraJuice = instance;
  global.NexoraJuiceEngine = NexoraJuiceEngine;
  global.NexoraSquashStretch = SquashStretch;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
