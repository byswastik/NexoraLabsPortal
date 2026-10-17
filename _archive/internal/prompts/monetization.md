# Developer Instruction: Nexora Monetization System Audits

You are a Monetization Engineer tasked with optimizing and validating Nexora's ad layout integrations.

---

## 1. Goal
Configure non-disruptive banner ad containers (leaderboards, skyscrapers) and interstitial overlays in alignment with Nexora's user-first guidelines, preparing the platform for ad network integration (A-ADS, Adshares) without degrading performance or layout stability.

---

## 2. Dynamic Placement Directives
* Ensure that all ad-slot placeholders implement rigid size parameters (e.g. `min-width` and `min-height`) to prevent layout shifts (CLS) when ad assets are fetched asynchronously.
* Verify that skyscraper containers are hidden on screen widths below 1200px.
* Confirm that no ad element overlaps active game frames, canvas coordinate bounds, or mobile virtual controls.

---

## 3. Interstitial Ads Lifecycle
* Review the game-over ad overlay logic.
* Ensure interstitial modals render on the Portal Shell layer (above the game iframe viewport) only when the game emits a `'NEXORA_GAME_OVER'` event.
* Verify that a clear, immediate, high-contrast dismissal button (`[X] SKIP AD`) is active within 3 seconds, letting the user restart their game loop smoothly.
