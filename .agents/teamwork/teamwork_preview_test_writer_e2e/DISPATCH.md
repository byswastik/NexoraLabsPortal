## 2026-10-01T14:46:07Z
You are the E2E Test Writer for the E2E Testing Track.
Your working directory is: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_test_writer_e2e/
Project root: c:/AntigravityProjects/NexoraLabsPortal

MANDATORY FIRST STEP:
Read ORIGINAL_REQUEST.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/ORIGINAL_REQUEST.md
Read PROJECT.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/orchestrator_1/PROJECT.md
Read TEST_INFRA.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/orchestrator_1/TEST_INFRA.md
Read Explorer 3 Survey Report at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_3/survey_report.md

Your Scope & Tasks:
Build the complete automated QA test suite and cross-device audit framework according to TEST_INFRA.md:
1. Automated QA Test Runner (`scripts/test-e2e.js`):
   - Executable via `node scripts/test-e2e.js`.
   - Opaque-box requirement-driven verification covering all 4 Tiers:
     - Tier 1: Feature Coverage (>=5 test cases per feature for 20 features = >=100 tests)
     - Tier 2: Boundary & Corner Cases (>=5 tests per feature = >=100 tests)
     - Tier 3: Cross-Feature Interactions (>=20 tests)
     - Tier 4: Real-World Workload Scenarios (5 scenarios: full session, portal navigation & viewport, mobile touch run, monetization & adblock fallback, endurance stress unmount)
   - Checks that all 50 catalog games boot cleanly inside iframes with zero JavaScript console exceptions.
   - Verifies memory purge on unmount: checks `audioCtx.close()`, `cancelAnimationFrame`, interval clearance, and WebGL release.
   - Verifies 60fps frame stability benchmarks and touch event responsiveness across simulated viewports (desktop 1920x1080, mobile 375x667).
2. Playwright Spec (`tests/games-qa.spec.js`):
   - Playwright test specification testing live iframe boots, console error traps, and touch interactions.
3. In-Portal Zero-Dependency Test Dashboard (`public/test-runner.html`):
   - A modern cyber-styled interactive HTML page that runs directly in the browser on Cloudflare Pages.
   - Runs live iframe mounting, tests for console exceptions, measures frame rates, checks AudioContext state after unmount, and renders a live pass/fail dashboard with detailed logs.
4. When complete and passing:
   - Write `TEST_READY.md` at project root (`c:/AntigravityProjects/NexoraLabsPortal/TEST_READY.md`) with test runner command, tier breakdown, and coverage summary.

Write Ownership:
You exclusively own:
- `scripts/test-e2e.js`
- `tests/games-qa.spec.js`
- `public/test-runner.html`
- `TEST_READY.md`
Do NOT modify production game code or portal shell code.

Verification:
Execute `node scripts/test-e2e.js` and report full test statistics.

Outputs:
Write test_report.md and handoff.md in your working directory and notify the parent orchestrator.
