# BRUTAL 27: Hallucinated Claims & Fake-Polish Deconstruction (`CRITIQUE_00`–`41` vs. Rendered Reality)

> **Audit Mode**: Phase 1 Forensic Cross-Examination of Prior Audit Claims (`docs/super_poki_critiques/CRITIQUE_00..41`) Against Live Rendered PNGs (`visual-audit-results/*.png`, `scratch/brutal_shots/*.png`) & Source Code — ZERO Code Edits  
> **Honesty / Claim-vs-Reality Alignment Score**: **2.6 / 10**

---

## 1. Executive Verdict

Across Rounds 2–5 (`CRITIQUE_00` through `CRITIQUE_41`), automated test suites grew from 21 to 29, Playwright tests hit `114/114`, and scores rose on paper—yet **actual rendered pixels and production source files still contradict repeated "S-Tier / Zero AI Slop / Bespoke / Crisp" claims**. Automated checks verified technical invariants (no NaN, no runtime exception, `minBytes >= 4.5 KB`, `scrollWidth <= clientWidth`), which agents repeatedly mistook for **visual craft and user-facing polish**.

---

## 2. Claim-vs-Reality Deconstruction Table

| Prior Claim / Repo Rule | Where Claimed / Mandated | Actual Rendered / Source Reality Observed Today |
| :--- | :--- | :--- |
| **"50 / 50 S-Tier Game Feel"** (`test-game-feel.js --strict`) | Round 4 (`#45`), Round 5 (`#61`, `#69`) | `08-gameplayer-viewport-running.png`: `VELOCITY SPRINT` (`cyber-runner`) is a **flat cyan rectangle silhouette** gliding over neon wireframe lines, with **mobile `▼`/`▲` touch buttons rendered on a `1280x720` desktop viewport**. |
| **"Active-Gameplay Thumbnails, Zero Menu Crops or Stale Titles"** | `CRITIQUE_33:167-196` (`smallFiles < 4500B: 0`, `zeroLum: 0`) | `01b-games-catalog-masonry.png`, `01-homepage-neon-cyan.png`, `11-gameplayer-leaderboard-and-tips.png`: `neon-drift-3d` ("Touge Legends 3D" `2x2` flagship) shows a giant **`NEON DRIFT 3D` `START ENGINE` / `GARAGE TUNING` start menu**; `cosmic-swarm` shows **`OSMIC SWARM`** menu; `galaxy-dash` shows **`LAXY DASH` `LAUNCH` / `SHIP HANGAR`** menu; `neon-chess` shows `TE'S TURN / REBOO`; `pixel-gridiron` is a black void with 4 dots; **`hex-merge` shows literal `[object Object]` inside 3 nodes**! Checking `bytes >= 4.5 KB` and `lum > 0` missed ugly menu screenshots completely. |
| **"Bespoke, Genre-Appropriate Visuals (birch wood chess, emerald turf football)"** | `GEMINI.md` Rule 8, `CRITIQUE_15:59` | `01b-games-catalog-masonry.png` & `08-gameplayer-viewport-running.png`: `Zen Chess Masters` (`neon-chess`) thumbnail is **magenta/cyan glowing squares on black**; `Gridiron Blitz` (`pixel-gridiron`) is **red/orange dots on pitch black** (`0` emerald turf!). |
| **"Zero AI Slop" / Natural Human Arcade Copy** | `GEMINI.md` Rule 8, `CRITIQUE_15` | `ShareCardModal.js:343,492,559` (`10-challenge-card-modal.png`, `desk-09`): still prints **`[ NEXORA ARCADE // LOCAL RUN ]`**, **`Rank Tier: Operative`**, and **`NEXORAPLAY // INSTANT PLAY`**. `Sidebar.js:194-215` still prints admin telemetry filler (`ARCADE STATS / 50 TITLES / INSTANT PLAY READY / Portal Online`). `desk-08-profile-modal.png` still uses `[ PLAYER PROFILE ]`, `FIRST CONTACT`, `LEVEL OVERLORD`, `NEXUS GRANDMASTER`. |
| **"Never award hollow, nonexistent level-up perks"** | `GEMINI.md` Rule 4 | `portal/utils/achievements.js:33, 39` (`desk-08-profile-modal.png`): **STILL promises `"Attain Player Rank Level 10 and unlock 8-Bit Audio"` and `"Attain Player Rank Level 20 and unlock Golden Crown"`**—neither feature exists anywhere in the app. |
| **"Permanent Metadata Visibility Without Clipping"** | `GEMINI.md` Rule 10, Round 5 signoff (`#69`) | `08-gameplayer-viewport-running.png`: **4 out of 4 `QUICK PLAY` cards truncate their titles** (`Zen Chess Ma...`, `Sunset Micro-...`, `Slingshot Ric...`, `Geometry Sur...`). `01b-games-catalog-masonry.png`: `2x2` `Touge Legends 3D` tag pills overlap dark card text behind `START ENGINE` buttons. |
| **"Hyperpop Daylight Theme & Multi-Theme Polish"** | `portal/styles/main.css`, `02-theme-hyperpop-daylight.png` | `02-theme-hyperpop-daylight.png`: Only 1 theme (`Hyperpop`) changes backgrounds; the other **6 themes share the identical `#090d16` dark void** (`BRUTAL_01`). Worse, Hyperpop slaps a **muddy white gradient over pitch-black neon thumbnails and a dark-void hero**, creating a jarring patchwork of white chrome and black rectangles. |
| **"Non-Obstructive Notifications (Toast Alerts)"** | `GEMINI.md` Rule 10, `Toast.js` | `mob-05-toast-stack.png` (`main.css:3625` overriding `main.css:2972`): toasts cover the mobile bottom navigation bar; `mob-07-daily-quests.png` (`z-index: 10000 > 9999`): toasts paint **on top of** Daily Quests modal; `11-gameplayer-leaderboard-and-tips.png`: toasts overlap `NextGameDrawer` `✕ Keep Playing`; `05-search-dropdown-results.png`: 3 stacked toasts cover catalog cards & pills. |
| **"Clean Mobile GamePlayer & Search Ergonomics"** | Round 3–5 (`12-mobile-responsive-gameplayer.png`, `mob-06`) | `12-mobile-responsive-gameplayer.png`: ~100px blank vertical gap above rating buttons (`GamePlayer.js:465` `flex: 1 1 220px`), `7` theme dots taking an entire header row. `mob-06-command-palette.png`: **`49px` horizontal overflow**, chopped search placeholder, clipped `×` close button, and broken `Launch / ->` wrap. |
| **"Clean Internationalization Across Portal"** | Round 4 (`DEF-36-02`) | `brutal_portal_probe.mjs` (`LanguageSwitch`): switching to `/es` via the Language Dropdown updates the URL and triggers a toast, **but leaves the Sidebar (`Dashboard`, `Collection`, `ARCADE STATS`) frozen in English** because `portal/main.js:636` never re-renders shell mounts on locale change. |

---

## 3. Why Prior Verification Gates Missed These Failures

1. **Pixel-Free Heuristic Assertions**: `test-domain28-assets.js` and `verify-post.mjs` checked `naturalWidth === 400`, `bytes >= 4500`, and `meanLuminance > 0`. A cropped start menu (`NEON DRIFT 3D` + `START ENGINE`) or `[object Object]` bug easily clears `4.5 KB` and non-zero luminance while looking broken to any human eye.
2. **Permissive Visual Inspection Standards**: Reviewing `visual-audit-results/*.png` in Rounds 3–5 focused on verifying *specific fixed defects* (e.g., toast direction, RTL dot overlap, `#mobile-fs-prompt` clearance) while overlooking surrounding regressions (`QUICK PLAY` truncation, `[object Object]` in `HexaMath 2048`, desktop `▼`/`▲` buttons, `Touge Legends 3D` menu crop, `100px` mobile control-bar gap).
3. **Missing Modal & Mobile Popover Coverage in `visual-browser-audit.js`**: `visual-browser-audit.js` never opened `Language Dropdown`, `Profile Modal`, `Consent Preferences`, or `Command Palette` / `Daily Quests` / `Share Card` on `390x844` mobile—allowing `49px` horizontal clipping, `scrollH > clientH` vertical clipping, missing `SHARE CARD` mobile buttons, and `z-index` toast-over-modal bugs to ship undetected.
