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
    this.htmlSource = typeof options.html === 'string' ? options.html : null;
    if (
      !this.htmlSource &&
      options.baseDir &&
      path.resolve(options.baseDir) !== path.resolve(process.cwd()) &&
      options.autoLoadHtml !== false
    ) {
      const candidateHtml = path.join(options.baseDir, 'index.html');
      if (fs.existsSync(candidateHtml)) {
        try {
          this.htmlSource = fs.readFileSync(candidateHtml, 'utf8');
        } catch (_) {}
      }
    }
    this.explicitElements = options.elements || null;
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
    this.domElements = [];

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
      clip: () => {},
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
            linearRampToValueAtTime: () => {},
            setTargetAtTime: () => {},
            cancelScheduledValues: () => {}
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
            linearRampToValueAtTime: () => {},
            setTargetAtTime: () => {},
            cancelScheduledValues: () => {}
          },
          connect: () => {},
          disconnect: () => {}
        };
      }
      createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: {
            value: 350,
            setValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
            linearRampToValueAtTime: () => {},
            setTargetAtTime: () => {},
            cancelScheduledValues: () => {}
          },
          Q: { value: 1, setValueAtTime: () => {} },
          gain: { value: 0, setValueAtTime: () => {} },
          connect: () => {},
          disconnect: () => {}
        };
      }
      createDynamicsCompressor() {
        return {
          threshold: { value: -24, setValueAtTime: () => {} },
          knee: { value: 30, setValueAtTime: () => {} },
          ratio: { value: 12, setValueAtTime: () => {} },
          attack: { value: 0.003, setValueAtTime: () => {} },
          release: { value: 0.25, setValueAtTime: () => {} },
          connect: () => {},
          disconnect: () => {}
        };
      }
      createStereoPanner() {
        return {
          pan: { value: 0, setValueAtTime: () => {} },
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

    const parseCompoundSelector = (compound) => {
      let rest = compound.trim();
      const notClauses = [];
      rest = rest.replace(/:not\(([^)]+)\)/g, (_, inner) => {
        notClauses.push(inner.trim());
        return '';
      });
      // Strip remaining pseudo-classes such as :first-child / :nth-child(...)
      rest = rest.replace(/:[a-zA-Z-]+(?:\([^)]*\))?/g, '');

      const attrs = [];
      rest = rest.replace(/\[([^\]]+)\]/g, (_, expr) => {
        const eqIdx = expr.indexOf('=');
        if (eqIdx === -1) {
          attrs.push({ name: expr.trim(), op: null, val: null });
        } else {
          const opMatch = expr.match(/^([a-zA-Z0-9_:-]+)\s*([*^$|~]?=)\s*(.*)$/);
          if (opMatch) {
            let val = opMatch[3].trim();
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
              val = val.slice(1, -1);
            }
            attrs.push({ name: opMatch[1], op: opMatch[2], val });
          }
        }
        return '';
      });

      let idMatch = null;
      rest = rest.replace(/#([a-zA-Z0-9_-]+)/g, (_, idVal) => {
        idMatch = idVal;
        return '';
      });

      const classes = [];
      rest = rest.replace(/\.([a-zA-Z0-9_-]+)/g, (_, clsVal) => {
        classes.push(clsVal);
        return '';
      });

      const tag = rest.trim();
      return { tag: tag && tag !== '*' ? tag.toUpperCase() : null, id: idMatch, classes, attrs, notClauses };
    };

    const matchesCompound = (el, parsed) => {
      if (!el || !el.tagName) return false;
      if (parsed.tag && el.tagName !== parsed.tag) return false;
      if (parsed.id && el.id !== parsed.id) return false;
      for (const cls of parsed.classes) {
        if (!el.classList || !el.classList.contains(cls)) return false;
      }
      for (const attr of parsed.attrs) {
        const has = el.hasAttribute ? el.hasAttribute(attr.name) : (attr.name in (el.attributes || {}));
        if (!has) return false;
        if (attr.op !== null) {
          const actual = String(el.getAttribute ? (el.getAttribute(attr.name) || '') : (el.attributes?.[attr.name] || ''));
          if (attr.op === '=' && actual !== attr.val) return false;
          if (attr.op === '*=' && !actual.includes(attr.val)) return false;
          if (attr.op === '^=' && !actual.startsWith(attr.val)) return false;
          if (attr.op === '$=' && !actual.endsWith(attr.val)) return false;
          if (attr.op === '~=' && !actual.split(/\s+/).includes(attr.val)) return false;
        }
      }
      for (const notSel of parsed.notClauses) {
        if (matchesSelector(el, notSel)) return false;
      }
      return true;
    };

    const matchesSelector = (el, selector) => {
      if (!el || !selector || typeof selector !== 'string') return false;
      const groups = selector.split(',').map(s => s.trim()).filter(Boolean);
      for (const group of groups) {
        // Tokenize descendant (' ') and direct child ('>') combinators
        const tokens = group.replace(/\s*>\s*/g, ' > ').trim().split(/\s+/);
        if (tokens.length === 0) continue;
        const lastToken = tokens[tokens.length - 1];
        if (lastToken === '>') continue;
        if (!matchesCompound(el, parseCompoundSelector(lastToken))) continue;

        let ok = true;
        let cur = el;
        let idx = tokens.length - 2;
        while (idx >= 0) {
          const tok = tokens[idx];
          if (tok === '>') {
            idx--;
            if (idx < 0) { ok = false; break; }
            const parentReq = parseCompoundSelector(tokens[idx]);
            cur = cur._parent || null;
            if (!cur || !matchesCompound(cur, parentReq)) { ok = false; break; }
            idx--;
          } else {
            const ancReq = parseCompoundSelector(tok);
            let p = cur._parent || null;
            let matchedAnc = false;
            while (p) {
              if (matchesCompound(p, ancReq)) {
                matchedAnc = true;
                cur = p;
                break;
              }
              p = p._parent || null;
            }
            if (!matchedAnc) { ok = false; break; }
            idx--;
          }
        }
        if (ok) return true;
      }
      return false;
    };

    const collectSubtree = (rootEl, out = []) => {
      if (!rootEl || !Array.isArray(rootEl.children)) return out;
      for (const child of rootEl.children) {
        out.push(child);
        collectSubtree(child, out);
      }
      return out;
    };

    const getSearchPool = (rootEl = null) => {
      if (rootEl) return collectSubtree(rootEl, []);
      const seen = new Set();
      const pool = [];
      for (const el of self.domElements) {
        if (!seen.has(el)) {
          seen.add(el);
          pool.push(el);
        }
      }
      for (const el of self.elementRegistry.values()) {
        if (!seen.has(el)) {
          seen.add(el);
          pool.push(el);
        }
      }
      return pool;
    };

    const mockDocument = {
      title: 'Nexora Portal Sandbox',
      hidden: false,
      visibilityState: 'visible',
      createElement: (tag) => {
        let elId = '';
        let _text = '';
        const el = {
          tagName: String(tag || 'div').toUpperCase(),
          style: {},
          dataset: {},
          attributes: {},
          value: '',
          disabled: false,
          clientWidth: self.width,
          clientHeight: self.height,
          offsetWidth: self.width,
          offsetHeight: self.height,
          _parent: null,
          setAttribute: (k, v) => {
            const strVal = String(v);
            el.attributes[k] = strVal;
            if (k === 'id') {
              el.id = strVal;
            } else if (k === 'class') {
              el.classList.classes = new Set(strVal.split(/\s+/).filter(Boolean));
            } else if (k.startsWith('data-')) {
              const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
              el.dataset[camel] = strVal;
            } else if (k === 'value') {
              el.value = strVal;
            } else if (k === 'disabled') {
              el.disabled = true;
            } else if ((k === 'width' || k === 'height') && el.tagName === 'CANVAS') {
              const num = parseInt(strVal, 10);
              if (Number.isFinite(num) && num > 0) el[k] = num;
            }
          },
          getAttribute: (k) => (k in el.attributes ? el.attributes[k] : null),
          hasAttribute: (k) => k in el.attributes,
          removeAttribute: (k) => {
            delete el.attributes[k];
            if (k === 'disabled') el.disabled = false;
          },
          classList: {
            classes: new Set(),
            add: (...cls) => cls.forEach(c => { if (c) el.classList.classes.add(c); }),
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
          appendChild: (c) => {
            if (!c) return c;
            c._parent = el;
            el.children.push(c);
            const isConnected = (el === mockDocument.body || el === mockDocument.head || el === mockDocument.documentElement || self.domElements.includes(el));
            if (isConnected) {
              if (!self.domElements.includes(c)) self.domElements.push(c);
              for (const desc of collectSubtree(c, [])) {
                if (!self.domElements.includes(desc)) self.domElements.push(desc);
              }
            }
            return c;
          },
          removeChild: (c) => {
            const idx = el.children.indexOf(c);
            if (idx >= 0) {
              el.children.splice(idx, 1);
              if (c) c._parent = null;
            }
            return c;
          },
          remove: () => {
            if (el._parent && typeof el._parent.removeChild === 'function') {
              el._parent.removeChild(el);
            }
            const dIdx = self.domElements.indexOf(el);
            if (dIdx >= 0) self.domElements.splice(dIdx, 1);
            if (elId && self.elementRegistry.get(elId) === el) {
              self.elementRegistry.delete(elId);
            }
          },
          querySelector: (sel) => {
            for (const candidate of getSearchPool(el)) {
              if (matchesSelector(candidate, sel)) return candidate;
            }
            return null;
          },
          querySelectorAll: (sel) => {
            return getSearchPool(el).filter(candidate => matchesSelector(candidate, sel));
          },
          getBoundingClientRect: () => ({
            width: el.width || el.clientWidth || 100,
            height: el.height || el.clientHeight || 100,
            top: 0,
            left: 0,
            right: el.width || el.clientWidth || 100,
            bottom: el.height || el.clientHeight || 100
          }),
          focus: () => {},
          blur: () => {},
          click: () => self.dispatchEvent({ type: 'click', target: el }),
          addEventListener: (evt, handler) => self.addEventListener(evt, handler),
          removeEventListener: (evt, handler) => self.removeEventListener(evt, handler),
          dispatchEvent: (evt) => self.dispatchEvent(evt),
          get innerText() { return _text; },
          set innerText(v) { _text = String(v ?? ''); },
          get textContent() { return _text; },
          set textContent(v) { _text = String(v ?? ''); },
          get innerHTML() { return _text; },
          set innerHTML(v) { _text = String(v ?? ''); },
          get parentElement() { return this._parent || null; },
          set parentElement(p) { this._parent = p; },
          get parentNode() { return this._parent || null; },
          set parentNode(p) { this._parent = p; }
        };

        Object.defineProperty(el, 'id', {
          get: () => elId,
          set: (val) => {
            if (elId && self.elementRegistry.get(elId) === el) {
              self.elementRegistry.delete(elId);
            }
            elId = String(val || '');
            if (elId) {
              el.attributes.id = elId;
              self.elementRegistry.set(elId, el);
            }
          },
          configurable: true,
          enumerable: true
        });

        if (String(tag).toLowerCase() === 'canvas') {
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
        if (String(tag).toLowerCase() === 'img') {
          el.complete = true;
          el.naturalWidth = 160;
          el.naturalHeight = 160;
          el.decode = () => Promise.resolve();
        }
        return el;
      },
      createTextNode: (txt) => ({ nodeType: 3, textContent: String(txt ?? '') }),
      createDocumentFragment: () => mockDocument.createElement('fragment'),
      getElementById: (id) => {
        if (!id) return null;
        const key = String(id);
        if (self.elementRegistry.has(key)) {
          return self.elementRegistry.get(key);
        }
        for (const el of self.domElements) {
          if (el.id === key) return el;
        }
        return null;
      },
      querySelector: (sel) => {
        if (!sel || typeof sel !== 'string') return null;
        const trimmed = sel.trim();
        if (!trimmed) return null;
        if (trimmed === 'body') return mockDocument.body;
        if (trimmed === 'head') return mockDocument.head;
        if (trimmed === 'html' || trimmed === ':root') return mockDocument.documentElement;
        for (const el of getSearchPool(null)) {
          if (matchesSelector(el, trimmed)) return el;
        }
        return null;
      },
      querySelectorAll: (sel) => {
        if (!sel || typeof sel !== 'string') return [];
        const trimmed = sel.trim();
        if (!trimmed) return [];
        if (trimmed === 'body') return [mockDocument.body];
        if (trimmed === 'head') return [mockDocument.head];
        if (trimmed === 'html' || trimmed === ':root') return [mockDocument.documentElement];
        return getSearchPool(null).filter(el => matchesSelector(el, trimmed));
      },
      getElementsByClassName: (cls) => {
        const names = String(cls || '').trim().split(/\s+/).filter(Boolean);
        if (names.length === 0) return [];
        return getSearchPool(null).filter(el => names.every(n => el.classList && el.classList.contains(n)));
      },
      getElementsByTagName: (tag) => {
        const upper = String(tag || '').trim().toUpperCase();
        if (!upper) return [];
        if (upper === '*') return getSearchPool(null);
        return getSearchPool(null).filter(el => el.tagName === upper);
      },
      addEventListener: (evt, handler) => self.addEventListener(evt, handler),
      removeEventListener: (evt, handler) => self.removeEventListener(evt, handler),
      dispatchEvent: (evt) => self.dispatchEvent(evt),
      head: null,
      body: null,
      documentElement: null,
      scrollingElement: { scrollLeft: 0, scrollTop: 0 }
    };

    mockDocument.documentElement = mockDocument.createElement('html');
    mockDocument.head = mockDocument.createElement('head');
    mockDocument.body = mockDocument.createElement('body');
    mockDocument.head._parent = mockDocument.documentElement;
    mockDocument.body._parent = mockDocument.documentElement;
    mockDocument.documentElement.children.push(mockDocument.head, mockDocument.body);

    self._registerElementInternal = (id, tag = 'div', attrs = {}) => {
      const el = mockDocument.createElement(tag);
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
      }
      if (id) el.id = id;
      mockDocument.body.appendChild(el);
      return el;
    };

    self.loadHtml = (htmlContent) => {
      self.elementRegistry.clear();
      self.domElements.length = 0;
      mockDocument.head.children.length = 0;
      mockDocument.body.children.length = 0;
      if (!htmlContent || typeof htmlContent !== 'string') return;

      const cleaned = htmlContent
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

      const VOID_TAGS = new Set([
        'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
        'link', 'meta', 'param', 'source', 'track', 'wbr', '!doctype'
      ]);

      const tagRegex = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>|([^<]+)/g;
      const stack = [mockDocument.body];
      let match;
      while ((match = tagRegex.exec(cleaned)) !== null) {
        if (match[4]) {
          const textChunk = match[4].replace(/\s+/g, ' ').trim();
          if (textChunk && stack.length > 0) {
            const top = stack[stack.length - 1];
            top.innerText = top.innerText ? `${top.innerText} ${textChunk}` : textChunk;
          }
          continue;
        }
        const isClosing = match[1] === '/';
        const tagLower = match[2].toLowerCase();
        const attrRaw = match[3] || '';

        if (isClosing) {
          if (tagLower === 'html' || tagLower === 'head' || tagLower === 'body') continue;
          for (let i = stack.length - 1; i >= 1; i--) {
            if (stack[i].tagName.toLowerCase() === tagLower) {
              stack.length = i;
              break;
            }
          }
          continue;
        }

        const applyAttrs = (targetEl) => {
          const attrRe = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
          let am;
          while ((am = attrRe.exec(attrRaw)) !== null) {
            const name = am[1];
            if (!name || name === '/') continue;
            const val = am[2] !== undefined ? am[2] : (am[3] !== undefined ? am[3] : (am[4] !== undefined ? am[4] : ''));
            targetEl.setAttribute(name, val);
          }
        };

        if (tagLower === 'html') { applyAttrs(mockDocument.documentElement); continue; }
        if (tagLower === 'head') { applyAttrs(mockDocument.head); continue; }
        if (tagLower === 'body') { applyAttrs(mockDocument.body); continue; }

        const el = mockDocument.createElement(tagLower);
        applyAttrs(el);
        const parent = stack[stack.length - 1] || mockDocument.body;
        parent.appendChild(el);
        if (!self.domElements.includes(el)) self.domElements.push(el);

        const isSelfClosing = VOID_TAGS.has(tagLower) || /\/\s*$/.test(attrRaw);
        if (!isSelfClosing) {
          stack.push(el);
        }
      }
    };

    if (self.htmlSource) {
      self.loadHtml(self.htmlSource);
    }
    if (self.explicitElements && typeof self.explicitElements === 'object') {
      for (const [id, spec] of Object.entries(self.explicitElements)) {
        const tag = typeof spec === 'string' ? spec : (spec?.tag || 'div');
        const attrs = (typeof spec === 'object' && spec?.attrs) ? spec.attrs : {};
        self._registerElementInternal(id, tag, attrs);
      }
    }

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
      URLSearchParams,
      AbortController: class AbortController {
        constructor() {
          this.signal = { aborted: false, addEventListener() {}, removeEventListener() {} };
        }
        abort() {
          this.signal.aborted = true;
        }
      },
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
      cancelIdleCallback: (id) => clearTimeout(id),
      matchMedia: () => ({ matches: false, media: '', addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} }),
      getComputedStyle: (el) => (el && el.style) || {},
      focus: () => {},
      blur: () => {},
      scrollTo: () => {},
      location: { href: 'http://localhost/', pathname: '/', search: '', hash: '' }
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
    this.domElements.length = 0;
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

export function stripHtmlComments(html) {
  return String(html || '').replace(/<!--[\s\S]*?-->/g, '');
}

export function stripJsComments(code) {
  const src = String(code || '');
  let out = '';
  const n = src.length;
  let i = 0;
  let lastSignificant = '';

  const isRegexAllowedBefore = (ch, outBuf) => {
    if (!ch) return true;
    if ('(=,[!&|?:;{}~^+-*%<>'.includes(ch)) return true;
    // Check keywords like return, typeof, case, else, throw, yield, await, void, delete, in, of
    const tail = outBuf.slice(-16);
    if (/(?:^|[^a-zA-Z0-9_$])(return|typeof|case|else|throw|yield|await|void|delete|in|of|new)\s*$/.test(tail)) {
      return true;
    }
    return false;
  };

  while (i < n) {
    const ch = src[i];
    const next = src[i + 1];

    // Single or double quoted string
    if (ch === "'" || ch === '"') {
      const quote = ch;
      out += ch;
      i++;
      while (i < n) {
        const c = src[i];
        out += c;
        if (c === '\\' && i + 1 < n) {
          out += src[i + 1];
          i += 2;
          continue;
        }
        i++;
        if (c === quote) break;
      }
      lastSignificant = quote;
      continue;
    }

    // Template literal
    if (ch === '`') {
      out += ch;
      i++;
      let braceDepth = 0;
      while (i < n) {
        const c = src[i];
        if (c === '\\' && i + 1 < n) {
          out += c + src[i + 1];
          i += 2;
          continue;
        }
        if (c === '$' && src[i + 1] === '{') {
          braceDepth++;
          out += '${';
          i += 2;
          continue;
        }
        if (braceDepth > 0 && c === '}') {
          braceDepth--;
          out += c;
          i++;
          continue;
        }
        if (braceDepth > 0 && c === '/' && src[i + 1] === '/') {
          i += 2;
          while (i < n && src[i] !== '\n') i++;
          continue;
        }
        if (braceDepth > 0 && c === '/' && src[i + 1] === '*') {
          i += 2;
          while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
            if (src[i] === '\n') out += '\n';
            i++;
          }
          i += 2;
          continue;
        }
        out += c;
        i++;
        if (braceDepth === 0 && c === '`') break;
      }
      lastSignificant = '`';
      continue;
    }

    // Line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      continue;
    }

    // Block comment (preserve newlines)
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i++;
      }
      i += 2;
      continue;
    }

    // Regex literal
    if (ch === '/' && isRegexAllowedBefore(lastSignificant, out)) {
      out += ch;
      i++;
      let inClass = false;
      while (i < n) {
        const c = src[i];
        out += c;
        if (c === '\\' && i + 1 < n) {
          out += src[i + 1];
          i += 2;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          i++;
          while (i < n && /[a-z]/i.test(src[i])) {
            out += src[i];
            i++;
          }
          break;
        } else if (c === '\n') {
          break;
        }
        i++;
      }
      lastSignificant = '/';
      continue;
    }

    out += ch;
    if (!/\s/.test(ch)) lastSignificant = ch;
    i++;
  }
  return out;
}
