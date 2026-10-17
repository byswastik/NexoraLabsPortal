import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

const audioInfo = [];

slugs.forEach(slug => {
  const file = path.join(gamesDir, slug, 'index.html');
  const html = fs.readFileSync(file, 'utf-8');

  // Look for AudioContext declaration
  const audioMatches = html.match(/(\w+)\s*=\s*new\s*(?:window\.)?(?:AudioContext|webkitAudioContext)/g) || [];
  const constLetMatches = html.match(/(?:let|const|var)\s+(\w+)\s*=\s*new\s*(?:window\.)?(?:AudioContext|webkitAudioContext)/g) || [];
  const destroyBlock = html.match(/NEXORA_DESTROY_GAME[\s\S]{0,300}/) || [];

  audioInfo.push({
    slug,
    creations: audioMatches,
    declarations: constLetMatches,
    destroySnippet: destroyBlock[0] ? destroyBlock[0].substring(0, 150).replace(/\n/g, ' ') : 'NONE'
  });
});

audioInfo.forEach(info => {
  console.log(`[${info.slug}]`);
  console.log(`  creations: ${info.creations.join(', ')}`);
  console.log(`  declarations: ${info.declarations.join(', ')}`);
  console.log(`  destroy: ${info.destroySnippet}`);
});
