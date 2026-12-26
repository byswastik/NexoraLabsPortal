/**
 * Nexora Touch v3.1 - Canonical Mobile Touch Input & Virtual Controller Helper
 * Provides a responsive floating analog thumbstick, deadzone normalization,
 * gesture swipe detection (left, right, up, down, tap), canvas coordinate normalization
 * with camera-shake unprojection, virtual buttons, and DPR-aware HUD rendering.
 *
 * Conforms strictly to GEMINI.md Rule 7:
 * - Zero EventTarget.prototype monkey-patching
 * - Lazy listener binding only when attached/subscribed by a game
 * - Enforces CSS `touch-action: none; user-select: none;` on canvas elements
 * - Never hijacks HTML buttons, links, inputs, `.modal`, `.dialog`, `.cyber-card`, `[data-scrollable]`, or non-canvas DOM
 */

(function(global) {
  'use strict';

  if (global.NexoraTouchController && global.NexoraTouchController.__nexoraCanonical && global.NexoraTouch) {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = global.NexoraTouch;
    }
    return;
  }

  class NexoraTouchController {
    constructor(options = {}) {
      this.enabled = true;
      this.maxRadius = options.maxRadius || 50;
      this.deadzone = options.deadzone || 0.15;
      this.color = options.color || '#38bdf8';
      this.accentColor = options.accentColor || '#fbbf24';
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
      this._eventsBound = false;
      this._cachedCanvasRect = null;
      this._canvasRectDirty = true;
      this._touchStartedOnHtml = false;

      if (this.canvas) {
        this.attachCanvas(this.canvas);
      }
    }

    _hasConsumers() {
      return Boolean(
        this.canvas ||
        this.buttons.length > 0 ||
        this.callbacks.onMove.length > 0 ||
        this.callbacks.onSwipe.length > 0 ||
        this.callbacks.onTap.length > 0
      );
    }

    _ensureBound() {
      if (this._eventsBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
      this._bindEvents();
    }

    _bindEvents() {
      if (this._eventsBound) return;
      this._eventsBound = true;

      const isInteractiveHtml = (el) => {
        if (!el || !el.tagName) return false;
        const tag = el.tagName.toUpperCase();
        if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'LABEL') return true;
        if (typeof el.closest === 'function') {
          return !!el.closest('button, a, input, textarea, select, label, [role="button"], [role="dialog"], .modal, .dialog, .cyber-card, [data-scrollable], .scrollable, [data-interactive="true"]');
        }
        return false;
      };

      const invalidateRect = () => {
        this._canvasRectDirty = true;
      };
      window.addEventListener('resize', invalidateRect, { passive: true });
      window.addEventListener('orientationchange', invalidateRect, { passive: true });

      const onTouchStart = (e) => {
        if (!this.enabled || !this._hasConsumers()) return;
        if (isInteractiveHtml(e.target)) {
          this._touchStartedOnHtml = true;
          return;
        }
        const targetTag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
        const isCanvasTarget = (this.canvas && e.target === this.canvas) || targetTag === 'CANVAS';
        if (targetTag && !isCanvasTarget) {
          this._touchStartedOnHtml = true;
          return;
        }
        this._touchStartedOnHtml = false;
        this._canvasRectDirty = true;

        const targetCanvas = this.canvas || (targetTag === 'CANVAS' ? e.target : null);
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
        if (!this.enabled || this._touchStartedOnHtml || !this._hasConsumers()) return;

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
        if (this._touchStartedOnHtml) {
          if (!e.touches || e.touches.length === 0) {
            this._touchStartedOnHtml = false;
          }
          return;
        }
        if (!this._hasConsumers()) return;

        // Release buttons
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
                  this.callbacks.onSwipe.forEach(fn => { try { fn(direction); } catch (err) {} });
                } else if (absX < 12 && absY < 12) {
                  this.callbacks.onTap.forEach(fn => { try { fn(t.clientX, t.clientY); } catch (err) {} });
                }
              }

              // Reset joystick
              this.active = false;
              this.touchId = null;
              this.dx = 0;
              this.dy = 0;
              this.distance = 0;
              this.callbacks.onMove.forEach(fn => { try { fn(0, 0, 0); } catch (err) {} });
              break;
            }
          }
        }
      };

      const touchOpts = { passive: false };
      const resizeOpts = { passive: true };
      window.addEventListener('touchstart', onTouchStart, touchOpts);
      window.addEventListener('touchmove', onTouchMove, touchOpts);
      window.addEventListener('touchend', onTouchEnd, touchOpts);
      window.addEventListener('touchcancel', onTouchEnd, touchOpts);

      this._listeners.push(
        { target: window, type: 'resize', fn: invalidateRect, opts: resizeOpts },
        { target: window, type: 'orientationchange', fn: invalidateRect, opts: resizeOpts },
        { target: window, type: 'touchstart', fn: onTouchStart, opts: touchOpts },
        { target: window, type: 'touchmove', fn: onTouchMove, opts: touchOpts },
        { target: window, type: 'touchend', fn: onTouchEnd, opts: touchOpts },
        { target: window, type: 'touchcancel', fn: onTouchEnd, opts: touchOpts }
      );
    }

    _getCanvasRect(canvas) {
      if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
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
        const canvas = this.canvas || (typeof document !== 'undefined' && typeof document.querySelector === 'function' ? document.querySelector('canvas') : null);
        if (canvas) {
          const rect = this._getCanvasRect(canvas);
          if (rect && typeof rect.left === 'number' && typeof rect.right === 'number') {
            this.originX = Math.max(rect.left + 20, Math.min(rect.right - 20, newX));
            this.originY = Math.max(rect.top + 20, Math.min(rect.bottom - 20, newY));
          } else {
            this.originX = newX;
            this.originY = newY;
          }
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

      this.callbacks.onMove.forEach(fn => { try { fn(this.dx, this.dy, this.angle); } catch (err) {} });
    }

    onMove(fn) {
      if (typeof fn === 'function') {
        this.callbacks.onMove.push(fn);
        this._ensureBound();
      }
      return this;
    }

    onSwipe(fn) {
      if (typeof fn === 'function') {
        this.callbacks.onSwipe.push(fn);
        this._ensureBound();
      }
      return this;
    }

    onTap(fn) {
      if (typeof fn === 'function') {
        this.callbacks.onTap.push(fn);
        this._ensureBound();
      }
      return this;
    }

    getVector() {
      return { x: this.dx, y: this.dy, angle: this.angle, distance: this.distance, active: this.active };
    }

    // ── Coordinate Normalization + Camera Shake Unprojection ───────────

    getCanvasCoords(clientX, clientY, canvas) {
      if (!canvas) return { x: clientX, y: clientY };
      const rect = this._getCanvasRect(canvas);
      if (!rect || !rect.width || !rect.height) return { x: clientX, y: clientY };
      const logicalW = canvas.__nexoraLogicalW || canvas.__nexoraCssW || (canvas.__nexoraDpr && canvas.clientWidth > 0 ? canvas.clientWidth : canvas.width);
      const logicalH = canvas.__nexoraLogicalH || canvas.__nexoraCssH || (canvas.__nexoraDpr && canvas.clientHeight > 0 ? canvas.clientHeight : canvas.height);
      const scaleX = logicalW / rect.width;
      const scaleY = logicalH / rect.height;
      const x = (clientX - rect.left) * scaleX;
      const y = (clientY - rect.top) * scaleY;
      const juice = (typeof global !== 'undefined' && global.NexoraSDK && global.NexoraSDK.juice) || (typeof global !== 'undefined' && global.NexoraJuice);
      if (juice && typeof juice.unprojectPoint === 'function') {
        return juice.unprojectPoint(x, y);
      }
      return { x, y };
    }

    attachCanvas(canvas) {
      this.canvas = canvas;
      this._canvasRectDirty = true;
      if (canvas && canvas.style) {
        canvas.style.touchAction = 'none';
        canvas.style.userSelect = 'none';
        canvas.style.webkitUserSelect = 'none';
      }
      if (canvas) {
        this._ensureBound();
      }
      return this;
    }

    // ── Virtual Buttons ────────────────────────────────────────────────

    createButton(id, x, y, radius = 35, label = 'A', callback = null) {
      this._ensureBound();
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
        const rect = this._getCanvasRect(this.canvas);
        if (rect && rect.width > 0 && rect.height > 0) {
          const logicalW = this.canvas.__nexoraLogicalW || this.canvas.__nexoraCssW || this.canvas.width;
          const logicalH = this.canvas.__nexoraLogicalH || this.canvas.__nexoraCssH || this.canvas.height;
          const sx = logicalW / rect.width;
          const sy = logicalH / rect.height;
          scale = (sx + sy) / 2;
        }
      }

      // Draw virtual buttons
      for (let b of this.buttons) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.active ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 189, 248, 0.16)';
        ctx.fill();
        ctx.strokeStyle = b.active ? this.accentColor : this.color;
        ctx.lineWidth = 2 * scale;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(b.radius * 0.6)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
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
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fill();
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 2 * scale;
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
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * scale;
      ctx.stroke();

      ctx.restore();
    }

    destroy() {
      this.enabled = false;
      this.active = false;
      this.touchId = null;
      this.buttons = [];
      this._touchStartedOnHtml = false;
      this._listeners.forEach(({ target, type, fn, opts }) => {
        try {
          if (target && typeof target.removeEventListener === 'function') {
            target.removeEventListener(type, fn, opts);
          }
        } catch (_) {}
      });
      this._listeners = [];
      this._eventsBound = false;
      this._cachedCanvasRect = null;
      this.canvas = null;
    }
  }

  NexoraTouchController.__nexoraCanonical = true;
  const instance = new NexoraTouchController();
  global.NexoraTouch = instance;
  global.NexoraTouchController = NexoraTouchController;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
