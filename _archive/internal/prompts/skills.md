# Nexora Skill System Specification

This document maps out the reusable micro-skills and structural operational sequences for Nexora platform engineering. These skills serve as shared procedural building blocks.

---

## 1. Skill: Portal Generation
* **Purpose**: Initialize responsive, glassmorphic layout wrappers.
* **Execution**: 
  - Construct structural HTML blocks using standard semantic tags (`<header>`, `<aside>`, `<main>`).
  - Apply global CSS utility tokens (`glass-panel`, `--accent-cyan`).
  - Inject SVG icons directly into layouts to save HTTP requests.

---

## 2. Skill: Routing
* **Purpose**: Orchestrate page swapping in a clean Single Page Application (SPA).
* **Execution**:
  - Intercept traditional anchor tag navigation (`click` events) with `e.preventDefault()`.
  - Use `window.history.pushState` to update browser paths.
  - Dynamically clear the inner contents of `#app-root` and render the appropriate page controller.
  - Safely invoke `unmount()` on the old route controller to release memory.

---

## 3. Skill: Game Lifecycle Management
* **Purpose**: Safely load, control, and unload active HTML5 games.
* **Execution**:
  - Mount a sandboxed `iframe` within the Game Player viewport with strict security policies.
  - Add standard window `message` listeners to capture game SDK notifications.
  - Replace the iframe source with `about:blank` and purge DOM links when the route transitions.

---

## 4. Skill: Phaser Development
* **Purpose**: Write ultra-lightweight game logic using the Phaser 3 framework.
* **Execution**:
  - Set up standard configuration files disable-aliasing, transparent grids, and debug layers.
  - Standardize scene transition sequences using minimal asset footprints.
  - Hook engine parameters to iframe parent bounds to resize canvases dynamically.

---

## 5. Skill: Cleanup Systems
* **Purpose**: Find and clean up memory leaks, dangling listeners, and canvas contexts.
* **Execution**:
  - Purge references to event listeners on component transitions.
  - Explicitly call `.destroy()` on visual layers, sprites, particle generators, and sound maps.
  - Force modern garbage collection by assigning DOM reference pointers to `null`.

---

## 6. Skill: SEO Metadata
* **Purpose**: Maintain updated, crawlable meta headers.
* **Execution**:
  - Programmatically rewrite `document.title` on page mount.
  - Locate or append meta descriptions, canonical links, and OpenGraph variables.

---

## 7. Skill: Structured Data
* **Purpose**: Generate dynamic, compliant JSON-LD schemas.
* **Execution**:
  - Construct dynamic javascript objects for Game, SoftwareApplication, and WebSite schemas.
  - Embed schema markup in a standard `<script type="application/ld+json">` tag within the document's `<head>`.
  - Validate objects against standard Search Console layout specifications.

---

## 8. Skill: Mobile Optimization
* **Purpose**: Ensure edge-to-edge layouts, fast touch responses, and scale.
* **Execution**:
  - Force immediate touch recognition (prevent the 300ms mobile delay).
  - Apply custom viewport settings via `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">`.
  - Code elastic CSS boundaries utilizing viewport units (`vw`, `vh`, `dvh`).

---

## 9. Skill: Performance Auditing
* **Purpose**: Keep load metrics within optimal bounds.
* **Execution**:
  - Measure payload weights for compiled scripts and assets.
  - Track time-to-first-byte (TTFB), First Contentful Paint (FCP), and Cumulative Layout Shift (CLS).
  - Shrink resources using automated SVG path optimizations and WebP conversions.

---

## 10. Skill: Release Validation
* **Purpose**: Ensure a release is deployable and stable.
* **Execution**:
  - Execute compiler checks using `npm run build`.
  - Validate routing stability by simulating page transitions.
  - Scan all files for potential security hazards, checking against rule books.
