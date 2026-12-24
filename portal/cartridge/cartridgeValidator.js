/**
 * NexoraPlay Zero-Ops BYOG AI Cartridge Validator, Air-Gap Compiler & Share Codec
 *
 * Security Invariants:
 *  - Enforces <= 512 KB raw HTML ceiling.
 *  - Strips <base>, <meta http-equiv="refresh">, untrusted CSP metas, and conflicting importmaps.
 *  - Injects strict Air-Gapped <meta http-equiv="Content-Security-Policy"> blocking all external
 *    network exfiltration, forms, frames, and objects while allowing local /vendor/ ESM & WASM.
 *  - Injects a local <script type="importmap"> for the libraries in shared/game-modules.js.
 *  - Gives the frame a localStorage of its own (browserStandIns.js), kept per game by the page.
 *  - Injects PostMessage control bridge relaying parent touch, gamepad, and mute signals
 *    strictly without exposing parent DOM or storage.
 *  - Implements Tier 1 (< 1,800-char #cart=<deflate-base64url>) & Tier 2 (/api/cart) share protocol.
 */

import { normalizeCdnLibraries } from '../../shared/cdn-libraries.js';
import { cutLine } from '../../shared/plain-line.js';
import { packDeflate, unpackDeflate } from '../utils/deflate.js';
import { STAND_INS_SCRIPT } from './browserStandIns.js';
import { makerKits } from './makerKits.js';
import { ownSounds } from './ownSounds.js';
import { ownPictures } from './ownPictures.js';
import { pagesAsFile, pagesOf, placeScript } from './morePages.js';
import { inlineClassicLibraries, inlineFonts, inlineModules, moduleAddresses } from './libraryLoader.js';

export const MAX_CARTRIDGE_BYTES = 512 * 1024;
export const TIER1_HASH_MAX_CHARS = 1800;
export const TIER2_PAYLOAD_MAX_BYTES = 64 * 1024;

function getUtf8ByteLength(str) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).byteLength;
  }
  return unescape(encodeURIComponent(str)).length;
}

function bytesToBase64Url(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url) {
  const normalized = String(b64url || '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

async function deflateBytes(inputBytes) {
  return { codec: 'z', bytes: await packDeflate(inputBytes) };
}

async function inflateBytes(compressedBytes, codec = 'z', maxBytes = MAX_CARTRIDGE_BYTES) {
  if (codec === 'r') {
    if (compressedBytes.byteLength > maxBytes) {
      throw new Error('Cartridge payload exceeds maximum size limit');
    }
    return compressedBytes;
  }
  return unpackDeflate(compressedBytes, maxBytes);
}

/**
 * Normalizes a cartridge title cleanly for UI rendering.
 */
export function sanitizeCartridgeTitle(rawTitle, fallback = 'Untitled AI Cartridge') {
  if (!rawTitle || typeof rawTitle !== 'string') return fallback;
  const cleaned = rawTitle
    .replace(/<[^>]*>/g, '')
    .replace(/[\x00-\x1F\x7F-\x9F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  return cutLine(cleaned, 80);
}

/**
 * Context-aware HTML5 tag scanner: skips HTML comments (`<!--...-->`), quoted attributes,
 * and rawtext/RCDATA elements (`script`, `style`, `title`, `textarea`) when matching tags
 * so attackers cannot smuggle fake `<head>` tags or `>` inside quotes.
 */
function findNextHtmlTagEnd(html, startIdx) {
  let quote = '';
  for (let i = startIdx + 1; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  return -1;
}

function getAttrValue(tagText, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`' + `]+))`, 'i');
  const m = tagText.match(re);
  if (!m) return '';
  return (m[1] ?? m[2] ?? m[3] ?? '').trim();
}

function stripDangerousTagsAndLocateHead(rawHtml) {
  const warnings = [];
  const pieces = [];
  const rawTextContainers = new Set(['script', 'style', 'title', 'textarea', 'xmp', 'noscript']);
  let cursor = 0;
  let headInsertIdx = -1;
  let htmlOpenInsertIdx = -1;
  let extractedTitle = '';

  const appendChunk = (str) => {
    if (str) pieces.push(str);
  };

  while (cursor < rawHtml.length) {
    const lt = rawHtml.indexOf('<', cursor);
    if (lt === -1) {
      appendChunk(rawHtml.slice(cursor));
      break;
    }
    if (lt > cursor) {
      appendChunk(rawHtml.slice(cursor, lt));
    }

    // HTML comment <!-- ... -->
    if (rawHtml.startsWith('<!--', lt)) {
      const endComment = rawHtml.indexOf('-->', lt + 4);
      const commentEnd = endComment === -1 ? rawHtml.length : endComment + 3;
      appendChunk(rawHtml.slice(lt, commentEnd));
      cursor = commentEnd;
      continue;
    }

    // DOCTYPE / processing instruction
    if (rawHtml.startsWith('<!', lt) || rawHtml.startsWith('<?', lt)) {
      const gt = findNextHtmlTagEnd(rawHtml, lt);
      const end = gt === -1 ? rawHtml.length : gt + 1;
      appendChunk(rawHtml.slice(lt, end));
      cursor = end;
      continue;
    }

    const tagMatch = rawHtml.slice(lt).match(/^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)/);
    if (!tagMatch) {
      appendChunk('<');
      cursor = lt + 1;
      continue;
    }

    const isClose = tagMatch[1] === '/';
    const tagName = tagMatch[2].toLowerCase();
    const gt = findNextHtmlTagEnd(rawHtml, lt);
    if (gt === -1) {
      appendChunk(rawHtml.slice(lt));
      break;
    }
    const tagText = rawHtml.slice(lt, gt + 1);
    cursor = gt + 1;

    if (!isClose && tagName === 'base') {
      warnings.push('Stripped disallowed <base> element.');
      continue;
    }
    if (isClose && tagName === 'base') {
      continue;
    }

    if (!isClose && tagName === 'meta') {
      const httpEquiv = getAttrValue(tagText, 'http-equiv').toLowerCase();
      if (httpEquiv === 'refresh') {
        warnings.push('Stripped disallowed <meta http-equiv="refresh"> redirect.');
        continue;
      }
      if (httpEquiv === 'content-security-policy') {
        warnings.push('Replaced embedded Content-Security-Policy with strict air-gapped policy.');
        continue;
      }
    }

    if (!isClose && tagName === 'link') {
      const rel = getAttrValue(tagText, 'rel').toLowerCase();
      const href = getAttrValue(tagText, 'href').trim();
      if (rel === 'dns-prefetch' || rel === 'preconnect') {
        warnings.push(`Stripped external <link rel="${rel}"> prefetch hint.`);
        continue;
      }
      if (/^(?:https?:)?\/\//i.test(href)) {
        warnings.push(`External <link rel="${rel || 'stylesheet'}" href="${href.slice(0, 80)}"> is blocked by the air-gapped CSP; inline styles instead.`);
      }
    }

    if (!isClose && tagName === 'form') {
      const action = getAttrValue(tagText, 'action').trim();
      if (/^(?:https?:)?\/\//i.test(action)) {
        warnings.push(`External <form action="${action.slice(0, 80)}"> is blocked by the air-gapped CSP.`);
      }
    }

    if (!isClose && rawTextContainers.has(tagName)) {
      const closeRe = new RegExp(`<\\/\\s*${tagName}\\b[^>]*>`, 'i');
      const rest = rawHtml.slice(cursor);
      const cm = rest.match(closeRe);
      const innerEnd = cm ? cursor + cm.index : rawHtml.length;
      const closeEnd = cm ? innerEnd + cm[0].length : rawHtml.length;
      const innerText = rawHtml.slice(cursor, innerEnd);

      if (tagName === 'script' && getAttrValue(tagText, 'type').toLowerCase() === 'importmap') {
        warnings.push('Replaced embedded importmap with local offline /vendor/ importmap.');
        cursor = closeEnd;
        continue;
      }
      if (tagName === 'script') {
        const scriptSrc = getAttrValue(tagText, 'src').trim();
        if (/^(?:https?:)?\/\//i.test(scriptSrc)) {
          warnings.push(`External <script src="${scriptSrc.slice(0, 80)}"> is blocked by the air-gapped CSP; bundle code inline or import from the offline /vendor/ importmap.`);
        }
      }
      if (tagName === 'title' && !extractedTitle) {
        extractedTitle = innerText;
      }

      appendChunk(rawHtml.slice(lt, closeEnd));
      cursor = closeEnd;
      continue;
    }

    appendChunk(tagText);
    if (!isClose && tagName === 'head' && headInsertIdx === -1) {
      headInsertIdx = pieces.reduce((acc, s) => acc + s.length, 0);
    } else if (!isClose && tagName === 'html' && htmlOpenInsertIdx === -1) {
      htmlOpenInsertIdx = pieces.reduce((acc, s) => acc + s.length, 0);
    }
  }

  return {
    sanitizedHtml: pieces.join(''),
    warnings,
    extractedTitle,
    headInsertIdx,
    htmlOpenInsertIdx
  };
}

/**
 * Extracts clean <title> text from untrusted HTML.
 */
export function extractCartridgeTitle(rawHtml, fallback = 'Untitled AI Cartridge') {
  if (typeof rawHtml !== 'string') return fallback;
  const scanned = stripDangerousTagsAndLocateHead(rawHtml);
  const rawTitle = scanned.extractedTitle;
  if (!rawTitle) return fallback;
  const decoded = rawTitle
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/^\s*CodePen - (?=\S)/, '');
  return sanitizeCartridgeTitle(decoded, fallback);
}

/**
 * Validates and sanitizes an untrusted single-file .html cartridge.
 * Uses context-aware HTML5 scanning so `<head>` / `<meta>` smuggling inside comments or RCDATA fails.
 */
export function validateCartridgeHtml(rawHtml, options = {}) {
  if (typeof rawHtml !== 'string') {
    return { valid: false, error: 'Cartridge HTML must be a string.', byteSize: 0, warnings: [] };
  }

  const trimmed = rawHtml.trim();
  if (!trimmed) {
    return { valid: false, error: 'Cartridge HTML file is empty.', byteSize: 0, warnings: [] };
  }

  // AI tools often load Phaser, p5, three.js and friends from a CDN, which the sandbox blocks.
  // Point the well-known files at NexoraPlay's own copies before anything else looks at the game.
  const libraries = normalizeCdnLibraries(rawHtml, { drop: true });
  rawHtml = libraries.html;

  const byteSize = getUtf8ByteLength(rawHtml);
  if (byteSize > MAX_CARTRIDGE_BYTES) {
    return {
      valid: false,
      error: `Cartridge size (${(byteSize / 1024).toFixed(1)} KB) exceeds the 512 KB limit.`,
      byteSize,
      warnings: []
    };
  }

  const scanned = stripDangerousTagsAndLocateHead(rawHtml);
  const fallbackTitle = options.fallbackTitle || 'Untitled AI Cartridge';
  const title = extractCartridgeTitle(scanned.sanitizedHtml, fallbackTitle);

  const libraryNotes = libraries.swapped.map(name => `Using NexoraPlay's built-in copy of ${name} instead of the CDN link.`);
  return {
    valid: true,
    error: null,
    sanitizedHtml: scanned.sanitizedHtml,
    title,
    byteSize,
    librariesSwapped: libraries.swapped,
    warnings: [...libraryNotes, ...scanned.warnings]
  };
}

/**
 * Builds the strict air-gapped CSP string for a cartridge running inside an opaque 'null'-origin iframe.
 */
export function buildCartridgeCsp(portalOrigin) {
  const origin = normalizePortalOrigin(portalOrigin);
  return [
    `default-src 'none'`,
    `script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: ${origin}/vendor/ ${origin}/games/shared/`,
    `style-src 'unsafe-inline' ${origin}/games/shared/`,
    `font-src data: ${origin}/fonts/`,
    `img-src data: blob:`,
    `media-src data: blob:`,
    `connect-src blob: data: ${origin}/vendor/`,
    `worker-src 'none'`,
    `child-src 'none'`,
    `form-action 'none'`,
    `frame-src 'none'`,
    `object-src 'none'`,
    `base-uri 'none'`
  ].join('; ') + ';';
}

/**
 * Builds the local offline importmap JSON mapping popular 3D/2D/physics libraries to /vendor/.
 */
export function buildCartridgeImportMap(portalOrigin) {
  const origin = normalizePortalOrigin(portalOrigin);
  return {
    imports: moduleAddresses(origin)
  };
}

function normalizePortalOrigin(portalOrigin) {
  if (portalOrigin && typeof portalOrigin === 'string' && /^https?:\/\/[^/\s"'<>]+$/i.test(portalOrigin.trim())) {
    return portalOrigin.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null') {
    return window.location.origin.replace(/\/+$/, '');
  }
  return 'https://nexoraplay.pages.dev';
}

/**
 * Generates the isolated postMessage control bridge injected into compiled cartridges.
 * Relays mute, virtual touch keys, gamepad state, and canvas cover capture without parent storage access.
 */
function buildPostMessageBridgeScript(safeTitleJson) {
  return `<script>
(function () {
  'use strict';
  if (window.__NEXORA_CARTRIDGE_BRIDGE__) return;
  window.__NEXORA_CARTRIDGE_BRIDGE__ = true;

  // Hard-disable WebRTC ICE/STUN DNS exfiltration & beacon leaks before any user script runs
  // A game that plays over such a line hears that it failed, instead of stopping at the first word.
  function NoLine() {
    var me = new EventTarget();
    function says(on, type) { var e = new Event(type); if (typeof on['on' + type] === 'function') on['on' + type](e); on.dispatchEvent(e); }
    function later(value) { return function () { return Promise.resolve(value); }; }
    me.connectionState = me.iceConnectionState = me.iceGatheringState = 'new';
    me.signalingState = 'stable';
    me.localDescription = me.remoteDescription = null;
    me.createDataChannel = function (label) {
      var line = new EventTarget();
      line.label = String(label); line.readyState = 'connecting'; line.bufferedAmount = 0;
      line.send = function () { throw new DOMException('The line is not open', 'InvalidStateError'); };
      line.close = function () { line.readyState = 'closed'; };
      setTimeout(function () { line.readyState = 'closed'; says(line, 'close'); }, 400);
      return line;
    };
    me.createOffer = later({ type: 'offer', sdp: '' });
    me.createAnswer = later({ type: 'answer', sdp: '' });
    ['setLocalDescription', 'setRemoteDescription', 'addIceCandidate', 'getStats'].forEach(function (name) { me[name] = later(); });
    ['addTrack', 'removeTrack', 'addStream', 'addTransceiver', 'setConfiguration', 'restartIce'].forEach(function (name) { me[name] = function () {}; });
    ['getSenders', 'getReceivers', 'getTransceivers'].forEach(function (name) { me[name] = function () { return []; }; });
    me.close = function () { me.connectionState = me.iceConnectionState = me.signalingState = 'closed'; };
    setTimeout(function () {
      if (me.connectionState === 'closed') return;
      me.connectionState = me.iceConnectionState = 'failed';
      says(me, 'iceconnectionstatechange');
      says(me, 'connectionstatechange');
    }, 400);
    return me;
  }
  ['RTCPeerConnection', 'webkitRTCPeerConnection', 'mozRTCPeerConnection', 'RTCDataChannel'].forEach(function (api) {
    try {
      Object.defineProperty(window, api, { value: api === 'RTCPeerConnection' ? NoLine : undefined, writable: false, configurable: false });
    } catch (_) {}
  });
  try {
    if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
      Object.defineProperty(navigator, 'sendBeacon', {
        value: function () { return false; },
        writable: false,
        configurable: false
      });
    }
  } catch (_) {}

  var isMuted = false;
  var muteListeners = [];
  var trackedAudioContexts = [];
  var inputState = { dx: 0, dy: 0, actionA: false, actionB: false, gamepad: null };

  // Hook WebAudio contexts cleanly for parent mute synchronization (GEMINI.md Rule 6)
  var NativeAudioCtx = window.AudioContext || window.webkitAudioContext;
  if (typeof NativeAudioCtx === 'function') {
    var WrappedAudioContext = function () {
      var ctx = new (Function.prototype.bind.apply(NativeAudioCtx, [null].concat(Array.prototype.slice.call(arguments))))();
      trackedAudioContexts.push(ctx);
      return ctx;
    };
    WrappedAudioContext.prototype = NativeAudioCtx.prototype;
    try {
      window.AudioContext = WrappedAudioContext;
      if (window.webkitAudioContext) window.webkitAudioContext = WrappedAudioContext;
    } catch (_) {}
  }

  // Everything a game sends to the speakers goes through one volume of ours. Stopping its sound clock
  // instead did not last: most games start it again with the next press.
  var outs = typeof WeakMap === 'function' ? new WeakMap() : null;
  function outOf(ctx) {
    var out = outs.get(ctx);
    if (!out) {
      out = ctx.createGain();
      out.gain.value = isMuted ? 0 : 1;
      outs.set(ctx, out);
      realConnect.call(out, ctx.destination);
    }
    return out;
  }
  var nodes = window.AudioNode && window.AudioNode.prototype;
  var realConnect = nodes && nodes.connect;
  if (outs && realConnect && window.AudioDestinationNode && typeof NativeAudioCtx === 'function') {
    var toSpeakers = function (node) { return node instanceof window.AudioDestinationNode && node.context instanceof NativeAudioCtx; };
    var realDisconnect = nodes.disconnect;
    nodes.connect = function (to) {
      if (!toSpeakers(to)) return realConnect.apply(this, arguments);
      var args = Array.prototype.slice.call(arguments, 1, 2);
      realConnect.apply(this, [outOf(to.context)].concat(args));
      return to;
    };
    nodes.disconnect = function (from) {
      if (!toSpeakers(from)) return realDisconnect.apply(this, arguments);
      return realDisconnect.apply(this, [outOf(from.context)].concat(Array.prototype.slice.call(arguments, 1, 2)));
    };
  } else outs = null;

  var refused = [];
  // Sounds played as files: remembered when they first play, silenced and given back as they were
  var sounds = [];
  function hush(el) {
    if (el.__nexoraWas === undefined) el.__nexoraWas = el.muted;
    el.muted = true;
  }
  var media = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
  var realPlay = media && media.play;
  if (realPlay) media.play = function () {
    if (sounds.indexOf(this) < 0) {
      if (sounds.length > 80) sounds = sounds.filter(function (el) { return !el.paused || el.isConnected; });
      sounds.push(this);
    }
    if (isMuted) hush(this);
    var el = this;
    var started = realPlay.apply(this, arguments);
    // Music that starts with the page is refused until the first press; most games never ask again
    if (started && started.catch) started.catch(function (err) {
      if (err && err.name === 'NotAllowedError' && (el.loop || el.duration > 10) && refused.indexOf(el) < 0) refused.push(el);
    });
    return started;
  };
  function allSounds() {
    Array.prototype.forEach.call(document.querySelectorAll('audio,video'), function (el) { if (sounds.indexOf(el) < 0) sounds.push(el); });
    return sounds;
  }

  function applyMuteState(muted) {
    isMuted = Boolean(muted);
    trackedAudioContexts.forEach(function (ctx) {
      try {
        if (outs) outOf(ctx).gain.value = isMuted ? 0 : 1;
        else if (isMuted) ctx.suspend().catch(function () {});
        else ctx.resume().catch(function () {});
      } catch (_) {}
    });
    allSounds().forEach(function (el) {
      if (isMuted) hush(el);
      else if (el.__nexoraWas !== undefined) { el.muted = el.__nexoraWas; el.__nexoraWas = undefined; }
    });
    try { if (isMuted && window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
    for (var j = 0; j < muteListeners.length; j++) {
      try { muteListeners[j](isMuted); } catch (_) {}
    }
  }

  // In a tab nobody looks at the picture stands still, so the music does too. What the game itself
  // stops in that moment stays stopped when the player is back.
  var waiting = [];
  function stayStopped(it) { waiting = waiting.filter(function (w) { return w.it !== it; }); }
  var realPause = media && media.pause;
  if (realPause) media.pause = function () { stayStopped(this); refused = refused.filter(function (el) { return el !== this; }, this); return realPause.apply(this, arguments); };
  var clocks = typeof NativeAudioCtx === 'function' && NativeAudioCtx.prototype;
  var realSuspend = clocks && clocks.suspend;
  var realResume = clocks && clocks.resume;
  var hushed = [];   // sound clocks the game itself has stopped, for a pause of its own
  if (realSuspend) clocks.suspend = function () { stayStopped(this); if (hushed.indexOf(this) < 0) hushed.push(this); return realSuspend.apply(this, arguments); };
  if (realResume) clocks.resume = function () { hushed = hushed.filter(function (c) { return c !== this; }, this); return realResume.apply(this, arguments); };

  // A sound clock made before the first press stands still, and on an iPhone it also stops for good
  // after a call or a locked screen. The next press starts it, unless the game stopped it on purpose.
  function wakeSound() {
    if (document.hidden) return;
    trackedAudioContexts.forEach(function (ctx) {
      if (ctx.state === 'running' || ctx.state === 'closed' || hushed.indexOf(ctx) >= 0 || (isMuted && !outs)) return;
      try { realResume.call(ctx).catch(function () {}); } catch (_) {}
    });
    if (refused.length) refused.splice(0).forEach(function (el) { if (el.paused) el.play().catch(function () {}); });
  }
  if (realResume) ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(function (type) {
    window.addEventListener(type, function (e) { if (e.isTrusted) wakeSound(); }, true);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      var back = waiting;
      waiting = [];
      back.forEach(function (w) { try { w.goOn().catch(function () {}); } catch (_) {} });
      return;
    }
    trackedAudioContexts.forEach(function (ctx) {
      if (ctx.state !== 'running') return;
      realSuspend.call(ctx).catch(function () {});
      waiting.push({ it: ctx, goOn: function () { return realResume.call(ctx); } });
    });
    allSounds().forEach(function (el) {
      if (el.paused || el.ended) return;
      realPause.call(el);
      waiting.push({ it: el, goOn: function () { return realPlay.call(el); } });
    });
  });

  // The numbers older code and libraries such as p5.js and Phaser read
  var KEY_NUMBERS = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Space: 32, Enter: 13, ShiftLeft: 16, ControlLeft: 17, Escape: 27 };
  function numberOf(code) {
    var m = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(code || '');
    return m ? (m[1] || m[2]).charCodeAt(0) : KEY_NUMBERS[code] || 0;
  }

  // Where a real key press would arrive: what has the focus, or the one part of the game that wants it
  function keyTarget() {
    var at = document.activeElement;
    if (at && at !== document.body && at !== document.documentElement) return at;
    return document.querySelector('canvas[tabindex], [tabindex]:not([tabindex="-1"]):not(button):not(a):not(input)') || document.body || document;
  }

  function dispatchSyntheticKey(eventType, key, code, repeat) {
    try {
      var number = numberOf(code);
      var evt = new KeyboardEvent(eventType, {
        key: key || ' ',
        code: code || key || 'Space',
        keyCode: number,
        which: number,
        repeat: Boolean(repeat),
        bubbles: true,
        cancelable: true
      });
      if (number && evt.keyCode !== number) {
        Object.defineProperty(evt, 'keyCode', { value: number });
        Object.defineProperty(evt, 'which', { value: number });
      }
      // One event that bubbles, so a listener on any level hears it once
      keyTarget().dispatchEvent(evt);
    } catch (_) {}
  }

  // Two people, two devices: the page finds the friend and carries the words, the game only says and hears them
  var liveAsked = false, liveNow = null, liveOn = { start: [], message: [], end: [] }, liveEarly = [];
  function toPage(payload) { try { window.parent.postMessage({ type: 'NEXORA_CARTRIDGE_LIVE', payload: payload }, '*'); } catch (_) {} }
  function tellLive(what, value) {
    liveOn[what].slice().forEach(function (fn) { try { fn(value); } catch (e) { setTimeout(function () { throw e; }); } });
  }
  function sayLive(data, fast) {
    if (!liveNow || data === undefined) return false;
    var text;
    try { text = JSON.stringify(data); } catch (_) { return false; }
    if (text.length > 3500) { console.warn('live.send: at most 3500 characters in one message, this one has ' + text.length); return false; }
    toPage({ say: text, fast: fast, round: liveNow.round });
    return true;
  }
  function hearLive(p) {
    if (p.start) {
      liveNow = p.start;
      liveEarly = [];
      tellLive('start', liveNow.told = Object.freeze({ player: p.start.player, seed: p.start.seed, names: Object.freeze([String(p.start.names[0]), String(p.start.names[1])]) }));
    } else if (p.end) {
      if (liveNow) { liveNow = null; tellLive('end', undefined); }
    } else if (typeof p.say === 'string' && liveNow && p.round === liveNow.round) {
      var data;
      try { data = JSON.parse(p.say); } catch (_) { return; }
      if (liveOn.message.length) tellLive('message', data); else if (liveEarly.length < 200) liveEarly.push(data);
    }
  }
  var live = Object.freeze({
    on: function (what, fn) {
      if (!liveOn[what] || typeof fn !== 'function') return;
      liveOn[what].push(fn);
      if (what === 'start' && liveNow && liveNow.told) setTimeout(function () { if (liveNow) fn(liveNow.told); });
      if (what === 'message') liveEarly.splice(0).forEach(function (data) { setTimeout(function () { fn(data); }); });
    },
    invite: function () { toPage({ invite: true }); },
    send: function (data) { return sayLive(data, false); },
    sendFast: function (data) { return sayLive(data, true); },
    rematch: function () { if (liveNow) toPage({ rematch: true, round: liveNow.round }); },
    leave: function () { if (liveNow) toPage({ leave: true }); },
    get connected() { return Boolean(liveNow); }
  });

  window.NexoraCartridge = Object.freeze({
    get live() {
      if (!liveAsked) { liveAsked = true; toPage({ uses: true }); }
      return live;
    },
    isMuted: function () { return isMuted; },
    getInput: function () { return inputState; },
    onMute: function (fn) {
      if (typeof fn === 'function') muteListeners.push(fn);
    },
    reportScore: function (score) {
      var n = Number(score);
      if (!Number.isFinite(n)) return;
      try {
        window.parent.postMessage({ type: 'NEXORA_CARTRIDGE_SCORE', payload: { score: Math.max(0, Math.round(n)) } }, '*');
      } catch (_) {}
    },
    ready: function (meta) {
      try {
        window.parent.postMessage({ type: 'NEXORA_CARTRIDGE_READY', payload: meta || { title: ${safeTitleJson} } }, '*');
      } catch (_) {}
    }
  });

  // No form is ever sent from here; the game itself still hears that one was filled in
  document.addEventListener('submit', function (e) {
    if (e.isTrusted) e.preventDefault();
  }, true);

  window.addEventListener('message', function (event) {
    var data = event && event.data;
    if (!data || typeof data !== 'object') return;
    var type = data.type;
    var payload = data.payload || {};

    if (type === 'NEXORA_SDK_MUTE_TOGGLE') {
      applyMuteState(Boolean(payload.isMuted));
    } else if (type === 'NEXORA_CARTRIDGE_LIVE') {
      hearLive(payload);
    } else if (type === 'NEXORA_CARTRIDGE_KEY') {
      var et = payload.pressed ? 'keydown' : 'keyup';
      dispatchSyntheticKey(et, payload.key, payload.code, payload.repeat);
      if (realResume && !payload.repeat) wakeSound(); // a press on the page's own buttons counts too
    } else if (type === 'NEXORA_CARTRIDGE_INPUT') {
      if (typeof payload.dx === 'number') inputState.dx = payload.dx;
      if (typeof payload.dy === 'number') inputState.dy = payload.dy;
      if (typeof payload.actionA === 'boolean') inputState.actionA = payload.actionA;
      if (typeof payload.actionB === 'boolean') inputState.actionB = payload.actionB;
    } else if (type === 'NEXORA_CARTRIDGE_GAMEPAD') {
      inputState.gamepad = payload;
    } else if (type === 'NEXORA_CARTRIDGE_DESTROY') {
      for (var i = 0; i < trackedAudioContexts.length; i++) {
        try {
          if (trackedAudioContexts[i] && typeof trackedAudioContexts[i].close === 'function') {
            trackedAudioContexts[i].close().catch(function () {});
          }
        } catch (_) {}
      }
      trackedAudioContexts.length = 0;
    } else if (type === 'NEXORA_CARTRIDGE_CAPTURE_THUMB') {
      requestAnimationFrame(function () {
        try {
          var played = playedPicture();
          if (played) sendPicture(played, played.width, played.height); else drawPage();
        } catch (_) {}
      });
    }
  });

  // What the game is played on, or null when the page itself is the game. Some engines paint on several
  // canvases one above the other (LittleJS, layers of Konva): all of them make the picture.
  function playedPicture() {
    var best = null, size = innerWidth * innerHeight * 0.15;
    var all = Array.prototype.filter.call(document.querySelectorAll('canvas'), function (c) {
      var r = c.getBoundingClientRect(), look = getComputedStyle(c);
      if (!c.width || !c.height || look.visibility === 'hidden' || look.opacity === '0') return false;
      if (r.width * r.height > size) { best = c; size = r.width * r.height; }
      return true;
    });
    if (!best) return null;
    var at = best.getBoundingClientRect();
    all = all.filter(function (c) { var r = c.getBoundingClientRect(); return Math.abs(r.width - at.width) + Math.abs(r.height - at.height) + Math.abs(r.left - at.left) + Math.abs(r.top - at.top) < 8; });
    if (all.length < 2) return best;
    var depth = function (c) { return Number(getComputedStyle(c).zIndex) || 0; };
    all.sort(function (a, b) { return depth(a) - depth(b); });
    var stack = document.createElement('canvas');
    stack.width = best.width;
    stack.height = best.height;
    var on = stack.getContext('2d');
    all.forEach(function (c) { on.drawImage(c, 0, 0, stack.width, stack.height); });
    return stack;
  }

  // Draws the frame at cover size and measures how much of it is more than one flat colour, so the
  // portal can keep the most telling frame instead of the latest one.
  function sendPicture(picture, width, height) {
    var w = Math.min(480, width);
    var h = Math.max(1, Math.round(height * (w / width)));
    var scaled = document.createElement('canvas');
    scaled.width = w;
    scaled.height = h;
    var sctx = scaled.getContext('2d');
    // An opaque ground first, then the page's own colours: whichever way they say "see-through", no hole stays
    ['#0b0f19', getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).backgroundColor].forEach(function (colour) {
      sctx.fillStyle = colour;
      sctx.fillRect(0, 0, w, h);
    });
    sctx.drawImage(picture, 0, 0, w, h);
    var px = sctx.getImageData(0, 0, w, h).data;
    var buckets = {}, most = null, x, y, p, rows = [], per = Math.ceil(w / 6);
    for (p = 0; p < px.length; p += 4 * 29) {
      var key = (px[p] >> 5) * 64 + (px[p + 1] >> 5) * 8 + (px[p + 2] >> 5);
      var b = buckets[key] || (buckets[key] = { n: 0, at: p });
      if (++b.n > (most ? most.n : 0)) most = b;
    }
    // How much of each line stands out from the ground colour
    for (y = 0; y < h; y++) {
      var out = 0;
      for (x = 0; x < w; x += 6) {
        p = (y * w + x) * 4;
        if (Math.abs(px[p] - px[most.at]) + Math.abs(px[p + 1] - px[most.at + 1]) + Math.abs(px[p + 2] - px[most.at + 2]) > 48) out++;
      }
      rows.push(out);
    }
    // Cards show covers wider than tall: of a tall game the part where the most is going on
    var cut = Math.min(h, Math.round(w * 0.64)), top = 0, sum = 0, best = -1, detail = 0;
    for (y = 0; y < h; y++) {
      sum += rows[y] - (y >= cut ? rows[y - cut] : 0);
      if (y < cut - 1) continue;
      var from = y - cut + 1, worth = sum * (1 - 0.2 * Math.abs(from * 2 - (h - cut)) / Math.max(1, h));
      if (worth > best) { best = worth; top = from; detail = sum / (cut * per); }
    }
    // A nearly empty scene says less than the drawn cover with the game's name on it: something has to
    // stand out. Then shades count too, so that of two dark scenes the richer one is kept.
    if (detail < 0.03) return;
    var tones = {}, seen = 0, flat = 0;
    for (p = top * w * 4; p < (top + cut) * w * 4; p += 4 * 29) {
      var tone = (px[p] >> 5) * 64 + (px[p + 1] >> 5) * 8 + (px[p + 2] >> 5);
      tones[tone] = (tones[tone] || 0) + 1;
      if (tones[tone] > flat) flat = tones[tone];
      seen++;
    }
    detail = Math.min(1, detail + 0.25 * (1 - flat / Math.max(1, seen)));
    if (cut < h) {
      var part = document.createElement('canvas');
      part.width = w;
      part.height = cut;
      part.getContext('2d').drawImage(scaled, 0, top, w, cut, 0, 0, w, cut);
      scaled = part;
    }
    var dataUrl = '';
    try { dataUrl = scaled.toDataURL('image/webp', 0.78); } catch (_) {}
    if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
      try { dataUrl = scaled.toDataURL('image/jpeg', 0.8); } catch (_) {}
    }
    if (dataUrl && dataUrl.length > 256) {
      window.parent.postMessage({ type: 'NEXORA_CARTRIDGE_THUMB', payload: { dataUrl: dataUrl, detail: detail } }, '*');
    }
  }

  // Many games are made of buttons and boxes instead of a canvas. Their picture is the page itself,
  // drawn once more as an image; everything it needs is already written into it. What glides or fades
  // in stands at its end.
  function drawPage() {
    var copy = document.documentElement.cloneNode(true);
    Array.prototype.forEach.call(copy.querySelectorAll('script,iframe,video,audio,link,#nexora-note'), function (el) { el.remove(); });
    // React's icons write their own xmlns. Written a second time the page is no picture any more
    Array.prototype.forEach.call(copy.querySelectorAll('[xmlns]'), function (el) { el.removeAttribute('xmlns'); });
    // Nor may a name like @click or x-on:click stand in it, as Alpine and Vue pages have them
    Array.prototype.forEach.call(copy.querySelectorAll('*'), function (el) {
      Array.prototype.slice.call(el.attributes).forEach(function (a) { if (!a.namespaceURI && !/^[a-zA-Z_][a-zA-Z0-9_.-]*$/.test(a.name)) el.removeAttributeNode(a); });
    });
    // Styles as the page has them now: React Native, styled-components and others write theirs by script,
    // and those never stand in the style elements themselves
    Array.prototype.forEach.call(copy.querySelectorAll('style'), function (el) { el.remove(); });
    var rules = '';
    Array.prototype.concat.apply([], [document.styleSheets, document.adoptedStyleSheets || []].map(function (list) { return Array.prototype.slice.call(list); })).forEach(function (sheet) {
      try {
        if (sheet.disabled) return;
        var text = Array.prototype.map.call(sheet.cssRules, function (rule) { return rule.cssText; }).join(' ');
        rules += sheet.media && sheet.media.mediaText ? '@media ' + sheet.media.mediaText + '{' + text + '}' : text;
      } catch (_) {}
    });
    var still = document.createElement('style');
    still.textContent = rules + '*,*::before,*::after{animation-duration:0s !important;animation-delay:0s !important;transition:none !important}';
    copy.appendChild(still);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + innerWidth + '" height="' + innerHeight + '"><foreignObject width="100%" height="100%">' + new XMLSerializer().serializeToString(copy) + '</foreignObject></svg>';
    if (svg.length > 3000000) return;
    var image = new Image();
    image.onload = function () { try { sendPicture(image, innerWidth, innerHeight); } catch (_) {} };
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  var notifyReady = function () {
    try {
      window.parent.postMessage({
        type: 'NEXORA_CARTRIDGE_READY',
        payload: { title: ${safeTitleJson}, origin: String(window.origin) }
      }, '*');
    } catch (_) {}
  };

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(notifyReady, 0);
  } else {
    document.addEventListener('DOMContentLoaded', notifyReady, { once: true });
  }
})();
</script>`;
}

/**
 * Compiles an untrusted HTML document into an air-gapped, offline-ready cartridge document.
 * Uses DOMParser in browsers (guaranteeing real HTML5 `<head>` placement) and the HTML5 state-machine
 * scanner in Node/headless environments so comments/RCDATA cannot bypass CSP injection.
 */
export function compileSandboxedCartridge(rawHtml, options = {}) {
  // A game of several pages: the first, or the one it went to (`options.at`)
  const pages = pagesOf(rawHtml);
  if (pages) rawHtml = pages[options.at?.page] || Object.values(pages)[0];
  const validation = validateCartridgeHtml(rawHtml, options);
  if (!validation.valid) {
    return { ...validation, compiledHtml: '' };
  }

  const pictures = ownPictures(validation.sanitizedHtml);
  validation.sanitizedHtml = pictures.html;

  const portalOrigin = normalizePortalOrigin(options.portalOrigin);
  const cspContent = buildCartridgeCsp(portalOrigin);
  const importMap = buildCartridgeImportMap(portalOrigin);
  const safeTitle = sanitizeCartridgeTitle(options.title || validation.title);
  const safeTitleJson = JSON.stringify(safeTitle).replace(/</g, '\\u003c');
  const importMapJson = JSON.stringify(importMap, null, 2).replace(/</g, '\\u003c');

  const injectedHeadPayload = [
    `<meta charset="utf-8">`,
    `<meta http-equiv="Content-Security-Policy" content="${cspContent}">`,
    `<meta name="referrer" content="no-referrer">`,
    // Phones that darken every site would repaint a light game: it is shown as its maker drew it
    ...(/color-scheme/.test(validation.sanitizedHtml) ? [] : ['<meta name="color-scheme" content="only light">']),
    // Quick taps do not zoom the page, and a finger held down selects nothing. Whatever the game says itself wins
    '<style>:where(html){touch-action:manipulation;-webkit-tap-highlight-color:transparent}:where(canvas,button,img,svg,[onclick],[role=button]){-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}</style>',
    `<script type="importmap">\n${importMapJson}\n</script>`,
    placeScript(options.at),
    STAND_INS_SCRIPT,
    makerKits(validation.sanitizedHtml),
    ownSounds(validation.sanitizedHtml),
    pictures.script,
    buildPostMessageBridgeScript(safeTitleJson)
  ].join('\n');

  let doc = '';
  if (typeof DOMParser === 'function') {
    try {
      const parsedDoc = new DOMParser().parseFromString(validation.sanitizedHtml, 'text/html');
      parsedDoc.querySelectorAll(
        'base, meta[http-equiv="refresh" i], meta[http-equiv="content-security-policy" i], script[type="importmap" i], link[rel="dns-prefetch" i], link[rel="preconnect" i]'
      ).forEach((el) => el.remove());

      let headEl = parsedDoc.head;
      if (!headEl) {
        headEl = parsedDoc.createElement('head');
        parsedDoc.documentElement.insertBefore(headEl, parsedDoc.documentElement.firstChild);
      }

      const tpl = parsedDoc.createElement('template');
      tpl.innerHTML = injectedHeadPayload;
      headEl.prepend(...Array.from(tpl.content.childNodes));

      if (!headEl.querySelector('title')) {
        const titleEl = parsedDoc.createElement('title');
        titleEl.textContent = safeTitle;
        headEl.appendChild(titleEl);
      }
      if (!headEl.querySelector('meta[name="viewport"]')) {
        const vp = parsedDoc.createElement('meta');
        vp.setAttribute('name', 'viewport');
        vp.setAttribute('content', 'width=device-width, initial-scale=1.0');
        headEl.appendChild(vp);
      }

      doc = `<!DOCTYPE html>\n${parsedDoc.documentElement.outerHTML}`;
    } catch (_) {
      doc = '';
    }
  }

  if (!doc) {
    const scanned = stripDangerousTagsAndLocateHead(validation.sanitizedHtml);
    const cleaned = scanned.sanitizedHtml;
    if (scanned.headInsertIdx !== -1) {
      doc = `${cleaned.slice(0, scanned.headInsertIdx)}\n${injectedHeadPayload}\n${cleaned.slice(scanned.headInsertIdx)}`;
    } else if (scanned.htmlOpenInsertIdx !== -1) {
      doc = `${cleaned.slice(0, scanned.htmlOpenInsertIdx)}\n<head>\n${injectedHeadPayload}\n</head>\n${cleaned.slice(scanned.htmlOpenInsertIdx)}`;
    } else {
      doc = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>${safeTitle.replace(/[<>&"]/g, '')}</title>\n${injectedHeadPayload}\n</head>\n<body>\n${cleaned}\n</body>\n</html>`;
    }
  }

  return {
    valid: true,
    error: null,
    title: safeTitle,
    byteSize: validation.byteSize,
    warnings: validation.warnings,
    csp: cspContent,
    importMap,
    // Built-in classic libraries (see shared/cdn-libraries.js) load from the portal's /vendor/ folder,
    // which the cartridge CSP allows; spell out the origin so the path never depends on the host page.
    compiledHtml: doc.replace(/(["'])\/vendor\/(classic|own)\//g, (_m, q, folder) => `${q}${portalOrigin}/vendor/${folder}/`)
  };
}

/**
 * Writes every library a compiled game uses into its document, see libraryLoader.js. Also works
 * without internet, and in Safari, where a frame without an origin may load no file of the site.
 */
export async function resolveCartridgeLibraries(compiledHtml, portalOrigin) {
  if (typeof fetch !== 'function') return compiledHtml;
  const origin = normalizePortalOrigin(portalOrigin);
  // Modules first: a classic library written into the page may hold a module's name by chance.
  return inlineClassicLibraries(await inlineModules(await inlineFonts(compiledHtml, origin), origin), origin);
}

/**
 * The game as one .html file that plays by itself in any browser, also without internet: its
 * libraries, fonts and icons written in, and none of the wrapping it gets on this site.
 */
export async function gameAsFile(cartridge, portalOrigin) {
  const pages = pagesOf(cartridge?.html);
  if (pages) {
    const made = {};
    let name = 'game.html';
    for (const [file, html] of Object.entries(pages)) ({ html: made[file], name } = await gameAsFile({ ...cartridge, html }, portalOrigin));
    return { html: pagesAsFile(sanitizeCartridgeTitle(cartridge.title), made), name };
  }
  const origin = normalizePortalOrigin(portalOrigin);
  const checked = validateCartridgeHtml(cartridge?.html || '', { fallbackTitle: cartridge?.title });
  if (!checked.valid) throw new Error(checked.error || 'Cannot download this game.');
  const title = sanitizeCartridgeTitle(cartridge.title || checked.title);
  const { sanitizedHtml, headInsertIdx } = stripDangerousTagsAndLocateHead(checked.sanitizedHtml);
  const map = `<script type="importmap">${JSON.stringify(buildCartridgeImportMap(origin))}</script>`;
  const start = headInsertIdx === -1
    ? `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${title.replace(/[<>&]/g, '')}</title>\n${map}\n</head>\n${sanitizedHtml.replace(/^\s*<!doctype[^>]*>/i, '')}`
    : `${sanitizedHtml.slice(0, headInsertIdx)}\n${/<meta[^>]+charset/i.test(sanitizedHtml) ? '' : '<meta charset="utf-8">\n'}${map}${sanitizedHtml.slice(headInsertIdx)}`;
  const full = (await resolveCartridgeLibraries(start, origin)).replace(map, '');
  // What could not be written in is fetched from the site
  const html = full.replace(/((?:src|href)=["']|url\(["']?)\/(vendor|games\/shared)\//g, (_all, before, folder) => `${before}${origin}/${folder}/`);
  const name = title.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'game';
  return { html, name: `${name}.html` };
}

/** Hands the browser a file to save. */
export function saveFile({ html, name }) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
}

/**
 * Tier 1 Share Codec: Deflate + Base64URL encodes a cartridge into `#cart=<codec>.<token>`.
 */
export async function encodeCartridgeHash(rawHtml, meta = {}) {
  const validation = validateCartridgeHtml(rawHtml, { fallbackTitle: meta.title });
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid cartridge HTML');
  }

  const envelope = {
    v: 1,
    t: sanitizeCartridgeTitle(meta.title || validation.title),
    a: sanitizeCartridgeTitle(meta.author || 'Anonymous Creator', 'Anonymous Creator'),
    h: validation.sanitizedHtml
  };

  const jsonBytes = new TextEncoder().encode(JSON.stringify(envelope));
  const { codec, bytes } = await deflateBytes(jsonBytes);
  const token = `${codec}.${bytesToBase64Url(bytes)}`;
  const hash = `#cart=${token}`;

  return {
    hash,
    token,
    length: hash.length,
    compressedBytes: bytes.byteLength,
    fitsTier1: hash.length < TIER1_HASH_MAX_CHARS,
    fitsTier2: bytes.byteLength <= TIER2_PAYLOAD_MAX_BYTES
  };
}

/**
 * Tier 1 Share Codec: Decodes `#cart=<codec>.<token>` back into a validated cartridge object.
 */
export async function decodeCartridgeHash(hashOrToken) {
  if (!hashOrToken || typeof hashOrToken !== 'string') {
    return { valid: false, error: 'Missing cartridge hash payload.' };
  }

  let token = hashOrToken.trim();
  const hashIdx = token.indexOf('#cart=');
  if (hashIdx !== -1) {
    token = token.slice(hashIdx + 6);
  } else if (token.startsWith('cart=')) {
    token = token.slice(5);
  }

  if (!token) {
    return { valid: false, error: 'Empty cartridge hash token.' };
  }

  let codec = 'z';
  let b64Body = token;
  if (token.startsWith('z.') || token.startsWith('r.')) {
    codec = token[0];
    b64Body = token.slice(2);
  }

  try {
    const rawBytes = base64UrlToBytes(b64Body);
    const inflated = await inflateBytes(rawBytes, codec, MAX_CARTRIDGE_BYTES + 4096);
    const decodedText = new TextDecoder().decode(inflated);
    const parsed = JSON.parse(decodedText);
    const html = typeof parsed === 'string' ? parsed : parsed?.h;
    const validation = validateCartridgeHtml(html, { fallbackTitle: parsed?.t });
    if (!validation.valid) {
      return { valid: false, error: validation.error || 'Invalid cartridge payload.' };
    }
    return {
      valid: true,
      title: sanitizeCartridgeTitle(parsed?.t || validation.title),
      author: sanitizeCartridgeTitle(parsed?.a || 'Shared Creator', 'Shared Creator'),
      html: validation.sanitizedHtml,
      byteSize: validation.byteSize
    };
  } catch (err) {
    return {
      valid: false,
      error: `Failed to decode shared cartridge: ${err?.message || 'corrupted link'}`
    };
  }
}

/**
 * Tier 2 Short-Link Client: Uploads a <= 64 KB cartridge to Cloudflare Pages Function `/api/cart`.
 */
export async function publishCartridgeShortLink(cartridge, options = {}) {
  const validation = validateCartridgeHtml(cartridge?.html || '', { fallbackTitle: cartridge?.title });
  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }

  const origin = normalizePortalOrigin(options.portalOrigin);
  const apiBase = options.apiBase || '/api/cart';
  const fetchImpl = options.fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  if (!fetchImpl) {
    return { ok: false, fallback: true, error: 'Network unavailable; use local .nxcart file share.' };
  }

  const body = JSON.stringify({
    title: sanitizeCartridgeTitle(cartridge.title || validation.title),
    author: sanitizeCartridgeTitle(cartridge.author || 'Anonymous Creator', 'Anonymous Creator'),
    html: validation.sanitizedHtml
  });

  if (getUtf8ByteLength(body) > TIER2_PAYLOAD_MAX_BYTES) {
    return {
      ok: false,
      fallback: true,
      error: 'Cartridge exceeds 64 KB edge short-link limit; export as .nxcart file instead.'
    };
  }

  try {
    const res = await fetchImpl(apiBase, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.id) {
      return {
        ok: false,
        fallback: true,
        status: res.status,
        error: data?.error || `Edge share endpoint unavailable (HTTP ${res.status}).`
      };
    }
    return {
      ok: true,
      tier: 2,
      id: data.id,
      url: `${origin}/c/${encodeURIComponent(data.id)}`,
      storage: data.storage || 'd1'
    };
  } catch (_) {
    return {
      ok: false,
      fallback: true,
      error: 'Offline or edge API unbound; export as portable .nxcart file.'
    };
  }
}

/**
 * Tier 2 Short-Link Client: Fetches a content-addressed cartridge from `/api/cart/:id`.
 */
export async function fetchRemoteCartridge(id, options = {}) {
  const cleanId = String(id || '').trim();
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(cleanId)) {
    return { valid: false, error: 'Invalid cartridge ID.' };
  }
  const apiBase = options.apiBase || '/api/cart';
  const fetchImpl = options.fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  if (!fetchImpl) {
    return { valid: false, error: 'Fetch API unavailable.' };
  }

  try {
    const res = await fetchImpl(`${apiBase}/${encodeURIComponent(cleanId)}`, {
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) {
      return { valid: false, status: res.status, error: `Cartridge "${cleanId}" not found.` };
    }
    const data = await res.json();
    const validation = validateCartridgeHtml(data?.html || '', { fallbackTitle: data?.title });
    if (!validation.valid) {
      return { valid: false, error: validation.error || 'Remote cartridge failed safety check.' };
    }
    return {
      valid: true,
      id: cleanId,
      title: sanitizeCartridgeTitle(data?.title || validation.title),
      author: sanitizeCartridgeTitle(data?.author || 'Community Creator', 'Community Creator'),
      html: validation.sanitizedHtml,
      byteSize: validation.byteSize,
      createdAt: data?.createdAt || Date.now()
    };
  } catch (err) {
    return { valid: false, error: `Unable to load remote cartridge: ${err?.message || 'offline'}` };
  }
}

/**
 * Smart 3-Tier Share Resolver:
 *   - Tier 1: Direct `#cart=...` URL if < 1,800 chars (zero server needed!)
 *   - Tier 2: Cloudflare D1 `/api/cart` short link `/c/:id` if <= 64 KB
 *   - Tier 3: Graceful fallback instructing portable `.nxcart` file share
 */
export async function buildCartridgeShareLink(cartridge, options = {}) {
  const origin = normalizePortalOrigin(options.portalOrigin);
  const encoded = await encodeCartridgeHash(cartridge.html, {
    title: cartridge.title,
    author: cartridge.author
  });

  if (encoded.fitsTier1) {
    return {
      ok: true,
      tier: 1,
      url: `${origin}/cartridge/shared${encoded.hash}`,
      hash: encoded.hash,
      length: encoded.length
    };
  }

  if (encoded.fitsTier2 && options.allowEdgeUpload !== false) {
    const remote = await publishCartridgeShortLink(cartridge, {
      ...options,
      portalOrigin: origin
    });
    if (remote.ok) {
      return remote;
    }
    return {
      ok: false,
      tier: 3,
      fallback: true,
      error: remote.error || 'Export as portable .nxcart file to share offline.'
    };
  }

  return {
    ok: false,
    tier: 3,
    fallback: true,
    error: 'Cartridge is larger than URL/short-link limits; export as a portable .nxcart file.'
  };
}
