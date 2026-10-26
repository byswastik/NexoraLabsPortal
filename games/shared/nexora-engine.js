/**
 * NexoraEngine v1.0.0 - High-Refresh Symplectic Game Loop & Frame Pacing Engine
 * Standardized 120Hz/60Hz Fixed Timestep Accumulator with Alpha-Blending Render Interpolation.
 * Eliminates all frame-rate dependent physics drift, tunneling, and ProMotion micro-stutter.
 *
 * Conforms to:
 * - W3C High Resolution Time Level 3
 * - Apple WebKit ProMotion Frame Pacing Guidelines (120Hz iPad Pro / iPhone Pro)
 * - Glenn Fiedler ("Fix Your Timestep!") Fixed-Timestep Accumulator Model
 * - GEMINI.md Invariants (Rule 1, Rule 2, Rule 9)
 */

(function(global) {
  'use strict';

  /**
   * GPUContextManager - Manages WebGL and Canvas 2D context loss and restoration lifecycle.
   * Traps 'webglcontextlost' and Canvas 2D 'contextlost' with e.preventDefault().
   * Provides topological resource registry for rebuild callbacks and DPR compensation.
   */
  class GPUContextManager {
    constructor(options = {}) {
      this.canvas = options.canvas || null;
      this.gl = options.gl || null;
      this.engine = options.engine || null;
      this.isContextLost = false;
      this.resourceRegistry = new Map();
      this.onContextLostCallback = options.onContextLost || null;
      this.onContextRestoredCallback = options.onContextRestored || null;

      this._onContextLost = this._onContextLost.bind(this);
      this._onContextRestored = this._onContextRestored.bind(this);

      if (this.canvas) {
        this.attachCanvas(this.canvas, this.gl);
      }
    }

    attachCanvas(canvas, glOrCtx = null) {
      if (!canvas || typeof canvas.addEventListener !== 'function') return;
      this.canvas = canvas;
      if (glOrCtx) this.gl = glOrCtx;

      canvas.addEventListener('contextlost', this._onContextLost, false);
      canvas.addEventListener('contextrestored', this._onContextRestored, false);
      canvas.addEventListener('webglcontextlost', this._onContextLost, false);
      canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);
    }

    detachCanvas() {
      if (!this.canvas || typeof this.canvas.removeEventListener !== 'function') return;
      this.canvas.removeEventListener('contextlost', this._onContextLost, false);
      this.canvas.removeEventListener('contextrestored', this._onContextRestored, false);
      this.canvas.removeEventListener('webglcontextlost', this._onContextLost, false);
      this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored, false);
      this.canvas = null;
    }

    registerResource(id, priority, rebuilderFn, type = 'generic') {
      this.resourceRegistry.set(id, { priority, type, rebuilderFn });
      return this;
    }

    registerGPUResource(id, priority, rebuilderFn) {
      return this.registerResource(id, priority, rebuilderFn, 'gpu');
    }

    registerShader(id, compileFn) {
      return this.registerResource(id, 1, compileFn, 'shader');
    }

    registerBuffer(id, bufferFn) {
      return this.registerResource(id, 2, bufferFn, 'buffer');
    }

    registerTexture(id, textureFn) {
      return this.registerResource(id, 3, textureFn, 'texture');
    }

    registerOffscreenCanvas(id, offscreenFn) {
      return this.registerResource(id, 4, offscreenFn, 'offscreen');
    }

    unregisterResource(id) {
      this.resourceRegistry.delete(id);
    }

    unregisterGPUResource(id) {
      this.resourceRegistry.delete(id);
    }

    _onContextLost(e) {
      if (e && typeof e.preventDefault === 'function') {
        e.preventDefault(); // Command browser to restore hardware context
      }
      this.isContextLost = true;
      if (this.engine) {
        this.engine.isContextLost = true;
      }
      if (typeof window !== 'undefined' && window.NexoraSDK) {
        window.NexoraSDK.isGraphicsSuspended = true;
      }
      if (typeof this.onContextLostCallback === 'function') {
        try {
          this.onContextLostCallback(e, this.canvas, this.gl);
        } catch (err) {
          console.error('[GPUContextManager] onContextLostCallback error:', err);
        }
      }
    }

    _onContextRestored(e) {
      // Re-acquire WebGL or 2D context reference
      if (this.canvas) {
        try {
          const gl = this.canvas.getContext('webgl2') || this.canvas.getContext('webgl') || this.canvas.getContext('experimental-webgl');
          if (gl) this.gl = gl;
        } catch (_) {}

        // DPR re-compensation for Canvas 2D
        const ctx2d = this.canvas.getContext ? this.canvas.getContext('2d') : null;
        if (ctx2d && this.canvas.__nexoraCssW && this.canvas.__nexoraCssH) {
          const scaleX = this.canvas.width / this.canvas.__nexoraCssW;
          const scaleY = this.canvas.height / this.canvas.__nexoraCssH;
          if (typeof ctx2d.setTransform === 'function') {
            ctx2d.setTransform(scaleX, 0, 0, scaleY, 0, 0);
          }
        }
      }

      // Execute registered rebuilders in priority order (0 = Core Shaders -> 4 = Sprites)
      const sorted = Array.from(this.resourceRegistry.values()).sort((a, b) => a.priority - b.priority);
      for (const item of sorted) {
        try {
          if (typeof item.rebuilderFn === 'function') {
            item.rebuilderFn(this.canvas, this.gl);
          }
        } catch (err) {
          console.error(`[GPUContextManager] Resource rebuild failed (${item.type}):`, err);
        }
      }

      if (typeof this.onContextRestoredCallback === 'function') {
        try {
          this.onContextRestoredCallback(this.canvas, this.gl);
        } catch (err) {
          console.error('[GPUContextManager] onContextRestoredCallback error:', err);
        }
      }

      this.isContextLost = false;
      if (this.engine) {
        this.engine.isContextLost = false;
        // Reset timestamp & accumulator to eliminate massive physics jumps on restore
        this.engine.lastTimestamp = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this.engine.accumulator = 0;
      }
      if (typeof window !== 'undefined' && window.NexoraSDK) {
        window.NexoraSDK.isGraphicsSuspended = false;
      }
    }
  }

  class NexoraEngine {
    constructor(options = {}) {
      // Configuration
      this.targetFps = options.targetFps || 120; // 120Hz physics standard
      this.fixedStep = options.fixedStep || (1.0 / this.targetFps); // e.g. 0.008333s (~8.333ms)
      this.maxAccumulator = options.maxAccumulator || 0.1; // Max 100ms lag budget
      this.maxSubSteps = options.maxSubSteps || 12; // Prevent spiral of death (up to 12 x 8.33ms = 100ms)

      // Callbacks
      this.onFixedUpdate = options.fixedUpdate || options.onFixedUpdate || (() => {});
      this.onRender = options.render || options.onRender || (() => {});
      this.onSaveState = options.saveState || options.onSaveState || (() => {});
      this.onUpdate = options.update || options.onUpdate || null; // Optional variable update

      // Runtime State
      this.isRunning = false;
      this.isPaused = false;
      this.rafId = 0;
      this.lastTimestamp = 0;
      this.accumulator = 0;
      this.simTime = 0;
      this.frameCount = 0;
      this.fps = 0;
      this._fpsTimer = 0;
      this._fpsFrames = 0;

      // Context & GPU Lifecycle State
      this.isContextLost = false;
      this.canvas = options.canvas || null;
      this.gl = options.gl || null;
      this.gpuManager = new GPUContextManager({
        canvas: this.canvas,
        gl: this.gl,
        engine: this,
        onContextLost: options.onContextLost || null,
        onContextRestored: options.onContextRestored || null
      });

      // Bound Loop
      this._loop = this._loop.bind(this);
    }

    start() {
      if (this.isRunning) return;
      this.isRunning = true;
      this.lastTimestamp = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      this.accumulator = 0;
      const reqRaf = (typeof window !== 'undefined' && window.requestAnimationFrame)
        ? window.requestAnimationFrame.bind(window)
        : (typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : (cb) => setTimeout(() => cb(Date.now()), 16));
      this.rafId = reqRaf(this._loop);
    }

    stop() {
      this.isRunning = false;
      if (this.rafId) {
        const cancelRaf = (typeof window !== 'undefined' && window.cancelAnimationFrame)
          ? window.cancelAnimationFrame.bind(window)
          : (typeof cancelAnimationFrame !== 'undefined' ? cancelAnimationFrame : clearTimeout);
        cancelRaf(this.rafId);
        this.rafId = 0;
      }
    }

    attachCanvas(canvas, glOrCtx = null) {
      this.canvas = canvas;
      if (glOrCtx) this.gl = glOrCtx;
      this.gpuManager.attachCanvas(canvas, glOrCtx);
      return this;
    }

    detachCanvas() {
      this.canvas = null;
      this.gl = null;
      this.gpuManager.detachCanvas();
      return this;
    }

    registerGPUResource(id, priority, rebuilderFn) {
      this.gpuManager.registerGPUResource(id, priority, rebuilderFn);
      return this;
    }

    registerShader(id, compileFn) {
      this.gpuManager.registerShader(id, compileFn);
      return this;
    }

    registerBuffer(id, bufferFn) {
      this.gpuManager.registerBuffer(id, bufferFn);
      return this;
    }

    registerTexture(id, textureFn) {
      this.gpuManager.registerTexture(id, textureFn);
      return this;
    }

    registerOffscreenCanvas(id, offscreenFn) {
      this.gpuManager.registerOffscreenCanvas(id, offscreenFn);
      return this;
    }

    unregisterGPUResource(id) {
      this.gpuManager.unregisterGPUResource(id);
      return this;
    }

    pause() {
      this.isPaused = true;
    }

    resume() {
      if (!this.isPaused) return;
      this.isPaused = false;
      // Reset lastTimestamp on resume to prevent massive accumulator spike on tab wakeup
      this.lastTimestamp = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    }

    reset() {
      this.accumulator = 0;
      this.simTime = 0;
      this.frameCount = 0;
      this.lastTimestamp = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    }

    step(timestamp) {
      if (this.isPaused || this.isContextLost || (this.gpuManager && this.gpuManager.isContextLost)) return;

      const now = (typeof timestamp === 'number')
        ? timestamp
        : (typeof performance !== 'undefined' ? performance.now() : Date.now());

      if (this.lastTimestamp === 0) {
        this.lastTimestamp = now;
      }

      // Calculate raw frame delta in seconds
      let frameDelta = (now - this.lastTimestamp) / 1000.0;
      this.lastTimestamp = now;

      // Defend against negative delta (clock rollback) or NaN
      if (isNaN(frameDelta) || frameDelta < 0) frameDelta = 0;

      // Spiral-of-death guard: clamp max delta to prevent locking main thread
      if (frameDelta > this.maxAccumulator) {
        frameDelta = this.maxAccumulator;
      }

      this.accumulator += frameDelta;

      // Telemetry FPS Calculation
      this._fpsFrames++;
      this._fpsTimer += frameDelta;
      if (this._fpsTimer >= 1.0) {
        this.fps = Math.round((this._fpsFrames * 1.0) / this._fpsTimer);
        this._fpsFrames = 0;
        this._fpsTimer = 0;
      }

      // Optional unscaled variable frame update (for audio, UI transitions, or input polling)
      if (this.onUpdate) {
        this.onUpdate(frameDelta, now);
      }

      // Fixed Timestep Accumulator Loop (with microsecond epsilon to avoid floating-point jitter)
      const epsilon = 1e-6;
      let stepsTaken = 0;
      while (this.accumulator >= (this.fixedStep - epsilon) && stepsTaken < this.maxSubSteps) {
        // Snapshot previous state before advancing physics
        this.onSaveState();

        // Advance deterministic physics by exact fixed step
        this.onFixedUpdate(this.fixedStep, this.simTime);

        this.simTime += this.fixedStep;
        this.accumulator -= this.fixedStep;
        if (this.accumulator < 0) this.accumulator = 0;
        stepsTaken++;
      }

      // If accumulator is still overflowing after maxSubSteps, discard excess to break spiral
      if (stepsTaken >= this.maxSubSteps) {
        this.accumulator = 0;
      }

      // Calculate render interpolation factor alpha in range [0.0, 1.0)
      const alpha = Math.max(0.0, Math.min(1.0, this.accumulator / this.fixedStep));

      // Visual render pass with alpha blending
      this.onRender(alpha, frameDelta);
      this.frameCount++;
    }

    _loop(timestamp) {
      if (!this.isRunning) return;
      const reqRaf = (typeof window !== 'undefined' && window.requestAnimationFrame)
        ? window.requestAnimationFrame.bind(window)
        : (typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : (cb) => setTimeout(() => cb(Date.now()), 16));
      this.rafId = reqRaf(this._loop);

      this.step(timestamp);
    }
  }

  // ── Kinematics & Physics Helpers ──────────────────────────────────────────

  /**
   * Symplectic Euler (Semi-Implicit) Kinematics Integrator
   * Computes velocity first, then position using the updated velocity:
   * v_{n+1} = v_n + a * dt
   * x_{n+1} = x_n + v_{n+1} * dt
   *
   * Preserves phase space volume and avoids energy drift of Forward Euler.
   * Supports both 2D/3D vector objects and scalar numbers.
   */
  NexoraEngine.integrateVelocity = function(pos, vel, accel, dt) {
    if (typeof pos === 'object' && typeof vel === 'object') {
      const ax = (accel && typeof accel.x === 'number') ? accel.x : (typeof accel === 'number' ? accel : 0);
      const ay = (accel && typeof accel.y === 'number') ? accel.y : (typeof accel === 'number' ? accel : 0);
      vel.x = (vel.x || 0) + ax * dt;
      vel.y = (vel.y || 0) + ay * dt;
      if (typeof vel.z === 'number') {
        const az = (accel && typeof accel.z === 'number') ? accel.z : 0;
        vel.z += az * dt;
      }
      pos.x = (pos.x || 0) + vel.x * dt;
      pos.y = (pos.y || 0) + vel.y * dt;
      if (typeof pos.z === 'number' && typeof vel.z === 'number') {
        pos.z += vel.z * dt;
      }
      return { pos, vel };
    } else if (typeof pos === 'number' && typeof vel === 'number') {
      const a = typeof accel === 'number' ? accel : 0;
      const nextVel = vel + a * dt;
      const nextPos = pos + nextVel * dt;
      return { pos: nextPos, vel: nextVel };
    }
    return { pos, vel };
  };

  NexoraEngine.integrateSymplectic = NexoraEngine.integrateVelocity;

  /**
   * Continuous Framerate-Independent Exponential Damping
   * damp(current, target, lambda, dt) = target + (current - target) * exp(-lambda * dt)
   */
  NexoraEngine.damp = function(current, target, lambda, dt) {
    return target + (current - target) * Math.exp(-lambda * dt);
  };

  /**
   * Continuous Framerate-Independent Velocity Drag
   * drag(v, lambda, dt) = v * exp(-lambda * dt)
   */
  NexoraEngine.drag = function(velocity, lambda, dt) {
    return velocity * Math.exp(-lambda * dt);
  };

  /**
   * Linear Interpolation for alpha-blended rendering
   * lerp(prev, curr, alpha) = prev + (curr - prev) * alpha
   */
  NexoraEngine.lerp = function(prev, curr, alpha) {
    return prev + (curr - prev) * alpha;
  };

  // ── Global Export & SDK Integration ───────────────────────────────────────
  NexoraEngine.GPUContextManager = GPUContextManager;
  global.GPUContextManager = GPUContextManager;
  global.NexoraEngine = NexoraEngine;

  if (global.NexoraSDK) {
    global.NexoraSDK.engine = NexoraEngine;
    global.NexoraSDK.GPUContextManager = GPUContextManager;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = NexoraEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
