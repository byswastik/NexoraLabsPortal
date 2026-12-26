import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import {
  timingSafeEqual,
  timingSafeEqualBuffers,
  sha256Bytes,
  bytesToHex,
  hmacSha256SyncHex,
  computeBitPackHmacSync,
  computeBitPackHmacAsync,
  validateScoreInput,
  validateTimestampFreshness,
  sanitizeNickname,
  sanitizeSeed,
  sanitizeGameId,
  computeInputTraceDigest,
  signGameplayTelemetry,
  verifyGameplayPlausibility,
  signChallenge,
  verifyChallenge,
  verifyChallengeStatus,
  signChallengePayload,
  verifyChallengePayload,
  verifyChallengePayloadStatus,
  signScore,
  verifyScore,
  computeChallengeFingerprint,
  hasConsumedChallenge,
  markChallengeConsumed,
  clearConsumedChallengesLedger,
  EXPIRATION_WINDOW_MS,
  CHALLENGE_TTL_MS,
  MAX_FUTURE_CLOCK_SKEW_MS,
  EMPTY_INPUT_TRACE_DIGEST
} from '../portal/utils/cryptoVerify.js';
import {
  encodeBitPackToken,
  decodeBitPackToken,
  verifyBitPackChallengeStatus,
  createBitPackChallengeUrl,
  createChallengeUrl,
  parseChallengeFromUrl,
  hashSeed32,
  BITPACK_VERSION_V5,
  BITPACK_V5_BYTE_LENGTH
} from '../portal/utils/challengeManager.js';
import { ShareCardModal } from '../portal/components/ShareCardModal.js';
import { escapeHtml, escapeAttribute, sanitizeUrl, safeHighlight } from '../portal/utils/escapeHtml.js';
import { scoreField } from '../portal/utils/fuzzySearch.js';
import { analytics } from '../portal/utils/analytics.js';

console.log('=== RUNNING DOMAIN 23 CRYPTOGRAPHIC INTEGRITY, POG & SANITIZATION TESTS ===');

// 1. Constant-time comparisons
assert.equal(timingSafeEqual('abcdef', 'abcdef'), true, 'Identical strings must equal true');
assert.equal(timingSafeEqual('abcdef', 'abcdeg'), false, 'Different strings must equal false');
assert.equal(timingSafeEqual('abc', 'abcd'), false, 'Different lengths must equal false');
assert.equal(timingSafeEqual(null, 'abc'), false, 'Null must return false');
assert.equal(timingSafeEqual('abc', 123), false, 'Non-string must return false');
assert.equal(timingSafeEqualBuffers(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3])), true);
assert.equal(timingSafeEqualBuffers(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4])), false);
console.log('✔ Test 1: Constant-time string and buffer equality verified');

// 2. Cryptographic FIPS 180-4 SHA-256 & RFC 2104 HMAC-SHA256 Parity (vs OpenSSL Node crypto)
const paritySecret = 'nexora-parity-key-2026';
const parityMsg = 'neon-knight|15000|🚀Apex';
const expectedNodeSha = crypto.createHash('sha256').update(parityMsg, 'utf8').digest('hex');
assert.equal(bytesToHex(sha256Bytes(parityMsg)), expectedNodeSha, 'Pure-JS SHA-256 must match OpenSSL byte-for-byte');
const expectedNodeHmac = crypto.createHmac('sha256', paritySecret).update(parityMsg, 'utf8').digest('hex').slice(0, 32);
assert.equal(hmacSha256SyncHex(parityMsg, paritySecret, 32), expectedNodeHmac, 'Pure-JS HMAC-SHA256 must match OpenSSL byte-for-byte');
const bpSample = new Uint8Array([5, 1, 2, 3, 4, 5, 6, 7]);
assert.equal(
  bytesToHex(computeBitPackHmacSync(bpSample, 'nexora-bitpack-v5')),
  bytesToHex(await computeBitPackHmacAsync(bpSample, 'nexora-bitpack-v5')),
  'Sync pure-JS BitPack HMAC must match async WebCrypto HMAC identically'
);
console.log('✔ Test 2: Cryptographic SHA-256 & HMAC-SHA256 parity with OpenSSL/WebCrypto verified');

// 3. Challenge 128-bit HMAC signing, verification & pipe delimiter collision resistance
const gameId = 'cyber-drifter-2099';
const seed = 'daily-seed-42';
const score = 15000;
const now = Date.now();
const challenger = 'NeoArcade';

const sig = await signChallengePayload(gameId, seed, score, now, challenger, 120000);
assert(typeof sig === 'string' && sig.length === 32, 'Signature must be 32-char (128-bit) hex');

const validPayload = {
  gameId,
  seed,
  score,
  timestamp: now,
  challenger,
  durationMs: 120000,
  signature: sig
};

assert.equal(await verifyChallengePayload(validPayload), true, 'Valid payload must verify cleanly');
assert.equal((await verifyChallengePayloadStatus(validPayload)).status, 'VERIFIED');

// Delimiter collision attempt using `|` in seed vs challenger (explicit durationMs >= 16ms)
const colSig = await signChallenge(gameId, 1000, 'Alice|Bob', 'seed', now, 5000);
assert.equal(await verifyChallenge(gameId, 1000, 'Alice|Bob', 'seed', colSig, now, 5000), true, 'Valid delimited challenge with durationMs must verify');
assert.equal(await verifyChallenge(gameId, 1000, 'Alice', 'Bob|seed', colSig, now, 5000), false, 'JSON tuple framing must prevent pipe collision attacks');
// Omitted/null durationMs on score > 0 must be rejected with MISSING_DURATION (P2-01)
const omittedDurStatus = await verifyChallengeStatus(gameId, 1000, 'Alice|Bob', 'seed', colSig, now);
assert.equal(omittedDurStatus.status, 'TAMPERED', 'Omitted durationMs on non-zero score must not verify');
assert.equal(omittedDurStatus.reason, 'MISSING_DURATION');
console.log('✔ Test 3: 128-bit HMAC signing & canonical JSON tuple collision resistance verified');

// 4. Strict Two-Sided Temporal Validation (Zero-timestamp & future-skew bypass closed)
assert.equal(CHALLENGE_TTL_MS, EXPIRATION_WINDOW_MS);
const invalidTimestamps = [0, null, undefined, '', -5000, NaN, Infinity, true, {}, now + MAX_FUTURE_CLOCK_SKEW_MS + 15000];
for (const badTs of invalidTimestamps) {
  const forged = { ...validPayload, timestamp: badTs };
  const res = await verifyChallengePayloadStatus(forged);
  assert.notEqual(res.status, 'VERIFIED', `Challenge with bad timestamp (${String(badTs)}) MUST NOT verify`);
  assert.equal(await signChallenge(gameId, score, challenger, seed, badTs), 'unverified', `signChallenge must reject invalid timestamp (${String(badTs)})`);
}

// Slightly future timestamp within clock skew (+30s) must verify
const skewTs = now + 30000;
const skewSig = await signChallengePayload(gameId, seed, score, skewTs, challenger, 120000);
assert.equal(await verifyChallengePayload({ ...validPayload, timestamp: skewTs, signature: skewSig }), true, 'Clock skew within +60s tolerance must pass');

// Expired challenge beyond 30-day TTL must verify signature authenticity and classify EXPIRED
const expiredTs = now - (EXPIRATION_WINDOW_MS + 60000);
const expiredSig = await signChallengePayload(gameId, seed, score, expiredTs, challenger, 120000);
const expiredPayload = { ...validPayload, timestamp: expiredTs, signature: expiredSig };
assert.equal(await verifyChallengePayload(expiredPayload), false, 'Expired challenge must fail boolean verification');
const expiredStatus = await verifyChallengePayloadStatus(expiredPayload);
assert.equal(expiredStatus.status, 'EXPIRED');
assert.equal(expiredStatus.reason, 'TTL_EXCEEDED');
console.log('✔ Test 4: Zero-timestamp replay, future skew, and 30-day TTL enforcement verified');

// 5. Strict Score Input Sanitization & Plausibility Bounds
const badScores = [-1, -999, NaN, Infinity, -Infinity, 12.75, Number.MAX_SAFE_INTEGER + 1, true, false, '123abc', '', null, {}];
for (const bs of badScores) {
  assert.equal(validateScoreInput(bs).valid, false, `Score ${String(bs)} must be rejected`);
  assert.equal(await signChallenge(gameId, bs, challenger, seed, now), 'unverified', `signChallenge must reject invalid score ${String(bs)}`);
  const res = await verifyChallengePayloadStatus({ ...validPayload, score: bs });
  assert.equal(res.status, 'TAMPERED', `Tampered/invalid score ${String(bs)} must yield TAMPERED`);
}

// Implausible instant score / impossible rate + 0.25s sub-second floor parity
const fastRateSig = await signChallengePayload(gameId, seed, 99999999, now, challenger, 1000);
const fastRateStatus = await verifyChallengePayloadStatus({
  gameId,
  seed,
  score: 99999999,
  timestamp: now,
  challenger,
  durationMs: 1000,
  signature: fastRateSig
});
assert.equal(fastRateStatus.status, 'TAMPERED');
assert.equal(fastRateStatus.reason, 'IMPLAUSIBLE_SCORE_RATE');

// Sub-second 0.25s floor parity across JSON v4 and BitPack v5 (7000 / 0.25s = 28000 > 25000)
const subSecFailSig = await signChallengePayload(gameId, seed, 7000, now, challenger, 100);
const subSecFailStatus = await verifyChallengePayloadStatus({
  gameId,
  seed,
  score: 7000,
  timestamp: now,
  challenger,
  durationMs: 100,
  signature: subSecFailSig
});
assert.equal(subSecFailStatus.status, 'TAMPERED');
assert.equal(subSecFailStatus.reason, 'IMPLAUSIBLE_SCORE_RATE');
const bpSubSecFail = decodeBitPackToken(encodeBitPackToken(gameId, 7000, challenger, seed, 100, now), gameId);
assert.equal(bpSubSecFail.status, 'TAMPERED');
assert.equal(bpSubSecFail.reason, 'IMPLAUSIBLE_SCORE_RATE');

// Omitted telemetry JSON v4 high-score rejection (no MAX_SAFE_INTEGER bypass)
const hugeOmittedSig = await signChallengePayload(gameId, seed, Number.MAX_SAFE_INTEGER, now, challenger);
const hugeOmittedRes = await verifyChallengePayloadStatus({
  gameId,
  seed,
  score: Number.MAX_SAFE_INTEGER,
  timestamp: now,
  challenger,
  signature: hugeOmittedSig
});
assert.equal(hugeOmittedRes.status, 'TAMPERED');
assert.equal(hugeOmittedRes.reason, 'MISSING_DURATION');

// Tampering individual payload fields
assert.equal(await verifyChallengePayload({ ...validPayload, score: 999999 }), false, 'Forged score must fail');
assert.equal(await verifyChallengePayload({ ...validPayload, seed: 'hacked-seed' }), false, 'Forged seed must fail');
assert.equal(await verifyChallengePayload({ ...validPayload, signature: '0'.repeat(32) }), false, 'Forged signature must fail');
console.log('✔ Test 5: Score input validation, rate plausibility & anti-tamper checks verified');

// 6. Local Personal-Best Cryptographic Seal (with & without POG telemetry)
const localScore = 84500;
const scoreSeal = await signScore(gameId, localScore, now);
assert(typeof scoreSeal === 'string' && scoreSeal.length === 32, 'Local score seal must be 32-char hex');
assert.equal(await verifyScore(gameId, localScore, now, scoreSeal), true);
assert.equal(await verifyScore(gameId, 999999, now, scoreSeal), false);
assert.equal(await signScore(gameId, -50, now), null, 'Negative local score must not sign');
assert.equal(await signScore(gameId, localScore, 0), null, 'Zero timestamp local score must not sign');

const pogSeal = await signScore(gameId, localScore, now, { durationMs: 45000, tickCount: 2700, inputDigest: 'a'.repeat(32) });
assert.equal(await verifyScore(gameId, localScore, now, pogSeal, { durationMs: 45000, tickCount: 2700, inputDigest: 'a'.repeat(32) }), true);
assert.equal(await verifyScore(gameId, localScore, now, pogSeal, { durationMs: 45000, tickCount: 2700, inputDigest: 'b'.repeat(32) }), false);
console.log('✔ Test 6: Local score seals & POG telemetry binding verified');

// 7. Proof-of-Gameplay Input Trace Digest, Plausibility & Real NexoraSDK VM Parity
assert.equal(computeInputTraceDigest([]), EMPTY_INPUT_TRACE_DIGEST);
const eventsA = [
  { tick: 12, action: 'ptr', dtMs: 200, x: 120.5, y: 310.25 },
  { tick: 45, action: 'k:Space', dtMs: 550, x: 0, y: 0 },
  { tick: 90, action: 'gp0', dtMs: 750, x: 0.75, y: -0.5 }
];
const eventsB = [
  { tick: 12, action: 'ptr', dtMs: 200, x: 121.5, y: 310.25 },
  { tick: 45, action: 'k:Space', dtMs: 550, x: 0, y: 0 },
  { tick: 90, action: 'gp0', dtMs: 750, x: 0.75, y: -0.5 }
];
const digestA1 = computeInputTraceDigest(eventsA);
const digestA2 = computeInputTraceDigest(eventsA);
const digestB = computeInputTraceDigest(eventsB);
assert.equal(digestA1.length, 32);
assert.equal(digestA1, digestA2, 'Input digest must be deterministic');
assert.notEqual(digestA1, digestB, 'Single-pixel change must alter input digest');

const pogTelemetry = {
  gameId: 'neon-knight',
  seed: 'seed-pog-1',
  score: 4200,
  durationMs: 18500,
  tickCount: 1110,
  inputDigest: digestA1,
  timestamp: now
};
const pogSig = await signGameplayTelemetry(pogTelemetry);
assert.notEqual(pogSig, 'unverified');
assert.equal((await verifyGameplayPlausibility({ ...pogTelemetry, signature: pogSig, inputEvents: eventsA })).plausible, true);

// Reject zero duration, zero ticks, empty trace digest, mismatched events, excessive ticks, bad sig
assert.equal((await verifyGameplayPlausibility({ ...pogTelemetry, durationMs: 0, signature: pogSig })).reason, 'ZERO_DURATION_FOR_SCORE');
assert.equal((await verifyGameplayPlausibility({ ...pogTelemetry, tickCount: 0, signature: pogSig })).reason, 'ZERO_TICKS_FOR_SCORE');
assert.equal((await verifyGameplayPlausibility({ ...pogTelemetry, inputDigest: EMPTY_INPUT_TRACE_DIGEST, signature: pogSig })).reason, 'MISSING_INPUT_TRACE_DIGEST');
assert.equal((await verifyGameplayPlausibility({ ...pogTelemetry, inputEvents: eventsB, signature: pogSig })).reason, 'INPUT_TRACE_MISMATCH');
assert.equal((await verifyGameplayPlausibility({ ...pogTelemetry, tickCount: 500000, signature: pogSig })).reason, 'IMPLAUSIBLE_TICK_DENSITY');
assert.equal((await verifyGameplayPlausibility({ ...pogTelemetry, signature: 'f'.repeat(32) })).reason, 'SIGNATURE_MISMATCH');

// Forged expired telemetry must return TAMPERED / SIGNATURE_MISMATCH before EXPIRED (P2-01)
const expiredPogTs = now - (EXPIRATION_WINDOW_MS + 60000);
const expiredPogBase = { ...pogTelemetry, timestamp: expiredPogTs };
const forgedExpiredRes = await verifyGameplayPlausibility({ ...expiredPogBase, signature: 'f'.repeat(32) });
assert.equal(forgedExpiredRes.status, 'TAMPERED', 'Forged expired POG payload must classify as TAMPERED, not EXPIRED');
assert.equal(forgedExpiredRes.reason, 'SIGNATURE_MISMATCH');
const authExpiredSig = await signGameplayTelemetry(expiredPogBase);
const authExpiredRes = await verifyGameplayPlausibility({ ...expiredPogBase, signature: authExpiredSig });
assert.equal(authExpiredRes.status, 'EXPIRED', 'Authentic expired POG payload must classify as EXPIRED');
assert.equal(authExpiredRes.reason, 'TTL_EXCEEDED');

// Paired-vs-unpaired surrogate + BiDi safety in computeInputTraceDigest
const rawTraceWithControls = [{ tick: 1, action: 'act\u202E\ud800', dtMs: 50, x: 1, y: 2 }];
const cleanTraceRef = [{ tick: 1, action: 'act', dtMs: 50, x: 1, y: 2 }];
assert.equal(computeInputTraceDigest(rawTraceWithControls), computeInputTraceDigest(cleanTraceRef), 'computeInputTraceDigest must strip BiDi & unpaired surrogates deterministically');

// Verify real NexoraSDK VM instance produces compatible telemetry digest & tick tracking
const sdkSource = fs.readFileSync('games/shared/nexora-sdk.js', 'utf8');
let fakeTime = 1000;
let rafCb = null;
const vmListeners = {};
const sdkVmContext = {
  window: {
    location: { search: '?seed=pog-vm-seed', pathname: '/games/active/neon-knight/index.html', origin: 'https://nexoraplay.pages.dev' },
    addEventListener: (type, fn) => { (vmListeners[type] ||= []).push(fn); },
    removeEventListener: () => {},
    requestAnimationFrame: (cb) => { rafCb = cb; return 1; },
    cancelAnimationFrame: () => {},
    parent: null
  },
  document: {
    hidden: false,
    addEventListener: () => {},
    removeEventListener: () => {},
    createElement: () => ({ getContext: () => null })
  },
  performance: { now: () => fakeTime },
  Math: Object.create(Math),
  console: { log: () => {}, warn: () => {}, error: () => {} },
  Uint8Array, Float32Array, Date, JSON, Array, Object, String, Number, Boolean, Set, Map, isNaN, isFinite, parseInt, parseFloat
};
vm.runInNewContext(sdkSource, sdkVmContext);
const sdkInstance = sdkVmContext.window.NexoraSDK;
assert(sdkInstance && typeof sdkInstance.getGameplayTelemetry === 'function', 'NexoraSDK must expose getGameplayTelemetry');
sdkInstance.recordInputEvent('ptr', 42, 84);
sdkInstance.window = sdkVmContext.window;
sdkVmContext.window.requestAnimationFrame(() => {});
fakeTime += 250;
if (rafCb) rafCb(fakeTime);
sdkInstance.recordInputEvent('k:ArrowUp', 0, 0);
fakeTime += 500;
const sdkTel = sdkInstance.getGameplayTelemetry();
assert(sdkTel.durationMs >= 700, `SDK durationMs must advance (${sdkTel.durationMs})`);
assert.equal(sdkTel.tickCount, 1, 'SDK RAF hook must count active frames');
assert.equal(sdkTel.inputDigest, computeInputTraceDigest(sdkInstance._pogInputTrace), 'NexoraSDK digest must match cryptoVerify.computeInputTraceDigest identically');
console.log('✔ Test 7: Proof-of-Gameplay digest, plausibility & NexoraSDK VM telemetry parity verified');

// 8. BitPack-56 v5 Keyed Token Security, Mojibake-Free UTF-8, Dynamic Slugs & Legacy v3/v4 Rejection
const bitPackToken = encodeBitPackToken(gameId, score, challenger, seed, 120000, now, digestA1);
const decodedBitPack = decodeBitPackToken(bitPackToken, gameId);
assert(decodedBitPack !== null && decodedBitPack.version === BITPACK_VERSION_V5);
assert.equal(decodedBitPack.isVerified, true);
assert.equal(decodedBitPack.status, 'VERIFIED');
assert.equal(decodedBitPack.targetScore, score);
assert.equal(decodedBitPack.seed, `seed-${hashSeed32(seed).toString(16).padStart(8, '0')}`, 'BitPack V5 must preserve full 32-bit seed hash');
assert.equal((await verifyBitPackChallengeStatus(bitPackToken, gameId)).status, 'VERIFIED');

// P0-04: Distinct long seeds sharing prefix must decode to distinct exact 32-bit PRNG states matching NexoraSDK
const bpSeedA = encodeBitPackToken('neon-knight', 5000, 'Ace', 'neon-knight-m3xyz9', 30000, now);
const bpSeedB = encodeBitPackToken('neon-knight', 5000, 'Ace', 'neon-knight-abc123', 30000, now);
const bpDecA = decodeBitPackToken(bpSeedA, 'neon-knight');
const bpDecB = decodeBitPackToken(bpSeedB, 'neon-knight');
assert.match(bpDecA.seed, /^seed-[0-9a-f]{8}$/);
assert.match(bpDecB.seed, /^seed-[0-9a-f]{8}$/);
assert.notEqual(bpDecA.seed, bpDecB.seed, 'Seeds sharing neon-knight- prefix MUST NOT collide in BitPack V5');

// End-to-end NexoraSDK VM Mulberry32 parity between raw seed vs decoded BitPack seed and empty-seed parity
const bootSdkSeed = (searchStr) => {
  const vmCtx = {
    window: {
      location: { search: searchStr, pathname: '/games/active/neon-knight/index.html', origin: 'https://nexoraplay.pages.dev' },
      addEventListener: () => {},
      removeEventListener: () => {},
      requestAnimationFrame: () => 1,
      cancelAnimationFrame: () => {},
      parent: null
    },
    document: { hidden: false, addEventListener: () => {}, removeEventListener: () => {}, createElement: () => ({ getContext: () => null }) },
    performance: { now: () => 1000 },
    Math: Object.create(Math),
    console: { log: () => {}, warn: () => {}, error: () => {} },
    Uint8Array, Float32Array, Date, JSON, Array, Object, String, Number, Boolean, Set, Map, isNaN, isFinite, parseInt, parseFloat
  };
  vm.runInNewContext(sdkSource, vmCtx);
  return vmCtx.window.NexoraSDK;
};
const sdkOrig = bootSdkSeed('?seed=neon-knight-m3xyz9');
const sdkBp = bootSdkSeed(`?seed=${bpDecA.seed}`);
for (let step = 0; step < 10; step++) {
  assert.equal(sdkBp.random(), sdkOrig.random(), `Mulberry32 step ${step} must match identically after BitPack V5 roundtrip`);
}
const sdkEmpty = bootSdkSeed('?seed=');
const sdkEmptyHash = bootSdkSeed(`?seed=seed-${hashSeed32('').toString(16).padStart(8, '0')}`);
for (let step = 0; step < 5; step++) {
  assert.equal(sdkEmptyHash.random(), sdkEmpty.random(), `Empty-seed hashSeed32 step ${step} must match NexoraSDK default seed`);
}

// A name travels whole, in any script, and is covered by the tag
for (const name of ['StarGamer_412', 'さくらとゲームの日々です', 'لاعب النجوم الكبير', 'Zoë 🎮 Müller-Lüden']) {
  const token = encodeBitPackToken(gameId, score, name, seed, 120000, now);
  const back = decodeBitPackToken(token, gameId);
  assert.equal(back.status, 'VERIFIED', `${name}: ${back.reason}`);
  assert(back.challenger.length > 0 && name.startsWith(back.challenger), `${name} came back as ${back.challenger}`);
  if (new TextEncoder().encode(name).length <= 40) assert.equal(back.challenger, name);
  assert.equal((await verifyBitPackChallengeStatus(token, gameId)).status, 'VERIFIED');
  const raw = Uint8Array.from(atob(token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4)), (c) => c.charCodeAt(0));
  raw[31] ^= 1;
  const forged = btoa(String.fromCharCode(...raw)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  assert.equal(decodeBitPackToken(forged, gameId).isVerified, false, 'a changed name must break the seal');
}

// Tamper score bytes inside BitPack-56 token without re-MACing
const bpB64 = bitPackToken.replace(/-/g, '+').replace(/_/g, '/');
const bpBin = atob(bpB64 + '==='.slice((bpB64.length + 3) % 4));
const bpBytes = new Uint8Array(BITPACK_V5_BYTE_LENGTH);
for (let i = 0; i < BITPACK_V5_BYTE_LENGTH; i++) bpBytes[i] = bpBin.charCodeAt(i);
new DataView(bpBytes.buffer).setUint32(5, 999999999, false);
let tamperedBpBin = '';
for (let i = 0; i < BITPACK_V5_BYTE_LENGTH; i++) tamperedBpBin += String.fromCharCode(bpBytes[i]);
const forgedV5 = btoa(tamperedBpBin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decodedForgedV5 = decodeBitPackToken(forgedV5, gameId);
assert.equal(decodedForgedV5.isVerified, false);
assert.equal(decodedForgedV5.status, 'TAMPERED');
assert.equal((await verifyBitPackChallengeStatus(forgedV5, gameId)).status, 'TAMPERED');

// Legacy unkeyed 32-byte v3 and v4 tokens MUST be rejected unconditionally
for (const legacyVer of [0x03, 0x04]) {
  const legacyBuf = new Uint8Array(32);
  legacyBuf[0] = legacyVer;
  let legBin = '';
  for (let i = 0; i < 32; i++) legBin += String.fromCharCode(legacyBuf[i]);
  const legacyToken = btoa(legBin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const legDecoded = decodeBitPackToken(legacyToken);
  assert.equal(legDecoded.isVerified, false, `Legacy v${legacyVer} BitPack must be unverified`);
  assert.equal(legDecoded.status, 'TAMPERED');
  assert.equal(legDecoded.reason, 'LEGACY_UNKEYED_BITPACK_REJECTED');
}

// 51st custom game slug beyond static 50-entry table must NOT fall back to index 0
const customSlug = 'domain23-custom-arcade-51';
const customToken = encodeBitPackToken(customSlug, 1200, 'Ace', 's51', 15000, now);
const decodedCustom = decodeBitPackToken(customToken);
assert.equal(decodedCustom.gameId, customSlug, 'Custom slug must resolve identically without index-0 collision');
assert.equal(decodedCustom.isVerified, true);

// P3-01: Bounded FIFO cap on custom slugs in SLUG_BY_HASH_32 (preserves catalog slugs & recent custom slugs)
for (let k = 0; k < 140; k++) {
  encodeBitPackToken(`custom-fifo-test-${k}`, 100, 'Ace', `s${k}`, 10000, now);
}
const evictedTok = encodeBitPackToken('custom-fifo-evict-probe', 100, 'Ace', 'sp', 10000, now);
for (let k = 140; k < 275; k++) {
  encodeBitPackToken(`custom-fifo-test-${k}`, 100, 'Ace', `s${k}`, 10000, now);
}
assert.equal(decodeBitPackToken(evictedTok), null, 'Old non-catalog custom slug must be evicted beyond MAX_CUSTOM_SLUGS');
const catalogTokAfterFlood = encodeBitPackToken('cyber-rogue', 500, 'Ace', 'cat1', 10000, now);
assert.equal(decodeBitPackToken(catalogTokAfterFlood)?.gameId, 'cyber-rogue', 'Catalog slugs must never be evicted by custom slug flood');

// Multi-byte emoji & CJK boundary safety (ZERO U+FFFD replacement characters)
for (const uniName of ['🚀🔥👾🎮⚡', 'ケンジ侍👑']) {
  const uTok = encodeBitPackToken(gameId, 5000, uniName, 'suni', 20000, now);
  const uDec = decodeBitPackToken(uTok, gameId);
  assert.equal(uDec.isVerified, true);
  assert(!uDec.challenger.includes('\uFFFD'), `BitPack UTF-8 boundary must never inject U+FFFD for ${uniName}`);
}

// Unverified scores in ShareCardModal must NOT mint signed challenge tokens
const mkElem = () => ({
  className: '',
  id: '',
  innerHTML: '',
  style: {},
  disabled: false,
  setAttribute: () => {},
  querySelector: () => ({ addEventListener: () => {}, disabled: false, textContent: '' }),
  classList: { add: () => {}, remove: () => {} },
  appendChild: () => {},
  addEventListener: () => {}
});
const prevDoc = global.document;
global.document = {
  createElement: mkElem,
  getElementById: () => null,
  body: { appendChild: () => {} }
};
const unverifiedModal = new ShareCardModal();
global.document = prevDoc;
unverifiedModal.gameId = gameId;
unverifiedModal.score = 999999;
unverifiedModal.seed = seed;
unverifiedModal.isVerifiedScore = false;
assert(!unverifiedModal.getSyncChallengeFallbackUrl().includes('?c='), 'Unverified modal must not mint BitPack challenge URL');
assert(!(await unverifiedModal.getChallengeShareUrl()).includes('?challenge='), 'Unverified modal must not mint JSON challenge URL');
console.log('✔ Test 8: BitPack-56 v5 keyed MAC, legacy v3/v4 rejection, dynamic slugs & code-point UTF-8 verified');

// 9. Strict Input Sanitization & XSS Defense
const xssName = sanitizeNickname('<script>alert(1)</script>Ace<img src=x onerror=alert(2)>\u202E\x07\ud800');
assert(!xssName.includes('<') && !xssName.includes('script') && !xssName.includes('onerror') && !xssName.includes('\u202E') && !xssName.includes('\uFFFD'));
assert(xssName.includes('Ace'), 'Valid text around stripped XSS tags should remain intact');

const validUrl = 'https://nexoraplay.pages.dev/game/neon-knight?seed=abc=1';
assert.equal(escapeHtml(validUrl), validUrl, 'escapeHtml must preserve / and = so URLs remain intact');
assert(escapeHtml('<img onerror="alert(1)">').startsWith('&lt;img'), 'escapeHtml must encode angle brackets');
assert(escapeAttribute('" onload="x').includes('&quot;'), 'escapeAttribute must escape double quotes');
assert.equal(sanitizeUrl('javascript:alert(1)'), '#');
assert.equal(sanitizeUrl('  data:text/html,<script>alert(1)</script>'), '#');
assert.equal(sanitizeUrl('/game/neon-knight'), '/game/neon-knight');
assert.equal(sanitizeSeed('<script>foo</script>seed_1\u202E'), 'seed_1');
assert.equal(sanitizeGameId('../etc/passwd'), '');
assert.equal(sanitizeGameId('Neon-Knight_2099'), 'neon-knight_2099');

// Unicode challenge URL roundtrip with createChallengeUrl / parseChallengeFromUrl
const richUrl = await createChallengeUrl(gameId, 7777, 'Чемпион 🏆', 'seed%20test#1', now, 30000);
assert(richUrl.includes('?challenge='));
global.window = { location: { origin: 'https://nexoraplay.pages.dev', search: richUrl.slice(richUrl.indexOf('?challenge=')), hash: '' } };
const parsedRich = parseChallengeFromUrl(gameId);
assert.equal(parsedRich.challenger, 'Чемпион 🏆');
assert.equal(parsedRich.seed, 'seed%20test#1');

// P2-01: End-to-end createChallengeUrl -> parseChallengeFromUrl -> verifyChallengeStatus roundtrip with "" & 32-char nicknames
for (const edgeNick of ['', 'SuperLongChallengerName_1234567890_End']) {
  const edgeUrl = await createChallengeUrl(gameId, 7777, edgeNick, 'edge-seed-99', now, 30000);
  global.window = { location: { origin: 'https://nexoraplay.pages.dev', search: edgeUrl.slice(edgeUrl.indexOf('?challenge=')), hash: '' } };
  const parsedEdge = parseChallengeFromUrl(gameId);
  assert(parsedEdge !== null, 'Parsed edge nickname URL must not be null');
  const verifiedEdge = await verifyChallengeStatus(
    parsedEdge.gameId,
    parsedEdge.targetScore,
    parsedEdge.challenger,
    parsedEdge.seed,
    parsedEdge.signature,
    parsedEdge.timestamp,
    parsedEdge.durationMs,
    { inputDigest: parsedEdge.inputDigest, tickCount: parsedEdge.tickCount, nonce: parsedEdge.nonce }
  );
  assert.equal(verifiedEdge.status, 'VERIFIED', `Edge nickname "${edgeNick}" must roundtrip & verify cleanly`);
}

// safeHighlight entity slicing protection
const entityCorruptTest = safeHighlight('Rock & Roll', 'amp');
assert(!entityCorruptTest.includes('&<mark') && !entityCorruptTest.includes('&<span'), 'Must not split &amp; entity');
assert.equal(entityCorruptTest, 'Rock &amp; Roll');
const validHighlight = safeHighlight('Cyber Drifter 2099', 'Drifter');
assert(validHighlight.includes('<mark class="search-highlight">Drifter</mark>'));
console.log('✔ Test 9: Input sanitization, XSS escapeHtml/sanitizeUrl & safeHighlight verified');

// 10. Replay Nonce Deduplication Ledger
clearConsumedChallengesLedger();
const fp = computeChallengeFingerprint(parsedRich);
assert(typeof fp === 'string' && fp.length === 32);
assert.equal(hasConsumedChallenge(fp), false);
markChallengeConsumed(fp, { gameId, score: 7777 });
assert.equal(hasConsumedChallenge(fp), true, 'Consumed challenge fingerprint must persist in replay ledger');
clearConsumedChallengesLedger();
assert.equal(hasConsumedChallenge(fp), false);
console.log('✔ Test 10: Replay nonce deduplication ledger verified');

// 11. fuzzySearch ReDoS Resistance & Analytics Circular Guard
const hugeQuery = 'a'.repeat(5000);
const startT = performance.now();
const resField = scoreField(hugeQuery, 'Some Target String', 1.0, true);
const duration = performance.now() - startT;
assert(duration < 25, `Execution on 5000-char query must be < 25ms (took ${duration.toFixed(2)}ms)`);
assert.equal(resField.matched, false);

// Verify 64-char query clamp explicitly (prefix matches while >64-char tail is truncated)
const clampedTarget = 'neon' + 'x'.repeat(60);
const clampedRes = scoreField(clampedTarget + 'extra_tail', clampedTarget, 1.0, true);
assert.equal(clampedRes.matched, true, 'scoreField must clamp query to 64 chars so exact 64-char prefix still matches');

const circularObj = { a: 1, list: ['tag1', 'tag2'] };
circularObj.self = circularObj;
const sanitized = analytics._sanitizePayload(circularObj);
assert.equal(sanitized.self, '[CIRCULAR]');
assert(Array.isArray(sanitized.list));
assert.equal(sanitized.list[0], 'tag1');
assert.equal(sanitized.list[1], 'tag2');
console.log(`✔ Test 11: fuzzySearch ReDoS clamp (${duration.toFixed(2)}ms) & analytics circular guard verified`);

// 12. Mock-IDB Concurrency & 500ms Timeout Split-Brain Regression Tests for getOrCreateDeviceCryptoKey() (P1-07)
{
  class FakeCryptoKey { constructor(id) { this.id = id; } }
  const runIdbCase = async (caseName, { delayPutMs }) => {
    let openCount = 0;
    let generateCount = 0;
    let putCount = 0;
    let closeCount = 0;
    let abortCount = 0;
    let versionChangeBound = false;
    let storedKey = null;

    const prevWin = global.window;
    const prevCryptoKey = global.CryptoKey;
    const prevLS = global.localStorage;
    const lsMem = {};
    global.CryptoKey = FakeCryptoKey;
    global.localStorage = {
      getItem: (k) => (k in lsMem ? lsMem[k] : null),
      setItem: (k, v) => { lsMem[k] = String(v); },
      removeItem: (k) => { delete lsMem[k]; }
    };
    global.window = {
      crypto: {
        getRandomValues: (arr) => crypto.randomFillSync(arr),
        subtle: {
          generateKey: async () => {
            generateCount++;
            return new FakeCryptoKey(`key-${generateCount}`);
          },
          importKey: async (_fmt, raw) => new FakeCryptoKey(`hmac-${Buffer.from(raw).toString('hex').slice(0, 8)}`),
          sign: async (_alg, key, msg) => {
            const mac = crypto.createHmac('sha256', key.id).update(Buffer.from(msg)).digest();
            return mac.buffer.slice(mac.byteOffset, mac.byteOffset + mac.byteLength);
          }
        }
      },
      indexedDB: {
        open: () => {
          openCount++;
          const req = { onupgradeneeded: null, onsuccess: null, onerror: null };
          setTimeout(() => {
            const dbObj = {
              objectStoreNames: { contains: () => true },
              close: () => { closeCount++; },
              set onversionchange(fn) { if (typeof fn === 'function') versionChangeBound = true; },
              transaction: (_store, mode) => {
                if (mode === 'readonly') {
                  return {
                    objectStore: () => ({
                      get: () => {
                        const greq = { result: undefined, onsuccess: null, onerror: null };
                        setTimeout(() => {
                          greq.result = storedKey;
                          if (greq.onsuccess) greq.onsuccess();
                        }, 10);
                        return greq;
                      }
                    })
                  };
                }
                const tx = {
                  oncomplete: null,
                  onerror: null,
                  abort: () => { abortCount++; },
                  objectStore: () => ({
                    put: (val) => {
                      putCount++;
                      setTimeout(() => {
                        if (delayPutMs <= 500) storedKey = val;
                        if (tx.oncomplete) tx.oncomplete();
                      }, delayPutMs);
                    }
                  })
                };
                return tx;
              }
            };
            if (req.onsuccess) req.onsuccess({ target: { result: dbObj } });
          }, 10);
          return req;
        }
      }
    };

    try {
      const mod = await import(`../portal/utils/cryptoVerify.js?idbTest=${caseName}`);
      if (caseName === 'concurrent') {
        const [k1, k2] = await Promise.all([
          mod.getOrCreateDeviceCryptoKey(),
          mod.getOrCreateDeviceCryptoKey()
        ]);
        assert(k1 instanceof FakeCryptoKey && k1 === k2, 'Concurrent getOrCreateDeviceCryptoKey must resolve same CryptoKey');
        assert.equal(openCount, 1, 'Concurrent calls must share one IDB open');
        assert.equal(generateCount, 1, 'Concurrent calls must generate exactly one CryptoKey');
        assert.equal(putCount, 1, 'Concurrent calls must perform one IDB put');
        assert.equal(versionChangeBound, true, 'IDB onversionchange handler must be attached');
        assert(closeCount >= 1, 'IDB connection must be closed cleanly');
      } else {
        const tsSeal = Date.now();
        const seal = await mod.signScore('neon-knight', 12345, tsSeal);
        assert(typeof seal === 'string' && seal.length === 32, 'Timed-out signScore must fall back cleanly to device salt');
        assert(abortCount >= 1, 'Timed-out IDB put transaction must be aborted');
        // Wait past late oncomplete (580ms) to ensure cachedDeviceCryptoKey was NOT poisoned
        await new Promise((r) => setTimeout(r, 120));
        assert.equal(await mod.verifyScore('neon-knight', 12345, tsSeal, seal), true, 'Late IDB completion must NOT split-brain verifyScore');
      }
    } finally {
      global.window = prevWin;
      global.CryptoKey = prevCryptoKey;
      global.localStorage = prevLS;
    }
  };

  await runIdbCase('concurrent', { delayPutMs: 25 });
  await runIdbCase('timeout', { delayPutMs: 560 });
  console.log('✔ Test 12: getOrCreateDeviceCryptoKey() concurrency, IDB close/versionchange & 500ms timeout split-brain verified');
}

console.log('\n🎉 ALL DOMAIN 23 CRYPTOGRAPHIC, POG & SANITIZATION CHECKS PASSED!');
