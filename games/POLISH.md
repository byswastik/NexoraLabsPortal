# Built-in game polish standard

Every bundled game in `games/active/` should meet this bar. It exists because the games
worked but felt machine-made: the same dark glass card with a glowing pill button on every
title screen, walls of key bindings, invented jargon, tiny text and quiet feedback.
`node scripts/games-review.js` plays every game on a computer and a phone and keeps
screenshots; judge each game from those, not from code.

## 1. The first three seconds

- The title screen is the game itself, alive and moving behind the title, not a dimmed
  backdrop with a card on top.
- One large, game-specific title treatment (its own colour, weight, outline, shadow or
  drawn logo) and one big primary button labelled **Play** (at least 56 px tall).
- At most one short plain sentence under the title. Secondary options (levels, garage,
  builder) are smaller and clearly secondary.
- No list of key bindings on the title screen.

## 2. Teach by doing

- Show control hints in the world, the first time they matter, and fade them once used
  ("← → to steer", a pulsing finger for "Tap", a drag arrow for "Drag").
- Show keyboard hints to keyboard players and touch hints to touch players
  (`matchMedia('(pointer: coarse)')` or the first input event).

## 3. Plain words

- No invented jargon or flavour labels ("reagents", "bathysphere", "Sunlit Architect's
  Sketchbook Physics", "SYM: ON"). Say what it is: "Symbols", "Level 3", "Best".
- The in-game title matches the `title` in `portal/metadata/games-db.js`.
- No all-caps paragraphs. Button labels are one or two words.

## 4. HUD

- Few items, large and readable: text at least 14 px, key numbers at least 20 px, tabular
  figures, inside `env(safe-area-inset-*)`.
- Score and counters animate when they change (a quick scale pop or count-up).

## 5. Feel

- Every player action gets instant visual and sound feedback.
- Impacts get a short hit-stop (40–80 ms), screen shake scaled to the impact, and
  particles. `games/shared/nexora-juice.js` already provides particles, shake, flash and
  score pop-ups; use it where the game loads it.
- UI moves with easing; nothing pops in or out instantly. Buttons have a pressed state.
- Respect `prefers-reduced-motion`: cut shake and big motion, keep feedback.

## 6. Sound

- Synthesised Web Audio effects for every action and event, balanced and not clipping.
- Audio starts only after the first gesture. A mute toggle is remembered between visits
  (through `NexoraSDK.storage` where available) and honours `NexoraSDK.audio.setMuted`.

## 7. Pause and leave

- Esc or P and an on-screen pause button open a pause menu: Resume, Restart, Sound.
- The game pauses itself when the tab is hidden and on the `nexora:pause` event, and
  resumes on `nexora:resume`.

## 8. The end of a run or level

- Shows score, best, and a real celebration on a new best.
- One big focused **Play again** or **Next** button; Enter or Space presses it.
- The player can be playing again within one second.

## 9. Phone

- Works in portrait (390 × 844) and landscape. Nothing is cut off.
- Touch controls are at least 56 px, translucent, in thumb reach, and never cover the HUD
  or the action. Text is never smaller than 13 px.
- The canvas is crisp: size to `devicePixelRatio`, capped at 2.

## 10. Performance

- A steady 60 fps on mid-range hardware. No per-frame allocations where avoidable.

## Keep intact

- Single self-contained HTML file, no new network requests, no new CDN libraries.
- Existing `NexoraSDK` calls (storage, score submission, `gameplayStart`, `gameOver`),
  `nexora:pause` / `nexora:resume` listeners and the `__nexoraDestroyed` cleanup.
- Repository style rules: no `!important`, no inline `style=` inside JavaScript template
  strings (use classes), no "cyber" or "matrix" filler wording, no fake social numbers.
- Each game keeps its own art direction. Do not converge them on one shared look.
