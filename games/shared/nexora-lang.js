/**
 * NexoraLang: the games speak the player's language.
 *
 * The portal opens a game with ?lang=xx. This file then loads one word list
 * (games/shared/lang/xx.js, built from scripts/game-lang/*.txt) and swaps the
 * English words for it wherever a game shows them: in its page, and in text it
 * draws on a canvas. A game needs no changes of its own, and anything without a
 * translation simply stays in English. With English, nothing here runs at all.
 */
(function (global) {
  'use strict';
  const doc = global.document;
  if (!doc || global.NexoraLang) return;

  // Every game loads this file first, so this is also where an iPhone before iOS 16 learns to draw a
  // box with round corners: without it a game stops at the first one.
  [global.CanvasRenderingContext2D, global.Path2D].forEach((Kind) => {
    if (!Kind || !Kind.prototype || Kind.prototype.roundRect) return;
    Kind.prototype.roundRect = function (x, y, w, h, r) {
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
    };
  });

  // Keys on keyboards that are not laid out like an American one. The same words as in
  // portal/utils/keyLayout.js, which explains them; tests/test-key-layout.js compares the two.
  function steadyKeys(win, typed) {
    var PLACE = { KeyW: 'z', KeyZ: 'w', KeyQ: 'a', KeyA: 'q' };              // French: what the place gives
    var PRINT = { 'Semicolon,m': 'M', 'KeyY,z': 'Z', 'KeyZ,y': 'Y' };        // French M, German Z and Y
    function hear(e) {
      var code = e.code, key = e.key, t = e.target;
      if (!code || !key || key === 'Dead' || key === 'Unidentified' || key === 'Process') return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
      var command = e.ctrlKey || e.metaKey || e.altKey;
      var at = /^Key([A-Z])$/.exec(code), number = /^Digit(\d)$/.exec(code), print = PRINT[code + ',' + key.toLowerCase()];
      var now = '', then = code;
      if (at && /[^ -\u024f]/.test(key)) now = at[1];                   // another script: the Latin letter of that key
      else if (at && !typed && !command && PLACE[code] === key.toLowerCase()) now = at[1];
      else if (print) { now = print; then = 'Key' + print; }
      else if (number && !e.shiftKey && !command && !/^\d$/.test(key)) now = number[1];
      if (!now) return;
      var big = e.shiftKey !== Boolean(e.getModifierState && e.getModifierState('CapsLock'));
      var said = number ? now : big ? now : now.toLowerCase();
      var n = e.type === 'keypress' ? said.charCodeAt(0) : now.charCodeAt(0);
      var tell = function (name, value) { try { Object.defineProperty(e, name, { configurable: true, value: value }); } catch (_) {} };
      tell('key', said); tell('code', then); tell('keyCode', n); tell('which', n);
      if (e.type === 'keypress') tell('charCode', n);
    }
    ['keydown', 'keypress', 'keyup'].forEach(function (type) { win.addEventListener(type, hear, true); });
  }
  if (global.addEventListener) steadyKeys(global, Boolean(doc.documentElement && doc.documentElement.hasAttribute && doc.documentElement.hasAttribute('data-typed')));

  const LANGS = ['es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi'];
  const query = (global.location && global.location.search) || '';
  // Two people on one screen: their names on a game night (portal/pages/Night.js), or Player 1 and 2
  const named = new Set();
  global.NexoraNames = [1, 2].map((n) => {
    const given = new RegExp('[?&]p' + n + '=([^&]{1,200})').exec(query);
    let name = '';
    try { name = given ? Array.from(decodeURIComponent(given[1]).replace(/[\u0000-\u001f<>]/g, '').trim()).slice(0, 14).join('') : ''; } catch (_) { /* a broken link: no name */ }
    if (name) named.add(name);
    return name || 'Player ' + n;
  });
  const m = /[?&]lang=([a-z-]{2,5})(?:&|$)/i.exec(query);
  const lang = m ? m[1].toLowerCase() : 'en';
  const api = global.NexoraLang = { lang: LANGS.includes(lang) ? lang : 'en', t: (s) => s, add() {} };
  if (api.lang === 'en' || /[?&]preview=1(?:&|$)/.test(query)) { api.lang = 'en'; return; }

  const FRENCH_KEYS = api.lang === 'fr' && /[?&]kb=azerty(?:&|$)/.test(query);
  const RTL = api.lang === 'ar';
  // Arabic letters join and Hindi letters hang on one line, so neither takes letter spacing
  const JOINED = RTL || api.lang === 'hi';
  const RLM = '\u200f';
  const NUM = /\d+(?:[.,:]\d+)*/g;
  const exact = new Map();
  const patterns = [];     // lines with {0}: words in the middle that change
  const seen = new Map();  // what was looked up lately, since a canvas asks every frame
  const outputs = new Set();
  // The games review asks for the English lines that have no translation yet
  const missed = /[?&]langlog=1(?:&|$)/.test(query) ? (api.missed = new Set()) : null;

  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /** Called by the word list with { English: translation }, and the lines one game says its own way. */
  api.add = function (words, own) {
    const game = (/\/games\/active\/([a-z0-9-]+)\//.exec((global.location && global.location.pathname) || '') || [])[1];
    if (own && game && own[game]) words = Object.assign({}, words, own[game]);
    Object.keys(words).forEach((k) => {
      // "# of 3 stars" keeps its own 3, so it is looked up by its shape as well, like the lines with names
      const shaped = /\{\d\}/.test(k) || (k.indexOf('#') >= 0 && /\d/.test(k));
      if (!shaped) { exact.set(k, words[k]); return; }
      const order = [];
      const src = k.split(/(\{\d\}|#)/).map((p) => {
        if (p === '#') { order.push('#'); return '(\\d+(?:[.,:]\\d+)*)'; }
        if (/^\{\d\}$/.test(p)) { order.push(p); return '(.+?)'; }
        return escapeRe(p);
      }).join('');
      patterns.push({ re: new RegExp('^' + src + '$'), order, out: words[k], own: k.replace(/\{\d\}|#/g, '').length });
    });
    // The line with the most words of its own first: "Next: {0} against the {1}" before "Next: {0}"
    patterns.sort((a, b) => b.own - a.own);
    seen.clear();
  };

  function find(s) {
    if (exact.has(s)) return exact.get(s);
    const nums = s.match(NUM);
    if (nums) {
      const hit = exact.get(s.replace(NUM, '#'));
      if (hit !== undefined) { let i = 0; return hit.replace(/#/g, () => (i < nums.length ? nums[i++] : '')); }
    }
    for (let i = 0; i < patterns.length; i++) {
      const p = patterns[i];
      const hit = p.re.exec(s);
      if (!hit) continue;
      const words = {};
      const figures = [];
      p.order.forEach((slot, n) => {
        if (slot === '#') figures.push(hit[n + 1]);
        else { const w = named.has(hit[n + 1]) ? undefined : find(hit[n + 1].trim()); words[slot] = w === undefined ? hit[n + 1] : w; }
      });
      let f = 0;
      return p.out.replace(/\{\d\}|#/g, (slot) => (slot === '#' ? (figures[f++] || '') : words[slot]));
    }
    return undefined;
  }

  // The games write 8,450. In half of these languages that reads as eight and a bit.
  const THOUSANDS = { es: '.', 'pt-br': '.', de: '.', tr: '.', fr: '\u00a0' }[api.lang];
  const GROUPED = /(^|[^\d.,])(\d{1,3}(?:,\d{3})+)(?![\d,]|\.\d)/g;
  // India counts in lakhs: 12,34,567
  const grouped = api.lang === 'hi' ? (n) => n.replace(/,/g, '').replace(/\B(?=(?:\d\d)*\d{3}$)/g, ',') : THOUSANDS && ((n) => n.replace(/,/g, THOUSANDS));
  const localNumbers = (s) => (grouped && s.indexOf(',') > 0 ? s.replace(GROUPED, (all, before, figure) => before + grouped(figure)) : s);

  const SWAPPED = { W: 'Z', A: 'Q', Z: 'W' };
  const frenchKeys = (s) => s.replace(/\bWASD\b/g, 'ZQSD').replace(/(^|[^A-Za-z\u00c0-\u017f])([WAZ])(?![A-Za-z\u00c0-\u017f])/g, (all, before, k) => before + SWAPPED[k]);

  /** The player's words for an English line, or the line itself. */
  api.t = function (text) {
    if (typeof text !== 'string' || text.length < 2 || text.length > 400 || named.has(text)) return text;
    if (seen.has(text)) return seen.get(text);
    let out = text;
    if (/[A-Za-z]{2}/.test(text)) {
      const core = text.trim().replace(/\s+/g, ' ');
      const hit = find(core);
      if (hit !== undefined) {
        const lead = /^\s*/.exec(text)[0];
        const tail = /\s*$/.exec(text)[0];
        out = lead + (RTL ? RLM + hit + RLM : hit) + tail;
      }
    }
    if (FRENCH_KEYS && /\bW A S D\b|\bWASD\b|\bA and D\b|\bShift or Z\b/.test(text)) out = frenchKeys(out);
    out = localNumbers(out);
    if (missed && out === text && /[a-z]{2}/.test(text) && missed.size < 400) missed.add(text.trim());
    if (seen.size > 1500) seen.clear();
    seen.set(text, out);
    if (out !== text) {
      if (outputs.size > 3000) outputs.clear();
      outputs.add(out);
    }
    return out;
  };

  // ---- The game's own page -------------------------------------------------
  const NAME = '[translate="no"], .logo, .game-title'; // a game's name is a name in every language
  const SKIP = /^(?:SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/;
  const ATTRS = ['aria-label', 'title', 'placeholder', 'data-hint', 'alt', 'aria-valuetext'];

  function textNode(n) {
    const v = n.nodeValue;
    const host = n.parentElement;
    if (!v || outputs.has(v) || !host || SKIP.test(host.tagName) || host.closest(NAME)) return;
    const out = api.t(v);
    if (out !== v) n.nodeValue = out;
  }
  function attrs(el) {
    for (let i = 0; i < ATTRS.length; i++) {
      const v = el.getAttribute(ATTRS[i]);
      if (!v || outputs.has(v) || (el.matches && el.matches(NAME))) continue;
      const out = api.t(v);
      if (out !== v) el.setAttribute(ATTRS[i], out);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { textNode(root); return; }
    if (root.nodeType !== 1 || SKIP.test(root.tagName)) return;
    attrs(root);
    const it = doc.createTreeWalker(root, 5 /* elements and text */);
    for (let n = it.nextNode(); n; n = it.nextNode()) {
      if (n.nodeType === 3) textNode(n); else attrs(n);
    }
  }
  function watch() {
    doc.documentElement.lang = api.lang === 'pt-br' ? 'pt-BR' : api.lang;
    // Capitals follow the language: Turkish would turn "Pinball" into "PİNBALL". A name stays English.
    if (doc.querySelectorAll) doc.querySelectorAll(NAME).forEach((el) => { el.lang = 'en'; });
    walk(doc.documentElement);
    new MutationObserver((list) => {
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        if (r.type === 'characterData') textNode(r.target);
        else if (r.type === 'attributes') attrs(r.target);
        else r.addedNodes.forEach(walk);
      }
    }).observe(doc.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  // ---- Text drawn on a canvas ----------------------------------------------
  function patchCanvas(Ctx) {
    if (!Ctx || !Ctx.prototype) return;
    ['fillText', 'strokeText', 'measureText'].forEach((name) => {
      const own = Ctx.prototype[name];
      if (typeof own !== 'function') return;
      Ctx.prototype[name] = function (text) {
        const out = api.t(typeof text === 'string' ? text : String(text));
        arguments[0] = out;
        // Spaced letters would pull joined Arabic writing apart
        if (JOINED && out !== text && this.letterSpacing && this.letterSpacing !== '0px') {
          const was = this.letterSpacing;
          this.letterSpacing = '0px';
          try { return own.apply(this, arguments); } finally { this.letterSpacing = was; }
        }
        return own.apply(this, arguments);
      };
    });
  }

  patchCanvas(global.CanvasRenderingContext2D);
  patchCanvas(global.OffscreenCanvasRenderingContext2D);
  // Joined writing takes no letter spacing, and a line that starts in Arabic reads from
  // the right even with a rival's name in it. Japanese breaks between phrases, not inside a word.
  const CSS = {
    ar: ':lang(ar), :lang(ar) *:not(.logo):not(.logo *):not(.game-title):not(.game-title *) { letter-spacing: 0 !important; }'
      + ':lang(ar) :is(p, h2, h3, li, button, div) { unicode-bidi: plaintext; }',
    ja: ':lang(ja) { word-break: auto-phrase; }'
      + ':lang(ja) :is(button, label, h1, h2, h3, li, [class*="label"], [class*="hud"], [class*="chip"]) { word-break: keep-all; overflow-wrap: break-word; }',
    // The line along the top of Hindi letters must not break between them
    hi: ':lang(hi), :lang(hi) *:not(.logo):not(.logo *):not(.game-title):not(.game-title *) { letter-spacing: 0 !important; }'
  }[api.lang];
  if (CSS) {
    const st = doc.createElement('style');
    st.textContent = CSS;
    (doc.head || doc.documentElement).appendChild(st);
  }
  // The list has to be there before the game draws its first words, so it loads in line.
  const own = (doc.currentScript && doc.currentScript.src) || '';
  const src = (/nexora-lang\.js/.test(own) ? own.replace(/nexora-lang\.js.*$/, '') : '/games/shared/') + 'lang/' + api.lang + '.js';
  if (doc.readyState === 'loading' && typeof doc.write === 'function') doc.write('<script src="' + src + '"><\/script>');
  else { const s = doc.createElement('script'); s.src = src; s.onload = () => walk(doc.documentElement); (doc.head || doc.documentElement).appendChild(s); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', watch, { once: true });
  else watch();
})(typeof window !== 'undefined' ? window : globalThis);
