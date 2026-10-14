# Nexora Game Factory Standard Guide

This guide establishes the rules, templates, and coding standards for all HTML5/Phaser games hosted on Nexora. Following these patterns ensures that all games boot instantly, adapt to mobile viewports, and clean up after themselves without leaking memory.

---

## 1. Minimal-Overhead Phaser Settings

When developing games using **Phaser 3**, configure the game engine to minimize memory footprint:

```javascript
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  transparent: false,
  antialias: false, // Turn off antialiasing for pixel art to save GPU memory
  powerPreference: 'high-performance',
  physics: {
    default: 'arcade',
    arcade: { debug: false }
  },
  audio: {
    disableWebAudio: false // Enable WebAudio but manage lifecycle carefully
  }
};
```

---

## 2. Mandatory Cleanup Standards

To prevent performance degradation on mobile, every game template must implement a clean **Shutdown / Destruction Hook**:

```javascript
class PlayScene extends Phaser.Scene {
  create() {
    // 1. Always track listeners added directly to window or external targets
    window.addEventListener('orientationchange', this.handleOrientation);
    
    // 2. Track custom timers or intervals
    this.spawnTimer = this.time.addEvent({ delay: 1000, callback: this.spawnEnemy, loop: true });

    // 3. Clean up on scene shutdown
    this.events.once('shutdown', this.cleanup, this);
  }

  cleanup() {
    // Remove global listeners
    window.removeEventListener('orientationchange', this.handleOrientation);
    
    // Stop all active sound contexts
    if (this.sound) {
      this.sound.stopAll();
      this.sound.removeAll();
    }

    // Destroy specific heavy visual objects
    this.spawnTimer.destroy();
  }
}
```

---

## 3. Sandboxed Iframe Communication (Nexora SDK)

Games communicate with the Portal Shell via secure `window.parent.postMessage` calls:

* **Initial Load**:
  ```javascript
  window.parent.postMessage({ type: 'NEXORA_SDK_READY', payload: {} }, '*');
  ```
* **Score & Achievements**:
  ```javascript
  window.parent.postMessage({ type: 'NEXORA_SUBMIT_SCORE', payload: { score: 12050 } }, '*');
  ```
* **Game Over (Triggers Intermission Ads)**:
  ```javascript
  window.parent.postMessage({ type: 'NEXORA_GAME_OVER', payload: {} }, '*');
  ```
* **Audio Mute/Unmute Sync**:
  Listen to message payloads from the portal shell to instantly mute/unmute audio context when browser tab state or portal volume sliders change.
