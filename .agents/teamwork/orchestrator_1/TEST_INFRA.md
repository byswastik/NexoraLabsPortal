# E2E Test Infra: Nexora Gaming Portal

## Test Philosophy
- Opaque-box, requirement-driven. No dependency on internal module design.
- Methodology: Category-Partition + BVA + Pairwise Combinatorial + Real-World Workload Testing.
- Dual Execution: Node/CI test script + In-portal zero-dependency test runner (`test-runner.html`).

## Feature Inventory & Test Matrix
| # | Feature | Source (Requirement) | Tier 1 (Coverage >=5) | Tier 2 (Boundary >=5) | Tier 3 (Pairwise) | Tier 4 (Real-World) |
|---|---------|---------------------|:---------------------:|:---------------------:|:-----------------:|:-------------------:|
| F1 | Cyber Runner Overhaul | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F2 | Floppy League X Overhaul | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F3 | Galaxy Dash Overhaul | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F4 | Neon Drift 3D Overhaul | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F5 | Suika Merge Overhaul | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F6 | Procedural Particle Engines | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F7 | Haptic Camera Impact FX | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F8 | Multi-Track Procedural Web Audio | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F9 | Meta-Progression & localStorage Shop | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F10 | Mobile-First Virtual Controls | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F11 | Animated Card Hover Previews | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ | ✓ |
| F12 | Theater / Cinema Lights-Out Viewport Modes | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ | ✓ |
| F13 | Game Player HUD & Controls Diagram | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ | ✓ |
| F14 | Screenshot Card & Web Share API | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ | ✓ |
| F15 | Zero-KYC Multi-Network Ad Containers | ORIGINAL_REQUEST §R3 | 5 | 5 | ✓ | ✓ |
| F16 | Opera GX / Affiliate Fallback Banners | ORIGINAL_REQUEST §R3 | 5 | 5 | ✓ | ✓ |
| F17 | Zero-CLS Ad Sizing & Edge CSP | ORIGINAL_REQUEST §R3 | 5 | 5 | ✓ | ✓ |
| F18 | 50 Games Clean Iframe Boot & 0 Exceptions | ORIGINAL_REQUEST §R4 | 5 | 5 | ✓ | ✓ |
| F19 | Complete Memory Purge on Game Unmount | ORIGINAL_REQUEST §R4 | 5 | 5 | ✓ | ✓ |
| F20 | 60fps Frame Stability Benchmarks | ORIGINAL_REQUEST §R4 | 5 | 5 | ✓ | ✓ |

## Test Architecture
- **E2E Test Runner**: `scripts/test-e2e.js` (executable via `node scripts/test-e2e.js`) and `tests/games-qa.spec.js`.
- **In-Portal Interactive Suite**: `public/test-runner.html` executing within the live browser environment on Cloudflare Pages.
- **Pass/Fail Semantics**: Exit code 0, 0 unhandled promise rejections, 0 console errors, 100% assertions satisfied.

## Real-World Application Scenarios (Tier 4)
| # | Scenario | Features Exercised | Complexity |
|---|----------|--------------------|------------|
| 1 | Full Session: Boot Cyber Runner, collect coins, purchase speed upgrade, save state, restart, verify upgrade persisted | F1, F6, F7, F8, F9, F18 | High |
| 2 | Portal Navigation & Viewport: Browse cards with hover animations, open Neon Drift 3D, switch to True Theater Mode, toggle Cinema Lights-Out, trigger screenshot share card | F4, F11, F12, F13, F14, F20 | High |
| 3 | Mobile Touch Run: Galaxy Dash loaded on 375x667 viewport, virtual thumbstick drag, fire lasers, check responsive layout and 0 CLS | F3, F6, F10, F17, F20 | High |
| 4 | Monetization & Adblock Journey: Load GamePlayer with ads enabled, simulate network adblock failure, verify graceful Opera GX fallback | F15, F16, F17, F18 | Medium |
| 5 | Endurance Stress Run: Rapidly mount, play 30s, and unmount 10 consecutive games, checking 0 AudioContext accumulation, 0 dangling RAF loops, 60fps | F18, F19, F20 | Extreme |

## Coverage Thresholds
- Tier 1: ≥100 test cases (5 × 20 features)
- Tier 2: ≥100 boundary & corner cases (5 × 20 features)
- Tier 3: ≥20 cross-feature interaction cases
- Tier 4: ≥5 real-world end-to-end workload scenarios
- **Total Suite**: ≥225 verification checkpoints
