/**
 * NexoraPlay - Shared Empirical Headless Sandbox Engine
 *
 * Provides a standard headless DOM and Web sandbox for automated QA suites:
 * - Mock 2D and WebGL canvas surfaces (supporting getContext, roundRect, measureText, etc.)
 * - Mock Web Audio API context with state tracking and node mocks
 * - Mock DOM tree with querySelector, getElementById, classList, and event dispatching
 * - requestAnimationFrame frame stepping loop for deterministic time integration
 * - Safe iframe parent postMessage stubs
 *
 * Zero external dependencies — executes cleanly under native Node.js 18+.
 */

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { performance } from 'perf_hooks';

export class HeadlessSandbox {
  constructor(options = {}) {
    this.width = options.width || 1920;
    this.height = options.height || 1080;
    this.baseDir = options.baseDir || process.cwd();
    this.errors = [];
    this.logs = [];
    this.postMessages = [];
    this.parentPostMessages = [];
    this.activeIntervals = new Set();
    this.activeTimeouts = new Set();
    this.activeAudioContexts = [];
    this.rafCallbacks = new Map();
    this.rafCounter = 0;
    this.localStorageStore = new Map();
    this.eventListeners = new Map();
    this.mockGamepads = [];
    this.hapticVibrations = [];
    this.elementRegistry = new Map();

    this.mockCanvasContext2D = this.createCanvasContext2D({ width: this.width, height: this.height });

    this._onProcessUnhandledRejection = (reason) => {
      const msg = reason instanceof Error ? (reason.stack || reason.message) : String(reason);
      this.errors.push(`Unhandled Promise Rejection: ${msg}`);
    };
    process.on('unhandledRejection', this._onProcessUnhandledRejection);

    this.mockWebGLContext = {
      canvas: { width: this.width, height: this.height },
      isContextLost: () => this._webglLost || false,
      getExtension: (name) => {
        if (name === 'WEBGL_lose_context') {
          return {
            loseContext: () => {
              this._webglLost = true;
              const evt = { type: 'webglcontextlost', preventDefault: () => {} };
              if (this.mockWebGLContext.canvas && typeof this.mockWebGLContext.canvas.dispatchEvent === 'function') {
                this.mockWebGLContext.canvas.dispatchEvent(evt);
              }
              this.dispatchEvent(evt);
            },
            restoreContext: () => {
              this._webglLost = false;
              const evt = { type: 'webglcontextrestored', preventDefault: () => {} };
              if (this.mockWebGLContext.canvas && typeof this.mockWebGLContext.canvas.dispatchEvent === 'function') {
                this.mockWebGLContext.canvas.dispatchEvent(evt);
              }
              this.dispatchEvent(evt);
            }
          };
        }
        return null;
      },
      viewport: () => {},
      clear: () => {},
      clearColor: () => {},
      createTexture: () => ({ id: Math.random(), bound: false }),
      bindTexture: (target, tex) => { if (tex) tex.bound = true; },
      texImage2D: (target, level, internalformat, format, type, source) => {},
      texParameteri: (target, pname, param) => {},
      pixelStorei: (pname, param) => {},
      deleteTexture: (tex) => { if (tex) tex.bound = false; },
      activeTexture: (unit) => {}
    };
  }

  createCanvasContext2D(canvasEl) {
    const width = (canvasEl && canvasEl.width) || this.width;
    const height = (canvasEl && canvasEl.height) || this.height;
    const pixelBuffer = new Uint8ClampedArray(width * height * 4);

    return {
      canvas: canvasEl,
      globalAlpha: 1.0,
      globalCompositeOperation: 'source-over',
      fillStyle: '#000000',
      strokeStyle: '#000000',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      font: '10px sans-serif',
      textAlign: 'start',
      textBaseline: 'alphabetic',
      shadowColor: 'transparent',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      filter: 'none',
      _transformMatrix: [1, 0, 0, 1, 0, 0],
      _transformStack: [],

      save() {
        this._transformStack.push([...this._transformMatrix]);
      },
      restore() {
        if (this._transformStack.length > 0) {
          this._transformMatrix = this._transformStack.pop();
        }
      },
      scale(sx, sy) {
        this._transformMatrix[0] *= sx;
        this._transformMatrix[3] *= sy;
      },
      rotate(rad) {
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const [a, b, c, d, e, f] = this._transformMatrix;
        this._transformMatrix[0] = a * cos + c * sin;
        this._transformMatrix[1] = b * cos + d * sin;
        this._transformMatrix[2] = a * -sin + c * cos;
        this._transformMatrix[3] = b * -sin + d * cos;
      },
      translate(tx, ty) {
        this._transformMatrix[4] += tx;
        this._transformMatrix[5] += ty;
      },
      transform(a, b, c, d, e, f) {
        const [m0, m1, m2, m3, m4, m5] = this._transformMatrix;
        this._transformMatrix[0] = m0 * a + m2 * b;
        this._transformMatrix[1] = m1 * a + m3 * b;
        this._transformMatrix[2] = m0 * c + m2 * d;
        this._transformMatrix[3] = m1 * c + m3 * d;
        this._transformMatrix[4] = m0 * e + m2 * f + m4;
        this._transformMatrix[5] = m1 * e + m3 * f + m5;
      },
      setTransform(a, b, c, d, e, f) {
        if (typeof a === 'object' && a !== null) {
          this._transformMatrix = [a.a || 1, a.b || 0, a.c || 0, a.d || 1, a.e || 0, a.f || 0];
        } else if (a !== undefined) {
          this._transformMatrix = [a, b || 0, c || 0, d || 1, e || 0, f || 0];
        } else {
          this._transformMatrix = [1, 0, 0, 1, 0, 0];
        }
      },
      resetTransform() {
        this._transformMatrix = [1, 0, 0, 1, 0, 0];
      },
      beginPath: () => {},
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      arc: () => {},
      arcTo: () => {},
      ellipse: () => {},
      rect: () => {},
      fill: () => {},
      stroke: () => {},
      fillRect(x, y, w, h) {
        const startX = Math.max(0, Math.floor(x));
        const startY = Math.max(0, Math.floor(y));
        const endX = Math.min(width, Math.floor(x + w));
        const endY = Math.min(height, Math.floor(y + h));
        for (let py = startY; py < endY; py++) {
          for (let px = startX; px < endX; px++) {
            const idx = (py * width + px) * 4;
            pixelBuffer[idx + 3] = 255;
          }
        }
      },
      strokeRect: () => {},
      clearRect(x, y, w, h) {
        const startX = Math.max(0, Math.floor(x));
        const startY = Math.max(0, Math.floor(y));
        const endX = Math.min(width, Math.floor(x + w));
        const endY = Math.min(height, Math.floor(y + h));
        for (let py = startY; py < endY; py++) {
          for (let px = startX; px < endX; px++) {
            const idx = (py * width + px) * 4;
            pixelBuffer[idx + 3] = 0;
          }
        }
      },
      fillText: () => {},
      strokeText: () => {},
      measureText(text) {
        const str = String(text || '');
        const fontSizeMatch = (this.font || '').match(/(\d+)px/);
        const fontSize = fontSizeMatch ? parseInt(fontSizeMatch[1], 10) : 10;
        return { width: str.length * (fontSize * 0.6) };
      },
      drawImage: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
      createPattern: () => ({}),
      getImageData: (x, y, w, h) => ({
        width: w,
        height: h,
        data: pixelBuffer.slice(0, w * h * 4)
      }),
      putImageData: () => {},
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      roundRect: () => {},
      quadraticCurveTo: () => {},
      bezierCurveTo: () => {},
      setLineDash: () => {},
      getLineDash: () => []
    };
  }

  createContext(extraGlobals = {}) {
    const self = this;

    class MockAudioContext {
      constructor() {
        this.state = 'running';
        this.currentTime = 0;
        this.sampleRate = 44100;
        this.destination = {};
        self.activeAudioContexts.push(this);
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: {
            value: 440,
            setValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
            linearRampToValueAtTime: () => {}
          },
          connect: () => {},
          start: () => {},
          stop: () => {},
          disconnect: () => {}
        };
      }
      createGain() {
        return {
          gain: {
            value: 1.0,
            setValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
            linearRampToValueAtTime: () => {}
          },
          connect: () => {},
          disconnect: () => {}
        };
      }
      createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          Q: { setValueAtTime: () => {} },
          connect: () => {},
          disconnect: () => {}
        };
      }
      createBufferSource() {
        return {
          buffer: null,
          connect: () => {},
          start: () => {},
          stop: () => {},
          disconnect: () => {}
        };
      }
      createBuffer(channels, length, sampleRate) {
        return {
          getChannelData: () => new Float32Array(length)
        };
      }
      resume() {
        this.state = 'running';
        return Promise.resolve();
      }
      suspend() {
        this.state = 'suspended';
        return Promise.resolve();
      }
      close() {
        this.state = 'closed';
        return Promise.resolve();
      }
    }

    class MockImageBitmap {
      constructor(width = 64, height = 64) {
        this.width = width;
        this.height = height;
        this.isClosed = false;
      }
      close() {
        this.isClosed = true;
        this.width = 0;
        this.height = 0;
      }
    }

    class MockOffscreenCanvas {
      constructor(width = 300, height = 150) {
        this.width = width;
        this.height = height;
        this._context2D = null;
      }
      getContext(type) {
        if (type === '2d') {
          if (!this._context2D) {
            this._context2D = self.createCanvasContext2D(this);
          }
          return this._context2D;
        }
        return null;
      }
      transferToImageBitmap() {
        return new MockImageBitmap(this.width, this.height);
      }
    }

    class MockImage {
      constructor(width, height) {
        this.width = width || 0;
        this.height = height || 0;
        this.naturalWidth = width || 160;
        this.naturalHeight = height || 160;
        this.complete = true;
        this.src = '';
        this.crossOrigin = null;
        this.decoding = 'auto';
        this.dataset = {};
        this.classList = {
          classes: new Set(),
          add: (...cls) => cls.forEach(c => this.classList.classes.add(c)),
          remove: (...cls) => cls.forEach(c => this.classList.classes.delete(c)),
          contains: (c) => this.classList.classes.has(c)
        };
        this._listeners = new Map();
      }
      addEventListener(evt, fn) {
        if (!this._listeners.has(evt)) this._listeners.set(evt, []);
        this._listeners.get(evt).push(fn);
      }
      removeEventListener(evt, fn) {
        const list = this._listeners.get(evt);
        if (list) {
          const idx = list.indexOf(fn);
          if (idx !== -1) list.splice(idx, 1);
        }
      }
      decode() {
        this.complete = true;
        return Promise.resolve();
      }
    }

    const mockDocument = {
      title: 'Nexora Portal Sandbox',
      createElement: (tag) => {
        let elId = '';
        const el = {
          tagName: tag.toUpperCase(),
          style: {},
          attributes: {},
          setAttribute: (k, v) => {
            el.attributes[k] = String(v);
            if (k === 'id') {
              el.id = String(v);
            }
          },
          getAttribute: (k) => el.attributes[k] || null,
          hasAttribute: (k) => k in el.attributes,
          removeAttribute: (k) => { delete el.attributes[k]; },
          classList: {
            classes: new Set(),
            add: (...cls) => cls.forEach(c => el.classList.classes.add(c)),
            remove: (...cls) => cls.forEach(c => el.classList.classes.delete(c)),
            toggle: (c, force) => {
              if (force === undefined) {
                if (el.classList.classes.has(c)) el.classList.classes.delete(c);
                else el.classList.classes.add(c);
              } else if (force) el.classList.classes.add(c);
              else el.classList.classes.delete(c);
            },
            contains: (c) => el.classList.classes.has(c)
          },
          children: [],
          appendChild: (c) => { el.children.push(c); return c; },
          removeChild: (c) => {
            const idx = el.children.indexOf(c);
            if (idx >= 0) el.children.splice(idx, 1);
            return c;
          },
          querySelector: (sel) => mockDocument.querySelector(sel),
          querySelectorAll: (sel) => mockDocument.querySelectorAll(sel),
          getBoundingClientRect: () => ({
            width: el.width || 100,
            height: el.height || 100,
            top: 0,
            left: 0,
            right: el.width || 100,
            bottom: el.height || 100
          }),
          addEventListener: (evt, handler) => self.addEventListener(evt, handler),
          removeEventListener: (evt, handler) => self.removeEventListener(evt, handler),
          dispatchEvent: (evt) => self.dispatchEvent(evt)
        };

        Object.defineProperty(el, 'id', {
          get: () => elId,
          set: (val) => {
            elId = String(val);
            if (val) {
              self.elementRegistry.set(String(val), el);
            }
          },
          configurable: true,
          enumerable: true
        });

        if (tag.toLowerCase() === 'canvas') {
          el.width = self.width;
          el.height = self.height;
          let activeContextType = null;
          let context2D = null;
          let contextGL = null;
          el.getContext = (type) => {
            const isGl = typeof type === 'string' && type.includes('webgl');
            const targetType = isGl ? 'webgl' : (type === '2d' ? '2d' : type);
            if (activeContextType && activeContextType !== targetType) {
              return null; // Enforce HTML5 spec: mutually exclusive context types
            }
            activeContextType = targetType;
            if (isGl) {
              if (!contextGL) {
                contextGL = Object.assign({}, self.mockWebGLContext, {
                  canvas: el,
                  isContextLost: () => self._webglLost || false,
                  getExtension: (name) => {
                    if (name === 'WEBGL_lose_context') {
                      return {
                        loseContext: () => {
                          self._webglLost = true;
                          const evt = { type: 'webglcontextlost', preventDefault: () => {} };
                          if (typeof el.dispatchEvent === 'function') {
                            el.dispatchEvent(evt);
                          }
                          self.dispatchEvent(evt);
                        },
                        restoreContext: () => {
                          self._webglLost = false;
                          const evt = { type: 'webglcontextrestored', preventDefault: () => {} };
                          if (typeof el.dispatchEvent === 'function') {
                            el.dispatchEvent(evt);
                          }
                          self.dispatchEvent(evt);
                        }
                      };
                    }
                    return null;
                  }
                });
              }
              return contextGL;
            }
            if (!context2D) {
              context2D = self.createCanvasContext2D(el);
            }
            return context2D;
          };
          el.toDataURL = (mime) => `data:${mime || 'image/png'};base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==`;
        }
        if (tag.toLowerCase() === 'img') {
          el.complete = true;
          el.naturalWidth = 160;
          el.naturalHeight = 160;
          el.decode = () => Promise.resolve();
        }
        return el;
      },
      getElementById: (id) => {
        if (!id) return null;
        if (self.elementRegistry.has(id)) {
          return self.elementRegistry.get(id);
        }
        const idLower = String(id || '').toLowerCase();
        let el;
        if (idLower.includes('canvas') || idLower === 'c' || idLower === 'gc' || idLower === 'board' || idLower === 'game' || idLower === 'gamearea') {
          el = mockDocument.createElement('canvas');
        } else {
          el = mockDocument.createElement('div');
        }
        el.id = id;
        self.elementRegistry.set(id, el);
        return el;
      },
      querySelector: (sel) => {
        if (!sel) return null;
        if (self.elementRegistry.has(sel)) {
          return self.elementRegistry.get(sel);
        }
        if (sel.startsWith('#')) {
          const id = sel.slice(1);
          return mockDocument.getElementById(id);
        }
        const selLower = String(sel || '').toLowerCase();
        let el;
        if (selLower.includes('canvas') || selLower === '#c' || selLower === '#gc' || selLower === '#board') {
          el = mockDocument.getElementById('canvas');
        } else {
          el = mockDocument.createElement('div');
          self.elementRegistry.set(sel, el);
        }
        return el;
      },
      querySelectorAll: (sel) => [mockDocument.querySelector(sel)],
      addEventListener: (evt, handler) => self.addEventListener(evt, handler),
      removeEventListener: (evt, handler) => self.removeEventListener(evt, handler),
      dispatchEvent: (evt) => self.dispatchEvent(evt),
      head: { appendChild: () => {}, querySelector: () => null },
      body: {
        appendChild: () => {},
        style: {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {} }
      },
      scrollingElement: { scrollLeft: 0, scrollTop: 0 }
    };

    const mockWindow = {
      innerWidth: self.width,
      innerHeight: self.height,
      devicePixelRatio: 1,
      _mockGamepads: self.mockGamepads,
      _hapticVibrations: self.hapticVibrations,
      navigator: {
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
        maxTouchPoints: 5,
        platform: 'Win32',
        getGamepads: () => (self.context && self.context._mockGamepads) || self.mockGamepads || [],
        vibrate: (pattern) => {
          self.hapticVibrations.push(pattern);
          if (self.context && self.context._hapticVibrations && self.context._hapticVibrations !== self.hapticVibrations) {
            self.context._hapticVibrations.push(pattern);
          }
          return true;
        }
      },
      document: mockDocument,
      AudioContext: MockAudioContext,
      webkitAudioContext: MockAudioContext,
      localStorage: {
        getItem: (k) => (self.localStorageStore.has(k) ? self.localStorageStore.get(k) : null),
        setItem: (k, v) => { self.localStorageStore.set(k, String(v)); },
        removeItem: (k) => { self.localStorageStore.delete(k); },
        clear: () => { self.localStorageStore.clear(); },
        key: (i) => Array.from(self.localStorageStore.keys())[i] || null,
        get length() { return self.localStorageStore.size; }
      },
      addEventListener: (evt, handler) => self.addEventListener(evt, handler),
      removeEventListener: (evt, handler) => self.removeEventListener(evt, handler),
      dispatchEvent: (evt) => self.dispatchEvent(evt),
      postMessage: (msg, targetOrigin) => {
        self.postMessages.push(msg);
        self.dispatchEvent({ type: 'message', data: msg, origin: targetOrigin || '*' });
      },
      parent: {
        postMessage: (msg, targetOrigin) => {
          self.parentPostMessages.push(msg);
        }
      },
      requestAnimationFrame: (cb) => {
        const id = ++self.rafCounter;
        self.rafCallbacks.set(id, cb);
        return id;
      },
      cancelAnimationFrame: (id) => {
        self.rafCallbacks.delete(id);
      },
      setInterval: (fn, delay, ...args) => {
        const id = setInterval(fn, delay, ...args);
        self.activeIntervals.add(id);
        return id;
      },
      clearInterval: (id) => {
        clearInterval(id);
        self.activeIntervals.delete(id);
      },
      setTimeout: (fn, delay, ...args) => {
        const id = setTimeout(fn, delay, ...args);
        self.activeTimeouts.add(id);
        return id;
      },
      clearTimeout: (id) => {
        clearTimeout(id);
        self.activeTimeouts.delete(id);
      },
      performance: {
        now: () => performance.now()
      },
      console: {
        log: (...args) => self.logs.push({ level: 'log', text: args.join(' ') }),
        info: (...args) => self.logs.push({ level: 'info', text: args.join(' ') }),
        warn: (...args) => self.logs.push({ level: 'warn', text: args.join(' ') }),
        error: (...args) => {
          const text = args.join(' ');
          self.logs.push({ level: 'error', text });
          self.errors.push(text);
        }
      },
      Math,
      Date,
      JSON,
      parseInt,
      parseFloat,
      isNaN,
      isFinite,
      Uint8Array,
      Float32Array,
      Uint8ClampedArray,
      Array,
      Object,
      String,
      Number,
      Boolean,
      Set,
      Map,
      ImageBitmap: MockImageBitmap,
      OffscreenCanvas: MockOffscreenCanvas,
      Image: MockImage,
      createImageBitmap: (source, ...args) => {
        const w = (source && (source.width || source.naturalWidth)) || 64;
        const h = (source && (source.height || source.naturalHeight)) || 64;
        return Promise.resolve(new MockImageBitmap(w, h));
      },
      requestIdleCallback: (cb, opts) => setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 50 }), 0),
      cancelIdleCallback: (id) => clearTimeout(id)
    };

    mockWindow.window = mockWindow;
    mockWindow.self = mockWindow;
    mockDocument.defaultView = mockWindow;

    const context = vm.createContext(Object.assign(mockWindow, extraGlobals));
    this.context = context;
    return context;
  }

  addEventListener(type, handler) {
    if (!this.eventListeners.has(type)) {
      this.eventListeners.set(type, new Set());
    }
    this.eventListeners.get(type).add(handler);
  }

  removeEventListener(type, handler) {
    if (this.eventListeners.has(type)) {
      this.eventListeners.get(type).delete(handler);
    }
  }

  dispatchEvent(evt) {
    const handlers = this.eventListeners.get(evt.type);
    if (handlers) {
      for (const h of handlers) {
        try {
          if (typeof h === 'function') h(evt);
          else if (h && typeof h.handleEvent === 'function') h.handleEvent(evt);
        } catch (err) {
          this.errors.push(`Event handler error (${evt.type}): ${err.message}`);
        }
      }
    }
  }

  stepFrames(count = 10, dt = 16.66, jitterPattern = null) {
    let currentTime = performance.now();
    for (let f = 0; f < count; f++) {
      const callbacks = Array.from(this.rafCallbacks.entries());
      this.rafCallbacks.clear();
      // Support variable multi-rate stepping (60Hz = 16.66ms, 120Hz = 8.33ms, 144Hz = 6.94ms, and jitter/lag patterns)
      let stepDt = (typeof dt === 'number') ? dt : 16.66;
      if (Array.isArray(jitterPattern) && jitterPattern.length > 0) {
        stepDt = jitterPattern[f % jitterPattern.length];
      } else if (Array.isArray(dt) && dt.length > 0) {
        stepDt = dt[f % dt.length];
      } else if (typeof dt === 'function') {
        stepDt = dt(f);
      }
      currentTime += stepDt;
      for (const [id, cb] of callbacks) {
        try {
          cb(currentTime);
        } catch (err) {
          this.errors.push(`RAF Callback error: ${err.message}`);
        }
      }
    }
  }

  addMockGamepad(padOptions = {}) {
    const pad = {
      id: padOptions.id || 'Standard Gamepad (Xbox 360)',
      index: padOptions.index !== undefined ? padOptions.index : this.mockGamepads.length,
      connected: padOptions.connected !== undefined ? padOptions.connected : true,
      mapping: 'standard',
      timestamp: performance.now(),
      axes: padOptions.axes || [0, 0, 0, 0],
      buttons: (padOptions.buttons || Array(17).fill(0)).map(b => (typeof b === 'object' ? b : { pressed: !!b, value: b ? 1.0 : 0.0 })),
      vibrationActuator: {
        type: 'dual-rumble',
        playEffect: (effectType, params) => {
          const rec = { type: effectType, ...params };
          this.hapticVibrations.push(rec);
          if (this.context && this.context._hapticVibrations && this.context._hapticVibrations !== this.hapticVibrations) {
            this.context._hapticVibrations.push(rec);
          }
          return Promise.resolve('complete');
        },
        reset: () => Promise.resolve('complete')
      }
    };
    this.mockGamepads.push(pad);
    if (this.context && this.context._mockGamepads && this.context._mockGamepads !== this.mockGamepads) {
      this.context._mockGamepads.push(pad);
    }
    return pad;
  }

  destroy() {
    for (const id of this.activeIntervals) clearInterval(id);
    for (const id of this.activeTimeouts) clearTimeout(id);
    this.activeIntervals.clear();
    this.activeTimeouts.clear();
    this.rafCallbacks.clear();
    this.elementRegistry.clear();
    if (this._onProcessUnhandledRejection) {
      process.removeListener('unhandledRejection', this._onProcessUnhandledRejection);
    }
  }
}

export function extractScripts(htmlContent, baseDir = process.cwd()) {
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  const scripts = [];
  let match;
  while ((match = scriptRegex.exec(htmlContent)) !== null) {
    const attrs = match[1];
    const inlineCode = match[2].trim();
    const srcMatch = attrs.match(/\bsrc=["']([^"']+)["']/i);
    if (srcMatch) {
      const srcPath = srcMatch[1];
      let resolved;
      if (srcPath.startsWith('/')) {
        resolved = path.join(process.cwd(), srcPath.replace(/^\//, ''));
      } else {
        resolved = path.resolve(baseDir, srcPath);
      }
      if (!fs.existsSync(resolved)) {
        const alt = path.join(process.cwd(), srcPath);
        if (fs.existsSync(alt)) resolved = alt;
      }
      if (fs.existsSync(resolved)) {
        try {
          const code = fs.readFileSync(resolved, 'utf-8');
          scripts.push(code);
        } catch (_) {}
      }
    } else if (inlineCode.length > 0) {
      scripts.push(inlineCode);
    }
  }
  return scripts;
}

export function extractScriptsWithSources(htmlContent, baseDir = process.cwd()) {
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  const scripts = [];
  let match;
  while ((match = scriptRegex.exec(htmlContent)) !== null) {
    const attrs = match[1];
    const inlineCode = match[2].trim();
    const srcMatch = attrs.match(/\bsrc=["']([^"']+)["']/i);
    if (srcMatch) {
      const srcPath = srcMatch[1];
      let resolved;
      if (srcPath.startsWith('/')) {
        resolved = path.join(process.cwd(), srcPath.replace(/^\//, ''));
      } else {
        resolved = path.resolve(baseDir, srcPath);
      }
      if (!fs.existsSync(resolved)) {
        const alt = path.join(process.cwd(), srcPath);
        if (fs.existsSync(alt)) resolved = alt;
      }
      if (fs.existsSync(resolved)) {
        try {
          const code = fs.readFileSync(resolved, 'utf-8');
          scripts.push({ filename: path.basename(resolved), code, src: srcPath });
        } catch (_) {}
      }
    } else if (inlineCode.length > 0) {
      scripts.push({ filename: 'inline_script.js', code: inlineCode, src: null });
    }
  }
  return scripts;
}
