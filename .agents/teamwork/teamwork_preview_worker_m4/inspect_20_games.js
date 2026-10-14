import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const missing20 = [
  'cyber-drifter-2099', 'cyber-rogue',
  'drive-protocol',     'dual-circuit',
  'grapple-node',       'gravity-shift',
  'grid-claim',         'grid-connect-4',
  'grid-shooter',       'hex-defense',
  'hex-stack',          'neon-chess',
  'neon-snake-7',       'orbit-dash',
  'pixel-gridiron',     'plasma-assault-5',
  'retro-blocks',       'rhythm-tap',
  'shatter-crush-8',    'void-ping'
];

missing20.forEach(slug => {
  const f = path.join(gamesDir, slug, 'index.html');
  const h = fs.readFileSync(f, 'utf-8');

  // Look for gameOver or postMessage
  const lines = h.split('\n');
  const matches = [];
  lines.forEach((l, i) => {
    if (/gameOver|postMessage|score|GAME_OVER/i.test(l) && (l.includes('postMessage') || l.includes('function gameOver') || l.includes('state =') || l.includes('state='))) {
      matches.push(`${i+1}: ${l.trim()}`);
    }
  });

  console.log(`=== ${slug} ===`);
  console.log(matches.slice(0, 10).join('\n'));
});
