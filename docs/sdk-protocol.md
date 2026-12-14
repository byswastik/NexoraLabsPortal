# Nexora Game SDK & postMessage Protocol Specification (v2.0.0)

## Overview
All HTML5 canvas games hosted on NexoraPlay execute inside `<iframe>` sandboxes (bundled games: `sandbox="allow-scripts allow-pointer-lock allow-same-origin"`; user cartridges: `sandbox="allow-scripts allow-pointer-lock"` with an opaque origin), with Permissions Policy `allow="fullscreen; gamepad; autoplay"`. Communication between the host portal and the game client runtime occurs strictly through asynchronous, bidirectional `postMessage` envelopes.

This document serves as the authoritative protocol specification for developing, integrating, and submitting games to NexoraPlay.

---

## 1. Message Structure
All standard protocol messages conform to the following schema envelope:

```json
{
  "version": "2.0.0",
  "type": "NEXORA_EVENT_NAME",
  "payload": { ... },
  "timestamp": 1728900000000
}
```

---

## 2. Inbound Lifecycle (Portal &rarr; Game)

The parent portal communicates system events to the active game iframe:

| Message Type | Payload | Description |
| :--- | :--- | :--- |
| `NEXORA_PAUSE_GAME` | `{}` | Instructs game loop and WebAudio playback to pause immediately (e.g. when user alt-tabs or toggles menu). |
| `NEXORA_RESUME_GAME` | `{}` | Instructs paused game loop and WebAudio playback to resume. |
| `NEXORA_SET_MUTE` | `{ isMuted: boolean }` | Sets global audio gain node or suspends/resumes `AudioContext`. |
| `NEXORA_RESTART_GAME` | `{}` | Requests soft reset of current round without unmounting iframe. |
| `NEXORA_REQUEST_SCREENSHOT` | `{}` | Requests client runtime to capture and return a canvas screenshot. |
| `NEXORA_CHALLENGE_INIT` | `{ seed: string, challenger: string, targetScore: number }` | Injects deterministic seed and parameters for viral challenge mode. |
| `NEXORA_DESTROY_GAME` | `{}` | Critical teardown signal. Closes `AudioContext`, cancels RAF, purges WebGL textures and 2D canvas backbuffers to prevent memory leaks. |
| `NEXORA_STATE_LOADED` | `{ state: Object \| null }` | Returns previously persisted state from portal storage proxy. |
| `NEXORA_GAMEPAD_INPUT` | `{ up, down, left, right, action, pause }` | Relays hardware gamepad button states to game input system. |

---

## 3. Outbound Telemetry (Game &rarr; Portal)

The game runtime transmits progression, highscores, and lifecycle triggers to the portal:

| Message Type | Payload | Description |
| :--- | :--- | :--- |
| `NEXORA_SDK_READY` | `{ gameId: string, version: string }` | Emitted when client SDK initializes runtime and binds handlers. |
| `NEXORA_GAME_READY` | `{ gameId: string }` | Emitted when first game frame renders; triggers removal of portal loading overlay. |
| `NEXORA_GAMEPLAY_START`| `{ gameId: string }` | Emitted when active gameplay begins; engages session playtime tracking. |
| `NEXORA_GAMEPLAY_STOP` | `{ gameId: string }` | Emitted when player pauses, enters upgrade store, or reaches game over. |
| `NEXORA_SUBMIT_SCORE` | `{ score: number, gameId: string }` | Submits round score; updates user's personal best if higher. |
| `NEXORA_HIGHSCORE` | `{ score: number, gameId: string }` | Submits personal best highscore for leaderboard tracking. |
| `NEXORA_GAME_XP` | `{ xp: number, score: number, gameId: string }` | Reports progression XP awarded to player profile. |
| `NEXORA_LEVEL_COMPLETE`| `{ level: number, score: number, xp: number, gameId: string }` | Reports level progression in multi-stage titles; updates score and profile XP. |
| `NEXORA_GAME_OVER` | `{ score: number, xp: number, gameId: string }` | Signals round conclusion in a single unified envelope; triggers quest progression and next game drawer. |
| `NEXORA_SAVE_STATE` | `{ state: Object }` | Requests parent portal to persist game state (clamped to max 100 KB). |
| `NEXORA_LOAD_STATE` | `{}` | Requests stored state from parent portal. |
| `NEXORA_SCREENSHOT_CAPTURED` | `{ dataUrl: string, gameId: string }` | Returns rendered canvas screenshot data URL for social sharing and challenge cards. |
| `NEXORA_COMMERCIAL_BREAK` | `{ gameId: string }` | Requests non-intrusive intermission break between rounds. Always resolves within 100ms. |
| `NEXORA_PORTAL_SHORTCUT` | `{ key: string, shiftKey: boolean }` | Relays keyboard shortcuts (Escape, Shift+F/T/C/M/S) to portal shell. |
| `NEXORA_ACK_DESTROY` | `{ gameId: string }` | Acknowledges completion of resources teardown (AudioContext closed, GPU buffers freed). |

---

## 4. Client SDK Integration Example

Using `/games/shared/nexora-sdk.js`:

```html
<!-- Include Nexora SDK in game head -->
<script src="/games/shared/nexora-sdk.js"></script>

<script>
  // Initialize SDK
  NexoraSDK.init({ gameId: 'my-custom-game' });

  // Hook pause and mute handlers
  NexoraSDK.onPause(() => { gameState = 'PAUSED'; });
  NexoraSDK.onResume(() => { gameState = 'PLAYING'; });
  NexoraSDK.onMute((isMuted) => { masterGain.gain.value = isMuted ? 0 : 1; });

  // When first frame is ready
  NexoraSDK.gameReady();

  // On round start
  NexoraSDK.gameplayStart();

  // On game over
  NexoraSDK.gameOver({ score: finalScore });

  // Safe 3-tier persistence
  NexoraSDK.storage.set('coins', 150);
  const coins = NexoraSDK.storage.get('coins', 0);
  NexoraSDK.storage.remove('temp_data');

  // Hardware gamepad integration
  NexoraSDK.onGamepad((gp) => {
    if (gp.action) player.jump();
  });
</script>
```
