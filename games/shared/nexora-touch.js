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
      this.canvas = options.canvas || null;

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
      this._cachedCanvasRect = null;
      this._canvasRectDirty = true;
      this._touchStartedOnHtml = false;

      if (this.canvas) {
        this.attachCanvas(this.canvas);
      }

      if (typeof window !== 'undefined') {
        this._bindEvents();
      }
    }

    _bindEvents() {
      const isInteractiveHtml = (el) => {
        if (!el || !el.tagName) return false;
        const tag = el.tagName.toUpperCase();
        if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'LABEL') return true;
        if (typeof el.closest === 'function') {
          return !!el.closest('button, a, input, textarea, select, label, [role="dialog"], .modal, .cyber-card, [data-scrollable], .scrollable');
        }
        return false;
      };

      const invalidateRect = () => {
        this._canvasRectDirty = true;
      };
      window.addEventListener('resize', invalidateRect);
      window.addEventListener('orientationchange', invalidateRect);

      const onTouchStart = (e) => {
        if (!this.enabled) return;
        if (isInteractiveHtml(e.target)) {
          this._touchStartedOnHtml = true;
          return;
        }
        this._touchStartedOnHtml = false;
        this._canvasRectDirty = true;

        const targetCanvas = this.canvas || (e.target && e.target.tagName === 'CANVAS' ? e.target : null);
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
              // Prevent default touch gestures (pinch, bounce) when cancelable on canvas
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
              // Prevent default touch gestures (pinch, bounce) when cancelable on canvas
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
              // Prevent default touch gestures (pinch, bounce) when cancelable on canvas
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
          if (!e.touches || e.touches.length === 0) {
            this._touchStartedOnHtml = false;
          }
          return;
        }

        // Release buttons
        for (let j = 0; j < e.changedTouches.length; j++) {
          const t = e.changedTouches[j];
          for (let b of this.buttons) {
            if (b.touchId === t.identifier) {
              b.active = false;
              b.touchId = null;
              // Prevent default touch gestures (pinch, bounce) when cancelable on canvas
              if (e.cancelable) e.preventDefault();
            }
          }
        }

        if (this.active) {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === this.touchId) {
              // Prevent default touch gestures (pinch, bounce) when cancelable on canvas
              if (e.cancelable) e.preventDefault();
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

      window.addEventListener('touchstart', onTouchStart, { passive: false });
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onTouchEnd, { passive: false });
      window.addEventListener('touchcancel', onTouchEnd, { passive: false });

      this._listeners.push(
        { type: 'resize', fn: invalidateRect },
        { type: 'orientationchange', fn: invalidateRect },
        { type: 'touchstart', fn: onTouchStart },
        { type: 'touchmove', fn: onTouchMove },
        { type: 'touchend', fn: onTouchEnd },
        { type: 'touchcancel', fn: onTouchEnd }
      );
    }

    _getCanvasRect(canvas) {
      if (!canvas) return null;
      if (canvas === this.canvas && this._cachedCanvasRect && !this._canvasRectDirty) {
        return this._cachedCanvasRect;
      }
      const rect = canvas.getBoundingClientRect();
      if (canvas === this.canvas) {
        this._cachedCanvasRect = rect;
        this._canvasRectDirty = false;
      }
      return rect;
    }

    _updateVector() {
      const rx = this.currentX - this.originX;
      const ry = this.currentY - this.originY;
      const dist = Math.hypot(rx, ry);
      this.angle = Math.atan2(ry, rx);

      // Dynamic Leash: Slide origin if dragged past maxRadius (clamped to canvas bounds)
      if (dist > this.maxRadius) {
        const excess = dist - this.maxRadius;
        const newX = this.originX + Math.cos(this.angle) * excess;
        const newY = this.originY + Math.sin(this.angle) * excess;
        const canvas = this.canvas || (typeof document !== 'undefined' ? document.querySelector('canvas') : null);
        if (canvas) {
          const rect = this._getCanvasRect(canvas);
          this.originX = Math.max(rect.left + 20, Math.min(rect.right - 20, newX));
          this.originY = Math.max(rect.top + 20, Math.min(rect.bottom - 20, newY));
        } else {
          this.originX = newX;
          this.originY = newY;
        }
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

    // ── Coordinate Normalization for 16:9 Letterboxed Canvas ───────────

    getCanvasCoords(clientX, clientY, canvas) {
      if (!canvas) return { x: clientX, y: clientY };
      const rect = this._getCanvasRect(canvas);
      if (!rect || !rect.width || !rect.height) return { x: clientX, y: clientY };
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    }

    attachCanvas(canvas) {
      this.canvas = canvas;
      this._canvasRectDirty = true;
      if (canvas && canvas.style) {
        canvas.style.touchAction = 'none';
        canvas.style.userSelect = 'none';
        canvas.style.webkitUserSelect = 'none';
      }
      return this;
    }

    // ── Virtual Buttons ────────────────────────────────────────────────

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

    // Optional canvas HUD renderer for the thumbstick with DPI / letterbox scaling (DEF-07-10)
    draw(ctx, canvas = null) {
      if (!this.enabled || !ctx) return;
      if (canvas) this.canvas = canvas;
      else if (!this.canvas && ctx.canvas) this.canvas = ctx.canvas;

      let scale = 1;
      if (this.canvas) {
        const rect = this.canvas.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          const sx = this.canvas.width / rect.width;
          const sy = this.canvas.height / rect.height;
          scale = (sx + sy) / 2;
        }
      }

      // Draw virtual buttons
      for (let b of this.buttons) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.active ? 'rgba(255, 0, 255, 0.4)' : 'rgba(0, 240, 255, 0.15)';
        ctx.fill();
        ctx.strokeStyle = b.active ? this.accentColor : this.color;
        ctx.lineWidth = 2 * scale;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(b.radius * 0.6)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, b.x, b.y);
        ctx.restore();
      }

      if (!this.active) return;

      let drawX = this.originX;
      let drawY = this.originY;
      if (this.canvas) {
        const c = this.getCanvasCoords(this.originX, this.originY, this.canvas);
        drawX = c.x;
        drawY = c.y;
      }

      const scaledRadius = this.maxRadius * scale;

      ctx.save();
      // Outer base ring
      ctx.beginPath();
      ctx.arc(drawX, drawY, scaledRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 2 * scale;
      ctx.shadowBlur = 10 * scale;
      ctx.shadowColor = this.color;
      ctx.stroke();

      // Deadzone ring
      ctx.beginPath();
      ctx.arc(drawX, drawY, scaledRadius * this.deadzone, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1 * scale;
      ctx.stroke();

      // Inner movable thumbstick knob
      const knobX = drawX + this.dx * (scaledRadius * (1 - this.deadzone));
      const knobY = drawY + this.dy * (scaledRadius * (1 - this.deadzone));

      ctx.beginPath();
      ctx.arc(knobX, knobY, scaledRadius * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = this.accentColor;
      ctx.shadowBlur = 15 * scale;
      ctx.shadowColor = this.accentColor;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * scale;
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
