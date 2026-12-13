# NexoraPlay implementation plan

Design for limited maintenance time, low recurring costs, automated checks and manual approval of public content. Treat the following proposals as historical planning references.

## Repository and deployment

Verify Git attribution and the authenticated account independently. Use a verified noreply address, keep credentials outside the checkout and confirm the intended remote before publishing. Review deployment bindings and public contact details separately.

## Revenue proposals

Verify provider age limits, identity checks, account ownership, any required guardian authorization, taxes and reporting obligations before activation. Keep payouts disabled until eligibility is confirmed.

Evaluate creator tools, syndication, optional supporter purchases and clearly labeled sponsorships. Check domain verification and platform terms for each integration.

> [!TIP]
> Evaluate a custom domain only when recurring costs fit the operating budget.

---

## 3. All 8 Hidden Edge Cases Caught & Solved Before Writing Code

1. **Discord (`2,000`-char) & WhatsApp Clipboard `#hash` Truncation:**
   - *Fix:* Direct URL hashes (`#cart=...`, `?t=...&g=...`) are strictly capped at **`< 1,800` characters** (3D custom tracks + 45s Ghost Car replays take only `~850` chars!). Larger `BYOG` AI games (`1.8–64 KB` compressed) auto-publish to content-addressed Cloudflare D1 `/c/:id` with **`Cache-Control: public, max-age=31536000, immutable`** (so 10M plays cost `1` D1 read and `$0.00`), plus `.nxcart` file download & `cdn.jsdelivr.net/gh/...` (avoiding Raw GitHub Gist `429` throttling!).
2. **Safari ITP 7-Day `IndexedDB` Wipe After Inactivity:**
   - *Fix:* Auto-call `navigator.storage.persist()`, surface a gentle *"Add to Home Screen"* PWA pill on Safari (installed PWAs are exempt from WebKit's 7-day wipe!), and include a 1-click **`Export / Restore Vault (.nxvault)`** backup button.
3. **Low-maintenance Moderation for `BYOG` User Games:**
   - Keep user cartridges in opaque-origin frames with restrictive CSP. Require moderation before catalog inclusion. Automated checks alone cannot establish safety.
4. **Offline `Three.js` / `PixiJS` Imports Inside User AI Cartridges:**
   - *Fix:* Our cartridge wrapper auto-injects `<script type="importmap">` pointing `"three"`, `"three/addons/"`, `"pixi.js"`, and `"rapier"` to NexoraPlay's own cached `/vendor/` files—making vibe-coded 3D games work **100% offline with zero external CDN requests**!
5. **`SharedArrayBuffer` / `COOP-COEP` Header Conflict:**
   - *Fix:* Use **single-threaded** `@dimforge/rapier3d-compat` & `rapier2d-compat` WASM (`60fps` in `< 2ms/frame` without `SharedArrayBuffer`) so cross-origin embeds and thumbnails never break.
6. **iOS Safari Hover Video Codec & Mobile Data Drain:**
   - *Fix:* Gate hover `<video>` loading strictly to `(hover: hover) and (pointer: fine)` and `!saveData` (`0` video bytes on phones!), serving dual `.webm` + `.mp4` (`~85 KB`) so Chrome, Firefox, Edge, and macOS Safari all play 60fps previews seamlessly.
7. **Cloudflare Worker Quota Burn on Static Assets:**
   - *Fix:* Ship `public/_routes.json` (`{"version":1,"include":["/api/*"," /c/*"],"exclude":[]}`) so 100% of static HTML/JS/`.glb`/`.ogg`/`.webm` requests completely bypass the `100k/day` Worker limit (`Unlimited` static bandwidth at `$0`).
8. **Syndication Cross-Promotion Rejections on Poki / CrazyGames / GamePix:**
   - *Fix:* `npm run export:syndicate` sets `VITE_BUILD_TARGET=syndicate`, automatically hiding outgoing `nexoraplay.pages.dev` buttons while keeping studio splash branding & wiring their SDK shims cleanly.

---

## 4. Historical sprint sequence

These milestones describe the original plan. Confirm outstanding work against the source before scheduling changes.

```mermaid
flowchart TD
    Start["Review scope"] --> S1["Sprint 1 (Hydrogen + Neon)<br/>Archive 34 Clones -> Keep 16 Champions<br/>Update GEMINI.md, Logo <8KB, npm run test:fast (<4s)"]
    S1 --> S2["Sprint 2 (Neon Lead + Hydrogen)<br/>Zero-!important @layer CSS (<1,800 lines)<br/>Sunlit Playground + Midnight OLED Bento UI<br/>Self-Hosted .woff2 Fonts + View Transitions Morph"]
    S2 --> S3["Sprint 3 (Hydrogen + Neon)<br/>Delete Fake Hover Doodles -> Automated Playwright<br/>Zoomed 3/4 .webp Key Art + Dual .webm/.mp4 Hover Clips"]
    S3 --> S4["Sprint 4 (Hydrogen Lead + Neon)<br/>Shared In-Game Studio UI/Fonts Across All 13 Classics<br/>+ Automated GamePix/itch Syndicate ZIP Exporter"]
    S4 --> S5["Sprint 5 (Neon Lead + Hydrogen)<br/>Flagship #1: Touge Legends 3D v2 (Three.js + Rapier3D)<br/>CC0 .glb Cars/Cliffs + Snap Track Builder + URL Ghosts"]
    S5 --> S6["Sprint 6 (Neon Lead + Hydrogen)<br/>Zero-Ops BYOG AI Cartridge Deck + Offline Importmap<br/>Safari Vault Shield + Antigravity Prompt + CI Gatekeeper"]
    S6 --> S7["Sprint 7 (Neon + Hydrogen)<br/>Flagships #2 & #3 (PixiJS v8 / Rapier2D) + D1 API<br/>Review deployment configuration"]
```

### Exact `Hydrogen` vs. `Neon` Task Delegation Matrix

| Task Type | Assigned Model | Exact Responsibilities |
| :--- | :---: | :--- |
| **Catalog Pruning, Asset Compression & Configs** | **`Hydrogen`** (`gemini-4-hydrogen-high`) | Moving 34 games to `games/_archive/`, updating `games-db.js` & `sw.js`, optimizing `logo.svg`/`.webp`, staging `.woff2` fonts & CC0 `.glb`/`.ogg` assets, stripping `442` inline `style="..."` attributes, batch-applying `nexora-game-ui.css` across the 13 Classics, writing `test:fast`, `capture-previews.js`, `export:syndicate`, and GitHub Actions YAML workflows. |
| **Design System, Spatial Choreography, 3D Physics & Security** | **`Neon`** (`gemini-4-neon-high`) | Authoring the `< 1,800`-line `0`-`!important` `@layer` CSS architecture (*Sunlit Playground* & *Midnight OLED*), Bento Mosaic & `linear()` spring curves, `document.startViewTransition` shared-element card-to-stage morphing, **Three.js + Rapier3D** *Touge Legends 3D v2* physics/track-builder/ghost engine, **PixiJS v8 / Rapier2D** Flagships #2–#3, **Air-Gapped `BYOG` Cartridge Sandbox + Offline `importmap`**, and Cloudflare D1 `/api/*` edge functions. |
| **Verification** | Maintainer | Run the fast checks, build, Playwright and visual audit. Review screenshots and record unresolved issues. |

---
