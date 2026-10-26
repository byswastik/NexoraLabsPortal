/**
 * Test Suite: Domain 25 - WebGL/Canvas GPU Resilience, Context Loss Lifecycle & Zero-Blackscreen Recovery
 * Verifies real project files against GEMINI.md invariants.
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { HeadlessSandbox } from './headless-sandbox.js';
import '../games/shared/nexora-engine.js';

const NexoraEngine = globalThis.NexoraEngine;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('====================================================');
console.log('   DOMAIN 25: GPU RESILIENCE & CONTEXT LOSS AUDIT   ');
console.log('====================================================\n');

let totalTests = 0;
let passedTests = 0;

function runCheck(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`✔ [PASS] ${name}`);
  } catch (err) {
    console.error(`✖ [FAIL] ${name}: ${err.message}`);
  }
}

// ── TEST 1: HeadlessSandbox Spec-Compliance & Context Mutex ──
runCheck('HeadlessSandbox: Context Mutex returns null for conflicting getContext()', () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();
  const canvas = ctx.document.createElement('canvas');

  const ctx2d = canvas.getContext('2d');
  assert(ctx2d !== null, 'Initial 2D context should succeed');

  const glAttempt = canvas.getContext('webgl');
  assert.strictEqual(glAttempt, null, 'Calling getContext("webgl") on 2D canvas must return null');

  const second2d = canvas.getContext('2d');
  assert.strictEqual(second2d, ctx2d, 'Subsequent 2D getContext() should return active 2D context');
  sandbox.destroy();
});

runCheck('HeadlessSandbox: WebGL context locks out 2D context', () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();
  const canvas = ctx.document.createElement('canvas');

  const gl = canvas.getContext('webgl');
  assert(gl !== null, 'Initial WebGL context should succeed');

  const ctx2dAttempt = canvas.getContext('2d');
  assert.strictEqual(ctx2dAttempt, null, 'Calling getContext("2d") on WebGL canvas must return null');
  sandbox.destroy();
});

runCheck('HeadlessSandbox: loseContext() dispatches webglcontextlost event', () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();
  const canvas = ctx.document.createElement('canvas');
  const gl = canvas.getContext('webgl');

  let lostFired = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    lostFired = true;
    if (e && e.preventDefault) e.preventDefault();
  });

  const ext = gl.getExtension('WEBGL_lose_context');
  assert(ext, 'WEBGL_lose_context extension must exist');
  ext.loseContext();

  assert.strictEqual(gl.isContextLost(), true, 'gl.isContextLost() must report true');
  assert.strictEqual(lostFired, true, 'webglcontextlost event must have been dispatched to canvas');
  sandbox.destroy();
});

// ── TEST 2: NexoraEngine GPUContextManager Lifecycle ──
runCheck('NexoraEngine: GPUContextManager exists and handles resource registration & context loss', () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();
  const canvas = ctx.document.createElement('canvas');
  const gl = canvas.getContext('webgl');

  let rebuiltOrder = [];
  const engine = new NexoraEngine({
    canvas,
    gl,
    onRender: () => {}
  });

  assert(engine.gpuManager, 'engine.gpuManager must be instantiated');

  // Register resources with different priorities
  engine.registerOffscreenCanvas('sprite-cache', (c, g) => { rebuiltOrder.push('offscreen'); });
  engine.registerBuffer('car-vbo', (c, g) => { rebuiltOrder.push('buffer'); });
  engine.registerShader('main-shader', (c, g) => { rebuiltOrder.push('shader'); });

  // Simulate context loss
  canvas.dispatchEvent({ type: 'webglcontextlost', preventDefault: () => {} });
  assert.strictEqual(engine.isContextLost, true, 'engine.isContextLost must be true during context loss');
  assert.strictEqual(engine.gpuManager.isContextLost, true, 'gpuManager.isContextLost must be true');

  // step() must pause while context is lost
  let stepRendered = false;
  engine.onRender = () => { stepRendered = true; };
  engine.step(100);
  assert.strictEqual(stepRendered, false, 'engine.step() must not render while context is lost');

  // Simulate context restored
  canvas.dispatchEvent({ type: 'webglcontextrestored', preventDefault: () => {} });
  assert.strictEqual(engine.isContextLost, false, 'engine.isContextLost must be false after restore');
  assert.deepStrictEqual(rebuiltOrder, ['shader', 'buffer', 'offscreen'], 'Rebuilders must execute in topological priority order');

  engine.stop();
  sandbox.destroy();
});

// ── TEST 3: NexoraSDK registerCanvas & Graphics Suspension ──
runCheck('NexoraSDK: registerCanvas handles context loss and sends postMessage to parent', () => {
  const sdkCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');

  assert(sdkCode.includes('NEXORA_GPU_CONTEXT_LOST'), 'SDK must post NEXORA_GPU_CONTEXT_LOST');
  assert(sdkCode.includes('NEXORA_GPU_CONTEXT_RESTORED'), 'SDK must post NEXORA_GPU_CONTEXT_RESTORED');
  assert(sdkCode.includes('this.isGraphicsSuspended = true'), 'SDK must set isGraphicsSuspended on loss');
  assert(sdkCode.includes('this.isGraphicsSuspended = false'), 'SDK must clear isGraphicsSuspended on restore');
  assert(sdkCode.includes('self.isPaused || self.isGraphicsSuspended'), 'RAF hook must check isGraphicsSuspended');
});

// ── TEST 4: neon-drift-3d Context Loss & Teardown ──
runCheck('neon-drift-3d: 2D canvas context loss handlers and clean VRAM teardown', () => {
  const gameHtml = fs.readFileSync(path.join(rootDir, 'games/active/neon-drift-3d/index.html'), 'utf8');

  // Check 2D contextlost / contextrestored
  assert(gameHtml.includes("addEventListener('contextlost'"), 'Must listen for contextlost');
  assert(gameHtml.includes("addEventListener('contextrestored'"), 'Must listen for contextrestored');
  assert(!gameHtml.includes("addEventListener('webglcontextlost'"), 'Must NOT have cargo-culted webglcontextlost on 2D canvas');
  assert(!gameHtml.includes("addEventListener('webglcontextrestored'"), 'Must NOT have cargo-culted webglcontextrestored on 2D canvas');

  // Check teardown: no getContext('webgl') on 2D canvas
  assert(!gameHtml.includes("canvas.getContext('webgl')"), 'Teardown must not call getContext("webgl") on 2D canvas');
  assert(gameHtml.includes('canvas.width = 0'), 'Teardown must purge canvas backing store to 0');
  assert(gameHtml.includes('initGlowSprites'), 'Must rebuild offscreen glow sprites on restore');
});

// ── TEST 5: GamePlayer Two-Phase Teardown & Honest Toasts ──
runCheck('GamePlayer: Awaited teardown in reloadGame() and unmount() to eliminate VRAM leaks', () => {
  const gpCode = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');

  assert(gpCode.includes('async reloadGame'), 'reloadGame must be async');
  assert(gpCode.includes('await this._teardownIframeRuntime()'), 'reloadGame must await teardown flush');
  assert(gpCode.includes('_teardownIframeRuntime()'), '_teardownIframeRuntime method must be defined');
  assert(gpCode.includes('PORTAL_TO_GAME.DESTROY_GAME'), 'Must post DESTROY_GAME to child frame');

  // Verify non-deceptive toast
  assert(gpCode.includes('verified === false'), 'Must verify context health before claiming graphics restored');
});

console.log('\n====================================================');
console.log(`SUMMARY: ${passedTests} / ${totalTests} CHECKS PASSED`);
console.log('====================================================');

if (passedTests !== totalTests) {
  process.exit(1);
}
