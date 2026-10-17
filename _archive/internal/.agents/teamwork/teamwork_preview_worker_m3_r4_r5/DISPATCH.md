## 2026-10-03T10:19:39Z
You are Worker M3: Habit-Forming Retention Loops, All-Ages Accessibility & Edge Monetization (R4 & R5).
Your working directory is: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_worker_m3_r4_r5
Project directory: c:/AntigravityProjects/NexoraLabsPortal
Authoritative requirements: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/ORIGINAL_REQUEST.md (read this FIRST before anything else, especially Follow-up 2026-10-03T09:38:00Z §R4 & §R5).

Prior work & survey references:
- c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/orchestrator_2/PROJECT.md
- c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_r4_r5/survey_report.md
- c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_r4_r5/handoff.md
- c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_worker_m2_r2_r3/handoff.md (confetti.js and fuzzySearch.js already created and available in portal/utils/)

FILE WRITE OWNERSHIP:
You EXCLUSIVELY own and may modify:
- `portal/components/NextGameDrawer.js` (create)
- `portal/components/TouchController.js` (update)
- `portal/pages/GamePlayer.js` (update)
- `portal/utils/xpManager.js` (update)
- `portal/components/MobileNav.js` (update)
- `portal/components/Header.js` (update - adding Mystery Shuffle roulette button)
- `portal/components/LevelUpModal.js` (create)
- `portal/styles/main.css` (add drawer, roulette spin, touch controller, and level up styles)
You MUST NOT write to any files under `games/`, `public/`, `tests/`, or `scripts/`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your Tasks:
1. Habit-Forming Psychological Retention & "Next Game" Loop (R4):
   - Create `portal/components/NextGameDrawer.js`:
     - Sliding bottom drawer with spring physics (`cubic-bezier(0.34, 1.56, 0.64, 1)`).
     - Hooked to `NEXORA_GAME_OVER` event in `GamePlayer.js`.
     - Features an animated circular SVG countdown timer (5 seconds duration, animated stroke-dashoffset, ticking down 5s to 0s).
     - Displays related game teaser (title, thumbnail, tags) via `RecommendationEngine`.
     - Includes [Play Now] instant action button and [Cancel] dismissal button.
     - Automatically routes via SPA router to the recommended game upon countdown completion (unless canceled).
   - "🎲 Mystery Shuffle" roulette button:
     - Add to `Header.js` navigation and `MobileNav.js`.
     - On click, plays a 720° spin animation (@keyframes rouletteSpin), picks a random top game from `GAMES_DATABASE`, and navigates to `/game/:slug`.
   - Player Profile & Streak Loops in `portal/utils/xpManager.js`:
     - Daily streak multipliers: implement `getStreakMultiplier()` returning 1.0x (day 1) up to 2.5x (day 7+).
     - Apply streak multiplier in `addXP`: `effectiveXP = Math.round(amount * getStreakMultiplier())`.
     - Display celebratory XP toasts indicating the active streak bonus.
     - On rank level-up: render full-screen celebration modal (`portal/components/LevelUpModal.js`) with confetti (`triggerConfetti()` from `portal/utils/confetti.js`), badge unlock, and sound feedback.
     - Track expanded streak and achievement badges in `localStorage['nexora_badges']`.
2. Universal All-Ages Accessibility & Edge Monetization (R5):
   - Fix XP bug in `portal/pages/GamePlayer.js:941`:
     Extract `data.payload?.xp ?? data.xp ?? data.payload?.score ?? data.score` so XP dispatches are correctly processed.
   - Non-verbal visual icon guides in `GamePlayer.js` controls HUD:
     - Replace/augment text descriptions with intuitive visual SVG pictograms (directional cross glyph, leap/jump stickman icon, blast/fire burst glyph, tap/swipe pointer glyph) so any child or adult can understand controls without reading English instructions.
   - Virtual analog thumbstick in `portal/components/TouchController.js`:
     - Replace static D-pad buttons with floating virtual analog thumbstick: dynamic touch origin, deadzone filtering (< 10px), normalized vector clamping ([-1.0, 1.0]), touch end reset.
     - Dispatches `NEXORA_GAMEPAD_INPUT` and maps to virtual keyboard events (WASD / Arrows) for standard games.
     - Tactile on-screen action buttons with spring compression.
   - Ad container stability:
     - Confirm zero-CLS ad container stability (`contain: layout size`, 728/90 desktop, 320/50 mobile) in `AdContainer.js` is preserved and drawer docks cleanly as an overlay without displacing canvas.
   - Static build benchmark & optimization:
     - Standardize `Toast.js` imports to clear Vite dynamic/static chunk import warnings.
     - Ensure `npm run build` completes in `< 1.5s`.
3. Verification:
   - Run `npm run build` (must complete in < 1.5s)
   - Run `node scripts/test-codebase.js`
   - Run `node scripts/test-monetization.js`
   - Document changes in `changes.md` and `handoff.md`.
   - Send completion message to parent when finished.
