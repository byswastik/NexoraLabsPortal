import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

const report = slugs.map(slug => {
  const f = path.join(gamesDir, slug, 'index.html');
  const h = fs.readFileSync(f, 'utf-8');

  // Find where audio context is instantiated
  const lines = h.split('\n');
  const audioInstantiations = [];
  lines.forEach((l, i) => {
    if (l.includes('AudioContext') || l.includes('webkitAudioContext')) {
      audioInstantiations.push(`${i+1}: ${l.trim()}`);
    }
  });

  return {
    slug,
    instantiations: audioInstantiations
  };
});

report.forEach(r => {
  console.log(`[${r.slug}]`);
  r.instantiations.forEach(inst => console.log(`   ${inst}`));
});
