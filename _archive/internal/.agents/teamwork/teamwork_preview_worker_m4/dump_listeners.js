import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

const listenerInfo = slugs.map(slug => {
  const f = path.join(gamesDir, slug, 'index.html');
  const h = fs.readFileSync(f, 'utf-8');

  // Find message listener block
  const match = h.match(/window\.addEventListener\(\s*["']message["'][\s\S]*?\n\s*\}\);/);
  return {
    slug,
    listener: match ? match[0] : 'NOT FOUND'
  };
});

fs.writeFileSync('.agents/teamwork/teamwork_preview_worker_m4/game_listeners.json', JSON.stringify(listenerInfo, null, 2));
console.log('Saved game_listeners.json');
