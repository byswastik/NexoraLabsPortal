# Nexora Monetization Guide

This guide establishes the rules and technical implementation guidelines for platform monetization. In alignment with Nexora's user-centric vision, monetization must never disrupt gameplay or compromise layout performance.

---

## 1. Core Principles

* **Gameplay Priority**: Banners, intermissions, or video blocks must never cover active game controls, touch overlays, or canvas boundaries.
* **Low Payload Impact**: Ad scripts should be loaded asynchronously, only after critical portal assets are fully loaded and rendered.
* **Consent and Standards**: Placements must comply with GDPR/CCPA regulations, using lightweight non-tracking networks where possible (e.g., Google AFG with verified PUBLISHER_ID, Hops).

---

## 2. Placements & Layout Zones

Nexora supports three standard, non-disruptive ad zones:

### Zone A: Portal Layout Header/Footer
* **Placements**: Centered dynamically at the very top of the category pages, or the bottom of the home feed.
* **Rules**: Standard leaderboard size (728x90 desktop, 320x50 mobile). Must have static placeholder containers to prevent layout shifting (CLS) when the ad loads.

### Zone B: Side Scaffolds (Desktop Only)
* **Placements**: Placed on the left and right margins of the viewport when playing a game in desktop mode.
* **Rules**: Skyscraper size (120x600 or 160x600). Hidden on viewports smaller than 1200px width.

### Zone C: Game-Over Intermission
* **Placements**: Rendered on the Portal Shell layer directly *above* the game canvas when the game emits a "game-over" SDK signal.
* **Rules**: Must contain a prominent, high-contrast, immediate close/dismiss button (`[X] SKIP AD`) that becomes active within 3 seconds.

---

## 3. ads.txt Integration

A root-level `ads.txt` is required by networks to verify seller authenticity.

* **Path**: `/ads.txt` (served as a static file from Vite's `public/` directory).
* **Format**:
  ```text
  # Nexora Platforms ads.txt
  # Direct family-friendly gaming affiliates only
  # google.com, pub-[PUBLISHER_ID], DIRECT, f08c47fec0942fa0
  ```
* **Security Rule**: Never commit actual publisher account credentials or verification private strings to public version control. Only write generic placeholders or rely on edge-level redirects for custom setups.
