# Nexora Context: Project Mission and Strategy

This is the central strategic context and long-term memory for Nexora.

---

## 1. Project Mission

Nexora is a futuristic browser gaming platform engineered to serve ultra-lightweight HTML5 games through a cohesive, responsive operating-system-like experience. Our mission is to compete directly with leading portals (Poki, CrazyGames, GamePix) by leveraging state-of-the-art web performance, a premium cybernetic UI, developer automation, and strict memory safety.

We prioritize **lightning-fast initial load times, absolute client-side memory safety, and seamless mobile-first execution**.

---

## 2. Long-Term Vision (100+ Games)

While Nexora starts with a single high-quality responsive game, the ultimate architectural target is hosting **100+ games** concurrently on a single domain. To scale to this volume, we enforce a strict sandboxed decoupling between the **Portal Shell** and the **Individual Games**.

```mermaid
graph TD
    A[Nexora Portal Shell] --> B[JS Router / Page Orchestrator]
    B --> C[Home Feed Grid]
    B --> D[Game Player Viewport]
    D -->|Safe sandboxed lifecycle| E[Isolated Iframe Sandbox]
    E --> F[HTML5 Game Core / Phaser / PixiJS]
```

* **Decoupled Lifecycle**: The portal is a Single Page Application (SPA). When a user clicks a game, the Game Player viewport mounts an isolated, secure, sandboxed `iframe`.
* **Zero Shared Memory**: Games are executed inside their own iframe environment. This guarantees that unmounting the game page and removing the iframe fully reclaims memory, stops audio loops, and deletes GPU canvas textures automatically—preventing portal degradation over long sessions.
* **Global Edge Caching**: The entire system operates as static assets, fully cached on Cloudflare CDNs for near-instant responses globally.

---

## 3. Competition Strategy (Poki / CrazyGames)

To challenge established players with a solo-developer footprint, Nexora focuses on:
1. **Premium Aesthetic**: Ditching standard cluttered grid grids in favor of a sleek, dark-cyberpunk dashboard (neon cyan, deep background grids, translucent glassmorphism).
2. **Anti-Interruption Monetization**: Preparing placements for non-intrusive header, sidebar, and intermission-based ads that never overlay game controls, avoiding the user frustration caused by heavy pre-rolls.
3. **Instant Loading**: Keeping the portal bundle tiny (< 50KB total CSS/JS) and avoiding large Javascript UI framework overhead (Vanilla ES Modules over React/Angular).
4. **Mobile Native Feel**: Implementing optimized touch overlays, responsive canvas ratios, and edge-to-edge layouts.

---

## 4. Platform Workflow Rules

* **Safety First**: No API tokens, private keys, wallet seed phrases, or sensitive configuration details may ever enter the source repository.
* **Keep Code Modular**: Keep layouts, router states, components, and game APIs separated.
* **Iterate Checkpoint-by-Checkpoint**: Complete and lock the portal shell first, then build the master game template, and only then start the game factory.
