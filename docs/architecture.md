# NexoraPlay System Architecture Reference

This document maps out the system boundaries, interface layers, and communications paths for the NexoraPlay gaming platform.

---

## 1. System Layers

NexoraPlay is structured into distinct functional layers:

```
┌────────────────────────────────────────────────────────┐
│                   PORTAL LAYER (SPA)                  │
│  Router • Main Layout • Search • Components • Styles    │
└───────────┬────────────────────────────────────────────┘
            │
            │ (Sandboxed iframe lifecycle mount)
            ▼
┌────────────────────────────────────────────────────────┐
│                   GAME LAYER (IFRAME)                  │
│  Phaser • PixiJS • Canvas Engine • NexoraSDK           │
└───────────┬────────────────────────────────────────────┘
            │
            │ (Unloads completely to trigger memory release)
            ▼
┌────────────────────────────────────────────────────────┐
│                  ASSET & DATA LAYER                    │
│  SEO Metadata • JSON-LD Schemas • Static Content       │
└────────────────────────────────────────────────────────┘
```

### Portal Layer (SPA)
Built as a highly efficient, single-page application using vanilla ES Modules. It manages:
* Responsive sidebar and header grids.
* Pure Javascript router matching routes to page templates.
* Search filtering across catalog variables.
* The sandboxed viewport container.

### Game Layer (Iframe)
Dedicated environment containing the Phaser/HTML5 games.
* Kept entirely independent of the Portal Layer's memory heap.
* Bundled games use allow-scripts, allow-pointer-lock and allow-same-origin. Same-origin games can access the host DOM. User cartridges use a separate opaque-origin frame in CartridgePlay.js.
* Communicates simple lifecycle events (e.g. game-over, score, initialization) using standardized `window.postMessage` payloads.

---

## 2. Sandbox Lifecycle Flow

To prevent GPU and heap leaks, game transitions follow this sequence:

```mermaid
sequenceDiagram
    participant P as Portal Shell
    participant R as Router
    participant I as Game Viewport (Iframe)
    
    P->>R: User clicks game card "/game/galaxy-dash"
    R->>P: Render GamePlayer page template
    P->>I: Create <iframe> with game URL
    Note over I: Game initializes,<br/>mounts Canvas & WebAudio
    I->>P: postMessage("NEXORA_SDK_READY")
    Note over I: Gameplay active...
    P->>R: User clicks "Back to Home"
    R->>P: Trigger GamePlayer unmount lifecycle
    P->>I: postMessage("NEXORA_DESTROY_GAME")
    Note over I: Closes AudioContext,<br/>loses WebGL context,<br/>clears canvases & RAF
    I-->>P: postMessage("NEXORA_ACK_DESTROY")
    P->>I: Set iframe.src = "about:blank"
    P->>I: Remove iframe from DOM
    P->>P: Run GC (Set iframe element = null)
    Note over P: Memory, Canvas contexts, and audio fully reclaimed!
```
By executing a two-phase asynchronous teardown handshake (`NEXORA_DESTROY_GAME` -> `NEXORA_ACK_DESTROY`) before setting `iframe.src = "about:blank"` and unmounting, we guarantee that the underlying browser engine explicitly terminates hardware Web Audio threads and triggers WebGL context eviction before DOM detachment.
