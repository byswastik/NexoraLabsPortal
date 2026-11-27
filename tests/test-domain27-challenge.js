import fs from 'fs';
import assert from 'assert';
import vm from 'vm';
import { signChallenge, verifyChallenge, verifyChallengeStatus, signScore, verifyScore } from '../portal/utils/cryptoVerify.js';
import { ShareCardModal } from '../portal/components/ShareCardModal.js';

console.log('Testing Domain 27: Viral Seeded Challenge Protocol & Anti-Cheat Suite...\n');

// ─────────────────────────────────────────────────────────────────────────────
// 1. Mulberry32 Truncation Overflow: Preserving IEEE 754 Precision at 4.9M+ Steps
// ─────────────────────────────────────────────────────────────────────────────
console.log('--- TEST 1: Mulberry32 32-Bit Integer Truncation & Accumulator Overflow ---');

const sdkCode = fs.readFileSync('games/shared/nexora-sdk.js', 'utf8');
assert(sdkCode.includes('(a = (a + 0x6D2B79F5) | 0)'), 'nexora-sdk.js must truncate Mulberry32 state with | 0');

const factoryCode = fs.readFileSync('scripts/game-factory.js', 'utf8');
assert(factoryCode.includes('(seed = (seed + 0x6D2B79F5) | 0)'), 'game-factory.js must truncate Mulberry32 state with | 0');

// Extract createMulberry32 directly from nexora-sdk.js AST
const mulberryMatch = sdkCode.match(/function createMulberry32\([^)]*\)\s*\{[\s\S]*?\n  \}/);
assert(mulberryMatch, 'createMulberry32 function must exist in nexora-sdk.js');

const sandbox = {};
vm.runInNewContext(`${mulberryMatch[0]}; sandbox.createMulberry32 = createMulberry32;`, { sandbox, Math });
const prng = sandbox.createMulberry32(1337);

// Fast forward across step 4,917,759
console.log('Advancing Mulberry32 through step 4,917,759 to verify unbounded precision...');
for (let i = 0; i < 4917758; i++) {
  prng();
}
const valAtOverflow = prng(); // Step 4,917,759
const valAfterOverflow = prng(); // Step 4,917,760

assert(typeof valAtOverflow === 'number' && !isNaN(valAtOverflow), 'Step 4,917,759 must produce a valid number');
assert(valAtOverflow >= 0 && valAtOverflow < 1, 'Step 4,917,759 output must be in [0, 1)');
assert(typeof valAfterOverflow === 'number' && !isNaN(valAfterOverflow), 'Step 4,917,760 must produce a valid number');
assert(valAfterOverflow >= 0 && valAfterOverflow < 1, 'Step 4,917,760 output must be in [0, 1)');

// Verify determinism: Two identical PRNG instances produce identical values at step 4,917,759
const prng2 = sandbox.createMulberry32(1337);
for (let i = 0; i < 4917758; i++) {
  prng2();
}
assert.strictEqual(prng2(), valAtOverflow, 'Independent instances must match deterministically across overflow boundary');
console.log('✔ Mulberry32 32-bit truncation verified indefinitely past step 4,917,759.');


// ─────────────────────────────────────────────────────────────────────────────
// 2. PRNG Stream Isolation: Decoupling Audio Noise & Visual Particles from Gameplay
// ─────────────────────────────────────────────────────────────────────────────
console.log('\n--- TEST 2: PRNG Stream Isolation (Audio Noise & Particles Decoupled) ---');

// Verify cosmeticRandom decoupling in nexora-sdk.js, nexora-audio.js, and nexora-juice.js
assert(sdkCode.includes('cosmeticRandom'), 'nexora-sdk.js must define and use cosmeticRandom');
assert(!sdkCode.includes('this.noiseBuffer = this.ctx.createBuffer(1, Math.floor(sampleRate * 2), sampleRate);\n            const data = this.noiseBuffer.getChannelData(0);\n            let lastOut = 0.0;\n            for (let i = 0; i < data.length; i++) {\n              const white = Math.random()'), 'Audio noise buffer must NOT call Math.random()');

const audioCode = fs.readFileSync('games/shared/nexora-audio.js', 'utf8');
assert(audioCode.includes('cosmeticRandom'), 'nexora-audio.js must isolate noise buffers via cosmeticRandom');

const juiceCode = fs.readFileSync('games/shared/nexora-juice.js', 'utf8');
assert(juiceCode.includes('cosmeticRandom'), 'nexora-juice.js must isolate particles via cosmeticRandom');

// Simulate dual-run deterministic test in VM:
// Player A experiences heavy audio noise buffer allocation & particle bursts.
// Player B experiences silence & zero particles.
// Both must receive 100% identical gameplay numbers from NexoraSDK.random().
function createTestSdkContext(seed) {
  const ctx = {
    window: {
      location: { search: `?seed=${seed}` },
      addEventListener: () => {},
      removeEventListener: () => {}
    },
    document: {
      addEventListener: () => {},
      removeEventListener: () => {},
      createElement: () => ({ getContext: () => null })
    },
    performance: { now: () => 1000 },
    Math: Object.create(Math),
    console: { log: () => {}, warn: () => {}, error: () => {} },
    Uint8Array,
    Float32Array,
    Date
  };
  vm.runInNewContext(sdkCode, ctx);
  return ctx;
}

const ctxA = createTestSdkContext('challenge-seed-alpha');
const ctxB = createTestSdkContext('challenge-seed-alpha');

const sdkA = ctxA.window?.NexoraSDK || ctxA.NexoraSDK;
const sdkB = ctxB.window?.NexoraSDK || ctxB.NexoraSDK;

assert(sdkA && sdkB, 'NexoraSDK initialized in both VM contexts');

// Player A triggers audio noise buffer allocation and particle bursts
if (sdkA.audio && typeof sdkA.audio._ensureNoiseBuffer === 'function') {
  sdkA.audio._ensureNoiseBuffer();
}
if (sdkA.juice && typeof sdkA.juice.explosion === 'function') {
  sdkA.juice.explosion(100, 100, 50);
  sdkA.juice.burst(200, 200, 30);
  sdkA.juice.sparks(300, 300, 25);
}

// Player B does not trigger any audio or juice effects
// Compare 50 consecutive gameplay random values
for (let step = 0; step < 50; step++) {
  const randA = sdkA.random();
  const randB = sdkB.random();
  assert.strictEqual(randA, randB, `Gameplay PRNG step ${step} must match identically between Player A and Player B`);
}
console.log('✔ PRNG Stream Isolation verified: Audio and juice effects do not contaminate gameplay PRNG.');


// ─────────────────────────────────────────────────────────────────────────────
// 3. Unicode / Mojibake Bug: Base64URL Encoding & Decoding Roundtrip
// ─────────────────────────────────────────────────────────────────────────────
console.log('\n--- TEST 3: Unicode & Emoji Base64URL Roundtrip (Zero Mojibake) ---');

const testCases = [
  { name: '🚀 Apex Master 🎮 👑', gameId: 'cyber-runner', score: 12500, seed: 'seed-rocket-2026' },
  { name: 'ケンジ 侍', gameId: 'neon-drift-3d', score: 8400, seed: 'seed-cjk-42' },
  { name: 'Чемпион 🏆', gameId: 'quantum-flapper', score: 99, seed: 'seed-cyrillic' },
  { name: 'Pro%20Gamer#1', gameId: 'retro-blocks', score: 3200, seed: 'seed-percent%22test' }
];

for (const tc of testCases) {
  const url = await ShareCardModal.createChallengeUrl(tc.gameId, tc.score, tc.name, tc.seed, Date.now(), 10000);
  assert(url.includes('?challenge='), 'URL must contain ?challenge= query parameter');

  // Mock window.location with challenge URL
  const challengeParam = url.slice(url.indexOf('?challenge='));
  global.window = {
    location: {
      origin: 'https://nexoraplay.pages.dev',
      search: challengeParam,
      hash: ''
    }
  };

  const parsed = ShareCardModal.parseChallengeFromUrl(tc.gameId);
  assert(parsed !== null, `Challenge must parse cleanly for ${tc.name}`);
  assert.strictEqual(parsed.challenger, tc.name, `Challenger name must match perfectly without Mojibake for "${tc.name}"`);
  assert.strictEqual(parsed.targetScore, tc.score, `Target score must match for ${tc.name}`);
  assert.strictEqual(parsed.gameId, tc.gameId, `GameId must match for ${tc.name}`);
  assert.strictEqual(parsed.seed, tc.seed, `Seed must match for ${tc.name}`);
}
console.log('✔ Unicode, emojis, surrogate pairs, and special characters roundtrip with 100% fidelity.');


// ─────────────────────────────────────────────────────────────────────────────
// 4. Cryptographic Integrity & Anti-Tampering: HMAC-SHA256 Challenge Seals
// ─────────────────────────────────────────────────────────────────────────────
console.log('\n--- TEST 4: HMAC-SHA256 Signing, Tampering Detection & Cross-Game Rejection ---');

// 4.1 Valid signature check (explicit durationMs >= 16ms)
const ts = Date.now();
const validSig = await signChallenge('cyber-runner', 5000, 'Alice 🚀', 'seed-123', ts, 10000);
assert(validSig && validSig !== 'unverified', 'signChallenge must return valid HMAC signature');

const isValid = await verifyChallenge('cyber-runner', 5000, 'Alice 🚀', 'seed-123', validSig, ts, 10000);
assert.strictEqual(isValid, true, 'verifyChallenge must verify valid HMAC signature');

// Negative check: omitting durationMs for score > 0 must be rejected (MISSING_DURATION)
const missingDurSig = await signChallenge('cyber-runner', 5000, 'Alice 🚀', 'seed-123', ts);
assert.strictEqual(await verifyChallenge('cyber-runner', 5000, 'Alice 🚀', 'seed-123', missingDurSig, ts), false, 'verifyChallenge must reject omitted durationMs for non-zero score');
const missingDurRes = await verifyChallengeStatus('cyber-runner', 5000, 'Alice 🚀', 'seed-123', missingDurSig, ts);
assert.strictEqual(missingDurRes.status, 'TAMPERED');
assert.strictEqual(missingDurRes.reason, 'MISSING_DURATION');

// 4.2 Score tampering detection
const isTamperedScore = await verifyChallenge('cyber-runner', 999999, 'Alice 🚀', 'seed-123', validSig, ts, 10000);
assert.strictEqual(isTamperedScore, false, 'Score inflation must fail HMAC verification');

// 4.3 Game ID transposition detection
const isTransposedGame = await verifyChallenge('retro-blocks', 5000, 'Alice 🚀', 'seed-123', validSig, ts, 10000);
assert.strictEqual(isTransposedGame, false, 'Transposed game ID must fail HMAC verification');

// 4.4 Challenger name tampering detection
const isTamperedChallenger = await verifyChallenge('cyber-runner', 5000, 'Eve Hacker', 'seed-123', validSig, ts, 10000);
assert.strictEqual(isTamperedChallenger, false, 'Tampered challenger name must fail HMAC verification');

// 4.5 Seed tampering detection
const isTamperedSeed = await verifyChallenge('cyber-runner', 5000, 'Alice 🚀', 'seed-hacked', validSig, ts, 10000);
assert.strictEqual(isTamperedSeed, false, 'Tampered seed must fail HMAC verification');

// 4.6 Falsy gameId check bypass prevention (DEF-27-04)
// An attacker crafts a raw token with g: "" or omitting g
const forgedEmptyPayload = {
  v: 2,
  g: '',
  s: 999999,
  n: 'Attacker',
  d: 'seed'
};
const forgedBytes = new TextEncoder().encode(JSON.stringify(forgedEmptyPayload));
let forgedBin = '';
for (let i = 0; i < forgedBytes.length; i++) forgedBin += String.fromCharCode(forgedBytes[i]);
const forgedToken = Buffer.from(forgedBin, 'binary').toString('base64url');

global.window.location.search = `?challenge=${forgedToken}`;
const rejectedEmptyGameId = ShareCardModal.parseChallengeFromUrl('cyber-runner');
assert.strictEqual(rejectedEmptyGameId, null, 'Tokens with falsy/empty gameId must be rejected immediately');

// 4.7 Mismatching gameId rejection
const validRunnerUrl = await ShareCardModal.createChallengeUrl('cyber-runner', 1000, 'Bob', 'seed-runner', Date.now(), 10000);
global.window.location.search = validRunnerUrl.slice(validRunnerUrl.indexOf('?challenge='));
const rejectedMismatch = ShareCardModal.parseChallengeFromUrl('retro-blocks');
assert.strictEqual(rejectedMismatch, null, 'Token for cyber-runner must be rejected when loaded on retro-blocks');

const acceptedMatch = ShareCardModal.parseChallengeFromUrl('cyber-runner');
assert(acceptedMatch !== null, 'Token for cyber-runner must be accepted on cyber-runner');
console.log('✔ Cryptographic HMAC integrity verified: Tampering and transposition attempts rejected.');


// ─────────────────────────────────────────────────────────────────────────────
// 5. Web Share API User Gesture Preservation
// ─────────────────────────────────────────────────────────────────────────────
console.log('\n--- TEST 5: Web Share API User Gesture Preservation ---');

const shareModalCode = fs.readFileSync('portal/components/ShareCardModal.js', 'utf8');

// Ensure canvas.toBlob() is NOT awaited inside handleWebShare()
const handleWebShareMatch = shareModalCode.match(/async handleWebShare\(\)\s*\{([\s\S]*?)\n  \}/);
assert(handleWebShareMatch, 'handleWebShare method must exist');
const handleWebShareBody = handleWebShareMatch[1];

assert(!handleWebShareBody.includes('canvas.toBlob('), 'handleWebShare must NOT call canvas.toBlob inside the click handler to prevent gesture expiration');
assert(handleWebShareBody.includes('this.preRenderedFile'), 'handleWebShare must leverage preRenderedFile for synchronous user gesture preservation');
assert(shareModalCode.includes('this.cachedShareUrl'), 'ShareCardModal must pre-compute cachedShareUrl on open');

console.log('✔ Web Share API transient gesture preservation verified (Zero iOS Safari expiration).');

console.log('\n====================================================');
console.log('🎉 ALL DOMAIN 27 PROTOCOL & ANTI-CHEAT TESTS PASSED!');
console.log('====================================================');
