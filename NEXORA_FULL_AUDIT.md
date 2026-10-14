# NEXORA LABS PORTAL — FULL PRODUCTION AUDIT

> Written for a **fixer AI** (or a smart kid) to follow step by step.
> Every item says **WHAT is wrong**, **WHERE** (file + line), **WHY it matters** (business / user / legal / tech), and **HOW to fix it** exactly.
> Audit date: 2026-10-11. Nothing in the code was changed by the auditor.

---

## 0. READ THIS FIRST — RULES FOR THE FIXER AI

1. **There is NO git repository in this folder** (`git status` → "not a git repository"). Before touching ANY file:
   ```powershell
   git init
   git add -A
   git commit -m "Baseline before audit fixes"
   ```
   Then make **one commit per fix ID** (e.g. `git commit -m "fix P0-03: iframe sandbox"`). If something breaks, `git revert` it.
2. Fix in priority order: **P0 → P1 → P2 → P3**. Do not start P2 while a P0 is open.
3. **Never "rewrite everything".** Small, surgical changes. Keep existing comments unless they are lies (lies = see §9 "AI slop").
4. After each fix: run `npm run dev`, open `http://localhost:5173`, open 3 different games, check the browser console has **zero red errors**.
5. Do **not** edit files inside `dist/` by hand. `dist/` is build output. Fix the source, then run `npm run build`.
6. Do **not** edit `games/shared/vendor/matter.min.js` (third-party library).
7. When a fix says "delete", move the file to a folder `_archive/` first instead of permanently deleting (safer), unless the item says otherwise.
8. If an instruction conflicts with what you see in the code (line numbers drift after edits), **search for the quoted code snippet** instead of trusting the line number.

### Severity legend
| Tag | Meaning |
|---|---|
| **P0 / Critical** | Breaks the product, causes legal/policy risk, or loses money. Fix before any public launch. |
| **P1 / High** | Users will notice and leave, or Google/ad networks will penalize. Fix before marketing. |
| **P2 / Medium** | Quality, maintainability, polish. Fix in first month. |
| **P3 / Low** | Nice to have. |

---

## 1. SHORT VERDICT (the honest version)

**This is a good-looking prototype, not a production product.** It looks like Poki at a glance, but under the paint:

- It is **AI-generated scaffolding with lots of "theatre"**: fake loading screens, fake boot logs, fake "diagnostics" (`LATENCY 0.08 ms`, `HEAP STACK: EXCELLENT`), fake "VERIFIED DEV" badges, a "tap to boost load" button that boosts nothing. Users and Google both punish fake stuff.
- **Core plumbing is broken in ways you can't see in a quick demo**: the game iframe sandbox blocks `localStorage` inside games (high scores/settings in games silently fail or throw), keyboard shortcuts on the parent page (`R` = reload, `S` = share) fire while people press WASD, the ambient synth drone starts playing sound on the first click anywhere, recent-games tracking stops working after a quest completes, XP is trivially farmable.
- **Monetization is not a real business yet**: it uses A-Ads (crypto banner network, very low CPM) with placeholder-looking IDs, an Opera GX affiliate link that looks made-up (`opera.pxf.io/nexora`), no AdSense / AdSense-for-Games, no consent banner (GDPR/CCPA), no privacy policy / terms / contact pages (AdSense will reject you without these), and the site title promises "Zero Video Ads" which boxes you out of the highest-paying ad format forever.
- **Legal risk**: games named/cloned after trademarked hits (Subway Surfers, Suika Game, Paper.io, Hole.io, Tetris-like "retro-blocks", "Floppy" bird-like). Poki licenses its games; this repo clones them.
- **SEO is weak**: canonical domain `nexora.io` (probably not owned), missing OG image, only a handful of prerendered pages, "40+ games" text when there are 50, no 404 (unknown URLs silently show home = "soft 404").
- **Content**: 50 small single-file games, heavily same-y ("neon-*", "cyber-*", "grid-*", dark+cyan). Poki wins on *variety and quality*, not count.

**Can it exceed Poki?** Not by adding features. Poki's moat is (1) licensed high-quality games + developer revenue share, (2) instant load, (3) kid-safe trust, (4) massive SEO. To compete: **cut the theatre, make 15 games genuinely great, fix the plumbing, get legal pages + consent + AdSense for Games, rename IP clones, and build a niche** (e.g. "best games for low-end school Chromebooks" or "no-download 2-player games"). Details in §10.

**Score today: 3.5 / 10 for production. Good bones (vanilla JS, small bundle, SPA, SDK idea) — maybe 7/10 after P0+P1 fixes.**

---

## 2. MAP OF THE CODEBASE (so you know where things live)

| Path | What it is | Status |
|---|---|---|
| `index.html` | SPA shell, meta tags, CSP | Needs fixes (§3.1) |
| `portal/main.js` | Boot, global audio, profile modal, mute | Many bugs (§3.2) |
| `portal/router/router.js` | History-API router | Bugs (§3.3) |
| `portal/pages/GamePlayer.js` | Game page, iframe, ads, XP, hotkeys | Most critical file (§3.4) |
| `portal/pages/Home.js, Category.js, Search.js, Favorites.js` | Other pages | §3.8 |
| `portal/components/*.js` | Header, Sidebar, GameCard, Ads, modals | §3.5–3.8 |
| `portal/utils/xpManager.js` | XP/levels/streaks | §3.6 |
| `portal/config/monetization.config.js` | Ad network IDs | §3.5 / §6 |
| `portal/metadata/games-db.js` | The game catalog (titles, tags, controls) | §5 |
| `portal/metadata/seo-manager.js` | Per-page meta + JSON-LD | §7 |
| `portal/styles/main.css` | 103 KB single stylesheet | §3.9 |
| `games/active/<slug>/index.html` | 50 single-file games | §4 |
| `games/shared/nexora-*.js` | Game SDK, audio, juice, touch libs | §4.1 |
| `scripts/*.js`, `tests/` | Factory, SEO generator, tests | §8 |
| `public/` | `_headers`, `_redirects`, `ads.txt`, logos, test-runner | §6/§7 |
| `dist/` | Old build output (stale) | §8 |
| `.agents/`, `prompts/`, `ORIGINAL_REQUEST.md`, `TEST_READY.md` | Leftover AI-agent logs | Remove from product (§9) |
| `fix-games.js`, `patcher.cjs` | One-off regex patch hacks | Archive (§8) |
| `manifest.json` (2 bytes = `{}`), `assets/styles/main.css` (21 bytes) | Empty/stub files | §3.1 / §8 |

---

## 3. PORTAL (THE WEBSITE AROUND THE GAMES)

### 3.1 `index.html`

**P0-01 — Content-Security-Policy allows ANY Cloudflare Pages site to run scripts on your domain.**
- Where: `index.html` line 6: `script-src ... https://*.pages.dev`.
- Why: anyone can create `evil.pages.dev` for free. If an attacker ever gets HTML injected (and this code uses `innerHTML` everywhere), they load their script from there and CSP will not stop it. CSP also has `'unsafe-eval'` and `'unsafe-inline'`, which mostly cancels the protection.
- Fix:
  1. Remove `https://*.pages.dev` from `script-src` and `frame-src`. If you deploy on `nexora-xyz.pages.dev`, list that one exact host only.
  2. Remove `'unsafe-eval'` (nothing in the portal needs `eval`; test after).
  3. Move the CSP from the `<meta>` tag to `public/_headers` (HTTP header) so it is in one place. A meta CSP and a header CSP both apply and the stricter wins → confusing bugs. Keep only one.
  4. Remove ad networks you don't use (`monetag`, `alwingulla`, `adsterra` are disabled in config).

**P0-02 — `alwingulla.com` / Monetag / Adsterra in the CSP.**
- Why: these are low-tier networks known for pop-unders, redirects and malvertising. Even being "allowed" signals intent. They destroy trust with parents/schools and can get your domain flagged by Google Safe Browsing / school filters. Poki-level trust = never use them.
- Fix: remove them from CSP and from `monetization.config.js` entirely (see §6).

**P1-01 — `user-scalable=no, maximum-scale=1.0` in viewport.**
- Where: line 5. Why: blocks pinch-zoom → WCAG 1.4.4 accessibility failure; Lighthouse flags it. Games that need no-zoom should handle it inside the game iframe, not the whole site.
- Fix: `<meta name="viewport" content="width=device-width, initial-scale=1">`. Inside each game's own `index.html` you may keep `user-scalable=no`.

**P1-02 — Wrong / unverified facts in meta tags.**
- "Play 40+ ... games" (lines 10, 48) — there are **50** game folders. Make this dynamic or say "50+". Better: generate it at build time from `games-db.js` length.
- `keywords` contains "phaser games" (line 11) — no game uses Phaser. Remove. Also `meta keywords` is ignored by Google; delete the whole tag.
- "unblocked games" keyword — this targets kids at school bypassing filters. That's real traffic, but it (a) is a COPPA/child-audience signal, (b) puts you on school blocklists. Decide deliberately (see §10). Default: remove.
- `canonical`, `og:url`, JSON-LD `url` all use `https://nexora.io/`. **Verify you own `nexora.io`.** If you deploy to a different domain, every canonical points Google to someone else's site → your pages won't index. Fix: put the real domain in ONE constant (e.g. `SITE_URL` in a `site.config.js`) and use it everywhere (index.html via Vite `transformIndexHtml`, sitemap, seo-manager, robots.txt).
- `og:image` = `/assets/logos/og-image.png` → **file does not exist** (there is no `assets/logos/` folder). Shares on WhatsApp/Discord/Twitter show no image. Fix: create a 1200×630 PNG/JPG (<300 KB) at `public/og-image.jpg` and point to it with an absolute URL.
- `<title>` "Zero Video Ads" — business trap, see §6 P0-20.

**P1-03 — `manifest.json` is literally `{}` and is not linked.**
- Why: PWA install will never work, yet `PwaPrompt.js` exists and `sw.js` is registered → you're shipping PWA code that can't do its job.
- Fix: write a real manifest at `public/manifest.webmanifest` with `name`, `short_name`, `start_url: "/"`, `display: "standalone"`, `background_color`, `theme_color: "#07090e"`, and icons 192×192 + 512×512 (+ a `maskable` one). Add `<link rel="manifest" href="/manifest.webmanifest">` in `index.html`. Delete root `manifest.json`.

**P2-01 — Fonts block render.** Google Fonts CSS from `fonts.googleapis.com` is render-blocking and is a GDPR issue in the EU (German courts fined sites for Google Fonts IP leakage). Fix: self-host Inter + Outfit as `woff2` in `public/fonts/`, use `font-display: swap`, and remove googleapis from CSP.

**P2-02 — No `<noscript>`**, no `apple-touch-icon`, favicon only as inline SVG data URI (Safari/old browsers ignore). Add `public/favicon.ico`, `public/apple-touch-icon.png` (180×180), and a `<noscript>` message with a list of game links (also helps SEO).

---

### 3.2 `portal/main.js`

**P0-03 — Background "synth drone" auto-plays sound on the first click anywhere.**
- Where: lines 155–162 (`bootDrone`) + lines 35–153.
- Why (psychology): unexpected audio is one of the top reasons people instantly close a tab, especially at school/work/night. Poki never plays portal sound. It also starts a `requestAnimationFrame` loop forever (`drawVisualizer`) burning battery on mobile.
- Fix: default the drone to **OFF**. Only start when the user explicitly presses the synth button in the header. Delete the `bootDrone` listener. In `drawVisualizer`, stop the loop when the canvas isn't on screen.

**P0-04 — The drone and the game mute are the same switch.**
- Where: `synthDrone.start()` writes `nexora_global_mute = 'false'` (line 94), `stop()` writes `'true'` (line 143). `toggleGlobalMute()` (line 390) toggles both.
- Why: a user who turns off the annoying ambient hum also **mutes every game**. A user who unmutes a game turns the hum back on. Two different intentions, one switch → confusion.
- Fix: two separate keys: `nexora_ambient_on` (drone, default false) and `nexora_game_muted` (games, default false). `start()/stop()` must only touch `nexora_ambient_on`. `toggleGlobalMute()` must only touch games. Update `Header.js` lines ~58–132 and `Toast.js` lines ~96–100 which also read `nexora_global_mute`.

**P1-03b — Click beep on EVERY link/button click.**
- Where: lines 245–255 (`playConsoleBeep` capture listener).
- Why: novelty for 10 seconds, annoying after. Also a separate `AudioContext` is created (`_nexoraUIAudioCtx`) — browsers limit how many contexts you can have; Safari warns.
- Fix: default OFF; add a "UI sounds" toggle in settings. Reuse ONE shared AudioContext for the whole portal.

**P0-05 — Stored XSS in the profile modal.**
- Where: line 318: `${profile.username}` inserted into `innerHTML` without escaping.
- Why: username comes from `localStorage`. If any code path (Sidebar profile editor, Reviews, Leaderboard) lets the user type a name, `<img src=x onerror=alert(1)>` executes. With a future backend/leaderboard it becomes a real cross-user XSS.
- Fix: create `portal/utils/escapeHtml.js`:
  ```js
  export function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  ```
  Use it on line 318 and **everywhere** user/localStorage/game-db data enters `innerHTML` (search the whole `portal/` folder for `innerHTML` and `${` — see §3.10). Delete the duplicate `escapeHtml` at the bottom of `GamePlayer.js` and import the shared one.
- Also: if `profile.username` is missing, the modal shows "ID NODE: undefined". Default to `"Player"`.

**P1-04 — Fake "security" text.** Line 339–340: `integrity status: 100% SECURED`, `sector priority: CORE EDGE`. Meaningless. Delete (see §9).

**P1-05 — Two achievement systems that don't know about each other.**
- `main.js` lines 283–290 define 6 badges computed on the fly (and "Reach level 3" reads `profile.level`, which `xpManager.js` never writes — XP level is computed from `nexora_player_xp`). So **"Level Overlord" may never unlock.**
- `xpManager.js` lines 116–150 keeps a separate persisted list `nexora_badges` (STREAK_3, RANK_n…), which the profile modal never shows.
- Also several badge descriptions reference specific games ("Log score in Floppy League X") — they only unlock if those games send scores (check §4).
- Fix: one module `portal/utils/achievements.js` with one list of badge definitions, persisted in `nexora_badges`, level read from `XPManager.getCurrentRank().level`. Profile modal renders from that.

**P1-06 — `history.pushState` is monkey-patched and the whole shell re-renders on every navigation.**
- Where: lines 507–541.
- Why: Sidebar + Header + MobileNav are destroyed and re-created via `innerHTML` on every route change → search input loses focus/typed text, CSS animations restart, listeners re-attached each time (risk of duplicates if any `init*` attaches to `document`). Also `popstate` is handled in **both** `main.js` (line 513) and `router.js` (line 16).
- Fix: Router should emit one event (e.g. `window.dispatchEvent(new CustomEvent('nexora:route', {detail:{path}}))`) after it renders. Shell components subscribe and **only update the active link class**, not re-render. Remove the `pushState` override.

**P2-03 — Hover prefetch of game HTML.** Lines 549–566: on every hover of any `/game/` link a `<link rel=prefetch>` is added and a `console.log` fires. On mobile, hover doesn't exist; on desktop sweeping the mouse across a grid prefetches dozens of games (bandwidth waste, also games' heavy PNG assets aren't prefetched so it doesn't even help much). Fix: prefetch only after the pointer rests 150 ms (`setTimeout` cleared on `mouseout`), skip if `navigator.connection?.saveData`, and remove `console.log`. There's also `portal/utils/prefetcher.js` — check whether it duplicates this; keep only one.

**P2-04 — `console.log` spam everywhere** ("Initiating Nexora OS Core Bootloader...", "Purge successful: sandbox context deleted."). Remove or gate behind `if (import.meta.env.DEV)`.

**P2-05 — Lots of globals on `window`** (`synthDrone`, `playConsoleBeep`, `openProfileModal`, `updateProfileAvatar`, `toggleGlobalMute`, `addPlayerXp`, `commandPalette`, `dailyQuestsModal`). Any game script, ad script, or extension can call `window.addPlayerXp(999999)`. Fix: export/import functions as modules; keep at most one namespaced object `window.Nexora` if truly needed.

---

### 3.3 `portal/router/router.js`

**P1-07 — No 404 page; unknown URLs show Home (soft-404).** Lines 74–77. Google treats this as "soft 404" and wastes crawl budget; users with a typo think the site is broken differently. Fix: add a `NotFoundView` with `<meta name="robots" content="noindex">`, a search box and popular games. Also configure the host to return HTTP 404 for unknown paths (see `_redirects` §7).

**P1-08 — Race condition on fast navigation.** `handleRoute` is `async` and waits 200 ms (line 63). Clicking two links quickly runs two `handleRoute`s in parallel → two views render, the first view's `init()` attaches listeners to DOM that's then replaced, its `unmount()` is never called (leaks intervals like gamepad polling at 50 ms and playtime heartbeat). Fix: keep a counter `const navId = ++this._navId;` at the start; after every `await`, `if (navId !== this._navId) return;`.

**P2-06 — Route params aren't decoded and trailing slashes break routes.** `/game/water-sort/` (trailing slash, which many hosts add and your prerendered `dist/game/<slug>/index.html` structure encourages!) doesn't match `^/game/([^/]+)$` → shows Home. Fix: normalize `path = path.replace(/\/+$/, '') || '/'` and `decodeURIComponent` params.

**P2-07 — Unmount before exit animation.** `unmount()` (line 54) runs, then 200 ms animation shows the already-torn-down page (iframe removed → blank flash). Minor; run unmount after the animation, or drop the exit animation (Poki has none — speed > animation).

**P2-08 — Error page says "CRITICAL SYSTEM FAULT ... REBOOT SYSTEM".** Scary for kids/parents. Use friendly copy: "Oops, this page didn't load. Go back home."

---

### 3.4 `portal/pages/GamePlayer.js` (most important page)

**P0-06 — The iframe sandbox breaks game storage.**
- Where: line 240 `sandbox="allow-scripts"` (no `allow-same-origin`).
- Why: a sandboxed iframe without `allow-same-origin` runs in an *opaque origin*. Inside it, **`localStorage`, `sessionStorage` and `indexedDB` throw `SecurityError`**. Any game that does `localStorage.getItem('best')` at top level **crashes on load**; ones wrapped in try/catch silently lose high scores. Also fetch/XHR of JSON or audio files from the game folder fail CORS (origin `null`). Fullscreen inside the game is blocked (`allow="fullscreen"` alone isn't enough under sandbox without `allow-fullscreen`... modern browsers use `allow`, but test), pointer lock (for shooters) blocked.
- Fix (choose one, A is recommended):
  - **A (recommended)**: Serve games from a **separate subdomain** (e.g. `games.yourdomain.com`) and use `sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"`. Different subdomain = games can't touch the portal's storage/cookies, but games get their own working storage. This is how Poki/CrazyGames do it.
  - **B (quick)**: Keep same domain, keep sandbox without same-origin, and make every game use the SDK's storage API (`NexoraSDK.storage.get/set`) that proxies through `postMessage` to the parent (the parent already has `NEXORA_SAVE_STATE`/`NEXORA_LOAD_STATE` handlers lines 1002–1029). Then grep all games for `localStorage` and replace. (See §4 for which games use localStorage directly.)
  - **Never** do `allow-scripts allow-same-origin` on the *same* origin — that lets the game remove its own sandbox and read the portal's storage.

**P0-07 — Parent-page hotkeys fire while the user is playing.**
- Where: lines 565–585. Keys: `F`, `T`, `C`, `M`, **`R` = reload game (progress lost!)**, **`S` = open share modal**, `P`.
- Why: before a user clicks into the iframe (and after any click on the page outside it, e.g. closing a toast), keystrokes go to the parent. A WASD player pressing **S** opens a modal; pressing **R** (common "restart"/"reload" key in games) wipes progress. Arrow keys and Space also **scroll the parent page** while playing. This is a real rage-quit bug.
- Fix:
  1. Remove single-letter hotkeys. Use them only with a modifier (`Shift+F`) **or** only when `document.activeElement` is a button in the control bar.
  2. Remove `R` hotkey entirely (reload is destructive; require a click + confirm "Restart game? Progress will be lost").
  3. Auto-focus the iframe when it loads: `this.iframeElement.focus()` in the load handler, and on click of the player container. (Each game should also call `window.focus()` on first pointerdown.)
  4. While on the game page, prevent default for Space/Arrow keys on the parent so the page doesn't scroll: in `onKeyDown`, `if ([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) e.preventDefault();` (only when target is body).

**P0-08 — Fake loading theatre delays play by ≥1.25 s every time.**
- Where: lines 204–217 (overlay, "TAP CORE TO BOOST LOAD"), 432–449 (`setTimeout(..., 1250)` AFTER load), 686–726 (`runBootLogs` fake "WebGL surface mapped (800x600 px)", "Sound drivers loaded securely"), 731–761 (`initLoadingMinigame` — tapping does nothing to loading but gives +25 XP).
- Why: **time-to-first-play is THE #1 metric for web game portals.** Every extra second loses ~7–10 % of players. Fake progress bars that don't reflect reality are a known trust-killer. The "boost load" tap is a deceptive pattern.
- Fix: Delete `runBootLogs`, `initLoadingMinigame`, the terminal div, the fake minigame markup. Show a simple game thumbnail + game title + spinner. Hide overlay **immediately** on `load` or, better, on the SDK message `NEXORA_GAME_READY` (games send it when the first frame is drawn) with a 10 s safety timeout that shows "Game is taking long — Reload".

**P0-09 — Fake diagnostics overlay.** Lines 219–227 + 766–796. Shows hard-coded lies (`LATENCY 0.08 ms (LOCAL CDN)`, `HEAP STACK: EXCELLENT`, `GFX VECTOR: HTML5 WebGL` — most games are Canvas2D). The FPS shown is the **parent page's** RAF, not the game's. Fix: delete the Diag button + overlay + loop. If you want real FPS, the game SDK must report it.

**P0-10 — XP economy is trivially farmable and inconsistent.**
- `+100 XP` on every iframe `load` (line 459) → pressing Reload = free XP. Plus `+25` per loading minigame.
- `+15 XP/min` heartbeat (lines 633–643) whenever tab visible — even if the game is paused or the user is AFK.
- `NEXORA_GAME_XP` (lines 994–1001) accepts **any number from the game**, and falls back to `score` → a game that sends score 250 000 gives 250 000 XP (instantly max level 10). Any game (or a malicious third-party game later) controls your economy.
- `NEXORA_GAME_OVER` gives +50, `registerNewScore` gives +50 and +100 → several overlapping awards per round.
- Why it matters: if levels are meaningless, retention features (XP, streaks, ranks) stop motivating. Psychology: rewards must feel *earned* and *scarce*.
- Fix: create `portal/utils/xpRules.js` with a single table of awards and caps, e.g. first play of a game today +50 (once per game per day), finished round +20 (max 10 rounds/day/game counted), new personal best +50, daily login per streak table. Clamp `NEXORA_GAME_XP` to `Math.min(xp, 50)` per message and per-day caps. Remove load-XP, minigame-XP. Heartbeat only counts when the SDK says gameplay is active (`NEXORA_GAMEPLAY_START/STOP`).

**P0-11 — "Recently played" stops updating after quest q1 is completed.**
- Where: lines 466–491. The `recentGames` update is **inside** `if (q1 && !q1.done) { ... }`. After the player plays 3 games and q1 becomes done, recent games are never recorded again → Home "Continue playing" row freezes. Also if `nexora_quests` hasn't been initialized, `q1` is undefined → recents never recorded at all.
- Fix: move the `recentGames` block out of the `if`, so it always runs. Wrap all `JSON.parse(localStorage...)` in a `safeJSON(key, fallback)` helper (corrupt storage currently crashes the load handler).

**P1-09 — Two quest systems.** `nexora_quests` (Sidebar + GamePlayer) and `nexora_daily_quests` (`DailyQuestsModal.js` lines 14, 37). They can show different progress for the "same" quests. Fix: one `questManager.js`, one key, daily reset by date string.

**P1-10 — Ad banner re-mounts on every reload and is double-mounted.**
- `mountBannerAd(slot)` called on every iframe `load` (line 452–455) → each Reload = new ad impression (artificial refresh = ad-network policy violation, can get account banned).
- `AdContainer.js` lines 712–752 **also** auto-runs `initMonetization()` with a `MutationObserver` on the entire `document.body` (subtree!) that mounts the same `#aads-banner-slot`. So two code paths race to fill one slot.
- Fix: mount the banner ONCE in `init()`; remove the call from the load handler; delete the auto-run + global MutationObserver at the bottom of `AdContainer.js` (lines 745–752) and call mount functions explicitly.

**P1-11 — Dead code: `triggerAdIntermission()`** (lines 1101–1255) is never called anywhere (grep confirms). It references `this.INTERSTITIAL_AADS_ID` which is never set. `monetization.config.js` `intermission.cooldownRounds` is never read. Decide: either wire a real, policy-compliant break (see §6) through the SDK `commercialBreak()` or delete the method. Do not keep 150 lines of dead UI.

**P1-12 — Visibility toasts on every tab switch.** Lines 1260–1272 show "OS Alert: Console throttled (Paused)" each time the user alt-tabs. Annoying. Keep the pause/resume postMessage, remove the toasts.

**P1-13 — Inconsistent message names to games.** Parent sends `NEXORA_SDK_PAUSE` (P key, line 581) but `NEXORA_PAUSE_GAME` on tab hide (line 1265). SDK accepts both (nexora-sdk.js line 73) — fine today but it's protocol drift. Define the protocol in ONE file `games/shared/protocol.js` (constants) and document it in `docs/sdk-protocol.md`. Also add a `version` field to every message.

**P1-14 — All `postMessage(..., '*')` to the iframe.** Lines 441–444, 581, 674–677, 933, 1017–1026, 1265, 1269, 1342 and `main.js` 433–436. Because the sandboxed origin is `null` you can't target it by origin, but after moving games to a subdomain (P0-06 A) use the exact origin `https://games.yourdomain.com`. The incoming check `event.source !== this.iframeElement?.contentWindow` (line 956) is good — keep it.

**P1-15 — Fullscreen doesn't work on iPhone.** `container.requestFullscreen()` (line 881) — iOS Safari (iPhone) doesn't support element fullscreen (only `<video>`). Users tap "TAP FOR FULLSCREEN" and nothing happens. Fix: feature-detect `document.fullscreenEnabled`; if false, use a CSS "pseudo-fullscreen" class (`position:fixed; inset:0; z-index:9999; height:100dvh`) and hide the mobile prompt text "fullscreen" → "Expand". Also use `webkitRequestFullscreen` fallback for older Safari iPad.

**P1-16 — Gamepad polling every 50 ms forever, even with no gamepad.** Lines 652–681. Use `window.addEventListener('gamepadconnected', ...)` to start polling only when a pad exists, use `requestAnimationFrame` instead of `setInterval`, and pick the first non-null pad (`[...navigator.getGamepads()].find(Boolean)`) — index 0 may be null while the pad is at index 1.

**P1-17 — "VERIFIED DEV" badge on every game** (line 361), and default fake controls (lines 76–84: if a game has no `controls` in the DB, the page invents "WASD + Space"). Both are lies. Remove the badge (or show only for real verified third-party devs). If controls are missing, show "See in-game instructions" and fix the DB (§5).

**P1-18 — The "ALL-AGES NON-VERBAL & KEYBOARD OPTIMIZED" pill** (line 152–154) and the generic icon guide (lines 95–143: "JUMP / LEAP — UP • SPACE • B") are the same for every game, even ones with no jump. Delete the generic guide; render only the game's real controls from the DB.

**P1-19 — Personal record shows 0 forever for most games.** Line 351 reads `localStorage nexora_highscore_<id>` on the parent; only updated by `registerNewScore` when a game sends `NEXORA_SUBMIT_SCORE`. Games that save their own best (inside the sandbox — which fails anyway, P0-06) never tell the parent. Fix: every game must call `NexoraSDK.submitScore(score)` at game over (§4).

**P2-09 — Ratings are local only and meaningless.** Like/Dislike (lines 801–857) only writes to the user's own localStorage. Nobody else sees it, and the DB probably shows fake rating numbers (§5). Either send to a real backend (Cloudflare Worker + D1/KV, simple counters) or remove the buttons. A like button that does nothing collective is "fake interactivity".

**P2-10 — `NEXORA_LOAD_STATE` does `JSON.parse` without try/catch** (line 1014) → corrupt state crashes the message handler. Also `NEXORA_SAVE_STATE` has no size limit (a game can fill 5 MB localStorage and break the whole portal: favorites, XP etc. all fail with QuotaExceededError). Fix: try/catch, max 100 KB per game, catch QuotaExceededError.

**P2-11 — Leftover timers after leaving the page.** `runBootLogs` setTimeouts, the iframe `load` listener (can fire after unmount when `src='about:blank'` → awards XP + records play for a game you left!). In `unmount()`, remove the load listener *before* setting `src = 'about:blank'`. Store timeouts and clear them.

**P2-12 — The page is enormous inline HTML with inline styles.** ~400 lines of template with `style="..."` everywhere. Hard to maintain, impossible to theme. Move styles into `main.css` classes. Split into `PlayerHeader`, `ControlBar`, `ControlsCard`, `MetaCard` components.

**P2-13 — "Theater", "Lights Out", "TouchHUD", "Diag", "Share" — too many buttons (choice overload).** Poki's game page has: fullscreen, like/dislike, share — that's it. Keep: Fullscreen, Mute, Like/Dislike, Favorite, Share. Move the rest into a "⋯" menu or delete (Theater + Lights Out do almost the same thing).

**P2-14 — PiP mode on scroll** (lines 611–630): the game shrinks into a corner when scrolling down to read description. For games (not videos) this is confusing and breaks the game's canvas sizing (games resize to tiny). Remove, or make it opt-in.

**P3-01 — Copywriting is "cyber-OS cosplay"**: "SYSTEM SYNOPSIS", "Index Classifiers", "Developer Core", "SYSTEMS RECOMMENDED / UP NEXT", "Reset Console Link", "REBOOT CORE". Kids and casual players don't parse this. Use plain words: "About this game", "Tags", "Developer", "More games like this", "Restart". (Brand voice can stay in headings, not in functional labels.)

---

### 3.5 `portal/components/AdContainer.js` + `portal/config/monetization.config.js`

**P1-20 — Ad-block "detection" punishes normal users.** `detectAdBlock()` (lines 332–433) treats a **1.2 s timeout** on `https://ad.a-ads.com/favicon.ico` as "ad blocker". Slow mobile network / school firewall / A-Ads being down = user is treated as blocker. Then it shows an Opera GX ad instead (so "blocked" users still get an ad — just yours). Fix: only use the DOM bait probe; if you keep the network probe, require *both* probes to agree; never show guilt-trip messages.

**P1-21 — Opera GX affiliate link looks fake/unregistered.** `https://opera.pxf.io/nexora` (config line 41, AdContainer lines 466/507/531, GamePlayer line 21). Real Impact/pxf links look like `opera.pxf.io/c/<id>/<id>/<id>`. If this is not a real tracked link, every fallback banner earns **$0**. Also the intermission card claims Opera GX has "Zero Frame Drops on HTML5 Games" — unverifiable advertising claim. Fix: register at Opera's affiliate program (Impact), paste the real link in ONE place (config), import it everywhere else. Remove the hard-coded duplicates. Mark affiliate links with `rel="sponsored noopener"` (Google requirement for paid links).

**P1-22 — GitHub "star us" link** `https://github.com/NexoraLabs/portal` — verify this repo exists and is public, otherwise it's a dead link labeled "AD-FREE GAMING ACTIVE • NEXORA SUPPORTER".

**P1-23 — A-Ads IDs** `2642598` used for desktop AND mobile AND default; `2642599` for 300×250. A-Ads units are size-specific; a 728×90 unit ID requested with `?size=320x50` may show nothing or wrong creative. Create separate units per size in the A-Ads dashboard. Note A-Ads pays in crypto with very low CPM (cents) — not a real revenue plan (§6).

**P2-15 — Ad iframe has no `sandbox`.** Lines 598–605 / 658–665. Third-party ad iframes should be `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"` to stop redirect-ads hijacking the tab (common on low-tier networks). Also `src="//ad.a-ads.com/..."` protocol-relative — use `https://`.

**P2-16 — `iframe.onerror` never fires for iframes** (lines 611, 670) — browsers don't fire `error` on iframe load failures. The fallback never triggers. Use a timeout + `load` check or remove.

**P2-17 — Global `MutationObserver` on `document.body` subtree** (lines 736–741) runs on every DOM change of the whole SPA (every card render, every toast) forever. Remove (see P1-10).

**P2-18 — 300 lines of CSS inside a JS string** (lines 33–317). Move to `main.css`.

### 3.6 `portal/utils/xpManager.js`

- **P1-24 — Streak multiplier stacks on top of everything**, up to 2.5× (line 39–42), including the daily login bonus which already scales with streak (line 92–93: `50 * min(streak,7) * multiplier` → day 7 = 350×2.5 = 875 XP just for opening the site). Level 10 needs 50 000 XP. Combined with farmable XP (P0-10) the curve is broken in both directions. Fix: one design doc table; simulate 30 days of a "normal" player (3 sessions/week, 15 min) and tune so level 5 ≈ week 2, level 10 ≈ month 3.
- **P1-25 — Streak uses local `toDateString()`** (line 74–82): changing device clock/timezone farms streaks; travelling breaks streaks. Fine for localStorage-only, but be aware. Add "streak freeze" (1 free miss/week) — psychology: losing a 20-day streak makes people quit forever (Duolingo learned this).
- **P2-19 — Level-up shows toast AND full-screen modal AND badge toast at once** (lines 157–161) — 3 popups stacked while the user is mid-game. Rule: **never open a modal over a running game.** Queue celebrations; show them on game over or when the user leaves the game.
- **P2-20 — `parseInt` of corrupted storage → NaN** (line 25) → XP becomes `NaN` forever. Guard: `Number.isFinite(x) ? x : 0`.

### 3.7 Header / Sidebar / MobileNav / Toast / modals (portal/components)

(Read the files to confirm details; these are the patterns found by grep across them.)
- **P1-26 — `nexora_global_mute` read in Header.js (58, 62, 100, 116), Toast.js (96, 100)** — same coupling bug as P0-04. Toasts play sounds (Toast.js ~96) → another unexpected sound source.
- **P1-27 — Username stored in two places**: `nexora_username` and `nexora_user_profile.username` (Leaderboard.js 52–53, Reviews.js 40–41, ShareCardModal.js 281–282). Pick one (`nexora_user_profile`) and migrate on boot.
- **P0-12 — Fake leaderboard and fake reviews (check and remove).** `Leaderboard.js` and `Reviews.js` have no backend (no `fetch` anywhere in the portal). Any other names/scores/reviews they display are invented. Displaying fabricated user reviews or rankings as real is **deceptive under FTC rules (16 CFR Part 465 — the 2024 rule bans fake reviews, fines up to ~$51k per violation)** and EU consumer law (Omnibus Directive). Fix: either (a) label clearly as "Your local scores" and show only the player's own data, or (b) build a real backend (Cloudflare Worker + D1) with moderation. Never seed fake reviews.
- **P2-21 — CommandPalette / DailyQuests / LevelUp / ShareCard / PwaPrompt / NextGameDrawer** all build HTML strings with `innerHTML`. Audit every `${...}` for escaping (§3.10). Make every modal: closable with `Esc`, focus-trapped, `role="dialog" aria-modal="true" aria-labelledby`, returns focus to the trigger on close.
- **P2-22 — PwaPrompt** shows an install prompt while `manifest.json` is `{}` → `beforeinstallprompt` never fires on Chrome; on iOS there's no API. Fix manifest first (P1-03), show the prompt only after the 3rd session, never during gameplay.
- **P2-23 — NextGameDrawer** opens on `NEXORA_GAME_OVER`. Good idea (retention), but make sure it doesn't cover the game's own "Play again" button — Poki shows suggestions *beside* the game, not on top. Add a clear "Play again" as the primary action.
- **P2-24 — TouchController** (virtual joystick overlay on the parent page) sends `NEXORA_GAMEPAD_INPUT`, but **only 5 games listen** to that message (cyber-runner, floppy-league-x, galaxy-dash, neon-drift-3d, suika-merge). For 45 games the TouchHUD button shows a joystick that does nothing. Fix: show the TouchHUD button only if the game's DB entry says `"supportsVirtualPad": true`.

### 3.8 Pages: Home, Category, Search, Favorites

- **P1-28 — "Offline cached" filter is a lie.** `nexora_cached_<id>` is set to `true` whenever you open a game page (GamePlayer line 414) — not when the service worker actually cached it. Pages (Home 246/629, Category 24/112, Favorites 31/103, CommandPalette 108) use it to show "available offline". Fix: ask the real cache: `const c = await caches.open('nexora-games-vN'); const hit = await c.match('/games/active/'+id+'/index.html')` (and images/assets of that game too), or remove the offline badge.
- **P2-25 — Home.js is 34 KB of string templates.** Many sections (hero, trending, continue playing, favorites, categories). Psychology/UX: Poki's home is *a dense grid of game tiles, nothing else above the fold*. The user came to play. Put the game grid first; remove hero banners, XP widgets, quests from above the fold on mobile.
- **P2-26 — Only 4 categories (racing 6, action 12, arcade 16, puzzle 16)** but **118 unique tags for 50 games**. Tags are free-text chaos ("Pseudo-3D", "Outrun", "Parallax"...). Fix: define ~15 controlled tags (e.g. `2-player`, `io`, `merge`, `physics`, `runner`, `shooter`, `strategy`, `chess-board`, `word`, `rhythm`, `idle`, `racing`, `sports`, `casual`, `brain`), map each game to 2–4 of them, and make each tag a crawlable page (`/tag/merge`). Category pages are your #1 SEO landing pages.
- **P2-27 — Search** uses `portal/utils/fuzzySearch.js`; ensure search also matches tags & description, debounces input (150 ms), and supports `?q=` deep links (router passes `query` — verify Search.js uses it). Add "no results → show popular games".

### 3.9 `portal/styles/main.css` (103 KB)

- **P2-28 — One 103 KB stylesheet** for a site whose JS is ~200 KB. Lots of glows/animations (`cyber-grid-overlay`, `aurora-glow`, `floating-particles` in index.html lines 64–66 are fixed full-screen animated layers). On low-end Chromebooks/phones (= the core audience of web games) these cost FPS **while a game is running underneath**. Fix: (1) pause/hide decorative layers on the game page (`body.on-game-page .aurora-glow{display:none}`), (2) respect `@media (prefers-reduced-motion: reduce)` – disable all non-essential animation, (3) run PurgeCSS / check unused selectors (Chrome DevTools → Coverage tab) and delete dead rules, (4) avoid `backdrop-filter` on large areas (very expensive on mobile GPUs).
- **P2-29 — Contrast**: neon cyan on near-black is fine, but `--text-dim` grey texts at 0.65–0.75 rem are likely below WCAG AA 4.5:1. Check with Lighthouse; minimum body font 14 px.
- **P3-02 — `assets/styles/main.css` (21 bytes) at repo root is an orphan** – delete.

### 3.10 Cross-cutting portal rules (apply everywhere)

1. **Escaping**: Search all of `portal/` for `innerHTML`. For every template literal `${x}` where `x` can come from localStorage, URL, game DB, or a game postMessage → wrap with `escapeHtml(x)`. Attribute values too (`href="${url}"` must be validated to start with `https://` or `/`).
2. **Safe storage**: create `portal/utils/storage.js` with `getJSON(key, fallback)`, `setJSON(key, value)` that catch parse errors and `QuotaExceededError`. Replace all raw `JSON.parse(localStorage.getItem(...))` (there are dozens). Put all keys in one `KEYS` object so you can see the whole data model (today: ~30 different `nexora_*` keys scattered across 15 files).
3. **Data versioning**: store `nexora_schema_version`; write a migration function for when you change shapes.
4. **No `console.log` in production** (use a tiny `log()` that's silent unless `import.meta.env.DEV`).
5. **Errors**: add `window.addEventListener('error')` + `unhandledrejection` reporting (Sentry free tier or a Cloudflare Worker endpoint). Today, if a game crashes in a user's browser, you will never know.

---

## 4. THE GAMES (`games/active/*`, `games/shared/*`)

> How these findings were produced: an automated scan of all 50 `index.html` files (patterns for storage, SDK, input, timing, audio, messaging) + spot reading. Each game still needs a **manual play-test** using the checklist in §4.4. The table in §4.3 tells you what to look at first.

### 4.1 Systemic (affects many/all games)

**P0-13 — Six of the most polished games will crash inside the portal.**
- Games: `cyber-runner` (line 397), `floppy-league-x` (332), `galaxy-dash` (387), `neon-drift-3d` (409), `suika-merge` (399), `subway-runner` (353).
- They call `localStorage.getItem(...)` at the top level of the script, not in try/catch. Inside the portal's iframe (`sandbox="allow-scripts"`, no `allow-same-origin` — GamePlayer.js line 240) reading `localStorage` **throws `SecurityError`** → the whole `<script>` stops → black/blank game.
- Opening the game file directly (`/games/active/cyber-runner/index.html`) works, which is probably why it was never noticed.
- Fix (do after deciding P0-06): replace every `localStorage` call in games with a tiny safe wrapper placed at the top of each game's script:
  ```js
  const store = (() => {
    let mem = {};
    try { const k='__t'; localStorage.setItem(k,k); localStorage.removeItem(k);
          return { get:k=>localStorage.getItem(k), set:(k,v)=>localStorage.setItem(k,String(v)) }; }
    catch { return { get:k=>(k in mem?mem[k]:null), set:(k,v)=>{mem[k]=String(v);} }; }
  })();
  ```
  Then `localStorage.getItem(` → `store.get(`, `localStorage.setItem(` → `store.set(`. Long-term, move to the shared SDK (P0-14) and persist through the parent (`NEXORA_SAVE_STATE`).
- Verify: open each of the 6 games **through the portal** (`/game/<slug>`), check console has no `SecurityError`, play one round, reload, confirm coins/upgrades still there (only true after P0-06 option A or parent persistence).

**P0-14 — The shared SDK is not used by ANY game.**
- `games/shared/nexora-sdk.js` (8.5 KB), `nexora-audio.js`, `nexora-juice.js`, `nexora-touch.js` — **0 of 50 games include them** (grep for `nexora-sdk` in games = 0 hits). Instead each game has a copy-pasted, regex-injected message handler (by `patcher.cjs`) — e.g. `cosmic-swarm/index.html` lines 78–106 — with hacks like `if (typeof sdkMuted !== 'undefined') sdkMuted = muteState;`.
- Consequences: 50 different, drifting implementations; fixing a protocol bug means editing 50 files.
- Fix plan:
  1. Finish `games/shared/nexora-sdk.js` as the single client (API: `NexoraSDK.init({gameId})`, `.gameReady()`, `.gameplayStart()`, `.gameplayStop()`, `.submitScore(n)`, `.gameOver({score})`, `.commercialBreak()` → Promise, `.rewardedBreak()` → Promise<boolean>, `.storage.get/set`, `.onPause(cb)`, `.onResume(cb)`, `.onMute(cb)`, `.onDestroy(cb)`).
  2. Make `commercialBreak()` **always resolve** within a timeout (e.g. 8 s) even if no ad loads – a game must never hang waiting for an ad.
  3. In each game: add `<script src="/games/shared/nexora-sdk.js"></script>` before the game script, delete the inline handler block, call the API. Do it one game per commit, test each.
  4. Delete `patcher.cjs` afterwards.

**P0-15 — Pause does nothing in 45 of 50 games.** Only 5 games (cyber-runner, floppy-league-x, galaxy-dash, neon-drift-3d, suika-merge) handle `NEXORA_PAUSE_GAME`/`NEXORA_SDK_PAUSE`. **No game listens to `visibilitychange`.** So when the user switches tab or the parent shows an overlay, games keep running (the player dies in the background, audio keeps playing on some browsers; `requestAnimationFrame` throttles but `setTimeout`-driven logic doesn't). Ad policies (AdSense for Games / Poki-style breaks) require the game to pause and mute during ads. Fix: via SDK `onPause/onResume` + each game freezing its update loop (keep drawing a "Paused" overlay).

**P1-29 — Only 6 games handle `devicePixelRatio`** (neon-moto, orbit-dash, paper-io-clone, stickman-rope, subway-runner, tower-defense-neon). The other 44 render blurry on every phone and Retina Mac. Fix per game: `canvas.width = cssW * dpr; canvas.height = cssH * dpr; ctx.setTransform(dpr,0,0,dpr,0,0);` on resize (cap dpr at 2 for performance).

**P1-30 — Frame-rate dependent games (run 2× speed on 120/144 Hz screens).** Scan shows no delta-time pattern in: `draw-to-smash`, `dual-circuit`, `grid-claim`, `grid-connect-4`, `neon-chess`, `void-ping` (chess/connect-4 are turn-based so fine). For the action ones and for every other game, verify the update uses `dt = Math.min((now - last)/1000, 1/20)` and multiplies all speeds by `dt`. Test with Chrome DevTools → Rendering → "Emulate a focused page"… or simply on a 120 Hz phone/iPad Pro.

**P1-31 — No game focuses itself.** 0 games call `.focus()`. Keyboard games won't receive keys until the user clicks into the iframe; combined with P0-07 the parent receives them instead. Fix in every game: `window.addEventListener('pointerdown', () => window.focus(), {once:false})` and call `window.focus()` when the start screen is shown. Parent: `iframe.focus()` after load.

**P1-32 — No game uses ads hooks / gameplayStart/Stop** (0 hits for `commercialBreak|rewardedBreak|gameplayStart`). So there is no way to run a video/interstitial at natural breaks or offer rewarded "continue" — the highest-earning, most user-friendly ad format in web games. Plan it via SDK (P0-14) once you have an ad provider (§6).

**P1-33 — "fix-games.js" injected fake code into 7 games:** `glitch-typing, hex-merge, neon-strike-force, quantum-pinball, synthwave-tennis, water-sort, word-block` contain `window.addEventListener("message", ()=>{});` and/or `window.parent.postMessage({score:0}, "*");` — empty listener + meaningless message whose only purpose was to make a string-matching test pass (e.g. `water-sort/index.html` line 393). Remove those injected lines; integrate the real SDK instead.

**P1-34 — Every game creates its own `AudioContext`** (scan: 40 games). Ok inside separate iframes, but make sure each one: creates/resumes it **only on first user gesture** (iOS requirement), closes it on destroy, and respects mute *before* the first sound. Several games set mute only via `isMuted`/`sdkMuted`/`muted` variable guesses (cosmic-swarm lines 91–96, 117–120) — fragile. SDK `nexora-audio.js` should own one master `GainNode`; mute = `gain.value = 0`.

**P1-35 — Touch support is shallow.** Scan: most games have exactly 2 touch/pointer listeners. Each game must be **fully playable on a phone in portrait** without the parent TouchHUD: test every one. Games with keyboard-only mechanics (e.g. chess is fine with taps; `glitch-typing` needs an on-screen keyboard; racing games need on-screen steer buttons) → either add touch controls or mark `"mobile": false` in the DB and hide them on mobile (Poki hides desktop-only games on phones). Also add `touch-action: none` on the canvas and `overscroll-behavior: none` on `body` inside games to stop pull-to-refresh.

**P2-30 — Huge PNG assets.** `cosmic-swarm/assets/*.png` (716 KB + 584 KB), `cyber-drifter-2099/assets/*` (556 + 646 + 823 KB), `neon-knight/assets/*` (508 + 455 KB) and `public/assets/images/logo_*.png` (640 KB–1.1 MB each, used as card thumbnails!). A sprite drawn at 64 px doesn't need a 1024 px 700 KB PNG. Fix: resize to 2× the max drawn size, convert to WebP (quality 80) → typically 20–60 KB. Thumbnails: 400×300 WebP ≤ 40 KB, plus `loading="lazy"` and `width/height` attributes. This alone can cut first-play load by several MB on those games.

**P2-31 — Visual sameness.** 9 slugs start with `neon-`, 5 with `cyber-`, 4 with `grid-`, 3 `hex-`; almost everything is dark background + cyan/magenta. From a player-psychology view, variety drives exploration: thumbnails that all look the same don't get clicked. Give each game its own palette/art direction (bright casual for merge/sort/word games, realistic-ish for sports, etc.).

**P2-32 — 6 near-duplicate racing/driving games** (`cyber-drift`, `cyber-drifter-2099`, `neon-drift-3d`, `neon-racer`, `drive-protocol`, `neon-moto`) and 2 grapple games (`grapple-node` "Grapple Node", `stickman-rope` "Grapple Wire"). Thin/duplicate content hurts SEO ("scaled content") and dilutes ratings. Keep the best 2 racers, merge or delete the rest.

**P2-33 — Factory-name leftovers:** `neon-snake-7`, `plasma-assault-5`, `shatter-crush-8` (numbers from `scripts/game-factory.js` batches). Slugs are public URLs — rename to clean slugs (`neon-snake`, …) and add 301 redirects in `_redirects` from old to new.

**P3-03 — `games/templates/game-template/index.html`** should become the canonical starting point: SDK include, safe storage, DPR resize, dt loop, pause overlay, focus, touch, mute — so every new game starts correct.

### 4.2 Legal / IP (games)

**P0-16 — Trademarked names in public URLs.** Titles were renamed, but slugs (which are the URLs Google indexes and users share) still are: `subway-runner` (Subway Surfers – SYBO/Miniclip), `suika-merge` (Suika Game – Aladdin X), `paper-io-clone` (Paper.io – Voodoo), `hole-io-clone` (Hole.io – Voodoo), `floppy-league-x` (evokes Flappy Bird). Words like "clone" in the URL are also an admission. `retro-blocks` "Retro Blocks" – if it's a falling-tetromino game, The Tetris Company aggressively enforces trade dress (look & feel: 10×20 well, 7 tetrominoes, their colors) even without the name (Tetris Holding v. Xio Interactive, 2012).
- Fix: rename slugs to neutral names matching current titles (`neon-drops`, `neon-grid-runner`, `territory-io`, `singularity-io`, …), add 301s, change tags/descriptions to not mention the original games, and for `retro-blocks` change the mechanics/look meaningfully (e.g. different board size, pentominoes, non-standard colors) or remove it.
- Don't copy art/sounds/levels from originals. Mechanics alone are generally not copyrightable, names and look/feel are.

**P1-36 — "Creator" field is fake.** 17 different invented studios ("Grandmaster AI", "Apex Systems", "Ghost Networks", …) and **"Antigravity Premium/Core/Casual/Brain…"** (the AI tool name leaks into the product, 29 games). Presenting invented developers as real is misleading. Fix: set creator to `"Nexora Labs"` for in-house games. Only show third-party developer names when real developers submit games.

### 4.3 Per-game priority table (from the automated scan)

Legend: **LS** = crashes from top-level localStorage in sandbox · **Pause** = handles pause msg · **DPR** = handles Retina · **dt** = delta-time found · **Stub** = fix-games.js fake lines present · **IP** = trademark/naming risk.

| Game | KB | LS crash | Pause | DPR | dt | Stub | IP / Notes | First action |
|---|---|---|---|---|---|---|---|---|
| cosmic-swarm | 28 | – | ✗ | ✗ | ✓ | – | 1.3 MB PNGs | compress assets, pause |
| cyber-city-builder | 14 | – | ✗ | ✗ | ✓ | – | | pause, DPR |
| cyber-drift | 14 | – | ✗ | ✗ | ✓ | – | duplicate racer | merge/delete |
| cyber-drifter-2099 | 21 | – | ✗ | ✗ | ✓ | – | 2 MB PNGs | compress, pause |
| cyber-rogue | 14 | – | ✗ | ✗ | ✓ | – | uses SAVE_STATE | pause |
| **cyber-runner** | 48 | **✓ CRASH** | ✓ | ✗ | ✓ | – | flagship | **fix storage (P0-13)** |
| draw-to-smash | 16 | – | ✗ | ✗ | ✗? | – | only Matter.js user — verify it loads `/games/shared/vendor/matter.min.js` | dt, pause |
| drive-protocol | 17 | – | ✗ | ✗ | ✓ | – | duplicate racer | merge/delete |
| dual-circuit | 14 | – | ✗ | ✗ | ✗? | – | | dt check |
| **floppy-league-x** | 32 | **✓ CRASH** | ✓ | ✗ | ✓ | – | Flappy-like name | **fix storage**, rename |
| **galaxy-dash** | 43 | **✓ CRASH** | ✓ | ✗ | ✓ | – | | **fix storage** |
| glitch-dungeon | 19 | – | ✗ | ✗ | ✓ | – | | pause |
| glitch-typing | 15 | – | ✗ | ✗ | ✓ | **✓** | needs mobile keyboard | remove stub, mobile flag |
| grapple-node | 12 | – | ✗ | ✗ | ✓ | – | dup of stickman-rope | pick one |
| gravity-shift | 12 | – | ✗ | ✗ | ✓ | – | uses SAVE_STATE | pause |
| grid-claim | 16 | – | ✗ | ✗ | ✗? | – | | dt check |
| grid-connect-4 | 11 | – | ✗ | ✗ | n/a | – | turn-based; check AI & win detection incl. diagonals | test AI |
| grid-overload | 20 | – | ✗ | ✗ | ✓ | – | | pause |
| grid-shooter | 17 | – | ✗ | ✗ | ✓ | – | | pause |
| hex-defense | 15 | – | ✗ | ✗ | ✓ | – | | pause |
| hex-merge ("HexaMath 2048") | 13 | – | ✗ | ✗ | ✓ | **✓** | | remove stub |
| hex-stack | 15 | – | ✗ | ✗ | ✓ | – | | pause |
| hole-io-clone ("Singularity.io") | 16 | – | ✗ | ✗ | ✓ | – | **IP slug** | rename slug |
| laser-path | 18 | – | ✗ | ✗ | ✓ | – | | pause |
| neon-chess | 13 | – | n/a | ✗ | n/a | – | verify castling, en passant, promotion, check/mate/stalemate | rules test |
| **neon-drift-3d** | 42 | **✓ CRASH** | ✓ | ✗ | ✓ | – | "3D" claim — verify it's real 3D, not pseudo | **fix storage** |
| neon-fusion | 16 | – | ✗ | ✗ | ✓ | – | | pause |
| neon-knight | 22 | – | ✗ | ✗ | ✓ | – | 1 MB PNGs | compress |
| neon-moto | 24 | – | ✗ | ✓ | ✓ | – | duplicate racer | |
| neon-pulse | 13 | – | ✗ | ✗ | ✓ | – | | |
| neon-racer | 14 | – | ✗ | ✗ | ✓ | – | duplicate racer | merge/delete |
| neon-snake-7 | 9 | – | ✗ | ✗ | ✓ | – | factory slug | rename |
| neon-strike-force | 15 | – | ✗ | ✗ | ✓ | **✓** | | remove stub |
| orbit-dash | 13 | – | ✗ | ✓ | ✓ | – | | |
| paper-io-clone ("Territory.io") | 22 | – | ✗ | ✓ | ✓ | – | **IP slug** | rename slug |
| pixel-gridiron | 14 | – | ✗ | ✗ | ✓ | – | | |
| plasma-assault-5 | 12 | – | ✗ | ✗ | ✓ | – | factory slug | rename |
| quantum-pinball | 18 | – | ✗ | ✗ | ✓ | **✓** | | remove stub |
| retro-blocks | 12 | – | ✗ | ✗ | ✓ | – | **Tetris trade dress risk**; no resize handler | redesign or remove |
| rhythm-tap | 14 | – | ✗ | ✗ | ✓ | – | audio sync must use `audioCtx.currentTime`, not rAF time | verify sync |
| shadow-tag | 20 | – | ✗ | ✗ | ✓ | – | | |
| shatter-crush-8 | 12 | – | ✗ | ✗ | ✓ | – | factory slug | rename |
| stickman-rope ("Grapple Wire") | 22 | – | ✗ | ✓ | ✓ | – | | |
| **subway-runner** ("Neon Grid Runner") | 36 | **✓ CRASH** | ✗ | ✓ | ✓ | – | **IP slug** | **fix storage**, rename |
| **suika-merge** ("Neon Drops") | 39 | **✓ CRASH** | ✓ | ✗ | ✓ | – | **IP slug** | **fix storage**, rename |
| synthwave-tennis | 13 | – | ✗ | ✗ | ✓ | **✓** | | remove stub |
| tower-defense-neon ("Grid Sentinel TD") | 27 | – | ✗ | ✓ | ✓ | – | | |
| void-ping | 12 | – | ✗ | ✗ | ✗? | – | | dt check |
| water-sort ("Liquid Logic") | 14 | – | ✗ | ✗ | ✓ | **✓** | verify every generated level is solvable | remove stub, solver check |
| word-block ("Cipher Blocks") | 14 | – | ✗ | ✗ | ✓ | **✓** | verify a real word list exists | remove stub |

"✗?" = no delta-time pattern found by the scan; confirm by reading the loop.

### 4.4 Manual per-game checklist (the fixer AI must do this for EVERY game, one commit each)

For game `<slug>`, open `http://localhost:3000/game/<slug>` (dev port is **3000**, see `vite.config.js`):
1. Console: zero errors on load, during play, on game over, on restart.
2. Start screen explains controls in ≤ 1 line; first input starts the game within 1 tap/key.
3. Play 3 rounds. Restart 5 times quickly → no speed-up (= duplicate loops/listeners), no doubled sounds.
4. Game over → sends `submitScore` + `gameOver` via SDK → portal "Personal record" updates.
5. Switch tab for 10 s → game paused on return, no death in background.
6. Press the portal mute → silence immediately; unmute → sound returns.
7. Phone (Chrome DevTools device mode + a real phone): playable in portrait, no page scroll/zoom while playing, text readable, touch targets ≥ 44 px.
8. 120 Hz test: speed identical to 60 Hz.
9. Retina sharpness: canvas not blurry.
10. Leave the page mid-game → no audio continues, memory drops (DevTools → Memory).
11. Compare DB entry (`portal/metadata/games-db.js`): title, description, controls must match reality exactly. Remove claims that aren't true.
12. Fun check (be honest): is there a goal, rising difficulty, a reason to retry (best score, unlocks)? If a game is a hollow stub, **remove it from the catalog** rather than ship it. 20 great games beat 50 weak ones.

---

## 5. GAME CATALOG DATA (`portal/metadata/games-db.js`)

- **P0-17 — 45 of 50 thumbnails are hot-linked Unsplash stock photos** (e.g. `galaxy-dash`, `neon-racer`, `retro-blocks`, `neon-chess`, …: `https://images.unsplash.com/photo-...`). They are **not screenshots of the games** → the click promise doesn't match the game = disappointment, high bounce, and "misleading content" under ad-network policies. Also external dependency (Unsplash can rate-limit hotlinks), no control over size.
  - Fix: for every game, capture a real gameplay screenshot (or designed key art from in-game assets), save as `public/thumbs/<slug>.webp` (400×300, ≤ 40 KB) and a `public/thumbs/<slug>-lg.webp` (1200×630 for OG). Update `thumbnail` paths. Remove `https:` from `img-src` CSP afterwards.
  - Poki's thumbnails are the #1 conversion driver of the whole site. Invest here.
- **P1-37 — Slug ≠ title** for 10 games (see §4.2/§4.3). Users see "Neon Drops" but share `/game/suika-merge`. Align slugs with titles.
- **P1-38 — Descriptions are marketing slop** with false claims, e.g. Cyber Drifter 2099: "using real generated sprites" (an AI-pipeline phrase, meaningless to users). Rewrite each description: 2–3 plain sentences — what you do, what makes it fun, controls. Then 150–300 words of unique "How to play / Tips" text for SEO on the game page (Poki/CrazyGames do this).
- **P1-39 — Missing fields a real catalog needs**: `mobile` (bool), `orientation` (`portrait|landscape|any`), `releaseDate`, `updatedAt`, `ageRating`/`kidSafe`, `supportsVirtualPad`, `languages`, `slugAliases` (for 301s), `screenshots[]`, `howToPlay` (long text). Add them and validate with a small script in CI (§8).
- **P2-34 — Header says "Curated list of 50 premium HTML5 games"** — "premium" and "curated" are not true yet; just say "Game catalog".
- **P2-35 — DB is bundled into the main JS** (~54 KB, chunk `metadata`). Fine at 50 games; at 500 games split into `catalog-index.json` (id, title, thumb, tags) + per-game detail JSON fetched on the game page.

---

## 6. MONETIZATION & BUSINESS MODEL

**P0-18 — No legal pages.** There is no Privacy Policy, Terms of Service, Cookie Policy, About, Contact, or DMCA/takedown page anywhere (no route, no file). **AdSense and every serious ad network rejects sites without them**; app stores/schools/parents look for them; GDPR Art. 13 requires a privacy notice. Fix: add routes `/privacy`, `/terms`, `/about`, `/contact`, `/dmca` (static pages, linked in the footer and sidebar). Privacy policy must list: localStorage keys used, ad networks & their cookies, analytics, contact email, children's policy, user rights (access/delete), and the fact that games are sandboxed.

**P0-19 — No consent management (GDPR / UK GDPR / CCPA / ePrivacy).** Third-party ad iframes (A-Ads) and Google Fonts load for everyone immediately. For EU/UK users, non-essential cookies/tracking need prior consent. Google requires a **Google-certified CMP (IAB TCF v2.2)** for serving ads in the EEA/UK/Switzerland since Jan 2024. Fix: add a certified CMP (Google's own "Privacy & messaging" in AdSense is free, or Cookiebot/Usercentrics/Quantcast Choice), load ad scripts only after consent; self-host fonts.

**P0-20 — "Zero Video Ads" is a brand promise that kills revenue.** It's in the `<title>`, every game page title/description (GamePlayer.js lines 405–406), category pages (generate-seo.js 166–167), OG tags. Web-game economics run on **interstitial video at natural breaks + rewarded video** (opt-in "watch ad to continue"). Banners alone (especially A-Ads at crypto cents CPM) won't pay hosting + development. Rewarded ads are *liked* by players (they choose them). Fix: change positioning to something you can keep forever: "No downloads. No pop-ups. Fast." — and never promise "zero ads".

**P0-21 — Ad stack is not viable for a Poki-competitor.**
- Current: A-Ads (crypto, very low CPM), Monetag/Adsterra (disabled, low-quality, pop-under reputation), Opera GX affiliate (link probably not real – P1-21).
- `ads.txt` has only `a-ads.com, 2642598, DIRECT` and commented placeholders `google.com, pub-0000000000000000`. Contact email `security@nexora.io` — verify the domain/mailbox exists.
- Recommended path:
  1. Launch with legal pages + CMP + real content (P0-17, P1-38) + analytics.
  2. Apply to **Google AdSense**, then **Google Ad Placement API / H5 Games Ads (AdSense for Games – "AFG")** which provides interstitial + rewarded for HTML5 games. Approval needs original content, clear navigation, policies pages, real traffic.
  3. Alternatives used by game portals: **GameDistribution**, **GameMonetize**, **AdinPlay/Venatus** (once traffic is meaningful, ~100k+ monthly sessions), **CrazyGames/Poki developer programs** (distribute *your* games on their portals for revenue share + traffic — this may earn more than your own portal early on!).
  4. Implement breaks only through the SDK: `commercialBreak()` between rounds (frequency cap: ≥ 2–3 min between interstitials, never in the first 60 s of a session, never on first game open), `rewardedBreak()` only when the player explicitly clicks "Watch ad for extra life".
- Remove all `monetag`, `adsterra`, `alwingulla` mentions (config lines 22–34, CSP, ads.txt comments).

**P1-40 — No analytics at all.** You cannot run a business blind. Add privacy-friendly analytics (Plausible / Umami / Cloudflare Web Analytics – cookieless) + custom events: `game_open`, `game_ready` (load time), `gameplay_start`, `game_over` (score, duration), `ad_shown`, `ad_rewarded`, `share`, `favorite`. KPIs to track weekly: **D1 / D7 retention, sessions per user, avg session length, games per session, time-to-first-play (p50/p90), load failure rate per game, ad impressions per session, eCPM, revenue per DAU (ARPDAU)**.

**P1-41 — Audience & COPPA.** Neon arcade + "unblocked games" keyword + XP/badges → a large share of users will be **under 13**. In the US (COPPA) that restricts personalized ads and data collection; in the EU/UK the Age-Appropriate Design Code applies. Poki is explicitly kid-safe and that's part of its moat (schools and parents trust it). Decide:
- **Option A (recommended): be kid-safe by design** — no personalized ads (set `tagForChildDirectedTreatment` / non-personalized ads), no chat, no free-text usernames shown to others, no external links without warning, no affiliate download ads, no dark patterns. Market to parents/teachers.
- **Option B: 13+ only** — then you need age gating and must avoid child-attractive marketing (hard for this content).

**P1-42 — Dark-pattern risk in retention systems.** Login streaks with multipliers, "BOOT OVERDRIVE ENGAGED +25 XP" for tapping a fake loader, daily quests, level-up modals — the toolkit is fine, but combined with a young audience it's ethically and (in the EU DSA / UK AADC) legally sensitive. Rules: no "you'll lose your streak!" nags, no fake urgency, no rewards for watching ads by kids, rewards should celebrate play, not compel it. Add a "streak freeze" and hide XP entirely if the user prefers ("Simple mode").

**P2-36 — Opera GX affiliate as ad-block fallback** promotes downloading software to kids at school devices. Even if real, it's off-brand for a kid-safe portal. Replace with a friendly house ad ("Try our new game: X") – which also improves internal discovery.

---

## 7. SEO, PERFORMANCE & DEPLOYMENT

**P1-43 — Domain consistency.** `https://nexora.io` is hard-coded in `index.html` (lines 13, 17, 20, 24, 27, 47, 53), `scripts/generate-seo.js` line 17, `sitemap.xml`, `robots.txt`, `ads.txt` contact. Confirm you own it; put it in one config (`site.config.js`: `export const SITE_URL='https://…'`) imported by Vite (via `transformIndexHtml`) and by `generate-seo.js`.

**P1-44 — Prerendered pages are thin & identical.** `dist/game/<slug>/index.html` (~6 KB each) and `dist/category/*/index.html` (4.4 KB, all identical size → likely same body, only meta changed). For SEO each game page needs **server-delivered unique visible content**: H1 title, real screenshot, 150–300 word description/how-to-play, controls, related games links — in the HTML before JS runs. Extend `generate-seo.js` to render that markup into `#app` (the SPA can hydrate/replace it).

**P1-45 — JSON-LD.** Check `seo-manager.js` `generateGameSchema()` — never include `aggregateRating`/`review` unless they come from real, visible user ratings (fake ratings = Google manual action for "spammy structured data"). Use `@type: "VideoGame"` with `name, description, image, url, genre, gamePlatform: "Web Browser", applicationCategory: "Game", operatingSystem: "Any", offers: {price: 0}`. Validate at https://search.google.com/test/rich-results.

**P1-46 — Service worker can serve stale/broken app after deploy.** `sw.js`:
- `CACHE_VERSION = 3` is manual (line 6) → forget to bump = users stuck on old files.
- Default branch (lines ~ "e.respondWith(caches.match...") is **cache-first for everything** not in precache — including navigations like `/game/x`, returning an old `index.html` that references old hashed bundles. After a deploy, those bundles are deleted on the server → if they're not in cache → **white screen**.
- Game files are cache-first (stale-while-revalidate) → game bug fixes reach users only on the *second* visit.
- Caches grow forever (every hashed asset version stays in `nexora-core-vN` until version bump).
- Fix: generate the SW at build time with **Workbox** (`vite-plugin-pwa`): precache the hashed build manifest automatically, `NetworkFirst` for navigations (fallback `/offline.html`), `StaleWhileRevalidate` for game HTML with `maxEntries`, `CacheFirst` + expiration for images. Add an "Update available – refresh" toast on `controllerchange`.

**P1-47 — `_redirects`: `/* /index.html 200`** sends **every** unknown path, including `/games/active/missing/index.html` and typos, to the SPA with HTTP 200. A missing game file loads *the whole portal inside the game iframe* (portal-in-portal). Fix: add explicit rules before the catch-all: `/games/*  /404.html  404` is not possible with a static file existing… instead ensure Cloudflare Pages serves real files first (it does), and add a dedicated `public/404.html`; restrict the SPA fallback to known route prefixes:
  ```
  /game/*      /index.html  200
  /category/*  /index.html  200
  /tag/*       /index.html  200
  /search      /index.html  200
  /favorites   /index.html  200
  ```
  (and let everything else 404).

**P1-48 — `_headers`**: `X-Frame-Options: SAMEORIGIN` is fine; add `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, and `Content-Security-Policy` **only here** (not also in meta, P0-01). Game HTML (`/games/*`) should have `Cache-Control: public, max-age=300, stale-while-revalidate=86400` so fixes propagate. Large game PNGs are marked `immutable` for a year (`/*.png`) but their file names aren't hashed → if you replace `player_ship.png` users never get the new one. Either hash asset names or use a shorter max-age for `/games/*`.

**P2-37 — Build pipeline is fragile.** `npm run build` = `vite build && node scripts/generate-seo.js`; games are copied into `dist/games` by `generate-seo.js` (`syncGamesDirectory`, line ~117) — a SEO script doing deployment copying. And `npm run dev` also runs `generate-seo.js`, which **writes into `dist/`** and the root `sitemap.xml`/`robots.txt` on every dev start. Fix: move `games/` into Vite's `public/` (or use `vite-plugin-static-copy`), and split scripts: `build:seo`, `build:prerender`. Dev should never write to `dist/`.

**P2-38 — Root `sw.js`, `offline.html`, `robots.txt`, `sitemap.xml`** live at repo root *and* in `dist/` but **not in `public/`** — they reach `dist` only via the script. Move them into `public/` so Vite copies them, and delete root duplicates. Delete the committed `dist/` folder from source control (add to `.gitignore`).

**P2-39 — `public/test-runner.html` (21 KB) is shipped to production** (`dist/test-runner.html`) — a public internal QA dashboard. Move it out of `public/` (e.g. `tools/test-runner.html`).

**P2-40 — Performance budget.** Targets for a Poki-class portal on a mid phone over 4G: home LCP < 2.0 s, game page time-to-first-play < 3 s for typical games, JS < 150 KB gzip initial. Today: 212 KB main JS + 38 KB metadata + 77 KB CSS (minified, before gzip) + 0.6–1.1 MB PNG thumbnails + Google Fonts. Run Lighthouse (mobile) on `/` and `/game/water-sort` and record numbers in `docs/perf.md` before and after fixes.

---

## 8. CODE QUALITY, TESTS, TOOLING

**P0-22 — The test suite proves nothing and `TEST_READY.md` claims 100 % pass.** `scripts/test-*.js` are Node scripts that read files and check strings (custom `assert` functions). They cannot detect the P0 bugs in this report (sandbox crash, hotkeys, broken pause) because nothing runs in a browser. `tests/games-qa.spec.js` is a Playwright spec but **Playwright is not a dependency** (`package.json` has only `vite`). And `fix-games.js` literally injected fake code into games to satisfy checks (P1-33). 
- Fix:
  1. `npm i -D @playwright/test && npx playwright install chromium`.
  2. Write a real smoke test: for each slug in `GAMES_DATABASE`, open `/game/<slug>`, wait for `NEXORA_GAME_READY` (or 8 s), assert **no console errors / pageerrors** (this alone catches P0-13), click canvas, press keys, take a screenshot.
  3. Unit-test pure logic with **Vitest** (`xpRules`, `storage`, `router` matching, `escapeHtml`).
  4. Delete `TEST_READY.md` or rewrite it with real, reproducible numbers.
  5. Archive `fix-games.js` and `patcher.cjs` (dangerous regex mass-editors).

**P1-49 — No git, no CI, no linting.** Add: `git` (§0), ESLint (`eslint:recommended` + `no-unsanitized` plugin for innerHTML), Prettier, a GitHub Actions workflow running `npm ci && npm run lint && npm test && npm run build` on every PR, and Cloudflare Pages preview deployments.

**P1-50 — `scripts/game-factory.js` (55 KB) mass-produces games from templates.** Its header claims "8 distinct engine archetypes", "AdBlock-proof contextual billboards". Mass-producing similar games is exactly what Google's **"scaled content abuse"** spam policy (March 2024) and AdSense's **"low-value content"** rejection target. Its source comments are also mojibake (`�"?�"?` — file saved with wrong encoding; re-save as UTF-8). Recommendation: stop using the factory for catalog growth; keep it (if at all) as a prototyping tool, and only ship games that pass §4.4 manual review.

**P2-41 — `package.json`**: `keywords` include "phaser" (false); `"main": "index.html"` meaningless; `license: MIT` — decide if you really want your games MIT-licensed (anyone can legally copy your whole portal and games). Vite `^5.2.0` — fine; add `"engines": {"node": ">=18"}`.

**P2-42 — `vite.config.js`**: `modulePreload.polyfill: true` + `target: 'esnext'` contradict (esnext browsers don't need the polyfill; and `esnext` may break Safari 15/older Chromebooks). Use `target: 'es2020'`. `server.open: true` is annoying in CI. Docs say other ports — standardize on one.

**P2-43 — Vanilla JS with string-template components** is OK for this size, but there is no component lifecycle discipline (some components attach `document` listeners and never remove them, global `window.*` functions, `onclick="window.updateProfileAvatar(…)"` inline handlers which also require CSP `'unsafe-inline'`). Minimum: every component class exposes `mount(el)` / `destroy()`; event delegation instead of inline `onclick`. Consider a tiny library (Preact/lit-html, ~4 KB) if you keep growing.

**P3-04 — `portal/utils/recommendationEngine.js`** only counts categories (4 categories → recommendations are basically "same category"). Use tags (after P2-26) + "people who played X also played Y" once analytics exist.

---

## 9. AI SLOP & REPO HYGIENE — THINGS TO ERADICATE

These things make the product feel fake to users, reviewers (AdSense), and future developers. Delete or rewrite:

| What | Where | Action |
|---|---|---|
| Fake boot logs ("WebGL surface mapped", "Sound drivers loaded securely") | GamePlayer.js 686–726 | Delete |
| "Tap core to boost load" fake minigame | GamePlayer.js 204–212, 731–761 | Delete |
| Fake diagnostics (`LATENCY 0.08 ms`, `HEAP STACK: EXCELLENT`) | GamePlayer.js 219–227, 766–796 | Delete |
| "VERIFIED DEV" on every game | GamePlayer.js 361 | Delete |
| "integrity status: 100% SECURED" | main.js 339–340 | Delete |
| "[ SPONSOR SECURE FEED ] / A-ADS PANEL ONLINE / LOADING SECURE DIRECTORY CONSOLE" | GamePlayer.js 320–328 | Replace with a tiny "Advertisement" label (required by ad policies anyway) |
| "OS Alert: Console throttled" toasts | GamePlayer.js 1266, 1270 | Delete |
| Dead intermission method | GamePlayer.js 1101–1255 | Delete or wire properly |
| Stock-photo thumbnails | games-db.js | Real screenshots |
| Fake studio names / "Antigravity Premium" | games-db.js `creator` | "Nexora Labs" |
| "premium", "curated", "40+", "Zero Video Ads", "phaser" | index.html, games-db.js header, package.json | Make true or remove |
| Injected empty listeners / `postMessage({score:0})` | 7 games (P1-33) | Delete |
| `fix-games.js`, `patcher.cjs` | repo root | Archive |
| `.agents/` (≈60 files of previous AI-agent logs, JSON dumps, audit scripts) | repo root | Move out of the product repo (keep a zip elsewhere). Never deploy. |
| `prompts/`, `ORIGINAL_REQUEST.md` (also duplicated in `.agents/teamwork/`), `TEST_READY.md` | repo root | Move to a private `docs/internal/` or delete |
| `docs/Poki Competitor Master Context.pdf` | docs | Internal — keep out of the public repo/deploy |
| Empty `manifest.json`, orphan `assets/styles/main.css` | root | Replace / delete |
| Committed `dist/` | root | `.gitignore` it |
| "Neural / Matrix / Node / Core / Console" jargon in functional UI labels | everywhere | Plain language (P3-01) |
| Massive JSDoc headers claiming features ("Upgraded with … neural profile modals, achievements registries, and theme Matrix loads") | main.js 1–5 and many files | Rewrite comments to describe what code actually does |

**Docs** (`docs/*.md`, `README.md`): after fixes, rewrite README to: what it is, how to run (`npm i`, `npm run dev` → port 3000), how to add a game (template + SDK + checklist §4.4), how to deploy, where the env/config lives. Add `docs/sdk-protocol.md` (message list), `docs/kpis.md`, `docs/content-policy.md` (what games we accept), `CONTRIBUTING.md`, `SECURITY.md`. Remove claims in docs that aren't true (e.g. "100 % static edge distribution, instant startup" while the loader adds 1.25 s on purpose).

---

## 10. STRATEGY: HOW TO ACTUALLY COMPETE WITH (AND OUTGROW) POKI

Poki's real moats: **(1) catalog quality via developer revenue share & exclusive licensing, (2) instant-load tech, (3) trust (kid-safe, no scams), (4) SEO authority built over 10+ years, (5) cross-device polish.** You won't out-Poki Poki head-on with 50 AI games. Win a niche first, then expand.

**Step 1 — Credibility (weeks 1–3):** all P0 + P1 items. Kill the theatre. Legal pages, CMP, analytics, real thumbnails, renamed IP slugs, working SDK, 20 polished games instead of 50 rough ones.

**Step 2 — Pick a wedge (choose ONE):**
- *"Works on school Chromebooks"*: tiny games (< 1 MB), 60 fps on 4 GB RAM devices, keyboard+touch, teacher-friendly (no chat, no external links). Partner with teachers ("brain break" playlists). Pairs with kid-safe Option A.
- *"Two players, one device / link"*: local 2-player and "send a link to challenge a friend" (async score challenges). Poki under-serves this; it's inherently viral (each share = acquisition).
- *"Daily puzzles"*: Wordle-style daily seeds for water-sort, word-block, hex-merge, laser-path with shareable emoji results. Daily habit > XP gamification.

**Step 3 — Supply side (the real moat):** open a **developer portal**: submission form, SDK docs, QA checklist (§4.4 is the start), revenue share (e.g. 50 % of ad revenue on their game), analytics dashboard for devs. This is how Poki/CrazyGames got thousands of games. Also *publish your best games on Poki/CrazyGames/GameDistribution* for revenue and backlinks while your own portal grows.

**Step 4 — Growth loops:** share cards that deep-link to a challenge (`/game/x?challenge=<score>`), daily seeds, "play next" recommendations by tag, per-game SEO pages with real guides, category/tag landing pages, YouTube Shorts/TikTok of gameplay (cheap, effective for HTML5 games).

**Step 5 — Psychology done right:**
- Time-to-fun < 5 seconds (no fake loaders, no modals on first visit, sound OFF by default).
- Reduce choice overload: home shows ~24 tiles, sorted by what's actually played (needs analytics), plus "Continue playing".
- Earned, honest rewards: best scores, daily streak with freeze, collections ("played all 5 puzzle games"), no fake social proof.
- Respect: never interrupt a running game with portal UI; ads only at natural breaks; rewarded ads always optional.

**Business checklist before spending on marketing:** owned domain + email, legal entity (for ad payouts/tax), privacy/terms/contact pages, CMP, analytics with KPIs dashboard, ad provider approved, 20+ games passing §4.4, Lighthouse mobile ≥ 85 on home & a game page, Playwright smoke test green in CI.

---

## 11. ORDERED FIX PLAN (copy this into a task list)

**Phase 0 – Safety** · `git init` + baseline commit (§0).

**Phase 1 – P0 (product works & is legal):**
1. P0-06 + P0-13: decide game hosting/sandbox model; make the 6 crashing games load (safe storage wrapper).
2. P0-07: remove parent single-key hotkeys, focus iframe, stop page scroll on arrows/space.
3. P0-03/P0-04: sound off by default; split ambient vs game mute.
4. P0-08/P0-09: delete fake loader/logs/diagnostics; hide loader on real ready.
5. P0-10/P0-11: XP rules table + caps; fix recent-games bug.
6. P0-05 + §3.10: escapeHtml everywhere; safe storage helper.
7. P0-01/P0-02: CSP cleanup (header only), remove shady networks.
8. P0-12: remove/label fake leaderboard & reviews.
9. P0-14/P0-15: real SDK in all games (pause/resume/mute/score/gameOver); remove injected stubs.
10. P0-16: rename IP slugs + 301s; redesign/remove retro-blocks if tetromino trade-dress.
11. P0-17: real thumbnails.
12. P0-18/P0-19/P0-20/P0-21: legal pages, CMP, change positioning, plan real ad provider.
13. P0-22: Playwright smoke test that opens every game through the portal with zero console errors.

**Phase 2 – P1** in the order listed in this document (3.x → 4.x → 5 → 6 → 7 → 8).

**Phase 3 – P2/P3** polish, performance, docs, strategy steps.

After every phase: `npm run build && npm run preview`, Lighthouse mobile on `/` and two games, Playwright smoke test, update this file by marking items `✅ FIXED (commit <hash>)`.

---

## 12. WHAT IS ACTUALLY GOOD (keep it)

- Vanilla JS + Vite, no heavy framework → small, fast potential.
- History-API routing with real paths (indexable), prerender step exists.
- Games are sandboxed in iframes and the parent validates `event.source` (GamePlayer.js line 956) – correct instinct.
- An SDK concept and a message protocol already exist – just needs to be finished and actually used.
- Zero-CLS ad envelopes idea (fixed-size slots) – good for Core Web Vitals.
- Retention ideas (favorites, recently played, next-game drawer, share card) are the right ones – they need honest data and no interruptions.
- Several games (cyber-runner, galaxy-dash, suika-merge, floppy-league-x, neon-drift-3d, subway-runner, tower-defense-neon) are substantial (20–48 KB of real logic, upgrades, shops) – these are your flagship candidates once P0-13 is fixed.

---

### Audit coverage note (honesty)
- Read line-by-line: `index.html`, `portal/main.js`, `portal/router/router.js`, `portal/pages/GamePlayer.js`, `portal/utils/xpManager.js`, `portal/components/AdContainer.js`, `portal/config/monetization.config.js`, `sw.js`, `public/_headers`, `public/_redirects`, `public/ads.txt`, `package.json`, `vite.config.js`, `fix-games.js`, parts of `patcher.cjs`, `scripts/generate-seo.js`, `scripts/game-factory.js`, `games/shared/nexora-sdk.js` (header), `cosmic-swarm` SDK block, `cyber-runner` storage block.
- Machine-scanned (all 50 games + full DB + cross-file greps): storage, SDK usage, pause/mute/gamepad/screenshot/save-state protocol coverage, DPR, delta-time, audio, innerHTML/eval, assets, thumbnails, creators, categories, tags, slug/title mismatches, test tooling.
- Not read line-by-line (because of session quota limits): the remaining portal components (Header, Sidebar, GameCard, Home, Category, Search, Favorites, CommandPalette, DailyQuestsModal, LevelUpModal, Leaderboard, Reviews, ShareCardModal, TouchController, NextGameDrawer, PwaPrompt, Toast), `main.css`, `seo-manager.js`, test scripts, docs, and each game's gameplay logic. Findings about those are based on cross-file greps; the fixer AI must **open each file and verify** before changing it, and must run the §4.4 checklist on every game.
