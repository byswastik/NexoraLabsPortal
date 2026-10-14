# Developer Instruction: Nexora Portal Shell Creation

You are a Senior Frontend Engineer tasked with creating or expanding the **Nexora Portal Shell**.

---

## 1. Goal
Scaffold a high-performance, single-page application (SPA) portal for browser games. It must feature zero dependencies at runtime (vanilla JavaScript / ES Modules), a robust router, reactive search, sleek category filters, and an isolated game iframe container.

---

## 2. Aesthetic Directives
* **Base Theme**: Pure black obsidian backgrounds (`hsl(220, 15%, 5%)`).
* **Accents**: Neon Cyan (`hsl(185, 100%, 50%)`).
* **Visual Styling**: Translucent glass surfaces (`backdrop-filter: blur(12px)`), sharp cyan-tinted borders at 15% opacity, and a subtle futuristic mesh overlay.
* **Layout**: A responsive layout featuring a dynamic left sidebar for category navigation, a top search bar, and a main page content viewport.

---

## 3. Router Directives
* Construct a lightweight client-side router in Vanilla JS.
* Match browser path routes to page views:
  - `/` (Home page card grid)
  - `/category/:id` (Filtered category list)
  - `/game/:id` (Sandbox Game Player)
  - `/search?q=...` (Dynamic search page)
* Prevent standard link navigations, calling `history.pushState()` and updating `#app-root` content.
* **Important**: Always trigger an `.unmount()` hook on the active view before rendering a new page to clear memory, release event listeners, and stop sound contexts!

---

## 4. Game Loader Directives
* Render the sandboxed iframe player inside a fluid, mobile-first responsive viewport (`16:9` ratio container with full-screen capability).
* sandbox settings: `sandbox="allow-scripts allow-same-origin"` to lock down local access while preserving canvas rendering capabilities.
* Initialize listeners for game-to-portal SDK event communications.
* **Cleanup Execution**: During unmount, explicitly rewrite `iframe.src = "about:blank"` and purge the element from the DOM to force absolute browser garbage collection.
