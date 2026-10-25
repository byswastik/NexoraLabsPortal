import assert from 'node:assert/strict';
import {
  timingSafeEqual,
  signChallenge,
  verifyChallenge,
  verifyChallengeStatus,
  signChallengePayload,
  verifyChallengePayload,
  verifyChallengePayloadStatus,
  signScore,
  verifyScore,
  EXPIRATION_WINDOW_MS
} from '../portal/utils/cryptoVerify.js';
import { ShareCardModal } from '../portal/components/ShareCardModal.js';
import { safeHighlight } from '../portal/utils/escapeHtml.js';
import { scoreField, fuzzySearch } from '../portal/utils/fuzzySearch.js';
import { analytics } from '../portal/utils/analytics.js';

console.log('=== RUNNING DOMAIN 23 CRYPTOGRAPHIC INTEGRITY & ANTI-TAMPER TESTS ===');

// 1. timingSafeEqual
assert.equal(timingSafeEqual('abcdef', 'abcdef'), true, 'Identical strings must equal true');
assert.equal(timingSafeEqual('abcdef', 'abcdeg'), false, 'Different strings must equal false');
assert.equal(timingSafeEqual('abc', 'abcd'), false, 'Different lengths must equal false');
assert.equal(timingSafeEqual(null, 'abc'), false, 'Null must return false');
assert.equal(timingSafeEqual('abc', 123), false, 'Non-string must return false');
console.log('✔ Test 1: timingSafeEqual constant-time equality checks verified');

// 2. Challenge HMAC signing and verification
const gameId = 'cyber-drifter-2099';
const seed = 'daily-seed-42';
const score = 15000;
const now = Date.now();
const challenger = 'NeoArcade';

const sig = await signChallengePayload(gameId, seed, score, now, challenger, 120000);
assert(typeof sig === 'string' && sig.length === 16, 'Signature must be 16-char hex');

const validPayload = {
  gameId,
  seed,
  score,
  timestamp: now,
  challenger,
  durationMs: 120000,
  signature: sig
};

const isVerified = await verifyChallengePayload(validPayload);
assert.equal(isVerified, true, 'Valid payload must verify successfully');

const statusRes = await verifyChallengePayloadStatus(validPayload);
assert.equal(statusRes.status, 'VERIFIED', 'Valid payload status must be VERIFIED');
console.log('✔ Test 2: Canonical challenge payload HMAC signing and verification verified');

// 3. 30-Day TTL expiration
const expiredTs = now - (EXPIRATION_WINDOW_MS + 60000); // 30 days + 1 min
const expiredSig = await signChallengePayload(gameId, seed, score, expiredTs, challenger, 120000);
const expiredPayload = {
  ...validPayload,
  timestamp: expiredTs,
  signature: expiredSig
};

const expiredVerified = await verifyChallengePayload(expiredPayload);
assert.equal(expiredVerified, false, 'Expired challenge must fail verification');

const expiredStatus = await verifyChallengePayloadStatus(expiredPayload);
assert.equal(expiredStatus.status, 'EXPIRED', 'Expired status must be EXPIRED');
assert.equal(expiredStatus.reason, 'TTL_EXCEEDED');
console.log('✔ Test 3: 30-day temporal TTL validation verified');

// 4. Anti-Tamper payload modification
const tamperedScorePayload = {
  ...validPayload,
  score: 999999999 // Attacker forged 1 billion score
};
assert.equal(await verifyChallengePayload(tamperedScorePayload), false, 'Forged score must fail HMAC check');
const tamperedScoreStatus = await verifyChallengePayloadStatus(tamperedScorePayload);
assert.equal(tamperedScoreStatus.status, 'TAMPERED');

const tamperedSeedPayload = {
  ...validPayload,
  seed: 'hacked-seed'
};
assert.equal(await verifyChallengePayload(tamperedSeedPayload), false, 'Forged seed must fail HMAC check');

const tamperedSigPayload = {
  ...validPayload,
  signature: '0123456789abcdef'
};
assert.equal(await verifyChallengePayload(tamperedSigPayload), false, 'Forged signature must fail HMAC check');
console.log('✔ Test 4: Anti-tamper detection on forged score, seed, and signature verified');

// 5. Local score signature & verification
const localScore = 84500;
const scoreSeal = await signScore(gameId, localScore, now);
assert(typeof scoreSeal === 'string' && scoreSeal.length === 16, 'Score seal must be 16-char hex');

const scoreVerified = await verifyScore(gameId, localScore, now, scoreSeal);
assert.equal(scoreVerified, true, 'Valid local score seal must verify');

const fakeScoreVerified = await verifyScore(gameId, 999999, now, scoreSeal);
assert.equal(fakeScoreVerified, false, 'Tampered local score must fail seal verification');
console.log('✔ Test 5: Local score HMAC seal and anti-tamper verification verified');

// 6. BitPack Token Attestation Seal Keying & Forgery Prevention
const bitPackToken = ShareCardModal.encodeBitPackToken(gameId, score, challenger, seed, 120000, now);
const decodedBitPack = ShareCardModal.decodeBitPackToken(bitPackToken, gameId);
assert(decodedBitPack !== null, 'Valid BitPack token must decode');
assert.equal(decodedBitPack.isVerified, true, 'Valid BitPack token must be verified');
assert.equal(decodedBitPack.status, 'VERIFIED');
assert.equal(decodedBitPack.targetScore, score);

// Craft an attack: alter score in binary without key
const b64 = bitPackToken.replace(/-/g, '+').replace(/_/g, '/');
const rawBin = atob(b64 + '==='.slice((b64.length + 3) % 4));
const bytes = new Uint8Array(32);
for (let i = 0; i < 32; i++) bytes[i] = rawBin.charCodeAt(i);
const view = new DataView(bytes.buffer);
view.setUint32(3, 999999999, false); // Tamper score to 1 Billion!
let tamperedBin = '';
for (let i = 0; i < 32; i++) tamperedBin += String.fromCharCode(bytes[i]);
const forgedToken = btoa(tamperedBin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const decodedForged = ShareCardModal.decodeBitPackToken(forgedToken, gameId);
assert.equal(decodedForged.isVerified, false, 'Forged BitPack token must NOT be verified');
assert.equal(decodedForged.status, 'TAMPERED', 'Forged BitPack token status must be TAMPERED');
console.log('✔ Test 6: Keyed BitPack attestation seal blocks URL forgery verified');

// 7. safeHighlight entity slicing protection
const entityCorruptTest = safeHighlight('Rock & Roll', 'amp');
assert(!entityCorruptTest.includes('&<span'), 'Must not split &amp; entity');
assert.equal(entityCorruptTest, 'Rock &amp; Roll', 'Query "amp" should not match in raw text "Rock & Roll"');

const validHighlight = safeHighlight('Cyber Drifter 2099', 'Drifter');
assert(validHighlight.includes('<span style="color: var(--accent-cyan)'), 'Must highlight matching text');
assert(validHighlight.includes('Drifter</span>'), 'Highlighted text must match');
console.log('✔ Test 7: safeHighlight entity protection and correct markup verified');

// 8. fuzzySearch query clamping (64 chars) and ReDoS resistance
const hugeQuery = 'a'.repeat(5000);
const startT = performance.now();
const resField = scoreField(hugeQuery, 'Some Target String', 1.0, true);
const duration = performance.now() - startT;
assert(duration < 20, `Execution on 5000-char query must be < 20ms (took ${duration.toFixed(2)}ms)`);
assert.equal(resField.matched, false);
console.log(`✔ Test 8: 64-char query clamp & ReDoS resistance verified (${duration.toFixed(2)}ms)`);

// 9. Analytics circular reference guard and array preservation
const circularObj = { a: 1, list: ['tag1', 'tag2'] };
circularObj.self = circularObj;
const sanitized = analytics._sanitizePayload(circularObj);
assert.equal(sanitized.self, '[CIRCULAR]', 'Circular reference must be replaced with [CIRCULAR]');
assert(Array.isArray(sanitized.list), 'Arrays must be preserved as arrays');
assert.equal(sanitized.list[0], 'tag1');
assert.equal(sanitized.list[1], 'tag2');
console.log('✔ Test 9: Analytics circular reference protection and array preservation verified');

console.log('\n🎉 ALL DOMAIN 23 VERIFICATION CHECKS PASSED PERFECTLY!');
