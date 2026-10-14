/**
 * Nexora Touch - Mobile Touch Input & Virtual Controller Helper
 * Provides a responsive floating analog thumbstick, deadzone normalization,
 * gesture swipe detection (left, right, up, down, tap), and HUD rendering.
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

      this.callbacks = {
        onMove: [],
        onSwipe: [],
        onTap: []
      };

      if (typeof window !== 'undefined') {
        this._bindEvents();
      }
    }

    _bindEvents() {
      const onTouchStart = (e) => {
        if (!this.enabled) return;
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
          this.startTime = performance.now();
          this._updateVector();
        }
      };

      const onTouchMove = (e) => {
        if (!this.enabled || !this.active) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.touchId) {
            this.currentX = t.clientX;
            this.currentY = t.clientY;
            this._updateVector();
            break;
          }
        }
      };

      const onTouchEnd = (e) => {
        if (!this.enabled || !this.active) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.touchId) {
            // Check for gestures
            const deltaX = t.clientX - this.startX;
            const deltaY = t.clientY - this.startY;
            const duration = performance.now() - this.startTime;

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
              } else if (absX < 10 && absY < 10) {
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
      };

      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      window.addEventListener('touchcancel', onTouchEnd, { passive: true });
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
          // Normalize past deadzone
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

    // Optional canvas HUD renderer for the thumbstick
    draw(ctx) {
      if (!this.active || !this.enabled) return;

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
  }

  const instance = new NexoraTouchController();
  global.NexoraTouch = instance;
  global.NexoraTouchController = NexoraTouchController;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
