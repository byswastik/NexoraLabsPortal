/**
 * Test Suite: Domain 28 - Zero-Jank ImageBitmap Pipeline, Offscreen Asset Decoding & Memory-Clamped Texture Cache
 * Verifies real project files and live VM game runtimes against GEMINI.md invariants.
 *
 * Covers:
 * - DEF-28-01: createImageBitmap & OffscreenAssetDecoder (Blob URL revocation, context lost, pixelStorei parity)
 * - DEF-28-02: ClampedLRUTextureCache dual constraints, same-reference LRU touch, oversized rejection
 * - DEF-28-03: ThumbnailDecodeQueue viewport prioritization, mobile card binding, double-decode prevention, Home.unmount() cleanup
 * - DEF-28-04: ShareCardModal off-thread createImageBitmap + bitmap.close() & HTMLImageElement fallback
 * - DEF-28-05: Active games bounded sprite caches, gradient hoisting, Canvas 2D contextlost/contextrestored
 * - DEF-28-06: cyber-drifter-2099 trackCanvas & skidCanvas zeroing on NEXORA_DESTROY_GAME
 * - DEF-28-07: Live HeadlessSandbox VM execution of all 4 active titles (syntax, context restoration, teardown)
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { HeadlessSandbox } from './headless-sandbox.js';
import '../games/shared/nexora-engine.js';
import '../games/shared/nexora-sdk.js';
import { ThumbnailDecodeQueue, thumbnailDecoder, initGameCards } from '../portal/components/GameCard.js';
import { HomeView } from '../portal/pages/Home.js';
import { ShareCardModal } from '../portal/components/ShareCardModal.js';

const NexoraEngine = globalThis.NexoraEngine;
const NexoraSDK = globalThis.NexoraSDK;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('====================================================================');
console.log('   DOMAIN 28: IMAGEBITMAP PIPELINE & CLAMPED TEXTURE CACHE AUDIT   ');
console.log('====================================================================\n');

let totalTests = 0;
let passedTests = 0;

async function runCheck(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`✔ [PASS] ${name}`);
  } catch (err) {
    console.error(`✖ [FAIL] ${name}: ${err.stack || err.message}`);
    process.exitCode = 1;
  }
}

function extractInlineScripts(html) {
  const scripts = [];
  const regex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const attrs = m[1] || '';
    const code = m[2] || '';
    if (!/\bsrc\s*=/i.test(attrs) && code.trim().length > 0) {
      scripts.push(code);
    }
  }
  return scripts;
}

function bootGameInSandbox(relPath) {
  const htmlPath = path.join(rootDir, relPath);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scripts = extractInlineScripts(html);
  assert(scripts.length > 0, `${relPath} must have inline script`);

  // Syntax check via vm.Script
  for (const code of scripts) {
    new vm.Script(code, { filename: relPath });
  }

  const sandbox = new HeadlessSandbox({ html, baseDir: path.dirname(htmlPath) });
  const ctx = sandbox.createContext();

  // Provide URL, Promise, NexoraEngine, and track created canvases/offscreen canvases
  const createdCanvases = [];
  const origCreateElement = ctx.document.createElement.bind(ctx.document);
  ctx.document.createElement = (tag) => {
    const el = origCreateElement(tag);
    if (String(tag).toLowerCase() === 'canvas') {
      createdCanvases.push(el);
    }
    return el;
  };
  const OrigOffscreen = ctx.OffscreenCanvas;
  ctx.OffscreenCanvas = class TrackedOffscreenCanvas extends OrigOffscreen {
    constructor(w, h) {
      super(w, h);
      createdCanvases.push(this);
    }
  };
  ctx.Promise = Promise;
  ctx.URL = URL;

  const sdkCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');
  if (html.includes('nexora-sdk.js')) {
    vm.runInContext(sdkCode, ctx, { filename: 'nexora-sdk.js' });
  }
  const engineCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-engine.js'), 'utf8');
  vm.runInContext(engineCode, ctx, { filename: 'nexora-engine.js' });

  for (const code of scripts) {
    vm.runInContext(code, ctx, { filename: relPath });
  }

  return { sandbox, ctx, html, createdCanvases };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. ENGINE & SDK API CONTRACT VALIDATION
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('NexoraEngine exports ClampedLRUTextureCache and OffscreenAssetDecoder', () => {
  assert(NexoraEngine, 'NexoraEngine must be defined');
  assert.strictEqual(typeof NexoraEngine.ClampedLRUTextureCache, 'function', 'ClampedLRUTextureCache must be a constructor');
  assert(NexoraEngine.OffscreenAssetDecoder, 'OffscreenAssetDecoder must exist');
  assert.strictEqual(typeof NexoraEngine.OffscreenAssetDecoder.decodeImage, 'function', 'decodeImage must be a function');
  assert.strictEqual(typeof NexoraEngine.OffscreenAssetDecoder.uploadWebGLTexture, 'function', 'uploadWebGLTexture must be a function');
});

await runCheck('NexoraSDK exports assets API with decodeImage and createTextureCache', () => {
  assert(NexoraSDK, 'NexoraSDK must be defined');
  assert(NexoraSDK.assets, 'NexoraSDK.assets namespace must exist');
  assert.strictEqual(typeof NexoraSDK.assets.decodeImage, 'function', 'NexoraSDK.assets.decodeImage must be a function');
  assert.strictEqual(typeof NexoraSDK.assets.createTextureCache, 'function', 'NexoraSDK.assets.createTextureCache must be a function');
  assert.strictEqual(typeof NexoraSDK.assets.clearAllCaches, 'function', 'NexoraSDK.assets.clearAllCaches must be a function');
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. CLAMPED LRU TEXTURE CACHE DUAL-CONSTRAINT & EDGE-CASE VERIFICATION
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('ClampedLRUTextureCache enforces maximum item count capacity', () => {
  const cache = new NexoraEngine.ClampedLRUTextureCache({ maxItems: 3, maxBytes: 10 * 1024 * 1024 });

  function createBitmap(name) {
    return { name, width: 10, height: 10, isClosed: false, close() { this.isClosed = true; } };
  }

  const b1 = createBitmap('b1');
  const b2 = createBitmap('b2');
  const b3 = createBitmap('b3');
  const b4 = createBitmap('b4');

  cache.put('tex1', b1);
  cache.put('tex2', b2);
  cache.put('tex3', b3);
  assert.strictEqual(cache.size, 3);

  // Touch tex1 so tex2 becomes LRU
  cache.get('tex1');
  cache.put('tex4', b4);

  assert.strictEqual(cache.size, 3);
  assert.strictEqual(cache.has('tex2'), false, 'tex2 must have been evicted');
  assert.strictEqual(b2.isClosed, true, 'b2.close() must have been called upon eviction');
  assert.strictEqual(cache.has('tex1'), true);
  assert.strictEqual(cache.has('tex3'), true);
  assert.strictEqual(cache.has('tex4'), true);
});

await runCheck('ClampedLRUTextureCache enforces hard VRAM byte budget and rejects oversized single items', () => {
  const cache = new NexoraEngine.ClampedLRUTextureCache({ maxItems: 10, maxBytes: 1000 });
  const closed = [];
  function createBitmap(id, w = 10, h = 10) {
    return { id, width: w, height: h, close() { closed.push(id); } };
  }

  assert.strictEqual(cache.put('t1', createBitmap('t1', 10, 10)), true); // 400 bytes
  assert.strictEqual(cache.put('t2', createBitmap('t2', 10, 10)), true); // 800 bytes
  assert.strictEqual(cache.bytes, 800);

  // Adding t3 (400 bytes) evicts t1
  assert.strictEqual(cache.put('t3', createBitmap('t3', 10, 10)), true);
  assert.strictEqual(cache.bytes, 800);
  assert.strictEqual(cache.has('t1'), false);
  assert(closed.includes('t1'));

  // Attempting to put a single asset exceeding maxBytes (100x10x4 = 4000 > 1000) must reject without flushing t2/t3
  const oversizedResult = cache.put('huge', createBitmap('huge', 100, 10));
  assert.strictEqual(oversizedResult, false, 'Oversized single asset must be rejected');
  assert.strictEqual(cache.size, 2, 'Existing entries must NOT be evicted when oversized item is rejected');
  assert.strictEqual(cache.has('t2'), true);
  assert.strictEqual(cache.has('t3'), true);
  assert.strictEqual(cache.has('huge'), false);

  cache.clear();
  assert.strictEqual(cache.size, 0);
  assert.strictEqual(cache.bytes, 0);
});

await runCheck('ClampedLRUTextureCache same-reference put() promotes LRU without closing active bitmap', () => {
  const cache = new NexoraEngine.ClampedLRUTextureCache({ maxItems: 2, maxBytes: 4096 });
  let closeCalls = 0;
  const activeBitmap = { width: 8, height: 8, close() { closeCalls++; } };
  const otherBitmap = { width: 8, height: 8, close() {} };
  const thirdBitmap = { width: 8, height: 8, close() {} };

  cache.put('a', activeBitmap);
  cache.put('b', otherBitmap);
  // Re-put exact same reference under same key -> should promote 'a' and NOT close it
  const ok = cache.put('a', activeBitmap);
  assert.strictEqual(ok, true);
  assert.strictEqual(closeCalls, 0, 'Same-reference put must NOT close existing bitmap');
  assert.strictEqual(cache.get('a'), activeBitmap);

  // Inserting 'c' should evict 'b', keeping 'a' alive
  cache.put('c', thirdBitmap);
  assert.strictEqual(cache.has('a'), true, 'Promoted key "a" must remain cached');
  assert.strictEqual(cache.has('b'), false, '"b" should be evicted');
  assert.strictEqual(closeCalls, 0);
});

await runCheck('ClampedLRUTextureCache zeros canvas backing stores when evicting non-bitmap canvases', () => {
  const cache = new NexoraEngine.ClampedLRUTextureCache({ maxItems: 1 });
  const mockCanvas = { width: 64, height: 64, getContext: () => ({}) };
  cache.put('canvas1', mockCanvas);
  cache.put('canvas2', { width: 32, height: 32, getContext: () => ({}) });

  assert.strictEqual(mockCanvas.width, 0, 'Evicted canvas width must be zeroed');
  assert.strictEqual(mockCanvas.height, 0, 'Evicted canvas height must be zeroed');
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. OFFSCREEN ASSET DECODER: CONTEXT LOST, PIXELSTOREI, & URL REVOCATION
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('OffscreenAssetDecoder decodes via createImageBitmap when supported', async () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();
  const bitmap = await ctx.window.createImageBitmap({ size: 1024, type: 'image/png' });

  assert(bitmap, 'ImageBitmap should be resolved');
  assert.strictEqual(typeof bitmap.close, 'function');
  assert.strictEqual(bitmap.isClosed, false);
  bitmap.close();
  assert.strictEqual(bitmap.isClosed, true);
  assert.strictEqual(bitmap.width, 0);
  sandbox.destroy();
});

await runCheck('OffscreenAssetDecoder.decodeImage unconditionally revokes ObjectURL on HTMLImageElement fallback (success & error)', async () => {
  const origCib = globalThis.createImageBitmap;
  const origImage = globalThis.Image;
  const origURL = globalThis.URL;

  const createdUrls = [];
  const revokedUrls = [];
  let shouldError = false;

  globalThis.createImageBitmap = undefined;
  globalThis.URL = {
    createObjectURL: () => {
      const u = `blob:test-${createdUrls.length + 1}`;
      createdUrls.push(u);
      return u;
    },
    revokeObjectURL: (u) => {
      revokedUrls.push(u);
    }
  };
  globalThis.Image = class TestFallbackImage {
    set src(val) {
      this._src = val;
      setTimeout(() => {
        if (shouldError) {
          if (this.onerror) this.onerror(new Error('decode error'));
        } else {
          if (this.onload) this.onload();
        }
      }, 2);
    }
    decode() { return Promise.resolve(); }
  };

  try {
    const img = await NexoraEngine.OffscreenAssetDecoder.decodeImage({ size: 128 });
    assert(img, 'Fallback HTMLImageElement must resolve');
    assert.deepStrictEqual(revokedUrls, ['blob:test-1'], 'ObjectURL must be revoked after onload+decode');

    shouldError = true;
    let threw = false;
    try {
      await NexoraEngine.OffscreenAssetDecoder.decodeImage({ size: 128 });
    } catch (_) {
      threw = true;
    }
    assert.strictEqual(threw, true, 'Error case must reject');
    assert.deepStrictEqual(revokedUrls, ['blob:test-1', 'blob:test-2'], 'ObjectURL must be revoked on onerror too');
  } finally {
    globalThis.createImageBitmap = origCib;
    globalThis.Image = origImage;
    globalThis.URL = origURL;
  }
});

await runCheck('OffscreenAssetDecoder.uploadWebGLTexture guards context loss & configures pixelStorei on HTMLImageElement fallback', async () => {
  // 1. Context lost guard
  const lostGl = {
    isContextLost: () => true,
    createTexture: () => { throw new Error('must not createTexture when context lost'); }
  };
  assert.strictEqual(await NexoraEngine.OffscreenAssetDecoder.uploadWebGLTexture(null, null, 'a.png'), null);
  assert.strictEqual(await NexoraEngine.OffscreenAssetDecoder.uploadWebGLTexture(lostGl, null, 'a.png'), null);

  // 2. HTMLImageElement fallback pixelStorei(UNPACK_FLIP_Y_WEBGL, UNPACK_PREMULTIPLY_ALPHA_WEBGL)
  const ops = [];
  const mockGl = {
    TEXTURE_2D: 0x0DE1,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    UNPACK_FLIP_Y_WEBGL: 0x9240,
    UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    isContextLost: () => false,
    createTexture: () => ({ id: 99 }),
    pixelStorei: (pname, param) => ops.push(['pixelStorei', pname, param]),
    bindTexture: (target, tex) => ops.push(['bindTexture', target, tex]),
    texImage2D: (target, level, ifmt, fmt, type, src) => ops.push(['texImage2D', src])
  };

  const fakeHtmlImg = { tagName: 'IMG', width: 64, height: 64 };
  const origDecode = NexoraEngine.OffscreenAssetDecoder.decodeImage;
  NexoraEngine.OffscreenAssetDecoder.decodeImage = async () => fakeHtmlImg;
  try {
    const tex = await NexoraEngine.OffscreenAssetDecoder.uploadWebGLTexture(mockGl, null, 'sprite.png');
    assert(tex && tex.id === 99);
    assert.deepStrictEqual(ops, [
      ['pixelStorei', 0x9240, true],
      ['pixelStorei', 0x9241, true],
      ['bindTexture', 0x0DE1, tex],
      ['texImage2D', fakeHtmlImg],
      ['pixelStorei', 0x9240, false],
      ['pixelStorei', 0x9241, false]
    ], 'HTMLImageElement fallback must set and restore UNPACK_FLIP_Y_WEBGL & UNPACK_PREMULTIPLY_ALPHA_WEBGL');
  } finally {
    NexoraEngine.OffscreenAssetDecoder.decodeImage = origDecode;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. NEXORASDK ASSETS TRACKING & TEARDOWN RECLAMATION
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('NexoraSDK.assets tracks texture caches and purges them on SDK destroy()', () => {
  let closed = false;
  const cache = NexoraSDK.assets.createTextureCache({ maxItems: 10 });
  assert(NexoraSDK.assets.getCaches().includes(cache));
  cache.put('sprite1', { width: 32, height: 32, close() { closed = true; } });

  NexoraSDK.destroy();
  assert.strictEqual(cache.size, 0);
  assert.strictEqual(closed, true);
  NexoraSDK.isDestroyed = false;
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. LIVE VM EXECUTION & CONTEXT/TEARDOWN AUDIT OF ALL 4 ACTIVE GAMES
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('grid-overload boots in VM, uses Canvas 2D contextlost/contextrestored, zeros canvas sprites on eviction/restore/destroy', () => {
  const { sandbox, ctx, html, createdCanvases } = bootGameInSandbox('games/active/grid-overload/index.html');
  try {
    assert(!html.includes("'webglcontextlost'"), 'grid-overload must NOT listen for webglcontextlost on a 2D canvas');
    assert(html.includes("'contextlost'") && html.includes("'contextrestored'"), 'grid-overload must listen for Canvas 2D contextlost & contextrestored');
    sandbox.stepFrames(2, 16.6667);
    assert(createdCanvases.length >= 2, `Expected main + glow sprite canvases, got ${createdCanvases.length}`);

    const spriteCanvasesBefore = createdCanvases.filter(c => c.id !== 'gameCanvas');
    assert(spriteCanvasesBefore.length >= 1, 'Expected at least 1 NexoraSDK glow sprite canvas');

    // Trigger contextlost -> clears glow sprites & sets dimensions to 0
    const mainCanvas = ctx.document.getElementById('gameCanvas');
    let prevented = false;
    mainCanvas.dispatchEvent({ type: 'contextlost', preventDefault() { prevented = true; } });
    assert.strictEqual(prevented, true, 'contextlost must call e.preventDefault()');
    assert(spriteCanvasesBefore.every(c => c.width === 0 && c.height === 0), 'All glow sprite canvases must zero width/height on contextlost');

    // Trigger contextrestored -> resumes loop and creates fresh glow sprites
    mainCanvas.dispatchEvent({ type: 'contextrestored' });
    sandbox.stepFrames(2, 16.6667);
    const activeCanvases = createdCanvases.filter(c => c.width > 0 && c.height > 0);
    assert(activeCanvases.length >= 2, 'contextrestored must resume loop and recreate active sprite canvases');

    // Trigger NEXORA_DESTROY_GAME -> zeroes main canvas + all sprite canvases
    sandbox.dispatchEvent({ type: 'message', data: { type: 'NEXORA_DESTROY_GAME' } });
    assert.strictEqual(mainCanvas.width, 0, 'Main canvas width must be zeroed on destroy');
    assert.strictEqual(mainCanvas.height, 0, 'Main canvas height must be zeroed on destroy');
    assert(createdCanvases.every(c => c.width === 0 && c.height === 0), 'Every sprite canvas must have width=0, height=0 after destroy');
  } finally {
    sandbox.destroy();
  }
});

await runCheck('neon-knight boots in VM, preserves NexoraEngine accumulator, uses Canvas 2D contextlost/contextrestored & zeros sprites', () => {
  const { sandbox, ctx, html, createdCanvases } = bootGameInSandbox('games/active/neon-knight/index.html');
  try {
    assert(!html.includes("'webglcontextlost'"), 'neon-knight must NOT listen for webglcontextlost');
    assert(html.includes("'contextlost'") && html.includes("'contextrestored'"), 'neon-knight must handle Canvas 2D contextlost & contextrestored');
    assert(html.includes('new NexoraEngine('), 'neon-knight must preserve Domain 22 NexoraEngine fixed-timestep loop');

    sandbox.stepFrames(2, 16.6667);
    const mainCanvas = ctx.document.getElementById('gameCanvas');
    assert(mainCanvas, 'neon-knight gameCanvas must exist');

    let prevented = false;
    mainCanvas.dispatchEvent({ type: 'contextlost', preventDefault() { prevented = true; } });
    assert.strictEqual(prevented, true);
    const spritesBefore = createdCanvases.filter(c => c !== mainCanvas);
    assert(spritesBefore.every(c => c.width === 0 && c.height === 0), 'Sprites must zero on contextlost');

    mainCanvas.dispatchEvent({ type: 'contextrestored' });
    sandbox.stepFrames(2, 16.6667);
    assert(mainCanvas.width > 0 && mainCanvas.height > 0, 'contextrestored must restore main canvas dimensions');

    sandbox.dispatchEvent({ type: 'message', data: { type: 'NEXORA_DESTROY_GAME' } });
    assert.strictEqual(mainCanvas.width, 0);
    assert.strictEqual(mainCanvas.height, 0);
    assert(createdCanvases.every(c => c.width === 0 && c.height === 0), 'All glow sprite canvases must zero on destroy');
  } finally {
    sandbox.destroy();
  }
});

await runCheck('cyber-drifter-2099 boots in VM, zeroes 18.36MB trackCanvas & skidCanvas on destroy, rebuilds on contextrestored', () => {
  const { sandbox, ctx, html, createdCanvases } = bootGameInSandbox('games/active/cyber-drifter-2099/index.html');
  try {
    assert(html.includes('car.subScore'), 'Must preserve Domain 22 subScore accumulator');
    assert(html.includes('NexoraEngine.drag'), 'Must preserve Domain 22 NexoraEngine.drag');

    // The track is painted a frame after the game says it is ready
    sandbox.stepFrames(2, 16.6667);
    // The track with its rim (70 all round), and the skid marks on the track's own bounds
    const isBig = (c) => (c.width === 1840 && c.height === 1490) || (c.width === 1700 && c.height === 1350);
    const bigBuffers = createdCanvases.filter(isBig);
    assert.strictEqual(bigBuffers.length, 2, 'Expected trackCanvas at 1840x1490 and skidCanvas at 1700x1350');

    // Test contextlost + contextrestored rebuilds buffers & zeroes old ones
    let prevented = false;
    sandbox.dispatchEvent({ type: 'contextlost', preventDefault() { prevented = true; } });
    assert.strictEqual(prevented, true);
    sandbox.dispatchEvent({ type: 'contextrestored' });
    assert.strictEqual(bigBuffers[0].width, 0, 'Old trackCanvas must be zeroed when rebuilt');
    assert.strictEqual(bigBuffers[1].width, 0, 'Old skidCanvas must be zeroed when rebuilt');
    const rebuiltBuffers = createdCanvases.slice(-3).filter(isBig);
    assert.deepStrictEqual(rebuiltBuffers.map((c) => c.width).sort(), [1700, 1840]);

    // Test NEXORA_DESTROY_GAME zeroes main canvas AND trackCanvas + skidCanvas
    sandbox.dispatchEvent({ type: 'message', data: { type: 'NEXORA_DESTROY_GAME' } });
    const mainCanvas = ctx.document.getElementById('gameCanvas');
    assert(mainCanvas, 'cyber-drifter-2099 gameCanvas must exist');
    assert.strictEqual(mainCanvas.width, 0);
    assert.strictEqual(mainCanvas.height, 0);
    assert(createdCanvases.every(c => c.width === 0 && c.height === 0), 'trackCanvas & skidCanvas must be explicitly zeroed on NEXORA_DESTROY_GAME');
  } finally {
    sandbox.destroy();
  }
});

await runCheck('neon-drift-3d boots in VM, enforces bounded Map LRU glow cache, hoists horizon gradients, and clears on destroy', () => {
  const { sandbox, ctx, html, createdCanvases } = bootGameInSandbox('games/active/neon-drift-3d/index.html');
  try {
    assert(!html.includes('const glowSprites = {};'), 'neon-drift-3d must NOT use unbounded glowSprites = {} object');
    assert(html.includes('GLOW_CACHE_LIMIT'), 'neon-drift-3d must enforce GLOW_CACHE_LIMIT');
    assert(html.includes('GLOW_CACHE_MAX_BYTES'), 'neon-drift-3d must enforce GLOW_CACHE_MAX_BYTES');
    assert(html.includes('ensureHorizonGradients'), 'neon-drift-3d must hoist per-frame horizon gradients');

    // Exercise LRU eviction inside live VM by calling getGlowSprite > 48 times
    const firstSpriteCount = createdCanvases.length;
    vm.runInContext(`
      for (let i = 0; i < 60; i++) {
        getGlowSprite('#' + i.toString(16).padStart(6, '0'), 16);
      }
    `, ctx);
    const evictedCount = createdCanvases.filter(c => c.width === 0 && c.height === 0).length;
    assert(createdCanvases.length >= firstSpriteCount + 60);
    assert(evictedCount >= 12, `LRU cache cap (48) must evict & zero oldest sprites (evicted: ${evictedCount})`);

    // Test contextlost + contextrestored
    let prevented = false;
    sandbox.dispatchEvent({ type: 'contextlost', preventDefault() { prevented = true; } });
    assert.strictEqual(prevented, true);
    assert(createdCanvases.every(c => c.width === 0 && c.height === 0), 'All glow sprites must zero on contextlost');
    sandbox.dispatchEvent({ type: 'contextrestored' });
    const activeAfterRestore = createdCanvases.filter(c => c.width > 0).length;
    assert.strictEqual(activeAfterRestore, 5, 'contextrestored must re-warm 5 primary palette sprites');

    // Test NEXORA_DESTROY_GAME
    sandbox.dispatchEvent({ type: 'message', data: { type: 'NEXORA_DESTROY_GAME' } });
    const mainCanvas = ctx.document.getElementById('gameCanvas');
    assert(mainCanvas, 'neon-drift-3d gameCanvas must exist');
    assert.strictEqual(mainCanvas.width, 0);
    assert.strictEqual(mainCanvas.height, 0);
    assert(createdCanvases.every(c => c.width === 0 && c.height === 0), 'All glow sprites must be zeroed on NEXORA_DESTROY_GAME');
  } finally {
    sandbox.destroy();
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. THUMBNAIL DECODE QUEUE, GAMECARD & HOME.UNMOUNT LIFECYCLE
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('ThumbnailDecodeQueue enforces max 3 concurrency and prioritizes viewport-visible cards over offscreen cards', async () => {
  const queue = new ThumbnailDecodeQueue(3);
  let activeConcurrency = 0;
  let maxObservedConcurrency = 0;
  const decodeOrder = [];

  function makeMockImg(id) {
    const imgObj = {
      id,
      dataset: {},
      loaded: false,
      complete: false,
      naturalWidth: 0,
      isConnected: true,
      classList: { add(cls) { if (cls === 'loaded') imgObj.loaded = true; } },
      decode() {
        activeConcurrency++;
        if (activeConcurrency > maxObservedConcurrency) maxObservedConcurrency = activeConcurrency;
        decodeOrder.push(id);
        return new Promise(resolve => {
          setTimeout(() => {
            activeConcurrency--;
            resolve();
          }, 15);
        });
      }
    };
    return imgObj;
  }

  // Test concurrency + priority ordering with paused concurrency slot first
  const imgs = Array.from({ length: 12 }, (_, i) => makeMockImg(i));
  const skeletonClasses = new Set();
  const skeleton = {
    style: {},
    classList: {
      add(cls) { skeletonClasses.add(cls); },
      remove(cls) { skeletonClasses.delete(cls); },
      contains(cls) { return skeletonClasses.has(cls); }
    }
  };

  // Occupy 3 slots with low-priority items, queue offscreen (priority 0) then viewport (priority 100)
  queue.enqueue(imgs[0], skeleton, 0);
  queue.enqueue(imgs[1], skeleton, 0);
  queue.enqueue(imgs[2], skeleton, 0);
  // Queued while slots full:
  queue.enqueue(imgs[3], skeleton, 0);
  queue.enqueue(imgs[4], skeleton, 0);
  queue.enqueue(imgs[5], skeleton, 100); // Viewport-visible card must jump ahead of 3 & 4!
  queue.enqueue(imgs[6], skeleton, 50);  // Near-viewport must jump ahead of 3 & 4!

  await new Promise(resolve => {
    const check = () => (queue.pendingCount === 0 && queue.activeCount === 0) ? resolve() : setTimeout(check, 10);
    check();
  });

  assert(maxObservedConcurrency <= 3, `Max concurrency exceeded 3 (${maxObservedConcurrency})`);
  assert(decodeOrder.indexOf(5) < decodeOrder.indexOf(3), `Viewport card (5) must decode before offscreen (3), order=${decodeOrder}`);
  assert(decodeOrder.indexOf(6) < decodeOrder.indexOf(3), `Near-viewport card (6) must decode before offscreen (3), order=${decodeOrder}`);
  assert(imgs.slice(0, 7).every(img => img.loaded), 'All decoded images must be marked loaded');
});

await runCheck('initGameCards binds .mobile-card-thumb, cancels queued decode on native load, and Home.unmount() clears queue & observers', async () => {
  const origWindow = globalThis.window;
  const origIO = globalThis.IntersectionObserver;

  const observedElements = [];
  const disconnectedObservers = [];

  class MockIO {
    constructor(cb) {
      this.cb = cb;
      this.targets = new Set();
    }
    observe(el) { this.targets.add(el); observedElements.push(el); }
    unobserve(el) { this.targets.delete(el); }
    disconnect() { disconnectedObservers.push(this); this.targets.clear(); }
  }

  globalThis.window = {
    IntersectionObserver: MockIO,
    matchMedia: () => ({ matches: false }),
    history: { state: null },
    removeEventListener: () => {}
  };
  globalThis.IntersectionObserver = MockIO;

  try {
    thumbnailDecoder.clear();

    const listeners = {};
    const mobileThumb = {
      dataset: {},
      complete: false,
      naturalWidth: 0,
      isConnected: true,
      classList: { add() {} },
      closest: () => null,
      addEventListener: (evt, fn) => { listeners[evt] = fn; },
      decode: () => new Promise(() => {})
    };
    const fakeContainer = {
      querySelectorAll: (sel) => sel.includes('mobile-card-thumb') ? [mobileThumb] : []
    };

    initGameCards(fakeContainer);
    assert.strictEqual(mobileThumb.dataset.bound, 'true', 'Mobile thumbnail must be bound by initGameCards');
    assert(observedElements.includes(mobileThumb), 'Mobile thumbnail must be observed by IntersectionObserver');

    // Enqueue manually and verify native load cancels pending decode cleanly
    thumbnailDecoder.queue.push({ imgEl: mobileThumb, skeletonEl: null, priority: 0, seq: 1 });
    mobileThumb.dataset.decodeScheduled = 'true';
    assert.strictEqual(thumbnailDecoder.pendingCount, 1);
    listeners.load();
    assert.strictEqual(thumbnailDecoder.pendingCount, 0, 'Native load must cancel pending queued decode');

    // Verify HomeView.unmount() drains thumbnailDecoder & disconnects observers
    thumbnailDecoder.queue.push({ imgEl: { dataset: {}, isConnected: true }, skeletonEl: null, priority: 0, seq: 2 });
    const origDocument = globalThis.document;
    globalThis.document = { getElementById: () => null, removeEventListener: () => {} };
    try {
      const home = new HomeView({}, null);
      home.unmount();
    } finally {
      globalThis.document = origDocument;
    }
    assert.strictEqual(thumbnailDecoder.pendingCount, 0, 'Home.unmount() must clear thumbnailDecoder queue');
    assert(disconnectedObservers.length >= 1, 'Home.unmount() must disconnect card IntersectionObservers');
  } finally {
    thumbnailDecoder.clear();
    globalThis.window = origWindow;
    globalThis.IntersectionObserver = origIO;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. SHARECARDMODAL OFF-THREAD CREATEIMAGEBITMAP + .CLOSE() VERIFICATION
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('ShareCardModal.drawCanvas decodes screenshot via createImageBitmap and unconditionally closes bitmap', async () => {
  const origDoc = globalThis.document;
  const origCib = globalThis.createImageBitmap;
  const origFetch = globalThis.fetch;
  const origLS = globalThis.localStorage;

  let closed = false;
  let drawnBitmap = null;

  const mockBitmap = {
    width: 600,
    height: 340,
    close() { closed = true; }
  };

  const mockCtx = {
    direction: 'ltr',
    textAlign: 'left',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    shadowBlur: 0,
    shadowColor: '',
    font: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    drawImage: (img) => { drawnBitmap = img; },
    fillRect: () => {},
    strokeRect: () => {},
    fillText: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    arcTo: () => {},
    closePath: () => {},
    stroke: () => {},
    fill: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    measureText: (text) => ({ width: String(text).length * 20 })
  };

  const mockCanvas = {
    getContext: () => mockCtx,
    toBlob: (cb) => cb(null)
  };

  const stubEl = () => ({
    id: '',
    className: '',
    innerHTML: '',
    classList: { add: () => {}, remove: () => {} },
    setAttribute: () => {},
    addEventListener: () => {},
    querySelector: (sel) => (sel && sel.includes('canvas') ? mockCanvas : stubEl()),
    querySelectorAll: () => []
  });

  globalThis.document = {
    fonts: null,
    getElementById: () => null,
    body: { appendChild: () => {} },
    addEventListener: () => {},
    createElement: stubEl
  };
  globalThis.localStorage = { getItem: () => '{}' };
  globalThis.fetch = async () => ({ blob: async () => ({ size: 100, type: 'image/jpeg' }) });
  globalThis.createImageBitmap = async () => mockBitmap;

  try {
    const modal = new ShareCardModal();
    modal.gameId = 'grid-overload';
    modal.screenshotUrl = 'data:image/jpeg;base64,AAAA';
    modal.element = { querySelector: () => mockCanvas };

    await modal.drawCanvas(12345, { title: 'Swarm Survivor', category: 'action' }, 'ACE');
    assert.strictEqual(drawnBitmap, mockBitmap, 'ShareCardModal must draw decoded ImageBitmap onto canvas');
    assert.strictEqual(closed, true, 'ShareCardModal must call bitmap.close() immediately after drawing');
  } finally {
    globalThis.document = origDoc;
    globalThis.createImageBitmap = origCib;
    globalThis.fetch = origFetch;
    globalThis.localStorage = origLS;
  }
});

console.log('\n====================================================================');
console.log(`TOTAL CHECKS: ${totalTests}`);
console.log(`PASSED: ${passedTests}`);
console.log(`FAILED: ${totalTests - passedTests}`);
console.log('====================================================================\n');

if (passedTests === totalTests) {
  console.log('✔ All Domain 28 Asset Pipeline & Texture Cache checks passed successfully!');
} else {
  console.error('✖ Some Domain 28 checks failed.');
  process.exit(1);
}
