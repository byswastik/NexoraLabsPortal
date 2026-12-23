/**
 * NexoraPlay Edge D1 Scores, Run Tokens, Cache, Turnstile, Privacy & Security Verification Suite
 *
 * Executes real SQLite (`node:sqlite` + migrations 0001..0004 + DOWN rollback check) against:
 *  - `functions/api/scores.js`
 *  - `functions/api/leaderboard.js`
 *  - `functions/api/run/start.js`
 *  - `functions/api/privacy/delete.js`
 *  - `functions/api/cart/[[id]].js` & `functions/api/cart/report.js`
 *  - `shared/catalog-limits.json` & `shared/edge-security.js`
 *  - `wrangler.toml`, `public/_headers`, `public/_redirects`, `public/404.html`
 *  - `portal/components/Leaderboard.js`
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

import catalogLimits from '../shared/catalog-limits.json' with { type: 'json' };
import {
  hmacSha256Base64Url,
  bytesToBase64Url,
  getClientIp
} from '../shared/edge-security.js';
import {
  onRequestPost as scoresPost,
  onRequestOptions as scoresOptions,
  pruneExpiredScoreData,
  sanitizePlayerName,
  __resetFallbackForTests
} from '../functions/api/scores.js';
import {
  onRequestGet as leaderboardGet,
  onRequestOptions as leaderboardOptions,
  LEADERBOARD_CACHE_CONTROL
} from '../functions/api/leaderboard.js';
import {
  onRequestPost as runStartPost,
  onRequestOptions as runStartOptions
} from '../functions/api/run/start.js';
import {
  onRequestPost as privacyDeletePost,
  onRequestGet as privacyDeleteGet,
  onRequestOptions as privacyDeleteOptions
} from '../functions/api/privacy/delete.js';
import {
  onRequestPost as cartPost,
  validateEdgeCartridgeHtml
} from '../functions/api/cart/[[id]].js';
import {
  onRequestPost as cartReportPost
} from '../functions/api/cart/report.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PROD_ORIGIN = 'https://nexoraplay.pages.dev';
const PROD_RUN_SECRET = 'super-secret-prod-hmac-key-2026';
const PROD_RATE_SALT = 'prod-test-salt-xyz-2026';

function createEdgeCacheMock() {
  const store = new Map();
  let hits = 0;
  let misses = 0;
  let deletes = 0;

  return {
    store,
    get stats() {
      return { hits, misses, deletes, size: store.size };
    },
    async match(req) {
      const key = typeof req === 'string' ? req : req.url;
      const entry = store.get(key);
      if (!entry) {
        misses++;
        return undefined;
      }
      hits++;
      return new Response(entry.body.slice(0), {
        status: entry.status,
        headers: new Headers(entry.headers)
      });
    },
    async put(req, res) {
      const key = typeof req === 'string' ? req : req.url;
      const buf = new Uint8Array(await res.arrayBuffer());
      store.set(key, {
        status: res.status,
        headers: Array.from(res.headers.entries()),
        body: buf
      });
    },
    async delete(req) {
      const key = typeof req === 'string' ? req : req.url;
      deletes++;
      return store.delete(key);
    }
  };
}

/**
 * Real SQLite-backed D1 adapter executing actual migration SQL files (0001..0004).
 */
function createSqliteD1Adapter() {
  const sqlite = new DatabaseSync(':memory:');
  const migrationFiles = [
    'migrations/0001_cartridges_and_scores.sql',
    'migrations/0002_scores_indexes_and_integrity.sql',
    'migrations/0003_best_scores_and_moderation.sql',
    'migrations/0004_review_queue_and_indexes.sql',
    'migrations/0005_games_and_creators.sql'
  ];
  for (const rel of migrationFiles) {
    sqlite.exec(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
  }

  const executedQueries = [];

  function makeBoundStmt(sql, params) {
    const normalized = sql.replace(/\s+/g, ' ').trim();
    return {
      _sql: normalized,
      _params: params,
      async first() {
        executedQueries.push({ sql: normalized, params });
        const row = sqlite.prepare(normalized).get(...params);
        return row === undefined ? null : { ...row };
      },
      async all() {
        executedQueries.push({ sql: normalized, params });
        const results = sqlite.prepare(normalized).all(...params).map(r => ({ ...r }));
        return { success: true, results };
      },
      async run() {
        executedQueries.push({ sql: normalized, params });
        const info = sqlite.prepare(normalized).run(...params);
        return {
          success: true,
          meta: {
            changes: Number(info.changes || 0),
            last_row_id: Number(info.lastInsertRowid || 0)
          }
        };
      }
    };
  }

  return {
    sqlite,
    executedQueries,
    prepare(sql) {
      return {
        bind(...params) {
          return makeBoundStmt(sql, params);
        }
      };
    },
    async batch(stmts) {
      const out = [];
      sqlite.exec('BEGIN');
      try {
        for (const s of stmts) {
          out.push(await s.run());
        }
        sqlite.exec('COMMIT');
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
      return out;
    }
  };
}

async function createAgedRunToken(secret, { gameId, deviceId, ageMs = 30000, jti = null } = {}) {
  const issuedAt = Date.now() - ageMs;
  const tokJti = jti || `jti_${bytesToBase64Url(crypto.getRandomValues(new Uint8Array(12)))}`;
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({
    jti: tokJti,
    gameId,
    deviceId,
    issuedAt,
    startedAt: issuedAt,
    expiresAt: issuedAt + 86400000
  })));
  const sig = await hmacSha256Base64Url(secret, payloadB64);
  return { token: `${payloadB64}.${sig}`, jti: tokJti, issuedAt };
}

function makePostRequest(url, bodyObj, headers = {}) {
  return new Request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: PROD_ORIGIN,
      'CF-Connecting-IP': '198.51.100.20',
      ...headers
    },
    body: typeof bodyObj === 'string' ? bodyObj : JSON.stringify(bodyObj)
  });
}

let passed = 0;
async function runCheck(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`✔ [PASS] ${name}`);
  } catch (err) {
    console.error(`✖ [FAIL] ${name}`);
    console.error(err);
    throw err;
  }
}

console.log('===================================================================');
console.log('  NEXORA PLAY: CLOUDFLARE D1 SCORES, RUN TOKENS & EDGE API SUITE   ');
console.log('===================================================================\n');

try {
  await runCheck('OPTIONS preflight returns HTTP 204 CORS headers for scores, leaderboard, run/start, and privacy/delete', async () => {
    const sOpt = await scoresOptions({
      request: new Request(`${PROD_ORIGIN}/api/scores`, {
        method: 'OPTIONS',
        headers: { Origin: PROD_ORIGIN }
      })
    });
    assert.strictEqual(sOpt.status, 204);
    assert.strictEqual(sOpt.headers.get('Access-Control-Allow-Origin'), PROD_ORIGIN);

    const rOpt = await runStartOptions({
      request: new Request(`${PROD_ORIGIN}/api/run/start`, {
        method: 'OPTIONS',
        headers: { Origin: PROD_ORIGIN }
      })
    });
    assert.strictEqual(rOpt.status, 204);
    assert.strictEqual(rOpt.headers.get('Access-Control-Allow-Origin'), PROD_ORIGIN);

    const pOpt = await privacyDeleteOptions({
      request: new Request(`${PROD_ORIGIN}/api/privacy/delete`, {
        method: 'OPTIONS',
        headers: { Origin: PROD_ORIGIN }
      })
    });
    assert.strictEqual(pOpt.status, 204);
    assert.strictEqual(pOpt.headers.get('Access-Control-Allow-Origin'), PROD_ORIGIN);

    const lOpt = await leaderboardOptions();
    assert.strictEqual(lOpt.status, 204);
    assert.strictEqual(lOpt.headers.get('Access-Control-Allow-Origin'), '*');
  });

  await runCheck('Fail-closed 503 when DB or RUN_HMAC_SECRET / RATE_LIMIT_SALT are unset in production or CF edge', async () => {
    __resetFallbackForTests();
    const db = createSqliteD1Adapter();

    // Unbound DB -> 503 across all endpoints
    const postRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        playerName: 'LocalHero',
        score: 880,
        durationMs: 10000
      }),
      env: { RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: PROD_RATE_SALT }
    });
    assert.strictEqual(postRes.status, 503);
    assert.strictEqual(postRes.headers.get('Cache-Control'), 'no-store');
    assert.strictEqual((await postRes.json()).fallback, true);

    const startUnboundRes = await runStartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/run/start`, { gameId: 'neon-drift-3d' }),
      env: { RUN_HMAC_SECRET: PROD_RUN_SECRET }
    });
    assert.strictEqual(startUnboundRes.status, 503);

    const getRes = await leaderboardGet({
      request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
      env: {}
    });
    assert.strictEqual(getRes.status, 503);
    assert.strictEqual((await getRes.json()).fallback, true);

    const delUnboundRes = await privacyDeletePost({
      request: makePostRequest(`${PROD_ORIGIN}/api/privacy/delete`, { deviceId: 'dev_test_0001' }),
      env: { RATE_LIMIT_SALT: PROD_RATE_SALT }
    });
    assert.strictEqual(delUnboundRes.status, 503);

    // Fail-closed 503 when DB IS bound on prod host, but secrets are missing!
    const missingRunSecretStart = await runStartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/run/start`, { gameId: 'neon-drift-3d' }),
      env: { DB: db }
    });
    assert.strictEqual(missingRunSecretStart.status, 503, 'Missing RUN_HMAC_SECRET on prod /api/run/start must fail closed 503');
    assert.strictEqual((await missingRunSecretStart.json()).fallback, true);

    const missingRunSecretScores = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        playerName: 'Ace',
        score: 500,
        durationMs: 10000
      }),
      env: { DB: db, RATE_LIMIT_SALT: PROD_RATE_SALT }
    });
    assert.strictEqual(missingRunSecretScores.status, 503, 'Missing RUN_HMAC_SECRET on prod /api/scores must fail closed 503');

    const missingSaltScores = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        playerName: 'Ace',
        score: 500,
        durationMs: 10000
      }),
      env: { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET }
    });
    assert.strictEqual(missingSaltScores.status, 503, 'Missing RATE_LIMIT_SALT on prod /api/scores must fail closed 503');

    const missingSaltCart = await cartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/cart`, {
        html: '<!DOCTYPE html><html><body><canvas></canvas></body></html>'
      }),
      env: { DB: db }
    });
    assert.strictEqual(missingSaltCart.status, 503, 'Missing RATE_LIMIT_SALT on prod /api/cart must fail closed 503');

    const missingSaltReport = await cartReportPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/cart/report`, {
        cartridgeId: 'valid_cart_id_1234',
        reason: 'test'
      }),
      env: { DB: db }
    });
    assert.strictEqual(missingSaltReport.status, 503, 'Missing RATE_LIMIT_SALT on prod /api/cart/report must fail closed 503');

    const missingSaltDelete = await privacyDeletePost({
      request: makePostRequest(`${PROD_ORIGIN}/api/privacy/delete`, { deviceId: 'dev_test_0001' }),
      env: { DB: db }
    });
    assert.strictEqual(missingSaltDelete.status, 503, 'Missing RATE_LIMIT_SALT on prod /api/privacy/delete must fail closed 503');

    // Localhost URL WITH CF-Connecting-IP or CF_PAGES='1' must STILL fail closed 503 without secrets
    const cfEdgeLocalMissingSecret = await scoresPost({
      request: makePostRequest('http://127.0.0.1:8788/api/scores', {
        gameId: 'retro-blocks',
        playerName: 'EdgeBot',
        score: 100,
        durationMs: 5000
      }, { Origin: 'http://127.0.0.1:8788', 'CF-Connecting-IP': '203.0.113.55' }),
      env: { DB: db }
    });
    assert.strictEqual(cfEdgeLocalMissingSecret.status, 503, 'CF-Connecting-IP without secrets must fail closed 503');

    const cfPagesFlagMissingSecret = await runStartPost({
      request: new Request('http://127.0.0.1:8788/api/run/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:8788' },
        body: JSON.stringify({ gameId: 'retro-blocks' })
      }),
      env: { DB: db, CF_PAGES: '1' }
    });
    assert.strictEqual(cfPagesFlagMissingSecret.status, 503, 'CF_PAGES=1 without secrets must fail closed 503');

    // Explicit ALLOW_EPHEMERAL_FALLBACK=true still works cleanly
    const fbRes = await leaderboardGet({
      request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
      env: { ALLOW_EPHEMERAL_FALLBACK: 'true' }
    });
    assert.strictEqual(fbRes.status, 200);
    assert.strictEqual((await fbRes.json()).mode, 'local-fallback');
  });

  await runCheck('isAllowedOrigin & strict getClientIp ignore X-Forwarded-For on Cloudflare / non-local hosts', async () => {
    const db = createSqliteD1Adapter();
    const env = { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: PROD_RATE_SALT };

    // Missing Origin on prod URL -> 403
    const noOriginProd = await scoresPost({
      request: new Request(`${PROD_ORIGIN}/api/scores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: 'retro-blocks', playerName: 'Bot', score: 100, durationMs: 5000 })
      }),
      env
    });
    assert.strictEqual(noOriginProd.status, 403);

    // Missing Origin WITH CF-Connecting-IP even if fallback flag set -> 403
    const noOriginEdge = await scoresPost({
      request: new Request(`${PROD_ORIGIN}/api/scores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.33' },
        body: JSON.stringify({ gameId: 'retro-blocks', playerName: 'Bot', score: 100, durationMs: 5000 })
      }),
      env: { ...env, ALLOW_EPHEMERAL_FALLBACK: 'true' }
    });
    assert.strictEqual(noOriginEdge.status, 403);

    // Evil cross-origin -> 403
    const evilOrigin = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        playerName: 'Bot',
        score: 100,
        durationMs: 5000
      }, { Origin: 'https://evil.example' }),
      env
    });
    assert.strictEqual(evilOrigin.status, 403);

    // Localhost origin attacking production endpoint -> 403
    const localToProd = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        playerName: 'Bot',
        score: 100,
        durationMs: 5000
      }, { Origin: 'http://localhost:8080' }),
      env
    });
    assert.strictEqual(localToProd.status, 403);

    // Localhost origin against local dev server (without CF-Connecting-IP) works cleanly with dev fallback
    const localToLocal = await scoresPost({
      request: new Request('http://127.0.0.1:8788/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:8788' },
        body: JSON.stringify({ gameId: 'retro-blocks', playerName: 'LocalDev', score: 100, durationMs: 5000 })
      }),
      env: { DB: db }
    });
    assert.strictEqual(localToLocal.status, 200);

    // Strict Client IP checks: X-Forwarded-For MUST NOT override CF-Connecting-IP or spoof IP on prod
    const cfPreferred = getClientIp(
      new Request(`${PROD_ORIGIN}/api/scores`, {
        headers: { 'CF-Connecting-IP': '198.51.100.77', 'X-Forwarded-For': '8.8.8.8' }
      }),
      { CF_PAGES: '1' }
    );
    assert.strictEqual(cfPreferred, '198.51.100.77');

    const xffIgnoredOnProd = getClientIp(
      new Request(`${PROD_ORIGIN}/api/scores`, {
        headers: { 'X-Forwarded-For': '8.8.4.4' }
      }),
      { CF_PAGES: '1' }
    );
    assert.strictEqual(xffIgnoredOnProd, '0.0.0.0', 'X-Forwarded-For must be ignored on non-local / CF hosts');

    // Rotating X-Forwarded-For without CF-Connecting-IP hits the single '0.0.0.0' rate-limit bucket (21st gets 429)
    for (let i = 1; i <= 21; i++) {
      const tok = await createAgedRunToken(PROD_RUN_SECRET, {
        gameId: 'retro-blocks',
        deviceId: `dev_xff_${i}_xxxxxxxx`
      });
      const res = await scoresPost({
        request: new Request(`${PROD_ORIGIN}/api/scores`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: PROD_ORIGIN,
            'X-Forwarded-For': `10.0.0.${i}`
          },
          body: JSON.stringify({
            gameId: 'retro-blocks',
            deviceId: `dev_xff_${i}_xxxxxxxx`,
            playerName: 'XffProbe',
            score: 100 + i,
            durationMs: 5000,
            runToken: tok.token
          })
        }),
        env
      });
      assert.strictEqual(res.status, i <= 20 ? 200 : 429, `Request #${i} with rotated XFF expected ${i <= 20 ? 200 : 429}`);
    }
  });

  await runCheck('POST /api/scores enforces durationMs, maxPps, XSS sanitization, and leetspeak/separator profanity filter', async () => {
    __resetFallbackForTests();
    const db = createSqliteD1Adapter();
    const env = { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: PROD_RATE_SALT };

    // Omitted durationMs MUST be rejected
    const missingDur = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        playerName: 'Cheater',
        score: 250000
      }),
      env
    });
    assert.strictEqual(missingDur.status, 400);

    // High score in 2 seconds exceeding maxPps (250000 / 2s = 125000 > 200 pps)
    const ppsCheat = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        playerName: 'SpeedHack',
        score: 250000,
        durationMs: 2000
      }),
      env
    });
    assert.strictEqual(ppsCheat.status, 400);

    const badPayloads = [
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 0, durationMs: 5000 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: -50, durationMs: 5000 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 12.5, durationMs: 5000 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 100000000, durationMs: 60000 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 500, durationMs: 1499 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 500, durationMs: 86400001 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 500, durationMs: '5000' },
      { gameId: 'A', playerName: 'Ace', score: 100, durationMs: 5000 },
      { gameId: 'snake', playerName: 'Ace', score: 100, durationMs: 5000 },
      { gameId: 'neon-drift-3d', playerName: '<script>alert(1)</script>\x00\n', score: 100, durationMs: 5000 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 100, durationMs: 5000, seed: 'x'.repeat(65) },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 100, durationMs: 5000, deviceId: 'bad!' }
    ];

    for (const payload of badPayloads) {
      const res = await scoresPost({
        request: makePostRequest(`${PROD_ORIGIN}/api/scores`, payload, { 'CF-Connecting-IP': '198.51.100.21' }),
        env
      });
      assert.strictEqual(res.status, 400, `Expected HTTP 400 for payload ${JSON.stringify(payload)}`);
    }

    // Obfuscated profanity / leetspeak / separator / homoglyph checks -> sanitized to 'Player'
    const blockedNames = [
      'f_u_c_k', 'f.u.c.k', 'f u c k', 'f*u*c*k', 'F4CK', 'fvck_bot', 'phuck',
      'sh1t', '$h!t', 's.h.i.t', 'b1tch', 'n_i_g_g_a', 'n1gg3r', 'h1tl3r',
      'n4z1', 'wh0re', 'slvt', 'xX_fuck_Xx', 'fuuuuck', 'f\u00fc\u00e7k'
    ];
    for (const badName of blockedNames) {
      assert.strictEqual(sanitizePlayerName(badName), 'Player', `Obfuscated profanity "${badName}" must sanitize to Player`);
    }

    // Scunthorpe false-positive checks -> preserved cleanly
    const cleanNames = ['DriftAce', 'SpicyRacer', 'GrapeKing', 'ClassicPro', 'Phoenix99', 'Scunthorpe'];
    for (const okName of cleanNames) {
      assert.strictEqual(sanitizePlayerName(okName), okName, `Clean player name "${okName}" must not false-positive`);
    }

    // End-to-end obfuscated profanity submission hits DB as 'Player', never profanity
    const profTok = await createAgedRunToken(PROD_RUN_SECRET, {
      gameId: 'neon-drift-3d',
      deviceId: 'dev_profanity_001'
    });
    const profRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_profanity_001',
        playerName: 'f_u_c_k',
        score: 1500,
        durationMs: 20000,
        runToken: profTok.token
      }),
      env
    });
    assert.strictEqual(profRes.status, 200);
    assert.strictEqual((await profRes.json()).playerName, 'Player');

    // Valid run persists to scores (with device_id) + best_scores + best_daily_scores
    const validTok = await createAgedRunToken(PROD_RUN_SECRET, {
      gameId: 'neon-drift-3d',
      deviceId: 'dev_driftace_001'
    });
    const validRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_driftace_001',
        playerName: '<script>alert(1)</script><b>DriftAce</b>\x00\x1f\n',
        score: 4250,
        durationMs: 30000,
        seed: '2026-12-05',
        runToken: validTok.token
      }),
      env
    });
    assert.strictEqual(validRes.status, 200);
    const body = await validRes.json();
    assert.strictEqual(body.ok, true);
    assert.strictEqual(body.saved, 'd1');
    assert.strictEqual(body.playerName, 'DriftAce');
    assert.strictEqual(body.deviceId, 'dev_driftace_001');

    const scoresRows = db.sqlite.prepare('SELECT * FROM scores ORDER BY id ASC').all();
    const bestRows = db.sqlite.prepare('SELECT * FROM best_scores').all();
    const dailyRows = db.sqlite.prepare('SELECT * FROM best_daily_scores').all();
    assert.strictEqual(scoresRows.length, 2);
    assert.strictEqual(scoresRows[1].device_id, 'dev_driftace_001');
    assert.strictEqual(bestRows.length, 2);
    // Daily bests are keyed by the UTC date the score arrived, which is what GET /api/leaderboard?scope=daily reads,
    // so both accepted runs land on today's board whatever seed the client sent.
    const todayUtc = new Date().toISOString().slice(0, 10);
    assert.strictEqual(dailyRows.length, 2);
    assert.ok(dailyRows.every(r => r.seed === todayUtc), 'best_daily_scores rows are keyed by the UTC date');
  });

  await runCheck('Stateless POST /api/run/start issues 0 D1 writes/reads, enforces jti replay strictly on /api/scores, and prunes >30d scores', async () => {
    const db = createSqliteD1Adapter();
    const env = {
      DB: db,
      RUN_HMAC_SECRET: PROD_RUN_SECRET,
      RATE_LIMIT_SALT: PROD_RATE_SALT
    };

    // Missing runToken with RUN_HMAC_SECRET configured -> 401
    const noTokenRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 500,
        durationMs: 10000
      }),
      env
    });
    assert.strictEqual(noTokenRes.status, 401);

    // Issue real token via POST /api/run/start -> MUST perform 0 D1 queries (0 writes, 0 cart_rate_limits!)
    const queriesBeforeStart = db.executedQueries.length;
    const startRes = await runStartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/run/start`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100'
      }),
      env
    });
    assert.strictEqual(startRes.status, 200);
    assert.strictEqual(
      db.executedQueries.length - queriesBeforeStart,
      0,
      'Stateless /api/run/start must perform ZERO D1 reads or writes'
    );
    const started = await startRes.json();
    assert.strictEqual(started.stateless, true);
    assert.ok(started.runToken && started.runToken.includes('.'));
    assert.ok(Number.isFinite(started.issuedAt) && Number.isFinite(started.expiresAt));

    // Immediate submission 0ms later rejected
    const tooFastRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 500,
        durationMs: 30000,
        runToken: started.runToken
      }),
      env
    });
    assert.strictEqual(tooFastRes.status, 400);

    // Aged stateless token (NOT pre-inserted in run_tokens!) succeeds on 1st submit & blocks replay with 409
    const aged = await createAgedRunToken(PROD_RUN_SECRET, {
      gameId: 'neon-drift-3d',
      deviceId: 'dev_runner_100',
      jti: 'jti_stateless_aged_001'
    });

    // Tampered token rejected (401)
    const [agedPayloadB64] = aged.token.split('.');
    const tamperedRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 3000,
        durationMs: 25000,
        runToken: `${agedPayloadB64}.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`
      }),
      env
    });
    assert.strictEqual(tamperedRes.status, 401);

    // Wrong gameId rejected (403)
    const wrongGameRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 3000,
        durationMs: 25000,
        runToken: aged.token
      }),
      env
    });
    assert.strictEqual(wrongGameRes.status, 403);

    // Valid stateless token succeeds (200) and records jti inside D1 run_tokens
    const okRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 3000,
        durationMs: 25000,
        runToken: aged.token
      }),
      env
    });
    assert.strictEqual(okRes.status, 200);
    const redeemedRow = db.sqlite.prepare('SELECT used_at FROM run_tokens WHERE jti = ?').get(aged.jti);
    assert.ok(redeemedRow && Number.isFinite(redeemedRow.used_at), 'run_tokens jti must be redeemed on POST /api/scores');

    // Replay of the exact same stateless runToken rejected (409)
    const replayRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 3000,
        durationMs: 25000,
        runToken: aged.token
      }),
      env
    });
    assert.strictEqual(replayRes.status, 409, 'Replaying redeemed stateless runToken must return 409');

    // 30-day periodic pruning removes >30d scores & expired run_tokens while preserving recent scores & best_scores
    const now = Date.now();
    db.sqlite.prepare('INSERT INTO scores (game_id, device_id, player_name, score, seed, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run('neon-drift-3d', 'dev_old_player', 'OldPlayer', 1200, '', '{}', now - 31 * 86400000);
    db.sqlite.prepare('INSERT INTO run_tokens (jti, game_id, device_id, started_at, used_at) VALUES (?, ?, ?, ?, ?)')
      .run('jti_expired_prune_001', 'neon-drift-3d', 'dev_old_player', now - 2 * 86400000, now - 2 * 86400000);

    const day = (back) => new Date(now - back * 86400000).toISOString().slice(0, 10);
    const daily = db.sqlite.prepare('INSERT INTO best_daily_scores (game_id, seed, device_id, player_name, score, achieved_at) VALUES (?, ?, ?, ?, ?, ?)');
    daily.run('neon-drift-3d', day(31), 'dev_old_player', 'OldPlayer', 1200, now);
    daily.run('neon-drift-3d', day(3), 'dev_old_player', 'OldPlayer', 1200, now);
    const pruned = await pruneExpiredScoreData(db, now, 'neon-drift-3d');
    const days = db.sqlite.prepare("SELECT seed FROM best_daily_scores WHERE device_id = 'dev_old_player'").all().map((r) => r.seed);
    assert.deepStrictEqual(days, [day(3)], 'Daily boards go after 30 days, not before');
    assert.strictEqual(pruned.prunedScores, 1, '31-day-old scores row must be pruned');
    assert.strictEqual(pruned.prunedTokens, 1, 'Expired run_tokens row must be pruned');
    const remainingScores = db.sqlite.prepare('SELECT COUNT(*) AS cnt FROM scores').get().cnt;
    assert.strictEqual(remainingScores, 1, 'Recent scores row must remain after 30-day prune');
  });

  await runCheck('One run may raise its own score on the board, never repeat or lower it', async () => {
    const db = createSqliteD1Adapter();
    const env = { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: PROD_RATE_SALT };
    const run = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'neon-drift-3d', deviceId: 'dev_rising_01', jti: 'jti_rising_run_0001' });
    const report = async (score, deviceId = 'dev_rising_01') => (await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, { gameId: 'neon-drift-3d', deviceId, playerName: 'Runner', score, durationMs: 25000, runToken: run.token }),
      env
    })).status;
    assert.strictEqual(await report(3000), 200, 'the first stage');
    assert.strictEqual(await report(3400), 200, 'the end of the same run');
    assert.strictEqual(await report(3400), 409, 'a replay');
    assert.strictEqual(await report(3100), 409, 'a lower score');
    assert.strictEqual(await report(9000, 'dev_somebody_else'), 403, 'somebody else with this run');
    assert.strictEqual(db.sqlite.prepare('SELECT score FROM best_scores WHERE game_id = ? AND device_id = ?').get('neon-drift-3d', 'dev_rising_01').score, 3400);
  });

  await runCheck('Atomic D1 rate limiting blocks parallel burst races, normalizes IPv6 to /64, and salts IP hashes', async () => {
    __resetFallbackForTests();
    const db = createSqliteD1Adapter();

    const burstTokens = await Promise.all(
      Array.from({ length: 25 }, (_, idx) =>
        createAgedRunToken(PROD_RUN_SECRET, { gameId: 'retro-blocks', deviceId: 'dev_burst_tester', jti: `jti_burst_${idx}_123456` })
      )
    );

    const burst = await Promise.all(
      Array.from({ length: 25 }, (_, idx) =>
        scoresPost({
          request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
            gameId: 'retro-blocks',
            deviceId: 'dev_burst_tester',
            playerName: 'Burster',
            score: (idx + 1) * 10,
            durationMs: 5000,
            runToken: burstTokens[idx].token
          }, { 'CF-Connecting-IP': '198.51.100.99' }),
          env: { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: 'salt-alpha' }
        })
      )
    );
    const okCount = burst.filter(r => r.status === 200).length;
    const limitedCount = burst.filter(r => r.status === 429).length;
    assert.strictEqual(okCount, 20, `Expected 20 successful requests in burst (got ${okCount})`);
    assert.strictEqual(limitedCount, 5, `Expected 5 rate-limited requests in burst (got ${limitedCount})`);

    assert.ok(
      db.executedQueries.some(q => q.sql.includes('ON CONFLICT(ip_hash, window_hour) DO UPDATE') && q.sql.includes('RETURNING count'))
    );

    // IPv6 /64 normalization
    for (let i = 1; i <= 20; i++) {
      const tok = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'retro-blocks', deviceId: `dev_v6_${i}_xxxxxxxx` });
      const r = await scoresPost({
        request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
          gameId: 'retro-blocks',
          deviceId: `dev_v6_${i}_xxxxxxxx`,
          playerName: 'V6User',
          score: i * 10,
          durationMs: 5000,
          runToken: tok.token
        }, { 'CF-Connecting-IP': `2001:db8:abcd:0012::${i.toString(16)}` }),
        env: { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: 'salt-alpha' }
      });
      assert.strictEqual(r.status, 200);
    }

    const v6RotTok = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'retro-blocks', deviceId: 'dev_v6_rotator_999' });
    const v6SameSubnetBlocked = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        deviceId: 'dev_v6_rotator_999',
        playerName: 'V6Rotator',
        score: 999,
        durationMs: 5000,
        runToken: v6RotTok.token
      }, { 'CF-Connecting-IP': '2001:db8:abcd:12:dead:beef:cafe:9999' }),
      env: { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: 'salt-alpha' }
    });
    assert.strictEqual(v6SameSubnetBlocked.status, 429);

    // Salted hash check: same IP under salt-one vs salt-two creates 2 distinct rows
    const beforeSaltCount = db.sqlite.prepare('SELECT COUNT(*) AS cnt FROM cart_rate_limits').get().cnt;
    const sTok1 = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'retro-blocks', deviceId: 'dev_salt_checker' });
    const sTok2 = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'retro-blocks', deviceId: 'dev_salt_checker' });
    await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        deviceId: 'dev_salt_checker',
        playerName: 'SaltUser',
        score: 300,
        durationMs: 5000,
        runToken: sTok1.token
      }, { 'CF-Connecting-IP': '203.0.113.77' }),
      env: { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: 'salt-one' }
    });
    await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        deviceId: 'dev_salt_checker',
        playerName: 'SaltUser',
        score: 300,
        durationMs: 5000,
        runToken: sTok2.token
      }, { 'CF-Connecting-IP': '203.0.113.77' }),
      env: { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: 'salt-two' }
    });
    const afterSaltCount = db.sqlite.prepare('SELECT COUNT(*) AS cnt FROM cart_rate_limits').get().cnt;
    assert.strictEqual(afterSaltCount - beforeSaltCount, 2);
  });

  await runCheck('GET /api/leaderboard uses caches.default (0 D1 reads on HIT, 0 writes) and purges cleanly when Top 10 updates', async () => {
    const db = createSqliteD1Adapter();
    const edgeCache = createEdgeCacheMock();
    const prevCaches = globalThis.caches;
    globalThis.caches = { default: edgeCache };

    try {
      const env = { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: PROD_RATE_SALT };
      const todayUtc = new Date().toISOString().slice(0, 10);

      // Seed 10 players with scores 1000..10000
      for (let i = 1; i <= 10; i++) {
        db.sqlite.prepare(
          'INSERT INTO best_scores (game_id, device_id, player_name, score, seed, achieved_at) VALUES (?, ?, ?, ?, ?, ?)'
        ).run('neon-drift-3d', `dev_top_${i}_000`, `Top${i}`, i * 1000, todayUtc, 1000 + i);
      }

      // 1st GET -> MISS (queries D1 once, 0 writes)
      const qBeforeMiss = db.executedQueries.length;
      const missRes = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
        env
      });
      assert.strictEqual(missRes.status, 200);
      assert.strictEqual(missRes.headers.get('X-Cache'), 'MISS');
      assert.strictEqual(missRes.headers.get('Cache-Control'), LEADERBOARD_CACHE_CONTROL);
      assert.strictEqual(db.executedQueries.length - qBeforeMiss, 1);
      assert.ok(!db.executedQueries.some(q => q.sql.includes('cart_rate_limits')), 'GET /api/leaderboard must perform 0 rate-limit writes');

      // 2nd GET -> HIT (0 D1 queries!)
      const qBeforeHit = db.executedQueries.length;
      const hitRes = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
        env
      });
      assert.strictEqual(hitRes.status, 200);
      assert.strictEqual(hitRes.headers.get('X-Cache'), 'HIT');
      assert.strictEqual(db.executedQueries.length - qBeforeHit, 0, 'Cache HIT must execute 0 D1 queries');

      // Submitting rank #11 score (500 < 1000) MUST NOT purge Top 10 cache
      const rank11Tok = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'neon-drift-3d', deviceId: 'dev_rank11_000' });
      const rank11Res = await scoresPost({
        request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
          gameId: 'neon-drift-3d',
          deviceId: 'dev_rank11_000',
          playerName: 'Rank11',
          score: 500,
          durationMs: 10000,
          runToken: rank11Tok.token
        }),
        env
      });
      assert.strictEqual(rank11Res.status, 200);

      const stillHitRes = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
        env
      });
      assert.strictEqual(stillHitRes.headers.get('X-Cache'), 'HIT', 'Non-Top-10 score must not purge Top 10 cache');

      // Submitting new #1 score (15000) MUST purge Top 10 cache immediately
      const top1Tok = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'neon-drift-3d', deviceId: 'dev_new_champ' });
      const top1Res = await scoresPost({
        request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
          gameId: 'neon-drift-3d',
          deviceId: 'dev_new_champ',
          playerName: 'NewChamp',
          score: 15000,
          durationMs: 25000,
          seed: todayUtc,
          runToken: top1Tok.token
        }),
        env
      });
      assert.strictEqual(top1Res.status, 200);

      const postPurgeRes = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
        env
      });
      assert.strictEqual(postPurgeRes.headers.get('X-Cache'), 'MISS', 'Top-10 change must purge caches.default');
      const postPurgeJson = await postPurgeRes.json();
      assert.strictEqual(postPurgeJson.entries[0].playerName, 'NewChamp');
      assert.strictEqual(postPurgeJson.entries[0].score, 15000);

      // Tiebreak & limit=999 clamping check
      db.sqlite.prepare(
        'INSERT INTO best_scores (game_id, device_id, player_name, score, seed, achieved_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run('neon-drift-3d', 'dev_tie_early', 'EarlyTie', 15000, todayUtc, 500);

      await edgeCache.delete(new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=25`));
      const limitClampRes = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=999`),
        env
      });
      assert.strictEqual(limitClampRes.status, 200);
      const clampJson = await limitClampRes.json();
      assert.strictEqual(clampJson.entries[0].playerName, 'EarlyTie');
      assert.strictEqual(clampJson.entries[1].playerName, 'NewChamp');
      const lastSelect = db.executedQueries.filter(q => q.sql.startsWith('SELECT player_name, score')).pop();
      assert.strictEqual(lastSelect.params[lastSelect.params.length - 1], 25);

      const badGameRes = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=INVALID!`),
        env
      });
      assert.strictEqual(badGameRes.status, 400);
    } finally {
      globalThis.caches = prevCaches;
    }
  });

  await runCheck('Optional Turnstile verification enforces challenge on /api/scores, /api/cart & /api/cart/report when TURNSTILE_SECRET_KEY is bound', async () => {
    const db = createSqliteD1Adapter();
    let seenTokens = [];
    const mockTurnstileFetch = async (_url, init) => {
      const body = JSON.parse(init.body);
      seenTokens.push(body.response);
      return new Response(
        JSON.stringify({ success: body.response === 'valid-turnstile-token-123456' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const tsEnv = {
      DB: db,
      RUN_HMAC_SECRET: PROD_RUN_SECRET,
      RATE_LIMIT_SALT: PROD_RATE_SALT,
      TURNSTILE_SECRET_KEY: 'cf-turnstile-secret-2026',
      TURNSTILE_FETCH: mockTurnstileFetch
    };

    const tok1 = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'neon-drift-3d', deviceId: 'dev_ts_user_1' });

    // Missing token -> 403 turnstileRequired
    const missingScoreTs = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_ts_user_1',
        playerName: 'TsUser',
        score: 400,
        durationMs: 10000,
        runToken: tok1.token
      }),
      env: tsEnv
    });
    assert.strictEqual(missingScoreTs.status, 403);
    assert.strictEqual((await missingScoreTs.json()).turnstileRequired, true);

    // Invalid token -> 403
    const badScoreTs = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_ts_user_1',
        playerName: 'TsUser',
        score: 400,
        durationMs: 10000,
        runToken: tok1.token,
        turnstileToken: 'bad-turnstile-token-000000'
      }),
      env: tsEnv
    });
    assert.strictEqual(badScoreTs.status, 403);

    // Valid token -> 200 (note tok1 was NOT burned by failed Turnstile!)
    const okScoreTs = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_ts_user_1',
        playerName: 'TsUser',
        score: 400,
        durationMs: 10000,
        runToken: tok1.token,
        turnstileToken: 'valid-turnstile-token-123456'
      }),
      env: tsEnv
    });
    assert.strictEqual(okScoreTs.status, 200);

    // /api/cart with Turnstile
    const sampleHtml = '<!DOCTYPE html><html><body><canvas></canvas></body></html>';
    const badCartTs = await cartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/cart`, { html: sampleHtml }),
      env: tsEnv
    });
    assert.strictEqual(badCartTs.status, 403);

    const okCartTs = await cartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/cart`, {
        html: sampleHtml,
        turnstileToken: 'valid-turnstile-token-123456'
      }),
      env: tsEnv
    });
    assert.strictEqual(okCartTs.status, 201);
    const createdCart = await okCartTs.json();

    // /api/cart/report with Turnstile
    const badRepTs = await cartReportPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/cart/report`, {
        cartridgeId: createdCart.id,
        reason: 'Spam'
      }),
      env: tsEnv
    });
    assert.strictEqual(badRepTs.status, 403);

    const okRepTs = await cartReportPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/cart/report`, {
        cartridgeId: createdCart.id,
        reason: 'Spam',
        turnstileToken: 'valid-turnstile-token-123456'
      }),
      env: tsEnv
    });
    assert.strictEqual(okRepTs.status, 200);
    assert.ok(seenTokens.includes('valid-turnstile-token-123456'));
  });

  await runCheck('POST /api/privacy/delete removes deviceId rows across scores, best_scores & best_daily_scores and purges caches', async () => {
    const db = createSqliteD1Adapter();
    const edgeCache = createEdgeCacheMock();
    const prevCaches = globalThis.caches;
    globalThis.caches = { default: edgeCache };

    try {
      const env = { DB: db, RUN_HMAC_SECRET: PROD_RUN_SECRET, RATE_LIMIT_SALT: PROD_RATE_SALT };
      const todayUtc = new Date().toISOString().slice(0, 10);

      // GET /api/privacy/delete -> 405
      const getMethod = await privacyDeleteGet();
      assert.strictEqual(getMethod.status, 405);

      const delTok = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'neon-drift-3d', deviceId: 'dev_gdpr_delete_01' });
      const keepTok = await createAgedRunToken(PROD_RUN_SECRET, { gameId: 'neon-drift-3d', deviceId: 'dev_gdpr_keep_02' });

      await scoresPost({
        request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
          gameId: 'neon-drift-3d',
          deviceId: 'dev_gdpr_delete_01',
          playerName: 'ErasableUser',
          score: 9000,
          durationMs: 25000,
          seed: todayUtc,
          runToken: delTok.token
        }),
        env
      });

      await scoresPost({
        request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
          gameId: 'neon-drift-3d',
          deviceId: 'dev_gdpr_keep_02',
          playerName: 'KeptUser',
          score: 5000,
          durationMs: 25000,
          seed: todayUtc,
          runToken: keepTok.token
        }),
        env
      });

      // Warm leaderboard caches (both all & daily)
      const lbAllWarm = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
        env
      });
      assert.strictEqual((await lbAllWarm.json()).entries.length, 2);
      const lbDailyWarm = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=daily&limit=10`),
        env
      });
      assert.strictEqual((await lbDailyWarm.json()).entries.length, 2);

      // Invalid deviceId -> 400
      const badDel = await privacyDeletePost({
        request: makePostRequest(`${PROD_ORIGIN}/api/privacy/delete`, { deviceId: 'bad!' }),
        env
      });
      assert.strictEqual(badDel.status, 400);

      // Delete dev_gdpr_delete_01
      const delRes = await privacyDeletePost({
        request: makePostRequest(`${PROD_ORIGIN}/api/privacy/delete`, { deviceId: 'dev_gdpr_delete_01' }),
        env
      });
      assert.strictEqual(delRes.status, 200);
      const delJson = await delRes.json();
      assert.strictEqual(delJson.ok, true);
      assert.strictEqual(delJson.deleted.scores, 1);
      assert.strictEqual(delJson.deleted.bestScores, 1);
      assert.strictEqual(delJson.deleted.bestDailyScores, 1);

      // Verify DB rows deleted for dev_gdpr_delete_01 and preserved for dev_gdpr_keep_02
      assert.strictEqual(db.sqlite.prepare('SELECT COUNT(*) AS c FROM scores WHERE device_id = ?').get('dev_gdpr_delete_01').c, 0);
      assert.strictEqual(db.sqlite.prepare('SELECT COUNT(*) AS c FROM best_scores WHERE device_id = ?').get('dev_gdpr_delete_01').c, 0);
      assert.strictEqual(db.sqlite.prepare('SELECT COUNT(*) AS c FROM best_daily_scores WHERE device_id = ?').get('dev_gdpr_delete_01').c, 0);
      assert.strictEqual(db.sqlite.prepare('SELECT COUNT(*) AS c FROM best_scores WHERE device_id = ?').get('dev_gdpr_keep_02').c, 1);

      // Verify leaderboard caches were purged and deleted user is gone immediately
      const lbAllAfter = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
        env
      });
      assert.strictEqual(lbAllAfter.headers.get('X-Cache'), 'MISS');
      const afterAllJson = await lbAllAfter.json();
      assert.deepStrictEqual(afterAllJson.entries.map(e => e.playerName), ['KeptUser']);

      const lbDailyAfter = await leaderboardGet({
        request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=daily&limit=10`),
        env
      });
      assert.strictEqual(lbDailyAfter.headers.get('X-Cache'), 'MISS');
      const afterDailyJson = await lbDailyAfter.json();
      assert.deepStrictEqual(afterDailyJson.entries.map(e => e.playerName), ['KeptUser']);
    } finally {
      globalThis.caches = prevCaches;
    }
  });

  await runCheck('validateEdgeCartridgeHtml strips <iframe>, <object>, <embed>, and external <img src="http..."> before D1 write', async () => {
    const dirty = `<!DOCTYPE html>
<html>
<head><title>Strip Test</title></head>
<body>
  <canvas id="g"></canvas>
  <iframe src="https://evil.example/frame"><div>fallback</div></iframe>
  <object data="https://evil.example/plugin.swf"><param name="a" value="b"></object>
  <embed src="https://evil.example/legacy.swf">
  <img src="http://tracker.example/pixel.gif" alt="track">
  <img src="https://tracker.example/pixel2.png">
  <img src="//tracker.example/proto-rel.png">
  <img src="data:image/png;base64,AAAA" alt="safe-inline">
  <script>const tag = "<iframe>"; console.log(tag);</script>
</body>
</html>`;

    const checked = validateEdgeCartridgeHtml(dirty);
    assert.strictEqual(checked.valid, true);
    assert.ok(!/<iframe\b[^>]*src=/i.test(checked.html) && !checked.html.includes('evil.example/frame'), '<iframe> tag must be stripped');
    assert.ok(!/<object\b/i.test(checked.html), '<object> tag must be stripped');
    assert.ok(!/<embed\b/i.test(checked.html), '<embed> tag must be stripped');
    assert.ok(!/tracker\.example/i.test(checked.html), 'External <img src="http..."> must be stripped');
    assert.ok(checked.html.includes('data:image/png;base64,AAAA'), 'Safe inline data: image must be preserved');
    assert.ok(checked.html.includes('const tag = "<iframe>"'), 'String literal inside <script> must be preserved');

    // End-to-end POST /api/cart strips unsafe tags before writing D1
    const db = createSqliteD1Adapter();
    const cartRes = await cartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/cart`, {
        title: 'Stripped Cart',
        author: 'Tester',
        html: dirty
      }),
      env: { DB: db, RATE_LIMIT_SALT: PROD_RATE_SALT }
    });
    assert.strictEqual(cartRes.status, 201);
    const createdCart = await cartRes.json();
    assert.strictEqual(createdCart.byteSize, new TextEncoder().encode(checked.html).byteLength);

    // Payload that becomes empty / lacks valid HTML5 game markup after stripping -> 400
    const onlyIframe = validateEdgeCartridgeHtml('<iframe src="https://evil.example"></iframe>');
    assert.strictEqual(onlyIframe.valid, false);
  });

  await runCheck('Migrations 0001..0004 include valid, executable -- DOWN rollback SQL statements', async () => {
    const sqlite = new DatabaseSync(':memory:');
    const migrations = [
      'migrations/0001_cartridges_and_scores.sql',
      'migrations/0002_scores_indexes_and_integrity.sql',
      'migrations/0003_best_scores_and_moderation.sql',
      'migrations/0004_review_queue_and_indexes.sql',
    'migrations/0005_games_and_creators.sql'
    ];
    for (const rel of migrations) {
      sqlite.exec(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    }

    // Execute documented -- DOWN rollback SQL in reverse migration order (0004 -> 0001)
    for (const rel of [...migrations].reverse()) {
      const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
      const downIdx = content.indexOf('-- DOWN');
      assert.ok(downIdx !== -1, `${rel} must include a -- DOWN rollback section`);
      const downSql = content
        .slice(downIdx)
        .split(/\r?\n/)
        .slice(1)
        .map(line => line.replace(/^--\s?/, ''))
        .join('\n')
        .trim();
      assert.ok(downSql.length > 10, `${rel} -- DOWN section must contain rollback SQL`);
      sqlite.exec(downSql);
    }

    const remainingTables = sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .all();
    assert.strictEqual(remainingTables.length, 0, 'Executing 0004..0001 -- DOWN SQL must cleanly drop all tables');
  });

  await runCheck('wrangler.toml, shared/catalog-limits.json, _headers, _redirects, _routes.json & 404.html match production standards', async () => {
    const toml = fs.readFileSync(path.join(ROOT_DIR, 'wrangler.toml'), 'utf8');
    assert.ok(/pages_build_output_dir\s*=\s*"dist"/.test(toml));
    assert.ok(/compatibility_date\s*=\s*"2025-11-01"/.test(toml));
    assert.ok(!/\[observability/i.test(toml));
    assert.ok(!/r2_buckets/i.test(toml));
    assert.ok(!/â€”/.test(toml), 'wrangler.toml must have clean UTF-8 comments (no mojibake)');
    assert.ok(/^\[\[d1_databases\]\]/m.test(toml), 'wrangler.toml must actively declare [[d1_databases]]');
    assert.ok(/binding\s*=\s*"DB"/.test(toml) && /database_name\s*=\s*"nexoraplay-db"/.test(toml) && /migrations_dir\s*=\s*"migrations"/.test(toml));
    assert.ok(toml.includes('RUN_HMAC_SECRET') && toml.includes('RATE_LIMIT_SALT') && toml.includes('TURNSTILE_SECRET_KEY'));

    assert.strictEqual(Object.keys(catalogLimits.games).length, 16, 'shared/catalog-limits.json must define all 16 active games');
    for (const [id, cfg] of Object.entries(catalogLimits.games)) {
      assert.ok(cfg.maxScore > 0 && cfg.maxPps > 0, `Catalog limits for ${id} must define positive maxScore & maxPps`);
    }

    const headers = fs.readFileSync(path.join(ROOT_DIR, 'public/_headers'), 'utf8');
    assert.ok(!headers.includes('/manifest.json'), '_headers must remove duplicate /manifest.json rule');
    assert.ok(/\/vendor\/\*[\s\S]*?max-age=86400, stale-while-revalidate=604800/.test(headers), '_headers must lower unhashed /vendor/* cache TTL');
    assert.ok(!/\/vendor\/\*[\s\S]*?immutable/.test(headers.match(/\/vendor\/\*[\s\S]*?(?=\r?\n\r?\n|$)/)?.[0] || ''), '/vendor/* must not be immutable');
    assert.ok(/\/c\/\*[\s\S]*?X-Robots-Tag:\s*noindex,\s*nofollow/.test(headers), '_headers /c/* must enforce noindex, nofollow');
    const gamesBlock = headers.match(/\/games\/\*[\s\S]*?(?=\r?\n\r?\n)/)?.[0] || '';
    assert.ok(!gamesBlock.includes("'unsafe-eval'"), '/games/* CSP must not permit unsafe-eval');
    assert.ok(gamesBlock.includes("'wasm-unsafe-eval'"), '/games/* CSP must keep wasm-unsafe-eval for Rapier WASM');
    assert.ok(gamesBlock.includes("connect-src 'self' data: blob:"), '/games/* CSP must permit connect-src self data: blob:');
    assert.ok(!/connect-src 'self';/.test(headers), 'Portal CSP routes in _headers must permit connect-src self data: blob:');
    const cBlock = headers.match(/\/c\/\*[\s\S]*?(?=\r?\n\r?\n)/)?.[0] || '';
    assert.ok(!cBlock.includes('stale-while-revalidate'), '/c/* must not serve stale-while-revalidate moderated cartridges');

    const routesJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'public/_routes.json'), 'utf8'));
    assert.ok(Array.isArray(routesJson.include) && routesJson.include.includes('/api/*') && routesJson.include.includes('/c/*'));

    const redirects = fs.readFileSync(path.join(ROOT_DIR, 'public/_redirects'), 'utf8');
    assert.ok(redirects.includes('/manifest.json') && redirects.includes('/manifest.webmanifest'));
    assert.ok(!/\/category\/(?:arcade|action|puzzle|racing)\s+301/i.test(redirects));
    // SPA rewrites must target a folder with its slash (`/`, `/app-shell/`): Pages answers a rewrite to
    // /index.html, or to a folder without the slash, with a 308 that changes the visitor's address.
    assert.ok(/^\/create\s+\/\s+200\s*$/m.test(redirects));
    // Pages that are not the home page get the plain frame, so the home page never shows first.
    assert.ok(/^\/cartridge\/\*\s+\/app-shell\/\s+200\s*$/m.test(redirects));
    assert.ok(/^\/me\s+\/app-shell\/\s+200\s*$/m.test(redirects));
    for (const line of redirects.split(/\r?\n/).filter(l => /\s200\s*$/.test(l) && !l.startsWith('#'))) {
      assert.ok(/^\S+\s+\/(?:\S+\/)?\s+200\s*$/.test(line), `rewrite must end in a slash: ${line}`);
    }

    const notFoundHtml = fs.readFileSync(path.join(ROOT_DIR, 'public/404.html'), 'utf8');
    assert.ok(notFoundHtml.includes('noindex, nofollow'));
    assert.ok(notFoundHtml.includes('target="_top"'));
    assert.ok(!/portal\/main\.js/i.test(notFoundHtml) && !/Segoe UI/i.test(notFoundHtml));
  });

  // One wrong import path anywhere under functions/ stops every function from being deployed.
  await runCheck('every file under functions/ loads and has a handler', async () => {
    const files = fs.readdirSync(path.join(ROOT_DIR, 'functions'), { recursive: true }).map(String).filter(f => f.endsWith('.js'));
    assert.ok(files.length > 20);
    for (const file of files) {
      const mod = await import(pathToFileURL(path.join(ROOT_DIR, 'functions', file)).href);
      assert.ok(Object.keys(mod).some(k => /^onRequest/.test(k)), `functions/${file} has no onRequest handler`);
    }
  });

  await runCheck('Leaderboard.js uses accessible tablist, /api/leaderboard & /api/scores, submitGlobalScore, with zero inline style attributes', async () => {
    const lbPath = path.join(ROOT_DIR, 'portal/components/Leaderboard.js');
    const lbSrc = fs.readFileSync(lbPath, 'utf8');
    assert.ok(lbSrc.includes('role="tablist"'));
    assert.ok(lbSrc.includes('Your Best') && lbSrc.includes('Global Top 10'));
    assert.ok(lbSrc.includes('/api/leaderboard?gameId='));
    assert.ok(lbSrc.includes('/api/scores'));
    assert.ok(lbSrc.includes('submitGlobalScore('));
    assert.ok(!/\bstyle\s*=\s*["']/.test(lbSrc));
  });

  console.log(`\nSUMMARY: ${passed}/${passed} edge D1 API & security verification checks passed.`);
  process.exit(0);
} catch (err) {
  console.error('\nEdge D1 API verification suite FAILED.');
  process.exit(1);
}
