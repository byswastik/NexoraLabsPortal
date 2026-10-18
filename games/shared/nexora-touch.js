/**
 * Nexora Touch - Mobile Touch Input & Virtual Controller Helper
 * Provides a responsive floating analog thumbstick, deadzone normalization,
 * gesture swipe detection (left, right, up, down, tap), canvas coordinate normalization
 * for 16:9 letterboxed displays, virtual buttons, and HUD rendering.
 */

(function(global) {
  'use strict';

  class NexoraTouchController {
    constructor(options = {}) {
      this.enabled = true;
      this.maxRadius = options.maxRadius || 50;
      this.deadzone = options.deadzone || 0.15;
      this.color = options.color || '#00f0ff';
      this.accentColor = options.accentColor || '#ff00ff';

      // Joystick state
      this.active = false;
      this.touchId = null;
      this.originX = 0;
      this.originY = 0;
      this.currentX = 0;
      this.currentY = 0;
      this.dx = 0; // -1 to 1
      this.dy = 0; // -1 to 1
      this.angle = 0;
      this.distance = 0;

      // Gesture tracking
      this.startX = 0;
      this.startY = 0;
      this.startTime = 0;
      this.swipeThreshold = 40; // minimum pixels for swipe
      this.swipeTimeoutMs = 300;

      // Virtual Buttons
      this.buttons = [];

      this.callbacks = {
        onMove: [],
        onSwipe: [],
        onTap: []
      };

      this._listeners = [];

      if (typeof window !== 'undefined') {
        this._bindEvents();
      }
    }

    _bindEvents() {
      const onTouchStart = (e) => {
        if (!this.enabled) return;

        // Check virtual buttons first
        for (let j = 0; j < e.changedTouches.length; j++) {
          const t = e.changedTouches[j];
          for (let b of this.buttons) {
            if (b.checkTouch(t.clientX, t.clientY)) {
              b.active = true;
              b.touchId = t.identifier;
              if (typeof b.callback === 'function') b.callback();
            }
          }
        }

        const touch = e.changedTouches[0];
        if (!this.active) {
          this.active = true;
          this.touchId = touch.identifier;
          this.originX = touch.clientX;
          this.originY = touch.clientY;
          this.currentX = touch.clientX;
          this.currentY = touch.clientY;
          this.startX = touch.clientX;
          this.startY = touch.clientY;
          this.startTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
          this._updateVector();
        }
      };

      const onTouchMove = (e) => {
        if (!this.enabled) return;

        if (this.active) {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === this.touchId) {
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

        // Release buttons
        for (let j = 0; j < e.changedTouches.length; j++) {
          const t = e.changedTouches[j];
          for (let b of this.buttons) {
            if (b.touchId === t.identifier) {
              b.active = false;
              b.touchId = null;
            }
          }
        }

        if (this.active) {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === this.touchId) {
              // Check for gestures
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

              // Reset joystick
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

      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      window.addEventListener('touchcancel', onTouchEnd, { passive: true });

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

    // ── Coordinate Normalization for 16:9 Letterboxed Canvas ───────────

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

    // ── Virtual Buttons ────────────────────────────────────────────────

    createButton(id, x, y, radius = 35, label = 'A', callback = null) {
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
          return Math.hypot(tx - this.x, ty - this.y) <= this.radius;
        }
      };
      this.buttons.push(btn);
      return btn;
    }

    // Optional canvas HUD renderer for the thumbstick
    draw(ctx) {
      if (!this.enabled) return;

      // Draw virtual buttons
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
      // Outer base ring
      ctx.beginPath();
      ctx.arc(this.originX, this.originY, this.maxRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = this.color;
      ctx.stroke();

      // Deadzone ring
      ctx.beginPath();
      ctx.arc(this.originX, this.originY, this.maxRadius * this.deadzone, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Inner movable thumbstick knob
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

  const instance = new NexoraTouchController();
  global.NexoraTouch = instance;
  global.NexoraTouchController = NexoraTouchController;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
