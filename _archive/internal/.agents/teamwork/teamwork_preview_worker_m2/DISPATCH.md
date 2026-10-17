## 2026-10-01T14:46:07Z
You are Worker M2 (Poki-Level Portal Experience & HUD).
Your working directory is: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_worker_m2/
Project root: c:/AntigravityProjects/NexoraLabsPortal

MANDATORY FIRST STEP:
Read ORIGINAL_REQUEST.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/ORIGINAL_REQUEST.md
Read PROJECT.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/orchestrator_1/PROJECT.md
Read Explorer 2 Survey Report at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_2/survey_report.md
Read Explorer 2 Handoff at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_2/handoff.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your Scope & Tasks:
Implement Poki-level commercial polish for the Nexora portal shell:
1. Animated Card Hover Previews:
   - In `portal/components/GameCard.js`, upgrade the hover canvas with procedural micro-gameplay animations (running character jumping obstacles for runner, 3D wireframe car drifting for racing, spaceship firing stars for arcade, bouncing fruits for puzzle) and glowing cyber ambient particle effects on cursor hover.
2. Viewport Modes Redesign:
   - In `portal/pages/GamePlayer.js` and `portal/styles/main.css`:
   - Fix Theater Mode: Redesign `.theater-mode` to be a true full-bleed expanded width viewport within the document flow that leaves the top header and control bar fully visible and interactive.
   - Add Cinema "Lights-Out" Mode: Dim the surrounding page to 5% opacity while maintaining the player viewport and HUD with an Ambilight backglow effect.
   - Support seamless Fullscreen toggle.
3. Enhanced Game Player HUD:
   - In `portal/metadata/games-db.js`, add `controls` schemas to games with keyboard keycaps and touch gestures.
   - In `portal/pages/GamePlayer.js`, render a graphical controls diagram (WASD / Arrow keycaps, touch badges), developer info, related game recommendations, and shortcuts diagram.
4. Social Share Card Generator:
   - In `portal/components/ShareCardModal.js`, integrate the Web Share API (`navigator.share`) with automatic PNG download fallback.
   - Implement canvas frame capture via postMessage (`NEXORA_REQUEST_SCREENSHOT` and `NEXORA_SCREENSHOT_DATA`).
5. Build Performance & Static Deployment:
   - Ensure `npm run build` completes in `< 1.5s` and static assets remain hashed and edge-ready for Cloudflare Pages.

Write Ownership:
You exclusively own:
- `portal/components/GameCard.js`
- `portal/pages/GamePlayer.js`
- `portal/components/ShareCardModal.js`
- `portal/metadata/games-db.js`
- `portal/styles/main.css`
Do NOT edit game files or monetization config files.

Verification:
Run and report results for:
- `npm run build` (verify build passes and duration is < 1.5s)

Outputs:
Write changes.md and handoff.md in your working directory and notify the parent orchestrator.
