/**
 * Parts of the browser that a frame without an origin does not have. Reading `localStorage` there
 * throws, so a game that only wanted its best score stopped at that line; `alert` and `confirm` do
 * nothing, so "Play again?" was always answered with no. The frame gets stand-ins before the game
 * runs: storage that the page around it keeps per game, and small messages in place of the dialogs.
 *
 * A finger also gets to be a mouse for games that know nothing else, and the page around the frame
 * hears how much room the game takes, so it can show it whole.
 *
 * SAVE_SLOT, NOTE_SLOT, FINGER_SLOT, PACE_SLOT, LINK_SLOT and TYPED_SLOT are filled in by withSavedState() each time the game starts.
 */
import { GAME_DATABASE_SCRIPT } from './gameDatabase.js';
import { steadyKeys } from '../utils/keyLayout.js';

export const MAX_SAVE_CHARS = 200_000;
const SAVE_SLOT = '/*nexora-save*/{}';
const NOTE_SLOT = '/*nexora-note*/""';
const FINGER_SLOT = '/*nexora-finger*/null';
const PACE_SLOT = '/*nexora-pace*/0';
const LINK_SLOT = '/*nexora-link*/""';
const TYPED_SLOT = '/*nexora-typed*/false';

export const STAND_INS_SCRIPT = `<script>
(function () {
  'use strict';
  var LIMIT = ${MAX_SAVE_CHARS};
  // First in line for every key, so the game hears the one it asked for on any keyboard
  (${steadyKeys.toString()})(window, ${TYPED_SLOT});
  function tell(type, payload) {
    try { window.parent.postMessage({ type: type, payload: payload }, '*'); } catch (_) {}
  }

  function makeStorage(start, onChange) {
    var data = Object.create(null);
    // Cookies and databases are kept in here too, under names the game does not see
    function keys() { return Object.keys(data).filter(function (k) { return k.charCodeAt(0) !== 1; }); }
    Object.keys(start).forEach(function (k) { data[k] = String(start[k]); });
    function size() {
      var n = 0;
      for (var k in data) n += k.length + data[k].length;
      return n;
    }
    var api = {
      getItem: function (k) { k = String(k); return k in data ? data[k] : null; },
      setItem: function (k, v) {
        k = String(k); v = String(v);
        if (size() - (k in data ? k.length + data[k].length : 0) + k.length + v.length > LIMIT) {
          throw new DOMException('The game wants to save more than fits.', 'QuotaExceededError');
        }
        if (data[k] === v) return;
        data[k] = v;
        onChange(data);
      },
      removeItem: function (k) { k = String(k); if (k in data) { delete data[k]; onChange(data); } },
      clear: function () { keys().forEach(function (k) { delete data[k]; }); onChange(data); },
      key: function (i) { var ks = keys(); return i in ks ? ks[i] : null; }
    };
    return new Proxy(api, {
      get: function (_t, k) {
        if (k === 'length') return keys().length;
        if (typeof k === 'symbol') return undefined;
        return k in api ? api[k] : data[k];
      },
      set: function (_t, k, v) { api.setItem(k, v); return true; },
      has: function (_t, k) { return k in api || k in data; },
      deleteProperty: function (_t, k) { api.removeItem(k); return true; },
      ownKeys: function () { return keys(); },
      getOwnPropertyDescriptor: function (_t, k) {
        return k in data ? { value: data[k], writable: true, enumerable: true, configurable: true } : undefined;
      }
    });
  }

  var last = 0, timer = 0, latest = null;
  // A game that goes on in another page (morePages.js) hands over what it just kept first
  window.__nexoraKeep = function () { if (databases) databases.write(); if (timer) { clearTimeout(timer); send(); } };
  function send() { timer = 0; last = Date.now(); tell('NEXORA_CARTRIDGE_SAVE', { data: Object.assign({}, latest) }); }
  function keep(data) {
    latest = data;
    if (timer) return;
    // The first change goes out at once, so a score saved right before a reload is not lost.
    var wait = 150 - (Date.now() - last);
    if (wait <= 0) send(); else timer = setTimeout(send, wait);
  }
  var databases = null;
  window.addEventListener('pagehide', function () { window.__nexoraKeep(); });
  // Restart waits for this answer: what was kept a moment ago is on the page before the game begins anew
  window.addEventListener('message', function (e) {
    if (e.source === window.parent && e.data && e.data.type === 'NEXORA_CARTRIDGE_DESTROY') { window.__nexoraKeep(); tell('NEXORA_CARTRIDGE_KEPT'); }
  });

  function put(target, name, value) {
    try { Object.defineProperty(target, name, { value: value, configurable: true, writable: true }); } catch (_) {}
  }
  var local = makeStorage(${SAVE_SLOT}, keep);
  put(window, 'localStorage', local);
  // A game of several pages takes this along from the page it came from
  put(window, 'sessionStorage', makeStorage(Object.assign({}, window.__nexoraAt && window.__nexoraAt.session), function () {}));

  // What AI tools like to write and phones a few years old do not know yet. A game would stop there.
  function lacks(target, name, value) { if (target && !(name in target)) put(target, name, value); }
  [window.CanvasRenderingContext2D, window.Path2D].forEach(function (Kind) {
    lacks(Kind && Kind.prototype, 'roundRect', function (x, y, w, h, r) {
      var q = (typeof r === 'number' || !r || r.length === undefined ? [r] : [].slice.call(r)).map(function (v) { return typeof v === 'number' ? v : (v && v.x) || 0; });
      var a = q[0], b = q.length > 1 ? q[1] : a, c = q.length > 2 ? q[2] : a, d = q.length > 3 ? q[3] : b;
      if (w < 0) { x += w; w = -w; }
      if (h < 0) { y += h; h = -h; }
      var s = w && h ? Math.min(1, w / (a + b || 1e-9), w / (c + d || 1e-9), h / (a + d || 1e-9), h / (b + c || 1e-9)) : 0;
      a *= s; b *= s; c *= s; d *= s;
      this.moveTo(x + a, y);
      this.lineTo(x + w - b, y); this.arcTo(x + w, y, x + w, y + b, b);
      this.lineTo(x + w, y + h - c); this.arcTo(x + w, y + h, x + w - c, y + h, c);
      this.lineTo(x + d, y + h); this.arcTo(x, y + h, x, y + h - d, d);
      this.lineTo(x, y + a); this.arcTo(x, y, x + a, y, a);
      this.closePath();
    });
  });
  lacks(window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, 'createConicGradient', function (from, x, y) {
    return this.createLinearGradient(x, y - 50, x, y + 50);
  });
  lacks(window, 'OffscreenCanvas', function (w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.convertToBlob = function (o) { return new Promise(function (ok) { c.toBlob(ok, o && o.type, o && o.quality); }); };
    return c;
  });
  lacks(window, 'requestIdleCallback', function (go) {
    return setTimeout(function () { go({ didTimeout: false, timeRemaining: function () { return 5; } }); }, 1);
  });
  lacks(window, 'cancelIdleCallback', function (id) { clearTimeout(id); });
  var list = Array.prototype;
  lacks(list, 'at', function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; });
  lacks(list, 'findLast', function (f, t) { for (var i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return this[i]; });
  lacks(list, 'findLastIndex', function (f, t) { for (var i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return i; return -1; });
  lacks(list, 'toSorted', function (f) { return this.slice().sort(f); });
  lacks(list, 'toReversed', function () { return this.slice().reverse(); });
  lacks(list, 'toSpliced', function () { var a = this.slice(); a.splice.apply(a, arguments); return a; });
  lacks(list, 'with', function (i, v) { var a = this.slice(); a[i < 0 ? a.length + i : i] = v; return a; });
  lacks(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  lacks(Object, 'groupBy', function (all, f) {
    var out = Object.create(null), i = 0;
    Array.from(all).forEach(function (v) { var k = f(v, i++); (out[k] = out[k] || []).push(v); });
    return out;
  });
  lacks(window.Promise, 'withResolvers', function () {
    var out = {};
    out.promise = new Promise(function (ok, no) { out.resolve = ok; out.reject = no; });
    return out;
  });

  var JAR = '\\u0001cookies', DATABASES = '\\u0001databases', jar = {};
  try { jar = JSON.parse(local.getItem(JAR) || '{}'); } catch (_) {}
  try {
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: function () { return Object.keys(jar).map(function (k) { return k + '=' + jar[k]; }).join('; '); },
      set: function (line) {
        line = String(line);
        var m = /^\\s*([^=;]+)=([^;]*)/.exec(line);
        if (!m) return;
        var ends = /;\\s*expires=([^;]+)/i.exec(line), age = /;\\s*max-age=(-?\\d+)/i.exec(line);
        if (age ? Number(age[1]) <= 0 : ends && Date.parse(ends[1]) < Date.now()) delete jar[m[1].trim()];
        else jar[m[1].trim()] = m[2];
        try { local.setItem(JAR, JSON.stringify(jar)); } catch (_) {}
      }
    });
  } catch (_) {}

${GAME_DATABASE_SCRIPT}
  databases = makeDatabases(local.getItem(DATABASES), function (text) { local.setItem(DATABASES, text); });
  Object.keys(databases.names).forEach(function (name) { put(window, name, databases.names[name]); });

  // There is no line to a server of the game's own. The real ones throw here; a game hears "closed" instead.
  function deadLine(url, state, ending) {
    var me = new EventTarget();
    me.url = String(url); me.readyState = 0;
    me.close = function () {};
    setTimeout(function () {
      me.readyState = state;
      ending.forEach(function (type) {
        var e = type === 'close' ? Object.assign(new Event(type), { code: 1006, reason: '', wasClean: false }) : new Event(type);
        if (typeof me['on' + type] === 'function') me['on' + type](e);
        me.dispatchEvent(e);
      });
    }, 60);
    return me;
  }
  function WebSocket(url) {
    var me = deadLine(url, 3, ['error', 'close']);
    me.bufferedAmount = 0; me.binaryType = 'blob'; me.protocol = ''; me.extensions = '';
    me.send = function () { if (me.readyState === 0) throw new DOMException('Still in CONNECTING state', 'InvalidStateError'); };
    return me;
  }
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (n, i) { WebSocket[n] = i; });
  function EventSource(url) { return Object.assign(deadLine(url, 2, ['error']), { withCredentials: false }); }
  ['CONNECTING', 'OPEN', 'CLOSED'].forEach(function (n, i) { EventSource[n] = i; });
  put(window, 'EventSource', EventSource);
  put(window, 'WebSocket', WebSocket);

  // Places for files that a page like this one does not have. Asked for by name, the first one throws.
  function answers(value) { return function () { return Promise.resolve(value); }; }
  var shelf = { match: answers(), matchAll: answers([]), add: answers(), addAll: answers(), put: answers(), delete: answers(false), keys: answers([]) };
  put(window, 'caches', { open: answers(shelf), match: answers(), has: answers(false), delete: answers(false), keys: answers([]) });
  var room = window.navigator && navigator.storage;
  if (room) { put(room, 'estimate', answers({ quota: 5242880, usage: 0 })); put(room, 'persist', answers(false)); put(room, 'persisted', answers(false)); put(room, 'getDirectory', undefined); }
  // Windows for files and the newer cookie shelf refuse a page like this one. A game that finds them missing
  // takes its older way, a download or document.cookie, and those work here.
  ['showSaveFilePicker', 'showOpenFilePicker', 'showDirectoryPicker', 'cookieStore'].forEach(function (name) { try { delete window[name]; } catch (_) {} });
  // One at a time for each name, which is all that is asked of locks by helpers that write files
  var locks = window.navigator && navigator.locks, queues = {};
  if (locks) put(locks, 'request', function (name, how, go) {
    go = typeof how === 'function' ? how : go;
    var queue = queues[name] = queues[name] || { last: Promise.resolve(), held: 0 };
    if (how && how.ifAvailable && queue.held) return Promise.resolve(null).then(go);
    queue.held++;
    var mine = queue.last.then(function () { return go({ name: String(name), mode: (how && how.mode) || 'exclusive' }); });
    function done() { queue.held--; }
    queue.last = mine.then(done, done);
    return mine;
  });
  if (locks) put(locks, 'query', answers({ held: [], pending: [] }));
  // The page around the game keeps the screen on by itself
  var wake = window.navigator && navigator.wakeLock;
  if (wake) put(wake, 'request', function () {
    var lock = new EventTarget();
    lock.type = 'screen'; lock.released = false;
    lock.release = function () { lock.released = true; return Promise.resolve(); };
    return Promise.resolve(lock);
  });

  // The storage that games made in a Claude artifact use: the same store, answered with promises.
  put(window, 'storage', {
    get: async function (k) {
      var v = local.getItem(k);
      if (v === null) throw new Error('Key not found: ' + k);
      return { key: String(k), value: v, shared: false };
    },
    set: async function (k, v) { local.setItem(k, v); return { key: String(k), value: String(v), shared: false }; },
    delete: async function (k) { local.removeItem(k); return { key: String(k), deleted: true, shared: false }; },
    list: async function (prefix) {
      return { keys: Object.keys(local).filter(function (k) { return k.indexOf(prefix || '') === 0; }), prefix: prefix, shared: false };
    }
  });

  // And the way such games ask Claude: turned down, which they answer with words of their own.
  put(window, 'claude', { complete: async function () { throw new Error('This game has no AI service here'); } });

  // This frame gets no threads of its own. What a game would run in one (a chess computer, a map being
  // made) runs beside it instead, in a scope like a thread's: messages go in and out in the same way.
  function Worker(url) {
    url = String(url);
    if (!/^(?:blob|data):/i.test(url)) throw new Error('Worker is not available here');
    var me = this, dead = false, ready = false, waiting = [], timers = [], slow = 0;
    var outside = new EventTarget(), inside = new EventTarget();
    function copy(d) { try { return structuredClone(d); } catch (_) { return d; } }
    function give(target, holder, d) {
      var e = new MessageEvent('message', { data: d });
      if (typeof holder.onmessage === 'function') holder.onmessage(e);
      target.dispatchEvent(e);
    }
    function fail(err) {
      if (dead) return;
      var e = new ErrorEvent('error', { message: String(err && err.message || err), error: err, cancelable: true });
      if (typeof me.onerror === 'function') me.onerror(e); else if (outside.dispatchEvent(e)) setTimeout(function () { throw err; }, 0);
    }
    // After a long think the page gets a moment to draw before the next one
    function later(fn) {
      setTimeout(function () {
        if (dead) return;
        var t = performance.now();
        try { fn(); } catch (err) { fail(err); }
        slow = performance.now() - t > 40 ? 30 : 0;
      }, slow);
    }
    function timed(set) {
      return function (fn, ms) {
        var id = set.call(window, function () { if (!dead) try { typeof fn === 'function' ? fn() : (0, eval)(fn); } catch (err) { fail(err); } }, ms);
        timers.push(id);
        return id;
      };
    }
    var own = {
      onmessage: null, name: '', window: undefined, document: undefined,
      postMessage: function (d) { d = copy(d); setTimeout(function () { if (!dead) give(outside, me, d); }, 0); },
      addEventListener: inside.addEventListener.bind(inside), removeEventListener: inside.removeEventListener.bind(inside),
      setTimeout: timed(window.setTimeout), setInterval: timed(window.setInterval),
      close: function () { me.terminate(); },
      importScripts: function () {
        for (var i = 0; i < arguments.length; i++) {
          var x = new XMLHttpRequest();
          x.open('GET', String(arguments[i]), false);
          x.send();
          (0, eval)(x.responseText);
        }
      }
    };
    var scope = new Proxy(own, {
      has: function (o, k) { return k in o; },
      get: function (o, k) {
        if (k in o) return o[k];
        var v = window[k];
        return typeof v === 'function' && !v.prototype ? v.bind(window) : v;
      }
    });
    own.self = own.globalThis = scope;
    me.onmessage = me.onerror = null;
    me.addEventListener = outside.addEventListener.bind(outside);
    me.removeEventListener = outside.removeEventListener.bind(outside);
    me.postMessage = function (d) {
      d = copy(d);
      if (ready) later(function () { give(inside, own, d); }); else waiting.push(d);
    };
    me.terminate = function () { dead = true; timers.forEach(function (id) { clearTimeout(id); }); };
    fetch(url).then(function (res) { return res.text(); }).then(function (code) {
      if (dead) return;
      new Function('scope', 'with(scope){(function(){' + code + '\\n;try{if(typeof onmessage==="function")self.onmessage=onmessage}catch(_){}\\n}).call(self)}')(scope);
      ready = true;
      waiting.splice(0).forEach(function (d) { later(function () { give(inside, own, d); }); });
    }).catch(fail);
  }
  put(window, 'Worker', Worker);
  put(window, 'SharedWorker', undefined);

  // A game that moves a step with every picture runs twice as fast on a screen that shows 120 of them a
  // second. Such a game gets as many as it was made for; one that measures time itself gets them all.
  // An iPhone saving power shows only 30, and the same game would crawl: there it takes two steps for one
  // picture, as long as its steps are light.
  var pace = ${PACE_SLOT};
  var picture = window.requestAnimationFrame, forget = window.cancelAnimationFrame;
  if (pace && picture) (function () {
    var step = 1000 / pace, next = 0, asked = 0, before = 0, gap = step, yes = true, ids = {}, count = 0;
    var clock = window.performance || Date, thirty = 0, work = 0, twice = false, heavy = false, again = null;
    function screen(ms) {
      if (ms > 200) return; // a pause
      thirty = ms > 31 && ms < 36 ? thirty + 1 : ms < 28 ? 0 : Math.max(0, thirty - 8);
      if (twice && (thirty < 20 || work > 14)) { twice = false; heavy = thirty > 0; }
      else if (!twice && !heavy && thirty > 45 && work < 7) twice = true;
    }
    function due(t) {
      if (t === asked) return yes;
      asked = t;
      if (before) { gap = Math.min(step, gap * 0.9 + (t - before) * 0.1); if (pace === 60) screen(t - before); }
      before = t;
      yes = t >= next - gap / 2;
      if (yes) next = Math.max(next + step, t);
      return yes;
    }
    put(window, 'requestAnimationFrame', function (draw) {
      var id = count += 1;
      function go(t) {
        if (!due(t)) { ids[id] = picture.call(window, go); return; }
        delete ids[id];
        var from = clock.now(), more = [], fine = false;
        again = twice ? more : null;
        try { draw(t); fine = true; } finally {
          again = null;
          if (!fine) more.forEach(function (one) {
            ids[one.id] = picture.call(window, function (at) { if (one.id in ids) { delete ids[one.id]; one.draw(at); } });
          });
        }
        more.forEach(function (one) { if (one.id in ids) { delete ids[one.id]; one.draw(t + step); } });
        work = work * 0.9 + (clock.now() - from) * 0.1;
      }
      if (again) { ids[id] = 0; again.push({ id: id, draw: draw }); }
      else ids[id] = picture.call(window, go);
      return id;
    });
    put(window, 'cancelAnimationFrame', function (id) {
      if (id in ids) { forget.call(window, ids[id]); delete ids[id]; }
    });
  })();
  // The same for a game that runs on a timer of 60 times a second: saving power, Safari lets such timers
  // ring only every 30 milliseconds. Once that has gone on for a while, each ring counts for two.
  var ring = window.setInterval, watch = window.performance || Date;
  var hush = window.clearInterval, rings = {};
  if (ring && hush) put(window, 'clearInterval', function (id) { delete rings[id]; return hush.call(window, id); });
  if (ring && hush) put(window, 'setInterval', function (fn, ms) {
    if (typeof fn !== 'function' || !(ms >= 14 && ms <= 20)) return ring.apply(window, arguments);
    var with_ = Array.prototype.slice.call(arguments, 2), last = 0, late = 0, work = 0;
    var id = ring.call(window, function () {
      var now = watch.now(), wait = last ? now - last : ms;
      last = now;
      if (wait < 200) late = wait > 27 && wait < 38 ? late + 1 : Math.max(0, late - 4);
      fn.apply(window, with_);
      work = work * 0.9 + (watch.now() - now) * 0.1;
      if (late > 45 && work < 6 && rings[id]) fn.apply(window, with_);
    }, ms);
    rings[id] = true;
    return id;
  });
  // Three dots of the screen for every one of the picture is more than an eye sees and a phone can paint
  if (window.devicePixelRatio > 2) try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: function () { return 2; } }); } catch (_) {}

  // This frame sends no forms, and a browser then keeps quiet about them: a guess typed into a word game
  // went nowhere on Enter. The game hears of it all the same, and nothing is sent anywhere.
  var ours = null;
  function submitted(form, by) {
    if (!form.isConnected || (!form.noValidate && !(by && by.formNoValidate) && form.reportValidity && !form.reportValidity())) return;
    var how = { bubbles: true, cancelable: true, submitter: by || null }, e;
    try { e = new SubmitEvent('submit', how); } catch (_) { e = new Event('submit', how); }
    ours = e;
    if (!form.dispatchEvent(e) || String(form.getAttribute('method')).toLowerCase() !== 'dialog') return;
    var box = form.closest('dialog');
    if (box && box.open) box.close(by && by.value);
  }
  function sends(el) { return el && !el.disabled && /^(submit|image)$/.test(el.type) && /^(button|input)$/i.test(el.nodeName); }
  function formOf(e) {
    var el = e.target;
    if (e.type === 'click') {
      var by = el && el.closest && el.closest('button,input');
      return sends(by) && by.form ? [by.form, by] : null;
    }
    var form = e.key === 'Enter' && !e.isComposing && el && /^input$/i.test(el.nodeName) && el.form;
    if (!form || /^(button|submit|image|reset|checkbox|radio|file|color|range)$/.test(el.type)) return null;
    var all = Array.prototype.slice.call(form.elements);
    // With a button to send it, the browser presses that one itself
    if (all.some(sends) || all.filter(function (x) { return /^input$/i.test(x.nodeName) && !/^(button|reset|hidden|checkbox|radio|file|color|range)$/.test(x.type); }).length > 1) return null;
    return [form, null];
  }
  // Told as soon as the game's own listeners are through with the press; a moment later where one of
  // them keeps the press to itself. Should a browser tell of it after all, once is enough.
  var toldOf = null;
  ['click', 'keydown'].forEach(function (name) {
    var open = null;
    function now(e) {
      if (open !== e) return;
      open = null;
      var which = e.defaultPrevented ? null : formOf(e);
      if (!which) return;
      toldOf = which[0];
      setTimeout(function () { toldOf = null; }, 0);
      submitted(which[0], which[1]);
    }
    window.addEventListener(name, function (e) { if (formOf(e)) { open = e; setTimeout(now, 0, e); } }, true);
    window.addEventListener(name, now);
  });
  window.addEventListener('submit', function (e) {
    if (e.isTrusted && toldOf === e.target) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  // No form of a game goes anywhere, once the game has had its say about it
  window.addEventListener('submit', function (e) {
    if (e !== ours && String(e.target.getAttribute('method')).toLowerCase() !== 'dialog') e.preventDefault();
  });
  if (window.HTMLFormElement) put(window.HTMLFormElement.prototype, 'requestSubmit', function (by) { submitted(this, by); });

  // "Copy my result" and "Share": copying works from inside, sharing is the page's to do. The address a
  // game finds for itself is that of its frame, so its words get the address of the game instead.
  var home = ${LINK_SLOT};
  function withLink(text) {
    text = String(text === undefined || text === null ? '' : text);
    if (!home) return text;
    // What the game puts behind its address (a level, a match between two people) stays; our own number does not
    return text.split(String(location.href).split(/[?#]/)[0]).map(function (part, i) {
      return i ? home + part.replace(/^\\?([^#\\s]*)/, function (all, q) {
        q = q.split('&').filter(function (p) { return !/^run=\\d*$/.test(p); }).join('&');
        return q ? '?' + q : '';
      }) : part;
    }).join('');
  }
  function copy(text) {
    var had = document.activeElement, field = document.createElement('textarea'), ok = false;
    field.value = withLink(text);
    field.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
    document.body.appendChild(field);
    field.focus({ preventScroll: true });
    field.select();
    try { ok = document.execCommand('copy'); } catch (_) {}
    field.remove();
    if (had && had.focus) had.focus({ preventScroll: true });
    return ok ? Promise.resolve() : Promise.reject(new DOMException('Copying needs a press first', 'NotAllowedError'));
  }
  put(window.navigator, 'clipboard', {
    writeText: copy,
    write: function (items) {
      var one = items && items[0];
      if (!one || !one.types || one.types.indexOf('text/plain') < 0) return Promise.reject(new DOMException('Only words can be copied here', 'NotAllowedError'));
      return one.getType('text/plain').then(function (blob) { return blob.text(); }).then(copy);
    },
    readText: function () { return Promise.reject(new DOMException('Not allowed here', 'NotAllowedError')); }
  });
  put(window.navigator, 'canShare', function (what) { return Boolean(what) && !what.files; });
  put(window.navigator, 'share', function (what) {
    what = what || {};
    if (what.files) return Promise.reject(new DOMException('Files cannot be shared here', 'NotAllowedError'));
    tell('NEXORA_CARTRIDGE_SHARE', { title: String(what.title || '').slice(0, 120), text: withLink([what.text, what.url && what.url !== location.href ? what.url : ''].filter(Boolean).join(' ')).slice(0, 8000) });
    return Promise.resolve();
  });
  // "Tweet my score": no window opens from a game's frame, so the words go the same way as Share
  function intent(u) {
    if (!/^(?:https?:)?\\/\\/(?:www\\.|api\\.|web\\.|mobile\\.)?(?:twitter|x|facebook|whatsapp|t|wa|telegram|reddit|threads|bsky|linkedin)\\.(?:com|me|net|app)\\/|^whatsapp:/i.test(u)) return false;
    var text = '';
    try { text = new URL(u, 'https://x.com').searchParams; text = text.get('text') || text.get('quote') || text.get('title') || ''; } catch (_) { return false; }
    if (text) navigator.share({ text: text });
    return Boolean(text);
  }
  var popup = window.open;
  put(window, 'open', function (u) {
    if (intent(String(u || '')) || !popup) return null;
    try { return popup.apply(window, arguments); } catch (_) { return null; } // Firefox throws where the others say no
  });
  // "Save picture": a frame may not put files on anybody's disk, so the file goes to the page, which looks at it first
  var files = new Map(), makeUrl = URL.createObjectURL, dropUrl = URL.revokeObjectURL;
  URL.createObjectURL = function (what) { var u = makeUrl.apply(URL, arguments); if (what instanceof Blob) files.set(u, what); return u; };
  URL.revokeObjectURL = function (u) { files.delete(String(u)); return dropUrl.apply(URL, arguments); };
  function saves(link) {
    if (!link.hasAttribute('download') || !/^(?:blob|data):/.test(link.href)) return false;
    var blob = files.get(link.href), data = /^data:([^,]*?)(;base64)?,([^]*)$/i.exec(link.href);
    try {
      if (data) {
        var body = data[2] ? Uint8Array.from(atob(decodeURIComponent(data[3])), function (c) { return c.charCodeAt(0); }) : decodeURIComponent(data[3]);
        blob = new Blob([body], { type: data[1] || 'text/plain' });
      }
    } catch (_) {}
    if (blob) tell('NEXORA_CARTRIDGE_FILE', { name: String(link.download || '').slice(0, 120), file: blob });
    return true;
  }
  ['click', 'dispatchEvent'].forEach(function (way) {
    var own = HTMLAnchorElement.prototype[way];
    HTMLAnchorElement.prototype[way] = function (e) { return (way === 'click' || (e && e.type === 'click')) && saves(this) ? true : own.apply(this, arguments); };
  });
  window.addEventListener('click', function (e) {
    var link = e.target && e.target.closest && e.target.closest('a[href]');
    if (!link || e.defaultPrevented) return;
    if (saves(link)) { e.preventDefault(); return; }
    if (intent(link.href)) { e.preventDefault(); return; }
    // Another page of the same game, see morePages.js
    if (window.__nexoraGo && !/^#/.test(link.getAttribute('href')) && window.__nexoraGo(link.getAttribute('href'))) { e.preventDefault(); return; }
    var here = new URL(location.href), to;
    try { to = new URL(link.href); } catch (_) { return; }
    // Its own address, with another level or place behind it, works as it always did
    if (!/^https?:$/.test(to.protocol) || (to.host === here.host && to.pathname === here.pathname) || link.hasAttribute('download')) return;
    // "Play again" as a link to index.html starts the game anew. Any other place would leave an empty
    // frame behind, so the page around the game says where the link leads instead.
    e.preventDefault();
    if (to.host !== here.host) tell('NEXORA_CARTRIDGE_LINK', { host: to.host });
    else if (/(?:\\/|\\.html?|\\/[^.\\/]*)$/i.test(to.pathname)) location.reload();
  });
  // The page asks whether the game is still there: one that sent its frame to an address that does not
  // exist cannot answer, and is started again.
  window.addEventListener('message', function (e) {
    if (e.source === window.parent && e.data && e.data.type === 'NEXORA_CARTRIDGE_PING') tell('NEXORA_CARTRIDGE_PONG', {});
  });

  // Many engines stop a press from doing anything else. Firefox then leaves the keyboard with the page
  // around the game, and the arrow keys do nothing.
  ['pointerdown', 'pointerup'].forEach(function (type) {
    window.addEventListener(type, function () { if (!document.hasFocus()) window.focus(); }, true);
  });

  // A browser can have its 3D graphics switched off. The game then stays empty without a word, so the
  // page around it says why. A game that then draws flat, as Phaser does by itself, is fine without a word.
  // Phaser asks for its surface before it hangs it into the page, so what is drawn on is looked at when it counts.
  var has3d = false, told = false, drawnOn = [];
  function flat() { return drawnOn.some(function (c) { return c.isConnected && c.width > 150; }); }
  var canvasType = window.HTMLCanvasElement && window.HTMLCanvasElement.prototype;
  var askFor = canvasType && canvasType.getContext;
  if (askFor) canvasType.getContext = function (kind) {
    var ctx = askFor.apply(this, arguments);
    if (/webgl/.test(kind)) {
      if (ctx) has3d = true;
      else if (!told) setTimeout(function () { if (!has3d && !told && !(flat() && !problems)) { told = true; tell('NEXORA_CARTRIDGE_NO_3D', {}); } }, 900);
    } else if (ctx && kind === '2d' && !has3d && !told && drawnOn.length < 60 && drawnOn.indexOf(this) < 0) drawnOn.push(this);
    return ctx;
  };

  // Camera and microphone are never given to a game. It hears the no at once, and the page says why.
  var denied = false;
  function deny() {
    if (!denied) { denied = true; tell('NEXORA_CARTRIDGE_DENIED', {}); }
    var no = new Error('Permission denied');
    no.name = 'NotAllowedError';
    return no;
  }
  var pilot = window.navigator || {}, media = pilot.mediaDevices;
  ['getUserMedia', 'getDisplayMedia'].forEach(function (name) {
    if (media && media[name]) put(media, name, function () { return Promise.reject(deny()); });
  });
  ['getUserMedia', 'webkitGetUserMedia', 'mozGetUserMedia'].forEach(function (name) {
    if (pilot[name]) put(pilot, name, function (what, yes, no) { var why = deny(); setTimeout(function () { if (no) no(why); }, 0); });
  });
  ['SpeechRecognition', 'webkitSpeechRecognition'].forEach(function (name) {
    var Listens = window[name];
    if (Listens && Listens.prototype) put(Listens.prototype, 'start', function () {
      var ear = this;
      deny();
      setTimeout(function () {
        [Object.assign(new Event('error'), { error: 'not-allowed' }), new Event('end')].forEach(function (e) { ear.dispatchEvent(e); });
      }, 0);
    });
  });

  // What goes wrong in the game, for the person who made it. Three are enough to know.
  var problems = 0;
  // Browsers count lines in a page like this one from different places: this line says from where.
  var here = Number((/:(\\d+):\\d+\\)?\\s*$/m.exec(String(new Error('line').stack)) || [])[1]) || 0; /*nexora-line*/
  function problem(message, line, col) {
    message = String(message || '').slice(0, 300);
    if (!message || problems >= 3 || /ResizeObserver loop/.test(message)) return;
    problems += 1;
    tell('NEXORA_CARTRIDGE_PROBLEM', { message: message, line: Number(line) || 0, col: Number(col) || 0, here: here });
  }
  window.addEventListener('error', function (e) { if (e.message) problem(e.message, e.lineno, e.colno); });
  window.addEventListener('unhandledrejection', function (e) {
    var why = e.reason;
    // Sound that waits for the first press is not a mistake of the game
    if (why && /NotAllowedError|AbortError/.test(why.name)) return;
    problem(why && why.message ? why.name + ': ' + why.message : why, 0);
  });

  // Pictures and sounds from other sites are kept out. The game shows a hole there and says nothing.
  var outside = [], outsideTimer = 0;
  document.addEventListener('securitypolicyviolation', function (e) {
    var url = String(e.blockedURI || '');
    if (!/^https?:/.test(url) || !/^(img|media|connect|font|style|script)-src/.test(e.effectiveDirective || e.violatedDirective || '')) return;
    if (/google-analytics|googletag|doubleclick|googlesyndication|plausible|posthog|sentry|clarity\.ms|hotjar|vercel-(insights|scripts)/.test(url)) return;
    // The browser asks for these by itself, or nobody misses them
    if (/\\/favicon|\\.ico$|\\/vite\\.svg|manifest|\\.map$/.test(url)) return;
    // One of ours plays or stands there instead
    if (window.__nexoraSound && window.__nexoraSound(url)) return;
    if (window.__nexoraPicture && window.__nexoraPicture(url)) return;
    if (outside.indexOf(url) < 0 && outside.length < 8) outside.push(url.slice(0, 200));
    clearTimeout(outsideTimer);
    outsideTimer = setTimeout(function () { tell('NEXORA_CARTRIDGE_OUTSIDE', { urls: outside }); }, 700);
  });

  var noteTimer = 0;
  function showNote(text) {
    text = String(text === undefined ? '' : text).trim().slice(0, 240);
    if (!text) return;
    var draw = function () {
      var el = document.getElementById('nexora-note') || document.createElement('div');
      el.id = 'nexora-note';
      el.setAttribute('role', 'status');
      el.textContent = text;
      el.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);max-width:min(440px,86vw);z-index:2147483647;padding:12px 18px;border-radius:12px;background:#11131a;color:#fff;font:600 16px/1.4 system-ui,sans-serif;text-align:center;white-space:pre-line;box-shadow:0 8px 30px rgba(0,0,0,.45);pointer-events:none';
      document.body.appendChild(el);
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () { el.remove(); }, 3500);
    };
    if (document.body) draw(); else document.addEventListener('DOMContentLoaded', draw, { once: true });
  }
  put(window, 'alert', function (text) {
    showNote(text);
    // Kept by the page too: many games say "Game over" and reload in the same breath.
    tell('NEXORA_CARTRIDGE_NOTE', { text: String(text === undefined ? '' : text).slice(0, 240) });
  });
  // Answered for the player, so a game that asks until it likes the answer would never let go of the
  // page: after thirty questions in one breath it is stopped, and the maker told what to ask for.
  var questions = 0;
  function asks() {
    if (!questions) setTimeout(function () { questions = 0; }, 0);
    if (++questions > 30) throw new Error('This game asks its questions with prompt() or confirm(), which do nothing here. Use an input field and buttons on the page instead.');
  }
  put(window, 'confirm', function () { asks(); return true; });
  put(window, 'prompt', function (text, preset) {
    asks();
    if (preset !== undefined && preset !== null && preset !== '') return String(preset);
    var number = /\\d+/.exec(String(text));
    return number ? number[0] : 'Player';
  });
  showNote(${NOTE_SLOT});

  // How much room the game needs, told to the page around it when that changes. A page of text may be
  // scrolled; a canvas, or a page that cannot be scrolled, has to be seen whole.
  var lastSize = '', sizeTimer = 0;
  // Widens the box by everything that stands in the own flow of the page
  function spread(el, box) {
    for (var c = el.firstElementChild; c && box.seen < 500; c = c.nextElementSibling) {
      box.seen += 1;
      var look = getComputedStyle(c), r = c.getBoundingClientRect();
      if (look.position === 'absolute' || look.position === 'fixed' || look.display === 'none') continue;
      if (r.width && r.height) {
        box.left = Math.min(box.left, r.left); box.right = Math.max(box.right, r.right);
        box.top = Math.min(box.top, r.top); box.bottom = Math.max(box.bottom, r.bottom);
      }
      if (!/hidden|clip|auto|scroll/.test(look.overflowX + look.overflowY)) spread(c, box);
    }
  }
  // How far to the right anything can be seen: pictures and boxes by their edge, words by their last letter
  function reach() {
    var far = 0, range = document.createRange(), seen = 0, t;
    if (!range.getBoundingClientRect) return innerWidth;
    var words = document.createTreeWalker(document.body, 4);
    while ((t = words.nextNode()) && (seen += 1) < 400) {
      if (!t.data.trim() || /^(script|style|template)$/i.test(t.parentNode.nodeName) || t.parentNode.id === 'nexora-note') continue;
      range.selectNodeContents(t);
      far = Math.max(far, range.getBoundingClientRect().right);
    }
    Array.prototype.slice.call(document.body.querySelectorAll('*'), 0, 400).forEach(function (el) {
      if (el.id === 'nexora-note') return;
      if (/^(canvas|svg|img|video|button|input|select|textarea)$/i.test(el.nodeName) || getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)') {
        far = Math.max(far, el.getBoundingClientRect().right);
      }
    });
    return far;
  }
  // A page that names no background is white in a browser, and its words are black. Here it would stand
  // on our dark stage, black on black: it gets its white paper, unless nothing dark is written on it.
  var clear = /^(transparent|rgba\\(.*, ?0\\))$/, papered = false;
  function paper() {
    if (papered || [document.documentElement, document.body].some(function (el) {
      var look = getComputedStyle(el);
      return !clear.test(look.backgroundColor) || look.backgroundImage !== 'none';
    })) return;
    var words = document.createTreeWalker(document.body, 4), seen = 0, t;
    while ((t = words.nextNode()) && (seen += 1) < 200) {
      var el = t.parentNode;
      if (!t.data.trim() || /^(script|style|template|button|option|textarea)$/i.test(el.nodeName) || el.id === 'nexora-note' || !el.getClientRects().length) continue;
      var c = (getComputedStyle(el).color.match(/[\\d.]+/g) || []).map(Number);
      if (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 110) continue;
      for (var up = el; up && up !== document.body; up = up.parentElement) if (!clear.test(getComputedStyle(up).backgroundColor) || getComputedStyle(up).backgroundImage !== 'none') break;
      if (up && up !== document.body) continue;
      papered = true;
      document.documentElement.style.backgroundColor = '#fff';
      return;
    }
  }
  function measure() {
    sizeTimer = 0;
    var d = document.documentElement, b = document.body;
    if (!d || !b || !innerWidth || !innerHeight) return;
    paper();
    holdStill();
    var wide = Math.max(d.scrollWidth, b.scrollWidth), all = Math.max(d.scrollHeight, b.scrollHeight), high = 0, board = { width: 0, height: 0 };
    // Where nothing can be scrolled, sparks and clouds that fly past the edge count for nothing
    var stuck = /hidden|clip/.test(getComputedStyle(b).overflowY + getComputedStyle(d).overflowY);
    if (stuck) {
      var box = { left: 0, right: innerWidth, top: 0, bottom: innerHeight, seen: 0 };
      spread(b, box);
      wide = box.right - box.left;
      all = box.bottom - box.top;
    }
    Array.prototype.forEach.call(document.querySelectorAll('canvas'), function (c) {
      var r = c.getBoundingClientRect();
      if (r.width < 120 || r.height < 120) return;
      wide = Math.max(wide, r.width);
      high = Math.max(high, r.height);
      if (r.width * r.height > board.width * board.height) board = r;
    });
    if (stuck || (high && all < innerHeight * 1.7)) high = Math.max(high, all);
    var size = { wide: Math.ceil(wide), high: Math.ceil(high), innerWide: innerWidth, innerHigh: innerHeight, boardWide: Math.round(board.width), boardHigh: Math.round(board.height), boardLeft: Math.round(board.left || 0), reach: board.width ? Math.ceil(reach()) : 0 };
    size.back = papered ? 'rgb(255, 255, 255)' : getComputedStyle(b).backgroundColor;
    var text = JSON.stringify(size);
    if (text !== lastSize) { lastSize = text; tell('NEXORA_CARTRIDGE_SIZE', size); }
  }
  function measureSoon(ms) { if (!sizeTimer) sizeTimer = setTimeout(measure, ms); }
  window.addEventListener('load', function () {
    [60, 500, 1500, 4000].forEach(function (ms) { setTimeout(measure, ms); });
    if (window.ResizeObserver && document.body) new ResizeObserver(function () { measureSoon(200); }).observe(document.body);
  });
  window.addEventListener('resize', function () { measureSoon(120); });
  // The board often comes only after the press on Start
  window.addEventListener('click', function () { setTimeout(measure, 300); setTimeout(measure, 1200); }, true);

  function scrolls() {
    var d = document.documentElement;
    return d.scrollHeight > innerHeight + 4 && !/hidden|clip/.test(getComputedStyle(document.body).overflowY + getComputedStyle(d).overflowY);
  }
  // A game that follows the finger itself, and does not say that the page has to stand still for it: the
  // browser would take the swipe for its own, move or reload the page, and break off the drag.
  function holdStill() {
    if (!finger || !finger.own) return;
    var d = document.documentElement, moves = scrolls();
    d.style.touchAction = moves ? '' : 'none';
    d.style.overscrollBehavior = 'none';
    if (moves) Array.prototype.forEach.call(document.querySelectorAll('canvas'), function (c) {
      if (c.offsetWidth > 120 && getComputedStyle(c).touchAction === 'auto') c.style.touchAction = 'none';
    });
  }
  // Arrows and Space that the game does not use up would move the page around it in the middle of a jump.
  // Always the last to hear of a key: Phaser and others leave a key alone that somebody has already used up.
  function still(e) {
    if (!/^(Arrow(Up|Down|Left|Right)|Space|PageUp|PageDown)$/.test(e.code) || !document.body) return;
    var t = e.target;
    if (t && t.closest && t.closest(e.code === 'Space' ? 'input,select,textarea,button,a,summary,audio,video,[role=button],[contenteditable]' : 'input,select,textarea,audio,video,[contenteditable]')) return;
    var d = document.documentElement, over = d.scrollHeight - innerHeight, up = /Up$/.test(e.code) || (e.code === 'Space' && e.shiftKey);
    // A text longer than its window can be scrolled to its end, and no further
    if (!scrolls() || over < 24 || /Left|Right/.test(e.code) || (up ? scrollY <= 1 : scrollY >= over - 1)) e.preventDefault();
  }
  window.addEventListener('keydown', function () {
    window.removeEventListener('keydown', still);
    window.addEventListener('keydown', still);
  }, true);

  // A Mac never says that a key was let go while Cmd was down, so Cmd+S in the middle of a run kept the player
  // running for good. Letting go of Cmd lets go of all the others.
  var downNow = {};
  function macKeys(e) {
    if (e.isTrusted === false) return;
    if (e.key !== 'Meta') {
      if (e.type === 'keydown') downNow[e.code] = { key: e.key, keyCode: e.keyCode }; else delete downNow[e.code];
      return;
    }
    if (e.type === 'keydown') return;
    Object.keys(downNow).forEach(function (code) {
      var up = new KeyboardEvent('keyup', { code: code, key: downNow[code].key, bubbles: true });
      var number = downNow[code].keyCode;
      ['keyCode', 'which'].forEach(function (name) { Object.defineProperty(up, name, { get: function () { return number; } }); });
      delete downNow[code];
      (document.activeElement || document.body || document).dispatchEvent(up);
    });
  }
  window.addEventListener('keydown', macKeys, true);
  window.addEventListener('keyup', macKeys, true);

  // A tablet with a keyboard: the first real key tells the page to clear its buttons off the game
  window.addEventListener('keydown', function first(e) {
    if (!e.isTrusted || !e.code || (e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')))) return;
    window.removeEventListener('keydown', first, true);
    tell('NEXORA_CARTRIDGE_KEYBOARD');
  }, true);

  // Filling the screen is up to the page around the frame. The game asks, and hears how it went.
  var full = false;
  function askFull(on) { tell('NEXORA_CARTRIDGE_FULLSCREEN', { on: on }); return Promise.resolve(); }
  [window.Element && window.Element.prototype, document].forEach(function (on) {
    if (!on) return;
    ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen', 'mozRequestFullScreen'].forEach(function (name) {
      if (on !== document) put(on, name, function () { return askFull(true); });
    });
    ['exitFullscreen', 'webkitExitFullscreen', 'mozCancelFullScreen'].forEach(function (name) {
      if (on === document) put(on, name, function () { return askFull(false); });
    });
  });
  function answer(target, name, get) {
    try { Object.defineProperty(target, name, { configurable: true, get: get }); } catch (_) {}
  }
  ['fullscreenEnabled', 'webkitFullscreenEnabled'].forEach(function (name) { answer(document, name, function () { return true; }); });
  ['fullscreenElement', 'webkitFullscreenElement'].forEach(function (name) {
    answer(document, name, function () { return full ? document.documentElement : null; });
  });
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data || e.data.type !== 'NEXORA_CARTRIDGE_FULLSCREEN_STATE') return;
    if (full === Boolean(e.data.payload && e.data.payload.on)) return;
    full = !full;
    document.dispatchEvent(new Event('fullscreenchange', { bubbles: true }));
    document.dispatchEvent(new Event('webkitfullscreenchange', { bubbles: true }));
  });

  // How the phone is held: the page hears the sensors and passes it on, see tilt.js
  function feel(data) {
    var e = new Event(data.type);
    for (var k in data) if (k !== 'type') answer(e, k, (function (v) { return function () { return v; }; })(data[k]));
    window.dispatchEvent(e);
  }
  var yes = [];
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data) return;
    if (e.data.type === 'NEXORA_CARTRIDGE_TILT' && e.data.payload && /^device(orientation|motion)$/.test(e.data.payload.type)) feel(e.data.payload);
    if (e.data.type === 'NEXORA_CARTRIDGE_TILT_ANSWER') yes.splice(0).forEach(function (tell) { tell(e.data.payload && e.data.payload.on ? 'granted' : 'denied'); });
  });
  if (window.parent !== window) ['DeviceOrientationEvent', 'DeviceMotionEvent'].forEach(function (name) {
    if (!window[name] || typeof window[name].requestPermission !== 'function') return;
    put(window[name], 'requestPermission', function () {
      return new Promise(function (done) {
        yes.push(done);
        window.parent.postMessage({ type: 'NEXORA_CARTRIDGE_TILT_ASK' }, '*');
      });
    });
  });

  // More that a frame without an address answers with an error: turning the screen, an app of one's
  // own that works offline, and new addresses for every screen of the game.
  if (window.screen && screen.orientation) put(screen.orientation, 'lock', function () { return Promise.resolve(); });
  try { if (window.Navigator) delete Navigator.prototype.serviceWorker; } catch (_) {}
  if (window.history) {
    ['pushState', 'replaceState'].forEach(function (name) {
      var real = history[name];
      put(history, name, function () { try { return real.apply(history, arguments); } catch (_) {} });
    });
    // Back and forward would leave the page the game stands on
    ['back', 'forward', 'go'].forEach(function (name) { put(history, name, function () {}); });
  }

  // An iPhone zooms the page into a field with letters under 16 points, and stays there
  if (window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none')) window.addEventListener('touchstart', function (e) {
    var field = e.target && e.target.closest && e.target.closest('input,textarea,select');
    if (field && parseFloat(getComputedStyle(field).fontSize) < 16) field.style.setProperty('font-size', '16px', 'important');
  }, { capture: true, passive: true });
  // A finger as a mouse, for games that know nothing else: down, move, up and click at the same places
  // a mouse would give them, a look around in games that catch the mouse, and things dragged and dropped.
  var finger = ${FINGER_SLOT}, longPress = false;
  // Held still for a moment, a finger is the right button: flags in a minefield, a second kind of shot
  if (finger && finger.hold) (function () {
    var timer = 0, over = 0, x = 0, y = 0;
    var calm = document.createElement('style');
    calm.textContent = ':not(input):not(textarea){-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}';
    document.documentElement.appendChild(calm);
    function right(type, target, down) {
      if (finger.calm && window.PointerEvent && type !== 'contextmenu') target.dispatchEvent(new PointerEvent(type.replace('mouse', 'pointer'), { bubbles: true, cancelable: true, view: window, pointerType: 'mouse', button: 2, buttons: down ? 2 : 0, clientX: x, clientY: y }));
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window, button: 2, buttons: down ? 2 : 0, clientX: x, clientY: y }));
    }
    var opt = { capture: true, passive: true };
    window.addEventListener('touchstart', function (e) {
      clearTimeout(timer);
      longPress = false;
      var t = e.changedTouches[0], target = e.target;
      if ((e.touches || []).length > 1 || !target.closest || target.closest('input,textarea,select,a')) return;
      x = t.clientX; y = t.clientY;
      timer = setTimeout(function () {
        longPress = true;
        try { navigator.vibrate(15); } catch (_) {}
        right('mousedown', target, true);
        right('mouseup', target, false);
        right('contextmenu', target, false);
      }, 420);
    }, opt);
    window.addEventListener('touchmove', function (e) {
      var t = e.changedTouches[0];
      if (Math.abs(t.clientX - x) + Math.abs(t.clientY - y) > 12) clearTimeout(timer);
    }, opt);
    ['touchend', 'touchcancel'].forEach(function (name) {
      window.addEventListener(name, function () { clearTimeout(timer); over = Date.now(); }, opt);
    });
    // Android sends its own menu a moment later, and an iPhone a press when the finger leaves: once is enough
    ['contextmenu', 'click'].forEach(function (name) {
      window.addEventListener(name, function (e) {
        if (!e.isTrusted || !longPress || (name === 'click' && Date.now() - over > 600)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
    });
  })();
  if (finger && (finger.mouse || finger.drag)) (function () {
    var id = null, on = null, x = 0, y = 0, x0 = 0, y0 = 0, since = 0;
    var LEAVE = 'a,button,input,select,textarea,label,summary,audio,video,[role=button],[contenteditable]';
    function mouse(type, t, target, down, speed) {
      var by = speed || 1;
      if (finger.calm && window.PointerEvent && type !== 'click') target.dispatchEvent(new PointerEvent(type.replace('mouse', 'pointer'), { bubbles: true, cancelable: true, view: window, pointerType: 'mouse', button: 0, buttons: down ? 1 : 0, clientX: t.clientX, clientY: t.clientY }));
      var e = new MouseEvent(type, {
        bubbles: true, cancelable: true, view: window, detail: type === 'mousemove' ? 0 : 1, button: 0, buttons: down ? 1 : 0,
        clientX: t.clientX, clientY: t.clientY, screenX: t.screenX, screenY: t.screenY, movementX: (t.clientX - x) * by, movementY: (t.clientY - y) * by
      });
      if (e.movementX === undefined) { put(e, 'movementX', (t.clientX - x) * by); put(e, 'movementY', (t.clientY - y) * by); }
      target.dispatchEvent(e);
      x = t.clientX; y = t.clientY;
    }

    // A phone has no mouse to catch: the game is told it has it, and a drag then turns the view.
    var caught = null;
    function changed() { setTimeout(function () { document.dispatchEvent(new Event('pointerlockchange')); }, 0); }
    put(Element.prototype, 'requestPointerLock', function () { caught = this; changed(); return Promise.resolve(); });
    put(document, 'exitPointerLock', function () { if (caught) { caught = null; changed(); } });
    try { Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: function () { return caught; } }); } catch (_) {}

    // Drag and drop: what is held, its picture under the finger, and what it is over
    var held = null, ghost = null, over = null, welcome = false, parcel = null;
    function dnd(type, t, target) {
      var e;
      try { e = new DragEvent(type, { bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY, dataTransfer: parcel }); }
      catch (_) { e = new Event(type, { bubbles: true, cancelable: true }); }
      if (!e.dataTransfer) put(e, 'dataTransfer', parcel);
      return target.dispatchEvent(e);
    }
    function dragTo(t) {
      if (!ghost) {
        if (Math.abs(t.clientX - x0) + Math.abs(t.clientY - y0) < 8) return;
        try { parcel = new DataTransfer(); } catch (_) {
          var kept = {};
          parcel = { types: [], setData: function (k, v) { kept[k] = String(v); }, getData: function (k) { return kept[k] || ''; }, clearData: function () { kept = {}; }, setDragImage: function () {} };
        }
        if (!dnd('dragstart', t, held)) { held = null; return; }
        var r = held.getBoundingClientRect();
        ghost = held.cloneNode(true);
        ghost.removeAttribute('id');
        ghost.style.cssText += ';position:fixed;margin:0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;opacity:.8;pointer-events:none;z-index:2147483646;transition:none';
        document.body.appendChild(ghost);
      }
      ghost.style.transform = 'translate(' + (t.clientX - x0) + 'px,' + (t.clientY - y0) + 'px)';
      dnd('drag', t, held);
      var under = document.elementFromPoint(t.clientX, t.clientY) || document.body;
      if (under !== over) {
        dnd('dragenter', t, under);
        if (over) dnd('dragleave', t, over);
        over = under;
      }
      welcome = !dnd('dragover', t, under);
    }
    function dropAt(t, cancelled) {
      var thing = held, moved = Boolean(ghost);
      if (ghost) ghost.remove();
      held = ghost = null;
      if (!moved) { if (!cancelled) mouse('click', t, thing, false); return; }
      if (over && welcome && !cancelled) dnd('drop', t, over);
      dnd('dragend', t, thing);
      over = null; welcome = false;
    }

    function mine(e) {
      return Array.prototype.find.call(e.changedTouches, function (t) { return t.identifier === id; });
    }
    // A field with flags: the press goes on when the finger has left, unless it was held still or moved away
    if (finger.calm) {
      ['pointerdown', 'pointermove', 'pointerup'].forEach(function (name) {
        window.addEventListener(name, function (e) { if (e.isTrusted && e.pointerType === 'touch' && !e.target.closest(LEAVE)) e.stopImmediatePropagation(); }, true);
      });
    }
    var opt = { capture: true, passive: false };
    window.addEventListener('touchstart', function (e) {
      if (id !== null || !e.target || !e.target.closest || e.target.closest(LEAVE)) return;
      var thing = finger.drag ? e.target.closest('[draggable="true"]') : null;
      if (!thing && (!finger.mouse || (e.target.tagName !== 'CANVAS' && !caught && scrolls()))) return;
      e.preventDefault();
      if (finger.only) e.stopImmediatePropagation();
      var t = e.changedTouches[0];
      id = t.identifier; on = e.target; x = x0 = t.clientX; y = y0 = t.clientY; since = Date.now();
      if (thing) { held = thing; return; }
      if (caught) return;
      mouse('mousemove', t, on, false);
      if (finger.calm) { e.stopImmediatePropagation(); return; }
      mouse('mousedown', t, on, true);
    }, opt);
    window.addEventListener('touchmove', function (e) {
      var t = mine(e);
      if (!t) return;
      e.preventDefault();
      if (finger.only) e.stopImmediatePropagation();
      if (finger.calm) { e.stopImmediatePropagation(); mouse('mousemove', t, document.elementFromPoint(t.clientX, t.clientY) || on, false); return; }
      if (held) dragTo(t);
      else if (caught) mouse('mousemove', t, caught, false, 2.2);
      else mouse('mousemove', t, document.elementFromPoint(t.clientX, t.clientY) || on, true);
    }, opt);
    function end(e) {
      var t = mine(e);
      if (!t) return;
      e.preventDefault();
      if (finger.only) e.stopImmediatePropagation();
      id = null;
      if (held) { dropAt(t, e.type !== 'touchend'); return; }
      var tap = e.type === 'touchend';
      if (finger.calm) {
        e.stopImmediatePropagation();
        if (!tap || longPress || Math.abs(t.clientX - x0) + Math.abs(t.clientY - y0) > 14) return;
        mouse('mousedown', t, on, true);
      }
      if (caught) {
        // Turning the view is no shot: only a short tap presses the button
        if (!tap || Date.now() - since > 260 || Math.abs(t.clientX - x0) + Math.abs(t.clientY - y0) > 14) return;
        on = caught;
        mouse('mousedown', t, on, true);
      }
      var under = caught || document.elementFromPoint(t.clientX, t.clientY) || on;
      mouse('mouseup', t, under, false);
      if (tap && under === on && !longPress) mouse('click', t, on, false);
    }
    window.addEventListener('touchend', end, opt);
    window.addEventListener('touchcancel', end, opt);
  })();
})();
</script>`;

/** The line of the frame's first script that knows its own number. */
export const LINE_MARK = '/*nexora-line*/';

/**
 * The line of code an error came from, out of the document the frame got, or ''. Some browsers count
 * from the top of that document; Chrome starts at one again with every script.
 */
export function brokenLine(html, { message = '', line = 0, col = 0, here = 0 } = {}) {
  const lines = String(html || '').split('\n');
  const mark = lines.findIndex((l) => l.includes(LINE_MARK)) + 1;
  if (!(line > 0) || !(here > 0) || !mark) return '';
  const start = html.lastIndexOf('<script', html.indexOf(LINE_MARK));
  if (here !== mark - html.slice(0, html.indexOf('>', start)).split('\n').length + 1) return lines[line - here + mark - 1]?.trim() || '';
  const fits = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script/gi)].map((m) => m[1].split('\n')[line - 1] || '').filter((l) => l.trim() && l.length >= col - 1);
  const words = message.match(/[A-Za-z_$][\w$]{2,}/g) || [];
  const named = fits.filter((l) => words.some((w) => !/^(?:Uncaught|TypeError|ReferenceError|Error|Cannot|read|properties|null|undefined|reading|not|defined|function|the|set)$/.test(w) && l.includes(w)));
  return (named.length === 1 ? named[0] : fits.length === 1 ? fits[0] : '').trim();
}

/** Where a made game's save is kept: with the saves of the built-in games, so backup and reset know it. */
export const saveSlotFor = (id) => `made-${String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`.slice(0, 64);

const literal = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

/** What a game saved, as plain text values, or an empty object when it is not that. */
export function tidySave(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const out = {};
  let size = 0;
  for (const [key, value] of Object.entries(data)) {
    if (typeof value !== 'string') continue;
    size += key.length + value.length;
    if (size > MAX_SAVE_CHARS) return {};
    out[key] = value;
  }
  return out;
}

/**
 * The compiled document with the player's save and a message that outlived a reload written in, and
 * what a finger has to stand in for (fingerFor() in gameControls.js). `typed`: the game takes words (takesTyping()).
 */
export function withSavedState(html, save, note = '', finger = null, pace = 0, link = '', typed = false) {
  return html.replace(SAVE_SLOT, () => literal(tidySave(save))).replace(NOTE_SLOT, () => literal(String(note))).replace(FINGER_SLOT, () => literal(finger)).replace(PACE_SLOT, () => literal(Number(pace) || 0)).replace(LINK_SLOT, () => literal(String(link))).replace(TYPED_SLOT, () => literal(Boolean(typed)));
}
