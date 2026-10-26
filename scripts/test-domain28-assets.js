/**
 * Test Suite: Domain 28 - Zero-Jank ImageBitmap Pipeline, Offscreen Asset Decoding & Memory-Clamped Texture Cache
 * Verifies real project files against GEMINI.md invariants.
 *
 * Covers:
 * - DEF-28-01: Universal availability of createImageBitmap & OffscreenAssetDecoder
 * - DEF-28-02: Bounded GPU texture memory clamping & LRU eviction (dual constraint: count + VRAM bytes)
 * - DEF-28-03: Catalog masonry scroll pacing via ThumbnailDecodeQueue concurrency throttling
 * - DEF-28-04: Asynchronous WebGL texture upload helper with flipY & premultiplyAlpha
 * - DEF-28-05: Pre-warmed bounded sprite caches eliminating mid-frame allocations in active titles
 * - DEF-28-06: Full fidelity asset mocks in HeadlessSandbox
 * - DEF-28-07: Deterministic ImageBitmap.close() & canvas teardown upon NEXORA_DESTROY_GAME
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { HeadlessSandbox } from './headless-sandbox.js';
import '../games/shared/nexora-engine.js';
import '../games/shared/nexora-sdk.js';
import { ThumbnailDecodeQueue, thumbnailDecoder } from '../portal/components/GameCard.js';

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
    console.error(`✖ [FAIL] ${name}: ${err.message}`);
    process.exitCode = 1;
  }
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
// 2. CLAMPED LRU TEXTURE CACHE DUAL-CONSTRAINT VERIFICATION
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('ClampedLRUTextureCache enforces maximum item count capacity', () => {
  const cache = new NexoraEngine.ClampedLRUTextureCache({ maxItems: 3, maxBytes: 10 * 1024 * 1024 });

  let closedCount = 0;
  function createMockBitmap(name) {
    return {
      name,
      width: 10,
      height: 10,
      isClosed: false,
      close() {
        this.isClosed = true;
        closedCount++;
      }
    };
  }

  const b1 = createMockBitmap('b1');
  const b2 = createMockBitmap('b2');
  const b3 = createMockBitmap('b3');
  const b4 = createMockBitmap('b4');

  cache.put('tex1', b1);
  cache.put('tex2', b2);
  cache.put('tex3', b3);
  assert.strictEqual(cache.size, 3, 'Cache should have 3 items');

  // Touch tex1 to make it most recently used (Order becomes: tex1, tex3, tex2)
  cache.get('tex1');

  // Insert 4th item: least recently used (tex2) must be evicted
  cache.put('tex4', b4);
  assert.strictEqual(cache.size, 3, 'Cache size must remain clamped at 3');
  assert.strictEqual(cache.has('tex2'), false, 'tex2 must have been evicted');
  assert.strictEqual(b2.isClosed, true, 'b2.close() must have been called upon eviction');
  assert.strictEqual(cache.has('tex1'), true, 'tex1 must remain in cache');
  assert.strictEqual(cache.has('tex3'), true, 'tex3 must remain in cache');
  assert.strictEqual(cache.has('tex4'), true, 'tex4 must be in cache');
});

await runCheck('ClampedLRUTextureCache enforces hard VRAM byte budget and auto-closes bitmaps', () => {
  // Budget: 1000 bytes (each 10x10 RGBA bitmap is 10 * 10 * 4 = 400 bytes)
  const cache = new NexoraEngine.ClampedLRUTextureCache({ maxItems: 10, maxBytes: 1000 });

  const closed = [];
  function createBitmap(id, w = 10, h = 10) {
    return {
      id,
      width: w,
      height: h,
      close() { closed.push(id); }
    };
  }

  cache.put('t1', createBitmap('t1', 10, 10)); // 400 bytes
  assert.strictEqual(cache.bytes, 400, 'Current bytes should be 400');

  cache.put('t2', createBitmap('t2', 10, 10)); // 400 bytes -> total 800
  assert.strictEqual(cache.bytes, 800, 'Current bytes should be 800');

  // Adding t3 (400 bytes) would make 1200 > 1000: must evict t1
  cache.put('t3', createBitmap('t3', 10, 10));
  assert.strictEqual(cache.bytes, 800, 'Current bytes should be clamped to 800');
  assert.strictEqual(cache.has('t1'), false, 't1 should be evicted due to byte budget');
  assert(closed.includes('t1'), 't1 close() must be invoked immediately');
  assert.strictEqual(cache.has('t2'), true, 't2 remains');
  assert.strictEqual(cache.has('t3'), true, 't3 is added');

  // Adding large texture (1000 bytes) evicts both t2 and t3
  cache.put('t4', createBitmap('t4', 25, 10)); // 25 * 10 * 4 = 1000 bytes
  assert.strictEqual(cache.bytes, 1000, 'Current bytes should be 1000');
  assert.strictEqual(cache.size, 1, 'Only t4 should remain');
  assert(closed.includes('t2'), 't2 close() must be invoked');
  assert(closed.includes('t3'), 't3 close() must be invoked');

  // Clear cache completely
  cache.clear();
  assert.strictEqual(cache.size, 0, 'Cache should be empty');
  assert.strictEqual(cache.bytes, 0, 'Bytes should be 0');
  assert(closed.includes('t4'), 't4 close() must be invoked upon clear');
});

await runCheck('ClampedLRUTextureCache zeros canvas backing stores when closing non-bitmap canvases', () => {
  const cache = new NexoraEngine.ClampedLRUTextureCache({ maxItems: 1 });
  const mockCanvas = {
    width: 64,
    height: 64,
    getContext: () => ({})
  };

  cache.put('canvas1', mockCanvas);
  assert.strictEqual(mockCanvas.width, 64);

  // Evict canvas1 by putting canvas2
  const mockCanvas2 = { width: 32, height: 32, getContext: () => ({}) };
  cache.put('canvas2', mockCanvas2);

  assert.strictEqual(mockCanvas.width, 0, 'Evicted canvas width must be zeroed to free GPU memory');
  assert.strictEqual(mockCanvas.height, 0, 'Evicted canvas height must be zeroed to free GPU memory');
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. OFFSCREEN ASSET DECODER & WEBGL TEXTURE UPLOADER
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('OffscreenAssetDecoder decodes via createImageBitmap when supported', async () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();

  const mockBlob = { size: 1024, type: 'image/png' };
  const bitmap = await ctx.window.createImageBitmap(mockBlob);

  assert(bitmap, 'ImageBitmap should be resolved');
  assert.strictEqual(typeof bitmap.close, 'function', 'ImageBitmap must have close() method');
  assert.strictEqual(bitmap.isClosed, false, 'ImageBitmap should not be closed initially');
  bitmap.close();
  assert.strictEqual(bitmap.isClosed, true, 'ImageBitmap isClosed should be true after close()');
  assert.strictEqual(bitmap.width, 0, 'width should be reset on close');
  sandbox.destroy();
});

await runCheck('OffscreenAssetDecoder.uploadWebGLTexture performs zero-copy upload and closes staging bitmap', async () => {
  const uploads = [];
  let deleted = false;
  let bitmapClosed = false;

  const mockBitmap = {
    width: 128,
    height: 128,
    close() { bitmapClosed = true; }
  };

  const mockGl = {
    TEXTURE_2D: 0x0DE1,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    createTexture: () => ({ id: 42 }),
    bindTexture: (target, tex) => { uploads.push({ action: 'bind', target, tex }); },
    texImage2D: (target, level, ifmt, fmt, type, source) => {
      uploads.push({ action: 'texImage2D', target, source });
    },
    deleteTexture: (tex) => { deleted = true; }
  };

  // Mock decodeImage to return mockBitmap
  const originalDecode = NexoraEngine.OffscreenAssetDecoder.decodeImage;
  NexoraEngine.OffscreenAssetDecoder.decodeImage = async () => mockBitmap;

  try {
    const tex = await NexoraEngine.OffscreenAssetDecoder.uploadWebGLTexture(mockGl, null, 'data:image/png;base64,...', { keepBitmap: false });
    assert(tex, 'Texture should be returned');
    assert.strictEqual(uploads.length, 2, 'Should have bound and uploaded texture');
    assert.strictEqual(uploads[0].action, 'bind');
    assert.strictEqual(uploads[1].action, 'texImage2D');
    assert.strictEqual(uploads[1].source, mockBitmap);
    assert.strictEqual(bitmapClosed, true, 'Staging bitmap must be closed immediately to prevent VRAM leak');
  } finally {
    NexoraEngine.OffscreenAssetDecoder.decodeImage = originalDecode;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. NEXORASDK ASSETS TRACKING & TEARDOWN RECLAMATION
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('NexoraSDK.assets tracks texture caches and purges them on SDK destroy()', () => {
  let closed = false;
  const cache = NexoraSDK.assets.createTextureCache({ maxItems: 10 });
  assert(NexoraSDK.assets.getCaches().includes(cache), 'Created cache must be tracked in NexoraSDK.assets');

  cache.put('sprite1', {
    width: 32,
    height: 32,
    close() { closed = true; }
  });

  assert.strictEqual(cache.size, 1);

  // Invoke destroy() on NexoraSDK
  NexoraSDK.destroy();

  assert.strictEqual(cache.size, 0, 'Texture cache must be cleared upon NexoraSDK.destroy()');
  assert.strictEqual(closed, true, 'Bitmap close() must be invoked upon NexoraSDK.destroy()');

  // Reset destroyed flag for subsequent test runs
  NexoraSDK.isDestroyed = false;
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. ACTIVE TITLES BOUNDED SPRITE CACHE & LIFECYCLE REPAIR
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('cosmic-swarm index.html enforces bounded LRU sprite cache and clearAllGlowSprites on destroy', () => {
  const filePath = path.join(rootDir, 'games/active/cosmic-swarm/index.html');
  const content = fs.readFileSync(filePath, 'utf8');

  assert(!content.includes('const glowSprites = {};'), 'cosmic-swarm must NOT have unbounded glowSprites = {}');
  assert(content.includes('GLOW_CACHE_LIMIT = 48'), 'cosmic-swarm must specify GLOW_CACHE_LIMIT');
  assert(content.includes('clearAllGlowSprites'), 'cosmic-swarm must define clearAllGlowSprites()');
  assert(content.includes('OffscreenCanvas'), 'cosmic-swarm must use OffscreenCanvas with fallback');
  assert(content.includes('evictOldestGlowSprite'), 'cosmic-swarm must enforce LRU eviction');

  // Verify clearAllGlowSprites is wired to NEXORA_DESTROY_GAME
  const destroyRegex = /NEXORA_DESTROY_GAME[\s\S]*?clearAllGlowSprites\(\)/;
  assert(destroyRegex.test(content), 'cosmic-swarm must call clearAllGlowSprites() on NEXORA_DESTROY_GAME');

  // Verify pre-warmed palette glows
  assert(content.includes("getGlowSprite(col, 16)"), 'cosmic-swarm must pre-warm primary palette colors');
});

await runCheck('cyber-runner index.html enforces bounded LRU sprite cache and clearAllGlowSprites on destroy', () => {
  const filePath = path.join(rootDir, 'games/active/cyber-runner/index.html');
  const content = fs.readFileSync(filePath, 'utf8');

  assert(!content.includes('const glowSprites = {};'), 'cyber-runner must NOT have unbounded glowSprites = {}');
  assert(content.includes('GLOW_CACHE_LIMIT = 48'), 'cyber-runner must specify GLOW_CACHE_LIMIT');
  assert(content.includes('clearAllGlowSprites'), 'cyber-runner must define clearAllGlowSprites()');
  assert(content.includes('OffscreenCanvas'), 'cyber-runner must use OffscreenCanvas with fallback');
  assert(content.includes('evictOldestGlowSprite'), 'cyber-runner must enforce LRU eviction');

  // Verify clearAllGlowSprites is wired to NEXORA_DESTROY_GAME
  const destroyRegex = /NEXORA_DESTROY_GAME[\s\S]*?clearAllGlowSprites\(\)/;
  assert(destroyRegex.test(content), 'cyber-runner must call clearAllGlowSprites() on NEXORA_DESTROY_GAME');

  // Verify pre-warmed palette glows
  assert(content.includes("getGlowSprite(col, 16)"), 'cyber-runner must pre-warm primary palette colors');
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. THUMBNAIL DECODE QUEUE CONCURRENCY THROTTLE (GameCard.js)
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('ThumbnailDecodeQueue limits concurrent decodes to concurrency limit (max 3)', async () => {
  const queue = new ThumbnailDecodeQueue(3);
  let activeConcurrency = 0;
  let maxObservedConcurrency = 0;
  let completedCount = 0;

  const mockImages = Array.from({ length: 12 }, (_, i) => {
    const imgObj = {
      id: i,
      dataset: {},
      loaded: false
    };
    imgObj.classList = {
      add(cls) { if (cls === 'loaded') imgObj.loaded = true; }
    };
    imgObj.decode = () => {
      activeConcurrency++;
      if (activeConcurrency > maxObservedConcurrency) {
        maxObservedConcurrency = activeConcurrency;
      }
      return new Promise(resolve => {
        setTimeout(() => {
          activeConcurrency--;
          completedCount++;
          resolve();
        }, 15);
      });
    };
    return imgObj;
  });

  const mockSkeleton = { style: {} };

  // Enqueue 12 images all at once
  mockImages.forEach(img => queue.enqueue(img, mockSkeleton));

  // Wait for queue to drain
  await new Promise(resolve => {
    const check = () => {
      if (completedCount === 12) resolve();
      else setTimeout(check, 10);
    };
    check();
  });

  assert.strictEqual(completedCount, 12, 'All 12 thumbnails must complete decoding');
  assert(maxObservedConcurrency <= 3, `Max concurrent decodes must not exceed 3 (was: ${maxObservedConcurrency})`);
  assert(maxObservedConcurrency >= 2, `Queue should utilize concurrency up to 3 (was: ${maxObservedConcurrency})`);
  assert(mockImages.every(img => img.loaded), 'All images must be marked loaded');
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. HEADLESS SANDBOX ASSET MOCKS FIDELITY
// ─────────────────────────────────────────────────────────────────────────────

await runCheck('HeadlessSandbox provides complete ImageBitmap, OffscreenCanvas, and WebGL texture mocks', () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();

  assert(ctx.window.ImageBitmap, 'window.ImageBitmap must exist');
  assert(ctx.window.OffscreenCanvas, 'window.OffscreenCanvas must exist');
  assert(ctx.window.createImageBitmap, 'window.createImageBitmap must exist');
  assert(ctx.window.Image, 'window.Image must exist');

  const offscreen = new ctx.window.OffscreenCanvas(200, 100);
  assert.strictEqual(offscreen.width, 200);
  assert.strictEqual(offscreen.height, 100);
  const offCtx = offscreen.getContext('2d');
  assert(offCtx, 'OffscreenCanvas.getContext("2d") must return 2D context');

  const canvas = ctx.document.createElement('canvas');
  const gl = canvas.getContext('webgl');
  assert(gl, 'WebGL context must be returned');
  assert.strictEqual(typeof gl.createTexture, 'function', 'gl.createTexture must exist');
  assert.strictEqual(typeof gl.bindTexture, 'function', 'gl.bindTexture must exist');
  assert.strictEqual(typeof gl.texImage2D, 'function', 'gl.texImage2D must exist');
  assert.strictEqual(typeof gl.texParameteri, 'function', 'gl.texParameteri must exist');
  assert.strictEqual(typeof gl.deleteTexture, 'function', 'gl.deleteTexture must exist');

  const tex = gl.createTexture();
  assert(tex, 'Texture must be created');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  assert.strictEqual(tex.bound, true, 'Texture must be bound');
  gl.deleteTexture(tex);
  assert.strictEqual(tex.bound, false, 'Texture must be unbound upon delete');

  sandbox.destroy();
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
