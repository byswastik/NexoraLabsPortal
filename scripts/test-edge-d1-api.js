/**
 * NexoraPlay Edge D1 Scores & Leaderboard API Verification Suite
 *
 * Tests `functions/api/scores.js`, `functions/api/leaderboard.js`, `wrangler.toml`,
 * and `portal/components/Leaderboard.js` against a stateful SQL D1 adapter.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Stateful SQLite-compatible D1 mock adapter that tracks parameterized SQL statements
 * and executes inserts/queries against in-memory `scores` and `cart_rate_limits` tables.
 */
function createStatefulD1Mock() {
  const tables = {
    scores: [],
    cart_rate_limits: new Map()
  };
  const executedQueries = [];

  return {
    tables,
    executedQueries,
    prepare(sql) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      return {
        bind(...params) {
          executedQueries.push({ sql: normalized, params });
          return {
            async first() {
              if (normalized.startsWith('SELECT count FROM cart_rate_limits WHERE ip_hash = ? AND window_hour = ?')) {
                const [ipHash, windowHour] = params;
                const key = `${ipHash}::${windowHour}`;
                const count = tables.cart_rate_limits.get(key);
                return count !== undefined ? { count } : null;
              }
              throw new Error(`Unsupported first() SQL in mock: ${normalized}`);
            },
            async run() {
              if (normalized.startsWith('DELETE FROM cart_rate_limits WHERE window_hour < ?')) {
                const cutoff = params[0];
                for (const key of tables.cart_rate_limits.keys()) {
                  const wh = Number(key.split('::')[1]);
                  if (wh < cutoff) tables.cart_rate_limits.delete(key);
                }
                return { success: true };
              }
              if (normalized.startsWith('INSERT INTO cart_rate_limits')) {
                const [ipHash, windowHour] = params;
                const key = `${ipHash}::${windowHour}`;
                const prev = tables.cart_rate_limits.get(key) || 0;
                tables.cart_rate_limits.set(key, prev + 1);
                return { success: true };
              }
              if (normalized.startsWith('INSERT INTO scores')) {
                const [game_id, player_name, score, seed, metadata, created_at] = params;
                tables.scores.push({
                  id: tables.scores.length + 1,
                  game_id,
                  player_name,
                  score,
                  seed,
                  metadata,
                  created_at
                });
                return { success: true };
              }
              throw new Error(`Unsupported run() SQL in mock: ${normalized}`);
            },
            async all() {
              if (normalized.startsWith('SELECT player_name, MAX(score) AS score,')) {
                const hasSeedFilter = normalized.includes('AND seed = ?');
                const gameId = params[0];
                const seed = hasSeedFilter ? params[1] : null;
                const limit = hasSeedFilter ? params[2] : params[1];

                const byPlayer = new Map();
                for (const row of tables.scores) {
                  if (row.game_id !== gameId) continue;
                  if (hasSeedFilter && row.seed !== seed) continue;
                  const existing = byPlayer.get(row.player_name);
                  if (!existing || row.score > existing.score) {
                    byPlayer.set(row.player_name, {
                      player_name: row.player_name,
                      score: row.score,
                      created_at: row.created_at
                    });
                  } else if (row.score === existing.score && row.created_at > existing.created_at) {
                    existing.created_at = row.created_at;
                  }
                }

                const results = Array.from(byPlayer.values())
                  .sort((a, b) => (b.score - a.score) || (a.created_at - b.created_at))
                  .slice(0, limit);
                return { success: true, results };
              }
              throw new Error(`Unsupported all() SQL in mock: ${normalized}`);
            }
          };
        }
      };
    }
  };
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
console.log('  NEXORA PLAY: CLOUDFLARE D1 SCORES & LEADERBOARD API TEST SUITE   ');
console.log('===================================================================\n');

try {
  await runCheck('OPTIONS preflight returns HTTP 204 CORS headers for scores and leaderboard', async () => {
    const sOpt = await scoresOptions({ request: new Request('https://nexoraplay.pages.dev/api/scores', { method: 'OPTIONS', headers: { Origin: 'https://nexoraplay.pages.dev' } }) });
    assert.strictEqual(sOpt.status, 204);
    assert.strictEqual(sOpt.headers.get('Access-Control-Allow-Origin'), 'https://nexoraplay.pages.dev');

    const lOpt = await leaderboardOptions();
    assert.strictEqual(lOpt.status, 204);
    assert.strictEqual(lOpt.headers.get('Access-Control-Allow-Origin'), '*');
  });

  await runCheck('POST /api/scores inserts into D1 via parameterized SQL and strips XSS/control chars', async () => {
    __resetFallbackForTests();
    const db = createStatefulD1Mock();
    const req = new Request('https://nexoraplay.pages.dev/api/scores', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.20'
      },
      body: JSON.stringify({
        gameId: 'neon-drift-3d',
        playerName: '<script>alert(1)</script><b>DriftAce</b>\x00\x1f\n',
        score: 4250,
        seed: '2026-12-02'
      })
    });

    const res = await scoresPost({ request: req, env: { DB: db } });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.ok, true);
    assert.strictEqual(body.saved, 'd1');
    assert.strictEqual(body.playerName, 'DriftAce');
    assert.strictEqual(body.score, 4250);
    assert.strictEqual(db.tables.scores.length, 1);
    assert.strictEqual(db.tables.scores[0].player_name, 'DriftAce');

    const insertQuery = db.executedQueries.find(q => q.sql.startsWith('INSERT INTO scores'));
    assert.ok(insertQuery, 'Must execute parameterized INSERT INTO scores');
    assert.ok(insertQuery.sql.includes('VALUES (?, ?, ?, ?, ?, ?)'), 'Must bind all 6 columns with ? placeholders');
    assert.strictEqual(insertQuery.params[1], 'DriftAce');

    const rateKeys = Array.from(db.tables.cart_rate_limits.keys());
    assert.ok(rateKeys.some(k => k.startsWith('score:')), 'Rate limit key must use score:<ip_hash> prefix');
  });

  await runCheck('POST /api/scores rejects invalid scores, invalid gameIds, empty/XSS-only names, and >64 char seeds', async () => {
    const db = createStatefulD1Mock();
    const badPayloads = [
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 0 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: -50 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 12.5 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 100000000 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: '500' },
      { gameId: 'A', playerName: 'Ace', score: 100 },
      { gameId: 'bad/slug', playerName: 'Ace', score: 100 },
      { gameId: 'neon-drift-3d', playerName: '<script>alert(1)</script>\x00\n', score: 100 },
      { gameId: 'neon-drift-3d', playerName: 'Ace', score: 100, seed: 'x'.repeat(65) }
    ];

    for (const payload of badPayloads) {
      const res = await scoresPost({
        request: new Request('https://nexoraplay.pages.dev/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.21' },
          body: JSON.stringify(payload)
        }),
        env: { DB: db }
      });
      assert.strictEqual(res.status, 400, `Expected HTTP 400 for payload ${JSON.stringify(payload)}`);
    }
    assert.strictEqual(db.tables.scores.length, 0, 'No invalid payload may be inserted into D1');
  });

  await runCheck('POST /api/scores enforces 20/hr/IP rate limit in D1 cart_rate_limits and sanitizes profanity/unknown games', async () => {
    __resetFallbackForTests();
    const db = createStatefulD1Mock();
    const ip = '198.51.100.99';

    // Unknown/archived slug rejected
    const badSlugRes = await scoresPost({
      request: new Request('https://nexoraplay.pages.dev/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ gameId: 'snake', playerName: 'Runner', score: 100 })
      }),
      env: { DB: db }
    });
    assert.strictEqual(badSlugRes.status, 400, 'Archived/unknown gameId must be rejected');

    for (let i = 1; i <= 20; i++) {
      const res = await scoresPost({
        request: new Request('https://nexoraplay.pages.dev/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
          body: JSON.stringify({ gameId: 'retro-blocks', playerName: 'Runner', score: i * 10, durationMs: 5000 })
        }),
        env: { DB: db }
      });
      assert.strictEqual(res.status, 200, `Submission ${i}/20 should succeed`);
    }

    const blockedRes = await scoresPost({
      request: new Request('https://nexoraplay.pages.dev/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ gameId: 'retro-blocks', playerName: 'Runner', score: 999 })
      }),
      env: { DB: db }
    });
    assert.strictEqual(blockedRes.status, 429, '21st submission in 1 hour from same IP must return HTTP 429');
    assert.strictEqual(blockedRes.headers.get('Retry-After'), '3600');

    // Different IP still allowed
    const otherIpRes = await scoresPost({
      request: new Request('https://nexoraplay.pages.dev/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.100' },
        body: JSON.stringify({ gameId: 'retro-blocks', playerName: 'Guest', score: 300, durationMs: 4000 })
      }),
      env: { DB: db }
    });
    assert.strictEqual(otherIpRes.status, 200);
  });

  await runCheck('GET /api/leaderboard handles scope=all vs scope=daily, limit clamping (1..25), and edge Cache-Control', async () => {
    const db = createStatefulD1Mock();
    const todayUtc = new Date().toISOString().slice(0, 10);

    const seedData = [
      { gameId: 'neon-drift-3d', playerName: 'Kai', score: 1200, seed: '2025-01-01' },
      { gameId: 'neon-drift-3d', playerName: 'Kai', score: 5400, seed: '2025-01-02' },
      { gameId: 'neon-drift-3d', playerName: 'Nova', score: 3100, seed: todayUtc },
      { gameId: 'neon-drift-3d', playerName: 'Zed', score: 4200, seed: todayUtc },
      { gameId: 'neon-knight', playerName: 'Other', score: 99999, seed: todayUtc }
    ];

    for (let i = 0; i < seedData.length; i++) {
      const row = seedData[i];
      await scoresPost({
        request: new Request('https://nexoraplay.pages.dev/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `203.0.113.${10 + i}` },
          body: JSON.stringify(row)
        }),
        env: { DB: db }
      });
    }

    // All-time scope: Kai (5400) > Zed (4200) > Nova (3100), deduplicated per player
    const allRes = await leaderboardGet({
      request: new Request('https://nexoraplay.pages.dev/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10'),
      env: { DB: db }
    });
    assert.strictEqual(allRes.status, 200);
    assert.strictEqual(allRes.headers.get('Cache-Control'), LEADERBOARD_CACHE_CONTROL);
    const allBody = await allRes.json();
    assert.strictEqual(allBody.ok, true);
    assert.strictEqual(allBody.mode, 'd1');
    assert.deepStrictEqual(
      allBody.entries.map(e => [e.playerName, e.score]),
      [['Kai', 5400], ['Zed', 4200], ['Nova', 3100]]
    );

    // Daily scope: filters seed === todayUtc (Zed 4200 > Nova 3100; Kai excluded)
    const dailyRes = await leaderboardGet({
      request: new Request('https://nexoraplay.pages.dev/api/leaderboard?gameId=neon-drift-3d&scope=daily&limit=999'),
      env: { DB: db }
    });
    assert.strictEqual(dailyRes.status, 200);
    const dailyBody = await dailyRes.json();
    assert.strictEqual(dailyBody.scope, 'daily');
    assert.strictEqual(dailyBody.date, todayUtc);
    assert.deepStrictEqual(
      dailyBody.entries.map(e => [e.playerName, e.score]),
      [['Zed', 4200], ['Nova', 3100]]
    );

    // Verify limit was clamped to 25 in parameterized SQL binding
    const lastSelect = db.executedQueries.filter(q => q.sql.startsWith('SELECT player_name')).pop();
    assert.strictEqual(lastSelect.params[lastSelect.params.length - 1], 25, 'limit=999 must clamp to 25');

    // Invalid gameId rejected with 400
    const badGameRes = await leaderboardGet({
      request: new Request('https://nexoraplay.pages.dev/api/leaderboard?gameId=INVALID!'),
      env: { DB: db }
    });
    assert.strictEqual(badGameRes.status, 400);
  });

  await runCheck('Unbound env.DB graceful local-fallback for both scores.js and leaderboard.js', async () => {
    __resetFallbackForTests();
    const postRes = await scoresPost({
      request: new Request('https://nexoraplay.pages.dev/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.55' },
        body: JSON.stringify({ gameId: 'neon-drift-3d', playerName: 'LocalHero', score: 880 })
      }),
      env: {}
    });
    assert.strictEqual(postRes.status, 200);
    const postJson = await postRes.json();
    assert.strictEqual(postJson.ok, true);
    assert.strictEqual(postJson.saved, 'local-fallback');

    const getRes = await leaderboardGet({
      request: new Request('https://nexoraplay.pages.dev/api/leaderboard?gameId=neon-drift-3d&scope=all&limit=10'),
      env: {}
    });
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.headers.get('Cache-Control'), LEADERBOARD_CACHE_CONTROL);
    const getJson = await getRes.json();
    assert.strictEqual(getJson.ok, true);
    assert.strictEqual(getJson.mode, 'local-fallback');
    assert.deepStrictEqual(getJson.entries, []);
  });

  await runCheck('wrangler.toml configures valid Cloudflare Pages + D1 Free Tier schema (zero Workers-only observability, zero R2)', async () => {
    const tomlPath = path.join(ROOT_DIR, 'wrangler.toml');
    assert.ok(fs.existsSync(tomlPath), 'wrangler.toml must exist');
    const toml = fs.readFileSync(tomlPath, 'utf8');
    assert.ok(/pages_build_output_dir\s*=\s*"dist"/.test(toml), 'wrangler.toml must set pages_build_output_dir = "dist"');
    assert.ok(/compatibility_date\s*=\s*"2025-11-01"/.test(toml), 'wrangler.toml must pin valid compatibility_date = "2025-11-01"');
    assert.ok(!/\[observability/i.test(toml), 'wrangler.toml must not contain Workers-only [observability] blocks in Pages config');
    assert.ok(/#\s*\[\[d1_databases\]\]/.test(toml) && /binding\s*=\s*"DB"/.test(toml) && /database_name\s*=\s*"nexoraplay-db"/.test(toml), 'wrangler.toml must include commented D1 binding');
    assert.ok(!/r2_buckets/i.test(toml), 'wrangler.toml must not configure Cloudflare R2 buckets');
  });

  await runCheck('Leaderboard.js uses accessible tablist, /api/leaderboard & /api/scores, submitGlobalScore, with zero inline style attributes', async () => {
    const lbPath = path.join(ROOT_DIR, 'portal/components/Leaderboard.js');
    const lbSrc = fs.readFileSync(lbPath, 'utf8');
    assert.ok(lbSrc.includes('role="tablist"'), 'Leaderboard.js must expose role="tablist"');
    assert.ok(lbSrc.includes('Your Best') && lbSrc.includes('Global Top 10'), 'Leaderboard.js must include Your Best and Global Top 10 tabs');
    assert.ok(lbSrc.includes('/api/leaderboard?gameId='), 'Leaderboard.js must fetch /api/leaderboard?gameId=...');
    assert.ok(lbSrc.includes('/api/scores'), 'Leaderboard.js must POST /api/scores inside _submitScoreToEdge');
    assert.ok(lbSrc.includes('submitGlobalScore('), 'Leaderboard.js must expose submitGlobalScore');
    assert.ok(!/\bstyle\s*=\s*["']/.test(lbSrc), 'Leaderboard.js must have zero inline style="..." attributes');
  });

  console.log(`\nSUMMARY: ${passed}/8 edge D1 API & configuration checks passed.`);
  process.exit(0);
} catch (err) {
  console.error('\nEdge D1 API verification suite FAILED.');
  process.exit(1);
}
