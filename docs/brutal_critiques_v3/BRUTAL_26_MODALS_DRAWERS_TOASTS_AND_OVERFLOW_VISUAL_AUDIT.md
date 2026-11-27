# BRUTAL 26: Modals, Drawers, Popovers & Toasts — Desktop & Mobile Visual Audit

> **Audit Mode**: Phase 1 Live Playwright Chromium Visual Inspection (`1280x720` & `390x844` captures in `scratch/brutal_shots/` + `visual-audit-results/`) — ZERO Code Edits  
> **Overall Overlay Craft Score**: **3.8 / 10**  
> **Surfaces Audited**: Search Dropdown, Language Dropdown, Command Palette, Daily Quests Modal, Profile Modal, Share/Challenge Card Modal, Consent Banner, Consent Preferences Modal, NextGameDrawer, and Toast Stack.

---

## 1. Executive Verdict

Every overlay in NexoraPlay suffers from the exact same **AI dark-glass template syndrome**: `rgba(11..18, 15..22, 32, 0.85..0.95)` boxes bordered by glowing `#00f3ff` hairlines (`1px solid var(--accent-cyan)`), generic cyan pill badges, clipped mobile layouts, translucent bleed-through, and z-index warfare with `.toast-container`. On `390x844` mobile, **4 out of 9 overlays exhibit severe visual clipping, overflow, or collision**.

---

## 2. Per-Overlay Visual & Geometry Scorecard

| Overlay / Popover | Desktop (`1280x720`) Box & Issues | Mobile (`390x844`) Box & Issues | Score |
| :--- | :--- | :--- | :---: |
| **Search Dropdown** (`#header-search-dropdown`) | `392x403` (`desk-04`). Repeats `by NexoraPlay` 6x; blurry `36px` `NEON DRIFT 3D` menu thumb; cramped keyboard hint footer. | `366x411` (`mob-04`). Shows **desktop keyboard shortcuts** (`↑ ↓ navigate`, `Enter launch`, `Esc dismiss`) to mobile touchscreen users! | **4.5 / 10** |
| **Language Dropdown** (`#header-lang-dropdown`) | `170x341` (`desk-03`). **`Português (Brasil)` wraps 2 lines + `PT-BR` wraps to `PT- / BR`**; flags fall back to plain ASCII (`US ES BR DE FR TR SA JP`). | `170x341` (`mob-03`). Same broken `PT- / BR` wrap and ASCII codes (`SA`, `JP`, `US`). | **4.0 / 10** |
| **Command Palette** (`#command-palette-modal`) | `600x570` (`desk-06`). Identical dark-glass card; footer `Launch ->` clashes with Search Dropdown's `PLAY ▸`; toasts sit visible beside it. | `322x570`, **`scrollW: 369 > clientW: 320` (`49px` overflow!)** (`mob-06`). **`Arcade` & `2-Player` tabs clipped off right edge; placeholder cut off (`"genres, cre"`); `×` close button pushed off-card; `Launch / ->` wraps onto 2 lines; toasts render below/above edge**. | **2.5 / 10** |
| **Daily Quests Modal** (`#daily-quests-modal`) | `500x688`, **`scrollH: 702 > clientH: 686`** (`desk-07`). Translucent `var(--bg-glass)` lets hero text & game cards bleed straight behind quest rows; `Claim +100 / XP` wraps onto 2 lines inside chunky button. | `322x781` (92.5% of screen height!) (`mob-07`). **Toasts (`z-index: 10000`) paint DIRECTLY ON TOP of the `1-DAY ACTIVE LOGIN STREAK` / `Day 1..7` footer**; `+250 / XP` wraps across 2–3 lines; heavy background bleed. | **2.2 / 10** |
| **Profile / Avatar Modal** (`#profile-modal`) | `680x672`, **`scrollH: 778 > clientH: 670`** (`desk-08`). Bottom badge row sliced cleanly in half with zero scroll cue; bracketed sci-fi header `[ PLAYER PROFILE ]`; 4 tiny `18px` avatar blobs stranded in huge `140x36` pills; advertises nonexistent perks (`unlock 8-Bit Audio`, `Golden Crown`). | Untested trigger in mobile bottom nav unless clicking `PROFILE`. Same vertical clipping risk. | **3.0 / 10** |
| **Share / Challenge Card Modal** (`#share-card-modal`) | `660x518` (`desk-09`, `10-challenge-card-modal.png`). Canvas graphic screams generic AI sci-fi slop: **`[ NEXORA ARCADE // LOCAL RUN ]`**, **`Rank Tier: Operative`**, **`NEXORAPLAY // INSTANT PLAY`**; shows `HIGH SCORE RECORD 0`; emoji `🎯` inside `CHALLENGE FRIEND`. | `340x374` (`mob-08`). **`SHARE CARD` primary button vanishes**, leaving `DOWNLOAD PNG` and `🎯 CHALLENGE FRIEND` wrapped into awkward 2–3 line boxes (`🎯` stacked above text). | **2.8 / 10** |
| **Consent Banner** (`#nexora-consent-banner`) | `640x165` (`desk-01`). Giant `640px` dark pill floats directly over `🔥 POPULAR & TRENDING GAMES` and filter tabs on first load (`01-homepage-neon-cyan.png`, `01b-games-catalog-masonry.png`). | `366x180` (`mob-01`). Covers ~21% of lower viewport; sits cleanly above MobileNav (`y: 590..770`), `CLS = 0.0015` (fixed in Domain 39, still visually heavy). | **5.5 / 10** |
| **Consent Preferences Modal** (`#nexora-consent-modal`) | `520x492` (`desk-02`). Cleanest spacing of all modals, though `ALWAYS ACTIVE` pill wraps onto 2 lines on narrow layouts and repeats the same neon-cyan dark border aesthetic. | `358x551` (`mob-02`). Fits without overflow, `ALWAYS / ACTIVE` wraps 2 lines (`padding` tight). | **6.5 / 10** |
| **NextGameDrawer** (`#next-game-drawer`) | Visible in `11-gameplayer-leaderboard-and-tips.png`. Appears **below** the Opera GX banner over the Controls card, shows `[object Object]` inside `HexaMath 2048` thumb, and **`✕ Keep Playing` collides with bottom-right `.toast-container` (`Cinema Lights: Restored`)**. | Not triggered on unauthenticated synthetic event; shares bottom-right placement conflict with mobile Chrome/toasts. | **3.5 / 10** |
| **Toast Stack** (`.toast-container`) | `297x155` (`desk-05`). Spams 3 simultaneous theme/quest toasts covering cards & `PLAY OFFLINE`/`PUZZLE`/`ARCADE` pills (`02-theme-hyperpop-daylight.png`, `05-search-dropdown-results.png`); **above modals (`z-index: 10000`)**. | `297x155`, **`y: 661..816` (`mob-05`)**. **Directly overlaps MobileNav bottom bar** due to `main.css:3625` overriding `main.css:2969`. | **2.5 / 10** |

---

## 3. Root Causes Behind the Ugly Reality

1. **Translucent `--bg-glass` (`rgba(12, 16, 28, 0.72)`) Without Opaque Elevation**: Modals like `DailyQuestsModal` (`main.css:5166`) use translucent card backgrounds over a busy 50-card grid, letting bright game thumbnails bleed through quest titles and descriptions (`desk-07`, `mob-07`).
2. **Broken Z-Index Hierarchy**: Modals (`9999`) sit *below* `.toast-container` (`10000`), guarantee-ing toasts stamp over open dialogs on mobile (`mob-07`).
3. **Zero Responsive Button / Tab Discipline (`mob-06`, `mob-08`, `desk-03`)**: Unconstrained `font-size: 1.2rem` in `.cp-header input` shoves `#cp-close` off-screen (`mob-06`), `170px` width breaks `Português (Brasil)` + `PT-BR`, and `ShareCardModal` lacks `white-space: nowrap` / clean SVG icons (`🎯` emoji).
4. **Inconsistent Copy & Terminology**: `Search` says `PLAY ▸`, `CommandPalette` says `Launch ->`, `ShareCardModal` says `[ NEXORA ARCADE // LOCAL RUN ]` & `Rank Tier: Operative`, and `DailyQuests` says `Claim +100 / XP`.


---

## 4. Wave D Forensic Visual & Code Audit (Post-Wave-C Polish Pass)

> **Inspected Surfaces (`read_file`)**: `visual-audit-results/01-homepage-neon-cyan.png`, `03-theme-synthwave-pink.png`, `09-gameplayer-cinema-mode.png`, `11-gameplayer-leaderboard-and-tips.png`, `12-mobile-responsive-gameplayer.png` + `portal/pages/GamePlayer.js`, `portal/components/Toast.js`, `portal/components/Sidebar.js`, `portal/pages/Home.js`, `portal/styles/main.css`, and `games/active/cyber-runner/index.html`.

### Exact Defects & Polish Gaps Found

1. **Toast Copy Overflow & Z-Stack Collision (`GamePlayer.js:3035`, `Toast.js:10,54-95`, `main.css:3720`, `11-gameplayer-leaderboard-and-tips.png`)**:
   - `GamePlayer.js:3035` emits ``🏆 NEW HIGH SCORE RECORDED: ${scoreVal}! 🏆``, which wraps the trailing trophy onto an orphaned second line inside the `.toast` pill in `11`.
   - `Toast.js:10` allows `MAX_TOASTS = 3` and persists `3200ms` (`L95`) without click-to-dismiss interaction, causing simultaneous achievement + cinema toasts to obscure `MOBILE & TOUCH GESTURES` in `11`.
2. **Cinema Lights-Out Drawer Bleed (`GamePlayer.js:2110,2712-2716`, `main.css:5781-5796`, `09-gameplayer-cinema-mode.png`)**:
   - `toggleCinemaMode()` toggles `body.cinema-lights-active`, yet `#nexora-next-game-drawer` / `.next-game-drawer-dock` (`main.css:5983`) is omitted from the cinema suppression rules and `NEXORA_GAME_OVER` (`GamePlayer.js:2715`) still spawns `NextGameDrawer` while lights-out mode is active.
3. **Mobile `390x844` Search Clipping & Fullscreen Pill Width (`Header.js:55,59`, `GamePlayer.js:464`, `main.css:3014-3076`, `12-mobile-responsive-gameplayer.png`)**:
   - In `12`, inline `padding-inline-end: 42px` on `#global-search-input` (for desktop `/` hotkey hint) squeezes the placeholder mid-character (`"Search 50+ game"` clipped on `'s'`).
   - `#mobile-fs-prompt-text` (`GamePlayer.js:464`) renders verbose `'TAP FOR FULLSCREEN'` across the top-right corner of compact `356x199` iframes; shortening to `'FULLSCREEN'` / `'EXPAND'` under `<= 480px` leaves start-screen pills uncluttered.
4. **Static Homepage Quests Strip & Blank Sidebar Accordion Headers (`Home.js:417-425`, `Sidebar.js:157-179`)**:
   - Homepage `.quests-banner` (`Home.js:421`) displays static filler instead of live `QuestManager.getQuests()` completion/XP state, and `Sidebar.js:157,170` collapsed accordions omit `(N)` / `(done/4)` counts.
5. **Velocity Sprint (`cyber-runner/index.html:1104,1430,1914`) Obstacle Variety & Jargon**:
   - `triggerGameOver('Decapitated by low-altitude drone scanner.')` (`L1430`) uses jarring phrasing; `spawnObstacle()` (`L1093`) only spawns static `'low'` and `'high'` lane barriers with no dynamic sweeping patrol threat after `250m`; `startMusic()` (`L427`) uses a raw `'sawtooth'` bass oscillator that can be warmed to `'triangle'` + subtle chime accent.

### Wave D Remediation Plan
- **`portal/pages/GamePlayer.js`, `Toast.js`, `main.css`**: Shorten toast copy (`🏆 New High Score: ${scoreVal}!`), enforce `MAX_TOASTS = 2`, `2400ms` TTL, click-to-dismiss `.toast` (`cursor: pointer; pointer-events: auto`), hide `#nexora-next-game-drawer` under `body.cinema-lights-active` / `body.lights-out`, compact mobile `#mobile-fs-prompt-text` (`FULLSCREEN`/`EXPAND` on `<= 480px`), and fix `@media (max-width: 520px)` `.search-input` right padding / ellipsis + `.search-hotkey` hiding.
- **`portal/pages/Home.js` & `portal/components/Sidebar.js`**: Inject live `QuestManager.getQuests()` active/completed/XP counts into `.quests-banner` (preserving `#home-open-quests-btn`) and compact count badges into `#scoreboard-toggle` and `#quests-toggle`.
- **`games/active/cyber-runner/index.html`**: Replace `'Decapitated...'` copy, add sweeping `'patrol'` scout-drone obstacle archetype after `250m` (`ob.patrolPhase`), and warm `startMusic()` bass/chime pulse while honoring mute + `AudioContext.close()`.

---

## 5. Wave D Remediation & Verification Log

- **Owner**: `@portal-hydration` (exclusive Wave D ownership per `#176`).
- **Changes Applied**:
  1. **`portal/pages/GamePlayer.js`**:
     - `registerNewScore()`: shortened high-score toast copy to ``🏆 New High Score: ${scoreVal}!`` (eliminates wrapped trailing emoji in `11-gameplayer-leaderboard-and-tips.png`).
     - `toggleCinemaMode()` & `NEXORA_GAME_OVER`: dismisses/suppresses `NextGameDrawer` whenever `body.cinema-lights-active` or `body.lights-out` is active so `#nexora-next-game-drawer` never peeks under Cinema Lights-Out.
     - `#mobile-fs-prompt-text`: renders concise `'FULLSCREEN'` / `'EXPAND'` under `window.innerWidth <= 480`.
  2. **`portal/components/Toast.js` & `portal/styles/main.css`**:
     - Enforced `MAX_TOASTS = 2`, reduced auto-dismiss TTL to `2400ms`, and added click-to-dismiss on `.toast` (`cursor: pointer; pointer-events: auto`).
     - Suppressed `#nexora-next-game-drawer` / `.next-game-drawer-dock` visually under `body.cinema-lights-active` and `body.lights-out`.
     - Added `@media (max-width: 520px)` rules hiding `.search-hotkey`, reducing `.search-input` right padding to `10px` (`text-overflow: ellipsis; font-size: 0.8rem`), and compacting header button padding so `390x844` header search never abruptly clips mid-glyph.
  3. **`portal/pages/Home.js` & `portal/components/Sidebar.js`**:
     - Wired live `QuestManager.getQuests()` counts into homepage `.quests-banner` (`4 / 4 Quests Active • +700 XP Pool`, keeping `#home-open-quests-btn` intact).
     - Added compact live count badges `(${scoreEntries.length})` and `(${questsDone}/${questsTotal})` to `#scoreboard-toggle` and `#quests-toggle` in `Sidebar.js`.
  4. **`games/active/cyber-runner/index.html` (*Velocity Sprint*)**:
     - Replaced `'Decapitated by low-altitude drone scanner.'` with `'Clipped by low-altitude scout drone.'`.
     - Added sweeping `'patrol'` scout-drone obstacle archetype after `250m` (`ob.patrolPhase`, interpolated `prevLane` -> `lane` at 120Hz, swept-wing delta hull + `+30m PATROL EVADED!`).
     - Warmed `startMusic()` bass (`'sawtooth'` -> filtered `'triangle'`) and added subtle harmonic sine chime on `arpStep % 4 === 2` (honoring global mute & `AudioContext.close()`).
- **Verification (post-final-edit)**:
  - `node --check` on `GamePlayer.js`, `Toast.js`, `Home.js`, `Sidebar.js`: **PASSED**
  - `node scripts/test-codebase.js`: **1117 / 1117 PASSED**
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED**
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED** (**50 / 50 S-Tier**)
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 PASSED**
  - `node tests/test-domain30-hydration-mute.js`: **5 / 5 PASSED**
  - `node tests/test-domain35-a11y-focus-live.js`: **4 / 4 suites PASSED**
  - `node tests/test-domain37-endurance-router.js`: **5 / 5 PASSED**
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED**
  - Live Chromium Playwright (`127.0.0.1:0`, `1280x720` & `390x844`, `deviceScaleFactor: 2`; `wd_home_desk.png`, `wd_cinema_desk.png`, `wd_cyber_runner_desk.png`, `wd_mobile_player.png` visually inspected via `read_file`): `errs: []`, `ovfX: false`, `questsBannerText: "4 / 4 Quests Active • +700 XP Pool"`, `sbTitle: "HIGH SCORES (0)"`, `qTitle: "DAILY QUESTS (0/4)"`, `cinemaState: { hasCinemaClass: true, drawerExists: false }`, `toastBeforeClick: 2` -> `toastAfterClick: 1`, `fsText: "FULLSCREEN"`, `searchRightPad: "10px"`.
