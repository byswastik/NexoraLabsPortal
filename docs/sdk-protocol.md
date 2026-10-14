# Nexora Game SDK & postMessage Protocol Specification (v1.0.0)

## Overview
All HTML5 canvas games hosted on NexoraGames execute inside isolated `<iframe>` sandboxes (`sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"`). Communication between the host portal and the game client runtime occurs strictly through asynchronous, bidirectional `postMessage` envelopes.

This document serves as the authoritative protocol specification for developing, integrating, and submitting games to NexoraGames.

---

## 1. Message Structure
All standard protocol messages conform to the following schema envelope:

```json
{
  "version": "1.0.0",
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
| `NEXORA_DESTROY_GAME` | `{}` | Critical teardown signal. Closes `AudioContext`, cancels RAF, purges WebGL textures and 2D canvas backbuffers to prevent memory leaks. |
| `NEXORA_STATE_LOADED` | `{ state: Object \| null }` | Returns previously persisted state from portal storage proxy. |
| `NEXORA_GAMEPAD_INPUT` | `{ up, down, left, right, action, pause }` | Relays hardware gamepad button states to game input system. |

---

## 3. Outbound Telemetry (Game &rarr; Portal)

The game runtime transmits progression, highscores, and lifecycle triggers to the portal:

| Message Type | Payload | Description |
| :--- | :--- | :--- |
| `NEXORA_GAME_READY` | `{ gameId: string }` | Emitted when first game frame renders; triggers removal of portal loading overlay. |
| `NEXORA_GAMEPLAY_START`| `{ gameId: string }` | Emitted when active gameplay begins; engages session playtime tracking. |
| `NEXORA_GAMEPLAY_STOP` | `{ gameId: string }` | Emitted when player pauses, enters upgrade store, or reaches game over. |
| `NEXORA_SUBMIT_SCORE` | `{ score: number, gameId: string }` | Submits round score; updates user's personal best if higher. |
| `NEXORA_GAME_XP` | `{ xp: number, score: number, gameId: string }` | Reports progression XP awarded to player profile. |
| `NEXORA_GAME_OVER` | `{ score: number, xp: number, gameId: string }` | Signals round conclusion; triggers quest progression checks and next game drawer. |
| `NEXORA_SAVE_STATE` | `{ state: Object }` | Requests parent portal to persist game state (clamped to max 100 KB). |
| `NEXORA_LOAD_STATE` | `{}` | Requests stored state from parent portal. |
| `NEXORA_COMMERCIAL_BREAK` | `{ gameId: string }` | Requests non-intrusive intermission break between rounds. Always resolves within 100ms. |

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
</script>
```
