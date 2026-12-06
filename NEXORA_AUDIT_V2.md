# NexoraPlay Complete Multi-Domain Audit, Root-Cause Bible & Anti-Poki Blueprint (`v2.0`)

> **Who This Document Is Written For (Read First!):**
> This report is written in **plain, step-by-step "teach a smart 12-year-old or autonomous AI engineer" language** so you—or any AI coding agent reading this—can fix **every single bug, architectural bottleneck, UX friction point, psychological conversion killer, revenue gap, legal/trademark exposure, and competitive weakness** across `c:\AntigravityProjects\NexoraLabsPortal` **without accidentally breaking tests or introducing regressions.**
>
> Every single defect listed below includes:
> 1. **Plain-English Explanation ("What is happening right now?")**
> 2. **Why It Matters ("How does a player, hacker, crawler, or lawyer break this?")**
> 3. **Exact File Path & Line Reference** (100% directly observed in the live codebase)
> 4. **Concrete Before → After Fix Blueprint**
> 5. **Regression Trap to Avoid**
> 6. **How to Verify the Fix**

---

## PART 1 — Executive Verdict & Verified System Snapshot

### 1.1 Bottom-Line Verdict (Brutal Multi-Domain Honesty)

**Is NexoraPlay currently "production-grade ready to beat Poki"?**
**No — not yet.** It sits in an instructive middle ground:
- **What is genuinely impressive:** Clean CSS Cascade Layers architecture (`@layer` with zero `!important` in layout CSS), responsive `Sunlit Playground` / `Midnight OLED` dual-theme foundation, offline-first Three.js `.glb` + PixiJS v8 + Rapier2D browser tech experiments, genuine client-side URL ghost/challenge encoding (`< 1,800` chars), real local 2-player chess and split-court tennis, and clean intention around zero pop-up ads on a `$0.00/mo` Cloudflare Pages stack.
- **Why it would fail in real production / fail to grow past Poki today:** The project suffers from **High-Effort Local Complexity + Unclosed End-to-End Loops**. Hundreds of hours were invested in building custom 1,238-line crypto tamper verification, 200 KB SDKs, and 40+ test files—**while critical first-order links remain disconnected or broken**:
  1. **Zero live database / revenue loop:** Cloudflare D1 is commented out in `wrangler.toml` (APIs return fake HTTP `200 local-fallback`), and every affiliate/checkout link in `monetization.config.js` is either empty or an un-tracked homepage URL (`$0.00` revenue).
  2. **Broken core game telemetry & strict-mode crashes:** `Touge Legends 3D` (flagship `#1`) sends un-nonced `postMessage` payloads that the portal drops on the floor (`0` scores, `0` XP, broken `NextGameDrawer`); `LevelUpModal.js` throws a strict-mode `TypeError` (`this.element.parentNode = document.body`); `Prism Logic` passes positional arguments to an options-object API; `Aegis Rampart` passes an object as `gameId`.
  3. **Severe UX & Psychological Friction:** A blocking Cookie Consent banner sits over the homepage when zero tracking cookies/ads exist; `"16 games"` is plastered across search bars, command palettes, footers, 404 pages, and translations (scarcity framing); thumbnails show chopped HTML button chrome; `.webm` hover clips replay Start Menu modals; mobile headers hide Language, Quests, Audio, and Shuffle (`<640px`); `fullscreen-prompt` covers top-right game HUDs; and 4 games render duplicate overlapping virtual touch pads.
  4. **Trademark & Legal Contradictions:** Game `<title>` tags and copy use protected third-party trademarks (`Tetris`, `OutRun`, `Retro Bowl`, `Level Devil`, `Hoplite`), guaranteeing rejection on Poki/CrazyGames/GamePix syndication and creating DMCA exposure; meanwhile `generate-seo.js` contradicts `Legal.js` on domain, email, and advertising claims.
  5. **False Security Green from Mocked Tests & Dead Bloat:** `1.76 MB` unused `rapier3d-compat.mjs`, `94.3 KB` unused shared JS modules (`nexora-audio.js`, `nexora-juice.js`, `nexora-touch.js`), `770 KB` wasted PWA install icons/`og-image.png`, `4.48 MiB` `_archive/`, `14.02 MiB` visual screenshots (with 18 obsolete files), and CI skipping deep Playwright & mutation gates.

### 1.2 Observed Command Baseline & Repo Size Census

| Check / Directory | Observed Result in Current Session | Key Forensic Takeaway |
| :--- | :--- | :--- |
| `npm run test:fast` | Exited `0` (564 checks in `scripts/test-codebase.js` + router, tamper, fuzzy search, monetization, syndicate export, edge D1 tests) | Fast checks pass via mocks while `LevelUpModal` crash, `neon-drift-3d` dropped scores, & `Home.js` param bugs slipped through. |
| `node scripts/test-games-qa.js` | Exited `0` | Passed while `neon-drift-3d` score submission & `laser-path` args failed silently. |
| `node scripts/test-game-feel.js --strict` | Exited `0` (`Tier 1: 112/112`, `Tier 2: 10/10`, `Tier 3: 10/10`, `Tier 4: 5/5`, `Total: 137`, `16/16 S-TIER`, `0.66s`) | Regex/AST static heuristic — cannot catch dual virtual pads, dual physics engines, or dropped nonces. |
| `npm run test:mutation` | Exited `0` (`10/10 MUTANTS KILLED`, `100%`) | Strong on its 10 target invariants, **not wired into `.github/workflows/ci.yml`**. |
| `games/active/` | `22 files`, `1.30 MiB` (`16` titles) | Slim per-game footprint, bloated by inline HTML/CSS/JS duplication & dual physics engines. |
| `public/vendor/` | `5 files`, `4.70 MiB` (`GLTFLoader.js`, `pixi.min.mjs`, `rapier2d-compat.mjs`, `rapier3d-compat.mjs`, `three.module.min.js`) | `1.76 MB` `rapier3d-compat.mjs` is completely unused by any game yet downloaded by Offline Vault. |
| `public/previews/` | `16 files`, `3.49 MiB` | `.webm` clips include Start Menu UI instead of live gameplay frames. |
| `dist/` | `470 files`, `24.77 MiB` | Leaks `games/templates/` into production (`dist/games/templates/`) + duplicates `manifest.json` & `manifest.webmanifest`. |
| `dist-syndicate/` | `36 files`, `14.87 MiB` | Packs ~`470 KB` of unused `games/shared/` files into every ZIP; blocked by trademarked `<title>`s. |
| `visual-audit-results/` | `34 files`, `14.02 MiB` | Contains `18` leftover screenshots from scrapped themes (`neon-cyan`, `synthwave-pink`, `matrix-green`). |
| `_archive/` & `docs/` | `222 files` (`4.48 MiB`) + `122 files` (`4.17 MiB`) | Contradictory docs (`nexoraplay.com`, `50 games`, scrapped Neon theme checklists). |

### 1.3 Multi-Domain Health Scorecard

| Domain | Current Grade | Core Verdict | Top Blockers |
| :--- | :---: | :--- | :--- |
| **1. Edge Backend & Cloud Security** | **D+** | Architecture right, wiring & integrity broken | Unbound D1 returning `200`, non-atomic rate limit, worker OOM `req.text()`, `1yr immutable` abusive UGC cache, skippable `durationMs` |
| **2. Portal Core & Bug Stability** | **C-** | Clean router & storage ideas, P0 bugs live | `LevelUpModal` TypeError, `neon-drift-3d` dropped scores, `laser-path` arg swap, `ShareCard` wrong class `.visible` |
| **3. Game Engines & Mobile Feel** | **C** | Strong juice/2D canvas ambition, fragmented execution | 4 games double virtual pads, `draw-to-smash` runs Matter+Rapier simultaneously, `water-sort` 0 colorblind cues |
| **4. UI/UX, Accessibility & i18n** | **C+** | Zero `!important`, good FocusTrap foundation | Hides key controls `<640px`, blinding white bar in Cinema Mode, English strings in Header/i18n, `"16 games"` badge clutter |
| **5. Cognitive Psychology & Fun** | **D** | Friction kills "Instant Fun" dopamine loop | ConsentBanner on landing page, 2-step menu wall before play, `QuestManager` broken genre matching & toy rewards |
| **6. Business, $0 Revenue & Legal** | **F** | `$0.00` wired + urgent trademark/policy liabilities | Protected trademarks (`Tetris`, `OutRun`, `Retro Bowl`, `Hoplite`, `Level Devil`), empty checkout URLs, contradicting Privacy pages |
| **7. Test Integrity & CI Hygiene** | **C** | Real Playwright suites exist alongside mock theater | `ci.yml` skips mutation & flagship checks; self-mocks hide DOM crashes; dead `/api/telemetry` expectations |

---

## PART 2 — Backend, Cloudflare Workers, D1 & Edge Security Audit

Imagine your backend is the security guard + scoreboard keeper at an arcade. Right now, the guard doesn't have a notebook (D1 is disconnected), says *"Yep, wrote it down!"* (`HTTP 200`) even when throwing the paper away, and locks every guest-uploaded poster inside a glass case for 1 year (`immutable`) where even the owner can't take down a bad poster.

### Issue B1 — Unbound Cloudflare D1 Database & Dishonest `HTTP 200` Fallbacks
- **Exact Files & Lines:**
  - `wrangler.toml:8-15` (commented out `# [[d1_databases]]`, `database_id = "<REPLACE_WITH_D1_DATABASE_ID>"`, UTF-8 mojibake comment `â€”` on line 8)
  - `functions/api/scores.js:270-306`
  - `functions/api/leaderboard.js:54-92`
  - `public/_routes.json:1-5`
- **What Happens Right Now:**
  - Because `[[d1_databases]]` is commented out in `wrangler.toml`, `context.env.DB` is `undefined` in production!
  - When a player finishes a game and `POST /api/scores` runs (`scores.js:270-306`), or loads `GET /api/leaderboard` (`leaderboard.js:54-92`), the server returns **`HTTP 200 OK`** with `{ ok: true, saved: 'local-fallback' }` or `{ ok: true, mode: 'local-fallback', entries: [] }`!
  - Contrast that with `functions/api/cart/[[id]].js:284-294`, which honestly returns **`HTTP 503` `{ ok: false, fallback: true }`**.
- **Why It Matters:**
  - Returning `200 OK` when persistence failed **violates HTTP semantics**, hides production outages from monitoring, and tricks client UI/Service Workers/analytics into thinking global scores saved when nothing was stored (`Rule 4: Zero Deceptive UI Theatre`).
- **Exact Fix (`BEFORE` -> `AFTER`):**
  1. Provision D1 (`npx wrangler d1 create nexoraplay-db`), apply `migrations/0001_cartridges_and_scores.sql`, `0002`, and new `0003` (see B4), and update **`wrangler.toml`**:
     ```toml
     # BEFORE (wrangler.toml:8-15)
     # Global Leaderboards (â€” optional; gracefully falls back when unbound)
     # [[d1_databases]]
     # binding = "DB"
     # database_name = "nexoraplay-db"
     # database_id = "<REPLACE_WITH_D1_DATABASE_ID>"

     # AFTER
     [[d1_databases]]
     binding = "DB"
     database_name = "nexoraplay-db"
     database_id = "<REAL_D1_UUID_FROM_WRANGLER>"
     ```
  2. Update `functions/api/scores.js` & `functions/api/leaderboard.js` so unbound `DB` returns **`503 Service Unavailable`** with `Cache-Control: no-store` (unless explicit `ALLOW_EPHEMERAL_FALLBACK === 'true'` in test harnesses):
     ```js
     // AFTER (functions/api/scores.js & leaderboard.js)
     const allowFallback = context?.env?.ALLOW_EPHEMERAL_FALLBACK === 'true';
     if (!db && !allowFallback) {
       return jsonResponse(
         { ok: false, fallback: true, error: 'Global leaderboard D1 binding is not configured.' },
         503,
         { 'Cache-Control': 'no-store' }
       );
     }
     ```
  3. Also remove `/api/telemetry` mocks from `vite.config.js:104-109` and `tests/test-domain39-cwv-bundle.js:59`, since `analytics.js:117-136` intentionally runs locally (`telemetryEndpoint = null`) and no `functions/api/telemetry.js` exists.
- **Regression Trap:** `scripts/test-edge-d1-api.js` likely tests unbound `DB` fallback behavior! Keep `ALLOW_EPHEMERAL_FALLBACK === 'true'` ONLY for explicit env-flagged tests OR update `test-edge-d1-api.js` to assert `503` when `DB` is unbound and `ALLOW_EPHEMERAL_FALLBACK` is unset.

---

### Issue B2 — Non-Atomic Rate Limit Race, Missing Origin Rejection, and Weak IP Privacy
- **Exact Files & Lines:**
  - `functions/api/scores.js:39-51` (`isAllowedOrigin`), `110-164` (`checkAndIncrementScoreRateLimit`), `120-134`
  - `functions/api/cart/[[id]].js:141-171` (`checkAndIncrementRateLimit`)
- **What Happens Right Now:**
  1. `isAllowedOrigin(req)` in `scores.js:41` returns `true` when `!origin`: **`if (!origin) return true;`** — any `curl` script, headless bot, or native program without an `Origin` header passes origin checks effortlessly!
  2. Both `scores.js:120-134` and `cart/[[id]].js:152-166` check rate limits using **two separate SQL queries**: first `SELECT count FROM cart_rate_limits`, then check `if (current >= MAX)`, then `INSERT ... ON CONFLICT DO UPDATE SET count = count + 1`. Two parallel `Promise.all(fetch)` requests read `count = 4`, both pass `< 5`, and both write — bypassing the cap.
  3. IP hashing uses `sha256Base64Url("nx-ip:${ip}:${windowHour}", 24)` — a public static prefix (`"nx-ip:"`), meaning every one of the 4.29 billion IPv4 addresses can be reversed in minutes by brute force if D1 leaks, AND IPv6 abusers rotate `/128` suffixes inside the same `/64` allocation to bypass limits infinitely!
- **Exact Fix (`AFTER`):**
  1. Normalize IPv6 to `/64` prefix + use server secret salt `context?.env?.RATE_LIMIT_SALT` (via `wrangler secret put`):
     ```js
     function normalizeIpForRateLimit(ip) {
       const raw = String(ip || '127.0.0.1').trim();
       if (!raw.includes(':')) return raw; // IPv4
       // Truncate IPv6 to /64 subnet prefix so users can't rotate SLAAC interface IDs
       return raw.split(':').slice(0, 4).join(':') + '::/64';
     }
     ```
  2. Replace read-then-write with **single atomic D1 `RETURNING`** statement:
     ```sql
     INSERT INTO cart_rate_limits (ip_hash, window_hour, count)
     VALUES (?, ?, 1)
     ON CONFLICT(ip_hash, window_hour)
     DO UPDATE SET count = count + 1
     WHERE cart_rate_limits.count < ?
     RETURNING count;
     ```
     Wait: in SQLite `ON CONFLICT DO UPDATE ... WHERE` skips updating when `count >= MAX`, so `RETURNING count` returns **0 rows (`null`)** when rate-limited! One round trip, **zero race conditions**, and `count` stops growing at `MAX`.
  3. On `POST /api/scores` and `POST /api/cart`, reject missing `Origin` in production (`if (!origin) return allowLocalDev ? false : false;` — browsers ALWAYS send `Origin` on `POST` fetches; verify `Sec-Fetch-Site === 'same-origin'` as belt-and-suspenders, allowing explicit test harnesses only when `!req.headers.get('CF-Connecting-IP')` AND explicit dev flag).

---

### Issue B3 — Score API Anti-Cheat Bypassed by Simply Omitting `durationMs`
- **Exact Files & Lines:**
  - `functions/api/scores.js:16-33` (`GAME_SCORE_CEILINGS`), `229-234` (`durationMs` check)
- **What Happens Right Now:**
  - Look at `scores.js:229-234`: the server checks `durationMs >= 1500` **ONLY if `parsed.durationMs !== undefined`**! An attacker simply sends `POST /api/scores` with `{ gameId: "neon-drift-3d", playerName: "Pro", score: 250000 }` and **leaves out `durationMs`** — the server accepts it cleanly!
  - Furthermore, `GAME_SCORE_CEILINGS` (`16` games) and `https://nexoraplay.pages.dev` are hardcoded separately inside `scores.js:16-33`, `portal/metadata/games-db.js`, and `portal/utils/cryptoVerify.js` — guaranteed drift if a 17th game is added or score scales change.
  - Also, no server-issued run session exists: anyone can send unlimited fake scores via `fetch('/api/scores')`.
- **Exact Fix (`AFTER`):**
  1. Require `durationMs` (positive integer `>= 1500`, `<= 86400000`) AND per-game **maximum points-per-second rate** (`MAX_PPS_BY_GAME`) — e.g., `neon-drift-3d` max ~`120 pts/sec`, so `score: 250000` requires at least `~35 minutes`, rejecting 2-second forged runs even if under ceiling!
  2. Add lightweight `$0`-cost **HMAC Run Token (`POST /api/run/start` or issued in `/api/leaderboard` / client bootstrap)** signed with `env.RUN_HMAC_SECRET` (`{ gameId, deviceId, startedAt, jti }`):
     - When `POST /api/scores` receives `{ runToken, score, telemetryDigest }`, the Worker verifies signature + checks `(Date.now() - startedAt) >= Math.max(1500, score / maxPps * 1000)` + marks `jti` used (replay protection in `run_tokens` table pruned hourly)!
  3. Extract `shared/catalog-limits.json` imported by both `portal/metadata/games-db.js`, `portal/utils/cryptoVerify.js`, and `functions/api/scores.js` (single source of truth).

---

### Issue B4 — Leaderboard Identity Collisions, Wrong Tie-Breaker, Unindexed Full-Table Scan & UTC Timezone Split
- **Exact Files & Lines:**
  - `migrations/0001_cartridges_and_scores.sql:1-34` & `0002_scores_indexes_and_integrity.sql:1-7`
  - `functions/api/leaderboard.js:76-92`
- **What Happens Right Now:**
  - `leaderboard.js:76-92` runs `SELECT player_name, MAX(score) AS score, MIN(created_at) AS created_at FROM scores WHERE game_id = ? GROUP BY player_name ORDER BY score DESC, created_at ASC`.
  - **Four bugs in one SQL query:**
    1. **Identity Theft / Collision:** Anyone submitting `player_name = "Swastik"` merges into the same row! Worse, if a real `"Swastik"` scores `500`, an impersonator can't lower `"Swastik"`, OR can claim their score on the shared name.
    2. **Wrong Tie-Breaker:** `MIN(created_at)` picks the timestamp of that player's **very first low score** (say `10 pts` on Monday), NOT the timestamp when they achieved their `MAX(score)` (`9,000 pts` on Friday)! So an older newbie beats a newer player in every tie.
    3. **Table Scan Cost on D1 Free Tier:** `GROUP BY player_name` scans every historical score row for that game (burning D1's `5M row reads/day` quota as scores accumulate).
    4. **Daily Leaderboard Midnight Confusion:** `todayUtc` flips at `00:00 UTC` (`05:30 IST`, `19:00 EST`), splitting evening gaming sessions into two different daily boards with zero countdown UI in `Leaderboard.js`.
- **Exact Fix (`migrations/0003_best_scores_and_moderation.sql` + `leaderboard.js`):**
  ```sql
  CREATE TABLE IF NOT EXISTS best_scores (
    game_id TEXT NOT NULL,
    device_id TEXT NOT NULL,
    player_name TEXT NOT NULL,
    score INTEGER NOT NULL,
    seed TEXT DEFAULT '',
    achieved_at INTEGER NOT NULL,
    PRIMARY KEY (game_id, device_id)
  );
  CREATE INDEX IF NOT EXISTS idx_best_scores_board
    ON best_scores (game_id, score DESC, achieved_at ASC);
  ```
  - Upsert via `INSERT INTO best_scores (...) ON CONFLICT(game_id, device_id) DO UPDATE SET score = excluded.score, player_name = excluded.player_name, achieved_at = excluded.achieved_at WHERE excluded.score > best_scores.score`.
  - Reads become an **exact index range scan of `<= 25` rows (`LIMIT ?`)**, cutting D1 row reads by **100x+** and fixing tie-breaking! Add `Next daily reset in HH:MM` countdown in `Leaderboard.js`.

---

### Issue B5 — Cartridge Worker OOM DoS, Unindexed `COUNT(*)`, Hash Collisions & "1-Year Immutable Poisoning"
- **Exact Files & Lines:**
  - `functions/api/cart/[[id]].js:117-139` (`validateEdgeCartridgeHtml`), `270` (`Cache-Control: public, max-age=31536000, immutable`), `297-300` (`await req.text()`), `333 & 357` (`id = sha256Base64Url(..., 12)` + `INSERT OR IGNORE`), `346` (`SELECT COUNT(*)`)
  - `functions/c/[[id]].js:31-126`
- **What Happens Right Now:**
  1. **Memory / OOM DoS (`L297`):** `const rawBody = await req.text()` buffers the ENTIRE HTTP request body into Cloudflare Worker RAM (128 MB hard isolate limit!) *before* checking size at `L299`. Sending a 100 MB payload crashes the isolate.
  2. **Unbounded Full-Table Scan on Upload (`L346`):** `SELECT COUNT(*) AS cnt FROM cartridges` scans the whole table before every insert.
  3. **72-bit Collision & Rate-Limit Waste (`L333, 357`):** `id` is 12 Base64URL chars (`72` bits; `INSERT OR IGNORE` silently ignores duplicate HTML or hash collision *after* already incrementing the uploader's hourly rate limit!).
  4. **Weak Edge Validation + Same-Origin Phishing & Legal Hazard (`L117-139, 270`):** `validateEdgeCartridgeHtml` only blocks `<base>` and `<meta refresh>`. It allows external `<link rel="stylesheet" href="https://evil.com/steal">`, `<form action="https://evil.com/phish">`, etc., relying solely on client-side `CartridgePlay.js` stripping. Worse: **`Cache-Control: public, max-age=31536000, immutable` (`L270`)** locks every published cartridge at Cloudflare CDN POPs for **365 days** — if someone uploads illegal/NSFW/DMCA/phishing content to `/c/<id>` and shares it, deleting the row from D1 **does NOT purge CDN edge caches for a year**!
  5. **Soft 404 on `/c/nonexistent` (`functions/c/[[id]].js:31-126`):** Unknown or malformed IDs serve `200 OK` `/index.html` without `X-Robots-Tag: noindex`, hurting SEO & lacking CSP fallback headers if `next()` isn't HTML.
  - **Exact Fix (`AFTER`):**
    1. **Early Stream / `Content-Length` Guard:** Reject `Number(req.headers.get('Content-Length') || 0) > MAX_EDGE_PAYLOAD_BYTES + 2048` with `413` immediately, AND read `req.body.getReader()` in a bounded loop aborting BEFORE buffering oversized bodies into Worker RAM:
       ```js
       // AFTER (functions/api/cart/[[id]].js) — prevents 100 MB OOM isolate crashes
       const maxReqBytes = MAX_EDGE_PAYLOAD_BYTES + 2048;
       const declaredLen = Number(req.headers.get('Content-Length') || 0);
       if (Number.isFinite(declaredLen) && declaredLen > maxReqBytes) {
         return jsonResponse({ error: 'Request payload exceeds 64 KB maximum limit.' }, 413);
       }
       const reader = req.body?.getReader?.();
       if (!reader) return jsonResponse({ error: 'Empty request body.' }, 400);
       const chunks = [];
       let totalRead = 0;
       while (true) {
         const { done, value } = await reader.read();
         if (done) break;
         totalRead += value.byteLength;
         if (totalRead > maxReqBytes) {
           await reader.cancel().catch(() => {});
           return jsonResponse({ error: 'Request payload exceeds 64 KB maximum limit.' }, 413);
         }
         chunks.push(value);
       }
       const rawBody = new TextDecoder().decode(Buffer.concat ? Buffer.concat(chunks) : await new Blob(chunks).arrayBuffer());
       ```
    2. **O(1) Counter Table for Total Cartridges:** Track `meta_counters(key PRIMARY KEY, val INTEGER)` updated via trigger or atomic check instead of `SELECT COUNT(*)`.
    3. **Clean Moderation & Revocable Caching:** Add `status TEXT NOT NULL DEFAULT 'active'` + `cartridge_reports` table, expose `POST /api/cart/report` (`3` unique IP reports -> auto `quarantined` status!), return **`Cache-Control: public, max-age=300, stale-while-revalidate=86400`** (NOT `1 year immutable`!) so DMCA/abuse removals propagate across Cloudflare CDN within 5 minutes for `$0`. Also return **`404` + `X-Robots-Tag: noindex, nofollow`** on `functions/c/[[id]].js` when ID format is invalid or cartridge `status !== 'active'`, and align edge validation regexes with `cartridgeValidator.js`.

---

### Issue B6 — Missing Legacy Redirects, Soft 404 Iframe Trap & Stale Unhashed Vendor Immutable Cache
- **Exact Files & Lines:**
  - `public/_redirects:1-21`
  - `public/_headers:148-162`
- **What Happens Right Now:**
  - `public/_redirects` maps only 16 legacy slugs (`301` to `/category/*`), omitting ~35 other archived titles (`cyber-runner`, `galaxy-dash`, `cosmic-swarm`, `hex-stack`, `rhythm-tap`, `tower-defense-neon`, etc.) — searchers landing on old links hit the homepage/404 SPA fallback, AND Google treats generic category `301`s from dead specific URLs as **Soft 404s**.
  - Cloudflare Pages serves `/index.html` (`200 OK`) for any missing asset path without a `public/404.html`, so requesting `/games/active/missing-game/index.html` loads **the entire NexoraPlay portal inside the game `<iframe>` recursively!**
  - `public/_headers:148-162` sets `Cache-Control: public, max-age=31536000, immutable` on unhashed paths like `/vendor/three.module.min.js` and `/vendor/pixi.min.mjs` — upgrading any engine file silently serves stale JS to returning users for 1 year!
- **Exact Fix:**
  - Version vendor filenames (`/vendor/three-0.170.min.js`, etc.) OR lower `/vendor/*` cache TTL to `max-age=86400, stale-while-revalidate=604800` until fingerprinted.
  - Add static `public/404.html` (`404` status on unmatched non-SPA file requests / `/games/*` missing files) + update `CartridgePlay`/`GamePlayer` to detect frame load errors cleanly. Keep `_redirects` complete across archived slugs with specific successor games (`cosmic-swarm -> /game/grid-overload`, `neon-racer -> /game/neon-drift-3d`, etc.) rather than dumping all into generic `/category/`.

---

## PART 3 — Portal Runtime, State Synchronization & UI/UX Bugs

### Issue P0-1 — Strict-Mode Crash in `LevelUpModal.js` + Hollow Fake Level-Up Perks (Violates Rule 4)
- **Exact Files & Lines:**
  - `portal/components/LevelUpModal.js:142-143, 169`
  - `portal/utils/xpRules.js:29-38`
  - `tests/test-progression-domain19.js:58, 127` (mock mask)
- **Plain-English Bug:**
  Look at `LevelUpModal.js:142-143`:
  ```js
  // BEFORE (LevelUpModal.js:142-143)
  document.body.appendChild(this.element);
  this.element.parentNode = document.body;
  ```
  In standard browser ES modules (`strict mode` by default), `Node.prototype.parentNode` is a **read-only getter** with NO setter! Assigning `this.element.parentNode = document.body` **crashes with `TypeError: setting getter-only property "parentNode"`** the very moment any real user levels up! Why didn't tests catch it? Because `tests/test-progression-domain19.js` created a plain JS mock object `{ parentNode: null }` where `parentNode` is writable!
  Additionally:
  - Line `169` uses banned neon confetti colors `['#00f0ff', '#ff0055', '#ffe600', '#00ff88', '#9d00ff']` instead of Sunlit/OLED studio tokens.
  - `xpRules.js:29-38` lists **fake nonexistent perks** (`'8-Bit Classic Audio'`, `'Synthwave Audio'`, `'Cosmic Pulse Audio'`, `'Retro Pixel Avatar'`) — no unlockable audio packs actually exist in the audio synth! (`GEMINI.md` Rule 4 explicitly forbids `"hollow, nonexistent level-up perks"`.)
- **Exact Fix (`AFTER`):**
  1. Delete line `143` (`this.element.parentNode = document.body;`) completely — `appendChild()` already sets `parentNode`.
  2. Replace line `169` confetti colors with `['#2563eb', '#f43f5e', '#f59e0b', '#10b981', '#8b5cf6']`.
  3. Update `RANK_TIERS` in `xpRules.js:29-38` so **only real, verifiable rewards** are unlocked & displayed (existing `Sidebar.js` SVG avatar tiers + real rank title displayed on `ShareCardModal` & `Leaderboard`, removing nonexistent audio pack names).
- **Verify:** Real Chromium test calling `XPManager.addXP(500)` from Level 1 -> asserts `#level-up-modal` opens with **0 `pageerror` exceptions**.

---

### Issue P0-2 — `GamePlayer.js` Nonce Firewall Silently Drops `Touge Legends 3D` Scores & 6 Games Double/Triple-Fire Throttled Scores
- **Exact Files & Lines:**
  - `portal/pages/GamePlayer.js:2473-2478` (nonce check), `2783-2840` (`GAME_OVER`, `SUBMIT_SCORE`, `HIGHSCORE` + throttle warning)
  - `games/active/neon-drift-3d/index.html:2278-2288`
  - `games/active/cyber-rogue/index.html:1392-1400`, `pixel-gridiron/index.html:1182-1190`, `quantum-pinball/index.html:693-702`, `retro-blocks/index.html:1300-1318`, `synthwave-tennis/index.html:775-793`, `word-block/index.html:1160-1163, 1184-1186, 1208-1210`, `neon-chess/index.html:1796-1802`
  - `visual-audit-results/10-share-card.png` (proves `"HIGH SCORE RECORD: 0"`)
- **Plain-English Bug:**
  Think of `sessionNonce` as a secret password written on every walkie-talkie message between the game `<iframe>` and `GamePlayer.js`. `GamePlayer.js:2473-2478` correctly rejects any message missing the password (`sessionNonce`).
  - **Bug A (Total Failure):** Flagship `#1` (`neon-drift-3d` / *Touge Legends 3D*) at lines `2278-2288` calls `window.parent.postMessage(...)` directly WITHOUT `NexoraSDK` — so it sends **no `nonce`**! `GamePlayer.js` drops every single message on the floor. **Crashing in Touge Legends 3D awards 0 High Score, 0 Leaderboard entry, 0 XP, 0 Quests, and never opens `NextGameDrawer`!**
  - **Bug B (Duplicate Noise & Throttling):** Six other games (`cyber-rogue`, `pixel-gridiron`, `quantum-pinball`, `retro-blocks`, `synthwave-tennis`, `word-block`, `neon-chess`) call `NexoraSDK.reportScore()`, THEN `NexoraSDK.submitScore()` (which is literally just `this.reportScore(score)` at `nexora-sdk.js:4974-4976`!), THEN `NexoraSDK.gameOver({ score })`, THEN spam 3–4 raw un-nonced `window.parent.postMessage()` calls underneath! That triggers `"Nexora Security: Highscore submission throttled."` in console (`GamePlayer.js:2832`) on legitimate finishes!
- **Exact Fix (`AFTER`):**
  ```js
  // BEFORE (games/active/neon-drift-3d/index.html:2278-2288)
  window.parent.postMessage({ type: 'NEXORA_HIGHSCORE', payload: { score: finalDist, gameId: 'neon-drift-3d' } }, '*');
  window.parent.postMessage({ type: 'NEXORA_GAME_XP', ... }, '*');
  window.parent.postMessage({ type: 'NEXORA_GAME_OVER' }, '*');

  // AFTER (Unified across ALL 16 games — ONE clean SDK call, ZERO raw postMessage!)
  if (window.NexoraSDK) {
    window.NexoraSDK.gameplayStop?.();
    window.NexoraSDK.gameOver?.({ score: finalDist, gameId: 'neon-drift-3d' });
  }
  ```
  Wait: make sure `GamePlayer.js`'s `NEXORA_GAME_OVER` handler (`line 2784`) reads `score` once, awards XP once, updates PB once, and **delete ALL redundant `submitScore()` + raw `window.parent.postMessage(...)` duplicates** across `cyber-rogue`, `pixel-gridiron`, `quantum-pinball`, `retro-blocks`, `synthwave-tennis`, `word-block`, `neon-chess`, and `neon-drift-3d`!
- **Regression Trap:** Never delete `reportScore()` for **mid-level endless milestone updates** (`levelComplete` in puzzle games where game doesn't end); ONLY use `gameOver({ score })` as the single unified end-of-run envelope, and `levelComplete({ level, score })` on stage clear!

---

### Issue P0-3 — Broken `NexoraSDK` Argument Signatures in `Prism Logic` (`laser-path`) & `Aegis Rampart` (`neon-knight`)
- **Exact Files & Lines:**
  - `games/shared/nexora-sdk.js:4984-4986` (`levelComplete(opts = {})`) & `4950` (`reportScore(score, gameId = this.gameId)`)
  - `games/active/laser-path/index.html:1553`
  - `games/active/neon-knight/index.html:1437`
- **Plain-English Bug:**
  1. `laser-path:1553` calls `NexoraSDK.levelComplete(currentLevelIdx + 1, score)` with two **positional numbers**. Meanwhile `nexora-sdk.js:4984-4986` expects an **options object** (`{ level, score }`):
     `const score = typeof opts === 'object' ? (opts.score || 0) : Number(opts || 0);`
     `const level = typeof opts === 'object' ? (opts.level || 1) : 1;`
     Result: On Stage 2 (`currentLevelIdx = 1`, `score = 2200`), `levelComplete` reports **`score: 2, level: 1`** and drops `2200` completely!!
  2. `neon-knight:1437` calls `NexoraSDK.reportScore(score, { seed: seedPayload, mode: modeParam })`, passing an **object** as the 2nd parameter `gameId`!
- **Exact Fix (`AFTER`):**
  - `laser-path:1553` -> `NexoraSDK.levelComplete({ level: currentLevelIdx + 1, score });`
  - `neon-knight:1437` -> delete redundant `reportScore(score, ...)` (line `1438` already calls `NexoraSDK.gameOver({ score, wave, gameId: GAME_ID })`), AND harden `NexoraSDK.reportScore(score, gameId)` & `levelComplete(opts, maybeScore)` in `nexora-sdk.js` so passing either `(levelNum, scoreNum)` OR `({ level, score })` works safely without corrupting fields!

---

### Issue P0-4 — `ShareCardModal` Fails to Hide `NextGameDrawer` (Class Mismatch) & `navigator.share` Bypass
- **Exact Files & Lines:**
  - `portal/components/ShareCardModal.js:374-375`
  - `portal/components/NextGameDrawer.js:215, 482`
  - `portal/pages/GamePlayer.js:2224-2243`
- **Plain-English Bug:**
  - `NextGameDrawer` becomes visible via `.classList.add('slide-in')` (`NextGameDrawer.js:215`).
  - When the user clicks **Share**, `ShareCardModal.open()` (`374-375`) runs `activeDrawer.classList.remove('visible')` — which removes a class that does NOT exist, leaving the floating recommendation drawer colliding underneath/behind the modal!
  - Meanwhile in `GamePlayer.js:2224-2243`, clicking the `#ctrl-share-btn` on browsers supporting `navigator.share` jumps straight to native OS text share, skipping the branded canvas `ShareCardModal` PNG + Challenge Link UI (`share.png`) that desktop users see.
- **Exact Fix (`AFTER`):**
  - In `portal/components/ShareCardModal.js:374-375`:
    ```js
    // BEFORE
    const activeDrawer = document.getElementById('nexora-next-game-drawer');
    if (activeDrawer) activeDrawer.classList.remove('visible');

    // AFTER
    const activeDrawer = document.getElementById('nexora-next-game-drawer');
    if (activeDrawer) {
      activeDrawer.classList.remove('slide-in');
      activeDrawer.classList.add('hidden');
    }
    ```
  - Route `#ctrl-share-btn` consistently through `ShareCardModal.open(...)` on both desktop and mobile (where Web Share shares the generated `canvas.toBlob` PNG + `?c=...` challenge URL).

---

### Issue P0-5 & P0-6 — Mobile HUD Overlap (`FULLSCREEN` Pill + Duplicate Virtual Touch Pads)
- **Exact Files & Lines:**
  - `portal/pages/GamePlayer.js:595-600`, `817-821`
  - `portal/styles/layers/player.css:219-230`
  - `portal/metadata/games-db.js` (`supportsVirtualPad: true` on `neon-drift-3d`, `neon-knight`, `cyber-rogue`, `glitch-dungeon`)
  - `visual-audit-results/12-mobile-gameplayer.png` (direct visual proof!)
- **Plain-English Bug (Observed Directly in `12-mobile-gameplayer.png`):**
  1. `GamePlayer.js:595-600` injects `<button class="fullscreen-prompt">FULLSCREEN</button>` styled at `position: absolute; top: 8px; inset-inline-end: 8px; z-index: 22;` right inside the game container — stamping `"FULLSCREEN"` directly over `"TOUGE LEGENDS 3D"` and top-right HUD chips on mobile! Meanwhile `.control-bar` directly below already has a prominent `Fullscreen` button (`#ctrl-fs-btn`)!
  2. **Four games (`neon-drift-3d`, `neon-knight`, `cyber-rogue`, `glitch-dungeon`) set `supportsVirtualPad: true`**, which makes `GamePlayer.js:817` mount `TouchController` (`#touch-controller-hud`, thumbstick + A/B buttons) over the game — **EVEN THOUGH ALL FOUR GAMES ALREADY RENDER THEIR OWN BESPOKE IN-GAME TOUCH CONTROLS** (`#touch-thumbstick-zone` + DRIFT/NITRO/BRAKE in Touge, `#touchControls` in Trick Dungeon, tap-hex in Tactical Hoplite, custom action pad in Aegis Rampart)! On a 390px phone screen, players see **two stacked sets of joysticks & buttons fighting for the same touches**!
- **Exact Fix (`AFTER`):**
  1. Remove `#mobile-fs-prompt` completely from `GamePlayer.js:595-600` (and keep `Fullscreen` button prominent right below viewport on mobile `.control-bar`), OR convert it to a non-overlapping bar pill above the iframe only if `viewport < 768px`.
  2. Set `supportsVirtualPad: false` in `games-db.js` for ALL 4 (`neon-drift-3d`, `neon-knight`, `cyber-rogue`, `glitch-dungeon`) because every single one already handles native touch (`selfTouch=true`) natively! Only mount portal `TouchController` when an external BYOG cartridge lacks touch support.

---

### Issue P0-7, P0-8, P0-9 — Logic Bugs in `Home.js`, `router.js`, and `CommandPalette.js`
- **Exact Files & Lines:**
  - `portal/pages/Home.js:36-47` (`getCardSizeTier(game, hasSponsoredTile = false)`), `447` (`getCardSizeTier(game, idx)`), `529` (`getCardSizeTier(game, prevCount + i)`)
  - `portal/router/router.js:283-300` (`_decomposeLocalePath`)
  - `portal/components/CommandPalette.js:264-273` (`click` listener)
- **Plain-English Bugs:**
  1. **`Home.js` Parameter Type Bug:** `getCardSizeTier` expects `(game, hasSponsoredTile /* boolean */)`. Lines `447` and `529` pass integer index `idx`! So card `0` gets `hasSponsoredTile = 0` (`false` -> `pixel-gridiron` becomes `2x1`), while cards `>= 1` get `idx` (`truthy` -> `pixel-gridiron` stays `1x1`) depending purely on sort order!
  2. **`router.js` Stale Locale Trap:** `_decomposeLocalePath('/')` returns `{ locale: i18n.getLocale(), cleanPath: '/' }` (`L297`). If a user visits `/ar/game/neon-chess` and hits Browser Back or clicks `/` English home link (`<a href="/">`), `i18n.getLocale()` remains `'ar'` (RTL + Arabic URL mismatch on English canonical `/`!) unless explicitly switched or synced cleanly.
  3. **`CommandPalette.js:270-272`:** Click handler runs `this.launchSelected()` using `this.selectedIndex` (updated on `mouseenter`, ignored while `this.isScrolling === true`) instead of reading `el.dataset.index`! Touch/trackpad clicks during scroll launch the wrong game!
- **Exact Fix (`AFTER`):**
  ```js
  // 1. portal/pages/Home.js:447 & 529
  // BEFORE: const cardSize = getCardSizeTier(game, idx);
  // AFTER:
  const hasSponsored = Boolean(getActiveSponsoredTile());
  const cardSize = (resolvedCat === 'all') ? getCardSizeTier(game, hasSponsored) : '1x1';

  // 2. portal/router/router.js:296-299
  // AFTER: Default canonical unprefixed routes cleanly to DEFAULT_LOCALE unless explicit locale storage preference redirects

  // 3. portal/components/CommandPalette.js:270-272
  // BEFORE: el.addEventListener('click', () => { this.launchSelected(); });
  // AFTER:
  el.addEventListener('click', (e) => {
    const idx = parseInt(e.currentTarget.dataset.index, 10);
    if (Number.isInteger(idx) && idx >= 0) this.selectedIndex = idx;
    this.launchSelected();
  });

  // 4. sw.js:320-323 (Offline SPA /game/<slug> fallback fix)
  // AFTER: When offline on an uncached /game/<slug> URL, fall back to cached '/' shell BEFORE /offline.html
  if (!cachedShell && /^\/(?:[a-z]{2}\/)?game\/[a-z0-9-]+$/i.test(url.pathname)) {
    cachedShell = await caches.match('/');
  }
  ```

---

### Issue P0-10 — `QuestManager.js` Broken Genre Match, Uncalibrated Score Thresholds & Loop Comment Drift
- **Exact Files & Lines:**
  - `portal/utils/questManager.js:16-24` (`QUEST_POOL`), `67-81` (selection loop), `135` (`play_genre`)
- **Plain-English Bugs:**
  1. Line `22`: `{ id: 'play_action', title: 'Action Hero', desc: 'Launch and play any action or arcade game today', type: 'play_genre', genre: 'action' }` — **Line `135` checks strict `q.genre === category` (`'action' === 'arcade'` is FALSE!), so playing ANY `'arcade'` game NEVER completes the quest!**
  2. Line `18`: `minScore: 50` across all 16 games — takes 0.5 seconds in `Grand Pinball` (`+100`/bumper), while `Color Fluid Lab` / `Tactical Hoplite` / `Grand Slam Tennis` scale differently (`50` vs `100s`).
  3. Line `20`: `'Theme Stylist'` pays `100 XP` every day just for toggling Sunlit/OLED twice!
  4. Line `71` comment claims *"Always include catalog exploration and playtime, rotate other 2"*, while `L72-74` just blindly splices `(seed + i * 7) % poolCopy.length` — frequently dropping both exploration and playtime quests!
- **Exact Fix:** Support `genres: ['action', 'arcade']`, scale score goals by normalized per-game benchmarks (`score >= Math.round(game.parScore * 0.5)`), replace `'switch_theme'` with genuine gameplay challenges (`complete_2p_match`, `try_byog_or_challenge`, `beat_daily_streak`), and actually pin core quests `[play_3_games, play_5_mins]` before deterministic rotation of the remaining 2 slots.

---

### Issue P0-11, P0-12 & P0-13 — Design System Rule 10 Violations, Cinema Mode Glare, Mobile Hiding & Broken Previews
- **Exact Files & Lines:**
  - `Category.js:161` & `Tag.js:177`: `.style.display = 'none'` (whereas `Favorites.js:168` cleanly uses `.remove()` + `.classList.add('hidden')`)
  - `Toast.js:45-51` (`theme-pink`, `theme-synthwave`, `theme-matrix`, `theme-cyberpunk` dead legacy checks) & `L82` (`iconSvg.style.flexShrink = '0'`)
  - `TouchController.js:160-188, 324, 351-372, 533-535`: directly sets `.style.left/top/display/transform/opacity` (note `L82` uses `--tc-opacity` CSS var, then `L324` overwrites `.style.opacity`)
  - `Sidebar.js:80`: `${cleanTitle}` rendered WITHOUT `escapeHtml()`; `:392` `avatarWrapper.style.cursor = 'pointer'`
  - `Favorites.js:111`: unescaped `[data-game-id="${e.detail.gameId}"]` (use `CSS.escape`)
  - `Header.js:43, 97, 115, 119, 125, 147`: hardcodes `'2-Player'`, `'AI Game'`, `'Sunlit'`, `'OLED'`, `'Audio'`, `'LVL '` in English for Arabic/Japanese/Spanish users!
  - `shell.css:1389-1394`: sets `display: none` on `#header-mystery-shuffle-btn`, `#header-quests-badge`, `#header-synth-btn`, AND `#header-lang-btn` below `640px`! Mobile users lose Quests, Shuffle, Audio, and Language switching from the header!
  - `player.css:917`: `.nexora-slot-copy { text-align: left; }` breaks RTL Arabic (`dir="rtl"`); `.cartridge-flagships-grid` in `18-byog-cartridge-mobile.png` lacks horizontal snap-track sizing so flagship cards stretch full-width vertically!
  - `visual-audit-results/09-cinema-mode.png`: In Lights-Out (`cinema-lights-active`), `.control-bar` remains stark `#ffffff` at full contrast below the darkened stage instead of switching `.control-bar` into low-glare dark Cinema surface!
  - `scripts/capture-previews.js:353-371` + `02-card-video-hover.png` + `01b-bento-catalog-sunlit.png`:
    - `recordVideo` starts at `page.goto` (`L358`) *before* clicking Start or hiding HUDs (`L361-370`) — so `.webm` card hovers play Start Menu screens instead of live gameplay!
    - `#hud` CSS hide list (`L364-368`) misses game-specific button bars (`.top-bar`, `.controls-bar`, canvas overlays), causing `01b-bento-catalog-sunlit.png` cards to display ugly cropped `+ TUBE`, `UNDO`, `RESET`, `Puzzle Mode`, `POINT P2`, `INTERCEPTED!` text! Fix: add `[data-preview-mode="true"]` class or URL `?preview=1` to hide all menus/HUDs cleanly BEFORE starting video capture (trim or start second browser context / canvas stream *after* gameplay begins!).

---

## PART 4 — Game Engine, SDK, Physics, Audio & Per-Game Audit

### 4.1 SDK Bloat, Dead Shared Modules & Lifecycle Bugs

| File | Current Size | Actually Loaded by Games? | Critical Problem |
| :--- | :---: | :---: | :--- |
| `games/shared/nexora-sdk.js` | **199.6 KB** (5,256 lines) | All 16 games | Monolithic kitchen-sink script that *copied* Audio, Juice, and Touch into itself instead of modular ESM imports; calls `notifyReady()` synchronously (`L3387`) before async 3D/WASM init! |
| `games/shared/nexora-audio.js` | **42.2 KB** | **0 / 16 games!** | Dead duplicate audio subsystem still precached by `sw.js`, prefetched by `Prefetcher.syncAllGames()`, packed in `export-syndicate.js`, and tested by `test-domain34`! |
| `games/shared/nexora-juice.js` | **37.0 KB** | **0 / 16 games!** | Dead duplicate particle/shake module still cached in SW & tested! |
| `games/shared/nexora-touch.js` | **15.1 KB** | **0 / 16 games!** | Dead duplicate virtual pad script still cached in SW & tested! |
| `games/shared/nexora-engine.js` | **31.7 KB** | 5 / 16 games | Used by only 5 games (`cyber-drifter-2099`, `draw-to-smash`, `neon-knight`, `quantum-pinball`, `retro-blocks`). |
| `public/vendor/rapier3d-compat.mjs` | **1,756.3 KB** | **0 / 16 games!** | Unused 3D WASM physics engine taking 37% of `public/vendor/` while still force-downloaded during `Prefetcher.syncAllGames()`! |
| `public/fonts/*-latin.woff2` | **104.5 KB** (3 fonts) | Shared UI CSS | Strictly Latin subset — zero glyphs for `ar` (Arabic) or `ja` (Japanese) localized overlays! |
| `games/templates/game-template/index.html` | **3.9 KB** | Starter template (leaked into `dist/games/`) | Contains banned neon slop comments (`'Particle class representing cyberpunk lights'`, `'Render futuristic mesh lines'`) and `maximum-scale=1.0, user-scalable=no`. |

#### 4 Deep Architectural Bugs Inside `nexora-sdk.js`

1. **Premature `notifyReady()` Before Async WebGL / WASM Ready (`nexora-sdk.js:3387` + `GamePlayer.js:937`):**
   - `NexoraSDKClient` constructor immediately calls `this.notifyReady()` (`L3387`), AND `GamePlayer.js:937` calls `hideLoadingOverlay()` as soon as `<iframe load>` fires.
   - **Why it breaks:** In Three.js (`neon-drift-3d`), PixiJS v8 (`neon-knight`), and Rapier2D (`draw-to-smash`), the `.mjs` engine + `.wasm` + `.glb` assets download and initialize *asynchronously after* HTML `load`! Meanwhile **0 out of 16 games** call `NexoraSDK.gameReady()` after their first rendered frame — causing `loadingOverlay` to vanish prematurely onto a blank/stuttering startup frame.
   - **Fix:** Add `NexoraSDK.init({ manualReady: true })` (defaulting to delayed `requestAnimationFrame` auto-ready only for simple synchronous 2D games, and requiring `window.__tougeWebGL` / `window.__aegisPixi` / `window.__smashRapier2D` to invoke `NexoraSDK.gameReady()` once the first GPU frame paints). Keep `GamePlayer.js` spinner visible until `NEXORA_GAME_READY` arrives (with a 2.5s failsafe timeout).

2. **False `gameplayStart()` Trigger on Menu Clicks (`nexora-sdk.js:3367-3377`):**
   - Look at `onInteract`:
     ```js
     // BEFORE (nexora-sdk.js:3373-3376)
     if (this._inGameOverState) {
       this._inGameOverState = false;
       this.gameplayStart();
     }
     ```
   - Clicking **"Garage & Cars"**, **"Track Builder"**, **"Share Ghost"**, or **"Level Select"** on a Game Over screen triggers a `pointerdown`, clearing `_inGameOverState` and falsely firing `gameplayStart()` to Poki/CrazyGames/portal while the player is NOT playing!
   - **Fix:** Remove implicit `pointerdown -> gameplayStart()` auto-flip; instead wire explicit `NexoraSDK.gameplayStart()` inside each game's real `startGame()` / `restartGame()` and `NexoraSDK.gameplayStop()` on pause/store/gameOver! (Currently **11/16** games omit `gameplayStart()` and **13/16** omit `gameplayStop()`!)

3. **Global `Math.random` Hijack & Seed Desync Risk (`nexora-sdk.js:3475, 3468-3469`):**
   - Calling `setSeed()` overwrites `Math.random = () => this._prng()` across the entire window using today's UTC date (`${this.gameId}-${today}`).
   - Consequences: Cosmetic particle effects or variable-frame animation timing (e.g., `touge` `Math.random() < 0.65` in `3195` or `laneChangeCooldown` `2945`) consume from the gameplay seed stream, AND every casual run defaults to the exact same obstacle layout all day unless reset carefully!
   - **Fix:** NEVER monkey-patch global `Math.random` unless explicitly requested via challenge/gauntlet mode (`challengeSeed`); provide dedicated `NexoraSDK.gameRandom()` vs `NexoraSDK.cosmeticRandom()` and leave `Math.random` pristine for UI/VFX!

4. **Unsafe WebGL Context Loss Ordering During Destroy (`nexora-sdk.js:5199-5228`):**
   - `_destroy()` calls `ext.loseContext()` at `L5199-5204` **BEFORE** removing event listeners at `L5225-5228`! Firing `loseContext()` synchronously triggers `webglcontextlost` handlers still attached in `this.eventListeners` (and error reporters if context restore isn't suppressed during teardown).
   - **Fix:** Set `isDestroyed = true`, call `removeEventListener` **first**, THEN purge canvases & `ext.loseContext()`.

---

### 4.2 Flagship Technical Deep Dive

1. **Flagship #1 — `neon-drift-3d` (*Touge Legends 3D*):**
   - **P0 Telemetry Dead:** `L2278-2288` bypasses `NexoraSDK` with un-nonced `window.parent.postMessage`, dropping 100% of scores/XP/GameOver signals (`GamePlayer.js:2473-2478`).
   - **Dual Touch Collision:** `supportsVirtualPad: true` in `games-db.js` overlays portal thumbstick/A/B buttons over Touge's own `#touch-thumbstick-zone` + `DRIFT`/`NITRO`/`BRAKE` mobile buttons (`L334-345`).
   - **Trademark Violation:** `<title>Touge Legends 3D - OutRun Horizon</title>` (`L6`) and `games-db.js:13` (`"OutRun-style"`) reference Sega's **OutRun** trademark.
   - **FPS Overhead:** Unthrottled 2D particle arrays + Three.js render + DOM innerText updates without batching every frame when drift/ghost chips flicker; verify HUD CSS cleanly stays transparent over WebGL (`#gameCanvas { z-index: 2; background: transparent }` — remember when WebGL loads, `#gameCanvas` only draws particles/trail overlays).

2. **Flagship #2 — `neon-knight` (*Aegis Rampart*):**
   - **Global Adapter Patch (`aegis-pixi.mjs:239-245`):** Overwrites `PIXI.DOMAdapter.get().createCanvas` to work around `nexora-sdk.js` page-wide `webglcontextlost` hook tripping on PixiJS v8 probe canvases. Fix belongs in `nexora-sdk.js` (track explicit `registerCanvas` ONLY, never probe canvases).
   - **Broken `reportScore` Call (`neon-knight/index.html:1437`):** Passes `{ seed, mode }` object as 2nd parameter `gameId`.
   - **Dual Touch Collision:** `supportsVirtualPad: true` mounts portal thumbstick/A/B on top of Aegis Rampart's built-in mobile pad (`selfTouch=true`).

3. **Flagship #3 — `draw-to-smash` (*Draw & Smash*):**
   - **Dual 2D Physics World Bloat (`L467, 2337-2354, 3340`):** Ships BOTH `matter.min.js` (`78.9 KB`) **AND** `rapier2d-compat.mjs` (`1,385.8 KB` WASM!), builds and maintains parallel body maps (`rapierBodyMap`), runs Matter until Rapier resolves asynchronously, and overwrites Matter body positions from Rapier (`Body.setPosition`). Look at `smash-rapier2d.mjs:207-237`: `addPinJoint` & `addRopeJoint` create orphaned `anchorRb` rigid bodies that `removeBody()` (`270-281`) never cleans up, leaking native WASM physics memory across level reloads!
   - **Double Camera Shake (`L2372-2377`):** Simultaneously calls `NexoraSDK.juice.setShakeTransform(shakeX, shakeY, 0, 1)` (CSS transform) AND `ctx.translate(shakeX, shakeY)` (canvas draw offset) — shaking twice in stacked directions!
   - **Recommendation:** Commit to **ONE** 2D physics engine cleanly in `draw-to-smash` (either pure Matter.js `< 80 KB` — cutting `1.38 MB` WASM + instant synchronous boot! — OR pure Rapier2D WASM with zero Matter.js world duplication and explicit joint/anchor tracking Map for cleanup).

---

### 4.3 Complete 16-Game Catalog Diagnostic Matrix

*(Note: ALL 16 titles currently fail `gameReady()`, lock viewport pinch-zoom via `maximum-scale=1.0, user-scalable=no`, and carry synthetic hardcoded `4.7–4.9` ratings in `games-db.js`.)*

| Game ID | Current Title / `<title>` | Orientation / Aspect Bug | Touch Pad Conflict | Observed Code, Lifecycle & UX Defects |
| :--- | :--- | :--- | :---: | :--- |
| `neon-drift-3d` | `Touge Legends 3D` / `... - OutRun Horizon` | `landscape` / no `aspectRatio` | **DUAL PAD** (`vPad=true` + own touch UI) | Un-nonced `postMessage` (`L2278-88` = 0 scores!), `OutRun` trademark in `<title>` & `games-db`, `gameplayStop` missing. |
| `neon-knight` | `Aegis Rampart` | `landscape` / no `aspectRatio` | **DUAL PAD** (`vPad=true` + own touch UI) | `reportScore(score, {obj})` bug (`L1437`), monkey-patches `PIXI.DOMAdapter` (`aegis-pixi.mjs:239`), `gameplayStart`/`Stop` missing. |
| `draw-to-smash` | `Draw & Smash` | `any` / no `aspectRatio` | OK (`vPad=false`) | Runs BOTH Matter.js + Rapier2D (`1.38 MB` WASM), orphaned joint anchors (`smash-rapier2d.mjs:212`), double shake (`L2372-77`), `gameOver`/`Stop` missing. |
| `cyber-rogue` | `Tactical Hoplite` | `any` / no `aspectRatio` | **DUAL PAD** (turn-based hex game covered by thumbstick!) | `Hoplite` trademark + `cyber-rogue` slug, spams un-nonced `postMessage` after SDK (`L1392-1400`), `gameplayStart`/`Stop` missing. |
| `glitch-dungeon` | `Trick Dungeon` / `LEVEL DEVIL'S CRYPT` | `any` / no `aspectRatio` | **DUAL PAD** (`vPad=true` + `#touchControls`) | `Level Devil` trademark, banned `#00ff88` neon HUD/heading (`L227, 248`), `gameplayStart`/`Stop` missing. |
| `pixel-gridiron` | `Gridiron Blitz` / `...: Retro Bowl Pro` | `any` / no `aspectRatio` | OK (`vPad=false`) | `Retro Bowl` trademark in `<title>` (`L6`), spams 4 un-nonced `postMessage`s (`L1186-89`), `gameplayStart`/`Stop` missing. |
| `retro-blocks` | `Master Blocks` / `... - Arcade Tetris` | `portrait` (`9/16`) | OK (`vPad=false`) | **`Tetris` trademark** (`L6` `<title>` & `"Tetris"` string), double-fires `reportScore`+`submitScore` + 3 raw `postMessage`s (`L1301-18`). |
| `neon-chess` | `Zen Chess Masters` | `any` (board best `4/5` or `1/1`) | OK (`vPad=false`) | Triple-fires `reportScore` + `gameOver` + `submitScore` (`L1796-1802`), stale `'neon-chess'` slug, `gameplayStart`/`Stop` missing. |
| `laser-path` | `Prism Logic` | `any` / no `aspectRatio` | OK (`vPad=false`) | **Positional arg bug** `levelComplete(levelIdx+1, score)` (`L1553`) -> swaps level & score, `gameplayStart`/`Stop`/`gameOver` missing. |
| `synthwave-tennis` | `Grand Slam Tennis` | `landscape` / no `aspectRatio` | OK (`vPad=false`) | **`games-db.js` sets `players: 1` despite `"2-player"` tag & 2P mode!** Double-fires `reportScore`+`submitScore` + 3 raw `postMessage`s (`L776-93`). |
| `quantum-pinball` | `Grand Pinball` | `any` (table fits tall `9/14` better on mobile) | OK (`vPad=false`) | Spams 4 raw `postMessage`s (`L699-702`) underneath SDK calls, `quantum-pinball` / `quantum` legacy slug. |
| `grid-overload` | `Swarm Survivor` | `any` / no `aspectRatio` | OK (`vPad=false`) | Dual `reportScore` + `gameOver` (`L1991-92`), `gameplayStart`/`Stop` missing, `grid-overload` legacy cyberpunk slug. |
| `cyber-drifter-2099` | `Sunset Micro-Drift` | `landscape` / no `aspectRatio` | OK (`vPad=false`) | Calls `reportScore` + `levelComplete({level:3})` + `gameOver` together (`L1263-65`), hardcoded `level: 3`, legacy slug `cyber-drifter-2099`. |
| `stickman-rope` | `Grapple Wire` | `any` / no `aspectRatio` | OK (`vPad=false`) | `Stickman Hook` legacy slug (`stickman-rope`), fires both `reportScore`+`gameOver` (`L1178-79`), `gameplayStart`/`Stop` missing. |
| `water-sort` | `Color Fluid Lab` | `portrait` (`9/16`) | OK (`vPad=false`) | **Zero colorblind accessibility** (`0` patterns/symbols/numbers inside vials, `L1059-1115`), `gameplayStop` missing. |
| `word-block` | `Cipher Blocks` | `portrait` (`9/16`) | OK (`vPad=false`) | Triple-fires `reportScore` + `gameOver` + `submitScore` (`L1184-86`, `1208-10`), `gameplayStop` missing. |

---

## PART 5 — Test Infrastructure, SEO, PWA, Build Hygiene & CI Pipeline

### 5.1 Duplicate Build Artifacts & Production Bundle Leaks
- **Exact Files:**
  - `sw.js` (`17,087 B`) vs `public/sw.js` (`17,087 B`) -> `vite.config.js:35-65` overwrites `dist/sw.js` from root `sw.js`, making `public/sw.js` a dead duplicate checked and maintained twice!
  - `public/manifest.webmanifest` (`2,714 B`) vs `public/manifest.json` (`2,714 B`) -> byte-identical duplicates both cached in `sw.js:23-24` and `public/_headers:208-214`. Keep ONE (`manifest.webmanifest`) and redirect `/manifest.json -> /manifest.webmanifest 301` if legacy consumers exist.
  - `scripts/generate-seo.js:207-214` -> `copyFolderRecursiveSync(games, dist/games)` leaks `games/templates/` into `dist/games/templates/` (observed directly in `dist/games`: `['active', 'shared', 'templates']`), even though `vite.config.js:22-32` purposefully copied ONLY `active` and `shared`!

### 5.2 Service Worker (`sw.js`) Install Bloat & Offline Reload Bugs
- **Exact Files & Lines:**
  - `sw.js:19-64` (`PRECACHE_SHELL`, `PRECACHE_SHARED`, `self.skipWaiting()`)
  - `sw.js:69-84` (`self.clients.claim()` + deleting old `nexora-shell-*`)
  - `sw.js:316-365` (Navigation handler)
  - `portal/utils/prefetcher.js:114-134` (`syncAllGames`)
- **Bugs:**
  1. **Install Bloat:** Every first visitor downloads `PRECACHE_SHARED` (including `94.3 KB` unused `nexora-audio/juice/touch.js`) + `og-image.png` (`428.6 KB`!) + redundant `512px` icons (**~770 KB** wasted on first install!). Meanwhile `Prefetcher.syncAllGames()` downloads `1,756.3 KB` unused `rapier3d-compat.mjs`!
  2. **Broken Open-Tab Lazy Chunks (`sw.js:76-84`):** Calling `skipWaiting()` + `clients.claim()` + `caches.delete('nexora-shell-<old>')` deletes old lazy chunks (`view-player.<old>.js`) out from under an open tab if a deploy occurs mid-browsing! Only purge old shell caches *after* zero active clients use them or keep previous version `N-1`.
  3. **Offline `/game/<slug>` Failure (`sw.js:320-323`):** If a player caches a game (`games/active/neon-knight/index.html`) for a flight and refreshes `/game/neon-knight` offline, `caches.match(req)` misses `/game/neon-knight` (only exact `'/'` and `'/index.html'` fall back at `L321`), returning `/offline.html` instead of serving the cached SPA shell `'/'` so the offline game still plays!

### 5.3 SEO Contradictions, Dead `robots.txt` Paths & Stale Sitemap
- **Exact Files & Lines:**
  - `scripts/generate-seo.js:281-291` vs `portal/pages/Legal.js:180-239` & `site.config.js:9-21`
  - `public/robots.txt:1-13`
  - `public/sitemap.xml:1-701` (`lastmod` dates: `2024-01-01`, `2025-02-15`, `2026-10-20`, `2026-12-03`)
- **Contradictions:**
  1. Static SEO pre-rendered `/privacy` HTML (`generate-seo.js:281-291`) tells search engines NexoraPlay operates at `nexoraplay.com`, emails go to `privacy@nexoraplay.com`, and *"We work with privacy-conscious ad networks and support Google-certified CMP controls"*. Meanwhile the client SPA (`Legal.js` + `site.config.js`) shows `nexoraplay.pages.dev`, `byswastik@gmail.com`, and *"Zero ad trackers"*. **Make SEO generator import `LegalView` / `SITE_CONFIG` directly!**
  2. `public/robots.txt` contains `Allow: /portal/` (directory doesn't exist in Vite `dist/`!) and `Allow: /games/active/` while `public/_headers:14-15` serves `X-Robots-Tag: noindex, nofollow` on `/games/*` (contradictory signals!), and fails to `Disallow: /c/` & `/cartridge/` (user-uploaded HTML short links should never be indexed as portal pages).

### 5.4 Test Suite Integrity & CI Blind Spots
- **Real Bugs Masked by Mock-Heavy Tests:**
  - `tests/test-progression-domain19.js:58, 127` sets `parentNode: null` on a plain JS mock object, letting `LevelUpModal.js:143`'s fatal `this.element.parentNode = document.body` TypeError pass green!
  - `scripts/headless-sandbox.js` (1,338 lines) uses 22 mock/loop patterns (`MockAudioContext` `L239`, stub `drawImage: () => {}` `L217`), and `tests/test-domain22-offline-vault.js` / `test-domain36-seo-sw-i18n.js` test in-memory `MockResponse` objects instead of Vite-served Service Workers in Chromium.
  - `tests/test-domain39-cwv-bundle.js:59` intercepts `/api/telemetry` even though `functions/api/telemetry.js` does not exist.
  - **CI Gap (`.github/workflows/ci.yml:1-50`):** Runs ONLY `npm test` + `real-browser-smoke.spec.js` — completely skipping `tests/games-qa.spec.js`, `npm run test:mutation` (mutation gate), `scripts/test-touge-v2.js`, `scripts/test-flagships-v2.js`, `tests/test-domain25-a11y.js`, and `scripts/visual-browser-audit.js`!
  - **Orphaned Workflow (`.github/workflows/cartridge-gatekeeper.yml`):** Watches `community-cartridges/**/*.html`, which does not exist in the repo.
  - **Repo Clutter:** `_archive/` (`4.48 MiB`), `docs/` (`4.17 MiB` of outdated/contradictory planning notes), and `18` stale PNGs in `visual-audit-results/` (`01-homepage-neon-cyan.png`, `03-theme-synthwave-pink.png`, `04-theme-matrix-green.png`, etc.). Move heavy archival history to a Git tag (`v1.0-archive`) cleanly so repo clones stay fast & clean.

---

## PART 6 — Human Behavioral Psychology, Unit Economics, Monetization & Legal/IP Audit

### 6.1 Cognitive Psychology & Retention Funnel (Why First-Time Players Bounce vs Stay)

Think about the brain of a tired student or casual player opening NexoraPlay for the first time between classes: they have **3 seconds of patience** before hitting the browser Back button. Here is every psychological friction trap hurting conversion today:

1. **The "Pre-Consent Blocker" Paradox (Hick's Law & Reactance):**
   - Look at `visual-audit-results/01-homepage-sunlit.png` & `01b-bento-catalog-sunlit.png`: the very first thing greeting every new user on desktop and mobile is a floating **"Privacy & Cookie Preferences"** banner (`ConsentBanner.js:99`) covering the bottom playlists (`"Explore Racing"`).
   - **The Irony:** You currently ship **zero Google AdSense, zero Meta/Google pixels, zero ad networks (`ads.txt` says zero programmatic ad networks), and `analytics.js` sends zero network pings by default (`telemetryEndpoint = null`)!** Under GDPR/ePrivacy, strictly essential local storage (`nexora_favorites`, volume mute, local high scores) requires **ZERO consent banner**! Showing a cookie popup anyway immediately creates annoyance and makes users suspect hidden tracking that doesn't exist.
   - **Fix:** Remove the auto-popping landing banner completely while zero non-essential trackers exist; keep `"Privacy & Local Data"` cleanly inside the footer modal. Immediately unlocks ~15% more unobstructed first-impression attention!

2. **Negative Scarcity Framing (`"16 games"` Everywhere):**
   - `"Search 16 games..."` (`i18n.js:37`), `"Search 16 curated games, genres..."` (`05-command-palette.png`), `"All Games 16"` (`04-search-dropdown.png`), `"16 curated browser games"` (`NotFound.js:53, 78`), `"16 responsive HTML5"` (`Footer.js:18`).
   - **Cognitive Bias:** On the open web, competitors like Poki/CrazyGames show hundreds or thousands of games. Repeatedly announcing `"16"` frames NexoraPlay as a *small hobby prototype* (**Sub-Scale Scarcity Bias**) BEFORE the user even plays one game! Moreover, on `01b-bento-catalog-sunlit.png`, `"Trending Top Picks"` simply repeats the exact same `Touge Legends 3D`, `Aegis Rampart`, `Draw & Smash`, `Gridiron Blitz`, `Zen Chess Masters`, and `Master Blocks` you already scrolled past 200px earlier (**Deja Vu Catalog Exhaustion**).
   - **Fix:** Replace numeric scarcity copy (`"16"`) with value framing (*"Instant Arcade — Search titles, genres, mechanics..."*), use `RecommendationEngine` cleanly so **Featured Bento Hero**, **Editorial Playlists**, and **BYOG Community Spotlight** never clone the exact same 6 tiles back-to-back, and position curated count as an *Editors' Choice Handcrafted Anthology* + *Unlimited BYOG Cartridges*.

3. **Slow Time-to-First-Fun (TTFP ~6–12s vs Poki's ~1.5s):**
   - Right now: Click Card → Portal route transition → Iframe loading spinner → Game's *own* Start Screen overlay (`START DOWNHILL`, `ENTER THE CRYPT`, mode modals) → Click Start again!
   - Meanwhile, on desktop, `TouchController` / HUD text crowds small windows and some mobile landscape/16:9 games shrink to `~210px` strips inside vertical phone screens (`aspectRatio` undefined on 10/16 games).
   - **Fix (The "1-Click Hot-Engine Boot"):** Every game canvas should already run an **animated attract/idle background behind a lightweight pill (`TAP / PRESS SPACE TO DRIVE`)**, where pressing **any** movement key (`Space`/`W`/`A`/`D`/Arrow) or tapping the canvas **immediately launches gameplay with zero modal reload**, AND Game Over has a `< 250ms` instant `R` / `Space` / Tap retry (`Peak-End Rule` + zero cooldown frustration!).

4. **Variable-Ratio Dopamine & Scale-Broken Quests:**
   - Human brains crave *achievable micro-mastery* + *unexpected social proof* (`Self-Determination Theory`: Competence + Relatedness).
   - Currently `QuestManager.js` pays `100 XP` for toggling Sunlit/OLED theme, fails to credit `'arcade'` games toward `'Action Hero'`, uses `minScore: 50` across unbalanced score scales, and `LevelUpModal.js` crashes in strict mode while promising nonexistent audio packs!
   - Fix Quests into genuine **Skill + Social Loops**: *"Drift 3 combos in Touge"*, *"Beat a Friend's Ghost URL"*, *"Win a 2-Player Desk Match"*, *"Solve a Water Sort without Undo"* — paired with working shareable `?c=` / `?g=` revenge deep links where the rival's target banner (`BEAT ALEX'S 1,420M!`) triggers the **Zeigarnik Revenge Effect**.

---

### 6.2 Honest `$0.00/mo` Business & Monetization Audit

Look cleanly at `portal/config/monetization.config.js` (`L1-73`) and `CartridgeStudioModal.js` (`L244-280`):

| Revenue Stream Configured in Code | Current Production State | Actual Revenue Earned Today | Concrete Gap & Fix |
| :--- | :--- | :---: | :--- |
| **1. Gold Cabinet Supporter Key (`supporter.checkoutUrl`)** | `checkoutUrl: ''` (`monetization.config.js:20`) -> Modal asks user to paste `NXGOLD-...` key (`13-byog-cartridge-studio.png`) with **zero way to buy or get a key**! | **$0.00** | Host a `$5` / Pay-What-You-Want kit (*AI Game Prompt + Template Pack + Offline Gold Key*) on **itch.io** or **Ko-fi** (note: under-18 student founders must connect parent/guardian payout KYC before withdrawing!), put the HTTPS URL in `checkoutUrl`, and unlock REAL perks (custom cabinet rims + profile Gold Crest badge, verified via existing Ed25519 keygen `scripts/supporter-keygen.mjs`). Note DRM caveat: purely client CSS keys can be toggled in DevTools; bundle tangible downloadable creative value (starter assets/GLB packs/tutorials) so supporters pay for real value + goodwill! |
| **2. Creator Toolkit Affiliates (`creatorToolkit`)** | Bare links (`https://www.meshy.ai/`, `https://elevenlabs.io/sound-effects`, `https://cursor.com/`) with **NO partner/referral tags**! (`monetization.config.js:39-64`) | **$0.00** | Apply to affiliate programs (or PartnerStack/Impact) for AI game-dev tools / SFX libraries, append verified `?via=`/`?ref=` params, and label `rel="sponsored noopener noreferrer"` transparently! |
| **3. Multi-Portal Syndication (`export-syndicate.js`)** | Builds 16 ZIPs (`14.87 MiB`), bundles ~`470 KB` unused shared code per ZIP, blocked by trademarked `<title>`s (`Tetris`, `OutRun`, `Retro Bowl`, `Hoplite`). | **$0.00** | Strip trademarks cleanly first, fix `gameReady()` / `gameplayStart()` / `gameplayStop()` Poki & CrazyGames v3 SDK lifecycle hooks (`11/16` & `13/16` gaps!), shrink ZIP sizes (`< 2 MB` flagship, `< 300 KB` classic), and submit top 3 flagships (`Touge Legends 3D`, `Aegis Rampart`, `Draw & Smash`) to **GamePix (50% revshare, fast approval)**, **itch.io Web**, and **CrazyGames / Poki**. |
| **4. Direct Sponsor Slot / Bento Tile** | `sponsoredTile.enabled: false`, `partnerSlot.enabled: false` (`L26, 33`); instead every game page displays a `"Bookmark (Ctrl+D)"` self-promo card (`AdContainer.js:180-193`) right between canvas & controls! | **$0.00** | Keep `"Bookmark"` clean or remove `.player-ad-wrap` clutter above controls until an actual sponsor (`indie game studio`, `AI dev tool`, `hardware peripheral`) buys a direct weekly flat-rate slot (`sponsored` tag). Zero programmatic ad networks stays honored (`*.pages.dev` cannot serve root `ads.txt`). |

#### Cloudflare Free Tier Budget Math (`$0.00/mo` Safe Without Credit Card Overages)
- **Cloudflare Pages Static Edge (`dist/`):** Unlimited bandwidth + unlimited requests (`_routes.json` restricts Functions strictly to `/api/*` & `/c/*`). Removing unused `rapier3d-compat.mjs`, dead shared modules, and leaked `templates/` keeps `dist/` safely compact and well under Pages' `25 MiB`/file limit!
- **Pages Functions:** Free limit = **`100,000 req/day`**, **`10 ms` CPU time/req** (verified Cloudflare Docs). Keep `/api/leaderboard` edge-cached (`Cache-Control: public, max-age=30, stale-while-revalidate=60` once D1 is bound) + single-query atomic rate limits so traffic bursts don't exhaust daily Functions quota.
- **Cloudflare D1:** Free limit = **`5,000,000` rows read/day**, **`100,000` rows written/day**, **`500 MB` max DB** (`00:00 UTC` reset, verified Cloudflare Docs).
  - Current `GROUP BY player_name` leaderboard & `SELECT COUNT(*) FROM cartridges` could burn hundreds/thousands of scanned rows per request!
  - Switching to **`best_scores` PK index (`<= 25 rows/read`)** and **`meta_counters` (`1 row/read`)** slashes scanned rows per query drastically, keeping `$0.00/mo` operation comfortable.

---

### 6.3 Legal, Trademark, Privacy & UGC Security Audit

| Legal / Policy Risk Area | Exact Violating Assets / Files | Real-World Consequence | Mandatory Fix |
| :--- | :--- | :--- | :--- |
| **1. Protected Game Trademarks (`15 U.S.C. § 1114`)** | `retro-blocks` (`"Arcade Tetris"`), `neon-drift-3d` (`"OutRun Horizon"`), `pixel-gridiron` (`"Retro Bowl Pro"`), `glitch-dungeon` (`"LEVEL DEVIL'S CRYPT"`), `cyber-rogue` (`"Tactical Hoplite"`) + slug aliases/fuzzy search `tetris`/`hoplite` (`games-db.js`, HTML `<title>`) | Instant legal rejection from **Poki, CrazyGames, GamePix**, Cloudflare DMCA suspension, trademark claims from Tetris Holding / Sega / New Star Games. | Rename immediately across HTML `<title>`, H1s, `games-db.js`, slugs/copy: *"Master Blocks — Gravity Stacker"*, *"Touge Legends 3D — Sunset Horizon"*, *"Gridiron Blitz — Arcade Football"*, *"Trick Dungeon — Cursed Crypt"*, *"Shield & Hex — Tactical Vault"*. |
| **2. Contradictory Privacy & Terms Pages** | `scripts/generate-seo.js:281-291` (`nexoraplay.com`, `privacy@nexoraplay.com`, `"work with privacy-conscious ad networks"`) vs `Legal.js:180-239` & `site.config.js` (`nexoraplay.pages.dev`, `byswastik@gmail.com`, `"zero third-party ad trackers"`) | Deceptive trade-practice compliance risk (FTC/GDPR transparency requirements mismatch between pre-rendered Googlebot view and user SPA). | Single source of truth! Have `generate-seo.js` import `LegalView` + `SITE_CONFIG` directly, AND avoid exposing your personal `byswastik@gmail.com` inbox everywhere once you set up free role-based contact routing (`support@...` or Google Form / GitHub Issues support link + protected DMCA contact). |
| **3. Fake Hardcoded `4.7–4.9` Card Ratings** | `portal/metadata/games-db.js` (every single game hardcoded `4.7`–`4.9`) + `GameCard.js:39-41` vs `Reviews.js` (`"No ratings yet"`) | Violates FTC rule on fabricated reviews / `GEMINI.md` Rule 4 ("Zero Deceptive UI Theatre"). | Replace fake `★ 4.9` badges on unreviewed games with genuine player metrics (`"2P"` badge, `"NEW"`, `"OFFLINE READY"`, `"60FPS"`, `"BUILD LEVELS"`, or real aggregated review score ONLY once reviews exist!). |
| **4. User-Uploaded `/c/:id` UGC & Phishing Liability** | `functions/api/cart/[[id]].js:270` (`Cache-Control: public, max-age=31536000, immutable`) + weak edge check `117-139` | If malicious user uploads DMCA/phishing HTML to `/c/<id>` on `nexoraplay.pages.dev`, Cloudflare CDN caches it for 1 year even after D1 deletion! Google Safe Browsing could flag your entire `nexoraplay.pages.dev` origin! | Change `/api/cart/:id` cache header to `max-age=300, stale-while-revalidate=86400`; add `status` moderation column + `/api/cart/report` + **48-hour kill switch**; enforce identical strict CSP + external URL sanitizer on both edge POST and client render; add `<a href="/c/:id">` `X-Robots-Tag: noindex, nofollow`. |

---

## PART 7 — How to Exceed Poki: 5 Asymmetric Wedges + Phased Execution Roadmap

### 7.1 Why Copying Poki Loses — And How NexoraPlay Wins on `$0/mo`

Poki wins generic SEO via 1,500+ licensed games backed by millions in ad-ops. Competing head-on with `"16 games"` as a smaller blue clone of Poki is unwinnable. **Instead, exploit Poki's 5 structural blind spots:**

| Asymmetric MOAT Pillar | Poki's Structural Weakness | NexoraPlay's Winning Wedge (`$0/mo` Native) | Concrete Engineering Implementation |
| :--- | :--- | :--- | :--- |
| **1. Shareable Ghosts & Custom Level URLs (`?t=&g=`, `?p=`)** | Poki games run isolated inside ad wrappers — you can't race a friend's exact drift ghost or play their custom physics puzzle in a WhatsApp/Discord link. | Every run/custom circuit/puzzle compresses into a `< 1,800`-char URL (`TougeGhostCodec` / `SmashPuzzleCodec`) -> **asynchronous multiplayer at zero server cost!** | Fix `neon-drift-3d` SDK nonces, surface `"Challenge a Friend (Send Ghost Link)"` immediately on crash screen (`Rival Ghost` split delta live in HUD!), and showcase top community puzzles in a JSON gallery. |
| **2. Zero-Setup Vibe-Coder BYOG Studio (`Cartridge Studio`)** | Poki requires studio pitch approval & contracts to test an HTML5 prototype. | Any indie dev or AI-coding student using Antigravity/Claude/Cursor drops an `.html` file, plays offline immediately with `Three.js`+`Pixi`+`Rapier` pre-wired, and shares `/c/:id` in 1 click! | Fix `cart/[[id]].js` OOM/rate-limit/cache-takedown flaws, add external-URL pre-flight warnings + Remix button, and connect safe community PR submissions to `.github/workflows/cartridge-gatekeeper.yml`. |
| **3. Sub-2-Second Zero-Popup Arcade + Offline Commute Vault** | Poki interrupts nearly every launch & retry with video pre-rolls/mid-rolls and stops working offline. | **Zero video ads, zero pre-rolls, <250ms retry loops, live background canvas start screens, and genuine 1-tap Offline Vault PWA!** | Remove fake ad-break waits (`800ms`/`1200ms` in `GamePlayer.js:2652-2727` when zero sponsor video runs!), remove pre-consent blocker, optimize `sw.js` precache (**trimming 2.5 MB of dead vendor/logo baggage!**), fix offline `/game/<slug>` reload. |
| **4. Dedicated Same-Device Couch / Desk-Mate 2P Mode** | Hard to find clean same-keyboard / split-screen mobile 2P games amid Poki's ad clutter. | Position `/tag/2-player` as NexoraPlay's signature feature for classmates, siblings, & travel! | Fix `synthwave-tennis` `players: 2`, promote chess + tennis, and add split-screen / alternating-turn / shared-keyboard 2P modes to `Master Blocks` (`VS Trash Attack`), `Gridiron Blitz` (`2P Kickoff`), and `Color Fluid Lab` (`Seed Race`). |
| **5. True Speedrun-Grade Precision Showcase** | Generic portals have sloppy timer overlays and sloppy audio cleanup. | Built-in synchronized Speedrun Split Timer, verified personal-best cards (actual Canvas PNG snapshots!), and zero-popup Cinema Lights-Out mode! | Fix Cinema Mode `.control-bar` dark contrast (`09-cinema-mode.png`), fix `ShareCardModal` + `LevelUpModal`, capture real mid-action gameplay `.webp`/`.webm` thumbnails without UI button clutter! |

---

### 7.2 Prioritized Execution Roadmap (Beginner & AI-Fixer Friendly)

Follow these 4 strict phases in order. **Do NOT skip ahead to Phase 3 polish before Phase 0 blockers pass verification.**

#### Phase 0 — Stop the Bleeding (P0 Bugs, Broken Telemetry, Trademarks & Security)
1. **Fix `LevelUpModal.js:142-143, 169` + `xpRules.js:29-38`**: Delete `this.element.parentNode = document.body;`, update confetti palette, remove fake audio perks from `RANK_TIERS`.
2. **Fix Game <-> Portal Telemetry Across All 16 Games**:
   - Wire `neon-drift-3d` (`L2278-88`) to `NexoraSDK.gameplayStop(); NexoraSDK.gameOver({ score: finalDist, gameId: 'neon-drift-3d' });`!
   - Fix `laser-path:1553` `NexoraSDK.levelComplete({ level: currentLevelIdx + 1, score })`!
   - Fix `neon-knight:1437` bad object parameter + clean up double/triple raw un-nonced `postMessage` calls in `cyber-rogue`, `pixel-gridiron`, `quantum-pinball`, `retro-blocks`, `synthwave-tennis`, `word-block`, `neon-chess`.
3. **Fix Mobile HUD & Control Collisions**:
   - Set `supportsVirtualPad: false` in `games-db.js` for `neon-drift-3d`, `neon-knight`, `cyber-rogue`, `glitch-dungeon`.
   - Remove floating `#mobile-fs-prompt` over game viewport (`GamePlayer.js:595-600`).
4. **Fix Edge API Security & Honest HTTP Statuses**:
   - Replace `ALLOW_EPHEMERAL_FALLBACK` silent `HTTP 200` lies in `functions/api/scores.js` & `leaderboard.js` with honest `503`.
   - Fix `functions/api/cart/[[id]].js`: stream byte cap *before* `req.text()` (`413` OOM guard), atomic `ON CONFLICT ... WHERE count < ? RETURNING count`, salted `/64`-normalized IP hashes, replace `Cache-Control: immutable` with `max-age=300, stale-while-revalidate=86400`, add `status` moderation & `/api/cart/report`, fix `functions/c/[[id]].js` `404` + `noindex`.
   - Require `durationMs >= 1500` + per-game `maxPps` rate limit + HMAC `runToken` on `POST /api/scores`.
   - Provision real Cloudflare D1 (`wrangler.toml`) + create `migrations/0003_best_scores_and_moderation.sql` (`best_scores` materialized PK, `meta_counters`, `cartridge_reports`).
5. **Eradicate Legal Trademarks & Policy Contradictions Immediately**:
   - Strip `"Tetris"`, `"OutRun"`, `"Retro Bowl"`, `"Level Devil"`, `"Hoplite"` from `<title>`, `games-db.js`, and HTML overlays (`retro-blocks`, `neon-drift-3d`, `pixel-gridiron`, `glitch-dungeon`, `cyber-rogue`).
   - Make `scripts/generate-seo.js` reuse `LegalView` & `SITE_CONFIG` (zero `nexoraplay.com` / `"privacy@"` / `"ad network"` contradictions), fix `public/robots.txt`, remove fake hardcoded `4.7-4.9` ratings.

#### Phase 1 — Core Hygiene, Architecture Consolidation & Dead Bloat Removal
1. **Fix Portal Bugs:** `ShareCardModal.js:374` (`slide-in` instead of `visible`), `Home.js:447, 529` (`getCardSizeTier` boolean), `CommandPalette.js:270` (`data-index` on click), `router.js:297` (canonical `/` locale handling), `Sidebar.js:80` (`escapeHtml`), `Favorites.js:111` (`CSS.escape`), `QuestManager.js` (`genres: ['action','arcade']`, scale-normalized targets, pin daily play quests, drop `switch_theme`).
2. **Enforce Rule 10 & Responsive Mobile / RTL Fixes:**
   - Replace `.style.display = 'none'` in `Category.js:161` & `Tag.js:177` with `.remove()` / `.hidden`; remove legacy `theme-pink`/`matrix`/`synthwave` checks in `Toast.js:45-51` & inline `.style`; make `TouchController` use CSS vars cleanly.
   - Fix `<640px` mobile header visibility (`shell.css:1389-1394`) so Language (`#header-lang-btn`) & Quests remain reachable (e.g. compact icon pills or mobile menu bar); fix `.nexora-slot-copy { text-align: start; }` in `player.css:917`; fix Cinema Mode `.control-bar` dark theme in `09-cinema-mode.png`; fix `#cartridge-flagships-grid` horizontal scroller in `18-byog-cartridge-mobile.png`.
   - Translate hardcoded English UI strings in `Header.js` (`43, 97, 115, 119, 125, 147`) and check `ar`/`ja` fallback fonts.
3. **Eliminate Verified Bloat (`~2.51 MiB`+ Trimmed from SW/Vendor Pipeline!):**
   - Delete dead `public/sw.js` (keep `vite.config.js` single pipeline from root `sw.js`), deduplicate `manifest.json` -> `manifest.webmanifest`, stop `generate-seo.js:207` copying `games/templates/` into `dist/games/`.
   - Remove unused `nexora-audio.js`, `nexora-juice.js`, `nexora-touch.js` (after splitting `nexora-sdk.js` cleanly OR keeping ONLY actively imported modules) AND stop precaching unused `rapier3d-compat.mjs` (`1.76 MB`) & `og-image.png` (`428 KB`) in `sw.js` / `Prefetcher.syncAllGames()`.
   - Update `sw.js` to fall back `/game/<slug>` offline navigations to cached `'/'` shell when the game is cached, and avoid deleting `N-1` shell caches out from under live tabs.
   - Fix `export-syndicate.js` to bundle ONLY shared files actually referenced by each game (`< 2 MB` flagship ZIPs).

#### Phase 2 — Game Engine Polish, Visual Capture Pipeline & Authentic Testing
1. **Fix `NexoraSDK` Lifecycle & Game Readiness:**
   - Stop firing `notifyReady()` in constructor for async Three.js/PixiJS/Rapier games; fire explicit `NexoraSDK.gameReady()` on first rendered frame across all 16 games + `gameplayStart()` / `gameplayStop()` cleanly (removing implicit `pointerdown -> gameplayStart()` menu misfires).
   - Decouple `setSeed()` from global `Math.random` override; reorder `_destroy()` listeners before `loseContext()`.
2. **Fix `draw-to-smash` Dual Physics + `water-sort` Colorblindness:**
   - Remove dual Matter+Rapier world overhead (pick ONE engine cleanly + free Rapier joint anchors on teardown) and fix double camera shake (`L2372-77`).
   - Add crisp colorblind symbols/icons (`▲ ● ■ ★ ◆`) onto liquid segments in `water-sort` (`L1059-1115`), plus a 1-click toggle!
3. **Fix Visual Thumbnails & Hover `.webm` Pipeline (`capture-previews.js`):**
   - Hide Start Screens & ALL game HUD bars (via `?preview=1` mode) **BEFORE** video recording begins so `02-card-video-hover.png` & homepage cards showcase clean, vibrant, borderless gameplay art with zero cropped buttons (`+ TUBE`, `UNDO`, `Puzzle Mode`, `POINT P2`).
4. **Harden Real CI & Tests:**
   - Replace `LevelUpModal` / `OfflineVault` / `/api/telemetry` self-mocks in tests with real Chromium DOM + Miniflare D1/Worker integration assertions.
   - Wire `test-mutation-integrity.js`, `games-qa.spec.js`, `test-touge-v2.js`, `test-flagships-v2.js`, and `test-domain25-a11y.js` into `.github/workflows/ci.yml`; remove stale `18` screenshots in `visual-audit-results/`, `_archive/`, and outdated docs once tagged in Git history.

#### Phase 3 — Fun, Conversion, Monetization & Poki-Beating Launch
1. **Psychological Conversion Overhaul:** Remove pre-consent banner (zero trackers), kill `"16 games"` scarcity copy everywhere, implement 1-tap instant attract-canvas boots + `< 250ms` game retries, remove empty `"Bookmark"` fake banner clutter in `GamePlayer.js` above controls.
2. **Wire Honest `$0` Revenue:** Configure real HTTPS **itch.io / Ko-fi Gold Supporter + Template Kit** `checkoutUrl` (with guardian payout setup if under 18), attach legitimate tagged affiliate URLs in `creatorToolkit`, syndicate cleaned `Touge Legends 3D`, `Aegis Rampart`, and `Draw & Smash` to **GamePix / CrazyGames / itch.io** (`50%` revshare!).
3. **Double Down on the 5 Poki-Killing Wedges:** Expand same-device **2-Player Desk-Mate** lineup (`2 -> 5+` games), launch **Shareable Ghost Duel** viral loop on every crash screen in `Touge Legends 3D`, and open community BYOG PR curation through `cartridge-gatekeeper.yml`.

---

### Final Verification Checklist for Any AI Fixer Executing This Blueprint
After completing edits, an AI agent may ONLY declare production readiness when ALL of the following are directly observed passing in the workspace:
1. `npm run test:fast` exits `0` (with zero skipped/relaxed assertions & real `LevelUpModal` DOM check passing).
2. `npm run test:mutation` exits `0` (`100%` mutants killed).
3. `npm run build` produces clean `dist/` (`0` `templates/` inside `dist/games/`, single `manifest.webmanifest`, consistent `Legal` & SEO output, `< 20` lean precache shell assets).
4. `npx playwright test` (both `real-browser-smoke.spec.js` and `games-qa.spec.js`) + `node scripts/test-touge-v2.js` + `node scripts/test-flagships-v2.js` + `node tests/test-domain25-a11y.js` pass with **0 console errors, 0 page errors, 0 HTTP 404s**, AND verify real score round-trip in `Touge Legends 3D`, `Prism Logic`, and `Aegis Rampart`.
5. `node scripts/visual-browser-audit.js` runs fresh screenshots across Sunlit/OLED desktop + 390px mobile + Cinema Mode + Live Flagships, and every screenshot is inspected via `read_file` confirming zero HUD overlap (`FULLSCREEN` pill gone, single virtual pad), clean dark Cinema Mode bar, zero cropped thumbnail text, and clean zero-banner landing hero!
