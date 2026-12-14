# Procedural Audio DSP, Harmonics, Headroom & Mute Latency Audit (Round 4 / Wave 34)

> **Domain**: DOMAIN 34 — PROCEDURAL AUDIO DSP, HARMONICS, HEADROOM, GC LIFECYCLE & MUTE LATENCY  
> **Target Subsystems**: `portal/utils/audioSynth.js`, `portal/components/Header.js`, `portal/pages/GamePlayer.js`, `portal/pages/Legal.js`, `games/shared/nexora-sdk.js` (`NativeAudioEngine` & `NexoraSDKClient`), `games/shared/nexora-audio.js`, and `games/active/*/index.html` (All 50 Active Titles)  
> **Date**: November 2026  
> **Operating Mandate**: Stage A Forensic Critique Only (Zero Code Edits), Exact Line-Level Evidence, `GEMINI.md` Rule 6 & Rule 9 Compliance

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Summary

NexoraPlay delivers 100% procedural Web Audio API soundscapes with zero external audio asset dependencies (`GEMINI.md` Rule 9) and enforces strict decoupling between portal ambient audio (`nexora_ambient_on`) and game mute state (`nexora_game_muted`) (`GEMINI.md` Rule 6). While Round 2 (`CRITIQUE_20`) eliminated global mute leakage in `NexoraSDK.audio` and `NexoraAudioEngine`, a deep forensic DSP audit of `portal/utils/audioSynth.js`, `games/shared/nexora-sdk.js`, and all 50 active `games/active/*/index.html` titles exposes critical audio signal-chain, headroom, voice-lifecycle, and mute-latency defects:

1. **The Dynamics Compressor & Headroom Desert (`49 / 50` Inline Game Synths + Portal SFX)**: Only **1 out of 50** active games (`games/active/cyber-runner/index.html:345-350`) inserts a `DynamicsCompressorNode` ahead of `ctx.destination`. The remaining **49 / 50** inline game synthesizers and `portal/utils/audioSynth.js` (`lines 114, 315, 331, 347, 369`) sum concurrent oscillators, explosion noise bursts, and level-up chords directly into `ctx.destination` (or an uncompressed `masterGain`), producing `> 0 dBFS` digital clipping during combo streaks and boss explosions. Furthermore, `NativeAudioEngine` in `games/shared/nexora-sdk.js:262-290,556-598` lacks the 8-voice polyphony cap (`MAX_CONCURRENT_VOICES`) that exists in `games/shared/nexora-audio.js:52-53,575-584`.
2. **DC Offset / Transient Click & Pop Defects (`32 / 50` Games + `NativeAudioEngine` + `audioSynth.js`)**:
   - **Hard Non-Zero Onsets**: `32 / 50` active games and `8` of `9` SFX/BGM methods in `NativeAudioEngine` (`nexora-sdk.js:619, 662, 672, 726, 760, 800, 839, 921, 959, 1078, 1099, 1120`) plus `playConsoleBeep('click' | 'modal')` (`audioSynth.js:310, 326, 342`) jump straight from silence to `0.015–0.85` gain at `now` with zero attack ramp (`0.0001 -> peak`), injecting an audible transient click on sawtooth/square/sine wave starts.
   - **Abrupt Zeroing & Unramped Stops**: `synthDrone.stop()` (`audioSynth.js:223-227`) halts `osc1`, `osc2`, and `lfo` mid-cycle while `gainNode` is still at `0.025`, and `5` active games (`cyber-drift:1083`, `cyber-drifter-2099:756`, `drive-protocol:270,284,309,599,836`, `neon-racer:351-352,395,1063-1064`, `shatter-crush:511`) assign `gain.value = 0` or `setValueAtTime(0, ...)` without exponential/target decay ramps.
3. **AudioNode Disconnection Leaks & Dual-`AudioContext` WebKit Exhaustion (`44 / 50` Games + `6` Dual-Context Titles)**:
   - `44 / 50` inline game synths never bind `onended` / `ended` disconnect cleanup on ephemeral `OscillatorNode` / `AudioBufferSourceNode` / `GainNode` / `BiquadFilterNode` graphs.
   - In `portal/utils/audioSynth.js:83,97,223-227`, `synthDrone.start()` drops references to `filter` and `lfoGain` without disconnecting them in `stop()`, and `drawVisualizer()` (`lines 191,194`) allocates a new `.bind(this)` closure on every animation frame.
   - `6` active titles (`cosmic-swarm`, `neon-drift-3d`, `neon-snake`, `quantum-pinball`, `shatter-crush`, `void-ping`) load `NexoraSDK.audio` / `nexora-audio.js` **and** instantiate a second inline `new AudioContext()`, doubling hardware contexts per iframe toward WebKit/Safari's 4–6 `AudioContext` ceiling.
4. **Mute Latency, Un-Guarded `resume()` Un-Muting & Stale `nexora_ambient_on` State**:
   - `29 / 50` games contain `34` unguarded `audioCtx.resume()` calls inside `initAudio()` / `getAudioContext()` that fire on user input even when muted—re-activating a context that `NexoraSDK.setMute(true)` suspended after 30ms (`nexora-sdk.js:4427-4430`).
   - `void-ping:460-468` and `shatter-crush:427-435` fail to listen for `NEXORA_SDK_MUTE_TOGGLE` and probe `typeof NexoraSDK.audio.isMuted === 'function'` (always `false` since `isMuted` is a boolean property).
   - `Header.js:18,148-165` reads `localStorage.getItem('nexora_ambient_on')` instead of live `synthDrone.isPlaying`, causing a stale-session double-click deadzone when `nexora_ambient_on === 'true'` persists across reloads.

### 1.2 Assessment Scorecard

| Assessment Dimension | Score (/10) | Status | Forensic Summary |
| :--- | :---: | :---: | :--- |
| **DSP Headroom & Dynamics Compression** | **3.4 / 10** | **CRITICAL** | `49/50` inline game synths and `audioSynth.js` lack `DynamicsCompressorNode`; `NativeAudioEngine` lacks polyphony voice stealing. |
| **Clickless C1 Envelopes & DC Safety** | **4.1 / 10** | **FAILING** | `32/50` games & `NativeAudioEngine` SFX jump to non-zero gain without attack ramps; `synthDrone.stop()` & `5` games truncate mid-cycle. |
| **AudioNode & Context Hygiene (GC/WebKit)** | **4.5 / 10** | **FAILING** | `44/50` games omit `onended` disconnect; `6` titles allocate 2 `AudioContext`s; `audioSynth.js` leaks `filter`/`lfoGain` & binds RAF closures. |
| **Mute Latency & Rule 6 Decoupling** | **6.3 / 10** | **PARTIAL** | `nexora_game_muted` vs `nexora_ambient_on` properly separated, but `29` games have unguarded `resume()`, `2` ignore `NEXORA_SDK_MUTE_TOGGLE`, `Header.js` desyncs stale `nexora_ambient_on`. |
| **OVERALL DOMAIN 34 COMPOSITE** | **4.58 / 10** | **REMEDIATION REQUIRED** | Requires master compressor bus, clickless onset/release envelopes, universal `onended` cleanup, single-context consolidation, and mute-guarded `resume()`. |

---

## 2. DSP Signal-Chain & Mute Control Topology

```mermaid
flowchart LR
    subgraph Portal["Portal Host Audio (Single Shared Context)"]
        SD["synthDrone (Osc1 + Osc2 + LFO)"] -->|"Missing disconnect on filter/lfoGain; stop() truncates at 0.025"| PD["ctx.destination (NO Compressor!)"]
        CB["playConsoleBeep (Instant 0 -> 0.02 onset)"] -->|"NO DynamicsCompressorNode"| PD
        HDR["Header.js SYNTH btn"] -->|"Reads stale localStorage nexora_ambient_on"| SD
    end

    subgraph SDK["NexoraSDK NativeAudioEngine"]
        SFX["SFX / BGM Voices (Non-zero onset on 8/9 methods; No voice cap)"] --> MG["masterGain (20ms ramp -> 30ms suspend)"]
        MG --> COMP["DynamicsCompressor (-12dB, 4:1)"] --> SDEST["ctx.destination"]
        ULK["_bindUnlock 1-sample buf"] -->|"No onended disconnect"| SDEST
    end

    subgraph Games["50 Active Inline Synths"]
        OSC["Oscillator / BufferSource (44/50 no onended; 32/50 hard onset; 5/50 gain=0)"] -->|"49/50 NO DynamicsCompressor"| GDEST["ctx.destination"]
        RES["29 Games: getAudioContext() -> audioCtx.resume()"] -->|"Overrides SDK 30ms suspend when muted!"| GDEST
        DUAL["6 Games: Inline AudioContext + NexoraSDK.audio"] -->|"2 Contexts / Iframe (WebKit 4-6 cap risk)"| GDEST
    end
```

---

## 3. Forensic Defect Inventory (`DEF-34-01` – `DEF-34-14`)

### 3.1 Portal Host Synthesizer (`portal/utils/audioSynth.js`, `Header.js`, `Legal.js`)

| Defect ID | File & Line Numbers | Forensic Defect & Audible / Memory Impact |
| :--- | :--- | :--- |
| **DEF-34-01** | `portal/utils/audioSynth.js:217-232` | **Unramped `synthDrone.stop()` Pop & Shared-Context Suspend**: `stop()` calls `osc1.stop()`, `osc2.stop()`, `lfo.stop()` immediately while `gainNode` sits at `0.025`, truncating active sawtooth/triangle cycles and causing a DC-step speaker pop. It also suspends the shared `_nexoraUIAudioCtx` even if `playConsoleBeep` voices (`level-up` 500ms tail) are actively playing. |
| **DEF-34-02** | `portal/utils/audioSynth.js:83,97,191,194,223-227` | **AudioNode & RAF Closure Leaks in `synthDrone`**: Local `filter` (`line 83`) and `lfoGain` (`line 97`) are never stored on `this` and are never disconnected in `stop()`. Meanwhile `drawVisualizer()` (`lines 191, 194`) calls `this.drawVisualizer.bind(this)` on every RAF frame, allocating 60–120 closures/sec while active. |
| **DEF-34-03** | `portal/utils/audioSynth.js:114,304-375` | **Missing Master Compressor & Hard Onsets in `playConsoleBeep`**: `synthDrone` (`line 114`) and `playConsoleBeep` (`lines 315, 331, 347, 369`) route directly to `ctx.destination` with zero `DynamicsCompressorNode`. Moreover, `click` (`line 310`: `0.015`) and `modal` (`lines 326, 342`: `0.02`, `0.015`) start at non-zero gain at `now` with no 2–4ms attack ramp, causing subtle UI onset ticks. |
| **DEF-34-04** | `portal/components/Header.js:18,148-165` & `portal/pages/Legal.js:122` | **Stale `nexora_ambient_on` Click Deadzone & Legacy Key Doc**: `Header.js:18` renders `SYNTH OFF` from `synthDrone.isPlaying` (`false` on reload per Rule 6), but `Header.js:150` branches on `localStorage.getItem('nexora_ambient_on') === 'true'`. When persisted from a prior session, the first click invokes `synthDrone.stop()` (which no-ops at `audioSynth.js:218`) instead of `start()`, forcing two clicks to activate ambient synth. Also `Header.js:154-156` flips the button to `ON` before `async start()` resolves, and `Legal.js:122` documents stale `nexora_sound_muted` instead of `nexora_game_muted`. |

### 3.2 Shared SDK Audio Engines (`games/shared/nexora-sdk.js`, `games/shared/nexora-audio.js`)

| Defect ID | File & Line Numbers | Forensic Defect & Audible / Memory Impact |
| :--- | :--- | :--- |
| **DEF-34-05** | `games/shared/nexora-sdk.js:619,662,672,726,760,800,839,921,959,1078,1099,1120` | **Hard Non-Zero Gain Onsets Across `NativeAudioEngine` SFX & BGM**: Unlike `playTone()` (`lines 880-883`), `playLaser`, `playExplosion`, `playHit`, `playCoin`, `playCombo`, `playJump`, `playDeath`, `playChime`, and `_scheduleStep` (bass/lead/hihat) all call `gain.setValueAtTime(0.08..0.85, now)` immediately without a `0.0001 -> peak` attack ramp, creating high-frequency onset clicks on sawtooth/square/sine transients. |
| **DEF-34-06** | `games/shared/nexora-sdk.js:262-290,556-598` | **Missing Polyphony Voice Stealing & Timer Churn in `NativeAudioEngine`**: `NativeAudioEngine` omits `this._activeVoices` / `MAX_CONCURRENT_VOICES = 8` present in `nexora-audio.js:52-53,575-584`, permitting unbounded concurrent voices under rapid bullet/collision bursts. Additionally, `_bindVoiceCleanup` (`line 592`) overwrites caller `osc.onended` (`lines 627, 706, 734, etc.`) and leaves fallback `setTimeout` timers uncancelled after `onended` fires. |
| **DEF-34-07** | `games/shared/nexora-sdk.js:318-328,353-362` | **Unlock Silent Buffer Leak & Dead Constructor Check**: `_bindUnlock()` connects a 1-sample `BufferSource` directly to `ctx.destination` (`line 324`) without `onended` disconnection, and `lines 354-362` inspect `this.ctx` when `this.ctx` is guaranteed `null` in the constructor. |
| **DEF-34-08** | `games/shared/nexora-sdk.js:491,498-503,4421-4435` & `games/shared/nexora-audio.js:300,308-312` | **30ms Mute-Suspend Window & `linearRampToValueAtTime(0)`**: `setMute(true)` schedules `ctx.suspend()` after a `30ms` `setTimeout` while `masterGain` ramps down over `20ms` (`0.02s`). However, `NexoraSDKClient.setMute` (`lines 4427-4430`) suspends external inline game `audioContexts` after 30ms **without** ramping any inline `masterGain`, causing an abrupt hardware cut on active game oscillators—and in `MockAudioContext` (`line 4425`) or rapid toggle bursts, latency/race desyncs occur. |

### 3.3 Catalog-Wide Inline Game WebAudio (`games/active/*/index.html`, 50 Games)

| Defect ID | Affected Games & Line Evidence | Forensic Defect & Audible / Memory Impact |
| :--- | :--- | :--- |
| **DEF-34-09** | **49 / 50 Active Games** (all except `cyber-runner:345-350`) | **Missing `DynamicsCompressorNode` Master Headroom Limiter**: 49 games sum overlapping explosions, lasers, and arpeggios straight into `ctx.destination` (or an un-limited `masterGain`), producing digital waveform clipping (`> 0 dBFS`) and harsh distortion on dense wave clears. |
| **DEF-34-10** | **5 / 50 Explicit Abrupt Zero + 32 / 50 Hard Non-Zero Onsets**: `cyber-drift:1083`, `cyber-drifter-2099:250,756`, `drive-protocol:270,284,289,309,599,836`, `neon-racer:351-352,371,395,1063-1064`, `shatter-crush:479-542` | **DC Offset Pops, Unramped Mute Cuts & Clicks**: `cyber-drift:1083` (`windGainNode.gain.setValueAtTime(0, ...)`), `cyber-drifter-2099:756` (`engineGain.gain.setValueAtTime(0, ...)` + immediate `suspend()` at `line 250`), `drive-protocol:284` (`masterGain.gain.value = m ? 0 : 1` + per-crash buffer alloc at `line 305` with no `stop()`/`onended`), `neon-racer:351-352,1063-1064` (`setValueAtTime(0, ...)`), and `shatter-crush:479,486,498,525,537` (noise without `stop()`, hard `0.7` onset). Across the catalog, **32 / 50** games jump to `>= 0.1` gain at `now` with zero onset ramp. |
| **DEF-34-11** | **44 / 50 Active Games** (all except `cyber-rogue`, `cyber-runner`, `glitch-dungeon`, `glitch-typing`, `grid-overload`, `shadow-tag`) | **Missing `onended` AudioNode Disconnection**: Ephemeral `OscillatorNode`, `AudioBufferSourceNode`, `GainNode`, and `BiquadFilterNode` instances are never disconnected via `onended`, retaining native WebAudio graph references until GC sweeps stopped nodes. |
| **DEF-34-12** | **6 Dual-Context Games** (`cosmic-swarm:162`, `neon-drift-3d:456`, `neon-snake:170`, `quantum-pinball:96`, `shatter-crush:415`, `void-ping:448`) + **20 Missing `registerAudioContext`** | **Dual `AudioContext` Instantiation & WebKit Context Cap Risk**: 6 games reference `NexoraSDK.audio` / `nexora-audio.js` while also constructing a separate inline `new AudioContext()` (2 contexts per iframe). Additionally, 20 games omit explicit `NexoraSDK.registerAudioContext(ctx)`, relying solely on `ProxiedAudioContext` (`nexora-sdk.js:3264`). |
| **DEF-34-13** | **29 / 50 Active Games** (`34` call sites, e.g. `void-ping:454-455`, `shatter-crush:421`, `cyber-city-builder:347`, `cyber-drift:299`, `dual-circuit:305`, `glitch-dungeon:335`, `cosmic-swarm:163,186`) | **Unguarded `audioCtx.resume()` Bypasses Portal Mute**: Calling `audioCtx.resume()` inside `getAudioContext()` / `initAudio()` without checking `!isMuted && !(window.NexoraSDK && NexoraSDK.isMuted)` immediately re-opens an `AudioContext` that `NexoraSDK.setMute(true)` suspended—causing muted games to leak sound on subsequent interactions. |
| **DEF-34-14** | `games/active/void-ping/index.html:460-472` & `games/active/shatter-crush/index.html:427-439` | **Broken Mute Sync (`NEXORA_SDK_MUTE_TOGGLE` Ignored + `isMuted()` Type Bug)**: Both games only listen for `e.data.type === 'NEXORA_SET_MUTE'` (while `GamePlayer.js:2193` emits `NEXORA_SDK_MUTE_TOGGLE` with `payload.isMuted`), and both check `typeof NexoraSDK.audio.isMuted === 'function'` (always `false` since `isMuted` is a boolean), leaving local `isMuted` permanently `false`. |

---

## 4. Remediation Blueprint (For Stage B Approval)

1. **Portal Host DSP Hardening (`portal/utils/audioSynth.js`, `Header.js`, `Legal.js`)**:
   - Wire a singleton master `DynamicsCompressorNode` (`threshold: -12, knee: 8, ratio: 4, attack: 0.005, release: 0.05`) on `getPortalHostAudioContext()` ahead of `ctx.destination` so `synthDrone` and `playConsoleBeep` share soft-clipped headroom.
   - Store `this.filter` and `this.lfoGain` on `synthDrone`, ramp `gainNode` to `0.0001` then `0` over `25ms` before stopping oscillators and disconnecting all nodes (`osc1`, `osc2`, `lfo`, `lfoGain`, `filter`, `analyser`, `gainNode`), and stop calling `this.audioCtx.suspend()` inside `synthDrone.stop()` so `playConsoleBeep` tails aren't cut. Pre-bind `this._boundDrawVisualizer` once.
   - Add a `3ms` C1 onset ramp (`0.0001 -> peak`) to `playConsoleBeep('click' | 'modal')`.
   - Fix `Header.js:148-165` to check `window.synthDrone?.isPlaying` instead of stale `localStorage.getItem('nexora_ambient_on')`, sync button UI after `start()` resolves, and update `Legal.js:122` (`nexora_game_muted`).
2. **`NativeAudioEngine` & `NexoraSDKClient` Hardening (`games/shared/nexora-sdk.js`, `games/shared/nexora-audio.js`)**:
   - Port `_activeVoices` + `MAX_CONCURRENT_VOICES = 8` voice stealing to `NativeAudioEngine`, clear fallback `setTimeout`s inside `cleanup()` (`_bindVoiceCleanup`), and avoid overwriting caller `onended`.
   - Add `2–4ms` C1 attack ramps (`0.0001 -> peak`) to all `NativeAudioEngine` SFX/BGM methods (`playLaser`, `playExplosion`, `playHit`, `playCoin`, `playCombo`, `playJump`, `playDeath`, `playChime`, `_scheduleStep`) and disconnect `_bindUnlock()`'s 1-sample prime `BufferSource` via `onended`.
   - In `NexoraSDKClient.registerAudioContext` / `setMute(true)`, suspend immediately if `MockAudioContext`, else cancel/ramp cleanly and guard `ProxiedAudioContext` `resume()` against `self.isMuted`.
3. **Catalog-Wide Inline Game WebAudio Standardization (`games/active/*/index.html`)**:
   - **Single-Context Consolidation & Registration**: Route `cosmic-swarm`, `neon-drift-3d`, `neon-snake`, `quantum-pinball`, `shatter-crush`, `void-ping` to share `NexoraSDK.audio.ensureContext()` (eliminating dual `AudioContext`s) and ensure `100%` of inline synths call `NexoraSDK.registerAudioContext(ctx)`.
   - **Master `DynamicsCompressorNode` + Clickless Envelopes + `onended` Disconnect**: Insert `createDynamicsCompressor()` before `destination` across the `49` missing games, replace abrupt `gain.value = 0` / `setValueAtTime(0, ...)` and hard `>= 0.1` onsets with `0.0001 -> peak -> 0.0001 -> 0` envelopes, and bind `onended` disconnection on every ephemeral `OscillatorNode` / `BufferSource` / `GainNode` / `BiquadFilterNode`.
   - **Mute Guard & `NEXORA_SDK_MUTE_TOGGLE` Parity**: Guard all `34` `audioCtx.resume()` call sites across `29` games with `!isMuted && !(window.NexoraSDK && NexoraSDK.isMuted)`, and fix `void-ping` and `shatter-crush` to handle `NEXORA_SDK_MUTE_TOGGLE` (`payload.isMuted`) + `NexoraSDK.onMute(...)`.
4. **Verification Plan (Stage B)**:
   - Build a non-tautological DSP verification suite (e.g. `tests/test-domain34-audio-dsp.js` or `scripts/test-domain34-audio.js`) probing `audioSynth.js`, `NativeAudioEngine`, and all `50` games in `HeadlessSandbox` + real Chromium Playwright (verifying `DynamicsCompressorNode` presence, zero DC-step `setValueAtTime(0)` mid-play, `onended` node disconnection, `<= 1` `AudioContext` per game iframe, instant `NEXORA_SDK_MUTE_TOGGLE` silence, and `nexora_game_muted` vs `nexora_ambient_on` decoupling).

---

## Remediation & Verification Log

### Part 1 & Part 2 Changes Landed
1. **Portal Host DSP (`portal/utils/audioSynth.js`)**:
   - Added singleton `getPortalHostMasterDestination(ctx)` (`DynamicsCompressorNode`: `threshold: -12`, `knee: 8`, `ratio: 4`, `attack: 0.005`, `release: 0.05` -> `ctx.destination`).
   - Added `3ms` C1 onset ramps (`0.0001 -> peak`) and `onended` node disconnection in `playConsoleBeep('click' | 'modal')`.
   - Fixed `synthDrone.stop()` to track and disconnect all 7 nodes (`osc1`, `osc2`, `lfo`, `lfoGain`, `filter`, `analyser`, `gainNode`) after a smooth release fade without suspending the shared host `AudioContext`; cached `_boundDrawVisualizer` once.
2. **Shared Game SDK (`games/shared/nexora-sdk.js`)**:
   - Added `_activeVoices = []` & `MAX_CONCURRENT_VOICES = 8` SFX polyphony capping to `NativeAudioEngine`, cancelling `_muteSuspendTimer` cleanly on `setMute`/`destroy`.
   - Added `2–4ms` C1 onset ramps (`0.0001 -> peak`) across all `NativeAudioEngine` SFX/BGM voices and `onended` cleanup on `_bindUnlock()`'s 1-sample prime `BufferSource`.
   - Guarded `ctx.resume()` inside `NexoraSDKClient.registerAudioContext(ctx)` against `self.isMuted || self.isPaused || self.isDestroyed`, cleared per-ctx `_nexoraMuteTimer` in `setMute()`, and added `DEF-35-05` `Ctrl+K` / `Meta+K` `NEXORA_PORTAL_SHORTCUT` forwarding in `_initKeyboardGuard()`.
3. **44 Owned Active Games (`games/active/*/index.html`, excluding `@prng-batchb`'s 6 games)**:
   - Consolidated 6 dual-context games (`cosmic-swarm`, `neon-drift-3d`, `neon-snake`, `quantum-pinball`, `shatter-crush`, `void-ping`) onto `NexoraSDK.audio.ensureContext()` with master `DynamicsCompressorNode`, onset ramps, `onended` cleanup, and mute-guarded `resume()`, and fixed `NEXORA_SDK_MUTE_TOGGLE` + `isMuted` boolean checks in `shatter-crush` & `void-ping`.
   - Hardened abrupt-zero envelopes (`cyber-drifter-2099`, `drive-protocol`, `neon-racer`), all 14 Group A `masterGain` games (`cyber-rogue`, `galaxy-dash`, `glitch-dungeon` including `sfxTrap`, `glitch-typing`, `grapple-node`, `grid-claim`, `grid-overload`, `neon-drops`, `neon-pulse`, `orbit-dash`, `retro-blocks`, `rhythm-tap`, `shadow-tag`, `synthwave-tennis`; `cyber-runner` already passed), and all 20 Group B direct-destination games (`gravity-shift`, `grid-connect-4`, `grid-shooter`, `hex-defense`, `hex-merge`, `hex-stack`, `neon-chess`, `neon-fusion`, `neon-grid-runner`, `neon-knight`, `neon-moto`, `neon-strike-force`, `pixel-gridiron`, `plasma-assault`, `singularity-io`, `stickman-rope`, `territory-io`, `tower-defense-neon`, `water-sort`, `word-block`) with cached `DynamicsCompressorNode` (`-12 dB, 4:1`) buses, `0.0001 -> peak` onset ramps, `onended` voice disconnection, and `NexoraSDK.registerAudioContext` + mute-guarded `resume()`.
4. **Verification Suite (`tests/test-domain34-audio-dsp.js`)**:
   - Expanded to 3 suites (`8 / 8` checks): `portal/utils/audioSynth.js` DSP/Rule 6 checks, `NativeAudioEngine` (`8`-voice cap, onset ramps, `onended`, `registerAudioContext` mute/pause guard, `Ctrl+K` forward), and all `44` owned active games (`vm.Script` compilation, compressor/headroom routing, `onended` cleanup, `registerAudioContext`/`ensureContext`, no abrupt `masterGain.gain.value = 0`, `void-ping`/`shatter-crush` `NEXORA_SDK_MUTE_TOGGLE`).

### Observed Verification Outputs (After Final Edit)
| Check Command | Result | Exit Code |
| --- | --- | --- |
| `node --check games/shared/nexora-sdk.js` | Syntax clean | `0` |
| `node tests/test-domain34-audio-dsp.js` | `8 / 8 CHECKS PASSED` (Portal DSP + SDK NativeAudioEngine + 44 Owned Games) | `0` |
| `node tests/test-progression-domain19.js` | `13 / 13 CHECKS PASSED` | `0` |
| `node scripts/test-adversarial-challenger.js` | `102 / 102` passed (`0` failed) | `0` |
| `node scripts/test-gpu-resilience.js` | `54 / 54` passed | `0` |
| `node scripts/test-games-qa.js` | `601 / 601` passed (`0` failed) | `0` |
| `node scripts/test-game-feel.js --strict` | `375` checks (`350/350` Tier 1, `10/10` Tier 2, `10/10` Tier 3, `5/5` Tier 4), `50 / 50` S-Tier | `0` |

