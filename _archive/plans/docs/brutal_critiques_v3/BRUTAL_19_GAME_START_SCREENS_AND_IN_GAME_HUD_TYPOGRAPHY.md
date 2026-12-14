# BRUTAL 19 — Game Start Screens & In-Game HUD Typography Audit (All 50 Active Games)

> **Scope**: Automated DOM + Computed CSS Typography Audit across all **50 active games** (`live_probe_50.json`, `catalog_static.json`, `edge_case_audit.json`, `audit_summary_all50.md`) + Contact Sheet Inspection (`contact_starts_1.png`, `contact_starts_2.png`, `contact_active_1.png`, `contact_active_2.png`) + `390x844` Mobile Portrait Overflow Sweep + Full-Res Verification.  
> **Verdict**: Visual identity homogenization at scale. **46 of 50 games use identical system sans-serif stacks (`Inter` or `Segoe UI`)**, **0 of 50 load bespoke web fonts**, **21 of 50 violate `GEMINI.md` Rule 8 with stale cyber/AI jargon**, and **over 40 start screens are literal clones of the same centered dark cyan-bordered modal box**.

---

## 1. Empirical Catalog-Wide Telemetry (50 Active Games)

| Metric (Directly Measured via Playwright + AST/HTML Scan) | Observed Count / Value | Severity |
|---|---:|---|
| Active games audited | **50 / 50** | — |
| Bespoke web fonts (`fonts.googleapis` / `@font-face`) loaded | **0 / 50** (`0%`) | Critical |
| Generic `Inter, system-ui, ...` body font stack | **23 / 50** (`46%`) | High |
| Generic `'Segoe UI', ...` body font stack | **23 / 50** (`46%`) | High |
| Raw browser default `'Courier New', Courier, monospace` | **3 / 50** (`cosmic-swarm`, `plasma-assault`, `quantum-pinball`) | High |
| Thematic serif font (`Cinzel, Georgia, serif`) | **1 / 50** (`cyber-rogue` only!) | Outlier |
| `0.0%` completely black/unrendered canvas behind Start Modal | **7 / 50** (`14%`) | Critical |
| Stale cyber/sci-fi jargon in visible HTML (`GEMINI.md` Rule 8) | **21 / 50** (`42%`) | Critical |
| Semantic `<h1>` stolen by hidden Game Over/Victory screen | **3 / 50** (`cyber-drifter-2099`, `grapple-node`, `grid-claim`) | High |
| Games missing a start screen completely (drop straight onto board) | **2 / 50** (`neon-chess`, `word-block`) | Inconsistent |
| Mobile portrait (`390x844`) horizontal HUD clipping / overflow | **2 / 50** (`cyber-rogue`, `neon-knight`) | High |
| Desktop HUD element collisions observed in full-res PNGs | **9 confirmed** (`pixel-gridiron`, `shatter-crush`, `shadow-tag`, `rhythm-tap`, `neon-fusion`, `hex-stack`, `cyber-city-builder`, `orbit-dash`, `hex-defense`) | Critical |

---

## 2. The "One Template to Rule Them All" Start Screen Epidemic

Inspecting `contact_starts_1.png` (games `1–25`) and `contact_starts_2.png` (games `26–50`) side-by-side exposes a brutal truth: **~40 of 50 games look like the exact same modal component with swapped title strings**.

### Anatomy of the Clone Card
1. **Dead Dark Void Backdrop (`bodyBg` `#020307` – `#0c1022`)**:
   - **7 titles (`startNonZeroPct: 0.0%`)** render literally zero pixels on their background canvas before Play is clicked:
     `cyber-drifter-2099`, `grapple-node`, `grid-claim`, `neon-snake`, `neon-strike-force`, `plasma-assault`, `quantum-pinball`.
   - Even among games that draw a background, heavy `rgba(3, 6, 15, 0.85) + backdrop-filter: blur(14px)` wipes out whatever game world exists (`galaxy-dash` `0.3%`, `cyber-city-builder` `1.0%`, `laser-path` `2.3%`, `hex-stack` `7.4%`, `glitch-typing` `14.9%`).
2. **Identical Cyan Box & Gradient Pill**:
   - Rounded `20–24px` dark-navy rectangle, `1px solid rgba(0, 243, 255, 0.35–0.5)` border, `box-shadow: 0 0 35px rgba(0, 243, 255, 0.25)`, cyan-to-magenta or cyan-to-blue bold uppercase title (`28px–40px`), tiny `#94a3b8` muted slate paragraph, and a wide cyan gradient pill button (`PLAY` / `LAUNCH GAME` / `START`).
   - Look at `start_hex-merge.png`, `start_hex-stack.png`, `start_quantum-flapper.png`, `start_orbit-dash.png`, `start_rhythm-tap.png`, `start_shadow-tag.png`, `start_grid-claim.png`, `start_grid-overload.png`, `start_shatter-crush.png`: strip the title text and **no player can distinguish a rhythm game from a stealth heist or a hex puzzle**.
3. **The Rare Visual Exceptions (Proof That Bespoke Craft Works)**:
   - `drive-protocol` (Hill Climb Offroad): Bright daylight blue sky, white clouds, brown terrain hill + red truck visible immediately in `contact_starts_1.png`.
   - `neon-chess` (Zen Chess Masters): Natural birch/walnut chess board directly visible at boot.
   - `word-block` (Cipher Blocks): Warm wooden letter board (`#231912 -> #080503`).
   - `pixel-gridiron` (Gridiron Blitz): Emerald striped turf + Royal Navy endzone (`#134927` / `#1e3a8a`).
   - `glitch-dungeon` (Trick Dungeon): Warm brick dungeon chamber + glowing lantern (`81.7%` painted canvas).

---

## 3. Stale Cyber / Sci-Fi Jargon Audit (21 / 50 Games Violating `Rule 8`)

`GEMINI.md` Rule 8 explicitly bans monotonous cyber/matrix branding and sci-fi slop in favor of distinct thematic identities. Yet static HTML scanning (`catalog_static.json` / `edge_case_audit.json:63-214`) caught **21/50 games** still printing banned jargon directly in visible UI copy, titles, or buttons:

| # | Game ID | Portal Title (`games-db.js`) | Observed Jargon Tokens in Visible HTML | Concrete Slop Examples |
|---:|---|---|---|---|
| 1 | `cosmic-swarm` | Galactic Vanguard | `PULSE` | `WEAPON: PULSE BLASTER` |
| 2 | `cyber-drifter-2099` | Sunset Micro-Drift | `CIRCUIT` | Legacy circuit/drift branding |
| 3 | `cyber-runner` | Velocity Sprint | `VOID` | Void-themed runner UI copy |
| 4 | `dual-circuit` | Dual Spark Co-op | `GRID`, `QUANTUM` | `CHAMBER 1: ORIENTATION GRID`, `Quantum Convergence` |
| 5 | `grid-claim` | Laser Slicer | `GRID` | `into the grid` |
| 6 | `grid-overload` | Swarm Survivor | `CORE` | `biomass cores` |
| 7 | `grid-shooter` | Geometry Surge | `PULSE` | `WEAPON: PULSE` |
| 8 | `hex-defense` | Citadel Bastion | `CORE`, `PULSE` | `CITADEL CORE 100%`, `PULSE LASER` |
| 9 | `hex-stack` | Hex Drop 7 | `GRID` | `grid` jargon |
| 10 | `neon-drift-3d` | Touge Legends 3D | `GRID` | `grid` on a Touge mountain drift racer! |
| 11 | `neon-fusion` | Orbital Radial Merge | `CORE` | `NEXT CORE`, `Aim towards Core` |
| 12 | `neon-grid-runner` | Phase Runner | `NEON` | `NEON` in visible UI |
| 13 | `neon-snake` | Slither Surge | `NEON` | `neon meadow` |
| 14 | `neon-strike-force` | Citadel Interceptor | `TERMINAL` | `TERMINAL` jargon in shooter UI |
| 15 | `plasma-assault` | Nova Inertia 360 | `VECTOR` | `VECTOR` monospace slop |
| 16 | `quantum-flapper` | Aero Flutter | `NEON`, `VOID` | `NEON FALCON`, `VOID WING` |
| 17 | `quantum-pinball` | Quantum Pinball | `QUANTUM` | `QUANTUM PINBALL` (`Courier New`!) |
| 18 | `shadow-tag` | Phantom Heist | `DATA` | `steal classified vault data` |
| 19 | `synthwave-tennis` | Cyber Court Tennis | `CYBER` | `CYBER COURT TENNIS` |
| 20 | `tower-defense-neon` | Citadel TD | `CORE` | `CITADEL CORE` |
| 21 | `void-ping` | Void Ping | `VOID`, `CYBER` | `VOID PING` + `CYBER` |

---

## 4. Typography Slop & Semantic HTML Defects

1. **System-Font Laziness (`46/50` sans + `3/50` Courier New)**:
   - Sports (`pixel-gridiron`), stealth (`shadow-tag`), retro arcade (`retro-blocks`), optical crystal puzzle (`laser-path`), and brick breaker (`shatter-crush`) all render in **identical `Inter` or `Segoe UI` Bold**.
   - Three space/pinball shooters (`cosmic-swarm`, `plasma-assault`, `quantum-pinball`) look like unstyled `<pre>` terminals because `body { font-family: 'Courier New', Courier, monospace; }`.
   - Note: `0/50` games bundle offline-safe SVG display headers, custom bitmap/canvas title wordmarks, or varied font stacks (impact condensed slab for sports, geometric display for racing, serif/engraved for dungeon/chess).
2. **Broken `<h1>` Hierarchy (`edge_case_audit.json:216-232`)**:
   - `cyber-drifter-2099`: DOM `querySelector('h1')` returns **`"RACE COMPLETE"`** (from the hidden end modal), while the start screen uses a `<div>`!
   - `grapple-node`: DOM `<h1>` returns **`"VICTORY"`**!
   - `grid-claim`: DOM `<h1>` returns **`"GAME OVER"`**!
3. **Blurred Glow Text Bleed**:
   - Observed directly in `active_synthwave-tennis_1.png` (`NET FAULT!` red neon `text-shadow` renders as an unreadable fuzzy smear), `active_grid-shooter_1.png` (`WAVE 1 PREP` heavy yellow bloom), and `start_quantum-flapper.png` (`AERO FLUTTER` cyan halo washing out stroke edges).

---

## 5. In-Game HUD Collisions, Cramped Pills & Mobile Clipping

### Desktop (`1280x720`) Confirmed Collisions (Seen in Full-Res PNGs)
1. **`pixel-gridiron` (`active_pixel-gridiron_1.png`, `lines 1504–1550`)**:
   - Top `#hud` pill **`BALL ON: 20 YD` sits directly over `'★ TITANS ENDZONE ★'`** (`y = H * 0.06 = 43px`), covering `"TIT"`!
   - Simultaneously, sideline hash marks (`x = 34..46` and `W-46..W-34` at `lines 1538–1540`) slice directly through the painted yard numbers (`x = 38` and `W - 38` at `lines 1548–1550`), bisecting `20`, `40`, and `50`.
2. **`shatter-crush` (`active_shatter-crush.png`, `lines 81–103, 340–348`)**:
   - `.life-heart` rotated squares with `::before { left: -8px }` and `::after { top: -8px }` bleed upward/leftward directly **on top of the `"SHIELDS"` label** and overlap adjacent hearts!
3. **`shadow-tag` (`active_shadow-tag_1.png`)**:
   - `#objective-banner` (`STEP 1: RECOVER SECURITY KEYCARD ALPHA`) collides vertically with the bottom border of the `INFILTRATION LEVEL: Archive 1` HUD chip!
4. **`rhythm-tap` (`active_rhythm-tap_1.png`, `lines 184–196`)**:
   - `.mobile-touch-bar` duplicate `display: flex;` (`line 192`) overrides `display: none;` (`line 185`), parking 4 huge `[D][F][J][K]` boxes across the bottom highway over the `[D]` receptor and incoming notes on desktop.
5. **`cyber-city-builder` (`active_cyber-city-builder_1.png`, `lines 254–258`)**:
   - `.tile-badge` (`"NEXT"`) overlaps the top-right border of the `INDUSTRIAL GEN` tile card (`EX` cuts across the card edge), while the label wraps awkwardly into 2 flush-left lines (`INDUSTRIAL / GEN`).
6. **`hex-defense` (`active_hex-defense_1.png`, `lines 242–245`)**:
   - In `#build-dock`, `PULSE LASER` and `HEX MORTAR` center neatly in 1 line, but **`EMP INHIBITOR` wraps flush-left into 2 awkward lines** (`EMP` / `INHIBITOR`) crowding the card bottom.
7. **`neon-fusion` (`active_neon-fusion.png`)**: Top `#hud` overlaps the 12-o'clock launcher dot on the circular track.
8. **`orbit-dash` (`active_orbit-dash_1.png`)**: Bottom hint `"TAP SCREEN OR PRESS SPACE TO SWITCH ORBITS"` intersects the ship's circular orbit ring and trail.
9. **`hex-stack` (`active_hex-stack.png`)**: `BOTTOM ROW SURGE!` overlaps both the dashed preview hex and `ROUND 2 UNLOCKED!`.

### Mobile Portrait (`390x844`) Confirmed Overflow (`edge_case_audit.json:22-46`)
- **`cyber-rogue`**: `.hud-chip` overflows viewport right edge (`left: 384, right: 454` — **64px clipped off-screen**).
- **`neon-knight`**: `documentElement.scrollWidth = 416` vs `innerWidth = 390` — **26px horizontal scroll bleed**.

---

## Phase 2 Typography & Start-Screen Overhaul Mandate
- **Ban the Generic Dark-Cyan Start Card**: Every genre needs an art-directed entry scene—live attract-mode canvas motion behind non-occluding typography (`startNonZeroPct > 40%`), bespoke title lockups (SVG/canvas emblem or genre-matched condensed/serif/display styling), and 0 instances of `"GRID"`, `"CORE"`, `"VOID"`, `"CYBER"`, `"QUANTUM"`, `"PULSE"`, `"TERMINAL"`, `"VECTOR"`, `"DATA"`, `"NEON"`.
- **Semantic & Clean HUDs**: Put `<h1>` on actual game titles (not hidden Game Over screens), add safe viewport padding above canvases (`pixel-gridiron` endzone, `neon-fusion` ring, `orbit-dash` bottom hint), fix `.life-heart` SVG sizing in `shatter-crush`, hide mobile control bars on `pointer: fine` desktop (`rhythm-tap`, `shadow-tag`, `hex-merge`, `singularity-io`), and eliminate `390px` horizontal overflow in `cyber-rogue` and `neon-knight`.
