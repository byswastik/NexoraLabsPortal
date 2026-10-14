import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

const otherSlugs = slugs.filter(s => ![
  'cyber-runner', 'drive-protocol', 'dual-circuit', 'galaxy-dash',
  'grid-claim', 'grid-shooter', 'hole-io-clone', 'neon-drift-3d',
  'neon-moto', 'paper-io-clone', 'pixel-gridiron', 'retro-blocks',
  'shadow-tag', 'stickman-rope', 'subway-runner', 'suika-merge',
  'void-ping'
].includes(s));

otherSlugs.forEach(slug => {
  const f = path.join(gamesDir, slug, 'index.html');
  const h = fs.readFileSync(f, 'utf-8');

  const destroySection = h.match(/NEXORA_DESTROY_GAME[\s\S]{0,250}/)?.[0] || 'NONE';
  const hasCancel = destroySection.includes('cancelAnimationFrame');

  console.log(`[${slug}] cancel in destroy: ${hasCancel}`);
  if (!hasCancel) {
    console.log(`   snippet: ${destroySection.replace(/\n/g, ' ')}`);
  }
});
