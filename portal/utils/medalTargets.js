/**
 * Bronze, silver and gold score targets per game, set from how the games really score:
 * bronze is a decent first run, silver a good one, gold a run most players take days to reach.
 * Color Fluid Lab, Prism Logic and Draw & Smash add up your best result on every level.
 */
export const MEDAL_TARGETS = {
  'neon-chess': [500, 1800, 3300],
  'glitch-dungeon': [7000, 21000, 29500],
  'water-sort': [1500, 10000, 60000],
  'laser-path': [4000, 30000, 120000],
  'draw-to-smash': [600, 4500, 13000],
  'stickman-rope': [150, 400, 1000],
  'synthwave-tennis': [800, 1500, 2400],
  'cyber-rogue': [1500, 4000, 8000],
  'pixel-gridiron': [1000, 2000, 2700],
  'word-block': [400, 1500, 4000],
  'neon-knight': [3000, 10000, 25000],
  'grid-overload': [2000, 10000, 30000],
  'retro-blocks': [2000, 10000, 40000],
  'cyber-drifter-2099': [2000, 4500, 6500],
  'neon-drift-3d': [5000, 18000, 40000],
  'quantum-pinball': [50000, 150000, 400000]
};

const FALLBACK = [25, 100, 300];

export function medalTargets(gameId) {
  const [bronze, silver, gold] = Object.prototype.hasOwnProperty.call(MEDAL_TARGETS, gameId) ? MEDAL_TARGETS[gameId] : FALLBACK;
  return { bronze, silver, gold };
}
