/**
 * Which game is today's game, for the site and for the server: one a day for everyone, turning at midnight UTC.
 */
export const DAY = 86400000;

// Only games where every run starts from zero: a total over many days, or a run picked up
// from yesterday, would settle the board before it opens. The order alternates between kinds, so two days in a row never feel alike.
export const TODAY_ORDER = [
  'quantum-pinball', 'neon-drift-3d', 'word-block', 'neon-knight', 'synthwave-tennis', 'retro-blocks',
  'stickman-rope', 'pixel-gridiron', 'cyber-rogue', 'cyber-drifter-2099', 'grid-overload'
];

export const todaysGameId = (now = Date.now()) => TODAY_ORDER[Math.floor(now / DAY) % TODAY_ORDER.length];

/** The days of this week so far, Monday first, as { key: '2026-12-21', gameId }. */
export function weekSoFar(now = Date.now()) {
  const today = Math.floor(now / DAY);
  const first = today - ((today + 3) % 7); // day 0 of the clock was a Thursday
  return Array.from({ length: today - first + 1 }, (_, i) => {
    const at = (first + i) * DAY;
    return { key: new Date(at).toISOString().slice(0, 10), gameId: todaysGameId(at) };
  });
}
