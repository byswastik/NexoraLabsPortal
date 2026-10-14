# Nexora Safety and Repository Rules

This file outlines strict guidelines governing the repository layout, secret management, performance preservation, and memory hygiene. Every developer or autonomous agent editing Nexora must comply with these guidelines.

---

## 1. Zero-Secret Repository Hygiene

> [!CAUTION]
> **Credential Exposure Prevention**
> Under no circumstances are secrets, personal access tokens, Cloudflare tokens, wallet keys, seed phrases, or database credentials allowed in the repository source code, comments, or documentation files.

* **Local Environment Setup**: Use a non-committed local file (`.env` or local variables) to configure developer-specific tokens or keys.
* **Pre-commit Self-Audit**: Prior to executing git commits, scan changes for literal phrases resembling:
  - Trust Wallet seed phrases
  - Private asymmetric/symmetric keys
  - GitHub Personal Access Tokens (PATs)
  - Cloudflare/Wrangler tokens
  - Ad network publisher private IDs

---

## 2. Memory Hygiene and Leak Prevention

Because Nexora is built to support a 100+ game pipeline within a Single Page Application interface, memory leaks will degrade the system, leading to browser crashes on mobile devices.

* **Router Unmounting Lifecycle**:
  When a route changes, the active view must invoke its `unmount()` or `destroy()` method.
* **Event Listener Cleanup**:
  Always track added listeners. On component destruction, explicitly detach them:
  ```javascript
  // Good
  window.addEventListener('resize', this.onResize);
  // On unmount:
  window.removeEventListener('resize', this.onResize);
  ```
* **Timer and Animation Frame Disposals**:
  Track all `setInterval`, `setTimeout`, and `requestAnimationFrame` hooks. Terminate them during component unmount cycles.
* **Sandbox Iframe Isolation**:
  To completely clear memory, canvas nodes, and WebAudio context of finished games, replace the iframe source with `about:blank`, remove it from the DOM, and set the iframe element pointer to `null`.

---

## 3. Dependency Controls

To keep startup speeds instant, Nexora minimizes external runtime dependencies.
* **Portal Core**: Avoid dynamic frontend frameworks (React, Vue, Angular) and heavy layout modules. Rely entirely on standard ES6, CSS properties, and Vite compilation.
* **Game Development**: Standardize lightweight HTML5 Canvas APIs or Phaser (via CDN or local slim module). Ensure loaders do not bundle unused components.
