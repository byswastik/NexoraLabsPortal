/**
 * NexoraPlay Zero-Ops BYOG AI Cartridge Validator, Air-Gap Compiler & Share Codec
 *
 * Security Invariants:
 *  - Enforces <= 512 KB raw HTML ceiling.
 *  - Strips <base>, <meta http-equiv="refresh">, untrusted CSP metas, and conflicting importmaps.
 *  - Injects strict Air-Gapped <meta http-equiv="Content-Security-Policy"> blocking all external
 *    network exfiltration, forms, frames, and objects while allowing local /vendor/ ESM & WASM.
 *  - Injects local offline <script type="importmap"> mapping Three.js, GLTFLoader, PixiJS v8,
 *    and single-threaded Rapier 3D/2D to `${portalOrigin}/vendor/*`.
 *  - Injects PostMessage control bridge relaying parent touch, gamepad, and mute signals
 *    strictly without exposing parent DOM or storage.
 *  - Implements Tier 1 (< 1,800-char #cart=<deflate-base64url>) & Tier 2 (/api/cart) share protocol.
 */

import { normalizeCdnLibraries } from '../../shared/cdn-libraries.js';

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
  if (typeof CompressionStream === 'function') {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(inputBytes);
    writer.close();
    const outBuf = await new Response(cs.readable).arrayBuffer();
    return { codec: 'z', bytes: new Uint8Array(outBuf) };
  }
  return { codec: 'r', bytes: inputBytes };
}

async function inflateBytes(compressedBytes, codec = 'z', maxBytes = MAX_CARTRIDGE_BYTES) {
  if (codec === 'r') {
    if (compressedBytes.byteLength > maxBytes) {
      throw new Error('Cartridge payload exceeds maximum size limit');
    }
    return compressedBytes;
  }
  if (typeof DecompressionStream !== 'function') {
    throw new Error('DecompressionStream is not supported in this environment');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressedBytes);
  writer.close();

  const reader = ds.readable.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      try { await reader.cancel(); } catch (_) {}
      throw new Error('Decompressed cartridge exceeds 512 KB safety limit');
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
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
  return cleaned.length > 80 ? cleaned.slice(0, 80).trim() : cleaned;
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
    .replace(/&#39;|&apos;/gi, "'");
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
  const libraries = normalizeCdnLibraries(rawHtml);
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
    imports: {
      three: `${origin}/vendor/three.module.min.js`,
      'three/addons/loaders/GLTFLoader.js': `${origin}/vendor/GLTFLoader.js`,
      'three/addons/controls/OrbitControls.js': `${origin}/vendor/OrbitControls.js`,
      'pixi.js': `${origin}/vendor/pixi.min.mjs`,
      '@dimforge/rapier3d-compat': `${origin}/vendor/rapier3d-compat.mjs`,
      '@dimforge/rapier2d-compat': `${origin}/vendor/rapier2d-compat.mjs`
    }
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
  ['RTCPeerConnection', 'webkitRTCPeerConnection', 'mozRTCPeerConnection', 'RTCDataChannel'].forEach(function (api) {
    try {
      Object.defineProperty(window, api, { value: undefined, writable: false, configurable: false });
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
      if (isMuted && typeof ctx.suspend === 'function') {
        try { ctx.suspend().catch(function () {}); } catch (_) {}
      }
      return ctx;
    };
    WrappedAudioContext.prototype = NativeAudioCtx.prototype;
    try {
      window.AudioContext = WrappedAudioContext;
      if (window.webkitAudioContext) window.webkitAudioContext = WrappedAudioContext;
    } catch (_) {}
  }

  function applyMuteState(muted) {
    isMuted = Boolean(muted);
    for (var i = 0; i < trackedAudioContexts.length; i++) {
      var ctx = trackedAudioContexts[i];
      if (!ctx) continue;
      try {
        if (isMuted && ctx.state === 'running' && typeof ctx.suspend === 'function') {
          ctx.suspend().catch(function () {});
        } else if (!isMuted && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().catch(function () {});
        }
      } catch (_) {}
    }
    for (var j = 0; j < muteListeners.length; j++) {
      try { muteListeners[j](isMuted); } catch (_) {}
    }
  }

  function dispatchSyntheticKey(eventType, key, code) {
    try {
      var evt = new KeyboardEvent(eventType, {
        key: key || ' ',
        code: code || key || 'Space',
        bubbles: true,
        cancelable: true
      });
      // Dispatch once on document with bubbles:true so listeners on both document and window fire exactly once
      document.dispatchEvent(evt);
    } catch (_) {}
  }

  window.NexoraCartridge = Object.freeze({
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

  // Neutralize any accidental form submission inside air-gapped cartridge
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  window.addEventListener('message', function (event) {
    var data = event && event.data;
    if (!data || typeof data !== 'object') return;
    var type = data.type;
    var payload = data.payload || {};

    if (type === 'NEXORA_SDK_MUTE_TOGGLE') {
      applyMuteState(Boolean(payload.isMuted));
    } else if (type === 'NEXORA_CARTRIDGE_KEY') {
      var et = payload.pressed ? 'keydown' : 'keyup';
      dispatchSyntheticKey(et, payload.key, payload.code);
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
          var canvas = document.querySelector('canvas');
          if (!canvas || !(canvas.width > 0) || !(canvas.height > 0)) return;
          // Draw the frame at cover size, then measure how much of it is more than one flat
          // colour, so the portal can keep the most telling frame instead of the latest one.
          var maxWidth = 480;
          var w = Math.min(maxWidth, canvas.width);
          var h = Math.max(1, Math.round(canvas.height * (w / canvas.width)));
          var source = canvas;
          var detail = -1;
          try {
            var scaled = document.createElement('canvas');
            scaled.width = w;
            scaled.height = h;
            var sctx = scaled.getContext('2d');
            sctx.drawImage(canvas, 0, 0, w, h);
            var px = sctx.getImageData(0, 0, w, h).data;
            var buckets = {};
            var samples = 0;
            var best = 0;
            for (var p = 0; p < px.length; p += 4 * 29) {
              var key = (px[p] >> 5) * 64 + (px[p + 1] >> 5) * 8 + (px[p + 2] >> 5);
              var n = (buckets[key] || 0) + 1;
              buckets[key] = n;
              if (n > best) best = n;
              samples++;
            }
            detail = samples > 0 ? 1 - best / samples : 0;
            if (detail < 0.004) return;
            source = scaled;
          } catch (_) { source = canvas; }
          var dataUrl = '';
          try { dataUrl = source.toDataURL('image/webp', 0.78); } catch (_) {}
          if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
            try { dataUrl = source.toDataURL('image/jpeg', 0.8); } catch (_) {}
          }
          if (dataUrl && dataUrl.length > 256) {
            window.parent.postMessage({ type: 'NEXORA_CARTRIDGE_THUMB', payload: { dataUrl: dataUrl, detail: detail } }, '*');
          }
        } catch (_) {}
      });
    }
  });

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
  const validation = validateCartridgeHtml(rawHtml, options);
  if (!validation.valid) {
    return { ...validation, compiledHtml: '' };
  }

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
    `<script type="importmap">\n${importMapJson}\n</script>`,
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
    compiledHtml: doc.replace(/(["'])\/vendor\/classic\//g, (_m, q) => `${q}${portalOrigin}/vendor/classic/`)
  };
}

/**
 * Puts the built-in classic libraries (Phaser, p5, Matter, Howler, the portal SDK stand-ins) and
 * the shared game scripts into the document itself. The frame has no origin, and in Safari the site's own files are then not "self":
 * its policy blocks them, and the game never starts. A library that cannot be fetched stays a link.
 */
export async function inlineClassicLibraries(html, portalOrigin) {
  const origin = normalizePortalOrigin(portalOrigin);
  const ours = (url) => /^\/(vendor\/classic|games\/shared)\/[\w.-]+\.js$/.test(url.startsWith(origin) ? url.slice(origin.length) : url);
  const tagRe = /<script\b[^>]*\ssrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi;
  const urls = new Set([...html.matchAll(tagRe)].map((m) => m[1]).filter(ours));
  if (!urls.size) return html;
  const sources = new Map();
  await Promise.all([...urls].map(async (url) => {
    try {
      const res = await fetch(url, { credentials: 'same-origin' });
      if (res && res.ok) sources.set(url, (await res.text()).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'));
    } catch (_) { /* stays a link */ }
  }));
  return html.replace(tagRe, (tag, url) => (sources.has(url) ? `<script>${sources.get(url)}</script>` : tag));
}

/**
 * Pre-fetches local `/vendor/` ES modules into same-session Blob URLs so compiled importmaps
 * work 100% offline inside 'null'-origin sandboxed cartridges without network hits.
 * Returns `{ html, blobUrls }` so callers can safely revoke Blob URLs on unmount.
 */
export async function resolveBlobImportMapHtml(documentHtml, portalOrigin) {
  const createdUrls = [];
  if (typeof fetch !== 'function') {
    return { html: documentHtml, blobUrls: createdUrls };
  }
  const importMap = buildCartridgeImportMap(portalOrigin);
  const importMapTagRe = /<script\b[^>]*type=["']importmap["'][^>]*>[\s\S]*?<\/script>/i;
  // The compiled document's own import map names every specifier, so look for imports outside it;
  // otherwise every vendor library (several MB) is fetched and inlined into every cartridge.
  const htmlWithoutImportMap = documentHtml.replace(importMapTagRe, '');
  const neededSpecifiers = new Set();
  for (const specifier of Object.keys(importMap.imports)) {
    const escaped = specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const importRefRe = new RegExp(`['"]${escaped}['"]`);
    if (importRefRe.test(htmlWithoutImportMap)) {
      neededSpecifiers.add(specifier);
    }
  }
  // three.js add-ons import 'three' themselves, so the core has to come along.
  if (Array.from(neededSpecifiers).some(spec => spec.startsWith('three/addons/'))) {
    neededSpecifiers.add('three');
  }
  const compiledHtml = await inlineClassicLibraries(documentHtml, portalOrigin);
  if (neededSpecifiers.size === 0) {
    return { html: compiledHtml, blobUrls: createdUrls };
  }

  // Fetch local /vendor/ sources in the parent (where Service Worker offline cache works),
  // then inject an inline bootstrapper so the opaque 'null'-origin iframe creates its OWN
  // same-origin `blob:null/...` URLs (Chromium blocks cross-origin parent `blob:http://...`).
  const inlinedSources = {};
  await Promise.all(
    Array.from(neededSpecifiers).map(async (specifier) => {
      const targetUrl = importMap.imports[specifier];
      if (!targetUrl) return;
      try {
        const res = await fetch(targetUrl, { credentials: 'same-origin' });
        if (res && res.ok) {
          let text = await res.text();
          if (specifier === 'three/addons/loaders/GLTFLoader.js') {
            text = text.replace(/from\s*["']\.\/three\.module\.min\.js["']/g, 'from"three"');
          }
          inlinedSources[specifier] = text;
        }
      } catch (_) {}
    })
  );

  if (Object.keys(inlinedSources).length === 0) {
    return { html: compiledHtml, blobUrls: createdUrls };
  }

  const staticImports = {};
  for (const [k, v] of Object.entries(importMap.imports)) {
    if (!inlinedSources[k]) staticImports[k] = v;
  }
  const sourcesJson = JSON.stringify(inlinedSources).replace(/</g, '\\u003c');
  const staticJson = JSON.stringify(staticImports).replace(/</g, '\\u003c');
  const bootstrapTag = `<script>(function(){var s=${sourcesJson};var m=${staticJson};for(var k in s){if(Object.prototype.hasOwnProperty.call(s,k)){m[k]=URL.createObjectURL(new Blob([s[k]],{type:'application/javascript'}));}}document.write('<scr'+'ipt type="importmap">'+JSON.stringify({imports:m}).replace(/</g,'\\\\u003c')+'</scr'+'ipt>');})();</script>`;

  // Use a replacer function: the inlined library sources contain `$'`, `$&` and similar sequences,
  // which a plain replacement string would expand and so corrupt the bootstrap script.
  const patchedHtml = importMapTagRe.test(compiledHtml)
    ? compiledHtml.replace(importMapTagRe, () => bootstrapTag)
    : compiledHtml;
  return { html: patchedHtml, blobUrls: createdUrls };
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
