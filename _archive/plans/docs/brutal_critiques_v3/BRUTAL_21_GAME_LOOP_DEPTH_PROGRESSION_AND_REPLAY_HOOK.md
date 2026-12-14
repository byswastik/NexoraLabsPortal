# BRUTAL 21: Game Loop Depth, Progression & Replay Hook Audit (50-Game Catalog)

**Auditor:** `game-critic-d` (Forensic Phase 1 — Read-Only Audit)  
**Scope:** All 50 titles in `games/active/*/index.html` and metadata in `portal/metadata/games-db.js`  
**Overall Catalog Loop-Depth Score:** **4.4 / 10** *(Automated checks say `50/50 S-Tier`, yet static + live inspection exposes massive structural shallowness underneath the juice wrapper.)*

---

## Executive Verdict: Why "50/50 S-Tier" Masks 10-Second Tech Demos

Automated test suites (`scripts/test-game-feel.js --strict`) check whether a game calls `NexoraSDK.juice`, emits particles, and clamps `dt`. They **do not** measure whether a game is actually *fun for more than 15 seconds*. Across our 50-game forensic scan (`forensic_scan.json`, `catalog_matrix.json`) and live Playwright gameplay sessions:

1. **The "Endless Flat-Ramp" Epidemic (19/50 games):** Nearly 40% of the catalog has no wave structure, no enemy/mechanic escalation beyond tweaking `speed += 0.003` or `spawnRate`, and no meta-hook to pull the player into a "one more run" loop.
2. **Shallow Upgrade Shops That Are Just Stat Padding:** While 23 titles match `/shop|garage|workshop|wardrobe|unlock|skin|upgrade/i`, several are cosmetic-only (`stickman-rope` lines 246–250 skin wardrobe, `neon-grid-runner` lines 235–239 three static board skins) or linear `+10%` stat bars (`quantum-flapper`, `galaxy-dash`) with zero build synergies or new mechanics unlocked.
3. **False Challenge / Zero Tension:** Several titles have weak or non-existent fail tension in the opening 30 seconds (`cyber-city-builder`, `hex-merge`, `hex-stack`, `neon-fusion`), while others punish players with abrupt un-telegraphed 1-second deaths (`stickman-rope` lines 932–936 immediately drops the player into the void at `H + 400` in ~1.3s if they don't hold Space immediately after clicking `LAUNCH HOOK`, verified live in `stickman-rope.png` showing `FALLEN | DISTANCE: 61M | STUNT FLIPS: 0`).
4. **No Run-to-Run Modifiers or Risk-Reward Gamble:** Only a handful of games (`cyber-rogue`, `grid-overload`, `neon-knight`, `quantum-flapper`, `neon-drift-3d`, `neon-racer`) meaningfully reward *playing dangerously* (parry counters, slipstream near-misses, drafting, draft-build evolutions). Most score linearly on survival time or raw object count.

---

## Tiered Forensic Breakdown of All 50 Games

### Tier S — Genuinely Addictive Loops with Real Agency & Escalation (8 / 50)
| Slug | Title | Core Loop & Risk-Reward Hook | Exact Code Evidence | Score |
| :--- | :--- | :--- | :--- | :---: |
| `neon-knight` | Aegis Rampart | 3-hit slash combo, dash i-frames, arrow/melee **parry deflect** (`120` counter damage + stagger), air plunge, 4 enemy archetypes + enraged Gatekeeper boss | `games/active/neon-knight/index.html:1350-1583` | **7.8/10** |
| `neon-drift-3d` | Touge Legends 3D | 3-tier nitro gauge (`T1/T2/T3`), drift multiplier buildup, multi-car garage stats + performance tuning | `games/active/neon-drift-3d/index.html:31-63, 290-303, 519-546` | **7.4/10** |
| `cyber-rogue` | Tactical Hoplite | Turn-based tactical positioning: shield bash foes into lava/walls, leap over chasms, spear pierce, divine altar perk picks | `games/active/cyber-rogue/index.html:247-305` | **7.5/10** |
| `grid-overload` | Swarm Survivor | Vampire-Survivors-style XP pearl vacuuming + level-up ability evolutions + boss waves | `games/active/grid-overload/index.html` (`1780L`, `lvl/cmb/pwr/boss` all active) | **7.2/10** |
| `pixel-gridiron` | Gridiron Blitz | Pre-snap playbook selection (`#playbook` 3-play tactical choice), drag-pass aiming, spin/dive evasion, 4-down conversion tension & FG timing meter (`#fgOverlay`) | `games/active/pixel-gridiron/index.html:66-199` | **7.0/10** |
| `retro-blocks` | Master Blocks | True 7-bag randomizer, SRS wall kicks, T-Spin 3-corner bonuses, Hold queue, Back-to-Back Tetris streak multiplier | `games/active/retro-blocks/index.html:301-323, 358-362` | **7.6/10** |
| `neon-racer` | Slot-Car Overdrive | Risk-reward centrifugal cornering (hold throttle vs release before hairpins or spin out), slipstream drafting behind AI rivals, slot lane switching | `games/active/neon-racer/index.html:275-280, 312-318` | **7.2/10** |
| `glitch-dungeon` | Trick Dungeon | 15 handcrafted troll rooms with escalating psychological subversions (moving doors `L1218-1241`, crushing ceiling `L1244-1269`, inverted-control runes `L1111-1116`, fake doors `L1272-1281`) | `games/active/glitch-dungeon/index.html:1111-1291` | **7.1/10** |

---

### Tier B — Solid Arcade Bones, Missing Mid-Run Twist or Meta-Hook (18 / 50)
*These games play cleanly for 1–3 minutes, then plateau because waves/levels merely scale numbers without introducing new mechanics, mutators, or tactical dilemmas:*

- **`cyber-runner` (`1855L`):** 3-lane runner with magnet/shield/2x multiplier (`L1070-1078`), jump buffer (`0.1s` coyote at `L1246`), and 4-item shop (`L225-240`). **Flaw:** Only 2 obstacle archetypes (`'low'` jump gate and `'high'` slide drone, `L1066`) forever. Speed caps at `27` (`L1233`) and after 40 seconds every single run looks and feels identical. **Score: 5.5/10.**
- **`quantum-flapper` (`1305L`):** Adds "Slipstream Near-Miss Multipliers" (`L179`) and 5 flight chassis + upgrades (`L184-219`). **Flaw:** Gates are flat vertical bars with static gaps; zero moving gates, wind currents, laser switches, or boss chases. **Score: 5.2/10.**
- **`cosmic-swarm` (`1652L`) & `galaxy-dash` (`1602L`):** Both are vertical space shooters with wave bosses and upgrades, creating immediate **catalog cannibalization**—two nearly indistinguishable black-void shooters with auto-fire + EMP blast. `cosmic-swarm` relies on static formation grids; `galaxy-dash` has 1 active ability (`EMP`, `L172-175`). **Scores: 5.0/10 & 5.2/10.**
- **`drive-protocol` (`1258L`):** Hill-climb fuel loop (`L38-55`) + 4x4 upgrade workshop (`L191-207`) + 3 terrain biomes (`Countryside`, `Desert`, `Snowy Ice Peaks`, `L185`). **Flaw:** Single-axis acceleration/tilt with zero obstacles, bridges, mud pits, or destructibles—just infinite sine hills. **Score: 5.6/10.**
- **`neon-moto` (`1448L`):** Dirt bike stunt loop with backflip bonuses and nitro bar (`L267-274`). Same flat endless track loop without track hazards or rival ghosts. **Score: 5.3/10.**
- **`water-sort` (`1542L`):** Solvable BFS-generated 25 levels (`L321`) + `+ TUBE` powerup & undo stack (`L260-262`). **Flaw:** Zero move-par stars that actually gate progression, no mystery hidden colors (`?` vials) in later levels, no daily challenge streak. **Score: 5.8/10.**
- **`word-block` (`1128L`):** 6x6 Boggle-style drag word puzzle with `DL`/`DW`/`TW` tiles (`L373-379`), Puzzle (15 moves) & Timed (60s) modes (`L353-358`). **Flaw:** Random letter bag without guaranteed cascade/vowel balancing leads to dead boards requiring manual `Shuffle`; no boss/ice-locked tiles in higher levels. **Score: 5.7/10.**
- **`laser-path` (`1861L`):** 15 optical puzzles with mirrors, prisms, RGB filters, and portals (`L252-283`). **Flaw:** Fixed 15-level ceiling; once solved, zero endless procedural generator or par-mirror challenge. **Score: 5.6/10.**
- **`hex-defense` (`1583L`) & `tower-defense-neon` (`2110L`):** Both are 10-wave tower defense games. `hex-defense` has dynamic hex pathfinding and 3 towers (`Pulse Laser`, `Hex Mortar`, `EMP Inhibitor`, `L232-246`), which is solid, but **only 3 tower types** and a fixed 10-wave cap (`L265`, `L282`) kill replayability. `tower-defense-neon` overlaps heavily in genre without enough distinct tower synergies. **Scores: 5.5/10 & 5.4/10.**
- **`neon-pulse` (`1362L`) & `rhythm-tap` (`1553L`):** `neon-pulse` is an Osu!-style beat aim game with circles, Bezier sliders, and spinners (`L573-577`), **but only has a single hardcoded 45-second track (`trackDuration = 45.0`, `L581`)**! Once you play it once for 45 seconds, you've heard and seen 100% of the game. `rhythm-tap` similarly locks into 1 procedural 128 BPM track. **Scores: 4.8/10 & 5.0/10.**
- **`shatter-crush` (`2028L`), `neon-chess` (`1674L`), `grid-connect-4` (`1246L`), `synthwave-tennis` (`1390L`), `void-ping` (`1723L`):** Competent classic rulesets (`shatter-crush` brick breaker with TNT bricks, `neon-chess` PST minimax AI + 2P, `grid-connect-4` AI + 2P, `synthwave-tennis` 3D court + 2P, `void-ping` campaign/AI air-hockey/pong), but zero campaign mutators, daily puzzles, or persistent progression hooks. **Scores: 5.0–5.9/10.**

---

### Tier C — Hollow 10-Second Tech Demos & Pacing Failures (24 / 50)
*These games expose the core weakness of the catalog: they implement one toy physics/grid interaction, wrap it in a start modal + game-over modal, and offer almost zero escalating depth or replay pull.*

1. **`stickman-rope` (Grapple Wire, `1300L`) — Score: 3.1 / 10:**
   - **Fatal First-Second UX Bug:** On `resetGame()` (`L625-662`), `player.y = H * 0.45`, `player.vx = 440`, `player.vy = -120`, and `rope.attached = false` (`L649`). There is **no starting platform** and **no auto-attach on launch**. If a player taps `LAUNCH HOOK` and waits 1.2s to orient themselves, `player.y > H + 400` triggers `handleGameOver()` (`L933-936`)—verified in Playwright (`stickman-rope.png`: `FALLEN | DISTANCE: 61M`).
   - **Loop Hollowness:** Beyond grappling circles, trampolines, boost rings, and spinning saws (`L891-930`), stages (`stage * 2500`, `L869`) merely increment a number and trigger confetti (`L884`) without introducing moving grapple nodes, crumbling anchors, or wind zones.
2. **`grapple-node` (`962L`) — Score: 3.2 / 10:**
   - Slingshot bounce prototype; after 2–3 shots you have experienced the entire mechanical vocabulary.
3. **`gravity-shift` (`1099L`) — Score: 3.5 / 10:**
   - Single-button gravity flip runner. Minimal obstacle variety, zero risk-reward close-shave scoring, and instant binary collision death.
4. **`orbit-dash` (`1204L`) — Score: 3.4 / 10:**
   - Dual concentric circle lane switcher (`innerRadius = 140`, `outerRadius = 230`, `L296-297`). Tap to jump between inner and outer circle avoiding static mines/sweepers. Feels like a 10-second coding challenge—zero bosses, zero ring distortion phases, zero active abilities.
5. **`quantum-pinball` (`818L`) — Score: 2.8 / 10:**
   - The smallest game in the catalog (`818L`). Look at `L317-341`: the entire pinball table consists of **3 circular bumpers** (`bumpers`), **2 funnel walls**, and **2 flippers**! There is **no plunger lane, no slingshots, no drop targets, no spinner, no multiball, no ramps, no tilt mechanic, and no mission modes**. It is literally a 3-circle physics demo.
6. **`cyber-drifter-2099` (`911L`) & `cyber-drift` (`1190L`) — Scores: 3.6 / 10 & 3.8 / 10:**
   - `cyber-drifter-2099` is a single closed-loop 10-waypoint spline (`L388-399`) time trial with **zero AI opponents, zero traffic, zero track hazards, and zero unlockable cars/tracks** (`L145-171`). After 1 lap (~18 seconds), there is nothing left to discover.
7. **`neon-grid-runner` (`1757L`) — Score: 4.1 / 10:**
   - Nearly identical 3-lane pseudo-3D runner loop to `cyber-runner`, swapping barriers for trains; duplicates catalog identity without adding distinct mechanics.
8. **`singularity-io` (`1480L`) & `territory-io` (`1468L`) — Scores: 4.3 / 10 & 3.9 / 10:**
   - `singularity-io` (Hole.io clone): 2-minute timer (`L234`) eating props in a static 2600x2600 grid. Once you grow past ~60m you effortlessly vacuum skyscrapers with zero endgame threat or boss hazard; `territory-io` has basic trail-capture vs predictable bots with shallow map progression.
9. **`grid-claim` (`951L`) — Score: 3.8 / 10:**
   - Qix/Xonix clone (`L143-146`): cordon 75% of a blank rectangle. Levels just add +1 bouncing spark without introducing wall-eaters, shields, or split-arena hazards.
10. **`neon-snake` (`1081L`) — Score: 3.6 / 10:**
    - Single-arena orb eater with 4 orb types (`L152-157`). Zero rival snakes, zero shrinking arena, zero stage goals—just circle infinitely until you accidentally clip a wall or yourself.
11. **`shadow-tag` (`1557L`), `glitch-typing` (`1215L`), `draw-to-smash` (`2209L`), `dual-circuit` (`1598L`), `cyber-city-builder` (`1296L`), `hex-merge` (`1167L`), `hex-stack` (`1175L`), `neon-drops` (`1512L`), `neon-fusion` (`1384L`), `neon-strike-force` (`1334L`), `plasma-assault` (`1185L`), `grid-shooter` (`1551L`), `record/arcade overlap`:**
    - `plasma-assault` (`1185L`) & `grid-shooter` (`1551L`) & `neon-strike-force` (`1334L`) are **three more** dark-void arcade shooters competing in the exact same loop space as `cosmic-swarm` and `galaxy-dash` (five near-identical space/grid shooters total!).
    - `hex-merge`, `hex-stack`, `neon-fusion`, and `neon-drops` are 4 repetitive merge/drop puzzle loops with minimal late-game tension or combo-chain escalation.
    - `cyber-city-builder` (`1296L`) lacks deep adjacency puzzle tension or disaster events to punish sloppy placement.

---

## Systemic Loop & Replay Root Causes

1. **No "Second-Minute Hook" (Rule of 30s/60s/120s):** Most games (`quantum-pinball`, `orbit-dash`, `cyber-drifter-2099`, `neon-snake`, `gravity-shift`, `grapple-node`) reveal 100% of their mechanics in the first **5 seconds** and introduce zero new enemy types, hazards, or rule twists at 30s, 60s, or 120s.
2. **Hardcoded Single-Track / Single-Board Ceilings:** `neon-pulse` ends permanently at 45s (`trackDuration = 45.0`, `L581`) with no track selector; `quantum-pinball` has 1 barren 3-bumper table (`L317-321`); `cyber-drifter-2099` has 1 track (`L388-399`) and 0 AI opponents.
3. **Catalog Genre Bloat & Cannibalization:** 5 overlapping dark-void space/grid shooters (`cosmic-swarm`, `galaxy-dash`, `grid-shooter`, `plasma-assault`, `neon-strike-force`), 2 identical 3-lane cyber runners (`cyber-runner`, `neon-grid-runner`), and 4 similar merge/drop puzzles dilute player excitement.
4. **Disconnected Meta-Progression:** 27/50 games have zero persistent unlocks, perks, or daily/seeded milestones inside the game beyond a raw `bestScore` integer.

## Phase 2 Overhaul Mandates
1. **Promote Tier C "10-Second Demos" to Real Arcade Loops:**
   - `quantum-pinball`: Add plunger skill-shot, 2 slingshot triangles, 3-bank drop targets with multipliers (`2x/3x/5x`), center ramp/orbiter, and Multiball mode.
   - `cyber-drifter-2099`: Add 3 AI ghost/rival cars, oil/boost track pads, and 3 selectable circuits (`Coastal`, `Canyon`, `Midnight Docks`).
   - `stickman-rope`: Add a safe launch platform or auto-tether first node + moving/crumbling grapple nodes and hazard wind tunnels.
   - `neon-pulse` & `rhythm-tap`: Add 3+ selectable BPM tracks/charts (`Chill 105`, `Synth 128`, `Hyper 152`) with distinct patterns.
2. **Inject 30s/60s/120s Escalation Beats & Risk-Reward Scoring:** Every endless game must introduce a new hazard/modifier by 30s and a mini-boss/frenzy phase by 60s, plus explicit risk-reward multipliers (near-miss graze, parry, drift chain, speed-clear bonus).
3. **Add Meaningful Run Modifiers / Perks:** Replace bare `+10% stat` shop bars with gameplay-changing perks (e.g., ricochet shots, dash shockwave, double-jump stomp) and post-run "1-Tap Rematch / Next Track / Beat Target" hooks.


---

## Wave D Forensic Pre-Overhaul Audit (`quantum-pinball`, `stickman-rope`, `orbit-dash`, `gravity-shift`)

Before touching any Wave D game code, re-auditing the post-Wave B/C versions of these 4 former Tier-C games reveals the exact remaining mechanical loop and audio bottlenecks:

1. **`games/active/quantum-pinball/index.html` (*Grand Pinball*)**:
   - **No Interactive Skill-Shot Plunger / One-Way Shooter Gate (`L459`, `L594–606`)**: `launchBall()` immediately fires at hardcoded `vy = -1120` with zero spring pull-and-release skill-shot charging, no shooter-lane skill-shot target window, and no one-way gate closing behind the launched ball at the shooter exit (`x = boardW - 42`).
   - **Unlabelled Drop Targets & Single-Ball Cap (`L428–432`, `L823–870`)**: `dropTargets` are 3 generic unnamed circles rather than a `P-I-N` 3-bank drop rack escalating playfield multipliers (`2x -> 3x -> 5x`) and triggering **2-Ball Multiball Frenzy**; the physics engine simulates only a single `ball` singleton, leaving table clears without a chaotic multiball payoff.
   - **Per-Hit Dynamic Audio Buffer Allocation (`L266–285`)**: `fireFilteredNoise` allocates a fresh `ctx.createBuffer(...)` on every bumper/flipper/sling collision instead of reusing a cached noise buffer and richer brass bell/solenoid harmonic layers.

2. **`games/active/stickman-rope/index.html` (*Grapple Wire*)**:
   - **No Launch Canyon Perch (`L723–738`, `L1020–1025`)**: Although Wave A/B added `openingGraceTimer = 1.2` and opening trampolines, frame 0 still launches the acrobat mid-air (`player.y = H * 0.48, rope.attached = false`) rather than starting safely on a canyon timber/stone launch perch with a forgiving auto-tether assist on the first leap.
   - **Static Stage Progression (`L625–668`)**: `streamWorldAhead()` never differentiates Stage 2+ (`stage >= 2` only adds static spinning saws at `L660`): zero **moving oscillating grapple rings**, zero **crumbling amber anchors** (`0.75s` flash-then-release tension), and zero **rising canyon thermal updrafts** to ride between long gaps.

3. **`games/active/orbit-dash/index.html` (*Orbit Runner*)**:
   - **Flat Linear Progression & Passive Shards (`L549–593`, `L817–883`)**: `vessel.speed` climbs monotonically with `score` (`L817`), while shards only increment `combo` (`L861–867`) with no active defense mechanic. There are **no Phase Escalation Tiers (`20s / 45s / 75s`)**, **no orbital sweeper drones** sweeping across lanes, and **no Phase Shield Burst** earned from collecting gold star-shards.

4. **`games/active/gravity-shift/index.html` (*Gravity Runner*)**:
   - **Binary Risk-Free Corridor (`L481–501`, `L747–755`)**: `laserGates` sit statically (`L483–490`), rewarding zero close-shave/near-miss skill when flipping past hazards, and post-`250m` gameplay introduces no moving polarity-gate barriers.
   - **Raw Sawtooth/Square Audio (`L280–345`)**: Even after adding `getGsNoise` on flips, boost/portal/eliminated events need shaped filtered synth envelopes without harsh raw square edges.


### Wave D Remediation & Verification Log (`quantum-pinball`, `stickman-rope`, `orbit-dash`, `gravity-shift`)

- **`games/active/quantum-pinball/index.html` (*Grand Pinball*)**:
  - Upgraded to an interactive spring-plunger Skill-Shot (`pressPlunger` / `releasePlunger` via `SPACE`/`DOWN` or right-side hold, plus friendly `1.05s` fallback launch), one-way shooter flap gate (`skillShotGateX`), labelled `P-I-N` 3-bank drop targets stepping playfield multiplier (`1X -> 2X -> 3X -> 5X`), `A-B-C` top rollovers, rubber slingshots, and full `balls` array supporting **2-Ball Multiball Frenzy** (`spawnMultiball()`).
  - Replaced dynamic per-hit buffer allocation in `playSound` with cached `_qpNoiseBuf` mechanical solenoid clacks + brass chime harmonies (`multiball`/`skillshot`/`plunger`), and fixed `356x199` compact start modal fit (`@media (max-height: 290px)`).
- **`games/active/stickman-rope/index.html` (*Grapple Wire*)**:
  - Added a solid **Launch Canyon Perch** (`launchPerch`, `x: 40..225`) and frame-0 **auto-tether assist** (`autoTetherAvailable`), Stage 2+ **moving oscillating cyan grapple rings**, **crumbling amber anchors** (`0.75s` flash warning then snap/release), and **rising canyon thermal updrafts** (`updrafts`), plus cached `_srNoiseBuf` acoustic bowstring/crumble/updraft foley and `44px` mobile `.btn-primary` targets.
- **`games/active/orbit-dash/index.html` (*Orbit Runner*)**:
  - Added **Ring Phase Escalation (`20s / 45s / 75s`)**, gold star-shards charging a **Phase Shield Burst** (3 shards arm the shield ring to shatter colliding obstacles with a radial shockwave and `+300` bonus), and **Orbital Sweeper Drones** (`type: 'sweeper'`) oscillating across both orbits, paired with astronomical brass triad/scale Web Audio synthesis.
- **`games/active/gravity-shift/index.html` (*Gravity Runner*)**:
  - Added **Near-Miss Spark Graze Multiplier (`1x–5x`)** with ascending chime (`sfx.graze`) and speed micro-burst, **moving Polarity-Gate Barriers** starting after `250m` (`curX > 350`), and shaped `BiquadFilter` envelopes on `playTone` + bandpass landing thump.
- **Verification (post-final-edit)**:
  - `node scripts/test-codebase.js`: **1117 / 1117 PASSED**
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED**
  - `node tests/test-domain41-gameplay-controls-juice.js`: **4 / 4 PASSED**
  - `node scripts/test-games-qa.js`, `node scripts/test-game-feel.js --strict`, `node scripts/test-domain07-hidpi.js`: all 4 owned Wave D titles passed (`600/601` / `49/50` / `12/12` with only concurrent `grid-overload` unrelated).
  - Playwright `verify_wave_d.mjs` (`127.0.0.1:0`): `0` errors, `overflowX: false` across `1280x720`, `390x844`, and `356x199`, `minBtnH: 44`, `startBtnVisible: true` across all 4 titles; PNGs inspected via `read_file`.
