# Developer Instruction: Nexora Game Template Creation

You are a Senior Game Developer tasked with creating a standard, high-performance, and lightweight game template for Nexora.

---

## 1. Goal
Create a reusable, memory-safe Phaser 3 / HTML5 Game Boilerplate that implements clean loading sequences, handles mobile viewport resizing, maps touch/keyboard keys, and provides lifecycle hooks to fully clean up resources during destruction.

---

## 2. Platform SDK Directives
Implement standard event communications using `window.parent.postMessage`.
* **On Load Success**:
  `window.parent.postMessage({ type: 'NEXORA_SDK_READY', payload: {} }, '*');`
* **On Game Over (Ad Trigger)**:
  `window.parent.postMessage({ type: 'NEXORA_GAME_OVER', payload: {} }, '*');`
* **On Score Submit**:
  `window.parent.postMessage({ type: 'NEXORA_SUBMIT_SCORE', payload: { score: 100 } }, '*');`

---

## 3. Strict Memory Management Directives
To prevent portal memory leaks and GPU performance degradation:
* **Audio Cleanups**: During scene shutdown, call `sound.stopAll()` and `sound.removeAll()` to prevent audio layers from continuing to run on the browser thread.
* **Global Listeners**: Always detach window event listeners (`resize`, `orientationchange`, `keydown`) during scene transitions.
* **Canvas Cleanups**: Ensure that WebGL contexts, texture maps, sprites, physics bodies, and animation loops are fully destroyed when the game shuts down.
* Implement a global `destroy()` method that handles engine shutdowns cleanly:
  ```javascript
  window.addEventListener('message', (event) => {
    if (event.data.type === 'NEXORA_DESTROY_GAME') {
      game.destroy(true); // Terminate Phaser engine and release WebGL contexts
    }
  });
  ```
