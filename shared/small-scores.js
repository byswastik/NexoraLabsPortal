/**
 * The small games of the site (public/starters/) keep a board of the day like the games players publish,
 * but have no row of their own in the database. Their ids, and the most that each of them can give:
 * a finished sudoku on the hardest level is worth 3,000 points and no more.
 * scripts/test-made-games.js keeps the ids equal to portal/metadata/small-games.js.
 */
export const SMALL_SCORES = new Map(Object.entries({
  'starter-cave-bat': 1_000_000,
  'starter-roof-runner': 1_000_000,
  'starter-brick-pop': 1_000_000,
  'starter-pairs': 1_000_000,
  'starter-marble-tray': 10_000,
  'starter-four-in-line': 100_000,
  'starter-puck-duel': 1_000,
  'starter-paper-plane': 1_000_000,
  'starter-solitaire': 2_020,
  'starter-sudoku': 3_000,
  'starter-mole-patch': 4_400,
  'starter-garden-snake': 1_200,
  'starter-checkers': 100_000,
  'starter-double-up': 3_932_100,
  'starter-bubble-reef': 1_000_000,
  'starter-tile-garden': 1_000_000,
  'starter-reversi': 100_000,
  'starter-spider': 3_400,
  'starter-nonogram': 3_000,
  'starter-word-search': 3_000,
  'starter-tower-stack': 100_000,
  'starter-cloud-hop': 1_000_000,
  'starter-rock-storm': 1_000_000,
  'starter-flower-pipes': 1_000_000,
  'starter-freecell': 1_520,
  'starter-tic-tac-toe': 100_000,
  'starter-sea-battle': 100_000,
  'starter-balloon-words': 1_000_000,
  'starter-road-hop': 1_000_000,
  'starter-mini-golf': 2_350,
  'starter-pool-table': 6_975,
  'starter-hedge-maze': 1_000_000
}));
