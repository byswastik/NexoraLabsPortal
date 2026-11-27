# Domain 33: Thumbnail Fidelity, Asset Hygiene & Master Scorecard V3 — Comprehensive Technical & Architectural Critique

> **Standard Benchmark**: Poki.com Card/Hero Visual CTR Standards, WebP Lossy Compression Quality (`q=0.90`), `GEMINI.md` Rules 1, 2, 3, 4, 8, 9, & 10  
> **Target Subsystems**: `public/thumbs/*.webp`, `portal/metadata/games-db.js`, `portal/pages/Home.js`, `scripts/generate-thumbnails.js`, `scripts/capture-flagship-thumbnails.js`, `docs/super_poki_critiques/CRITIQUE_00_SUPER_POKI_MASTER_INDEX.md`, and `package.json`  
> **Audit Generation**: Round 3 / Wave 10 Empirical Verification & Remediation  
> **Status**: STAGE B REMEDIATION & VERIFICATION COMPLETE  

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Overview

On a browser gaming portal, game thumbnails (`400x300` card `.webp` and `1200x630` hero/OG `-lg.webp`) are the primary discovery surface. Poki.com and CrazyGames enforce strict visual merchandising invariants: every card must depict vibrant, recognizable, mid-action gameplay free of black frames, stale pre-rebrand title screens, or giant touch-control overlays.

A complete empirical audit of all **106 files** in `public/thumbs/` against the **50 catalog entries** in `portal/metadata/games-db.js` (including pixel luminance/saturation telemetry via Playwright `<canvas>.getImageData()` and direct visual PNG inspection) reveals systemic visual degradation across the thumbnail fleet:

1. **Pure-Black & Blank Hero/Card Captures**: `public/thumbs/quantum-flapper-lg.webp` (1,910 bytes, `1200x630`) measures **0.0 average luminance and 0.0% non-dark pixels**—a 100% pure black rectangle served directly in `portal/pages/Home.js:88` as Hero Carousel Slide #3. `public/thumbs/neon-knight-lg.webp` (1,916 bytes, `1200x630`) measures **0.0% non-dark pixels** (a flat dark navy rectangle).
2. **Stale Pre-Rebrand Title Modals & Mismatched Realigned Mechanics**: Following Round 2 catalog curation (rebranding `quantum-flapper` -> *Aero Flutter*, `shadow-tag` -> *Phantom Heist*, `neon-knight` -> *Aegis Rampart*, `neon-snake` -> *Slither Surge*, `retro-blocks` -> *Master Blocks*, `plasma-assault` -> *Nova Inertia 360*, `grid-connect-4` -> *Four in a Row*), multiple thumbnails were never recaptured:
   - `shadow-tag.webp` (3,364 B) and `shadow-tag-lg.webp` (10,490 B) still show the **old `"SHADOW TAG"` title modal** (`[ PRESS SPACE OR ENTER ]`) instead of *Phantom Heist* stealth gameplay.
   - `grid-connect-4.webp` (3,680 B) still depicts a **`2`/`2` 2048-style tile grid**, directly contradicting the real *Four in a Row* Connect-4 disc board inside `games/active/grid-connect-4/index.html`.
3. **Sparse, Empty-Void & HUD-Occluded Captures (`< 4.5 KB`)**: At least **15 titles** exhibit `< 4.5 KB` `.webp` or `-lg.webp` files (and `< 3.5 KB` critical failures) caused by `scripts/generate-thumbnails.js` loading games over `file:///`, clicking once without sending real gameplay inputs, and resizing viewports (`400x300` -> `1200x630`) without re-triggering game render loops:
   - `quantum-flapper.webp` (1,902 B, `nonDark=0.7%`), `neon-snake.webp` (2,062 B) & `-lg.webp` (3,858 B), `retro-blocks.webp` (2,130 B), `plasma-assault.webp` (2,464 B) & `-lg.webp` (3,730 B), `void-ping.webp` (3,460 B) & `-lg.webp` (3,698 B, paddles/ball completely missing), `neon-knight.webp` (3,570 B), `draw-to-smash.webp` (3,584 B) & `-lg.webp` (4,788 B), `neon-strike-force.webp` (3,666 B), `grid-shooter.webp` (3,678 B) & `-lg.webp` (4,248 B), `cyber-rogue.webp` (3,940 B) & `-lg.webp` (4,656 B, pure black void with only orange virtual joystick), `neon-racer.webp` (4,010 B, bottom 40% covered by giant arrow buttons), `neon-fusion.webp` (4,292 B), `glitch-typing-lg.webp` (4,588 B, `nonDark=0.6%`), and `stickman-rope.webp` (4,206 B).
4. **Unreferenced Orphan Duplicate Assets**: `public/thumbs/` contains **6 unreferenced orphan files** (`neon-snake-7.webp`, `neon-snake-7-lg.webp`, `plasma-assault-5.webp`, `plasma-assault-5-lg.webp`, `shatter-crush-8.webp`, `shatter-crush-8-lg.webp`) totaling **34,532 bytes**, byte-identical in size to their canonical counterparts and referenced by **0 files** in `portal/`, `scripts/`, `tests/`, `public/`, or `games/`.
5. **Round 3 Master Index & CI Integration**: `docs/super_poki_critiques/CRITIQUE_00_SUPER_POKI_MASTER_INDEX.md` ends at Round 2 (`CRITIQUE_01`–`CRITIQUE_28`), omitting Round 3 (`CRITIQUE_29`–`CRITIQUE_33`), and `package.json:11` (`"test"`) must wire the upcoming `tests/test-domain30-hydration-mute.js` suite once `@portal-hydration` lands it.

---

### 1.2 Assessment Scorecard (Domain 33 & Master Platform V3)

#### Domain 33: Thumbnail Fidelity & Asset Pipeline Scorecard
| Evaluation Dimension | Current Pre-Fix Score | Poki.com Benchmark | CrazyGames Benchmark | Core Empirical Rationale |
| :--- | :---: | :---: | :---: | :--- |
| **1. Visual Action & Gameplay Fidelity** | **3.4 / 10** | 9.6 / 10 | 9.1 / 10 | 2 pure-black/blank `-lg.webp` assets (`quantum-flapper-lg.webp`, `neon-knight-lg.webp`); 14+ sparse/empty-void `< 4.5 KB` cards; `void-ping-lg.webp` missing paddles and ball. |
| **2. Catalog & Rebrand Alignment** | **4.2 / 10** | 9.8 / 10 | 9.4 / 10 | `shadow-tag.webp` & `-lg.webp` show stale `"SHADOW TAG"` title screen; `grid-connect-4.webp` shows old 2048 tiles instead of *Four in a Row* board. |
| **3. Capture Pipeline Robustness** | **2.8 / 10** | 9.5 / 10 | 8.9 / 10 | `scripts/generate-thumbnails.js` runs over `file:///`, hides DOM overlays without driving scoped IIFE state transitions, and resizes viewports without re-rendering. |
| **4. Asset Hygiene & Dead-File Pruning** | **6.0 / 10** | 9.7 / 10 | 9.3 / 10 | 50/50 DB thumbnail paths exist on disk and match exact dimensions (`400x300` / `1200x630`), but 6 unreferenced numbered orphan duplicates (`-5`, `-7`, `-8`) remain in `public/thumbs/`. |
| **DOMAIN 33 COMPOSITE** | **4.10 / 10** | **9.65 / 10** | **9.18 / 10** | **CRITICAL DISCOVERY DEFICIT.** Hero Slide #3 is pure black; ~30% of catalog cards lack active gameplay pop. |

#### Master Platform Scorecard V3 (Round 2 Baseline -> Round 3 Active Scope)
> **Honesty Invariant (`GEMINI.md` Rule 1 & Rule 4)**: Round 2 established an empirical platform composite of **3.22 / 10** across Domains 01–28. Round 3 introduces five targeted remediation tracks (`CRITIQUE_29`–`CRITIQUE_33`). Scores below are strictly capped to verified evidence; un-remediated domains remain at their Round 2 baseline until proven fixed in Round 4+.

| Round 3 Domain / Track | Round 2 Empirical Score | Pre-Round-3 Status | Round 3 Target Scope | Honest Pre-Fix Assessment |
| :--- | :---: | :---: | :--- | :--- |
| **Domain 29: Test Authenticity & Mutation Integrity** | 1.90 / 10 (Domain 19: 2.46) | Tautologies & orphaned suites | `package.json` CI chaining, `test-mutation-integrity.js`, real behavioral suites | `package.json` now chains 20 suites + `test:mutation` (10/10 mutants); awaiting `test-domain30-hydration-mute.js` (21st suite). |
| **Domain 30: Sandbox Hydration, Mute & Mobile HUD** | 2.75 / 10 (Domain 16) / 2.43 (Domain 20) | Frame-0 storage race, mute leak, `#tap-fs-pill` collision | `GamePlayer.js`, `nexora-sdk.js`, `main.css`, `test-domain30-hydration-mute.js` | Tracked in `CRITIQUE_30` by `@portal-hydration` (in progress). |
| **Domain 31: Universal HiDPI Retina & Pause Clamp (Batch A)** | 4.53 / 10 (Domain 07) | 39/50 games 1x DPR; pause delta spikes | Games 1–25 DPR scaling + `nexora:resume` delta clamping | Tracked in `CRITIQUE_31` by `@hidpi-batcha` (in progress). |
| **Domain 32: Seeded Determinism & Pause Clamp (Batch B)** | 3.20 / 10 (Domain 03) | Unseeded `Math.random()`, pause delta spikes | Games 26–50 DPR + `NexoraSDK.random()` + pause clamping | Tracked in `CRITIQUE_32` by `@prng-batchb` (in progress). |
| **Domain 33: Thumbnail Fidelity & Asset Hygiene** | *New in V3* | **4.10 / 10** | `public/thumbs/*.webp`, orphan cleanup, Master Index V3 | **Stage A audited**: 15 games flagged for active gameplay recapture; 6 orphan duplicates flagged for removal. |

---

## 2. Empirical Inventory & Asset Pipeline Architecture

### 2.1 Current Flawed Capture Pipeline vs. Target HTTP Active-Gameplay Pipeline

```mermaid
flowchart TD
    subgraph Flawed ["Legacy Pipeline (scripts/generate-thumbnails.js)"]
        L1["Open file:///games/active/&lt;id&gt;/index.html"] --> L2["Viewport 400x300, click .btn once"]
        L2 --> L3["CSS-hide #start-screen / set window.state='PLAYING'"]
        L3 --> L4["Zero gameplay inputs sent -> Capture 400x300"]
        L4 --> L5["Resize viewport 1200x630 WITHOUT reload/resize render"]
        L5 --> L6["Blank Black Frames (quantum-flapper-lg, neon-knight-lg) & Stale Modals (shadow-tag)"]
    end

    subgraph Remediated ["Stage B Active-Gameplay HTTP Pipeline"]
        R1["Serve repo over 127.0.0.1:0 HTTP server"] --> R2["Boot game at 1200x630 & 400x300 independently"]
        R2 --> R3["Click actual Start button + dispatch real keyboard/mouse/drag gameplay inputs"]
        R3 --> R4["Wait 1.2s–2.5s for enemies, projectiles, obstacles, scores & particles mid-flight"]
        R4 --> R5["Verify non-dark pixel threshold & absence of modal overlays"]
        R5 --> R6["Encode via canvas.toDataURL('image/webp', 0.90) -> .webp (400x300) & -lg.webp (1200x630)"]
        R6 --> R7["Save PNG copies to scratch & visually inspect EVERY regenerated thumbnail"]
    end
```

### 2.2 Complete Cross-Check: `public/thumbs/` vs `portal/metadata/games-db.js`

- **Catalog Count**: `GAMES_DATABASE.length === 50` (`portal/metadata/games-db.js`).
- **Path Coverage**: All 50 games declare `thumbnail: "/thumbs/<id>.webp"` and `screenshots: ["/thumbs/<id>.webp"]`. Every one of the 50 `.webp` and 50 `-lg.webp` files exists on disk with exact pixel dimensions (`400x300` for `.webp`, `1200x630` for `-lg.webp`).
- **Hero Carousel Usage (`portal/pages/Home.js:68-97`)**:
  - Slide 1: `/thumbs/grid-overload-lg.webp` (17,872 B, `lum=21.6`)
  - Slide 2: `/thumbs/laser-path-lg.webp` (8,328 B, `lum=15.3`)
  - Slide 3: `/thumbs/quantum-flapper-lg.webp` (**1,910 B, `lum=0.0`, 100% BLACK** — critical homepage defect; also note `Home.js:85` still displays `"Quantum Flapper"` title string though outside `thumbs-index` ownership)
  - Slide 4: `/thumbs/neon-pulse-lg.webp` (10,560 B, `lum=18.3`)
- **Total Files in `public/thumbs/`**: **106** (50 `.webp` + 50 `-lg.webp` + **6 unreferenced orphan duplicates**).

---

## 3. Concrete Defect Registry (`DEF-33-01` – `DEF-33-05`)

### `DEF-33-01`: Pure-Black & Blank Hero/Card Thumbnails (`quantum-flapper`, `neon-knight`)
- **Severity**: **CRITICAL (P0)**
- **Affected Files**:
  - `public/thumbs/quantum-flapper-lg.webp` (1,910 B, `1200x630`, `avgLum=0.0`, `nonDark=0.0%`, `avgSat=0.0%`) — visually verified pure `#000000` black rectangle, served on the homepage Hero Carousel at `portal/pages/Home.js:88`.
  - `public/thumbs/quantum-flapper.webp` (1,902 B, `400x300`, `avgLum=7.8`, `nonDark=0.7%`) — nearly empty dark grid with a single tiny cyan triangle falling at the bottom edge and zero pipes/obstacles.
  - `public/thumbs/neon-knight-lg.webp` (1,916 B, `1200x630`, `avgLum=11.2`, `nonDark=0.0%`) — visually verified solid dark navy (`#070a14`) blank frame.
  - `public/thumbs/neon-knight.webp` (3,570 B, `400x300`, `avgLum=22.3`) — tiny yellow dot standing alone on a wall with zero enemies or combat action.
- **Root Cause**: `scripts/generate-thumbnails.js:82-148` captures `400x300` first, then resizes the same loaded page to `1200x630` and waits only `250ms` without ensuring the game's resize handler or active RAF gameplay loop repaints. In `quantum-flapper`, the ship also falls out of bounds immediately if no flap input (`Space`/click) is sent, leaving an empty frame.

### `DEF-33-02`: Stale Pre-Rebrand Title Modals & Mismatched Realigned Mechanics (`shadow-tag`, `grid-connect-4`)
- **Severity**: **HIGH (P1)**
- **Affected Files**:
  - `public/thumbs/shadow-tag.webp` (3,364 B, `400x300`, `avgLum=8.6`, `nonDark=3.4%`) and `public/thumbs/shadow-tag-lg.webp` (10,490 B, `1200x630`, `avgLum=7.8`, `nonDark=2.7%`) — visually verified showing the **stale pre-rebrand title modal** `"SHADOW TAG / Survive the shadows. Collect the light. / [ PRESS SPACE OR ENTER ]"` instead of *Phantom Heist* stealth infiltration gameplay (`games/active/shadow-tag/index.html`, rebranded to `Phantom Heist: Shadow Stealth`).
  - `public/thumbs/grid-connect-4.webp` (3,680 B, `400x300`) — visually verified depicting a **`2` + `2` 2048-style block grid**, which was replaced in Round 2 by a genuine red/yellow Connect-4 disc board (*Four in a Row*, `games/active/grid-connect-4/index.html`).
- **Root Cause**: Thumbnails were not regenerated after Round 2 title/mechanic realignments, and `shadow-tag` uses a `#startModal` / canvas splash that ignores `scripts/generate-thumbnails.js`'s heuristic selector hiding when `Space`/`Enter` or the real Start button is not triggered properly.

### `DEF-33-03`: Sparse, Empty-Void & HUD-Occluded Captures (`< 4.5 KB` / `< 5%` Non-Dark Pixels)
- **Severity**: **HIGH (P1)**
- **Empirical Telemetry & Visual Verification**:
  1. `neon-snake.webp` (2,062 B) & `neon-snake-lg.webp` (3,858 B): Solid green backdrop with 1 dot + 1 oval and `SCORE: 0`; zero snake body segments or active slithering action (*Slither Surge*).
  2. `retro-blocks.webp` (2,130 B) & `retro-blocks-lg.webp` (8,404 B): Almost empty board with 1 static O-piece at bottom (`Score: 0`, *Master Blocks*).
  3. `plasma-assault.webp` (2,464 B, `nonDark=1.7%`) & `plasma-assault-lg.webp` (3,730 B, `nonDark=0.3%`): Black void with `SCORE: 0 / LVL: 1`, single cyan circle, 1 pellet, and 1 red hexagon clipped off the top edge (*Nova Inertia 360*).
  4. `void-ping.webp` (3,460 B) & `void-ping-lg.webp` (3,698 B, `nonDark=0.2%`): In `.webp`, left cyan paddle overlaps `0` score text + `"Drag up/down or [W/S] to move"`; in `-lg.webp`, **both paddles and the ball are completely invisible/offscreen**.
  5. `draw-to-smash.webp` (3,584 B) & `draw-to-smash-lg.webp` (4,788 B, `nonDark=0.6%`): Empty black canvas with 1 magenta bar, 1 cyan circle, `SCORE: 0`, zero drawn ink lines.
  6. `neon-strike-force.webp` (3,666 B, `nonDark=2.8%`) & `neon-strike-force-lg.webp` (7,904 B, `nonDark=0.5%`): Empty grid with 2 isolated dots and `SCORE: 0 / HP: 100` (*Citadel Interceptor*).
  7. `grid-shooter.webp` (3,678 B) & `grid-shooter-lg.webp` (4,248 B, `nonDark=0.5%`): Empty dark arena with player triangle and two large idle touch rings (`0` enemies, `0` bullets, *Geometry Surge*).
  8. `cyber-rogue.webp` (3,940 B) & `cyber-rogue-lg.webp` (4,656 B, `nonDark=1.0%`): Pure black screen displaying **only** the orange virtual joystick and `DASH` button — zero dungeon floor, player knight, or enemies (*Tactical Hoplite*).
  9. `neon-racer.webp` (4,010 B): Single car flanked by 4 giant arrow touch buttons covering the bottom 40% of the card, zero rival cars or nitro action (*Slot-Car Overdrive*).
  10. `stickman-rope.webp` (4,206 B): Static start platform at `35m` before swing momentum (*Grapple Wire*).
  11. `neon-fusion.webp` (4,292 B): Empty box with 1 magenta orb at top and `Score: 0`, zero radial merges (*Orbital Radial Merge*).
  12. `glitch-typing-lg.webp` (4,588 B, `lum=4.5`, `nonDark=0.6%`): Black void with `SCORE: 0 / LIVES: 3` and single word `NEXUS` clipped at the top edge (*Type Defense*).

### `DEF-33-04`: Unreferenced Orphan Duplicate Assets in `public/thumbs/`
- **Severity**: **MEDIUM (P2)**
- **Affected Files (6 files, 34,532 B total)**:
  - `public/thumbs/neon-snake-7.webp` (2,062 B) — duplicate of `neon-snake.webp`
  - `public/thumbs/neon-snake-7-lg.webp` (3,858 B) — duplicate of `neon-snake-lg.webp`
  - `public/thumbs/plasma-assault-5.webp` (2,464 B) — duplicate of `plasma-assault.webp`
  - `public/thumbs/plasma-assault-5-lg.webp` (3,730 B) — duplicate of `plasma-assault-lg.webp`
  - `public/thumbs/shatter-crush-8.webp` (10,926 B) — duplicate of `shatter-crush.webp`
  - `public/thumbs/shatter-crush-8-lg.webp` (11,492 B) — duplicate of `shatter-crush-lg.webp`
- **Verification**: Recursive text search across `portal/**`, `scripts/**`, `tests/**`, `public/**`, and `games/**` confirmed **0 references** to any of these 6 filenames.

### `DEF-33-05`: Round 3 Master Index & CI Test Wiring Drift
- **Severity**: **MEDIUM (P2)**
- **Locations**:
  - `docs/super_poki_critiques/CRITIQUE_00_SUPER_POKI_MASTER_INDEX.md:1-153` — indexes only Round 2 (`CRITIQUE_01`–`CRITIQUE_28`), omitting Round 3 (`CRITIQUE_29`–`CRITIQUE_33`).
  - `package.json:11` — chains 20 domain test scripts in `"test"`, and must wire `node tests/test-domain30-hydration-mute.js` once `@portal-hydration` creates and verifies it.

---

## 4. Remediation Blueprints (Stage B Execution Plan)

1. **HTTP Active-Gameplay Recapture (`.webp` `400x300` + `-lg.webp` `1200x630` at WebP `q=0.90`)**:
   - Launch a local static HTTP server bound to `127.0.0.1:0` in a scratch Playwright Chromium harness (`C:\Users\swast\.gemini\antigravity\brain\cb7320be-7c9c-47c5-9ae4-668271b746e5\scratch\`).
   - For each of the 15 defective titles (`quantum-flapper`, `neon-knight`, `shadow-tag`, `neon-snake`, `retro-blocks`, `plasma-assault`, `void-ping`, `draw-to-smash`, `neon-strike-force`, `grid-shooter`, `cyber-rogue`, `neon-racer`, `neon-fusion`, `glitch-typing`, `grid-connect-4`, plus `stickman-rope` if improved):
     - Boot fresh pages at **both** `1200x630` and `400x300` (avoiding viewport-resize blanking!).
     - Inspect each game's real Start button/modal and input bindings, click Start/Play, dismiss modals cleanly without hiding the game canvas, and dispatch **authentic gameplay inputs** (flaps, lane steers, laser shots, Connect-4 column drops, tetromino hard-drops, stickman swings, typing characters, stealth movement, drawing strokes, paddle rallies) over `1.2s–2.5s` so active entities, obstacles, projectiles, and scores fill the frame.
     - Encode via `<canvas>.toDataURL('image/webp', 0.90)` directly into `public/thumbs/<id>.webp` (`400x300`) and `public/thumbs/<id>-lg.webp` (`1200x630`), and save `.png` verification copies to scratch.
     - **Visually inspect EVERY regenerated thumbnail PNG via `read_file`** (`GEMINI.md` Rule 1 & Rule 3) to confirm vibrant gameplay, zero blank frames, zero stale title screens, and zero cut-off menus.
2. **Orphan Pruning**:
   - Remove the 6 proven-unreferenced orphan files (`neon-snake-7.webp`, `neon-snake-7-lg.webp`, `plasma-assault-5.webp`, `plasma-assault-5-lg.webp`, `shatter-crush-8.webp`, `shatter-crush-8-lg.webp`) from `public/thumbs/`, leaving exactly **100 files** (50 `.webp` + 50 `-lg.webp`).
3. **Master Index V3 Update (`CRITIQUE_00_SUPER_POKI_MASTER_INDEX.md`)**:
   - Append/integrate a dedicated **Round 3 / Wave 10 Addendum & Master Scorecard V3** indexing `CRITIQUE_29` through `CRITIQUE_33` alongside Rounds 1–2 without inflating scores.
4. **CI Wiring (`package.json`)**:
   - Wait for `@portal-hydration` to confirm `tests/test-domain30-hydration-mute.js` is created and passing, inspect it read-only, and append `&& node tests/test-domain30-hydration-mute.js` to `package.json`'s `"test"` script (21 chained suites).
5. **Verification**:
   - Run `node scripts/test-domain28-assets.js` and `node scripts/test-codebase.js` cleanly, append `## Remediation & Verification Log` to this document, and hand off to `@verifier`.


---

## 5. Remediation & Verification Log

### 5.1 Active-Gameplay Thumbnail Recapture Results (16 Games, 32 WebP Assets)
All 16 flagged games were booted over a local `127.0.0.1:0` HTTP server in Playwright Chromium (`1200x630` for `-lg.webp` and `800x600` / `400x300` -> `400x300` for `.webp`, WebP `q=0.90` via `<canvas>.toDataURL('image/webp', 0.90)`), driven through real Start buttons and gameplay inputs, exported as PNGs to scratch, and visually inspected individually via `read_file`:

| Game ID | Pre-Fix `.webp` / `-lg.webp` | Post-Fix `.webp` (400x300) | Post-Fix `-lg.webp` (1200x630) | Visual Inspection Notes |
| :--- | :---: | :---: | :---: | :--- |
| `quantum-flapper` | 1,902 B / 1,910 B (`lum=0.0` black) | **5,694 B** | **16,674 B** | Mid-flight *Aero Flutter* craft, magenta/cyan barrier gates, golden plasma shard, zero Game Over modal. |
| `neon-knight` | 3,570 B / 1,916 B (blank navy) | **7,822 B** | **16,198 B** | *Aegis Rampart* armored knight jumping mid-air on moonlit stone battlements with flying gargoyle & torchlight. |
| `shadow-tag` | 3,364 B / 10,490 B (stale `"SHADOW TAG"` modal) | **10,166 B** | **29,094 B** | *Phantom Heist* Archive 1 stealth floor with guard vision cones, lasers, keycard, and crouching thief. |
| `neon-snake` | 2,062 B / 3,858 B (flat green) | **18,294 B** | **24,758 B** | *Slither Surge* glowing segmented snake, rival purple snake, radiant pellets, and active Ghost Phase HUD. |
| `retro-blocks` | 2,130 B / 8,404 B | **6,510 B** | **14,804 B** | *Master Blocks* 5-piece stacked well, active falling tetromino + ghost preview, HOLD & NEXT panels. |
| `plasma-assault` | 2,464 B / 3,730 B | **11,926 B** | **22,206 B** | *Nova Inertia 360* fighter firing plasma bolts amidst polygonal asteroid targets & starfield. |
| `void-ping` | 3,460 B / 3,698 B (missing paddles) | **12,066 B** | **17,964 B** | Both cyan & magenta paddles visible mid-rally with fiery ball trail & Super Smash HUD. |
| `draw-to-smash` | 3,584 B / 4,788 B | **5,984 B** | **19,426 B** | Active glowing cyan blueprint stroke, `+250 CRACKED!` shards, `SCORE: 250`, and Ink Remaining meter. |
| `neon-strike-force` | 3,666 B / 7,904 B | **21,282 B** | **29,310 B** | *Citadel Interceptor* city skyline, 3 battery radars, interceptor streaks, and blast rings. |
| `grid-shooter` | 3,678 B / 4,248 B | **8,656 B** | **22,670 B** | *Geometry Surge* Wave 1 active ship, dual pulse bullets, and enemy geometric polygons. |
| `cyber-rogue` | 3,940 B / 4,656 B (black + joystick) | **10,890 B** | **27,374 B** | *Tactical Hoplite* dungeon floor grid, hoplite hero, red enemies, chest, altar, and ability bar. |
| `neon-racer` | 4,010 B / 8,936 B | **17,270 B** | **37,194 B** | *Slot-Car Overdrive* glowing dual-rail circuit with 4 cars & headlight cones mid-race. |
| `neon-fusion` | 4,292 B / 6,094 B | **14,038 B** | **23,974 B** | *Orbital Radial Merge* glowing numbered orbs (`4`, `8`, `8`, `16`) orbiting radial core. |
| `glitch-typing` | 13,082 B / 4,588 B | **10,652 B** | **13,790 B** | *Type Defense* active laser turret, falling target words (`WARN`, `NEXT`), and katakana matrix rain. |
| `grid-connect-4` | 3,680 B (stale 2048 tiles) / 5,842 B | **16,014 B** | **31,644 B** | *Four in a Row* authentic blue 7x6 board with red & yellow discs mid-match (`SCORE: 50`). |
| `stickman-rope` | 4,206 B / 12,398 B | **6,708 B** | **14,210 B** | *Grapple Wire* acrobat airborne mid-swing at `39m` / `44m` between neon grapple nodes. |

### 5.2 Orphan Pruning & Master Index / CI Wiring
- **Orphan Removal (`DEF-33-04`)**: Deleted 6 verified-unreferenced orphan files (`neon-snake-7.webp`, `neon-snake-7-lg.webp`, `plasma-assault-5.webp`, `plasma-assault-5-lg.webp`, `shatter-crush-8.webp`, `shatter-crush-8-lg.webp`). `public/thumbs/` now holds exactly **100** `.webp` files (50 `400x300` + 50 `1200x630`).
- **Master Index V3 (`DEF-33-05`)**: Updated `docs/super_poki_critiques/CRITIQUE_00_SUPER_POKI_MASTER_INDEX.md` with Section 6 indexing Round 3 (`CRITIQUE_29`–`CRITIQUE_33`) while preserving Round 2's `3.22 / 10` baseline honestly.
- **CI Pipeline Wiring (`package.json:11`)**: Inspected `tests/test-domain30-hydration-mute.js` after `@portal-hydration`'s board confirmation (#7) and appended `&& node tests/test-domain30-hydration-mute.js` to `package.json`'s `"test"` chain (now **21 chained suites**).

### 5.3 Observed Post-Edit Verification Runs
- **Full Thumbnail Inventory & Pixel Check (`verify-post.mjs` via Playwright Chromium)**:
  - `totalFiles: 100`, `dbCount: 50`, `minFile: "glitch-dungeon.webp"`, `minBytes: 4652`, `smallFiles (<4500B): 0`, `badDims: 0`, `zeroLum: 0`, `unreferenced: []`, `missing: []`.
- **`node scripts/test-domain28-assets.js`**: **17 / 17** checks passed (exit code `0`).
- **`node scripts/test-codebase.js`**: **1,117 / 1,117** checks passed (exit code `0`).
- **`node tests/test-domain30-hydration-mute.js`**: **5 / 5** checks passed (exit code `0`).
