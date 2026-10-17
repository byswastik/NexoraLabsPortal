import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const rafSlugs = [
  'cyber-runner', 'drive-protocol', 'dual-circuit', 'galaxy-dash',
  'grid-claim', 'grid-shooter', 'hole-io-clone', 'neon-drift-3d',
  'neon-moto', 'paper-io-clone', 'pixel-gridiron', 'retro-blocks',
  'shadow-tag', 'stickman-rope', 'subway-runner', 'suika-merge',
  'void-ping'
];

rafSlugs.forEach(slug => {
  const f = path.join(gamesDir, slug, 'index.html');
  const h = fs.readFileSync(f, 'utf-8');
  const lines = h.split('\n');

  console.log(`=== ${slug} ===`);
  lines.forEach((l, i) => {
    if (l.includes('requestAnimationFrame')) {
      console.log(`  ${i+1}: ${l.trim()}`);
    }
  });
});
