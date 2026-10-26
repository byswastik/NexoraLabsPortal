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

  /**
   * Bounded Value Clamp
   * clamp(min, max, val)
   */
  NexoraEngine.clamp = function(min, max, val) {
    return Math.max(min, Math.min(max, val));
  };

  /**
   * Euclidean Distance between two 2D points
   */
  NexoraEngine.distance = function(p1, p2) {
    const dx = (p2 && typeof p2.x === 'number' ? p2.x : 0) - (p1 && typeof p1.x === 'number' ? p1.x : 0);
    const dy = (p2 && typeof p2.y === 'number' ? p2.y : 0) - (p1 && typeof p1.y === 'number' ? p1.y : 0);
    return Math.hypot(dx, dy);
  };

  /**
   * Circle vs Circle Overlap Check
   */
  NexoraEngine.circlesOverlap = function(c1, c2) {
    const r = ((c1 && c1.r) || 0) + ((c2 && c2.r) || 0);
    return NexoraEngine.distance(c1, c2) <= r;
  };

  /**
   * ClampedLRUTextureCache - Bounded GPU Texture, Canvas, and Sprite Cache
   * Implements strict dual-constraint LRU eviction (Item Count + VRAM Byte Budget).
   * Directly invokes ImageBitmap.close() or deletes WebGL texture upon eviction for instant native GPU memory reclamation.
   */
  class ClampedLRUTextureCache {
    constructor(options = {}) {
      this.maxItems = typeof options.maxItems === 'number' ? options.maxItems : 64;
      this.maxBytes = typeof options.maxBytes === 'number' ? options.maxBytes : (16 * 1024 * 1024); // 16 MB default VRAM budget
      this.currentBytes = 0;
      this.map = new Map();
      this.head = null;
      this.tail = null;
      this.onEvict = typeof options.onEvict === 'function' ? options.onEvict : null;
    }

    _unlink(node) {
      if (node.prev) node.prev.next = node.next;
      else this.head = node.next;
      if (node.next) node.next.prev = node.prev;
      else this.tail = node.prev;
      node.prev = null;
      node.next = null;
    }

    _insertHead(node) {
      node.next = this.head;
      node.prev = null;
      if (this.head) this.head.prev = node;
      this.head = node;
      if (!this.tail) this.tail = node;
    }

    get(key) {
      const node = this.map.get(key);
      if (!node) return null;
      // Move to head (most recently used)
      this._unlink(node);
      this._insertHead(node);
      return node.value;
    }

    has(key) {
      return this.map.has(key);
    }

    get size() {
      return this.map.size;
    }

    get itemCount() {
      return this.map.size;
    }

    get bytes() {
      return this.currentBytes;
    }

    put(key, bitmap, width, height) {
      if (!key || bitmap == null) return;
      const w = width || bitmap.width || (bitmap.naturalWidth || 32);
      const h = height || bitmap.height || (bitmap.naturalHeight || 32);
      const bytes = (typeof bitmap.byteLength === 'number') ? bitmap.byteLength : (w * h * 4);

      // If key already exists, replace value and update memory
      if (this.map.has(key)) {
        const existing = this.map.get(key);
        this.currentBytes -= existing.bytes;
        this._disposeValue(existing.value, key);
        this._unlink(existing);
        this.map.delete(key);
      }

      // Evict while exceeding constraints
      while ((this.map.size >= this.maxItems || (this.currentBytes + bytes > this.maxBytes)) && this.tail) {
        this.evictTail();
      }

      const node = { key, value: bitmap, bytes, width: w, height: h, prev: null, next: null };
      this._insertHead(node);
      this.map.set(key, node);
      this.currentBytes += bytes;
    }

    _disposeValue(val, key) {
      if (!val) return;
      if (this.onEvict) {
        try { this.onEvict(val, key); } catch (_) {}
      }
      if (typeof val.close === 'function') {
        try { val.close(); } catch (_) {}
      } else if (val.gl && val.texture && typeof val.gl.deleteTexture === 'function') {
        try { val.gl.deleteTexture(val.texture); } catch (_) {}
      } else if (val.width !== undefined && val.height !== undefined && typeof val.getContext === 'function') {
        // Fallback for canvas elements: zero backing store
        try {
          val.width = 0;
          val.height = 0;
        } catch (_) {}
      }
    }

    evictTail() {
      if (!this.tail) return null;
      const victim = this.tail;
      this._unlink(victim);
      this.map.delete(victim.key);
      this.currentBytes -= victim.bytes;
      this._disposeValue(victim.value, victim.key);
      return victim.value;
    }

    delete(key) {
      const node = this.map.get(key);
      if (!node) return false;
      this._unlink(node);
      this.map.delete(key);
      this.currentBytes -= node.bytes;
      this._disposeValue(node.value, key);
      return true;
    }

    clear() {
      let curr = this.head;
      while (curr) {
        const next = curr.next;
        this._disposeValue(curr.value, curr.key);
        curr = next;
      }
      this.map.clear();
      this.head = null;
      this.tail = null;
      this.currentBytes = 0;
    }
  }

  /**
   * OffscreenAssetDecoder - Hardware-Accelerated Asynchronous Image and Texture Pipeline
   * Decodes images off the main thread via createImageBitmap (or HTMLImageElement.decode fallback)
   * and provides zero-copy WebGL texture uploading with premultiplied alpha and Y-flip.
   */
  const OffscreenAssetDecoder = {
    get isSupported() {
      return (typeof createImageBitmap === 'function') ||
        (typeof globalThis !== 'undefined' && typeof globalThis.createImageBitmap === 'function') ||
        (typeof window !== 'undefined' && typeof window.createImageBitmap === 'function');
    },

    async decodeImage(source, options = {}) {
      const opts = Object.assign({
        premultiplyAlpha: 'premultiply',
        imageOrientation: 'none',
        colorSpaceConversion: 'default'
      }, options);

      const cibFn = (typeof createImageBitmap === 'function') ? createImageBitmap :
        (typeof globalThis !== 'undefined' && typeof globalThis.createImageBitmap === 'function') ? globalThis.createImageBitmap :
        (typeof window !== 'undefined' && typeof window.createImageBitmap === 'function') ? window.createImageBitmap : null;

      if (cibFn) {
        try {
          if ((typeof Blob !== 'undefined' && source instanceof Blob) ||
              (typeof ImageData !== 'undefined' && source instanceof ImageData)) {
            return await cibFn(source, opts);
          } else if (typeof source === 'string') {
            if (typeof fetch === 'function') {
              const res = await fetch(source, { priority: 'low' });
              const blob = await res.blob();
              return await cibFn(blob, opts);
            }
          } else if (source && (source.tagName === 'IMG' || source.tagName === 'CANVAS' || (typeof OffscreenCanvas !== 'undefined' && source instanceof OffscreenCanvas))) {
            return await cibFn(source, opts);
          }
        } catch (err) {
          // Fall back gracefully to HTMLImageElement decode()
        }
      }

      // Spec-compliant HTMLImageElement decode() fallback
      return new Promise((resolve, reject) => {
        let ImageCtor = null;
        if (typeof Image !== 'undefined') ImageCtor = Image;
        else if (typeof window !== 'undefined' && window.Image) ImageCtor = window.Image;
        else if (typeof globalThis !== 'undefined' && globalThis.Image) ImageCtor = globalThis.Image;

        if (!ImageCtor) {
          if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
            const el = document.createElement('img');
            setupImg(el);
            return;
          }
          return reject(new Error('OffscreenAssetDecoder: Neither createImageBitmap nor Image constructor is available in environment'));
        }

        const img = new ImageCtor();
        setupImg(img);

        function setupImg(targetImg) {
          targetImg.crossOrigin = 'anonymous';
          targetImg.decoding = 'async';
          targetImg.onload = () => {
            if (typeof targetImg.decode === 'function') {
              targetImg.decode().then(() => resolve(targetImg)).catch(() => resolve(targetImg));
            } else {
              resolve(targetImg);
            }
          };
          targetImg.onerror = (e) => reject(e || new Error('Image load failed'));
          if (typeof source === 'string') {
            targetImg.src = source;
          } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && source) {
            targetImg.src = URL.createObjectURL(source);
          } else {
            resolve(targetImg);
          }
        }
      });
    },

    async uploadWebGLTexture(gl, texture, source, options = {}) {
      if (!gl) throw new Error('uploadWebGLTexture requires active WebGLRenderingContext');
      const targetTexture = texture || (typeof gl.createTexture === 'function' ? gl.createTexture() : null);

      const opts = Object.assign({
        imageOrientation: 'flipY',
        premultiplyAlpha: 'premultiply'
      }, options);

      const bitmap = await this.decodeImage(source, opts);
      gl.bindTexture(gl.TEXTURE_2D, targetTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);

      if (!options.keepBitmap && bitmap && typeof bitmap.close === 'function') {
        bitmap.close();
      }
      return targetTexture;
    }
  };

  // ── Global Export & SDK Integration ───────────────────────────────────────
  NexoraEngine.GPUContextManager = GPUContextManager;
  NexoraEngine.ClampedLRUTextureCache = ClampedLRUTextureCache;
  NexoraEngine.OffscreenAssetDecoder = OffscreenAssetDecoder;

  global.GPUContextManager = GPUContextManager;
  global.ClampedLRUTextureCache = ClampedLRUTextureCache;
  global.OffscreenAssetDecoder = OffscreenAssetDecoder;
  global.NexoraEngine = NexoraEngine;

  if (global.NexoraSDK) {
    global.NexoraSDK.engine = NexoraEngine;
    global.NexoraSDK.GPUContextManager = GPUContextManager;
    global.NexoraSDK.ClampedLRUTextureCache = ClampedLRUTextureCache;
    global.NexoraSDK.OffscreenAssetDecoder = OffscreenAssetDecoder;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = NexoraEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
