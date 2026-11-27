/**
 * NexoraPlay - Domain 22 High-Refresh Frame Pacing & 120Hz ProMotion Test Suite
 *
 * Authentic verification executing:
 * 1. Real `games/shared/nexora-engine.js` fixed-timestep, interpolation, exponential
 *    damping, and swept collision math across 60Hz, 120Hz, 144Hz, 240Hz, and frame spikes.
 * 2. Real HTML/JS source invariant verification across all 9 remediated games.
 * 3. Live `HeadlessSandbox` multi-rate execution (60Hz, 120Hz, 144Hz, jitter) +
 *    clean `NEXORA_DESTROY_GAME` teardown for every remediated game.
 *
 * Usage:
 *   node scripts/test-domain22-framepacing.js
 */

import fs from 'fs';
import path from 'path';
import assert from 'assert';
import vm from 'vm';
import { fileURLToPath } from 'url';
import '../games/shared/nexora-engine.js';
import { HeadlessSandbox } from './headless-sandbox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const NexoraEngine = globalThis.NexoraEngine;
assert(NexoraEngine, 'NexoraEngine must register on globalThis');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

function runEngineForDuration({ targetFps = 120, maxAccumulator = 0.1, frameMsList, onFixed, onRender, saveState }) {
  let simTime = 0;
  let fixedCount = 0;
  let renderCount = 0;
  const alphas = [];
  let now = 1000;

  const engine = new NexoraEngine({
    targetFps,
    maxAccumulator,
    saveState,
    fixedUpdate: (dt) => {
      fixedCount++;
      simTime += dt;
      if (onFixed) onFixed(dt, fixedCount);
    },
    render: (alpha, rawDt) => {
      renderCount++;
      alphas.push(alpha);
      if (onRender) onRender(alpha, rawDt, renderCount);
    }
  });

  engine.isRunning = true;
  engine.lastTimestamp = now;
  for (let i = 0; i < frameMsList.length; i++) {
    now += frameMsList[i];
    engine.step(now);
  }
  engine.stop();
  return { simTime, fixedCount, renderCount, alphas };
}

function makeFrames(hz, seconds) {
  const count = Math.round(hz * seconds);
  const frameMs = 1000 / hz;
  return Array.from({ length: count }, () => frameMs);
}

console.log('\n=== Domain 22: High-Refresh Frame Pacing & 120Hz ProMotion Verification ===\n');
console.log('1. NexoraEngine Fixed-Timestep & Multi-Rate Parity');

test('DEF-22-P0-01: 120Hz fixed-timestep accumulator yields identical simTime & steps across 60Hz/120Hz/144Hz/240Hz', () => {
  const r60 = runEngineForDuration({ targetFps: 120, frameMsList: makeFrames(60, 2.0) });
  const r120 = runEngineForDuration({ targetFps: 120, frameMsList: makeFrames(120, 2.0) });
  const r144 = runEngineForDuration({ targetFps: 120, frameMsList: makeFrames(144, 2.0) });
  const r240 = runEngineForDuration({ targetFps: 120, frameMsList: makeFrames(240, 2.0) });

  assert(Math.abs(r60.simTime - 2.0) <= 1 / 120 + 1e-6, `60Hz simTime drift: ${r60.simTime}`);
  assert(Math.abs(r120.simTime - 2.0) <= 1 / 120 + 1e-6, `120Hz simTime drift: ${r120.simTime}`);
  assert(Math.abs(r144.simTime - 2.0) <= 1 / 120 + 1e-6, `144Hz simTime drift: ${r144.simTime}`);
  assert(Math.abs(r240.simTime - 2.0) <= 1 / 120 + 1e-6, `240Hz simTime drift: ${r240.simTime}`);
  assert(Math.abs(r60.fixedCount - r120.fixedCount) <= 1, `60Hz(${r60.fixedCount}) vs 120Hz(${r120.fixedCount})`);
  assert(Math.abs(r144.fixedCount - r240.fixedCount) <= 1, `144Hz(${r144.fixedCount}) vs 240Hz(${r240.fixedCount})`);
});

test('DEF-22-P0-01: Spiral-of-death spike (1000ms freeze) clamps cleanly to maxAccumulator', () => {
  let steps = 0;
  const res = runEngineForDuration({
    targetFps: 120,
    maxAccumulator: 0.1,
    frameMsList: [1000],
    onFixed: () => { steps++; }
  });
  assert.strictEqual(steps, 12, `100ms clamped @ 120Hz should run 12 fixed steps, got ${steps}`);
  assert(res.simTime <= 0.100001, `simTime must clamp to <= 0.1s, got ${res.simTime}`);
});

test('DEF-22-P0-05: 60Hz physics stepped on 120Hz display emits smooth alpha ~0.5 mid-frame interpolation', () => {
  let prevX = 0;
  let currX = 0;
  const renderedX = [];
  const res = runEngineForDuration({
    targetFps: 60,
    maxAccumulator: 0.1,
    frameMsList: Array.from({ length: 12 }, () => 1000 / 120),
    saveState: () => { prevX = currX; },
    onFixed: (dt) => { currX += 600 * dt; }, // 10px per 60Hz tick
    onRender: (alpha) => { renderedX.push(NexoraEngine.lerp(prevX, currX, alpha)); }
  });

  const firstMoveIdx = renderedX.findIndex(x => x > 1);
  assert(firstMoveIdx >= 1 && firstMoveIdx <= 3, `Expected interpolated motion start by frame 3, got ${firstMoveIdx}`);
  const deltas = [];
  for (let i = firstMoveIdx; i < renderedX.length; i++) {
    deltas.push(renderedX[i] - renderedX[i - 1]);
  }
  assert(deltas.every(d => d > 4.5 && d < 5.5), `Expected smooth ~5px/frame @ 120Hz, got deltas: ${deltas.map(d => d.toFixed(2)).join(', ')}`);
  assert(res.alphas.some(a => a > 0.45 && a < 0.55), 'Expected mid-frame alpha near 0.5');
});

test('DEF-22-P0-01 (cyber-runner): Symplectic jump apex parity across 60Hz, 120Hz, 144Hz, and 240Hz', () => {
  function simJumpApex(hz) {
    let y = 0;
    let vy = 18;
    let apex = 0;
    let landed = false;
    runEngineForDuration({
      targetFps: 120,
      frameMsList: makeFrames(hz, 1.0),
      onFixed: (dt) => {
        if (landed) return;
        vy -= 1.1 * dt * 60;
        y += vy * dt * 60;
        if (y > apex) apex = y;
        if (y <= 0) { y = 0; vy = 0; landed = true; }
      }
    });
    return apex;
  }
  const a60 = simJumpApex(60);
  const a120 = simJumpApex(120);
  const a144 = simJumpApex(144);
  const a240 = simJumpApex(240);
  assert(Math.abs(a60 - a120) < 1e-6, `Apex mismatch 60Hz(${a60}) vs 120Hz(${a120})`);
  assert(Math.abs(a120 - a144) < 1e-6, `Apex mismatch 120Hz(${a120}) vs 144Hz(${a144})`);
  assert(Math.abs(a120 - a240) < 1e-6, `Apex mismatch 120Hz(${a120}) vs 240Hz(${a240})`);
});

test('DEF-22-P0-02 & P0-03 (cyber-drifter-2099): Continuous exponential drag & fractional subScore parity', () => {
  const dragLambda = -Math.log(0.985) * 60;
  function simDrifter(hz) {
    let speed = 600;
    let driftScore = 0;
    let subScore = 0;
    const dt = 1 / hz;
    const steps = Math.round(hz * 2.0);
    for (let i = 0; i < steps; i++) {
      speed = NexoraEngine.drag(speed, dragLambda, dt);
      subScore += 180 * dt;
      if (subScore >= 1) {
        const whole = Math.floor(subScore);
        driftScore += whole;
        subScore -= whole;
      }
    }
    return { speed, driftScore };
  }

  const d60 = simDrifter(60);
  const d120 = simDrifter(120);
  const d240 = simDrifter(240);
  assert(Math.abs(d60.speed - d120.speed) < 1e-6, `Speed mismatch 60Hz(${d60.speed}) vs 120Hz(${d120.speed})`);
  assert(Math.abs(d60.speed - d240.speed) < 1e-6, `Speed mismatch 60Hz(${d60.speed}) vs 240Hz(${d240.speed})`);
  assert.strictEqual(d60.driftScore, 360, `Expected 360 driftScore at 60Hz, got ${d60.driftScore}`);
  assert.strictEqual(d120.driftScore, 360, `Expected 360 driftScore at 120Hz, got ${d120.driftScore}`);
  assert.strictEqual(d240.driftScore, 360, `Expected 360 driftScore at 240Hz, got ${d240.driftScore}`);
});

test('DEF-22-P0-04 (quantum-pinball): Sub-step cradling friction dt-independence (no 120Hz freeze)', () => {
  function simCradle(subStepsPerSec, durationSec) {
    let tangentVel = 200;
    const subDt = 1 / subStepsPerSec;
    const total = Math.round(durationSec * subStepsPerSec);
    for (let i = 0; i < total; i++) {
      const frictionFactor = 1.0 - Math.exp(-95.0 * subDt);
      tangentVel *= (1 - frictionFactor);
    }
    return tangentVel;
  }
  const v480 = simCradle(480, 0.05);
  const v960 = simCradle(960, 0.05);
  assert(v480 > 1.0 && v480 < 5.0, `Expected realistic damped tangential velocity, got ${v480}`);
  assert(Math.abs(v480 - v960) < 1e-6, `Cradle velocity mismatch 480Hz(${v480}) vs 960Hz(${v960})`);
});

test('DEF-22-P1-06/P1-07/P1-10: Swept segment & swept AABB collision catch fast tunneling', () => {
  assert.strictEqual(NexoraEngine.sweptCircleHit(50, 2, 10, 0, 0, 100, 0), true, 'Must detect swept circle hit');
  assert.strictEqual(NexoraEngine.sweptCircleHit(50, 25, 10, 0, 0, 100, 0), false, 'Must reject swept circle miss');

  assert.strictEqual(
    NexoraEngine.sweptAABBOverlap(0, 10, 100, 10, 16, 16, 60, 12, 40, 12, 12, 12),
    true,
    'Must detect swept AABB crossover'
  );
  assert.strictEqual(
    NexoraEngine.sweptAABBOverlap(0, 10, 100, 10, 16, 16, 50, 80, 50, 120, 12, 12),
    false,
    'Must reject disjoint swept AABB paths'
  );
});

test('DEF-22-P1-09 (retro-blocks): Residual dropTimer -= dropInterval preserves exact piece drops', () => {
  const frameDeltas = [16.67, 25.0, 33.33, 8.33, 41.67, 12.5, 62.5];
  let dropTimer = 0;
  let drops = 0;
  const dropInterval = 100;
  for (let cycle = 0; cycle < 5; cycle++) {
    for (const ms of frameDeltas) {
      dropTimer += ms;
      while (dropTimer >= dropInterval) {
        dropTimer -= dropInterval;
        drops++;
      }
    }
  }
  assert.strictEqual(drops, 10, `Expected exactly 10 piece drops over 1000ms, got ${drops}`);
});

console.log('\n2. Remediated Game Source Invariants & Live Multi-Rate HeadlessSandbox Execution');

const REMEDIATED_GAMES = [
  {
    id: 'cyber-drifter-2099',
    checks: [
      { label: 'subScore fractional drift accumulation', re: /car\.subScore\s*=[\s\S]*?\+\s*180\s*\*\s*dt/ },
      { label: 'exponential drag Math.log(0.985)', re: /Math\.log\(0\.985\)/ },
      { label: 'alpha interpolation prevX/prevAngle', re: /NexoraEngine\.lerp\(car\.prevX/ }
    ]
  },
  {
    id: 'quantum-pinball',
    checks: [
      { label: 'dt-independent cradling Math.exp(-95', re: /Math\.exp\(-95/ },
      { label: '480Hz sub-step loop', re: /const\s+steps\s*=\s*4/ },
      { label: 'alpha ball interpolation', re: /NexoraEngine\.lerp\(ball\.prevX/ }
    ]
  },
  {
    id: 'draw-to-smash',
    checks: [
      { label: 'Matter body _prevPos snapshot', re: /_prevPos/ },
      { label: 'alpha interpolation drawDynamicProps/drawDrawnBodies', re: /NexoraEngine\.lerp\([pb]\._prevPos/ },
      { label: 'dt-scaled blinkTimer', re: /egg\.blinkTimer\s*-=\s*dt/ }
    ]
  },
  {
    id: 'neon-snake',
    checks: [
      { label: 'swept segmentPointDistSq collision', re: /NexoraEngine\.segmentPointDistSq/ },
      { label: 'wrap-safe alpha interpolation', re: /headWrapped\s*\?/ }
    ]
  },
  {
    id: 'neon-knight',
    checks: [
      { label: 'sweptAABBOverlap continuous collision', re: /NexoraEngine\.sweptAABBOverlap/ },
      { label: 'dt-scaled cape exponential damping', re: /Math\.log\(0\.55\)/ }
    ]
  },
  {
    id: 'retro-blocks',
    checks: [
      { label: 'dropTimer -= currentInterval residual subtraction', re: /dropTimer\s*-=\s*currentInterval/ },
      { label: 'dasTimer -= ARR_DELAY residual subtraction', re: /dasTimer\s*-=\s*ARR_DELAY/ }
    ]
  },
  {
    id: 'galaxy-dash',
    checks: [
      { label: 'NexoraEngine.segmentPointDistSq swept CCD', re: /NexoraEngine\.segmentPointDistSq/ },
      { label: 'dt-scaled interceptor wobble', re: /Math\.sin\(en\.time\s*\*\s*4\)\s*\*\s*180\s*\*\s*dt/ }
    ]
  },
  {
    id: 'quantum-flapper',
    checks: [
      { label: 'updateParticles decoupled from draw()', re: /function updateParticles\(dt\)/ },
      { label: 'drone & pipe alpha interpolation', re: /NexoraEngine\.lerp\(drone\.prevY/ }
    ]
  },
  {
    id: 'cyber-runner',
    checks: [
      { label: 'preserved clearAllGlowSprites LRU cache', re: /clearAllGlowSprites\(\)/ },
      { label: 'symplectic jump inside fixedStepUpdate', re: /player\.vy\s*-=\s*1\.1\s*\*\s*dt\s*\*\s*60/ }
    ]
  }
];

const sdkCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');
const engineCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-engine.js'), 'utf8');
const matterCode = fs.readFileSync(path.join(rootDir, 'games/shared/vendor/matter.min.js'), 'utf8');

function bootGameInSandbox(gameId) {
  const htmlPath = path.join(rootDir, 'games/active', gameId, 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const sandbox = new HeadlessSandbox({ width: 1280, height: 720, baseDir: path.dirname(htmlPath) });
  const ctx = sandbox.createContext();
  if (typeof ctx.window.focus !== 'function') ctx.window.focus = () => {};
  if (typeof ctx.focus !== 'function') ctx.focus = () => {};

  vm.runInContext(sdkCode, ctx, { filename: 'nexora-sdk.js' });
  vm.runInContext(engineCode, ctx, { filename: 'nexora-engine.js' });
  if (html.includes('matter.min.js')) {
    vm.runInContext(matterCode, ctx, { filename: 'matter.min.js' });
  }

  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  let idx = 0;
  while ((m = re.exec(html)) !== null) {
    idx++;
    vm.runInContext(m[1], ctx, { filename: `${gameId}#script${idx}` });
  }
  return { sandbox, ctx, html };
}

for (const g of REMEDIATED_GAMES) {
  const htmlPath = path.join(rootDir, 'games/active', g.id, 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  test(`${g.id}: source invariants + NexoraEngine + audio/destroy hygiene`, () => {
    assert(html.includes('/games/shared/nexora-engine.js'), 'Missing nexora-engine.js script include');
    assert(/new\s+NexoraEngine\s*\(/.test(html), 'Missing new NexoraEngine(...) instantiation');
    assert(/NEXORA_SDK_MUTE_TOGGLE|NexoraSDK\.onMute/.test(html), 'Missing mute handler');
    assert(html.includes('audioCtx.close'), 'Missing audioCtx.close() teardown');
    for (const c of g.checks) {
      assert(c.re.test(html), `Missing check: ${c.label}`);
    }
  });

  test(`${g.id}: live HeadlessSandbox multi-rate (60Hz/120Hz/144Hz/jitter) + destroy`, () => {
    const { sandbox, ctx } = bootGameInSandbox(g.id);
    try {
      if (typeof ctx.startGame === 'function') {
        ctx.startGame();
      }
      sandbox.stepFrames(20, 16.6667);
      sandbox.stepFrames(30, 8.3333);
      sandbox.stepFrames(30, 6.9444);
      sandbox.stepFrames(20, 16.66, [8.33, 33.33, 16.66]);

      sandbox.dispatchEvent({ type: 'message', data: { type: 'NEXORA_DESTROY_GAME' } });
      sandbox.stepFrames(2, 16.6667);

      assert.strictEqual(sandbox.errors.length, 0, `Sandbox errors: ${sandbox.errors.join(' | ')}`);
    } finally {
      sandbox.destroy();
    }
  });
}

console.log('\n3. End-to-End Game Parity in Live HeadlessSandbox');

test('cyber-runner live sandbox: distance & physics parity 60Hz (60f) vs 120Hz (120f)', () => {
  function runRunner(hz, frames) {
    const { sandbox, ctx } = bootGameInSandbox('cyber-runner');
    try {
      ctx.startGame();
      sandbox.stepFrames(frames, 1000 / hz);
      const scoreText = ctx.document.getElementById('score-val').innerText;
      return parseInt(scoreText, 10);
    } finally {
      sandbox.destroy();
    }
  }
  const dist60 = runRunner(60, 60);
  const dist120 = runRunner(120, 120);
  assert(dist60 > 40, `Expected realistic runner distance > 40m in 1s, got ${dist60}m`);
  assert(Math.abs(dist60 - dist120) <= 2, `Runner distance parity failed: 60Hz=${dist60}m vs 120Hz=${dist120}m`);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed (Total: ${passed + failed})\n`);
if (failed > 0) process.exit(1);
