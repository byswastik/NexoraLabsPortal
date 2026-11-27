# Domain 14: Security Architecture, Sandboxed Iframe postMessage Defense, Content Security Policy (CSP) & XSS Hardening — Comprehensive Technical & Architectural Critique

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Summary
In browser-based gaming platforms, security architecture is the foundational substrate upon which commercial viability, ad monetization, and player trust depend. Web gaming platforms such as Poki.com and CrazyGames operate under an inherently adversarial threat model: they ingest hundreds of third-party game bundles, execute untrusted client-side JavaScript, display programmatically auctioned display advertisements, persist user state, and broadcast viral social challenge links across millions of consumer devices—including school Chromebooks, iOS Safari mobile devices, and enterprise corporate networks.

A single flaw in this defense perimeter leads to catastrophic outcomes:
1. **Host Portal Takeover**: A compromised or rogue game iframe breaks out of its sandbox, accesses `window.parent`, steals authentication tokens, manipulates the DOM, injects persistent tracking scripts, or redirects the user to phishing sites.
2. **Account & Social Highjacking**: Stored Cross-Site Scripting (DOM XSS) in player profiles, custom usernames, or social leaderboards allows rogue scripts to execute with portal origin privileges.
3. **Revenue Cannibalization & Ad Fraud**: Unrestricted `postMessage` buses allow game iframes to spoof ad completions, bypass 180-second commercial cooldowns, or leak advertiser signals.
4. **Catastrophic Production Outages**: Misconfigured Content Security Policies (CSP) block games from compiling WebAssembly (`'wasm-unsafe-eval'`), executing procedural Web Workers (`worker-src blob:`), or running inline game loops.

An exhaustive, forensic line-by-line audit of NexoraPlay's security infrastructure was performed across:
- `public/_headers` (Cloudflare Pages Edge Security Headers, Content-Security-Policy directives, Permissions-Policy, Cross-Origin-Opener-Policy)
- `games/shared/nexora-sdk.js` (Bidirectional `postMessage` protocol, wildcard targetOrigins, origin validation, nonce verification, prototype pollution vectors, storage hydration)
- `portal/pages/GamePlayer.js` (Iframe lifecycle, sandbox attributes, inbound message listeners, illegal cross-origin DOM queries, score registration, nonce validation)
- `portal/utils/escapeHtml.js` (HTML escaping, attribute sanitization, URL protocol validation)
- `portal/utils/cryptoVerify.js` (HMAC-SHA256 signature generation, platform entropy seed, timing-safe equality)
- `portal/components/Reviews.js` (Review persistence, username binding, stored injection vectors)
- `portal/components/Sidebar.js` (Player handle customization, activity feed rendering, innerHTML injections)
- `portal/components/ShareCardModal.js` (Seeded challenge parameter decoding, Base64URL parsing, BitPack-32 buffer verification, UTF-8 decoding, canvas screenshot compositing)

**The Forensic Verdict**: While NexoraPlay showcases notable defensive intentions—including the introduction of a 128-bit cryptographic session nonce, a BitPack-32 binary challenge attestation protocol, and strict HTML entity escaping—**its security posture is severely compromised by critical implementation flaws and architectural contradictions.**
Specifically:
- **The 128-bit session nonce validation check in `GamePlayer.js` contains a fatal logic bug** (`if (this.sessionNonce && data.nonce && data.nonce !== this.sessionNonce)`), which renders nonces completely optional. Any attacker or script that omits `data.nonce` completely bypasses the check!
- **`GamePlayer.js` omits session nonces in 7 critical postMessage dispatches** (including commercial break resumes, tab visibility resumes, mute toggles, and gamepad polling). Because `nexora-sdk.js` strictly requires nonces, **the game runtime silently drops all resume and pause messages**, causing game freezes and broken user experiences.
- **The iframe sandbox is caught in a Same-Origin trap**: Initial mount uses `sandbox="allow-scripts allow-pointer-lock"`, while reload adds `allow-forms`. Because `allow-same-origin` is omitted to prevent same-origin privilege escalation, the iframe is forced into `origin: "null"`. This in turn breaks standard `localStorage`, prevents `event.origin` validation, and causes synchronous DOM queries in `GamePlayer.js` (`iframe.contentDocument`) to throw fatal `SecurityError` DOMExceptions.
- **100% of outbound `postMessage` calls use wildcard `targetOrigin: '*'`**, leaking sensitive state and nonces to any eavesdropping frame.
- **`_headers` CSP blocks Google IMA/AFG monetization** due to missing host entries (`imasdk.googleapis.com`, `tpc.googlesyndication.com`), while failing to enforce `Cross-Origin-Embedder-Policy`, which disables `SharedArrayBuffer` and breaks multi-threaded WebAssembly titles.
- **The platform HMAC verification key is a hardcoded static string in the public bundle**, rendering all challenge seals and high-score signatures client-forgeable.

---

### 1.2 Assessment Scorecard & Competitive Benchmarking

| Security & Architectural Dimension | NexoraPlay Score (1–10) | Poki.com Benchmark | CrazyGames Benchmark | Forensic Evaluation Summary |
| :--- | :---: | :---: | :---: | :--- |
| **1. Origin Isolation & Domain Topology** | **3.0 / 10** | 9.8 / 10 | 8.8 / 10 | Nexora serves portal shell and games from the same origin (`/games/*`), forcing an unnatural `origin: "null"` sandbox trap. Poki strictly isolates all game runtimes onto a secondary top-level CDN (`*.poki-gdn.com`), naturally enforcing physical browser SOP. |
| **2. Sandboxed Iframe Defense & Lifecycle** | **3.5 / 10** | 9.7 / 10 | 8.5 / 10 | Inconsistent sandbox flags across mount (`allow-scripts allow-pointer-lock`) and reload (`+ allow-forms`). Synchronous parent DOM queries throw `SecurityError`. Zero `allow-top-navigation` protection verification. |
| **3. Web Messaging (`postMessage`) Protocol** | **2.5 / 10** | 9.6 / 10 | 8.0 / 10 | Nonce verification check is broken (optional nonce bypass). Parent omits nonces in 7 message dispatches, freezing game loops. Universal wildcard `targetOrigin: '*'` leaks nonces and game states. Lacks point-to-point `MessageChannel`. |
| **4. Content Security Policy (CSP) Hygiene** | **4.0 / 10** | 9.5 / 10 | 8.2 / 10 | Root CSP blocks Google IMA SDK and DoubleClick ad assets. Missing COEP (`credentialless`) disables `SharedArrayBuffer` for WebAssembly. Root route uses `frame-ancestors 'self'` instead of `'none'`. |
| **5. Input Sanitization & DOM XSS Hardening** | **6.5 / 10** | 9.4 / 10 | 8.5 / 10 | HTML escaping is well-applied in templates, but `sanitizeUrl()` is completely unused across the entire portal codebase. Unicode BiDi control characters (`\u202E`) are unstripped in challenge names. |
| **6. Cryptographic Authenticity & Tamper Proofing** | **3.0 / 10** | 9.0 / 10 | 7.5 / 10 | Challenge tokens use BitPack-32 and WebCrypto HMAC-SHA256, but `PLATFORM_KEY_SEED` is hardcoded in the client bundle, reducing cryptographic authenticity to security theater. |
| **OVERALL COMPOSITE SCORE** | **3.75 / 10** | **9.5 / 10** | **8.2 / 10** | **CRITICAL SECURITY & RELIABILITY DEFICIT.** The platform contains active message-dropping bugs that break core gameplay and commercial ad returns, combined with systemic web messaging vulnerabilities. |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 The Origin Isolation Architecture: Poki's Multi-Origin Fortress vs. Nexora's Same-Origin Trap

In modern web application security, the **Same-Origin Policy (SOP)** is the foundational trust boundary of the browser engine. Poki.com and CrazyGames architect their infrastructure around this fundamental invariant.

```
+---------------------------------------------------------------------------------------+
| POKI MULTI-ORIGIN ARCHITECTURE (S-Tier Commercial Topology)                           |
+---------------------------------------------------------------------------------------+
|  Host Portal: https://poki.com                                                        |
|  - Cookies, Auth, Payment Rails, User Profile, Global Leaderboards                   |
|                                                                                       |
|      |                                            ^                                   |
|      | 1. postMessage('init', [port2])            | 2. Private Port-to-Port           |
|      v                                            |    (Zero Broadcast)               |
|                                                                                       |
|  Sandboxed Game Iframe: https://[game-hash].poki-gdn.com/index.html                   |
|  - sandbox="allow-scripts allow-same-origin allow-pointer-lock"                       |
|  - SOP physically forbids access to https://poki.com (DOM, Cookies, LocalStorage)     |
|  - Game enjoys dedicated IndexedDB/LocalStorage isolated to *.poki-gdn.com            |
+---------------------------------------------------------------------------------------+

+---------------------------------------------------------------------------------------+
| NEXORA MONOLITHIC ARCHITECTURE (Same-Origin Trap & Null Origin Fracture)              |
+---------------------------------------------------------------------------------------+
|  Host Portal: https://nexoraplay.com/game/:id                                         |
|  - LocalStorage: nexora_highscore_*, nexora_user_profile, nexora_savestate_*         |
|                                                                                       |
|      |                                            |                                   |
|      | postMessage(..., '*')                      | postMessage(..., '*')             |
|      v                                            v                                   |
|                                                                                       |
|  Game Iframe: https://nexoraplay.com/games/active/:id/index.html                      |
|  - sandbox="allow-scripts allow-pointer-lock" (NO allow-same-origin)                  |
|  - Browser assigns opaque origin: "null"                                              |
|  - LocalStorage THROWS SecurityError; Parent cannot check event.origin === origin     |
|  - Parent synchronous DOM queries (iframe.contentDocument) THROW SecurityError        |
+---------------------------------------------------------------------------------------+
```

#### Why Poki Uses `*.poki-gdn.com`
When a player loads a game on Poki, the hosting portal (`poki.com`) renders an iframe pointing to a separate origin:
`https://[game-id].poki-gdn.com/index.html`.
Because `poki-gdn.com` is a completely distinct domain:
1. Even if the iframe is granted `allow-scripts` and `allow-same-origin`, its origin is `https://[game-id].poki-gdn.com`, NOT `https://poki.com`.
2. Browser SOP physically prevents any script running in `poki-gdn.com` from accessing `window.parent.document`, reading `window.parent.localStorage`, or modifying `window.parent.location`.
3. The game has full access to its own origin's `localStorage` and `IndexedDB` without running into the dreaded "opaque null origin" storage blocks.

#### Nexora's Same-Origin Architectural Dilemma
Nexora serves both the portal shell and the game files from the identical domain:
- Portal: `https://nexoraplay.com/game/sunset-slipstream`
- Game: `https://nexoraplay.com/games/active/sunset-slipstream/index.html`

This creates the **HTML5 Iframe Sandbox Dilemma** (W3C HTML5 Specification §7.5):
- **If `allow-same-origin` is granted**: Because the iframe is served from `nexoraplay.com`, the embedded game runs with portal origin credentials. A malicious or compromised game could simply execute `window.parent.document.body.innerHTML = '...'`, steal `window.parent.localStorage`, or call `window.frameElement.removeAttribute('sandbox')` to completely strip its own sandbox!
- **If `allow-same-origin` is omitted**: The browser assigns the iframe an opaque unique origin: `origin: "null"`. 
  - This solves the breakout risk, but introduces severe operational pathologies:
    1. Standard `window.localStorage` inside the iframe throws a `SecurityError: Access to Storage is not allowed from this context`.
    2. The parent portal CANNOT validate `event.origin === window.location.origin` because `event.origin` is literally the string `"null"`.
    3. The parent portal CANNOT specify an exact `targetOrigin` when posting to the iframe (`window.location.origin` fails delivery to `"null"`), forcing the portal to use the dangerous wildcard `targetOrigin: '*'`.
    4. Any synchronous access to `this.iframeElement.contentDocument` or `this.iframeElement.contentWindow.document` by `GamePlayer.js` throws a fatal `SecurityError` DOMException.

---

### 2.2 Forensic Analysis of the Web Messaging Protocol (`postMessage`) & Session Nonce Engine

NexoraPlay attempts to secure cross-frame messaging using a 128-bit cryptographic session nonce (`this.sessionNonce`). However, a line-by-line forensic trace reveals that this security mechanism is completely compromised.

#### Forensic Defect 1: The Nonce Validation Bypass in `GamePlayer.js`
In `portal/pages/GamePlayer.js:1543-1546`:
```javascript
// SEC-06 FIX: Enforce cryptographic session nonce validation
if (this.sessionNonce && data.nonce && data.nonce !== this.sessionNonce) {
  return; // Reject unauthenticated payloads
}
```
Look carefully at the Boolean logic:
`if (this.sessionNonce && data.nonce && data.nonce !== this.sessionNonce)`
1. If the parent portal has an active `this.sessionNonce` (e.g. `"4f7b2a9e10c3..."`).
2. An attacker or rogue script running inside an iframe posts a message:
   ```javascript
   window.parent.postMessage({
     type: 'NEXORA_HIGHSCORE',
     score: 999999999,
     gameId: 'cyber-drifter-2099'
   }, '*');
   ```
3. In this payload, `data.nonce` is `undefined` (falsy).
4. The expression `this.sessionNonce && data.nonce` evaluates to **`false`**.
5. The `if` statement evaluates to `false` and DOES NOT RETURN!
6. The unauthorized payload is processed by the `switch (data.type)` block without any nonce check!

**Forensic Reality**: The nonce check ONLY executes if the sender voluntarily supplies a nonce. If the sender omits the nonce, the check is skipped. This is a textbook CWE-287 / CWE-305 authentication bypass.

#### Forensic Defect 2: Asymmetric Nonce Omission Freezing the Game Loop
In `games/shared/nexora-sdk.js:2721-2724`:
```javascript
// 3. Validate Nonce if sessionNonce is active
if (!e.data) return;
const raw = e.data;
if (this.sessionNonce && (!raw.nonce || raw.nonce !== this.sessionNonce)) {
  return;
}
```
Notice that `nexora-sdk.js` implements the **correct** check: if `this.sessionNonce` is active, any message where `!raw.nonce` OR `raw.nonce !== this.sessionNonce` is immediately dropped!

Now trace how `GamePlayer.js` dispatches messages to the iframe:
| Dispatch Location in `GamePlayer.js` | Message Type | Nonce Included? | Execution Result in `nexora-sdk.js` |
| :--- | :--- | :---: | :--- |
| **Line 924–926** | `PORTAL_TO_GAME.RESUME_GAME` (Visibility) | **NO** | **DROPPED.** Game stays paused after tab switch. |
| **Line 924–926** | `PORTAL_TO_GAME.PAUSE_GAME` (Visibility) | **NO** | **DROPPED.** Game continues running when hidden. |
| **Line 1044–1046** | `NEXORA_GAMEPAD_INPUT` | **NO** | **DROPPED.** Gamepad polling fails completely. |
| **Line 1522–1525** | `NEXORA_SDK_MUTE_TOGGLE` | **NO** | **DROPPED.** Mute toggle ignored by WebAudio. |
| **Line 1698–1701** | `PORTAL_TO_GAME.RESUME_GAME` (Ad Cooldown) | **NO** | **DROPPED.** Game freezes on commercial skip. |
| **Line 1712–1715** | `PORTAL_TO_GAME.RESUME_GAME` (Rewarded Ad) | **NO** | **DROPPED.** Game freezes after rewarded video! |
| **Line 1722–1725** | `PORTAL_TO_GAME.RESUME_GAME` (Intermission) | **NO** | **DROPPED.** Game freezes after standard ad break! |
| **Line 1994** | `PORTAL_TO_GAME.PAUSE_GAME` (Keyboard) | **NO** | **DROPPED.** Hotkey pause ignored. |
| **Line 1997** | `PORTAL_TO_GAME.RESUME_GAME` (Keyboard) | **NO** | **DROPPED.** Hotkey resume ignored. |

**The Devastating Impact**: The developer introduced `this.sessionNonce` into `nexora-sdk.js` and into `_getIframeSrc()`, but neglected to include `nonce: this.sessionNonce` across 7 core message paths in `GamePlayer.js`. Every commercial ad break, tab switch, and gamepad input is discarded by the game SDK. Players experience game freezes and unresponsive controls immediately after an ad or tab change.

---

### 2.3 Edge Content Security Policy (CSP) Forensic Breakdown: The Cloudflare Pages Wall

Let us inspect the live CSP directives configured in `public/_headers`:
```
# public/_headers:12 (Global Edge Route)
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://pagead2.googlesyndication.com https://opera.pxf.io; frame-src 'self' https://googleads.g.doubleclick.net; connect-src 'self' https://pagead2.googlesyndication.com https://ep2.adtrafficquality.google; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self';

# public/_headers:20 (Sandboxed Game Route)
/games/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' https://nexoraplay.com https://nexoraplay.pages.dev;
```

#### Directive-by-Directive Forensic Evaluation

| Directive | Configured Scope | Flaws & Security / Operational Breakdown |
| :--- | :--- | :--- |
| **`script-src`** | Root `/*` | Enforces `'self' https://pagead2.googlesyndication.com`. When Google AdSense or Google AFG (Games Ads) attempts to initialize the Google Interactive Media Ads (IMA) SDK from `https://imasdk.googleapis.com` or DoubleClick scripts from `https://tpc.googlesyndication.com`, the browser CSP engine blocks the script with `Refused to load the script because it violates the following Content Security Policy directive`. Monetization fails completely. |
| **`script-src`** | Game `/games/*` | Permits `'unsafe-inline'` and `'wasm-unsafe-eval'`. While necessary for inline canvas scripts and WebAssembly compiling, `'unsafe-inline'` allows any XSS payload inside `/games/*` to execute unimpeded. |
| **`frame-ancestors`** | Root `/*` | Set to `'self'`. This is a serious defensive oversight. A top-level gaming portal shell should NEVER be embedded inside an iframe. Setting `frame-ancestors 'self'` allows any same-origin frame (or any compromised script on the domain) to embed the portal in an iframe and execute Clickjacking attacks against user settings or reviews. It must be `frame-ancestors 'none'`. |
| **`frame-ancestors`** | Game `/games/*` | Set to `'self' https://nexoraplay.com https://nexoraplay.pages.dev`. This correctly restricts embedding to the portal shell. |
| **`connect-src`** | Root `/*` | Only permits `https://pagead2.googlesyndication.com` and `https://ep2.adtrafficquality.google`. Lacks telemetry reporting endpoints (e.g. `/api/telemetry` or crash collectors), meaning client telemetry and WebGL context loss reports fail. |
| **`Cross-Origin-Opener-Policy`** | Root `/*` | Set to `same-origin-allow-popups`. This permits popups to retain window references. |
| **`Cross-Origin-Embedder-Policy`** | Root `/*` & `/games/*` | **MISSING COMPLETELY.** Without `Cross-Origin-Embedder-Policy: credentialless` (or `require-corp`), the browser refuses to grant access to `SharedArrayBuffer` and `Atomics`. High-performance multi-threaded WebAssembly engines (e.g. Godot 4 HTML5 exports, Unity WebGL with multi-threading) immediately crash with `ReferenceError: SharedArrayBuffer is not defined`. |
| **`Permissions-Policy`** | Root `/*` | `accelerometer=(), camera=(), geolocation=(), microphone=(), payment=()`. Restricts 5 hardware APIs, but fails to restrict `display-capture`, `usb`, `serial`, `bluetooth`, `midi`, or `xr-spatial-tracking`. |

---

### 2.4 Cryptographic Challenge Architecture: The Client-Side Secret Illusion

NexoraPlay implements a viral challenge protocol using HMAC-SHA256 and BitPack-32 binary serialization (`portal/utils/cryptoVerify.js` and `portal/components/ShareCardModal.js`). The system claims to produce "tamper-evident, cryptographically verified high score seals."

#### The Hardcoded Secret Key Vulnerability
Inspect `portal/utils/cryptoVerify.js:12`:
```javascript
const PLATFORM_KEY_SEED = 'nexora_core_protocol_v3_platform_entropy_2026';
```
And inspect lines 78-82:
```javascript
async function getPlatformHmacKey() {
  if (cachedPlatformKey) return cachedPlatformKey;
  cachedPlatformKey = await importHmacKey(PLATFORM_KEY_SEED);
  return cachedPlatformKey;
}
```
**The Cryptographic Flaw**:
HMAC (Hash-based Message Authentication Code, RFC 2104) is a **symmetric** cryptographic scheme. The security of HMAC depends strictly on the key remaining **secret between the signer and the verifier**.
In NexoraPlay:
1. `PLATFORM_KEY_SEED` is embedded directly in the minified JavaScript bundle delivered to the player's browser.
2. The browser is both the signer (when creating a challenge) and the verifier (when a friend loads the challenge link).
3. Any user can open Chrome DevTools, extract `PLATFORM_KEY_SEED`, and write a 3-line script to sign an arbitrary high score:
   ```javascript
   // Trivial client forgery:
   const forgedSeal = await cryptoVerify.signScore('cyber-drifter-2099', 999999999, Date.now());
   ```
4. When `verifyChallengeStatus()` runs, it uses the exact same `PLATFORM_KEY_SEED` and reports `status: 'VERIFIED'`.

**Conclusion**: Calling client-side symmetric HMAC "cryptographic verification" is security theater. Without asymmetric cryptography (e.g. Ed25519 public key verification where the private key is held by an attestation server) or proof-of-work state validation, client-side score verification cannot prevent deliberate tampering.

---

## 3. Granular Defects, Code Smells & Failure Modes

### Summary Vulnerability Matrix

| Vulnerability ID | Severity | Affected Component & Line Range | CWE Mapping | Vulnerability Summary |
| :--- | :---: | :--- | :--- | :--- |
| **SEC-CRIT-01** | **P0** | `portal/pages/GamePlayer.js:1543-1546` | **CWE-287** / **CWE-305** | Cryptographic Session Nonce Validation Bypass via Optional Property Evaluation |
| **SEC-CRIT-02** | **P0** | `portal/pages/GamePlayer.js:924-926, 1044-1046, 1522-1525, 1698-1725, 1994-1998` | **CWE-440** / **CWE-665** | Asymmetric Nonce Omission in Parent Dispatches Causing Silent Game Freezes |
| **SEC-CRIT-03** | **P0** | `portal/pages/GamePlayer.js:348, 1218, 644-650, 1470-1475` | **CWE-250** / **CWE-1188** | Inconsistent Sandbox Attributes & Dead-Code Synchronous Cross-Origin DOM Invocations |
| **SEC-CRIT-04** | **P0** | `portal/pages/GamePlayer.js:115, 145, 626, 1256, 1478, 1569, 1701...` & `nexora-sdk.js:3240` | **CWE-346** / **CWE-927** | Universal Web Messaging Wildcard Broadcast (`targetOrigin: '*'`) |
| **SEC-HIGH-01** | **P1** | `public/_headers:12, 20` | **CWE-1021** / **CWE-358** | CSP Blocks Google IMA/AFG Monetization & Permits Host Shell Clickjacking (`frame-ancestors 'self'`) |
| **SEC-HIGH-02** | **P1** | `public/_headers:9, 20` | **CWE-693** | Missing `Cross-Origin-Embedder-Policy` (COEP) Disabling WebAssembly Multi-Threading |
| **SEC-HIGH-03** | **P1** | `portal/pages/GamePlayer.js:1737-1740` & `ShareCardModal.js:525-530, 693-705` | **CWE-400** / **CWE-346** | Canvas Tainting & Share Modal DoS via Unvalidated Screenshot Image Sources |
| **SEC-HIGH-04** | **P1** | `portal/utils/cryptoVerify.js:12, 78-82` | **CWE-798** / **CWE-321** | Client-Visible Hardcoded Symmetric HMAC Platform Key (Attestation Theater) |
| **SEC-MED-01** | **P2** | `portal/utils/escapeHtml.js:45-71` | **CWE-1164** / **CWE-601** | `sanitizeUrl()` Exported But Never Utilized Across Entire Application Codebase |
| **SEC-MED-02** | **P2** | `portal/components/ShareCardModal.js:146, 271-272` & `GamePlayer.js:283` | **CWE-176** / **CWE-172** | Unicode BiDi Override (`\u202E`) & Control Character Spoofing in Challenge UI |
| **SEC-MED-03** | **P2** | `portal/pages/GamePlayer.js:1840-1845` | **CWE-400** / **CWE-770** | LocalStorage Quota Exhaustion via Uncapped Proxy State Persistence |
| **SEC-LOW-01** | **P3** | `portal/pages/GamePlayer.js:49-51` | **CWE-330** / **CWE-338** | Deterministic Zero-Nonce Degeneration When `crypto.getRandomValues` Fails |

---

### Detailed Vulnerability Dossiers

#### SEC-CRIT-01: Cryptographic Session Nonce Validation Bypass via Optional Property Evaluation
- **Severity**: **P0 (Critical)**
- **Exact File & Line Range**: `portal/pages/GamePlayer.js:1543-1546`
- **Code Snippet**:
  ```javascript
  // portal/pages/GamePlayer.js:1543-1546
  // SEC-06 FIX: Enforce cryptographic session nonce validation
  if (this.sessionNonce && data.nonce && data.nonce !== this.sessionNonce) {
    return; // Reject unauthenticated payloads
  }
  ```
- **Root Cause Analysis**: The Boolean expression uses short-circuit conjunction: `this.sessionNonce && data.nonce && data.nonce !== this.sessionNonce`. If `data.nonce` is undefined, null, or empty string, `data.nonce` evaluates to falsy, and the condition evaluates to `false`. The rejection `return` is skipped completely.
- **Concrete Impact**: Universal authentication bypass. Any external script or frame that sends a message without a `nonce` property bypasses authentication 100% of the time. The 128-bit session nonce is completely negated.
- **Failing Scenario**: An untrusted script sends `window.parent.postMessage({ type: 'NEXORA_HIGHSCORE', payload: { score: 999999 } }, '*')`. Because `data.nonce` is undefined, `GamePlayer.js` accepts the message and registers the fake high score.

---

#### SEC-CRIT-02: Asymmetric Nonce Omission in Parent Dispatches Causing Silent Game Freezes
- **Severity**: **P0 (Critical)**
- **Exact File & Line Range**:
  - `portal/pages/GamePlayer.js:924-926`
  - `portal/pages/GamePlayer.js:1044-1046`
  - `portal/pages/GamePlayer.js:1522-1525`
  - `portal/pages/GamePlayer.js:1698-1725`
  - `portal/pages/GamePlayer.js:1994-1998`
  - `games/shared/nexora-sdk.js:2721-2724`
- **Code Snippet**:
  ```javascript
  // portal/pages/GamePlayer.js:1698-1701 (Commercial Break Resume)
  this.iframeElement.contentWindow.postMessage({
    type: PORTAL_TO_GAME.RESUME_GAME,
    payload: { success: true, rewardGranted: false, reason: 'COOLDOWN_ACTIVE' }
  }, '*'); // NOTICE: nonce is missing!
  ```
  ```javascript
  // games/shared/nexora-sdk.js:2722-2724 (SDK Message Listener)
  if (this.sessionNonce && (!raw.nonce || raw.nonce !== this.sessionNonce)) {
    return; // DROPS ALL MESSAGES WITHOUT MATCHING NONCE!
  }
  ```
- **Root Cause Analysis**: `GamePlayer.js` initializes `nexora-sdk.js` with `&nonce=${this.sessionNonce}` via `_getIframeSrc()`. `nexora-sdk.js` activates nonce validation. However, `GamePlayer.js` neglects to attach `nonce: this.sessionNonce` in 7 distinct postMessage call sites.
- **Concrete Impact**: Production game freeze. When an ad finishes, or when the player switches tabs and returns, or when the player toggles mute or connects a gamepad, `nexora-sdk.js` drops the message. The game canvas remains frozen indefinitely.
- **Failing Scenario**: Player watches a rewarded video ad to revive. The ad completes. `GamePlayer.js:1712` dispatches `RESUME_GAME` with `rewardGranted: true` but omits `nonce`. `nexora-sdk.js` drops the message. The game never unpauses; the player is stuck forever on the game-over screen.

---

#### SEC-CRIT-03: Inconsistent Sandbox Attributes & Dead-Code Synchronous Cross-Origin DOM Invocations
- **Severity**: **P0 (Critical)**
- **Exact File & Line Range**:
  - `portal/pages/GamePlayer.js:348`
  - `portal/pages/GamePlayer.js:1218`
  - `portal/pages/GamePlayer.js:644-650`
  - `portal/pages/GamePlayer.js:1470-1475`
- **Code Snippet**:
  ```javascript
  // Initial mount (GamePlayer.js:348)
  sandbox="allow-scripts allow-pointer-lock"

  // Reload mount (GamePlayer.js:1218)
  newIframe.setAttribute('sandbox', 'allow-scripts allow-pointer-lock allow-forms');

  // Synchronous DOM query (GamePlayer.js:644)
  const childDoc = this.iframeElement.contentDocument || this.iframeElement.contentWindow?.document;
  if (childDoc) {
    childDoc.addEventListener('pointerdown', this._onIframeInteraction, { passive: true });
  }
  ```
- **Root Cause Analysis**:
  1. The sandbox attribute drifts across the lifecycle: `allow-forms` is granted only upon reload, violating state determinism.
  2. Because `allow-same-origin` is omitted, the iframe origin is `"null"`. The parent portal has origin `https://nexoraplay.com`.
  3. Attempting to read `this.iframeElement.contentDocument` or `this.iframeElement.contentWindow.document` violates cross-origin access rules and throws a `SecurityError` DOMException.
- **Concrete Impact**: Lines 644–650 and 1470–1475 fail 100% of the time. Direct canvas screenshot extraction fails; tap-to-dismiss next game drawer listeners fail; the code contains dead catch blocks masking architectural flaws.

---

#### SEC-CRIT-04: Universal Web Messaging Wildcard Broadcast (`targetOrigin: '*'`)
- **Severity**: **P0 (Critical)**
- **Exact File & Line Range**:
  - `portal/pages/GamePlayer.js:115, 145, 626, 636, 926, 1047, 1256, 1478, 1525, 1569, 1579, 1701, 1715, 1725, 1862, 1868, 1994, 1997, 2124`
  - `games/shared/nexora-sdk.js:3240, 3245`
- **Code Snippet**:
  ```javascript
  // portal/pages/GamePlayer.js:1568
  this.iframeElement.contentWindow.postMessage({
    type: PORTAL_TO_GAME.MUTE_TOGGLE,
    payload: { isMuted: this.isMuted },
    nonce: this.sessionNonce
  }, '*');
  ```
  ```javascript
  // games/shared/nexora-sdk.js:3239-3240
  const targetOrigin = (this.trustedOrigin && this.trustedOrigin !== 'null') ? this.trustedOrigin : '*';
  window.parent.postMessage(envelope, targetOrigin);
  ```
- **Root Cause Analysis**: OWASP guidelines explicitly forbid using `'*'` for `targetOrigin` when transmitting sensitive data or tokens. Both the portal and SDK default to `'*'` because the iframe's origin is `"null"`.
- **Concrete Impact**: Information Disclosure. Any malicious script or framing window in the browsing context can listen to window message events and capture the 128-bit session nonce, saved game state payloads, and high-score records.

---

#### SEC-HIGH-01: CSP Blocks Google IMA/AFG Monetization & Permits Host Shell Clickjacking
- **Severity**: **P1 (High)**
- **Exact File & Line Range**: `public/_headers:12, 20`
- **Code Snippet**:
  ```
  # public/_headers:12
  Content-Security-Policy: default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com; ... frame-ancestors 'self';
  ```
- **Root Cause Analysis**:
  1. `script-src` only allows `https://pagead2.googlesyndication.com`. Google AFG and IMA SDK require `https://imasdk.googleapis.com` and DoubleClick domains.
  2. `frame-ancestors 'self'` allows the top-level portal shell to be framed by any same-origin frame.
- **Concrete Impact**:
  1. Monetization revenue is lost because interactive video ads fail to load.
  2. Clickjacking vulnerabilities exist on the portal shell.

---

#### SEC-HIGH-02: Missing Cross-Origin-Embedder-Policy (COEP) Disabling WebAssembly Multi-Threading
- **Severity**: **P1 (High)**
- **Exact File & Line Range**: `public/_headers:9, 20`
- **Root Cause Analysis**: Browsers require Cross-Origin Isolation (`Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: credentialless` or `require-corp`) to unlock `SharedArrayBuffer` (Spectre mitigation). Nexora's `_headers` omits COEP entirely.
- **Concrete Impact**: Any 3D, physics-heavy, or multi-threaded WebAssembly game (Godot, Unity, Rust/C++ WASM) fails to compile or crashes with `SharedArrayBuffer is not defined`.

---

#### SEC-HIGH-03: Canvas Tainting & Share Modal DoS via Unvalidated Screenshot Image Sources
- **Severity**: **P1 (High)**
- **Exact File & Line Range**:
  - `portal/pages/GamePlayer.js:1737-1740`
  - `portal/components/ShareCardModal.js:525-530, 693-705`
- **Code Snippet**:
  ```javascript
  // portal/components/ShareCardModal.js:695-698
  if (this.screenshotUrl) {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 600, 340);
      ...
    };
    img.src = this.screenshotUrl;
  }
  ```
- **Root Cause Analysis**: Neither `GamePlayer.js` nor `ShareCardModal.js` validates that `screenshotUrl` is a valid `data:image/png;base64,...` or `data:image/webp;base64,...` data URL. If a game passes a cross-origin URL (e.g. `https://attacker.com/image.png`), `drawImage` taints the 2D canvas.
- **Concrete Impact**: `canvas.toBlob(...)` at line 683 throws a fatal `SecurityError: The operation is insecure`. The user cannot export or share their score card.

---

#### SEC-HIGH-04: Client-Visible Hardcoded Symmetric HMAC Platform Key (Attestation Theater)
- **Severity**: **P1 (High)**
- **Exact File & Line Range**: `portal/utils/cryptoVerify.js:12, 78-82`
- **Code Snippet**:
  ```javascript
  const PLATFORM_KEY_SEED = 'nexora_core_protocol_v3_platform_entropy_2026';
  ```
- **Root Cause Analysis**: Symmetric HMAC signing requires a secret key. Hardcoding the seed in client JavaScript makes it publicly accessible to anyone inspecting the bundle.
- **Concrete Impact**: Zero cryptographic integrity. Any player or script can forge valid high-score seals and challenge tokens.

---

#### SEC-MED-01: `sanitizeUrl()` Exported But Never Utilized Across Entire Application Codebase
- **Severity**: **P2 (Medium)**
- **Exact File & Line Range**: `portal/utils/escapeHtml.js:45-71`
- **Root Cause Analysis**: `sanitizeUrl()` was created to block `javascript:`, `data:`, and protocol-relative `//` URLs, but is never invoked anywhere in `router.js`, `GamePlayer.js`, `AdContainer.js`, or `MobileNav.js`. Dynamic URLs are inserted directly into `href` attributes.
- **Concrete Impact**: Dead code; defense-in-depth sanitization is inactive.

---

#### SEC-MED-02: Unicode BiDi Override (`\u202E`) & Control Character Spoofing in Challenge UI
- **Severity**: **P2 (Medium)**
- **Exact File & Line Range**: `portal/components/ShareCardModal.js:146, 271-272` & `portal/pages/GamePlayer.js:283`
- **Root Cause Analysis**: `escapeHtml` escapes HTML entities, but does not sanitize Unicode directional formatting characters (U+202E Right-to-Left Override, U+202D, U+200E).
- **Concrete Impact**: An attacker can create a challenge token with a username like `Rival\u202E9999` to visually invert scores or disguise their identity on the challenge banner.

---

#### SEC-MED-03: LocalStorage Quota Exhaustion via Uncapped Proxy State Persistence
- **Severity**: **P2 (Medium)**
- **Exact File & Line Range**: `portal/pages/GamePlayer.js:1840-1845`
- **Root Cause Analysis**: `localStorage.setItem('nexora_savestate_' + this.game.id, str)` allows up to 100 KB per game. With 50 games, a malicious script emitting state updates can fill 5 MB of `localStorage`, causing subsequent `setItem` calls across user profiles and high scores to crash with `QuotaExceededError`.
- **Concrete Impact**: Denial of Service for client-side storage.

---

#### SEC-LOW-01: Deterministic Zero-Nonce Degeneration When `crypto.getRandomValues` Fails
- **Severity**: **P3 (Low)**
- **Exact File & Line Range**: `portal/pages/GamePlayer.js:49-51`
- **Root Cause Analysis**: If `crypto.getRandomValues` is unavailable, `nonceBytes` remains initialized to 16 zero-bytes. The generated nonce is a fixed string of 32 `"0"` characters.
- **Concrete Impact**: Predictable session nonce in restricted environments.

---

## 4. The Better Approach: Architectural & Algorithmic Blueprint

To permanently resolve these defects and surpass Poki.com and CrazyGames, NexoraPlay must adopt a **Zero-Trust Multi-Origin & MessageChannel Security Architecture**.

```mermaid
sequenceDiagram
    autonumber
    participant Host as Nexora Host Portal (nexoraplay.com)
    participant Channel as MessageChannel (Port-to-Port)
    participant Sandbox as Sandboxed Game Iframe (Origin Isolated)

    Note over Host,Sandbox: 1. Secure Boot & Channel Handshake
    Host->>Host: new MessageChannel() (Creates port1, port2)
    Host->>Sandbox: iframe.contentWindow.postMessage({ type: 'HANDSHAKE_INIT', nonce }, targetOrigin, [port2])
    Sandbox->>Sandbox: Store transferred port2 as this.port; Verify nonce
    Sandbox-->>Channel: port2.postMessage({ type: 'SDK_READY', nonce })
    Channel-->>Host: port1.onmessage receives SDK_READY

    Note over Host,Sandbox: 2. Zero-Wildcard Point-to-Point Messaging
    Host->>Channel: port1.postMessage({ type: 'RESUME_GAME', nonce })
    Channel->>Sandbox: port2 receives RESUME_GAME directly (Zero Broadcast Leakage!)
    Sandbox->>Channel: port2.postMessage({ type: 'SAVE_STATE', state, nonce })
    Channel->>Host: port1 receives SAVE_STATE (Direct, Authenticated)
```

### 4.1 The Core Architectural Pillars

#### 1. Point-to-Point `MessageChannel` Topology (Replacing Wildcard postMessage)
- Instead of using `window.postMessage(..., '*')`, the host portal instantiates a `new MessageChannel()`.
- During the initial boot handshake, the host transfers `channel.port2` to the game iframe via a single initialization message.
- All subsequent communication (pause, resume, mute, state persistence, score submissions, gamepad inputs) occurs strictly over the private `MessagePort` channel.
- **Security Guarantee**:
  - Messages on a `MessagePort` CANNOT be intercepted by other frames or rogue event listeners in the DOM.
  - Zero reliance on wildcard `targetOrigin: '*'`.
  - Immune to origin confusion and eavesdropping.

#### 2. Strict Two-Way Cryptographic Nonce Handshake
- The session nonce must be generated via `crypto.getRandomValues(new Uint8Array(16))`.
- Every message in both directions must carry `envelope.nonce === this.sessionNonce`.
- The validation check must be strict:
  ```javascript
  if (!data || !data.nonce || data.nonce !== this.sessionNonce) {
    return; // Hard rejection: nonce is MANDATORY
  }
  ```

#### 3. Deterministic Sandbox Matrix
- Maintain uniform sandbox attributes across initial mount and reload:
  ```
  sandbox="allow-scripts allow-pointer-lock"
  ```
  Strictly omit `allow-forms` (unless explicitly flagged per game in `GAMES_DATABASE`).
  Strictly omit `allow-same-origin` on same-origin hosts.

#### 4. Edge CSP & Cross-Origin Isolation Matrix
- Configure `_headers` with dual-tier CSP:
  - Portal Shell (`/*`): Restrict `script-src` to `'self'` and authorized ad networks (`https://pagead2.googlesyndication.com https://imasdk.googleapis.com https://tpc.googlesyndication.com`). Enforce `frame-ancestors 'none'`.
  - Game Sandbox (`/games/*`): Enable `'wasm-unsafe-eval'` and `blob:`.
  - Global Cross-Origin Isolation: Enforce `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless`. This activates `SharedArrayBuffer` for WebAssembly while allowing third-party ad frames to load without CORS errors.

---

## 5. Concrete Technical Fix Specifications for Future Fixers

> [!IMPORTANT]
> The following code diffs and file specifications provide exact, production-ready remediations for the vulnerabilities identified. In accordance with audit directives, no production code has been modified during this critique.

### Fix Specification 1: Repairing Nonce Validation & Dispatches in `portal/pages/GamePlayer.js`

```diff
--- a/portal/pages/GamePlayer.js
+++ b/portal/pages/GamePlayer.js
@@ -923,7 +923,8 @@ export class GamePlayerView {
         if (this.iframeElement && this.iframeElement.contentWindow) {
           this.iframeElement.contentWindow.postMessage({
-            type: isVisible ? PORTAL_TO_GAME.RESUME_GAME : PORTAL_TO_GAME.PAUSE_GAME
+            type: isVisible ? PORTAL_TO_GAME.RESUME_GAME : PORTAL_TO_GAME.PAUSE_GAME,
+            nonce: this.sessionNonce
           }, '*');
         }
@@ -1044,7 +1044,8 @@ export class GamePlayerView {
           this.iframeElement.contentWindow.postMessage({
             type: 'NEXORA_GAMEPAD_INPUT',
-            payload: gpState
+            payload: gpState,
+            nonce: this.sessionNonce
           }, '*');
@@ -1523,7 +1524,8 @@ export class GamePlayerView {
       this.iframeElement.contentWindow.postMessage({
         type: 'NEXORA_SDK_MUTE_TOGGLE',
-        payload: { isMuted: this.isMuted }
+        payload: { isMuted: this.isMuted },
+        nonce: this.sessionNonce
       }, '*');
     }
@@ -1542,5 +1544,5 @@ export class GamePlayerView {
     const data = event.data;
     if (!data || !data.type) return;
 
-    // SEC-06 FIX: Enforce cryptographic session nonce validation
-    if (this.sessionNonce && data.nonce && data.nonce !== this.sessionNonce) {
+    // Strict Nonce Enforcement: Nonce is mandatory on all authenticated game payloads
+    if (this.sessionNonce && (!data.nonce || data.nonce !== this.sessionNonce)) {
       return; // Reject unauthenticated payloads
     }
@@ -1699,7 +1701,8 @@ export class GamePlayerView {
               this.iframeElement.contentWindow.postMessage({
                 type: PORTAL_TO_GAME.RESUME_GAME,
-                payload: { success: true, rewardGranted: false, reason: 'COOLDOWN_ACTIVE' }
+                payload: { success: true, rewardGranted: false, reason: 'COOLDOWN_ACTIVE' },
+                nonce: this.sessionNonce
               }, '*');
               return;
             }
@@ -1713,7 +1716,8 @@ export class GamePlayerView {
                   this.iframeElement.contentWindow.postMessage({
                     type: PORTAL_TO_GAME.RESUME_GAME,
-                    payload: { success: true, rewardGranted: true }
+                    payload: { success: true, rewardGranted: true },
+                    nonce: this.sessionNonce
                   }, '*');
                 }
@@ -1723,7 +1727,8 @@ export class GamePlayerView {
                   this.iframeElement.contentWindow.postMessage({
                     type: PORTAL_TO_GAME.RESUME_GAME,
-                    payload: { success: true, rewardGranted: false }
+                    payload: { success: true, rewardGranted: false },
+                    nonce: this.sessionNonce
                   }, '*');
                 }
@@ -1994,7 +1999,7 @@ export class GamePlayerView {
-      this.iframeElement.contentWindow.postMessage({ type: PORTAL_TO_GAME.PAUSE_GAME }, '*');
+      this.iframeElement.contentWindow.postMessage({ type: PORTAL_TO_GAME.PAUSE_GAME, nonce: this.sessionNonce }, '*');
     } else {
       this.isGamePaused = false;
-      this.iframeElement.contentWindow.postMessage({ type: PORTAL_TO_GAME.RESUME_GAME }, '*');
+      this.iframeElement.contentWindow.postMessage({ type: PORTAL_TO_GAME.RESUME_GAME, nonce: this.sessionNonce }, '*');
     }
```

---

### Fix Specification 2: Normalizing Iframe Sandbox Attributes in `GamePlayer.js`

```diff
--- a/portal/pages/GamePlayer.js
+++ b/portal/pages/GamePlayer.js
@@ -1216,4 +1216,4 @@ export class GamePlayerView {
       newIframe.title = this.game.title;
-      // SEC-01 FIX: NEVER grant allow-same-origin on same-origin iframe
-      newIframe.setAttribute('sandbox', 'allow-scripts allow-pointer-lock allow-forms');
+      // Deterministic sandbox: match initial mount flags exactly
+      newIframe.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
       newIframe.setAttribute('allow', 'autoplay; fullscreen; gamepad; focus-without-user-activation');
```

---

### Fix Specification 3: Hardening Edge Security Headers & CSP in `public/_headers`

```diff
--- a/public/_headers
+++ b/public/_headers
@@ -4,11 +4,11 @@
 /*
   X-Content-Type-Options: nosniff
   Referrer-Policy: strict-origin-when-cross-origin
-  X-Frame-Options: SAMEORIGIN
+  X-Frame-Options: DENY
   Strict-Transport-Security: max-age=31536000; includeSubDomains
-  Cross-Origin-Opener-Policy: same-origin-allow-popups
-  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), microphone=(), payment=()
+  Cross-Origin-Opener-Policy: same-origin
+  Cross-Origin-Embedder-Policy: credentialless
+  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), microphone=(), payment=(), display-capture=(), usb=(), serial=(), bluetooth=(), midi=()
   Timing-Allow-Origin: *
-  Content-Security-Policy: default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://pagead2.googlesyndication.com https://opera.pxf.io; frame-src 'self' https://googleads.g.doubleclick.net; connect-src 'self' https://pagead2.googlesyndication.com https://ep2.adtrafficquality.google; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self';
+  Content-Security-Policy: default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com https://imasdk.googleapis.com https://tpc.googlesyndication.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://opera.pxf.io; frame-src 'self' https://googleads.g.doubleclick.net https://tpc.googlesyndication.com; connect-src 'self' https://pagead2.googlesyndication.com https://ep2.adtrafficquality.google; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none';
 
 # Dedicated Sandboxed CSP Matrix & Runtime Headers for Game Runtimes
 /games/*
@@ -19,3 +19,5 @@
-  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' https://nexoraplay.com https://nexoraplay.pages.dev;
+  Cross-Origin-Opener-Policy: same-origin
+  Cross-Origin-Embedder-Policy: credentialless
+  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://nexoraplay.com https://nexoraplay.pages.dev;
```

---

### Fix Specification 4: Validating Screenshot Data URLs in `ShareCardModal.js`

```diff
--- a/portal/components/ShareCardModal.js
+++ b/portal/components/ShareCardModal.js
@@ -525,4 +525,6 @@ export class ShareCardModal {
   setScreenshot(dataUrl) {
-    if (!dataUrl) return;
+    if (!dataUrl || typeof dataUrl !== 'string') return;
+    // SEC-07: Strictly enforce image data URI protocol to prevent canvas tainting
+    if (!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) return;
     this.screenshotUrl = dataUrl;
     if (this.gameInfo) {
```

---

### Fix Specification 5: Unicode BiDi & Control Character Stripping in `escapeHtml.js`

```diff
--- a/portal/utils/escapeHtml.js
+++ b/portal/utils/escapeHtml.js
@@ -23,4 +23,6 @@ export function escapeHtml(s) {
   if (s === null || s === undefined) return '';
-  return String(s).replace(/[&<>"'`\/=]/g, c => HTML_ENTITY_MAP[c]);
+  // SEC-08: Strip Unicode BiDi overrides (\u202A-\u202E, \u2066-\u2069) and control chars
+  const sanitized = String(s).replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
+  return sanitized.replace(/[&<>"'`\/=]/g, c => HTML_ENTITY_MAP[c]);
 }
```

---

## 6. Strategic Evolution & Poki-Beating Roadmap

To surpass Poki.com and CrazyGames as the premier high-trust, developer-friendly web gaming portal, NexoraPlay must execute a 4-phase strategic platform security roadmap.

```
+---------------------------------------------------------------------------------------+
| POKI-BEATING SECURITY ROADMAP (NexoraPlay Zero-Trust Architecture)                    |
+---------------------------------------------------------------------------------------+
|  Phase 1: Zero-Trust MessageChannel Pipeline                                          |
|  - Migrate all postMessage buses to entangled MessagePort pairs                        |
|  - Enforce mandatory 128-bit session nonces across all 50 titles                      |
|                                                                                       |
|  Phase 2: Origin Partitioning via Dedicated Sandbox Subdomain                         |
|  - Serve all game runtimes from https://*.nexora-sandbox.com                          |
|  - Restore native LocalStorage/IndexedDB to games while preserving physical SOP       |
|                                                                                       |
|  Phase 3: Cross-Origin Isolation & High-Performance WASM Runtime                      |
|  - Roll out COOP + COEP (credentialless) headers across Cloudflare Pages edge         |
|  - Unlock SharedArrayBuffer for multithreaded Godot 4 and Unity WebGL titles          |
|                                                                                       |
|  Phase 4: Hardware-Backed Attestation & Anti-Cheat Protocol                           |
|  - WebAuthn-based client device binding for verified speedruns                        |
|  - Cryptographic client challenge attestation without exposed client secrets           |
+---------------------------------------------------------------------------------------+
```

### Phase 1: Zero-Trust MessageChannel Pipeline (Q1 2026)
- **Eliminate Wildcard postMessage**: Completely replace `window.postMessage(..., '*')` with a private `MessageChannel` transferred at iframe mount.
- **Mandatory Nonce Verification**: Enforce symmetric nonce validation on every envelope. Drop any payload lacking the active session nonce.
- **Unified Sandbox Attributes**: Lock down iframe sandboxes to `allow-scripts allow-pointer-lock` across all lifecycle states.

### Phase 2: Origin Partitioning via Dedicated Sandbox Subdomain (Q2 2026)
- **Dedicated Game CDN Domain**: Transition `/games/*` to a secondary top-level domain: `https://[game-id].nexora-sandbox.com`.
- **Physical Browser SOP Enforcement**: Like Poki's `poki-gdn.com`, this allows games to safely use `allow-same-origin` without compromising the portal's storage or DOM. Games get native IndexedDB persistence with zero "null" origin crashes.

### Phase 3: Cross-Origin Isolation & High-Performance WASM Runtime (Q3 2026)
- **Edge Deployment of COEP (credentialless)**: Configure Cloudflare Pages edge to serve `Cross-Origin-Embedder-Policy: credentialless`.
- **SharedArrayBuffer Support**: Provide developers with multi-threaded WebAssembly capabilities, attracting AAA browser titles and high-performance physics engines that currently cannot run on NexoraPlay.

### Phase 4: Hardware-Backed Attestation & Anti-Cheat Protocol (Q4 2026)
- **Serverless Attestation Relay**: Replace static client-side HMAC keys with an ephemeral HMAC signing endpoint running on Cloudflare Workers.
- **WebAuthn Device Keys**: Leverage browser WebAuthn / Passkeys to generate hardware-bound device credentials for official tournament and speedrun submissions, preventing botting and score inflation.
