# NexoraPlay Core Security, IPC, Storage Proxy & Cryptographic Integrity Forensic Review (`CARBON`)

**Reviewer:** `@carbon-reviewer`  
**Mode:** Strictly Read-Only Forensic Audit (Zero Production / Test File Mutations)  
**Subsystem Audited:** Host `<->` Sandboxed Iframe IPC Bridge, Async Lifecycle & Teardown, Dual-Tier Storage Proxy, and Seeded Challenge / Tamper-Evidence Cryptography  

### Scoped Production Modules Audited (100% Line-by-Line Read)
1. `games/shared/protocol.js` (lines `1–90`)
2. `portal/utils/storageEngine.js` (lines `1–347`)
3. `portal/utils/challengeManager.js` (lines `1–617`)
4. `portal/utils/cryptoVerify.js` (lines `1–1182`)
5. `portal/pages/GamePlayer.js` (lines `1–3299`)
6. `games/shared/nexora-sdk.js` (lines `1–4915`)

### Scoped Test Suites Inspected for Blind Spots (Read-Only)
- `scripts/test-domain23-tamper.js` (`1–402`)
- `tests/test-domain30-hydration-mute.js` (`1–427`)
- `tests/test-domain34-audio-dsp.js` (`1–514`)
- `tests/test-domain37-endurance-router.js` (`1–223`)
- `tests/test-router-domain2.js` (`1–379`)

---

## 1. Executive Summary & Severity Distribution

Across all 6 audit dimensions, line-by-line adversarial and concurrency analysis uncovered **17 verified defects** (**4 P0 Critical**, **7 P1 High**, **5 P2 Medium**, **1 P3 Low**), all of which currently pass `npm test`, `test:mutation`, and Playwright suites undetected due to specific test blind spots documented in Section 4.

| Severity | Count | Key Impact Themes |
| :--- | :---: | :--- |
| **P0 Critical** | **4** | `NexoraStorageEngine` `Map.prototype` method shadowing crash via `?initialState=` / key names (`P0-01`); `StorageVault` split-brain `\|\|` comparator rolling back newer saves (`P0-02`); double `.state` unwrapping + triple `hydrate()` storm wiping game saves (`P0-03`); BitPack V5 4-char seed truncation breaking deterministic challenge worlds across all 50 games (`P0-04`). |
| **P1 High** | **7** | Host trusting iframe-spoofed `durationMs` + `durationMs === 0` rate bypass to mint sealed records (`P1-01`); unvalidated `?origin=` enabling cross-origin `localStorage` exfiltration/poisoning & `*` downgrade (`P1-02`); unvalidated `dataUrl` crossing sandbox into parent DOM (`P1-03`); unguarded `localStorage` calls aborting `GamePlayerView.init()` and breaking `toggleMute()` on quota/privacy errors (`P1-04`); `NativeAudioEngine` leaking `AudioBufferSourceNode`s on every muted input + unremoved global listeners (`P1-05`); iOS/touch history trap creating an infinite Browser Back loop (`P1-06`); `getOrCreateDeviceCryptoKey()` concurrency & 500ms timeout split-brain invalidating valid score seals (`P1-07`). |
| **P2 Medium** | **5** | JSON v4 challenge canonicalization mismatch (`challenger` length/fallback) & optional-POG `MAX_SAFE_INTEGER` bypass (`P2-01`); `commercialBreak`/`rewardedBreak` leaked 8s/45s unpause timers & `IntersectionObserver` pause/XP desync (`P2-02`); `highScoreToastTimeout` overwrite leak / lost PB XP on fast reload + frozen speedrun timer (`P2-03`); unbounded `StorageVault.memFallback` heap retention & stale async `LOAD_STATE` race (`P2-04`); protocol drift (`NEXORA_SAVE_ACK` vs `NEXORA_SAVE_STATE_ACK`), duplicate ready telemetry & Gamepad 2/3 WASD hijack (`P2-05`). |
| **P3 Low** | **1** | Shallow-clone nested object mutation in `NexoraStorageEngine.get()`, missing `webkitfullscreenchange` listener, and unbounded `SLUG_BY_HASH_32` map growth (`P3-01`). |
| **Total** | **17** | |

### Positive Security Controls Verified Intact
- **Opaque Sandbox Isolation (`portal/pages/GamePlayer.js:486, 1917`)**: Both initial render and `reloadGame()` strictly enforce `sandbox="allow-scripts allow-pointer-lock"` without `allow-same-origin`, isolating game scripts inside an opaque `'null'` origin.
- **Host-Enforced Storage Namespace (`portal/pages/GamePlayer.js:2793, 2843`)**: `NEXORA_SAVE_STATE` and `NEXORA_LOAD_STATE` ignore `data.payload.gameId` from the untrusted iframe and bind storage keys exclusively to the host-resolved catalog `this.game.id`, preventing cross-game save overwrite or arbitrary `localStorage` key clobbering (e.g., `nexora_client_salt_v2`).
- **FIPS 180-4 / RFC 2104 Pure-JS & WebCrypto Parity (`portal/utils/cryptoVerify.js:97-218, 230-254`)**: Constant-time MAC comparisons, JSON-tuple canonical framing (preventing `|` delimiter injection), and BitPack v5 128-bit domain-separated HMAC-SHA256 match OpenSSL/WebCrypto byte-for-byte while rejecting legacy 32-byte v3/v4 unkeyed tokens.

---

## 2. Detailed Forensic Findings (`P0` – `P3`)

---

### `P0-01` — `NexoraStorageEngine` `Object.assign(this.map, this.memStore)` Shadows `Map.prototype` Methods, Permanently Crashing Storage Proxy
- **Severity:** `P0 Critical`
- **Audit Dimensions:** 1 (IPC / URL Injection) & 2 (Storage Proxy Isolation & Resilience)
- **Verified Locations:**
  - `games/shared/nexora-sdk.js:2387` (`this.map = new Map()`)
  - `games/shared/nexora-sdk.js:2403` (`Object.assign(this.map, this.memStore)` in 300ms fallback timer)
  - `games/shared/nexora-sdk.js:2474-2478, 2488` (`_prePopulateInitialPayload()` key filter & `Object.assign(this.map, this.memStore)`)
  - `games/shared/nexora-sdk.js:2616-2618, 2628` (`hydrate()` key filter & `Object.assign(this.map, this.memStore)`)
  - `games/shared/nexora-sdk.js:2508, 2527, 2574, 2599` (`this.map.has(key)`, `this.map.set(key, ...)`, `this.map.delete(key)`)
- **Failure / Exploit Execution Trace:**
  1. `NexoraStorageEngine` maintains both `this.memStore = Object.create(null)` and `this.map = new Map()` (`nexora-sdk.js:2386-2387`).
  2. Its prototype-pollution guard (`nexora-sdk.js:2449, 2475, 2565, 2616`) only blocks `__proto__`, `constructor`, and `prototype`.
  3. At the end of `_prePopulateInitialPayload()` (`line 2488`), inside the 300ms hydration timer (`line 2403`), and inside `hydrate()` (`line 2628`), the SDK executes `Object.assign(this.map, this.memStore)`.
  4. Because `this.map` is a `Map` instance, `Object.assign` defines own enumerable properties directly on `this.map`. If `memStore` contains **any** `Map.prototype` property name (`has`, `get`, `set`, `delete`, `clear`, `size`, `entries`, `keys`, `values`, `forEach`) — either via a crafted iframe URL `?initialState={"has":1}` or because a game legitimately stores a key such as `'set'` or `'size'` — `this.map.has` (or `.set`/`.get`/`.delete`) is overwritten on the instance with a non-function value.
  5. Every subsequent call to `NexoraSDK.storage.get(...)` (`line 2527`), `getItem(...)` (`line 2508`), or `remove(...)` (`line 2599`) executes `this.map.has(key)` / `this.map.delete(key)` **outside any `try/catch`**, throwing an uncaught `TypeError: this.map.has is not a function` that crashes the game loop. If `'set'` was shadowed, `NexoraSDK.storage.set()` (`line 2574`) catches the `TypeError` at `line 2588`, returns `false`, and silently drops 100% of future saves.
- **Blast Radius:** All 50 games loading `nexora-sdk.js`; crash-on-boot DoS via URL query parameter or permanent silent save loss during gameplay.
- **Minimal Patch Recommendation:**
  Remove all three `Object.assign(this.map, this.memStore)` calls (`nexora-sdk.js:2403, 2488, 2628`) and synchronize strictly via `Map.prototype.set.call(this.map, k, v)`:
  ```js
  // Replace Object.assign(this.map, this.memStore) at lines 2403, 2488, 2628 with:
  for (const k of Object.keys(this.memStore)) {
    this.map.set(k, this.memStore[k]);
  }
  ```

---

### `P0-02` — `StorageVault.loadGameState` Disjunctive `||` Comparator Silently Overwrites Newer `localStorage` Saves with Stale `IndexedDB` Data
- **Severity:** `P0 Critical`
- **Audit Dimension:** 2 (Storage Proxy Isolation & Corruption Resilience)
- **Verified Locations:**
  - `portal/utils/storageEngine.js:283-315` (specifically line `294`: `if (vaultTime >= lsTime || vaultVer >= lsVer || vaultSize >= lsSize)`)
  - `portal/utils/storageEngine.js:223-237` (`saveGameState` writing `localStorage` unconditionally even when `this.set()` resolves `false`)
- **Failure Execution Trace:**
  1. At `t = 1000`, a player saves `{ score: 100, items: ['starter-pack'] }` (`updatedAt: 1000, version: 1000`, JSON length `76` bytes) into both `IndexedDB` (`vaultEnvelope`) and `localStorage` (`lsEnvelope`).
  2. At `t = 2000`, the player advances to `{ score: 500, items: [] }` (`updatedAt: 2000, version: 2000`, JSON length `61` bytes). Suppose `IndexedDB` fails or aborts under transient connection closure/disk pressure (`this.set()` resolves `false` at `storageEngine.js:176, 181`), while `saveGameState` (`lines 225-230`) still commits the newer `t = 2000` envelope to `localStorage`.
  3. On the next load, `loadGameState()` (`storageEngine.js:284-294`) computes:
     - `vaultTime (1000) >= lsTime (2000)` $\rightarrow$ `false`
     - `vaultVer (1000) >= lsVer (2000)` $\rightarrow$ `false`
     - `vaultSize (76) >= lsSize (61)` $\rightarrow$ **`true`** (also `true` whenever `vaultSize === lsSize`, e.g. `{ level: 1 }` vs `{ level: 9 }`!)
  4. Because line `294` chains all three checks with logical `||` (`vaultTime >= lsTime || vaultVer >= lsVer || vaultSize >= lsSize`), the stale `t = 1000` `IndexedDB` record wins, **overwrites the newer `t = 2000` `localStorage` record at line `300`**, and rolls back the player's save state.
- **Blast Radius:** Portal-wide save durability across all games using `StorageVault.saveGameState` / `loadGameState`. `localStorage` can never win split-brain reconciliation unless it is simultaneously newer in time, higher in version, **and strictly larger in serialized byte count**.
- **Minimal Patch Recommendation:**
  Use strict lexicographic precedence (`updatedAt` $\rightarrow$ `version` $\rightarrow$ `size` tie-breaker only on exact timestamp/version equality) in `portal/utils/storageEngine.js:294`:
  ```js
  const vaultWins =
    vaultTime !== lsTime ? vaultTime > lsTime :
    vaultVer !== lsVer   ? vaultVer > lsVer   :
    vaultSize >= lsSize;
  if (vaultWins) {
  ```

---

### `P0-03` — Double `.state` Unwrapping, Pre-Hydration Full-Snapshot Wipe & Triple `hydrate()` Storm in Storage Proxy
- **Severity:** `P0 Critical`
- **Audit Dimensions:** 2 (Storage Proxy Isolation & Coherence) & 4 (Async Lifecycle Races)
- **Verified Locations:**
  - `portal/pages/GamePlayer.js:160-165` (`_getIframeSrc()` unwraps `parsed.state`)
  - `portal/utils/storageEngine.js:280, 307, 313` (`loadGameState()` unwraps `envelope.state`)
  - `games/shared/nexora-sdk.js:2447, 2473` (`_prePopulateInitialPayload()` unwraps `.state` a second time)
  - `games/shared/nexora-sdk.js:2612-2646` (`hydrate()` unwraps `.state` a second time and overwrites newer local keys)
  - `portal/pages/GamePlayer.js:2814-2840` (`NEXORA_LOAD_STATE` dispatches 3 duplicate messages) & `games/shared/nexora-sdk.js:3647-3649`
  - `games/shared/nexora-sdk.js:2583-2586` (`set()` posts `Object.assign({}, this.memStore)` before `_isHydrated` is true)
- **Failure Execution Trace:**
  1. **Double `.state` Unwrapping Destroys Sibling Keys:** Suppose a game saves `NexoraSDK.storage.set('coins', 500)` and `NexoraSDK.storage.set('state', { stage: 3 })` (or `'menu'`). `StorageVault` stores `{ state: { coins: 500, state: { stage: 3 } }, updatedAt, version }`. On reload, `GamePlayer._getIframeSrc()` (`line 160`) and `StorageVault.loadGameState()` (`line 280`) unwrap the outer envelope to `{ coins: 500, state: { stage: 3 } }`. Then `nexora-sdk.js:2473` and `nexora-sdk.js:2614` execute `const unwrapped = incomingState.state || incomingState;` **a second time**, discarding `coins: 500` and all other keys! Worse, if `state` was a non-empty string (`'menu'`), `Object.entries('menu')` (`line 2615`) corrupts `memStore` into `{ '0': 'm', '1': 'e', '2': 'n', '3': 'u' }`.
  2. **Pre-Hydration Write Wipes >8 KB Saves:** When a game's save exceeds 8,192 chars, `_getIframeSrc()` omits `?initialState=` (`GamePlayer.js:165`). In the sandboxed iframe (`hasLocalStorage === false`), `this.memStore` starts empty `{}` while `NEXORA_LOAD_STATE` awaits `IndexedDB`. If the game calls `NexoraSDK.storage.set('launches', 1)` on Frame 0 before hydration arrives, `nexora-sdk.js:2583` posts `NEXORA_SAVE_STATE` with `{ state: { launches: 1 } }`, wiping the entire >8 KB save in `StorageVault`.
  3. **Triple `hydrate()` Dispatch Clobbers Frame-0 Writes:** For every single `NEXORA_LOAD_STATE` request, `GamePlayer.js:2819-2836` posts **three** response messages (`NEXORA_STATE_LOADED`, `NEXORA_LOAD_STATE`, `NEXORA_LOAD_STATE_RESPONSE`), all three of which match `nexora-sdk.js:3647`! `hydrate()` runs **3 times**, firing `onStateLoaded` callbacks 3–4 times and overwriting any keys the game mutated or `remove()`d after reading Frame-0 `?initialState=`.
- **Blast Radius:** Every game using `NexoraSDK.storage` under sandboxed `origin="null"`.
- **Minimal Patch Recommendation:**
  1. In `nexora-sdk.js:2473` and `2614`, only unwrap `{ state, updatedAt, version }` envelopes (e.g. `const isEnvelope = incomingState && typeof incomingState === 'object' && !Array.isArray(incomingState) && 'state' in incomingState && ('updatedAt' in incomingState || 'version' in incomingState); const unwrapped = isEnvelope ? incomingState.state : incomingState;`), and verify `unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped)`.
  2. In `GamePlayer.js:2819-2836`, emit **one** canonical `PORTAL_TO_GAME.STATE_LOADED` message instead of three.
  3. In `NexoraStorageEngine` (`nexora-sdk.js:2563, 2612`), track dirty/deleted keys written prior to `_isHydrated === true` so incoming `hydrate()` merges persisted keys without overwriting Frame-0 mutations or broadcasting partial pre-hydration `memStore` snapshots.

---

### `P0-04` — BitPack V5 Truncates Challenge Seeds to 4 ASCII Characters, Breaking Deterministic PRNG Parity Across All 50 Games
- **Severity:** `P0 Critical`
- **Audit Dimension:** 3 (Cryptographic & Challenge Integrity / Deterministic Seed Parity)
- **Verified Locations:**
  - `portal/utils/challengeManager.js:164-168` (`sanitizeBitPackSeed4`: `return base.slice(0, 4).padEnd(4, '0')`)
  - `portal/utils/challengeManager.js:210, 231-233, 311-332` (`encodeBitPackToken` / `decodeBitPackToken` 4-byte ASCII seed slot)
  - `portal/utils/challengeManager.js:103-116` (`hashSeed32` fallback `'nexora'`) vs `games/shared/nexora-sdk.js:37-58` (`hashSeedString` fallback `'nexora-default-seed'` & `^seed-([0-9a-fA-F]{1,8})$` parser)
  - `portal/pages/GamePlayer.js:109-111` & `games/shared/nexora-sdk.js:3162-3163` (session seed formats `${gameId}-${ts36}` and `${gameId}-${YYYY-MM-DD}`)
- **Failure Execution Trace:**
  1. During normal play on `cyber-runner`, `GamePlayer.js:111` initializes `this.currentSessionSeed = "cyber-runner-m3xyz9"` (or `nexora-sdk.js:3163` uses `"cyber-runner-2026-11-27"`). Challenger A plays the world seeded by `hashSeedString("cyber-runner-m3xyz9")`.
  2. Challenger A shares a compact BitPack V5 challenge URL (`?c=...`) via `createBitPackChallengeUrl` $\rightarrow$ `encodeBitPackToken` (`challengeManager.js:184, 210`).
  3. `sanitizeBitPackSeed4` (`challengeManager.js:167`) truncates `"cyber-runner-m3xyz9"` to **`"cybe"`** (`base.slice(0, 4)`).
  4. Recipient B opens `?c=...`. `decodeBitPackToken` (`line 332`) extracts `seed = "cybe"`, which `GamePlayer._getIframeSrc()` passes into `NexoraSDK`. `hashSeedString("cybe")` produces a completely different 32-bit `Mulberry32` state than `hashSeedString("cyber-runner-m3xyz9")`.
  5. Worse, **every run** of `cyber-runner`, `cyber-rogue`, `cyber-drift`, `cyber-drifter-2099`, and `cyber-city-builder` encodes to the identical static 4-char seed `"cybe"` (and every `neon-*` title encodes to `"neon"`). Meanwhile, `nexora-sdk.js:41-44` still contains the BitPack V3 `^seed-([0-9a-fA-F]{1,8})$` parser designed for exact 32-bit seed hash transport, which BitPack V5 stopped emitting!
- **Blast Radius:** 100% of compact `?c=` BitPack V5 challenge URLs fail deterministic world parity (violating `GEMINI.md` Rule 11).
- **Minimal Patch Recommendation:**
  Store the exact 32-bit `Uint32BE` PRNG seed integer computed identically to `NexoraSDK.hashSeedString(seedStr)` in bytes `[17..20]` (using a non-printable version flag or decoding as `` `seed-${u32.toString(16).padStart(8, '0')}` ``, which `nexora-sdk.js:41-44` already parses back to the bit-exact 32-bit `Mulberry32` seed!), and unify the empty-seed fallback string between `challengeManager.js:105` and `nexora-sdk.js:38`.

---

### `P1-01` — Host Trusts Iframe-Spoofed `durationMs` & Unverified `inputDigest` (+ `durationMs === 0` Rate Bypass) to Mint Sealed High Scores & Crush Challenges
- **Severity:** `P1 High`
- **Audit Dimensions:** 1 (IPC Boundary) & 3 (Cryptographic / Proof-of-Gameplay Integrity)
- **Verified Locations:**
  - `portal/pages/GamePlayer.js:2252-2269` (`_extractIncomingTelemetry`)
  - `portal/pages/GamePlayer.js:2869-3007` (`registerNewScore`, specifically lines `2881-2913`, `2903`, `2990-2999`)
- **Exploit / Failure Execution Trace:**
  1. **Iframe `durationMs` Spoofing Across Sandbox Boundary:** `GamePlayerView` owns a trusted host monotonic clock (`this.loadStartTime` / `this.gameplayStartTime`), yet `registerNewScore()` (`lines 2881-2884`) unconditionally trusts `telemetry.durationMs` supplied in the untrusted iframe's `postMessage` without clamping it to actual host elapsed wall time! Twenty milliseconds after iframe boot, a compromised or buggy game script can post `{ type: 'NEXORA_GAME_OVER', nonce, payload: { score: 50000000, durationMs: 3600000, tickCount: 6000, inputDigest: 'a'.repeat(32) } }`.
  2. Because `50,000,000 / 3,600s = 13,888 pts/sec <= 25,000 pts/sec`, `registerNewScore` accepts the score, marks any active verified Friend Challenge **CRUSHED** (`lines 2920-2949`), and signs the spoofed telemetry with both the host's non-extractable IndexedDB `CryptoKey` (`signScore`, `line 2990`) and `PLATFORM_KEY_SEED` (`signGameplayTelemetry`, `line 2995`), minting a `VERIFIED` shareable challenge URL!
  3. **`durationMs === 0` Rate-Limit Bypass (`line 2903`):** Line `2903` guards the rate check with `if (durationMs > 0 && (scoreVal / effectiveSec) > DEFAULT_MAX_POINTS_PER_SECOND)`. Whenever `registerNewScore(999999999)` is called without an explicit `telemetry.durationMs` during the same millisecond as `gameplayStartTime` (`fallbackDuration === 0`), `durationMs > 0` evaluates to `false` and **completely skips the `DEFAULT_MAX_POINTS_PER_SECOND` check**!
  4. **Missing Tick-Density Check:** Unlike `verifyGameplayPlausibility` (`cryptoVerify.js:785`), `registerNewScore` never rejects impossible `tickCount` density (`> 300Hz * sec + 120`).
- **Blast Radius:** Personal-best scoreboards, XP awards, Friend Challenge completion ledger, and cryptographic share-card seals across all 50 games.
- **Minimal Patch Recommendation:**
  1. Clamp `durationMs` in `GamePlayer.js:2882` against host monotonic time since iframe boot (`const maxHostElapsed = Math.max(0, Math.floor(nowPerf - this._bootPerfNow)); const durationMs = Math.min(rawDur, maxHostElapsed + 250);`).
  2. Remove `durationMs > 0 &&` from `GamePlayer.js:2903` (since `effectiveSec = Math.max(0.25, durationMs / 1000)` is strictly positive and never divides by zero!), and reject `scoreVal > 0` whenever `durationMs < MIN_NONZERO_SCORE_DURATION_MS` regardless of `explicitDur`.
  3. Enforce the `maxPlausibleTicks` bound (`Math.ceil((durationMs / 1000) * 300) + 120`) in `registerNewScore`.

---

### `P1-02` — Unvalidated `?origin=` Query Parameter in `NexoraSDKClient` Allows Cross-Origin `localStorage` Exfiltration/Poisoning & Wildcard `*` Downgrade
- **Severity:** `P1 High`
- **Audit Dimension:** 1 (IPC Security & Origin/Source Validation)
- **Verified Locations:**
  - `games/shared/nexora-sdk.js:3110-3137` (`_initOriginAndSecurity()`)
  - `games/shared/nexora-sdk.js:3580-3618` (`_initPostMessageListener()`)
  - `games/shared/nexora-sdk.js:4488-4511` (`_postToParent()`)
- **Exploit Execution Trace:**
  1. **Untrusted `?origin=` Overrides Real Same-Origin Context (`lines 3118-3129`):** `_initOriginAndSecurity()` trusts `params.get('origin')` *before* checking `window.location.origin !== 'null'`. If an external site `https://evil.example` embeds `<iframe src="https://nexoraplay.pages.dev/games/active/cyber-runner/index.html?origin=https://evil.example&nonce=evil">` **without** a `sandbox` attribute (when static hosting lacks `frame-ancestors 'self'`), the iframe runs in the real `https://nexoraplay.pages.dev` origin with `this.hasLocalStorage === true` (`line 2417`), yet sets `this.trustedOrigin = 'https://evil.example'` and `this.sessionNonce = 'evil'`.
  2. Every `NexoraSDK.storage.set()` call exfiltrates the user's `nexora_store_<gameId>_*` `localStorage` keys to `https://evil.example` (`line 4502`), and `https://evil.example` (matching `e.source === window.parent`, `e.origin === this.trustedOrigin`, and `nonce === 'evil'`) can post `NEXORA_STATE_LOADED` to overwrite `https://nexoraplay.pages.dev` `localStorage` (`line 2621`).
  3. **Wildcard `*` Downgrade (`lines 3124-3125`):** Passing `?origin=*` throws in `new URL('*')` and hits `catch (_) { this.trustedOrigin = urlOrigin; }`, setting `this.trustedOrigin = '*'` and disabling origin checks at `line 3588`!
  4. **Loose Source/Origin Guards & Envelope Clobbering (`lines 3582, 3588, 4495`):** Line `3582` (`if (e.source && e.source !== window.parent)`) fails to reject `e.source === null`, and skips source checks completely when `window.parent === window`; line `3588` (`if (this.trustedOrigin !== '*' && e.origin)`) skips origin verification when `e.origin === ''`; and `_postToParent` (`line 4495`) spreads `...payload` *after* `version`, `type`, and `payload`, letting payload properties overwrite envelope headers.
- **Blast Radius:** All 50 game client runtimes (`nexora-sdk.js`).
- **Minimal Patch Recommendation:**
  1. In `_initOriginAndSecurity()` (`nexora-sdk.js:3118-3130`), if `window.location.origin && window.location.origin !== 'null'`, pin `this.trustedOrigin = window.location.origin` unconditionally; only accept `urlOrigin` when `window.location.origin === 'null'` AND `new URL(urlOrigin)` succeeds with `http:`/`https:` protocol (on parse failure, reject rather than assigning raw `urlOrigin`).
  2. In `_initPostMessageListener()` (`lines 3581-3592`), require `window.parent !== window && e.source === window.parent` (unless same-window test harness explicitly dispatches from `window` with matching origin) and check `this.trustedOrigin !== '*' && e.origin !== this.trustedOrigin`.
  3. In `_postToParent` (`line 4491`), spread `...payload` *before* `version`, `type`, `payload`, `timestamp`, and `nonce`.

---

### `P1-03` — Unvalidated `dataUrl` in `NEXORA_SCREENSHOT_CAPTURED` Crosses Sandbox Boundary + Null `contentWindow` Source Check Edge Case
- **Severity:** `P1 High`
- **Audit Dimension:** 1 (IPC Security, Unvalidated Payloads & XSS / External Beacon Injection)
- **Verified Locations:**
  - `portal/pages/GamePlayer.js:2656-2666` (`NEXORA_SCREENSHOT_DATA` / `NEXORA_SCREENSHOT_CAPTURED`)
  - `portal/pages/GamePlayer.js:2385` (`if (event.source !== this.iframeElement?.contentWindow) return;`)
  - `portal/pages/GamePlayer.js:1900-1910` (`reloadGame()` detaches `oldFrame` before early-return guard, leaving `this.iframeElement.contentWindow === null`)
- **Exploit / Failure Execution Trace:**
  1. The sandboxed game iframe legitimately possesses `this.sessionNonce` (injected via `?nonce=` at `GamePlayer.js:174`).
  2. When handling `NEXORA_SCREENSHOT_CAPTURED` / `NEXORA_SCREENSHOT_DATA` (`lines 2661-2664`), `GamePlayer.js` extracts `const dataUrl = data.payload?.dataUrl || data.dataUrl;` and passes it **completely unvalidated** into `this.shareCardModal.setScreenshot(dataUrl)`.
  3. A compromised sandboxed script can pass:
     - `https://attacker.example/pixel.png` — forcing the parent portal origin to issue an authenticated/IP-revealing network request that escapes the iframe's opaque `'null'` origin;
     - `data:image/svg+xml;base64,...` / `javascript:...` / non-string objects;
     - A 250 MB string causing parent-tab out-of-memory crash.
  4. Additionally, at `GamePlayer.js:2385`, `event.source !== this.iframeElement?.contentWindow` evaluates to `false` (allowing execution!) whenever `this.iframeElement` is still pointing to a DOM-detached iframe (`contentWindow === null`, e.g., after `removeChild` + early `!container` return at `lines 1901-1910`) and `event.source` is `null` (such as a tearing-down frame or synthetic `MessageEvent`).
- **Blast Radius:** Parent portal origin privacy/DOM integrity on `GamePlayerView`.
- **Minimal Patch Recommendation:**
  1. At `GamePlayer.js:2385`, guard explicitly: `const cw = this.iframeElement?.contentWindow; if (!cw || event.source !== cw) return;`.
  2. At `GamePlayer.js:2661-2664`, enforce strict allowlist validation before forwarding `dataUrl`:
     ```js
     if (typeof dataUrl === 'string' && dataUrl.length <= 4_194_304 && /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
       this.shareCardModal?.setScreenshot(dataUrl);
     }
     ```

---

### `P1-04` — Unguarded `localStorage` Calls in `GamePlayerView.init()` and `toggleMute()` Freeze Game Boot or Prevent Audio Muting Under `QuotaExceededError` / `SecurityError`
- **Severity:** `P1 High`
- **Audit Dimensions:** 2 (Storage Quota / `SecurityError` Resilience) & 4 (Lifecycle / Audio Mute Discipline)
- **Verified Locations:**
  - `portal/pages/GamePlayer.js:663, 728, 731, 1204` (`init()` `try { ... } finally` without `catch`; unguarded `localStorage.setItem` / `getItem`)
  - `portal/pages/GamePlayer.js:1164-1195` (`playtimeHeartbeat` unguarded `localStorage` reads/writes)
  - `portal/pages/GamePlayer.js:1740, 1749, 1766, 1773, 1785, 1796` (`initRatings()` unguarded `localStorage` + `JSON.parse`)
  - `portal/pages/GamePlayer.js:2350-2377` (`toggleMute()` unguarded `localStorage.setItem` at line `2352` BEFORE `postMessage` at line `2368`)
  - `portal/utils/storageEngine.js:228-230` (`saveGameState` mirrors up to 100 KB × 50 games = 5 MB into `localStorage`)
- **Failure Execution Trace:**
  1. `StorageVault.saveGameState` (`storageEngine.js:228-230`) mirrors up to 100 KB per game into `localStorage` (`50 games × 100 KB = 5.0 MB`, saturating standard 5 MB browser `localStorage` quota). Safari Private Mode / Brave Shields / embedded contexts can also throw `SecurityError` on `localStorage` access.
  2. **Boot Freeze (`lines 663, 728, 1740`):** `GamePlayerView.init()` uses `try { ... } finally { this.isMounting = false; }` **without a `catch` block**. If `localStorage.setItem('nexora_cached_...')` (`line 728`) throws `QuotaExceededError`/`SecurityError`, or `JSON.parse(localStorage.getItem('nexora_favorites') || '[]')` (`line 1740`, called at `line 1124`) encounters corrupt JSON or a non-array value (`"null"` $\rightarrow$ `favs.includes` `TypeError`), `init()` aborts **before** `window.addEventListener('message', this.onMessageReceived)` (`line 1137`)! The game iframe is left permanently stranded behind `#player-loading-overlay` with a dead IPC bridge.
  3. **Broken Audio Mute (`line 2352`):** When a player presses `Shift+M` or clicks Mute, `toggleMute()` calls `localStorage.setItem('nexora_game_muted', String(this.isMuted))` at `line 2352` **without `try/catch`**, aborting before updating the button or posting `NEXORA_SDK_MUTE_TOGGLE` (`line 2368`). Under full `localStorage` quota or restricted storage, **the player cannot mute game audio** (violating `GEMINI.md` Rule 6).
- **Blast Radius:** Entire `GamePlayerView` mount lifecycle, mute button/hotkey, ratings bar, and 60s heartbeat timer.
- **Minimal Patch Recommendation:**
  Wrap all `localStorage` reads/writes and `JSON.parse` calls in `GamePlayer.js` (`lines 728, 731, 1164-1195, 1740-1797, 2352`) in safe `try/catch` helpers (validating `Array.isArray(favs)` in `initRatings()`), so `toggleMute()` and `init()` always complete DOM/IPC wiring even when `localStorage` throws.

---

### `P1-05` — `NativeAudioEngine._bindUnlock()` Leaks Audio Graph Nodes on Every Input Event While Muted & Leaks Global Listeners on `destroy()`
- **Severity:** `P1 High`
- **Audit Dimension:** 4 (Async Lifecycle, `AudioContext` Teardown & `NEXORA_SDK_MUTE_TOGGLE` Races)
- **Verified Locations:**
  - `games/shared/nexora-sdk.js:316-358` (`NativeAudioEngine._bindUnlock()`)
  - `games/shared/nexora-sdk.js:360-369` (`NativeAudioEngine._bindVisibility()`)
  - `games/shared/nexora-sdk.js:1080-1106` (`NativeAudioEngine.destroy()`)
  - `games/shared/nexora-sdk.js:3058-3060` (bfcache `resumeAudio` capture listeners not tracked in `this.eventListeners`)
  - `games/shared/nexora-sdk.js:4430-4433, 4841-4847` (`ctx._nexoraMuteTimer` not cleared in `NexoraSDKClient.destroy()`)
- **Failure Execution Trace:**
  1. At SDK startup, `NativeAudioEngine._bindUnlock()` (`lines 318-357`) attaches **12 capture listeners** (`touchstart`, `touchend`, `pointerdown`, `keydown`, `mousedown`, `click` on **both** `window` and `document`). Because an event in capture phase traverses `window` then `document`, **every single user keydown/click invokes `unlock()` twice**.
  2. When a player launches a game muted (`?muted=1`, `this.isMuted === true`), `unlock()` (`line 320`) still calls `this.ensureContext()` (instantiating a hardware `AudioContext` despite being muted!), creates a 1-sample `AudioBuffer` + `AudioBufferSourceNode`, connects it directly to `ctx.destination` (`line 329`), and schedules `source.start(0); source.stop(ctx.currentTime + 0.001)`.
  3. Because `this.isMuted === true`, `ctx` stays `'suspended'` (`line 336`). On a suspended `AudioContext`, `currentTime` is frozen so `source.onended` **never fires** to disconnect the node, AND line `341` (`if (this.ctx && this.ctx.state === 'running')`) is `false`, so **the 12 `unlock` listeners never detach**! Holding an arrow key (60Hz repeat) or tapping during a muted session leaks up to **120 connected `AudioBufferSourceNode`s per second** onto `ctx.destination`—all of which fire simultaneously on the audio thread the instant the user unmutes!
  4. Furthermore, `NativeAudioEngine.destroy()` (`lines 1080-1106`) **never removes** those 12 `unlock` listeners or the anonymous `document.addEventListener('visibilitychange', ...)` (`line 362`), and `NexoraSDKClient.destroy()` (`lines 4841-4847`) never clears `ctx._nexoraMuteTimer` (`line 4430`) or bfcache `resumeAudio` listeners (`lines 3058-3060`).
- **Blast Radius:** All 50 games loading `nexora-sdk.js`, especially muted sessions and VM/same-document teardown cycles.
- **Minimal Patch Recommendation:**
  1. In `_bindUnlock()` (`nexora-sdk.js:319`), bail out immediately if `this.isDestroyed || this.isMuted || this.isPaused` (do **not** allocate `AudioContext` or buffer sources while muted!), attach `unlock` to `window` only (not both `window` and `document`), and store `_unlockCleanup` + `_visibilityHandler` references on `NativeAudioEngine` so `destroy()` (`line 1082`) removes all listeners unconditionally.
  2. Clear `ctx._nexoraMuteTimer` inside `NexoraSDKClient.destroy()` (`line 4842`) and push bfcache `resumeAudio` listeners (`line 3058`) into `this.eventListeners`.

---

### `P1-06` — `_installSessionHistoryTrap()` Permanently Hijacks Browser Back Button in an Infinite `pushState` Loop on All Touch Devices
- **Severity:** `P1 High`
- **Audit Dimension:** 4 (Async Lifecycle, Router Navigation & Player Agency — `GEMINI.md` Rule 5)
- **Verified Locations:**
  - `portal/pages/GamePlayer.js:690` (`this._installSessionHistoryTrap()`)
  - `portal/pages/GamePlayer.js:3126-3129` (`unmount()` listener removal leaves duplicate history entry behind)
  - `portal/pages/GamePlayer.js:3276-3298` (`_installSessionHistoryTrap()`)
- **Failure Execution Trace:**
  1. On every device where `'ontouchstart' in window` or `navigator.maxTouchPoints > 0` (100% of iOS/Android phones, tablets, and Windows touchscreen laptops), `GamePlayerView.init()` calls `window.history.pushState({ ...currentState, nexoraActiveSession: true }, '', window.location.href)` (`line 3283`), pushing a duplicate `/game/<id>` entry onto `window.history`.
  2. When the user presses the Browser Back button or swipes Android/iOS Back, `popstate` fires:
     - `window.location.pathname` is still `/game/<id>` (popping from the duplicate entry to the original `/game/<id>` entry), so the SPA Router does not unmount `GamePlayerView`.
     - `_onPopStateTrap` (`lines 3288-3295`) sees `this.iframeElement && !this._isDisposed && !this._isTearingDown` and **immediately calls `window.history.pushState(..., window.location.href)` again**!
  3. Every subsequent Back press repeats step 2 forever: **the user can never leave the game page via Browser Back or OS Back gesture**. Even if the user exits via an in-page link (`<a href="/" data-link>`), `unmount()` removes the listener without popping the extra `/game/<id>` history entry, polluting back-stack navigation.
- **Blast Radius:** All mobile, tablet, and touchscreen-laptop users on `GamePlayerView` (directly violating `GEMINI.md` Rule 5).
- **Minimal Patch Recommendation:**
  Remove `_installSessionHistoryTrap()` (`GamePlayer.js:690, 3276-3298`) and prevent accidental iOS edge-swipe gestures exclusively via CSS `overscroll-behavior-x: none; touch-action: none;` on `#player-viewport-frame` / `.game-iframe` rather than mutating `window.history` in a `popstate` loop.

---

### `P1-07` — `getOrCreateDeviceCryptoKey()` Concurrency Race, Unclosed IDB Handle & 500ms Timeout Split-Brain Invalidate Valid High Score Seals
- **Severity:** `P1 High`
- **Audit Dimensions:** 3 (Cryptographic Key Management) & 4 (Async Race Conditions)
- **Verified Locations:**
  - `portal/utils/cryptoVerify.js:454-539` (`getOrCreateDeviceCryptoKey()`)
  - `portal/utils/cryptoVerify.js:563-569` (`getDeviceHmacKey()`)
  - `portal/pages/GamePlayer.js:2984-2994` vs `2314-2328` (sync `localStorage` score write vs async `signScore` seal commit)
- **Failure Execution Trace:**
  1. **500ms Timeout Split-Brain (`cryptoVerify.js:473` vs `508`):** When `signScore()` runs on cold storage and IndexedDB takes 510ms to open and persist a new key, the 500ms `setTimeout` (`line 473`) resolves `getOrCreateDeviceCryptoKey()` with `null`. `getDeviceHmacKey()` (`line 567`) falls back to `SALT_KEY` (`localStorage`) and writes `nexora_scoreseal_<gameId>` signed with `SALT_KEY`. Ten milliseconds later (`510ms`), `putTx.oncomplete` (`line 508`) **still executes `cachedDeviceCryptoKey = newKey;`**! When the player opens the Share Modal (`GamePlayer.js:2314`), `verifyScore()` now reads `cachedDeviceCryptoKey` (`newKey`) instead of `SALT_KEY`, failing verification and branding the legitimate personal best `UNVERIFIED`!
  2. **Concurrent Key Generation Overwrite:** Unlike `StorageVault.init()`, `getOrCreateDeviceCryptoKey()` does not memoize an in-flight `_initKeyPromise`. Two concurrent `signScore()` calls before first key creation generate **two different non-extractable `CryptoKey`s**, with the second `put(newKey)` overwriting the first in IndexedDB.
  3. **Leaked IDB Connection (`line 487`):** `openReq.onsuccess` never attaches `db.onversionchange` and never closes `db`, blocking future schema upgrades across tabs.
  4. **Sync Score vs Async Seal Window (`GamePlayer.js:2984-2994`):** `nexora_highscore_<id>` and `nexora_scorets_<id>` are written synchronously before `signScore(...).then(...)` writes `nexora_scoreseal_<id>`. Pressing `Shift+S` immediately on Game Over reads the new score with the previous run's stale seal.
- **Blast Radius:** Local personal-best tamper-evident sealing (`signScore` / `verifyScore`) and Share Card verification badges.
- **Minimal Patch Recommendation:**
  1. Memoize an in-flight `deviceKeyInitPromise` in `cryptoVerify.js`, guard `putTx.oncomplete` with `if (settled) { db.close(); return; }` so late IDB completions after timeout never mutate `cachedDeviceCryptoKey`, and attach `db.onversionchange = () => db.close()`.
  2. Store an in-flight `this._pendingScoreSealPromise` on `GamePlayerView` and `await` it at the top of `_openShareModal()` (`GamePlayer.js:2289`) before reading `nexora_scoreseal_<id>`.

---

### `P2-01` — JSON v4 Challenge Canonicalization Drift, Optional-POG `MAX_SAFE_INTEGER` Bypass, `0.25s` vs `1.0s` Rate Floor Divergence & Input Digest Surrogate Drift
- **Severity:** `P2 Medium`
- **Audit Dimension:** 3 (Cryptographic & Challenge Integrity)
- **Verified Locations:**
  - `portal/utils/cryptoVerify.js:856` (`sanitizeNickname(challenger, 64, '')`) vs `portal/utils/challengeManager.js:574` (`sanitizeNickname(decoded.n, 24, 'Arcade Rival')`) & `portal/pages/GamePlayer.js:2195-2204`
  - `portal/utils/cryptoVerify.js:957-991` (`verifyChallengeStatus` skips duration/rate/POG checks when `durationMs`/`inputDigest`/`tickCount` are `undefined`)
  - `portal/utils/cryptoVerify.js:780` & `portal/pages/GamePlayer.js:2902` (`Math.max(0.25, ...)`) vs `portal/utils/cryptoVerify.js:968` & `portal/utils/challengeManager.js:373` (`Math.max(1, ...)`)
  - `portal/utils/cryptoVerify.js:758-763` (`verifyGameplayPlausibility` returns `EXPIRED` before checking HMAC signature at `line 798`)
  - `portal/utils/cryptoVerify.js:288, 634, 653, 657` vs `games/shared/nexora-sdk.js:119, 232, 240, 249, 4595-4597` (`computeInputTraceDigest` vs `pogComputeInputDigest` & `Array.prototype.shift()`)
- **Failure / Bypass Execution Trace:**
  1. **Challenger Canonicalization Mismatch:** `buildChallengeCanonicalMessage` (`cryptoVerify.js:856`) signs up to `64` code points with empty fallback `''`, whereas `parseChallengeFromUrl` (`challengeManager.js:574`) truncates `decoded.n` to `24` code points with fallback `'Arcade Rival'`. Valid signed JSON challenges with `challenger = ""` or 25–64 char names fail `GamePlayer._verifyActiveChallenge()` (`line 2195`) with `SIGNATURE_MISMATCH` (`TAMPERED`).
  2. **Optional Telemetry Omission in JSON v4 Challenges:** In `verifyChallengeStatus` (`cryptoVerify.js:957-991`), `durationMs`, `inputDigest`, and `tickCount` are only validated *if provided*. A JSON v4 token omitting `dur`, `idg`, and `tc` verifies cleanly as `VERIFIED` even for `score = Number.MAX_SAFE_INTEGER` with zero gameplay duration (unlike BitPack v5 at `challengeManager.js:369`, which unconditionally requires `durationMs >= 16` for `targetScore > 0`).
  3. **4× Sub-Second Score Rate Divergence:** `verifyGameplayPlausibility` (`cryptoVerify.js:780`) and `registerNewScore` (`GamePlayer.js:2902`) compute `Math.max(0.25, durationMs / 1000)` (max `6,250` pts at `250ms`), while `verifyChallengeStatus` (`cryptoVerify.js:968`) and `decodeBitPackToken` (`challengeManager.js:373`) use `Math.max(1, durationMs / 1000)` (allowing `25,000` pts in `16ms`).
  4. **Pre-MAC Expiry Leak & Digest Drift:** `verifyGameplayPlausibility` (`lines 758-763`) returns `status: 'EXPIRED'` *before* verifying HMAC authenticity (`line 798`), classifying forged old payloads as `EXPIRED` instead of `TAMPERED`. Meanwhile, `pogComputeInputDigest` (`nexora-sdk.js:119, 249`) encodes unpaired UTF-16 surrogates as `U+FFFD` and retains BiDi chars on primitive events whereas `cryptoVerify.js:288, 653` drops them, and `_pogInputTrace` (`nexora-sdk.js:4596`) executes $O(N)$ `Array.prototype.shift()` on a 2,048-item array on every input event.
- **Blast Radius:** Challenge URL verification consistency, POG plausibility checks, and input-handler frame pacing during long sessions.
- **Minimal Patch Recommendation:**
  Align `sanitizeNickname` max length (`24`) and fallback across `createChallengeUrl`, `parseChallengeFromUrl`, and `buildChallengeCanonicalMessage`; require `durationMs >= MIN_NONZERO_SCORE_DURATION_MS` when `score > 0` in `verifyChallengeStatus`; standardize `Math.max(0.25, ...)` across all 4 rate checks; verify HMAC before returning `EXPIRED` in `verifyGameplayPlausibility`; and replace `_pogInputTrace.shift()` with a ring-buffer index.

---

### `P2-02` — `commercialBreak()` / `rewardedBreak()` Leaked 8s/45s Timers & `IntersectionObserver` Pause Desync Cause Spontaneous Unpauses, Denied Rewards & Idle XP Inflation
- **Severity:** `P2 Medium`
- **Audit Dimension:** 4 (Async Lifecycle, Timers & Visibility/Pause Concurrency)
- **Verified Locations:**
  - `games/shared/nexora-sdk.js:4700-4771` (`commercialBreak()` lines `4708-4732`, `rewardedBreak()` lines `4744-4769`)
  - `portal/pages/GamePlayer.js:1145-1200` (`intersectionObserver` vs `playtimeHeartbeat`)
  - `portal/pages/GamePlayer.js:1393-1438, 2608-2650, 3056-3070` (Couch HUD pause, ad break pause, and `handleVisibilityChange` fighting over `RESUME_GAME`)
- **Failure Execution Trace:**
  1. **Leaked 8s / 45s Unpause Timers (`nexora-sdk.js:4725, 4762`):** When `commercialBreak()` or `rewardedBreak()` receives `NEXORA_RESUME_GAME` (e.g. after 0.8s / 1.2s from `GamePlayer.js:2622, 2649`), `breakHandler` / `rewardHandler` resolves the Promise **without calling `clearTimeout()` on the 8,000ms / 45,000ms fallback timer**, and neither timer is registered in `this.activeTimeouts`! If the player pauses the game, enters Couch HUD, or switches tabs 5 seconds later, the leaked timer fires at `t = 8s` (or `45s`) and **spontaneously unpauses the RAF loop and resumes Web Audio in the background**!
  2. **Premature Reward Denial on Unrelated `RESUME_GAME` (`nexora-sdk.js:4708, 4744`):** Neither `breakHandler` nor `rewardHandler` checks `e.source === window.parent` or checks an ad-break correlation flag. If `IntersectionObserver` (`GamePlayer.js:1150`) or `visibilitychange` (`line 3067`) posts `NEXORA_RESUME_GAME` (with no `rewardGranted` field) during a rewarded break, `rewardHandler` consumes it and resolves `rewardGranted = false`.
  3. **Scroll-Pause Idle XP & Revshare Inflation (`GamePlayer.js:1146-1200`):** When the player scrolls down to read Reviews, `intersectionObserver` (`line 1151`) posts `PAUSE_GAME` to the iframe **without setting `this.isGamePaused = true`**, so `playtimeHeartbeat` (`line 1162`) continues awarding `ACTIVE_PLAY_MINUTE` XP, advancing daily quests, and incrementing `nexora_dev_ledger` revshare minutes while the game is paused off-screen! Conversely, scrolling back into view (`isVisible === true`) posts `RESUME_GAME` unconditionally even if Couch HUD (`_gamepadHudActive`) or an ad break (`breakTimeout`) had paused the game.
- **Blast Radius:** Pause/audio state machine, rewarded break fulfillment, and playtime XP/revshare accounting across all 50 games.
- **Minimal Patch Recommendation:**
  Store and `clearTimeout(timerId)` inside `breakHandler`/`rewardHandler` (and track in `this.activeTimeouts`), verify `e.source === window.parent && e.data.payload?.breakComplete === true` on break resume messages, and compute unified host pause state (`isTabHidden || isViewportScrolledOut || _gamepadHudActive || Boolean(breakTimeout)`) before sending `RESUME_GAME` or ticking `playtimeHeartbeat`.

---

### `P2-03` — `highScoreToastTimeout` Overwrite Leak, Lost Personal-Best XP on Fast Reload/Exit & Speedrun Split Timer Freeze Bug
- **Severity:** `P2 Medium`
- **Audit Dimension:** 4 (Async Lifecycle, Timers & State Machine Correctness)
- **Verified Locations:**
  - `portal/pages/GamePlayer.js:3043-3048` (`this.highScoreToastTimeout = setTimeout(...)`)
  - `portal/pages/GamePlayer.js:118, 1837, 1850, 1994, 2555-2566, 2703-2705` (Speedrun timer state & `speedrunPausedAccumulator` dead field)
- **Failure Execution Trace:**
  1. **Orphaned Timer & Double XP (`lines 3043-3048`):** `registerNewScore()` assigns `this.highScoreToastTimeout = setTimeout(..., 500)` without clearing any existing `this.highScoreToastTimeout`. When `NEXORA_LEVEL_COMPLETE` (`score: 500`) is followed within 500ms by `NEXORA_GAME_OVER` (`score: 600` — which uses a separate `_lastGameOverTime` debounce rather than `_lastScoreTime`), the first timer ID is overwritten and orphaned: it cannot be cancelled by `reloadGame()` or `unmount()` (`line 3090`), firing after navigation and double-awarding `XP_AWARDS.NEW_PERSONAL_BEST`.
  2. **Lost Personal-Best XP on Quick Reload/Exit:** Because `window.addPlayerXp(XP_AWARDS.NEW_PERSONAL_BEST)` sits *inside* the 500ms toast delay (`line 3045`) while `nexora_highscore_<id>` is committed synchronously (`line 2984`), clicking Reload or Back within 500ms of achieving a personal best cancels the timer and **permanently forfeits the XP** for that record threshold!
  3. **Speedrun Timer Permanently Frozen After First Death (`lines 2561, 2704`):** On `NEXORA_GAME_OVER` (`line 2704`), `this.speedrunFreezeTime` is latched and `speedrunRaf` stops. When the player retries in-game (`NEXORA_GAMEPLAY_START`, `lines 2555-2566`), `this.speedrunStartTime` updates **without clearing `this.speedrunFreezeTime = 0` or restarting `this.speedrunRaf`**, leaving the speedrun HUD permanently stuck on Round 1's time! Meanwhile, `this.speedrunPausedAccumulator` (`lines 118, 1837`) is dead code—pause duration is never subtracted from speedrun time.
- **Blast Radius:** Player XP progression accuracy and speedrun HUD timer (`GEMINI.md` Rule 11).
- **Minimal Patch Recommendation:**
  Award `XP_AWARDS.NEW_PERSONAL_BEST` synchronously in `registerNewScore()` (keeping only `showToast` inside a `clearTimeout`-guarded `this.highScoreToastTimeout` that checks `if (!this._isDisposed)`), and on `NEXORA_GAMEPLAY_START` reset `this.speedrunFreezeTime = 0` and re-kick `this.speedrunRaf` when `this.speedrunActive === true`.

---

### `P2-04` — Unbounded `StorageVault.memFallback` Heap Retention, Unbounded `NEXORA_SAVE_STATE` Writes, Stale Async `LOAD_STATE` Race & Unawaited `pruneOldReviews`
- **Severity:** `P2 Medium`
- **Audit Dimensions:** 2 (Storage Proxy Isolation & Quota Resilience) & 4 (Async Concurrency)
- **Verified Locations:**
  - `portal/utils/storageEngine.js:115-125, 153-188, 216-238, 326-344`
  - `portal/pages/GamePlayer.js:2779-2856` (`NEXORA_SAVE_STATE` & `NEXORA_LOAD_STATE` handlers)
- **Failure Execution Trace:**
  1. **Unbounded Heap Duplication & Dirty Fallback (`storageEngine.js:155`):** `StorageVault.set()` writes `this.memFallback.set(...)` unconditionally on every call—even when `this.db` is active—with zero byte/count eviction, retaining every save payload across all played games in parent RAM forever, and leaving uncommitted payloads in `memFallback` when `tx.onerror` / `tx.onabort` resolves `false`.
  2. **No Rate/Size/Structure Guard on `NEXORA_SAVE_STATE` (`GamePlayer.js:2780-2809`):** Unlike `NEXORA_GAME_XP` and `NEXORA_HIGHSCORE` (throttled to 1000ms), `NEXORA_SAVE_STATE` has no throttle, no payload byte cap prior to IndexedDB `store.put()`, accepts cyclic structured-clone objects (`const a = {}; a.self = a;`) and `state._version = Infinity` (`line 2789`), and never calls `_checkStorageQuota()` when `QuotaExceededError` occurs.
  3. **Stale Pre-Reload `NEXORA_LOAD_STATE` Injection (`GamePlayer.js:2814-2854`):** `NEXORA_LOAD_STATE` does not capture `this.sessionNonce` or `event.source` before awaiting `StorageVault.loadGameState()`. If `reloadGame()` runs while `IndexedDB` is reading, `dispatchLoaded()` posts the response into the *newly* created iframe using the *new* `this.sessionNonce`.
  4. **Prematurely Resolved `pruneOldReviews()` (`storageEngine.js:326-344`):** `async pruneOldReviews()` opens an asynchronous IDB `openCursor()` loop without returning a `Promise` bound to `tx.oncomplete`, resolving before any pruning occurs.
- **Blast Radius:** Parent browser memory footprint, IndexedDB storage quota health, and reload state isolation.
- **Minimal Patch Recommendation:**
  Only populate `memFallback` when `!this.db` (or on IDB fallback with bounded LRU size); enforce a `<= 512 KB` JSON-serializable object check and throttle on `NEXORA_SAVE_STATE` (sanitizing `Number.isSafeInteger(state._version)`); bind `const reqNonce = this.sessionNonce` in `NEXORA_LOAD_STATE` / `NEXORA_SAVE_STATE` callbacks (`if (this._isDisposed || this.sessionNonce !== reqNonce) return;`); and wrap `pruneOldReviews` in `new Promise` awaiting `tx.oncomplete`.

---

### `P2-05` — Protocol Drift (`NEXORA_SAVE_ACK` vs `NEXORA_SAVE_STATE_ACK`), Duplicate Ready Telemetry, Dead `this.saveState()`, and Gamepad Slot 2/3 Player-1 Key Hijack
- **Severity:** `P2 Medium`
- **Audit Dimension:** 5 (Protocol Drift & Contract Mismatches)
- **Verified Locations:**
  - `games/shared/protocol.js:6, 37-38, 56-61, 71-80`
  - `games/shared/nexora-sdk.js:2803, 3017, 3062, 3627, 3702-3806, 4513-4517, 4680-4686`
  - `portal/pages/GamePlayer.js:780, 1681-1685, 1705, 2405-2451, 2667, 2687, 2706, 2797, 2832, 2857`
- **Failure / Drift Execution Trace:**
  1. **Broken Storage ACK/Error Contract:** `protocol.js:56-58` defines `NEXORA_SAVE_STATE_ACK`, `NEXORA_SAVE_STATE_ERROR`, and `NEXORA_STORAGE_ERROR`. Instead, `GamePlayer.js:2797` sends `'NEXORA_SAVE_ACK'` only when `txId` is present—yet `nexora-sdk.js:2583` **never generates `txId`** and **has zero listeners** for `NEXORA_SAVE_ACK` or `NEXORA_SAVE_STATE_ACK`/`ERROR`, making save acknowledgement 100% dead code and hiding persistence failures from games.
  2. **7 Unregistered Wire Messages & Silent Drops:** Seven live message types (`NEXORA_SEED_SYNCHRONIZED`, `NEXORA_CANVAS_INTERACTION`, `NEXORA_TRIGGER_HAPTIC`, `NEXORA_BFCACHE_RESUMED`, `NEXORA_CHALLENGE_DATA`, `NEXORA_LOAD_STATE_RESPONSE`, `NEXORA_SYNTHETIC_KEY`) are absent from `protocol.js`. `NEXORA_BFCACHE_RESUMED` (`nexora-sdk.js:3062`) is silently dropped by `GamePlayer.js:2860`, and `NEXORA_CHALLENGE_DATA` (`GamePlayer.js:780, 2442`) is silently dropped by `nexora-sdk.js:3643`. Meanwhile, `PERF_METRICS`, `REQUEST_PERF_METRICS`, `HEARTBEAT_PING`, `HEARTBEAT_ACK`, and `createProtocolMessage()` in `protocol.js` are completely unused, and `nexora-sdk.js:3627` checks `typeof PORTAL_TO_GAME !== 'undefined'` which is always `false` in classic script iframes.
  3. **Duplicate Boot Ready Telemetry & Triple `CHALLENGE_INIT`:** `NexoraSDKClient.notifyReady()` (`nexora-sdk.js:4513-4517`) fires *both* `NEXORA_SDK_READY` and `NEXORA_GAME_READY` on startup, hitting the same `GamePlayer.js:2405-2451` handler twice—double-counting `analytics.trackGameReady()` on every game boot and sending `CHALLENGE_INIT` up to 3 times (counting `iframe.onload`), re-triggering `onChallenge` callbacks and resetting `Math.random` PRNG mid-boot.
  4. **Latent `this.saveState()` Typo (`nexora-sdk.js:3017`):** `pageHideHandler` (`e.persisted`) calls `this.saveState({ sessionSeed: this.seed, lastActive: Date.now() })`—a nonexistent method on `NexoraSDKClient` (caught and swallowed; if ever implemented as `NEXORA_SAVE_STATE`, it would overwrite the entire game save with `{ sessionSeed, lastActive }`!).
  5. **Gamepad Slots 2 & 3 Hijack Player 1 Controls (`GamePlayer.js:1681-1685, 1705` $\rightarrow$ `nexora-sdk.js:3805`):** `GamePlayer` dispatches `playerIndex: 2` and `3` for slots 2–3 (including on every controller disconnect when `e.gamepad.index` is absent or $\ge 2$). In `nexora-sdk.js:3805`, `const map = keyMaps[playerIndex] || keyMaps[0];` falls back to `keyMaps[0]`, routing Gamepads 2 & 3 onto Player 1's WASD + Space keys!
- **Blast Radius:** Protocol maintainability, analytics accuracy, multi-gamepad sessions, and storage error observability.
- **Minimal Patch Recommendation:**
  Consolidate all wire constants in `protocol.js`, align `NEXORA_SAVE_STATE_ACK` with optional `txId` support in `nexora-sdk.js`, deduplicate `trackGameReady` / `CHALLENGE_INIT` via a per-session `_hasTrackedReady` boolean on `GamePlayerView`, remove the broken `this.saveState(...)` call at `nexora-sdk.js:3017`, and guard `_synthesizeIndexedGamepadKeys` (`nexora-sdk.js:3805`) with `if (playerIndex !== 0 && playerIndex !== 1) return;`.

---

### `P3-01` — Shallow-Clone Nested Object Aliasing in `NexoraStorageEngine.get()`, Missing `webkitfullscreenchange` Listener & Unbounded `SLUG_BY_HASH_32` Map
- **Severity:** `P3 Low`
- **Audit Dimensions:** 2 (Cache Coherence), 3 (Challenge Registry), & 4 (Fullscreen Lifecycle)
- **Verified Locations:**
  - `games/shared/nexora-sdk.js:2508-2513, 2528-2531, 2617-2636` (1-level shallow `val.slice()` / `Object.assign({}, val)`)
  - `portal/pages/GamePlayer.js:1026-1035, 3153-3155` (`fullscreenchange` listener omits `webkitfullscreenchange` and `document.webkitFullscreenElement`)
  - `portal/utils/challengeManager.js:67-86, 302-304` (`SLUG_BY_HASH_32` grows without cap when arbitrary slugs are passed to `encodeBitPackToken` / `createChallengeUrl`)
- **Failure Execution Trace:**
  1. Mutating a nested property on an object returned by `NexoraSDK.storage.get('upgrades')` (e.g. `u.weapons.laser = 99`) mutates `this.memStore` and `this.map` in-place without calling `set()`, polluting subsequent saves.
  2. Safari/WebKit prefixes (`webkitRequestFullscreen` used at `GamePlayer.js:2038`) do not trigger `onFullscreenChanged` (`line 1026`), leaving `#ctrl-fs-btn` `aria-pressed` desynchronized.
  3. `registerSlugHash()` inserts arbitrary non-catalog slugs into module-global `SLUG_BY_HASH_32` without checking `GAMES_DATABASE` or bounding map size.
- **Blast Radius:** Minor nested-state mutation footgun, Safari fullscreen button label sync, and minor memory hygiene.
- **Minimal Patch Recommendation:**
  Use `structuredClone(val)` (with JSON fallback) for nested objects in `NexoraStorageEngine.get()` / `hydrate()`, bind/unbind `webkitfullscreenchange` alongside `fullscreenchange`, and restrict `SLUG_BY_HASH_32` registration to known `GAMES_DATABASE` slugs (or cap custom entries with a small FIFO limit).

---

## 3. Complete Protocol Drift Matrix (Dimension 5)

| Wire Message Type | In `protocol.js`? | Sent By | Handled By | Status / Drift Finding |
| :--- | :---: | :--- | :--- | :--- |
| `NEXORA_SDK_READY` / `NEXORA_GAME_READY` | Yes (`GAME_TO_PORTAL`) | `nexora-sdk.js:4514-4515` (both sent together) | `GamePlayer.js:2405-2451` | **Duplicate firing**: double-counts `trackGameReady` & re-sends `CHALLENGE_INIT` (`P2-05`). |
| `NEXORA_SAVE_STATE_ACK` | Yes (`PORTAL_TO_GAME:56`) | *Never sent* | *Never handled* | **Broken contract**: `GamePlayer.js:2797` sends `'NEXORA_SAVE_ACK'` instead; `nexora-sdk.js` sends no `txId` and handles neither (`P2-05`). |
| `NEXORA_SAVE_STATE_ERROR` / `NEXORA_STORAGE_ERROR` | Yes (`PORTAL_TO_GAME:57-58`) | *Never sent* | *Never handled* | **Dead constants**: Storage failures are never reported back to the game (`P2-05`). |
| `NEXORA_STATE_LOADED` / `NEXORA_LOAD_STATE` / `NEXORA_LOAD_STATE_RESPONSE` | First 2 Yes; 3rd **No** | `GamePlayer.js:2819-2836` (all 3 sent at once!) | `nexora-sdk.js:3647` (matches all 3!) | **Triple hydration bug**: runs `hydrate()` 3× per boot (`P0-03`). |
| `NEXORA_CHALLENGE_INIT` / `NEXORA_CHALLENGE_DATA` | 1st Yes; 2nd **No** | `GamePlayer.js:774-783, 2436-2445` (both sent) | `nexora-sdk.js:3643` (`CHALLENGE_INIT` only) | `NEXORA_CHALLENGE_DATA` is undocumented & silently dropped (`P2-05`). |
| `NEXORA_BFCACHE_RESUMED` | **No** | `nexora-sdk.js:3062` | *Silently dropped* (`GamePlayer.js:2860`) | Unhandled in `GamePlayer.js` (`P2-05`). |
| `NEXORA_SEED_SYNCHRONIZED` | **No** | `nexora-sdk.js:3175` | `GamePlayer.js:2667` | Live wire message missing from `protocol.js` (`P2-05`). |
| `NEXORA_CANVAS_INTERACTION` | **No** | `nexora-sdk.js:3073` | `GamePlayer.js:2687` | Live wire message missing from `protocol.js` (`P2-05`). |
| `NEXORA_TRIGGER_HAPTIC` | **No** | `nexora-sdk.js:4535` | `GamePlayer.js:2857` | Live wire message missing from `protocol.js` (`P2-05`). |
| `NEXORA_SYNTHETIC_KEY` | **No** | `TouchController` | `nexora-sdk.js:3654` | Live wire message missing from `protocol.js` (`P2-05`). |
| `NEXORA_PERF_METRICS` / `NEXORA_REQUEST_PERF_METRICS` | Yes (`protocol.js:37, 60`) | *Never sent* | *Never handled* | Dead protocol constants (`P2-05`). |
| `NEXORA_HEARTBEAT_PING` / `NEXORA_HEARTBEAT_ACK` | Yes (`protocol.js:38, 61`) | *Never sent* | *Never handled* | Dead protocol constants (`P2-05`). |

---

## 4. Test Suite Blind Spots Analysis (Dimension 6)

Every defect documented above currently passes `npm test`, `npm run test:mutation`, and Playwright suites (`100% GREEN`). Below are the exact missing assertions and structural test gaps across the 5 inspected test files:

### 1. `scripts/test-domain23-tamper.js`
- **Missing BitPack Seed Roundtrip Assertion (`lines 258-264` $\rightarrow$ missed `P0-04`):** Line `258` passes `seed = 'daily-seed-42'` into `encodeBitPackToken()`, and line `259` decodes `decodedBitPack`. Lines `260-264` assert `version`, `isVerified`, `status`, and `targetScore`, **never asserting `decodedBitPack.seed === seed` or PRNG parity**! `decodedBitPack.seed` was silently truncated to `'dail'`.
- **No End-to-End URL Parse $\rightarrow$ Verify Roundtrip (`lines 87-101, 354-360` $\rightarrow$ missed `P2-01`):** `parseChallengeFromUrl()` (`line 357`) is never piped into `verifyChallengeStatus()`, and `challenger = ""` or 25–64 char nicknames are never round-tripped through URL parsing, hiding the `64` vs `24` / `''` vs `'Arcade Rival'` signature mismatch.
- **No Omitted-Telemetry JSON v4 Challenge or Sub-Second Rate Test (`lines 133-160` $\rightarrow$ missed `P2-01`):** Only tests `durationMs: 1000` (`line 143`); never tests `durationMs === undefined` on high scores (`Number.MAX_SAFE_INTEGER`) or `durationMs` in `16..999ms` (`0.25s` vs `1.0s` floor divergence).
- **Zero Execution of IndexedDB `getOrCreateDeviceCryptoKey()` (`lines 163-175` $\rightarrow$ missed `P1-07`):** Runs in Node without `window.indexedDB`, causing `getOrCreateDeviceCryptoKey()` (`cryptoVerify.js:456-463`) to return `null` immediately at line `462`—leaving 0% coverage of IDB key generation, concurrent call races, and the 500ms timeout split-brain.
- **No Host `GamePlayerView.registerNewScore()` Boundary Testing (missed `P1-01`):** Never tests `registerNewScore()` against iframe-spoofed `durationMs` exceeding host uptime or `durationMs === 0`.

### 2. `tests/test-domain30-hydration-mute.js`
- **Benign-Only Storage Key Names (`lines 75, 229, 355` $\rightarrow$ missed `P0-01` & `P0-03`):** Only tests keys `{ coins, unlockedSkin, highScore, note, upgrades, bestScore }`. Adding `state: { stage: 2 }` or `has: true` / `set: 1` immediately reproduces both `P0-03` (sibling key wipe) and `P0-01` (`TypeError: this.map.has is not a function`).
- **Single Synthetic Hydration Event Instead of Real `GamePlayerView` `LOAD_STATE` Bridge (`lines 261-265` $\rightarrow$ missed `P0-03`):** Dispatches a single synthetic `NEXORA_LOAD_STATE_RESPONSE` in the VM rather than exercising `GamePlayer.js:2814-2840`, missing the triple `postMessage` hydration storm and Frame-0 write overwrite.
- **Zero `StorageVault` Split-Brain Coverage (missed `P0-02` & `P2-04`):** Never imports `portal/utils/storageEngine.js` or tests `loadGameState()` when `lsEnvelope` is newer (`lsTime > vaultTime`) with `lsSize <= vaultSize`.
- **Zero `QuotaExceededError` / `SecurityError` Fault Injection on Host `localStorage` (missed `P1-04`):** Injects `SecurityError` on the *iframe's* `localStorage` (`line 159`), never on the *parent's* `localStorage` during `GamePlayerView.init()` or `toggleMute()`.

### 3. `tests/test-domain34-audio-dsp.js`
- **No Muted User-Input Dispatch Loop (`lines 367-444` $\rightarrow$ missed `P1-05`):** Tests `sdk.setMute(true)` against `customCtx.resume()` (`line 419`), but never dispatches `keydown` / `pointerdown` capture events while `sdk.isMuted === true`, missing `_bindUnlock()` allocating 2 connected `AudioBufferSourceNode`s per input event onto a suspended `AudioContext`.
- **No-Op `removeEventListener` Stubs (`lines 348, 358` $\rightarrow$ missed `P1-05` & `P2-02`):** Stubs `window.removeEventListener: () => {}` and `document.removeEventListener: () => {}` without counting remaining listeners or pending `setTimeout`s after `sdk.destroy()`.

### 4. `tests/test-domain37-endurance-router.js` & `tests/test-router-domain2.js`
- **Synthetic Link Clicks Only — Zero `page.goBack()` Touch Navigation (`test-domain37:90-99, 150-158` $\rightarrow$ missed `P1-06`):** Navigates exclusively via synthetic `<a data-link>.click()`, never calling `await page.goBack()` in a touch context (`hasTouch: true`), completely missing `_installSessionHistoryTrap()`'s infinite `pushState` Back-button trap.
- **Inline Mock Views in Router Tests (`test-router-domain2.js:255-275` $\rightarrow$ missed `P2-02`, `P2-03`):** Tests `Router` only with trivial inline `ViewA`/`ViewB`/`ViewC` classes rather than `GamePlayerView`'s async `unmount()`, `IntersectionObserver` scroll-pause vs `playtimeHeartbeat`, or `highScoreToastTimeout` overwrite races.

---

## 5. Recommended Remediation Sequence

1. **Immediate Wave 1 (`P0` Data Loss, Crash & Determinism Fixes):**
   - Remove `Object.assign(this.map, this.memStore)` in `games/shared/nexora-sdk.js:2403, 2488, 2628` (`P0-01`).
   - Fix `StorageVault.loadGameState()` comparator to strict lexicographic order (`updatedAt` $\rightarrow$ `version` $\rightarrow$ `size`) in `portal/utils/storageEngine.js:294` (`P0-02`).
   - Fix envelope detection in `nexora-sdk.js:2473, 2614`, emit a single `STATE_LOADED` message in `GamePlayer.js:2819`, and preserve pre-hydration dirty keys (`P0-03`).
   - Encode full 32-bit seed hash in BitPack V5 bytes `[17..20]` (`seed-<hex8>`) and align empty-seed hashing between `challengeManager.js` and `nexora-sdk.js` (`P0-04`).
2. **Immediate Wave 2 (`P1` Security Boundary, Lifecycle & UX Fixes):**
   - Clamp `registerNewScore()` `durationMs` to host monotonic uptime and remove `durationMs > 0` bypass (`P1-01`).
   - Harden `_initOriginAndSecurity()` (`window.location.origin !== 'null'` precedence, reject invalid URLs) & validate `NEXORA_SCREENSHOT_CAPTURED` `dataUrl` allowlist + null `contentWindow` source check (`P1-02`, `P1-03`).
   - Wrap all `GamePlayer.js` `localStorage` calls in `try/catch` (`P1-04`), fix `NativeAudioEngine._bindUnlock()` muted leak + listener teardown (`P1-05`), remove `_installSessionHistoryTrap()` (`P1-06`), and add promise deduplication + timeout guard to `getOrCreateDeviceCryptoKey()` (`P1-07`).
3. **Wave 3 (`P2`/`P3` Hardening & Regression Suite Expansion):**
   - Resolve `P2-01`..`P2-05` & `P3-01` and add targeted regression assertions across `test-domain23-tamper.js`, `test-domain30-hydration-mute.js`, `test-domain34-audio-dsp.js`, and `test-domain37-endurance-router.js`.

---

## 6. Post-Fix Verification Addendum (Stage A + Option A Delta Re-Audit)

**Re-Audit Verdict:** **`ALL 17 VERIFIED FIXED`** (`4/4 P0`, `7/7 P1`, `5/5 P2`, `1/1 P3` resolved at root cause, including the Stage B Option A pre-hydration partial-save merge delta; `0` residual P0/P1/P2/P3 defects; `0` production/test mutations by reviewer).

| ID | Verdict | Verified Production & Test `File:Line` | Residual Risk / Gap |
| :--- | :---: | :--- | :--- |
| **`P0-01`** | **VERIFIED FIXED** | `games/shared/nexora-sdk.js:2441, 2452-2456, 2592, 2728`; `tests/test-domain30-hydration-mute.js:427-458`; `tests/test-domain34-audio-dsp.js:545-556` | None — all `Object.assign(this.map, this.memStore)` calls replaced with `Map.prototype.set` loop (`_syncMapFromMemStore()`). |
| **`P0-02`** | **VERIFIED FIXED** | `portal/utils/storageEngine.js:12-24, 325-341`; `tests/test-domain30-hydration-mute.js:494-571` | None — strict lexicographic precedence (`updatedAt` $\rightarrow$ `version` $\rightarrow$ `size` tie-breaker) prevents stale IDB rollbacks. |
| **`P0-03`** | **VERIFIED FIXED** | `games/shared/nexora-sdk.js:2424-2425, 2470-2495, 2674-2735`; `portal/pages/GamePlayer.js:130, 1929, 2906-3094, 3369`; `tests/test-domain30-hydration-mute.js:460-491, 573-648`; `tests/test-domain34-audio-dsp.js:585-610` | None — strict `{ state, updatedAt\|version }` envelope detection, single `STATE_LOADED` serialized behind `_saveStateChain`, immediate pre-hydration `partial: true` (`dirtyKeys`/`deletedKeys`) dispatch with prototype-safe (`safeKeyList`) coalesced host merge preserving `>8 KB` & sibling keys, and full post-hydration snapshot flush. |
| **`P0-04`** | **VERIFIED FIXED** | `portal/utils/challengeManager.js:122-139, 227-228, 248, 326-327`; `scripts/test-domain23-tamper.js:316-357` | None — full 32-bit `Uint32BE` `hashSeed32` written to BitPack V5 `[17..20]` and decoded as `seed-<hex8>` with bit-exact `NexoraSDK` `Mulberry32` parity. |
| **`P1-01`** | **VERIFIED FIXED** | `portal/pages/GamePlayer.js:113, 1934, 3132-3166`; `tests/test-domain30-hydration-mute.js:729-749` | None — `durationMs` clamped to host monotonic `_bootPerfNow + 250ms`, `durationMs > 0` rate bypass removed, and `300Hz + 120` tick density enforced. |
| **`P1-02`** | **VERIFIED FIXED** | `games/shared/nexora-sdk.js:3257-3291, 3734-3752, 4652-4678`; `tests/test-domain34-audio-dsp.js:545-583` | None — non-`'null'` `window.location.origin` pinned unconditionally, invalid `?origin=*` fails closed to `'null'`, framed `null`/foreign `source` & empty `origin` rejected, and `_postToParent` spreads payload before canonical headers. |
| **`P1-03`** | **VERIFIED FIXED** | `portal/pages/GamePlayer.js:2460-2463, 2733-2742`; `tests/test-domain30-hydration-mute.js:793-821` | None — non-null `cw` check prevents `null === null` match; screenshot `dataUrl` restricted to `<= 4 MB` base64 `webp\|png\|jpeg`. |
| **`P1-04`** | **VERIFIED FIXED** | `portal/pages/GamePlayer.js:154-190, 804-806, 838-845, 932-937, 1272-1307, 1828-1894, 2427`; `tests/test-domain30-hydration-mute.js:649-722` | None — `_safeStorage*` / `_safeJsonParse` + `Array.isArray` guards keep `init()` and `toggleMute()` functional under `QuotaExceededError` / `SecurityError`. |
| **`P1-05`** | **VERIFIED FIXED** | `games/shared/nexora-sdk.js:340-393, 1104-1120, 3178-3207, 3623, 5012-5020, 5058-5061`; `tests/test-domain34-audio-dsp.js:481-501` | None — `_bindUnlock` short-circuits while muted/paused/destroyed, binds only `window`, and `destroy()` detaches all capture/visibility listeners (with `{ capture: true }`) and clears `_nexoraMuteTimer`. |
| **`P1-06`** | **VERIFIED FIXED** | `portal/pages/GamePlayer.js:775-807, 3337-3401`; `tests/test-domain37-endurance-router.js:213-250` | None — `_installSessionHistoryTrap()` removed; real Chromium touch `page.goBack()` verified exiting on first Back press. |
| **`P1-07`** | **VERIFIED FIXED** | `portal/utils/cryptoVerify.js:32, 455-584`; `portal/pages/GamePlayer.js:126, 2364-2369, 3246-3255`; `scripts/test-domain23-tamper.js:526-643` | None — `deviceKeyInitPromise` memoization, `db.onversionchange` + `closeDb()`, `activePutTx.abort()` + `if (settled)` split-brain guard, and awaited `_pendingScoreSealPromise` in `_openShareModal()`. |
| **`P2-01`** | **VERIFIED FIXED** | `portal/utils/cryptoVerify.js:803-812, 882-884, 909, 1010-1012, 1024`; `portal/utils/challengeManager.js:368, 466, 569`; `games/shared/nexora-sdk.js:98-125, 2979-3008, 4758-4771`; `scripts/test-domain23-tamper.js:252-267, 466-483`; `tests/test-domain27-challenge.js:169-175` | None — unified `24`-char `'Arcade Rival'` canonicalization, `MISSING_DURATION` enforcement for `score > 0`, `0.25s` rate floor, post-MAC `EXPIRED` ordering, surrogate/BiDi digest parity, and $O(1)$ 2,048-slot `_pogRing`. |
| **`P2-02`** | **VERIFIED FIXED** | `games/shared/nexora-sdk.js:4873-4941`; `portal/pages/GamePlayer.js:192-227, 1259-1271, 2673-2722`; `tests/test-domain34-audio-dsp.js:503-543`; `tests/test-domain30-hydration-mute.js:822-833` | None — `_runAdBreak` clears/tracks fallback timers and validates `source`/`origin`/`nonce`/`breakComplete`, while `_isAnyPaused()` coordinates pause state & gates `playtimeHeartbeat`. |
| **`P2-03`** | **VERIFIED FIXED** | `portal/pages/GamePlayer.js:229-258, 2633-2639, 2780-2782, 3308-3321`; `tests/test-domain30-hydration-mute.js:750-791` | None — synchronous `NEW_PERSONAL_BEST` XP award, `clearTimeout`-guarded toast with `_isDisposed` check, and pause-aware speedrun timer reset on `GAMEPLAY_START`. |
| **`P2-04`** | **VERIFIED FIXED** | `portal/utils/storageEngine.js:10, 35-53, 190-231, 373-400`; `portal/pages/GamePlayer.js:130, 1929, 2856-3094, 3369`; `tests/test-domain30-hydration-mute.js:605-648` | None — 64-entry LRU `memFallback` used strictly when `!this.db`, `<= 512 KB` pre- & post-merge non-cyclic save validation + `200ms` partial/full coalescing throttle + `_saveStateChain` serialization + nonce/dispose guards, and transaction-awaited `pruneOldReviews()`. |
| **`P2-05`** | **VERIFIED FIXED** | `games/shared/protocol.js:31-34, 57, 61, 63, 67`; `portal/pages/GamePlayer.js:881, 2495-2520, 2870, 3095-3108`; `games/shared/nexora-sdk.js:2482-2510, 3153, 3809-3813, 3941`; `tests/test-domain30-hydration-mute.js:834-857` | None — all live wire types registered in `protocol.js`, `SAVE_STATE_ACK`/`ERROR` wired with `txId`, `trackGameReady`/`CHALLENGE_INIT` deduplicated, dead `saveState()` removed, and Gamepad 2/3 WASD hijack blocked. |
| **`P3-01`** | **VERIFIED FIXED** | `games/shared/nexora-sdk.js:2458-2468, 2613, 2629, 2716`; `portal/pages/GamePlayer.js:1137, 1146, 3420`; `portal/utils/challengeManager.js:68-104`; `scripts/test-domain23-tamper.js:393-404`; `tests/test-domain34-audio-dsp.js:558-560` | None — `_deepClone()` prevents nested state aliasing, `webkitfullscreenchange` bound/unbound cleanly, and `SLUG_BY_HASH_32` caps non-catalog slugs at 128 FIFO while preserving catalog slugs. |
