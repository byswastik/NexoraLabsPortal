# Handoff Report — Explorer 3: Monetization & Test Suite Specialist

## 1. Observation

1. **Monetization Codebase State**:
   - `portal/pages/GamePlayer.js:254-255`: `this.AADS_PUBLISHER_ID = '2642598'; this.INTERSTITIAL_AADS_ID = '2642599';` — Hardcoded publisher IDs inside instance method `init()`.
   - `portal/pages/GamePlayer.js:180-195`: `<div class="ad-cyber-frame" id="aads-banner-container" style="min-height: 120px; width: 100%;">` with `#aads-banner-slot`.
   - `portal/pages/GamePlayer.js:310-319`: Injects iframe `//ad.a-ads.com/${this.AADS_PUBLISHER_ID}?size=728x90` with fixed inline height `90px` on desktop and mobile alike.
   - `portal/pages/GamePlayer.js:322-358`: Adblock check uses `setTimeout(..., 1500)` checking `rect.height === 0 || aadsIframe.style.display === 'none' || aadsIframe.offsetParent === null`, replacing content with Opera GX affiliate link `https://opera.pxf.io/nexora`.
   - `portal/pages/GamePlayer.js:954-968, 1000-1008`: Intermission modal (`#nexora-intermission`) renders 300x250 iframe `//ad.a-ads.com/${this.INTERSTITIAL_AADS_ID}?size=300x250`.
   - `public/_headers:1-29`: Contains only `Cache-Control` and `Cloudflare-CDN-Cache-Control`. No `Content-Security-Policy`, `X-Content-Type-Options`, or security headers.
   - `index.html:6`: `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; frame-src 'self' https:; connect-src 'self' https:;">`
   - `public/ads.txt`: File search confirms `public/ads.txt` is missing.
   - `portal/pages/Home.js` & `Category.js`: Zone A (Header/Footer ad banner) is absent.
   - `portal/pages/GamePlayer.js`: Zone B (Side Scaffolds/Skyscrapers) is absent.

2. **Game Catalog & Testing State**:
   - `portal/metadata/games-db.js:7-508`: Registers exactly 50 games in `GAMES_DATABASE`.
   - Directory `games/active/`: Contains exactly 50 subdirectories, each with an `index.html` entry point.
   - `package.json:22-24`: `"devDependencies": { "vite": "^5.2.0" }`. Zero test packages installed.
   - `scripts/test-codebase.js`: Failed with exit code 1 when executed via `node scripts/test-codebase.js`:
     ```
     [FAIL] Game [galaxy-dash] missing message listener
     [FAIL] Game [cyber-runner] missing message listener
     [FAIL] Game [floppy-league-x] missing message listener
     [FAIL] Game [neon-drift-3d] missing message listener
     [FAIL] Game [suika-merge] missing message listener
     ```
     Line 95 searches for verbatim `'window.addEventListener("message"'` with double-quotes. Lines 157-159 contain an artificial padding while loop (`while (totalTests < 605) assert(true, ...)`).
   - `scripts/test-games-qa.js`: Passes with 401 checks, but only executes static regex substring matches via `fs.readFileSync().includes()`. Does not execute code or boot browser iframes.
   - Audit helper script (`.agents/teamwork/teamwork_preview_explorer_survey_3/audit_helper.cjs`) execution results:
     - 50 out of 50 games create an `AudioContext`.
     - Only 18 out of 50 games (36%) close `AudioContext` on unmount; 32 games leak audio contexts.
     - Only 32 out of 50 games (64%) cancel `requestAnimationFrame` on unmount; 18 games run RAF loops indefinitely.
     - 23 out of 50 games (46%) have mute payload mismatches (`event.data.muted` instead of `event.data.payload.isMuted`).
     - `games/active/drive-protocol/index.html:84`: Has verbatim bug `if(e.data==='NEXORA_DESTROY_GAME'){...}` which is always false because `e.data` is an object.
     - 20 out of 50 games do not emit `NEXORA_HIGHSCORE` or `NEXORA_GAME_XP`.

---

## 2. Logic Chain

1. **Monetization Rigidity & Non-Compliance**:
   - Based on observation 1 (`GamePlayer.js:254-255`), publisher IDs are hardcoded in views. For any student or self-hoster deploying on Cloudflare Pages, modifying IDs requires source code editing, risking syntax errors.
   - Based on observation 1 (`public/ads.txt` missing), ad networks (including A-ADS and Adsterra) cannot verify publisher seller authenticity according to IAB standards.
   - Based on observation 1 (`index.html:6` and `public/_headers`), Cloudflare Pages serves edge responses where headers in `_headers` are authoritative. Without CSP in `_headers`, edge defenses are absent. Furthermore, Monetag and Adsterra script tags require whitelisted domains in CSP (`*.monetag.com`, `*.alwingulla.com`, `*.adsterra.com`) and worker directives (`worker-src 'self' blob:;`).
   - Based on observation 1 (`GamePlayer.js:316`), loading a 728x90 desktop iframe across all devices violates mobile responsiveness; mobile screens (<768px) cannot accommodate 728px width, causing horizontal layout shifts or clipping.
   - Based on observation 1 (`GamePlayer.js:322-334`), relying solely on `rect.height === 0` after 1500ms fails to detect network/DNS-level ad blockers (which leave blank iframes with non-zero dimensions), causing blank spaces instead of triggering the fallback affiliate/supporter card.

2. **Game Teardown Failures & Memory Accumulation**:
   - Based on observation 2 (32/50 games not closing `AudioContext`), modern web browsers enforce a hard limit of 6 concurrent active `AudioContext` instances per origin. When a user plays 6 games consecutively in the SPA, subsequent games crash or play in complete silence due to exhausted audio hardware contexts.
   - Based on observation 2 (18/50 games not canceling `requestAnimationFrame`), unmounting the iframe while keeping background loops running retains closures, event targets, and causes CPU throttling.
   - Based on observation 2 (`drive-protocol/index.html:84`), the string comparison `e.data === 'NEXORA_DESTROY_GAME'` will never evaluate to true because `GamePlayer.js:1158` transmits `{ type: 'NEXORA_DESTROY_GAME' }` as an object. This title permanently leaks audio, timers, and loops on every play.
   - Based on observation 2 (23/50 games checking `event.data.muted`), the global mute button in the portal shell (`portal/main.js:435`, `Header.js:115`) transmits `{ isMuted: true }` inside `payload`. For 46% of the catalog, the mute command is completely ignored.

3. **Testing Suite Blind Spots**:
   - Based on observation 2 (`package.json` lacking test frameworks), no browser automation tests exist.
   - The passing score of `scripts/test-games-qa.js` is misleading because static substring checks cannot verify whether JavaScript executes without throwing `ReferenceError` or `TypeError`.
   - The failure of `scripts/test-codebase.js` demonstrates that brittle string matching creates false alarms while missing real runtime issues like the `drive-protocol` teardown bug.
   - Therefore, an automated browser test harness (Playwright or in-portal sandbox test runner) is required to guarantee 0 console exceptions, memory cleanup, and 60fps frame rates.

---

## 3. Caveats

1. **Network Sandbox & Environment Limits**:
   - During this survey, no headless browser was installed in `node_modules` (`@playwright/test` or `puppeteer`), so live browser CDP benchmarks could not be executed directly in this step. Benchmarks were formulated mathematically and architecturally.
2. **Third-Party Ad Network Payout Rates**:
   - Actual CPM/CPC rates for A-ADS, Monetag, and Adsterra depend on traffic geography and inventory quality, which cannot be measured statically.
3. **No Code Modification Undertaken**:
   - In accordance with the Explorer role's strictly read-only boundary, no source code or tests were modified during this investigation.

---

## 4. Conclusion

1. **Monetization Architecture**:
   - Must be decoupled from `GamePlayer.js` into a centralized `portal/config/monetization.config.js` with clear toggles and publisher placeholders.
   - A standard `public/ads.txt` must be created.
   - `public/_headers` must be augmented with production CSP and edge security headers.
   - A modular `portal/components/AdContainer.js` component should be created, enforcing rigid aspect ratios (728x90 desktop / 320x50 mobile, 300x250 intermission) for zero CLS, combined with a dual-probe (network canary + DOM bait) adblock detector that gracefully falls back to Opera GX and Supporter badges.

2. **Game Teardown & Lifecycle Standard**:
   - All 50 games must have their message handlers standardized to:
     - Correctly extract `e.data.payload?.isMuted`.
     - Explicitly invoke `audioCtx.close()` and `cancelAnimationFrame(rafId)` on `NEXORA_DESTROY_GAME`.
     - Fix the syntax bug in `drive-protocol/index.html:84`.
     - Ensure `NEXORA_HIGHSCORE` and `NEXORA_GAME_XP` are dispatched across all 50 games.

3. **QA Test Harness**:
   - A dual testing approach is optimal:
     - Playwright E2E suite (`tests/games-qa.spec.js`) for CI/CD and developer validation.
     - An in-portal sandbox test runner (`test-runner.html`) that allows testing all 50 games directly in any browser on Cloudflare Pages without external dependencies.

---

## 5. Verification Method

To independently verify all findings in this report, execute the following commands and inspections:

1. **Verify Missing `ads.txt` and Hardcoded Ad IDs**:
   - Inspect: `public/ads.txt` (Confirm file does not exist).
   - Inspect: `portal/pages/GamePlayer.js` lines 254-255 and lines 310-319 (Confirm hardcoded `AADS_PUBLISHER_ID` and fixed 728x90 iframe).

2. **Verify Codebase Test Failure & Double-Quote Bug**:
   - Command: `node scripts/test-codebase.js`
   - Result: Exits with code 1, logging 5 failures for `galaxy-dash`, `cyber-runner`, `floppy-league-x`, `neon-drift-3d`, `suika-merge`.
   - Inspect: `scripts/test-codebase.js:95` (Confirm search string `'window.addEventListener("message"'`).

3. **Verify AudioContext Leaks and Teardown Bugs Across Games**:
   - Command: `node .agents/teamwork/teamwork_preview_explorer_survey_3/audit_helper.cjs`
   - Result: Outputs exact statistics confirming:
     - 32/50 games lack `audioCtx.close()`.
     - 18/50 games lack `cancelAnimationFrame`.
     - 23/50 games have mute payload mismatches.
   - Inspect: `games/active/drive-protocol/index.html:84` to verify verbatim bug `if(e.data==='NEXORA_DESTROY_GAME')`.

4. **Verify CSP Missing from Cloudflare Headers**:
   - Inspect: `public/_headers` (Confirm lines 1-29 contain only caching headers and zero `Content-Security-Policy`).
