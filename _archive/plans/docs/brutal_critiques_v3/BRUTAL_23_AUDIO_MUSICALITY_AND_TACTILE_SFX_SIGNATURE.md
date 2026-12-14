# BRUTAL 23: Audio Musicality & Tactile Foley Signature Audit

**Auditor:** `game-critic-d` (Forensic Phase 1 — Read-Only Audit)  
**Scope:** `games/shared/nexora-audio.js`, `games/shared/nexora-sdk.js`, `portal/utils/audioSynth.js`, and all 50 `games/active/*/index.html`  
**Overall Audio Craft Score:** **3.4 / 10** *(DSP safety & mute plumbing are 9/10; musicality, timbre, and physical foley are 2.5/10.)*

---

## Executive Verdict: Why Every Game Sounds Like a 1981 Square-Wave Beeps Box

Previous audio passes (Round 4 `CRITIQUE_34`) focused heavily on **plumbing**: `DynamicsCompressorNode`, `0.0001 -> peak` clickless ramps, `onended` disconnects, and mute synchronization. While technically clean, **nobody ever audited whether the games actually sound good**.

Our 50-game static + source audit (`forensic_scan.json`, `deep_audit.json`, direct reads of `nexora-audio.js` and 25+ games) reveals why the entire portal sounds like cheap, harsh Atari/piezo buzzer beeps:

1. **0 / 50 Games Load `games/shared/nexora-audio.js`!** (`Uses NexoraAudio: 0`, verified in `forensic_scan.json`). Only **14 / 50** games even touch `NexoraSDK.audio`, and **all 50 / 50** roll ad-hoc inline `createOscillator()` calls!
2. **32 / 50 Games Have ZERO `createBiquadFilter()` Calls on Their SFX:** Every single one of those 32 games sends raw, unfiltered `triangle`, `sawtooth`, or `square` waves straight into the compressor—producing piercing upper harmonics and plastic synth chirps instead of shaped acoustic bodies.
3. **10 / 50 Games Fire Raw Unfiltered `square` Waves for Jumps, Bumpers, and Deaths:** Including `neon-knight` (`2` square calls), `retro-blocks` (`3`), `quantum-pinball` (`1`), `cosmic-swarm` (`1`), `glitch-dungeon` (`L380`: `playTone(420, 0.12, 'square', 0.12, 750)`), `cyber-runner` (`L1146`: `playTone(70, 'square', 0.8, 0.25)`), `gravity-shift` (`L273`), and `grid-claim` (`L285`).
4. **41 / 50 Games Have ZERO Background Music (BGM) or Ambient Soundscape!** Only 9 games (`galaxy-dash`, `neon-drift-3d`, `neon-drops`, `neon-grid-runner`, `neon-pulse`, `neon-strike-force`, `quantum-flapper`, `retro-blocks`, `rhythm-tap`) attempt any musical sequencer; the other 41 play in sterile, dead silence punctuated only by dry oscillator beeps.
5. **Zero Physical Foley Primitives:** Even realistic-themed games (`neon-chess`, `water-sort`, `word-block`, `grid-connect-4`, `cyber-drifter-2099`, `drive-protocol`, `pixel-gridiron`) synthesize wood, glass, water, plastic, and tires using **single raw oscillators** with no noise transients, no bandpass/formant resonance, and no multi-layered attack+body synthesis.

---

## Forensic Smoking Guns in Shared Engines & Portal Audio

### 1. `games/shared/nexora-audio.js` (Unused by 50/50 Games, and Harsh Internally!)
Even if games *did* use `NexoraAudioEngine`, its built-in presets are textbook harsh 8-bit clichés:
- **`playJump()` (`nexora-audio.js:644-675`):** Fires a raw unfiltered `osc.type = 'square'` sweeping `150Hz -> 600Hz` (`L653-655`) with an **instant step onset** `gain.gain.setValueAtTime(0.22, now)` (`L657`)—literally a piercing 1979 Atari jump chirp!
- **`playLaser()` (`nexora-audio.js:425-463`):** Raw unfiltered `osc.type = 'sawtooth'` (`L441`) sweeping `880Hz -> 110Hz` with instant `0.32` step gain (`L445`).
- **`playDeath()` (`nexora-audio.js:724-758`):** 5 raw unfiltered `sawtooth` notes (`L735`) with instant `0.25` step gain (`L739`).
- **BGM Sequencer (`nexora-audio.js:861-955`):**
  - Only **4 hardcoded 1-bar (16-step!) patterns** (`cyber-pulse`, `outrun`, `chiptune`, `lofi`)—every song loops verbatim every **1.7 to 2.8 seconds**!
  - Unfiltered `sawtooth`/`square` bass (`L897`, zero low-pass filter!), unfiltered `square`/`triangle` lead (`L919`), and raw pink-filtered `noiseBuffer` hi-hats (`L935-954`) **with ZERO high-pass filter** (`6-8 kHz`), making hi-hats sound like low-mid static clicks.
  - Missing foley library: zero methods for wood clack, glass clink, liquid pour, metallic clang, card/tile snap, tire screech, or engine rumble.

### 2. `portal/utils/audioSynth.js` (Host Shell)
- **`playConsoleBeep()` (`audioSynth.js:433-507`):** Click is a single naked `1400Hz` `sine` beep (`L437-438`, `50ms`), modal is a bare `880Hz + 1100Hz` sine dyad (`L454-472`), and level-up is a dry 4-note `triangle` arpeggio (`L485-493`)—zero tactile mechanical click transient or harmonic shimmer/filter sweep.
- **`synthDrone` (`audioSynth.js:121-197`):** Uses `sawtooth` + `triangle` through a single `680Hz` lowpass (`L130-132`) playing a static 4-chord Am-F-C-G loop (`L169-174`). Functional, though narrow and repetitive.

---

## Genre-by-Genre Foley & Musicality Failures (Exact File & Line Evidence)

### 1. Board & Wood Games (`neon-chess`, `word-block`, `grid-connect-4`) — **Score: 2.5 / 10**
- **`games/active/neon-chess/index.html:274-312` (`playChessSound`):**
  - `'move'` ("Resonant wooden tap", `L275`) is just a **single unfiltered `triangle` oscillator** (`360Hz -> 140Hz`, `80ms`, `L278-280`). It sounds like a soft retro video-game blip, **not** a weighted Staunton wood piece hitting a birch board!
  - `'capture'` ("Heavy wooden knock", `L288`) is a **single `sine` drop** (`220Hz -> 70Hz`, `L291-293`).
  - *What's missing:* Real wood foley requires (a) a `3–6ms` bandpass-filtered noise crack (`1.2–2.4 kHz, Q=4`) for the lacquer-on-wood impact transient, plus (b) two short damped wood-body modal resonators (`~180Hz` & `~420Hz`, triangle/sine) with `25–55ms` exponential decay.
- **`games/active/word-block/index.html`:** Zero `createBiquadFilter` or noise buffer (`filt: 0, noise: 0`); letter-tile drags play bare `sine`/`triangle` chirps instead of crisp Scrabble-tile wooden clicks.
- **`games/active/grid-connect-4/index.html:213-238` (`playC4Sound`):** `'drop'` is a pure `sine` whistle (`520Hz -> 220Hz`), and `'land'` ("Solid plastic token clack") is a single unfiltered `triangle` (`260Hz -> 90Hz`)—missing the crisp dual-click plastic bounce (`~900Hz` + `~2100Hz` bandpass transient + damped rattle).

### 2. Glass & Liquid Puzzle (`water-sort`) — **Score: 2.8 / 10**
- **`games/active/water-sort/index.html:419-465` (`playSound`):**
  - `'select'` ("Crisp glass tap", `L420`) is a bare `sine` sweeping `1400Hz -> 1800Hz` (`L426-428`). That sounds like a digital watch chirp! Real borosilicate glass clinking has **inharmonic metallic/glass partials** (`f0`, `2.32*f0`, `3.85*f0`, high-Q sine pings at `~2200Hz` & `~5100Hz`) with ultra-fast `2ms` attack and `90ms` shimmer.
  - `'pour'` (`L434-464`) uses a `triangle` pitch slide + a `sine` bubble, **with zero filtered water stream noise** (`filt: 0, noise: 0`)! Real liquid pouring needs a resonant sweeping `bandpass` noise stream (`500Hz -> 1400Hz` as the tube fills) layered with randomized high-Q droplet `sine` blips!

### 3. Racers & Vehicles (`cyber-drifter-2099`, `drive-protocol`, `neon-drift-3d`, `neon-racer`, `neon-moto`) — **Score: 3.5 / 10**
- **`games/active/cyber-drifter-2099/index.html:239-300`:**
  - `engineOsc` (`L240-248`) is a **single raw unfiltered `sawtooth` at 65Hz** connected straight to `engineGain -> masterGain` (`filt: 0`)! It sounds like an angry electric razor!
  - `playDriftSqueal()` (`L297-300`) literally plays stuttering `sawtooth` blips (`380 + random*80`, `80ms`, `Math.random() > 0.3`)—zero white-noise tire friction!
- **`games/active/neon-drift-3d/index.html:480-546`:** Better than `cyber-drifter-2099` (uses `engineFilter` lowpass `L483` + 5-gear RPM mapping `L521-535`), **but** its `tireScreechOsc` (`L496-508`) is still a single `sawtooth` (`820Hz`) through one bandpass filter instead of filtered noise + harmonic howl, and its `OUTRUN_BASS` BGM (`L601-620`) uses **unfiltered `sawtooth` and `square`** waves (`L609, L617`) with a `sine` kick and a `triangle` snare (`L614`)—no noise snare!
- **`games/active/drive-protocol/index.html:286-298`:** Single `sawtooth` through static `320Hz` lowpass (`L288-296`)—no suspension creak, no gravel/dirt crunch noise (`bandpass` noise proportional to wheel slip), no coin metallic clink.
- **`games/active/neon-racer/index.html:380-419`:** Actually uses a `loop = true` noise buffer + `2200Hz` bandpass for tire screech (`L398-419`), proving noise-based foley *can* be done—yet 45 other games never bother!

### 4. Action, Runners & Combat (`cyber-runner`, `neon-knight`, `glitch-dungeon`, `stickman-rope`, `pixel-gridiron`, `cosmic-swarm`, `quantum-pinball`) — **Score: 3.1 / 10**
- **`games/active/quantum-pinball/index.html:158-249`:** Calls `NexoraSDK.audio.playCoin()` + `playCombo()` AND fires an extra inline `square` wave (`600->1200Hz`, `L220`) on every bumper hit—triple-stacking cheap 8-bit beeps instead of a snappy electromagnetic solenoid clack + bell chime!
- **`games/active/glitch-dungeon/index.html:379-435`:** `sfxJump` is raw `square` (`420->750Hz`, `L380`), `sfxDeath` is `sawtooth + square` (`L392-393`), `sfxFootstep` is a `sine` blip (`160Hz`, `L388`) instead of muffled stone boot-thud noise!
- **`games/active/neon-grid-runner/index.html:366-399`:** BGM (`stepSynthwaveBGM`, `L366-379`) is a 4-line loop playing **unfiltered `sawtooth` bass** (`L371`) and a **`sine` blip at `280Hz` pretending to be a snare** (`L375`)!
- **`games/active/pixel-gridiron/index.html:572-678`:** Has a good dual-oscillator referee whistle (`2450Hz + 2520Hz`, `L574-580`) and lowpass noise tackle (`L593-615`), **but** zero crowd roar swell on touchdowns/big plays and dry `triangle` arpeggio fanfare (`L661-678`).
- **`games/active/neon-pulse/index.html:349-518` & `games/active/rhythm-tap/index.html:446-620`:** The two best musical engines in the catalog (real 4-on-the-floor kick, highpass noise snare, 6.5kHz highpass hi-hat, lowpass-filtered sawtooth bass), yet `rhythm-tap` still leaves its lead synth on a **raw unfiltered `square` wave** (`L585`), and both lack stereo width, reverb/delay ambience, or multi-section song arrangement (verse/chorus/drop).

---

## Summary Scorecard of Audio Architecture (All 50 Games)
| Metric | Count / Value | Source Evidence |
| :--- | :--- | :--- |
| Games loading `games/shared/nexora-audio.js` | **0 / 50 (0%)** | `forensic_scan.json` |
| Games invoking `NexoraSDK.audio` | **14 / 50 (28%)** | `deep_audit.json` |
| Games rolling custom inline `createOscillator` | **50 / 50 (100%)** | `forensic_scan.json` |
| Custom-osc games with **ZERO** `BiquadFilter` shaping | **32 / 50 (64%)** | `forensic_scan.json` |
| Games using raw `square` waves for SFX | **10 / 50 (20%)** | `forensic_scan.json` |
| Games with procedural BGM / musical pulse | **9 / 50 (18%)** | `deep_audit.json` |
| Games with tactile physical foley (wood/glass/liquid/cloth) | **< 4 / 50 (< 8%)** | Direct source audit |

## Phase 2 Overhaul Mandates
1. **Upgrade `games/shared/nexora-audio.js` from 8-Bit Toy to Foley & Synth Workstation:**
   - Replace `playJump()` square sweep with filtered triangle/sine + subtle noise whoosh; add `lowpass` filter envelopes to `playLaser()` and `playDeath()`.
   - Add dedicated **Acoustic Foley Primitives**: `playWoodClack(weight)`, `playGlassClink(pitch)`, `playWaterPour(fillRatio)`, `playPlasticClick()`, `playFootstep(surface)`, `playSolenoidClack()`, `playCrowdCheer()`, and noise-based `playTireScreech(slip)`.
   - Upgrade BGM sequencer with **32/64-step chord progressions**, lowpass-filtered basslines, `6.5kHz` highpass-filtered hi-hats, and subtle stereo delay/ambience.
2. **Eliminate Raw Unfiltered `square`/`sawtooth` SFX Across the 32 Unfiltered Games:** Route through `NexoraAudio` or add lowpass/bandpass + noise-transient layers to `neon-chess`, `water-sort`, `word-block`, `grid-connect-4`, `cyber-drifter-2099`, `drive-protocol`, `quantum-pinball`, `glitch-dungeon`, and `cyber-runner`.
3. **Add Subtle Dynamic Soundscapes to the 41 Silent Games:** Gentle ambient pads/chimes for puzzle/board games, and rhythmic low-CPU synth grooves for action/runner titles (all respecting `NEXORA_SDK_MUTE_TOGGLE`).


---

## Wave A Remediation & Verification Log (Audio Foley Cohort: 5 Games)

- **Owner**: `@game-critic-d` (`quantum-flapper`, `water-sort`, `laser-path`, `word-block`, `tower-defense-neon`).
- **Acoustic Foley Upgrades**:
  - **`quantum-flapper`**: Added pre-baked noise buffer + bandpass air-whoosh wingbeat (`playWingFlap`), filtered impact crash (`playCrashFoley`), and gentle pentatonic marimba/harp BGM replacing raw `sawtooth` electro pulses.
  - **`water-sort`**: Upgraded `'select'` to dual-partial borosilicate glass clinks (`1880Hz` + `4260Hz`), `'pour'` to swept bandpass water stream noise (`480 -> 1150Hz`) + droplet glugs (`getPourNoiseBuffer`), and `'tube_complete'` to a cork pop + crystal chord.
  - **`laser-path`**: Added bandpass brass detent click (`getOpticsNoiseBuffer`) on `'snap'` and lowpass shutter hum on `'laser'`.
  - **`word-block`**: Upgraded `'drag'` to damped bandpass wooden tile clacks ascending a pentatonic scale (`getWoodNoiseBuffer`), and replaced the harsh `sawtooth` `'invalid'` buzzer with a soft wooden double-thud.
  - **`tower-defense-neon`**: Added `getTdNoiseBuffer` + `BiquadFilter` foley for bowstring wood snaps (`arrow`), twin-chime ice (`frost`), filtered black-powder cannon thumps/blasts (`mortar_launch`/`explosion`), coil spark crackle (`tesla`), and brass war-horn fifth (`boss_siren`).
- **Audio Teardown Verified**: `test-games-qa.js` (`601/601`) and `test-adversarial-challenger.js` (`102/102`) confirm clean `NEXORA_DESTROY_GAME` `AudioContext.close()` and mute sync across all 50 catalog titles.

---

## Wave D Forensic Audio Critique (Space & Arena Shooters Cohort)

Direct inspection of `cosmic-swarm`, `galaxy-dash`, `grid-shooter`, and `grid-overload` identifies specific oscillator/filter defects causing harsh chiptune chirps and silent gameplay:

1. **`games/active/cosmic-swarm/index.html:211-315` (`playSound`)**:
   - `shoot` (`L267`: raw `sawtooth` `880 -> 160Hz`), `laser_rail` (`L276`: raw `square` `1400 -> 300Hz`), `hit` (`L285`: raw `triangle`), and `boss` (`L313`: raw `sawtooth` `90 -> 30Hz`) connect `osc -> gain -> dest` with **zero `BiquadFilterNode`** shaping (`NexoraSDK.audio` fallback path also routes through unfiltered inline oscillators, and gameplay has zero ambient space synth pulse).
   - **Fix**: Route every inline oscillator in `playSound()` through a dynamic `BiquadFilterNode` lowpass/bandpass envelope (`cutoff` sweeping down with pitch), swap harsh `square` rail burst for filtered twin-detuned `triangle`/`sawtooth` transient + noise air hiss, and add a subtle low-CPU space arpeggiator/pad pulse synchronized to mute & teardown.

2. **`games/active/galaxy-dash/index.html:325-350` (`playTone`, `playLaser`)**:
   - `playTone()` (`L325-346`) connects `osc -> gain -> masterGain` directly with **zero `BiquadFilterNode`**, and `playLaser()` (`L349`) sends an unfiltered `sawtooth` (`880 -> 220Hz`) straight into `masterGain`.
   - **Fix**: Add `BiquadFilterNode` lowpass shaping inside `playTone()`, soften `playLaser()` with filtered plasma transient, add warm filtered thruster/warp corridor whoosh (`bandpass` noise), and enrich the synth groove with filtered bass/arp voicings.

3. **`games/active/grid-shooter/index.html:252-312, 1133` (`playSnd`)**:
   - Only the `'noise'` explosion branch (`L272`) creates a `BiquadFilterNode`; all oscillator calls (`L288-305`, plus raw `'square'` `900Hz` on weapon equip `L1133`) bypass filtering entirely, and gameplay has zero pulsing bassline.
   - **Fix**: Route all `playSnd()` oscillators through a swept `BiquadFilterNode` lowpass stage, eliminate the raw `square` pickup beep in favor of a filtered dual-partial chord, add Nova Shockwave filtered boom, and add a crisp lowpass synth bass sequencer tied cleanly to `isRunning`/`isGameOver`/mute/`NEXORA_DESTROY_GAME`.

4. **`games/active/grid-overload/index.html:390-430` (`playTone`, `SoundSys`)**:
   - `playTone()` already includes a `BiquadFilterNode`, **but** gameplay plays without any melodic combat pulse or shrine/mini-boss harmonic stinger.
   - **Fix**: Add a subtle melodic filtered reef-combat synth pulse + crystalline Shrine chime & deep Mini-Boss warhorn stinger, honoring `isMuted`, `isPaused`, and clean `AudioContext.close()`.

### Wave D Remediation & Verification Log (Space & Arena Shooters)

- **`cosmic-swarm`**: Routed all `playSound()` oscillators through a swept `BiquadFilterNode` lowpass/bandpass envelope (replacing raw square/sawtooth waves) and added `stepCosmicSpacePulse(dt)` filtered space synth pulse inside `update(dt)`.
- **`galaxy-dash`**: Added `BiquadFilterNode` lowpass shaping inside `playTone()`, softened `playLaser()` and `playExplosion()` (no raw square buzz), added `playGraze()` & `playWarpCorridor()` cues, and enriched `startBGM()` with filtered sub-bass & shimmer arpeggio.
- **`grid-shooter`**: Routed all `playSnd()` oscillators through a swept `BiquadFilterNode` lowpass stage, replaced raw `square` powerup beep (`L1163`) with a filtered chord, added Nova Pulse audio burst, and added `stepGridBass(dt)` synth bassline.
- **`grid-overload`**: Added `updateCombatPulse(dt)` filtered melodic reef bass/pulse, `SoundSys.shrine()`, and `SoundSys.bossHorn()`, and fixed the `isPaused` ReferenceError in `initAudio()`.
- **Verification**: `test-codebase.js` (**1117/1117**), `test-domain07-hidpi.js` (**12/12**), `test-game-feel.js --strict` (**375/375**, **50/50 S-Tier**), `test-games-qa.js` (**601/601**), and `test-adversarial-challenger.js` (**102/102**) all exited `0`.


---

## Wave E Forensic Critique (`nexora-audio.js`, `audioSynth.js`, and Wave D PNG `11` Overlap)

> **Inspected Surfaces**: `games/shared/nexora-audio.js` (lines `1–983`), `portal/utils/audioSynth.js` (lines `1–513`), `portal/components/NextGameDrawer.js`, `portal/styles/main.css` (`#nexora-next-game-drawer`, `.toast-container`), and `visual-audit-results/11-gameplayer-leaderboard-and-tips.png`.

### Exact Defects Confirmed Before Edits
1. **`games/shared/nexora-audio.js` Unfiltered Raw Waveforms & Missing Foley Library**:
   - `playLaser()` (`L441-447`): Fires raw unfiltered `'sawtooth'` directly into `this.sfxGain` with a step onset `gain.gain.setValueAtTime(0.32, now)` (no `0.0001 -> peak` attack ramp, no `BiquadFilter` lowpass sweep).
   - `playJump()` (`L653-659`): Fires raw unfiltered `'square'` (`150 -> 600Hz`) with a hard `0.22` step onset (harsh 1979 piezo jump chirp, no filtered envelope or air whoosh).
   - `playDeath()` (`L735-741`): Fires 5 raw unfiltered `'sawtooth'` notes with hard `0.25` step onsets and zero lowpass shaping.
   - BGM Sequencer (`L833-955`): Loops only 16 steps (1 bar) across all 4 styles with raw unfiltered `'square'`/`'sawtooth'` bass (`L897`), raw `'square'` chiptune lead (`L919`), and raw pink noise hi-hats (`L935-954`) lacking `6.5kHz` highpass filtering. Missing reusable foley primitives (`playWoodClack`, `playGlassClink`, `playSolenoidClack`).
2. **`portal/utils/audioSynth.js` Dry Sine Clicks (`L433-507`)**:
   - `playConsoleBeep('click')` (`L433-449`), `'modal'` (`L450-483`), and `'level-up'` (`L484-507`) emit dry naked sine/triangle oscillators without filtered micro-click transients or `BiquadFilter` harmonic shimmer.
3. **Drawer / Toast Collision in `visual-audit-results/11-gameplayer-leaderboard-and-tips.png`**:
   - At `1280x720`, `.next-game-drawer-dock` (`max-width: 840px` centered across `x = 220..1060`, `bottom: 0..104px`) physically collides with bottom-right `.toast-container` (`bottom: 20px`, `right: 24px`), overlapping `Keep Playing` under `🏆 New High Score: 309!` and `🎯 Quest Complete: Record Breaker!`.

### Wave E Remediation Plan
- **`games/shared/nexora-audio.js`**: Route `playJump()`, `playLaser()`, `playDeath()`, and BGM bass/lead through smooth attack ramps (`0.0001 -> peak`) and dynamic `BiquadFilterNode` lowpass sweeps; add `6.5kHz` highpass filtering to BGM hi-hats; expand BGM patterns into **32-step (2-bar)** progressions; add `playWoodClack(weight)`, `playGlassClink(pitch)`, and `playSolenoidClack()` primitives while preserving 100% existing methods, `DynamicsCompressorNode`, voice-stealing limits, mute sync, and clean `destroy()` teardown.
- **`portal/utils/audioSynth.js`**: Upgrade `playConsoleBeep()` `'click'`, `'modal'`, and `'level-up'` with `BiquadFilter`-shaped tactile micro-transients & harmonic shimmer while keeping `synthDrone` strictly OFF by default and `onended` + timeout node disconnect intact.
- **`portal/components/NextGameDrawer.js` & `portal/styles/main.css`**: Toggle `body.has-next-drawer` cleanly across `show()` / `dismiss()` / `destroy()`, lift `.toast-container` (`bottom: calc(116px + var(--sab))` when `has-next-drawer` or `:has(#nexora-next-game-drawer.slide-in)` is active), and refine mobile `<= 520px` search input sizing.

### Wave E Remediation & Verification Log (`nexora-audio.js`, `audioSynth.js`, `NextGameDrawer.js`, `main.css`)

- **Owner**: `@portal-hydration` (exclusive Wave E ownership per `#189`, `#190`).
- **Changes Applied**:
  1. **`games/shared/nexora-audio.js`**:
     - Added `_connectShaped()` `BiquadFilterNode` helper (graceful fallback on filter-less mocks, all created nodes tracked in `_bindVoiceCleanup`).
     - Eliminated raw step-onset `'square'`/`'sawtooth'` waves in `playLaser()`, `playJump()` (shaped `'triangle'` sweep + `bandpass` air-whoosh), and `playDeath()` (lowpass sweep `1450 -> 280Hz` + smooth `0.0001 -> peak` ramps).
     - Added acoustic foley primitives `playWoodClack(weight)`, `playGlassClink(pitch)`, and `playSolenoidClack()`.
     - Expanded all 4 BGM styles (`cyber-pulse`, `outrun`, `chiptune`, `lofi`) to **32-step** progressions, routed bass & lead through lowpass `BiquadFilterNode` shaping, and routed percussion hi-hats through **`6500Hz` highpass** filtering. Preserved mute sync, polyphony capping, and `destroy()` teardown.
  2. **`portal/utils/audioSynth.js`**:
     - Upgraded `playConsoleBeep()` `'click'`, `'modal'`, and `'level-up'` cues with `BiquadFilter` bandpass/lowpass transients and octave shimmer while keeping `synthDrone` strictly OFF by default, decoupled from `nexora_game_muted`, and `onended`-cleaned.
  3. **`portal/components/NextGameDrawer.js` & `portal/styles/main.css`**:
     - Added `body.has-next-drawer` class synchronization across `show()` / `dismiss()` / `destroy()`, set `.next-game-drawer-inner { max-width: 780px; }`, and lifted `.toast-container` above `#nexora-next-game-drawer` (`bottom: calc(116px + var(--sab))` desktop, `calc(168px + var(--sab))` <= `640px`) when active so toasts and the drawer never overlap.
- **Verification (post-final-edit)**:
  - `node --check games/shared/nexora-audio.js`, `portal/utils/audioSynth.js`, `portal/components/NextGameDrawer.js`: **PASSED**
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED**
  - `node tests/test-domain34-audio-dsp.js`: **8 / 8 PASSED**
  - `node tests/test-domain37-endurance-router.js`: **5 / 5 PASSED**
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED**
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED (50 / 50 S-Tier)**
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED**
  - Live Chromium Playwright (`verify_wavee_drawer_audio.mjs`, `127.0.0.1:0`, `1280x720`, `we_drawer_toast_desk.png` inspected via `read_file`): `errs: []`, `overlap: false` (`drawerRect.top: 613`, `toastRect.bottom: 604`), `audioCheck: { hasFoley: true, destroyed: true }`.
