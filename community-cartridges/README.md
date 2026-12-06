# Community BYOG Cartridges

Submit standalone, single-file HTML5/WebGL/Canvas games as Pull Requests under `community-cartridges/<your-game-slug>.html`.

Every PR modifying `community-cartridges/**` is automatically tested in headless Chromium by [cartridge-gatekeeper.yml](../.github/workflows/cartridge-gatekeeper.yml) inside the exact same air-gapped iframe sandbox used by the NexoraPlay BYOG Deck.

## Submission Requirements

1. **Single self-contained `.html` file (`<= 64 KB` for `/c/<id>` short links, `<= 512 KB` max)**.
2. **Zero external network requests**: `connect-src 'none'` is enforced. Do not fetch remote CDNs, fonts, images, analytics, or external `<script>`/`<link>` tags. Local `/vendor/` engines (`three.module.min.js`, `GLTFLoader.js`, `pixi.min.mjs`, `rapier2d-compat.mjs`) and `/fonts/` are available on-origin.
3. **Zero inline exfiltration/bypass tags**: no `<base>`, no `<meta http-equiv="refresh">`, no `<form action="https://...">`.
4. **Visible `<canvas>` rendered on boot (`width > 0 && height > 0`)**.
5. **Performance & Stability**: sustained `>= 30 FPS` in headless Chromium, **0 console errors**, and **0 uncaught page errors**.
6. **Original IP & No Trademarks**: original titles and artwork only (zero third-party game trademarks).
