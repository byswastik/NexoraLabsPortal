/**
 * NexoraPlay Edge D1 Scores, Run Tokens & Leaderboard API Verification Suite
 *
 * Executes real SQLite (`node:sqlite` + migrations 0001..0003) against:
 *  - `functions/api/scores.js`
 *  - `functions/api/leaderboard.js`
 *  - `functions/api/run/start.js`
 *  - `shared/catalog-limits.json`
 *  - `wrangler.toml`, `public/_headers`, `public/_redirects`, `public/404.html`
 *  - `portal/components/Leaderboard.js`
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import catalogLimits from '../shared/catalog-limits.json' with { type: 'json' };
import {
  hmacSha256Base64Url,
  bytesToBase64Url
} from '../shared/edge-security.js';
import {
  onRequestPost as scoresPost,
  onRequestOptions as scoresOptions,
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PROD_ORIGIN = 'https://nexoraplay.pages.dev';

/**
 * Real SQLite-backed D1 adapter executing actual migration SQL files.
 */
function createSqliteD1Adapter() {
  const sqlite = new DatabaseSync(':memory:');
  const migrationFiles = [
    'migrations/0001_cartridges_and_scores.sql',
    'migrations/0002_scores_indexes_and_integrity.sql',
    'migrations/0003_best_scores_and_moderation.sql'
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
  await runCheck('OPTIONS preflight returns HTTP 204 CORS headers for scores, leaderboard, and run/start', async () => {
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

    const lOpt = await leaderboardOptions();
    assert.strictEqual(lOpt.status, 204);
    assert.strictEqual(lOpt.headers.get('Access-Control-Allow-Origin'), '*');
  });

  await runCheck('Unbound env.DB returns honest HTTP 503 with Cache-Control: no-store unless ALLOW_EPHEMERAL_FALLBACK=true', async () => {
    __resetFallbackForTests();
    const postRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        playerName: 'LocalHero',
        score: 880,
        durationMs: 10000
      }),
      env: {}
    });
    assert.strictEqual(postRes.status, 503);
    assert.strictEqual(postRes.headers.get('Cache-Control'), 'no-store');
    const postJson = await postRes.json();
    assert.strictEqual(postJson.ok, false);
    assert.strictEqual(postJson.fallback, true);

    const startRes = await runStartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/run/start`, { gameId: 'neon-drift-3d' }),
      env: {}
    });
    assert.strictEqual(startRes.status, 503);
    assert.strictEqual(startRes.headers.get('Cache-Control'), 'no-store');

    const getRes = await leaderboardGet({
      request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
      env: {}
    });
    assert.strictEqual(getRes.status, 503);
    assert.strictEqual(getRes.headers.get('Cache-Control'), 'no-store');
    const getJson = await getRes.json();
    assert.strictEqual(getJson.ok, false);
    assert.strictEqual(getJson.fallback, true);

    // Explicit test harness fallback still works cleanly
    const fbRes = await leaderboardGet({
      request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
      env: { ALLOW_EPHEMERAL_FALLBACK: 'true' }
    });
    assert.strictEqual(fbRes.status, 200);
    assert.strictEqual(fbRes.headers.get('Cache-Control'), 'no-store');
    const fbJson = await fbRes.json();
    assert.strictEqual(fbJson.mode, 'local-fallback');
  });

  await runCheck('isAllowedOrigin blocks missing Origin in production/CF-edge, cross-site headers, and foreign localhost attacks', async () => {
    const db = createSqliteD1Adapter();

    // Missing Origin on prod URL -> 403
    const noOriginProd = await scoresPost({
      request: new Request(`${PROD_ORIGIN}/api/scores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: 'retro-blocks', playerName: 'Bot', score: 100, durationMs: 5000 })
      }),
      env: { DB: db }
    });
    assert.strictEqual(noOriginProd.status, 403, 'Missing Origin on prod URL must return 403');

    // Missing Origin WITH CF-Connecting-IP even if fallback flag set -> 403
    const noOriginEdge = await scoresPost({
      request: new Request(`${PROD_ORIGIN}/api/scores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.33' },
        body: JSON.stringify({ gameId: 'retro-blocks', playerName: 'Bot', score: 100, durationMs: 5000 })
      }),
      env: { DB: db, ALLOW_EPHEMERAL_FALLBACK: 'true' }
    });
    assert.strictEqual(noOriginEdge.status, 403, 'Missing Origin with CF-Connecting-IP must return 403');

    // Evil cross-origin -> 403
    const evilOrigin = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        playerName: 'Bot',
        score: 100,
        durationMs: 5000
      }, { Origin: 'https://evil.example' }),
      env: { DB: db }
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
      env: { DB: db }
    });
    assert.strictEqual(localToProd.status, 403);

    // Localhost origin against local dev server -> 200
    const localToLocal = await scoresPost({
      request: makePostRequest('http://127.0.0.1:8788/api/scores', {
        gameId: 'retro-blocks',
        playerName: 'LocalDev',
        score: 100,
        durationMs: 5000
      }, { Origin: 'http://127.0.0.1:8788' }),
      env: { DB: db }
    });
    assert.strictEqual(localToLocal.status, 200);
  });

  await runCheck('POST /api/scores enforces mandatory durationMs (1500..86400000), per-game maxPps cheat rejection, and XSS sanitization', async () => {
    __resetFallbackForTests();
    const db = createSqliteD1Adapter();

    // Omitted durationMs MUST be rejected (anti-cheat bypass fix)
    const missingDur = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        playerName: 'Cheater',
        score: 250000
      }),
      env: { DB: db }
    });
    assert.strictEqual(missingDur.status, 400, 'Omitting durationMs must return 400');

    // Cheat: high score in 2 seconds exceeding maxPps (250000 / 2s = 125000 pps > 200 pps)
    const ppsCheat = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        playerName: 'SpeedHack',
        score: 250000,
        durationMs: 2000
      }),
      env: { DB: db }
    });
    assert.strictEqual(ppsCheat.status, 400, 'Score exceeding per-game maxPps must return 400');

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
        env: { DB: db }
      });
      assert.strictEqual(res.status, 400, `Expected HTTP 400 for payload ${JSON.stringify(payload)}`);
    }

    // Valid run persists to scores + best_scores + best_daily_scores
    const validRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_driftace_001',
        playerName: '<script>alert(1)</script><b>DriftAce</b>\x00\x1f\n',
        score: 4250,
        durationMs: 30000,
        seed: '2026-12-05'
      }),
      env: { DB: db, RATE_LIMIT_SALT: 'prod-test-salt-xyz' }
    });
    assert.strictEqual(validRes.status, 200);
    const body = await validRes.json();
    assert.strictEqual(body.ok, true);
    assert.strictEqual(body.saved, 'd1');
    assert.strictEqual(body.playerName, 'DriftAce');
    assert.strictEqual(body.deviceId, 'dev_driftace_001');

    const scoresRows = db.sqlite.prepare('SELECT * FROM scores').all();
    const bestRows = db.sqlite.prepare('SELECT * FROM best_scores').all();
    const dailyRows = db.sqlite.prepare('SELECT * FROM best_daily_scores').all();
    assert.strictEqual(scoresRows.length, 1);
    assert.strictEqual(bestRows.length, 1);
    assert.strictEqual(dailyRows.length, 1);
    assert.strictEqual(bestRows[0].player_name, 'DriftAce');
  });

  await runCheck('POST /api/run/start & HMAC runToken enforcement blocks missing, tampered, fast, mismatched & replayed tokens', async () => {
    const db = createSqliteD1Adapter();
    const env = {
      DB: db,
      RUN_HMAC_SECRET: 'super-secret-prod-hmac-key-2026',
      RATE_LIMIT_SALT: 'salt-2026'
    };

    // Missing runToken when RUN_HMAC_SECRET configured -> 401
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
    assert.strictEqual(noTokenRes.status, 401, 'Missing runToken with RUN_HMAC_SECRET configured must return 401');

    // Issue real token via POST /api/run/start
    const startRes = await runStartPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/run/start`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100'
      }),
      env
    });
    assert.strictEqual(startRes.status, 200);
    const started = await startRes.json();
    assert.ok(started.runToken && started.runToken.includes('.'));

    // Immediate submission 0ms later rejected even with spoofed durationMs: 30000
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
    assert.strictEqual(tooFastRes.status, 400, 'Immediate submit after /api/run/start must be rejected');

    // Create an aged signed runToken (30 seconds ago) stored in run_tokens to verify valid flow + replay block
    const agedStart = Date.now() - 30000;
    const agedJti = 'jti_aged_valid_run_001';
    const agedPayloadB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({
      jti: agedJti,
      gameId: 'neon-drift-3d',
      deviceId: 'dev_runner_100',
      startedAt: agedStart
    })));
    const agedSig = await hmacSha256Base64Url(env.RUN_HMAC_SECRET, agedPayloadB64);
    const agedToken = `${agedPayloadB64}.${agedSig}`;
    db.sqlite.prepare('INSERT INTO run_tokens (jti, game_id, device_id, started_at, used_at) VALUES (?, ?, ?, ?, NULL)')
      .run(agedJti, 'neon-drift-3d', 'dev_runner_100', agedStart);

    // Tampered token rejected (401)
    const tamperedToken = `${agedPayloadB64}.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`;
    const tamperedRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 3000,
        durationMs: 25000,
        runToken: tamperedToken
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
        runToken: agedToken
      }),
      env
    });
    assert.strictEqual(wrongGameRes.status, 403);

    // Valid aged token succeeds (200)
    const okRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 3000,
        durationMs: 25000,
        runToken: agedToken
      }),
      env
    });
    assert.strictEqual(okRes.status, 200);

    // Replay of the exact same single-use runToken rejected (409)
    const replayRes = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_runner_100',
        playerName: 'Runner',
        score: 3000,
        durationMs: 25000,
        runToken: agedToken
      }),
      env
    });
    assert.strictEqual(replayRes.status, 409, 'Replaying used runToken must return 409');
  });

  await runCheck('Atomic D1 rate limiting blocks parallel burst races, normalizes IPv6 to /64, and salts IP hashes', async () => {
    __resetFallbackForTests();
    const db = createSqliteD1Adapter();

    // Parallel burst: 25 simultaneous submissions from same IP -> exact 20 pass, 5 get 429
    const burst = await Promise.all(
      Array.from({ length: 25 }, (_, idx) =>
        scoresPost({
          request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
            gameId: 'retro-blocks',
            deviceId: 'dev_burst_tester',
            playerName: 'Burster',
            score: (idx + 1) * 10,
            durationMs: 5000
          }, { 'CF-Connecting-IP': '198.51.100.99' }),
          env: { DB: db, RATE_LIMIT_SALT: 'salt-alpha' }
        })
      )
    );
    const okCount = burst.filter(r => r.status === 200).length;
    const limitedCount = burst.filter(r => r.status === 429).length;
    assert.strictEqual(okCount, 20, `Expected exactly 20 successful requests in burst (got ${okCount})`);
    assert.strictEqual(limitedCount, 5, `Expected exactly 5 rate-limited requests in burst (got ${limitedCount})`);

    // Verify single-query atomic RETURNING SQL (no SELECT count FROM cart_rate_limits)
    assert.ok(
      db.executedQueries.some(q => q.sql.includes('ON CONFLICT(ip_hash, window_hour) DO UPDATE') && q.sql.includes('RETURNING count')),
      'Rate limiter must use atomic single-query ON CONFLICT ... RETURNING count'
    );
    assert.ok(
      !db.executedQueries.some(q => q.sql.startsWith('SELECT count FROM cart_rate_limits')),
      'Legacy non-atomic SELECT count rate-limit query must be eliminated'
    );

    // IPv6 /64 normalization: rotate SLAAC interface ID across 20 requests, 21st on SAME /64 gets 429
    for (let i = 1; i <= 20; i++) {
      const r = await scoresPost({
        request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
          gameId: 'retro-blocks',
          deviceId: `dev_v6_${i}_xxxxxxxx`,
          playerName: 'V6User',
          score: i * 10,
          durationMs: 5000
        }, { 'CF-Connecting-IP': `2001:db8:abcd:0012::${i.toString(16)}` }),
        env: { DB: db, RATE_LIMIT_SALT: 'salt-alpha' }
      });
      assert.strictEqual(r.status, 200);
    }

    const v6SameSubnetBlocked = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        deviceId: 'dev_v6_rotator_999',
        playerName: 'V6Rotator',
        score: 999,
        durationMs: 5000
      }, { 'CF-Connecting-IP': '2001:db8:abcd:12:dead:beef:cafe:9999' }),
      env: { DB: db, RATE_LIMIT_SALT: 'salt-alpha' }
    });
    assert.strictEqual(v6SameSubnetBlocked.status, 429, 'SLAAC rotation within same IPv6 /64 prefix must be rate-limited');

    // Different /64 subnet allowed, and different RATE_LIMIT_SALT produces distinct hash
    const v6OtherSubnet = await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        deviceId: 'dev_v6_other_subnet',
        playerName: 'V6Other',
        score: 250,
        durationMs: 5000
      }, { 'CF-Connecting-IP': '2001:db8:abcd:0013::1' }),
      env: { DB: db, RATE_LIMIT_SALT: 'salt-beta' }
    });
    assert.strictEqual(v6OtherSubnet.status, 200);

    // Salted hash check: same IP under salt-alpha vs salt-beta creates two separate rows
    const beforeSaltCount = db.sqlite.prepare('SELECT COUNT(*) AS cnt FROM cart_rate_limits').get().cnt;
    await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        deviceId: 'dev_salt_checker',
        playerName: 'SaltUser',
        score: 300,
        durationMs: 5000
      }, { 'CF-Connecting-IP': '203.0.113.77' }),
      env: { DB: db, RATE_LIMIT_SALT: 'salt-one' }
    });
    await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'retro-blocks',
        deviceId: 'dev_salt_checker',
        playerName: 'SaltUser',
        score: 300,
        durationMs: 5000
      }, { 'CF-Connecting-IP': '203.0.113.77' }),
      env: { DB: db, RATE_LIMIT_SALT: 'salt-two' }
    });
    const afterSaltCount = db.sqlite.prepare('SELECT COUNT(*) AS cnt FROM cart_rate_limits').get().cnt;
    assert.strictEqual(afterSaltCount - beforeSaltCount, 2, 'Different RATE_LIMIT_SALT secrets must produce distinct IP hashes');
  });

  await runCheck('best_scores isolates colliding playerNames by deviceId and ranks exact achieved_at tiebreaks accurately', async () => {
    const db = createSqliteD1Adapter();
    const todayUtc = new Date().toISOString().slice(0, 10);

    // Player A achieves low score (100) at t=1000, then ties 5000 later at t=3000 (and repeats 5000 at t=4000)
    // Player B achieves 5000 earlier at t=2000 -> Player B MUST rank above Player A on tiebreak!
    // Player C also names themselves "Alex" with a different deviceId -> stays isolated!
    db.sqlite.prepare(
      'INSERT INTO best_scores (game_id, device_id, player_name, score, seed, achieved_at) VALUES (?, ?, ?, ?, ?, ?) ' +
      'ON CONFLICT(game_id, device_id) DO UPDATE SET player_name=excluded.player_name, score=excluded.score, seed=excluded.seed, achieved_at=excluded.achieved_at WHERE excluded.score > best_scores.score'
    ).run('neon-drift-3d', 'dev_player_a', 'Alex', 100, '2026-12-04', 1000);

    db.sqlite.prepare(
      'INSERT INTO best_scores (game_id, device_id, player_name, score, seed, achieved_at) VALUES (?, ?, ?, ?, ?, ?) ' +
      'ON CONFLICT(game_id, device_id) DO UPDATE SET player_name=excluded.player_name, score=excluded.score, seed=excluded.seed, achieved_at=excluded.achieved_at WHERE excluded.score > best_scores.score'
    ).run('neon-drift-3d', 'dev_player_b', 'Blake', 5000, todayUtc, 2000);

    db.sqlite.prepare(
      'INSERT INTO best_scores (game_id, device_id, player_name, score, seed, achieved_at) VALUES (?, ?, ?, ?, ?, ?) ' +
      'ON CONFLICT(game_id, device_id) DO UPDATE SET player_name=excluded.player_name, score=excluded.score, seed=excluded.seed, achieved_at=excluded.achieved_at WHERE excluded.score > best_scores.score'
    ).run('neon-drift-3d', 'dev_player_a', 'Alex', 5000, todayUtc, 3000);

    db.sqlite.prepare(
      'INSERT INTO best_scores (game_id, device_id, player_name, score, seed, achieved_at) VALUES (?, ?, ?, ?, ?, ?) ' +
      'ON CONFLICT(game_id, device_id) DO UPDATE SET player_name=excluded.player_name, score=excluded.score, seed=excluded.seed, achieved_at=excluded.achieved_at WHERE excluded.score > best_scores.score'
    ).run('neon-drift-3d', 'dev_player_a', 'Alex', 5000, todayUtc, 4000);

    // Colliding playerName "Alex" on a distinct device
    await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_player_c',
        playerName: 'Alex',
        score: 3200,
        durationMs: 25000,
        seed: todayUtc
      }, { 'CF-Connecting-IP': '203.0.113.10' }),
      env: { DB: db }
    });

    const allRes = await leaderboardGet({
      request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10`),
      env: { DB: db }
    });
    assert.strictEqual(allRes.status, 200);
    assert.strictEqual(allRes.headers.get('Cache-Control'), LEADERBOARD_CACHE_CONTROL);
    const allBody = await allRes.json();
    assert.strictEqual(allBody.mode, 'd1');
    assert.deepStrictEqual(
      allBody.entries.map(e => [e.playerName, e.score, e.createdAt]),
      [
        ['Blake', 5000, 2000],
        ['Alex', 5000, 3000],
        ['Alex', 3200, allBody.entries[2].createdAt]
      ]
    );

    // Daily scope + limit=999 clamping to 25
    await scoresPost({
      request: makePostRequest(`${PROD_ORIGIN}/api/scores`, {
        gameId: 'neon-drift-3d',
        deviceId: 'dev_player_d',
        playerName: 'Dana',
        score: 4500,
        durationMs: 30000,
        seed: todayUtc
      }, { 'CF-Connecting-IP': '203.0.113.11' }),
      env: { DB: db }
    });

    const dailyRes = await leaderboardGet({
      request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=neon-drift-3d&scope=daily&limit=999`),
      env: { DB: db }
    });
    assert.strictEqual(dailyRes.status, 200);
    const dailyBody = await dailyRes.json();
    assert.deepStrictEqual(
      dailyBody.entries.map(e => [e.playerName, e.score]),
      [['Dana', 4500], ['Alex', 3200]]
    );
    const lastSelect = db.executedQueries.filter(q => q.sql.startsWith('SELECT player_name, score')).pop();
    assert.strictEqual(lastSelect.params[lastSelect.params.length - 1], 25, 'limit=999 must clamp to 25');

    // Invalid gameId -> 400
    const badGameRes = await leaderboardGet({
      request: new Request(`${PROD_ORIGIN}/api/leaderboard?gameId=INVALID!`),
      env: { DB: db }
    });
    assert.strictEqual(badGameRes.status, 400);
  });

  await runCheck('wrangler.toml, shared/catalog-limits.json, _headers, _redirects & 404.html match production standards', async () => {
    const toml = fs.readFileSync(path.join(ROOT_DIR, 'wrangler.toml'), 'utf8');
    assert.ok(/pages_build_output_dir\s*=\s*"dist"/.test(toml));
    assert.ok(/compatibility_date\s*=\s*"2025-11-01"/.test(toml));
    assert.ok(!/\[observability/i.test(toml));
    assert.ok(!/r2_buckets/i.test(toml));
    assert.ok(!/â€”/.test(toml), 'wrangler.toml must have clean UTF-8 comments (no mojibake)');
    assert.ok(/^\[\[d1_databases\]\]/m.test(toml), 'wrangler.toml must actively declare [[d1_databases]]');
    assert.ok(/binding\s*=\s*"DB"/.test(toml) && /database_name\s*=\s*"nexoraplay-db"/.test(toml) && /migrations_dir\s*=\s*"migrations"/.test(toml));

    assert.strictEqual(Object.keys(catalogLimits.games).length, 16, 'shared/catalog-limits.json must define all 16 active games');
    for (const [id, cfg] of Object.entries(catalogLimits.games)) {
      assert.ok(cfg.maxScore > 0 && cfg.maxPps > 0, `Catalog limits for ${id} must define positive maxScore & maxPps`);
    }

    const headers = fs.readFileSync(path.join(ROOT_DIR, 'public/_headers'), 'utf8');
    assert.ok(!headers.includes('/manifest.json'), '_headers must remove duplicate /manifest.json rule');
    assert.ok(/\/vendor\/\*[\s\S]*?max-age=86400, stale-while-revalidate=604800/.test(headers), '_headers must lower unhashed /vendor/* cache TTL');
    assert.ok(!/\/vendor\/\*[\s\S]*?immutable/.test(headers.match(/\/vendor\/\*[\s\S]*?(?=\r?\n\r?\n|$)/)?.[0] || ''), '/vendor/* must not be immutable');
    assert.ok(/\/c\/\*[\s\S]*?X-Robots-Tag:\s*noindex,\s*nofollow/.test(headers), '_headers /c/* must enforce noindex, nofollow');

    const redirects = fs.readFileSync(path.join(ROOT_DIR, 'public/_redirects'), 'utf8');
    assert.ok(redirects.includes('/manifest.json') && redirects.includes('/manifest.webmanifest'), '_redirects must map /manifest.json -> /manifest.webmanifest');
    assert.ok(!/\/category\/(?:arcade|action|puzzle|racing)\s+301/i.test(redirects), 'Legacy game slugs must redirect to closest /game/<slug>, not generic /category/ soft-404s');
    assert.ok(redirects.includes('/cartridge/*') && redirects.includes('/index.html'), '_redirects must keep SPA 200 rewrite for /cartridge/*');

    const notFoundHtml = fs.readFileSync(path.join(ROOT_DIR, 'public/404.html'), 'utf8');
    assert.ok(notFoundHtml.includes('noindex, nofollow'), 'public/404.html must include noindex, nofollow');
    assert.ok(notFoundHtml.includes('target="_top"'), 'public/404.html home link must break out of iframes via target="_top"');
    assert.ok(!/portal\/main\.js/i.test(notFoundHtml) && !/Segoe UI/i.test(notFoundHtml));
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

  console.log(`\nSUMMARY: ${passed}/${passed} edge D1 API & configuration checks passed.`);
  process.exit(0);
} catch (err) {
  console.error('\nEdge D1 API verification suite FAILED.');
  process.exit(1);
}
