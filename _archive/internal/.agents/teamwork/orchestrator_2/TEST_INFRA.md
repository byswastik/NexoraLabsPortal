# E2E Test Infra: Nexora Gaming Empire

## Test Philosophy
- Opaque-box, requirement-driven. No dependency on implementation design.
- Methodology: Category-Partition + Boundary Value Analysis + Pairwise + Real-World Workloads.
- Zero-leak unmount assertion across all 50 games.
- 100% pass across all 4 platform test suites (`test-codebase.js`, `test-games-qa.js`, `test-monetization.js`, `test-e2e.js`).

## Feature Inventory & Test Coverage
| # | Feature | Source (Requirement) | Tier 1 | Tier 2 | Tier 3 | Tier 4 |
|---|---------|---------------------|:------:|:------:|:------:|:------:|
| F1-F5 | Flagship Games (Cyber Runner, Floppy League, Galaxy Dash, Neon Drift, Suika) | ORIGINAL_REQUEST §R1 | 25 | 25 | ✓ | ✓ |
| F6-F10 | Shared Engine (Particles, Camera Shake, Procedural Audio, Economy, Mobile Touch) | ORIGINAL_REQUEST §R1 | 25 | 25 | ✓ | ✓ |
| F11-F14 | Portal Polish (Card Previews, Theater/Cinema Modes, Controls HUD, Screenshot Share) | ORIGINAL_REQUEST §R2 | 20 | 20 | ✓ | ✓ |
| F15-F17 | Zero-KYC Monetization (Multi-network Ads, Affiliate Fallbacks, Zero-CLS & CSP) | ORIGINAL_REQUEST §R3 | 15 | 15 | ✓ | ✓ |
| F18-F20 | 50-Game Catalog Quality (Clean Boot, Memory Purge / Unmount Teardown, 60fps Stability) | ORIGINAL_REQUEST §R1/R4 | 15 | 15 | ✓ | ✓ |
| F21 | Dynamic Masonry Grid (2x2 hero, 2x1 landscape, 1x1 standard, dense packing, 0 gaps) | Follow-up §R2 | 5 | 5 | ✓ | ✓ |
| F22 | Persistent Shelves & Fuzzy Command Search (localStorage shelves, live query highlight) | Follow-up §R2 | 5 | 5 | ✓ | ✓ |
| F23 | Cyber-Juicy Aesthetics (Spring cubic-bezier(0.34, 1.56, 0.64, 1), pill badges, confetti) | Follow-up §R3 | 5 | 5 | ✓ | ✓ |
| F24 | Retention Loops (5s circular countdown Next Game drawer, Mystery Shuffle roulette, streak multipliers) | Follow-up §R4 | 5 | 5 | ✓ | ✓ |
| F25 | Accessibility & Static Build (Non-verbal icon guides, virtual thumbstick, build < 1.5s) | Follow-up §R5 | 5 | 5 | ✓ | ✓ |

## Test Execution Suites
1. `node scripts/test-codebase.js`: Codebase syntax, CSP conformity, schema validation, zero broken references.
2. `node scripts/test-games-qa.js`: 50-game catalog hardware acceleration, iframe boot checks, double-quote message listeners.
3. `node scripts/test-monetization.js`: Zero-CLS layout containment, adblock dual-probe canary and DOM bait triggers, Opera GX affiliate cards.
4. `node scripts/test-e2e.js`: Full 4-tier E2E test runner covering F1-F25, plus sandboxed unmount teardown across all 50 games.
